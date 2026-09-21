import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireOwner } from "../lib/authMiddleware";
import { checkAndCreateAlerts } from "../lib/alerts";

export const requestsRouter = Router();
requestsRouter.use(requireAuth);

// Never return passwordHash to a client — use this select shape anywhere a
// related User needs to come back in a response, instead of `include: true`
// which pulls every column including the hash.
const safeUser = { select: { id: true, name: true, email: true, role: true } } as const;

// Only Staff submit requests — Owner/Admin uses direct withdrawal instead.
// This isn't just a UI convention: without this check, an Owner account
// could submit AND approve its own request, which would defeat the entire
// separation-of-duties model this project exists to enforce.
requestsRouter.post("/", async (req, res) => {
  if (req.user!.role !== "STAFF") {
    return res.status(403).json({ error: "Only Staff accounts submit withdrawal requests. Owner/Admin should use direct withdrawal." });
  }
  const { warehouseId, productId, quantity, reason, receiptImage } = req.body as {
    warehouseId?: string; productId?: string; quantity?: number; reason?: string; receiptImage?: string;
  };
  if (!receiptImage) return res.status(400).json({ error: "Receipt photo is required" });
  if (!reason?.trim()) return res.status(400).json({ error: "Reason is required" });
  if (!warehouseId || !productId || !quantity || quantity <= 0) {
    return res.status(400).json({ error: "warehouseId, productId, and a positive quantity are required" });
  }

  const wr = await prisma.withdrawalRequest.create({
    data: { warehouseId, productId, quantity, reason: reason.trim(), receiptImage, requestedById: req.user!.userId },
    include: { product: true, warehouse: true, requestedBy: safeUser },
  });

  await prisma.notification.create({
    data: {
      type: "REQUEST",
      message: `${wr.requestedBy.name} requested to take out ${quantity} ${wr.product.name} from ${wr.warehouse.name}`,
      requestId: wr.id,
      // targetUserId left null = visible to any Owner/Admin, matching the mock
    },
  });

  res.status(201).json(wr);
});

requestsRouter.get("/mine", async (req, res) => {
  const rows = await prisma.withdrawalRequest.findMany({
    where: { requestedById: req.user!.userId },
    include: { product: true, warehouse: true },
    orderBy: { date: "desc" },
  });
  res.json(rows);
});

requestsRouter.get("/pending", requireOwner, async (_req, res) => {
  const rows = await prisma.withdrawalRequest.findMany({
    where: { status: "PENDING" },
    include: { product: true, warehouse: true, requestedBy: safeUser },
    orderBy: { date: "desc" },
  });
  res.json(rows);
});

requestsRouter.get("/", requireOwner, async (_req, res) => {
  const rows = await prisma.withdrawalRequest.findMany({
    include: { product: true, warehouse: true, requestedBy: safeUser, decidedBy: safeUser },
    orderBy: { date: "desc" },
  });
  res.json(rows);
});

// Approve: creates the real, permanent StockTransaction and decrements
// inventory, atomically, exactly like a direct withdrawal — the approval
// itself IS the accountable action (R-105).
requestsRouter.post("/:id/approve", requireOwner, async (req, res) => {
  const id = req.params.id as string;

  try {
    const result = await prisma.$transaction(async tx => {
      const wr = await tx.withdrawalRequest.findUnique({ where: { id } });
      if (!wr) throw new Error("NOT_FOUND");
      if (wr.status !== "PENDING") throw new Error("ALREADY_DECIDED");
      if (wr.requestedById === req.user!.userId) throw new Error("SELF_APPROVAL");

      const inv = await tx.inventory.findUnique({
        where: { warehouseId_productId: { warehouseId: wr.warehouseId, productId: wr.productId } },
      });
      const current = inv?.quantity ?? 0;
      if (wr.quantity > current) throw new Error("INSUFFICIENT_STOCK");

      const newLevel = current - wr.quantity;
      await tx.inventory.upsert({
        where: { warehouseId_productId: { warehouseId: wr.warehouseId, productId: wr.productId } },
        update: { quantity: newLevel },
        create: { warehouseId: wr.warehouseId, productId: wr.productId, quantity: newLevel },
      });

      const transaction = await tx.stockTransaction.create({
        data: {
          warehouseId: wr.warehouseId, productId: wr.productId, direction: "OUT", quantity: wr.quantity,
          reason: wr.reason, source: "STAFF_REQUEST", requestedById: wr.requestedById,
          approvedById: req.user!.userId, receiptImage: wr.receiptImage, requestId: wr.id,
        },
      });

      await tx.withdrawalRequest.update({
        where: { id },
        data: { status: "APPROVED", decidedById: req.user!.userId, decidedAt: new Date() },
      });

      await tx.notification.create({
        data: {
          type: "REQUEST_APPROVED", message: `Your request to take out ${wr.quantity} units was approved`,
          targetUserId: wr.requestedById, requestId: wr.id,
        },
      });

      await checkAndCreateAlerts(tx, wr.warehouseId, wr.productId, wr.quantity);

      return { transaction, newLevel };
    }, { maxWait: 10000, timeout: 20000 });

    res.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === "NOT_FOUND") return res.status(404).json({ error: "Request not found" });
    if (msg === "ALREADY_DECIDED") return res.status(409).json({ error: "This request was already decided" });
    if (msg === "SELF_APPROVAL") return res.status(403).json({ error: "You cannot approve your own request" });
    if (msg === "INSUFFICIENT_STOCK") return res.status(409).json({ error: "Not enough stock to approve this request" });
    throw e;
  }
});

// Reject: no inventory change, just records the decision + note (R-106).
requestsRouter.post("/:id/reject", requireOwner, async (req, res) => {
  const id = req.params.id as string;
  const { note } = req.body as { note?: string };

  const wr = await prisma.withdrawalRequest.findUnique({ where: { id } });
  if (!wr) return res.status(404).json({ error: "Request not found" });
  if (wr.status !== "PENDING") return res.status(409).json({ error: "This request was already decided" });

  await prisma.withdrawalRequest.update({
    where: { id },
    data: { status: "REJECTED", decidedById: req.user!.userId, decidedAt: new Date(), decisionNote: note?.trim() || null },
  });

  await prisma.notification.create({
    data: {
      type: "REQUEST_REJECTED",
      message: `Your request to take out ${wr.quantity} units was rejected${note ? `: ${note.trim()}` : ""}`,
      targetUserId: wr.requestedById, requestId: wr.id,
    },
  });

  res.json({ ok: true });
});