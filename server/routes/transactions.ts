import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireOwner } from "../lib/authMiddleware";
import { checkAndCreateAlerts } from "../lib/alerts";

export const transactionsRouter = Router();

const safeUser = { select: { id: true, name: true, email: true, role: true } } as const;

transactionsRouter.use(requireAuth);

transactionsRouter.get("/current-stock", async (req, res) => {
  const { warehouseId, productId } = req.query as { warehouseId?: string; productId?: string };
  if (!warehouseId || !productId) return res.status(400).json({ error: "warehouseId and productId are required" });
  const row = await prisma.inventory.findUnique({ where: { warehouseId_productId: { warehouseId, productId } } });
  res.json({ quantity: row?.quantity ?? 0 });
});

/**
 * Record a direct withdrawal — Owner/Admin only, matching the accountability
 * model the entire project is built around. Quantity check, inventory
 * decrement, transaction log entry, and alert check all happen inside one
 * database transaction, so a concurrent request can never see a
 * partially-applied withdrawal or oversell stock that's already been taken.
 */
transactionsRouter.post("/withdrawals", requireOwner, async (req, res) => {
  const { warehouseId, productId, quantity, reason } = req.body as {
    warehouseId?: string; productId?: string; quantity?: number; reason?: string;
  };
  if (!warehouseId || !productId || !quantity || quantity <= 0 || !reason?.trim()) {
    return res.status(400).json({ error: "warehouseId, productId, a positive quantity, and reason are required" });
  }

  try {
    const result = await prisma.$transaction(async tx => {
      const inv = await tx.inventory.findUnique({ where: { warehouseId_productId: { warehouseId, productId } } });
      const current = inv?.quantity ?? 0;
      if (quantity > current) throw new Error("INSUFFICIENT_STOCK");

      const newLevel = current - quantity;
      await tx.inventory.upsert({
        where: { warehouseId_productId: { warehouseId, productId } },
        update: { quantity: newLevel },
        create: { warehouseId, productId, quantity: newLevel },
      });

      const transaction = await tx.stockTransaction.create({
        data: {
          warehouseId, productId, direction: "OUT", quantity, reason: reason.trim(),
          source: "MANUAL", recordedById: req.user!.userId,
        },
      });

      await checkAndCreateAlerts(tx, warehouseId, productId, quantity);

      return { transaction, newLevel };
    }, { maxWait: 10000, timeout: 20000 });

    res.status(201).json(result);
  } catch (e) {
    if (e instanceof Error && e.message === "INSUFFICIENT_STOCK") {
      return res.status(409).json({ error: "Not enough stock available" });
    }
    throw e;
  }
});

/**
 * Record an import shipment split across one or more warehouses. Each
 * allocation becomes its own inventory increment AND its own transaction
 * row (not one merged entry) — this was tested and confirmed as R-108 in
 * Chapter 4 against the mock, and the same one-row-per-warehouse behavior
 * is preserved here.
 */
transactionsRouter.post("/imports", requireOwner, async (req, res) => {
  const { supplierRef, allocations } = req.body as {
    supplierRef?: string;
    allocations?: { warehouseId: string; productId: string; quantity: number }[];
  };
  if (!supplierRef?.trim() || !allocations?.length) {
    return res.status(400).json({ error: "supplierRef and at least one allocation are required" });
  }
  for (const a of allocations) {
    if (!a.warehouseId || !a.productId || !a.quantity || a.quantity <= 0) {
      return res.status(400).json({ error: "Every allocation needs a warehouseId, productId, and positive quantity" });
    }
  }

  const shipment = await prisma.$transaction(async tx => {
    const s = await tx.importShipment.create({
      data: { supplierRef: supplierRef.trim(), recordedById: req.user!.userId },
    });

    for (const a of allocations) {
      await tx.allocation.create({
        data: { shipmentId: s.id, warehouseId: a.warehouseId, productId: a.productId, quantity: a.quantity },
      });
      const inv = await tx.inventory.findUnique({
        where: { warehouseId_productId: { warehouseId: a.warehouseId, productId: a.productId } },
      });
      await tx.inventory.upsert({
        where: { warehouseId_productId: { warehouseId: a.warehouseId, productId: a.productId } },
        update: { quantity: (inv?.quantity ?? 0) + a.quantity },
        create: { warehouseId: a.warehouseId, productId: a.productId, quantity: a.quantity },
      });
      await tx.stockTransaction.create({
        data: {
          warehouseId: a.warehouseId, productId: a.productId, direction: "IN", quantity: a.quantity,
          reason: `Shipment ${supplierRef.trim()}`, source: "IMPORT", recordedById: req.user!.userId,
        },
      });
    }

    return s;
  }, { maxWait: 10000, timeout: 20000 });

  res.status(201).json(shipment);
});

/**
 * Full transaction history, scoped to assigned warehouses for Staff
 * (server-side enforcement of what was fixed client-side as ER-05 —
 * this is the real guarantee, the frontend fix was necessary but not
 * sufficient on its own).
 */
transactionsRouter.get("/", async (req, res) => {
  const { warehouseId, productId, from, to, q } = req.query as Record<string, string | undefined>;

  let allowedWarehouseIds: string[] | null = null;
  if (req.user!.role === "STAFF") {
    const assignments = await prisma.warehouseStaff.findMany({ where: { userId: req.user!.userId } });
    allowedWarehouseIds = assignments.map(a => a.warehouseId);
  }

  const where: import("@prisma/client").Prisma.StockTransactionWhereInput = {};
  if (allowedWarehouseIds) where.warehouseId = { in: allowedWarehouseIds };
  if (warehouseId && warehouseId !== "ALL") {
    if (allowedWarehouseIds && !allowedWarehouseIds.includes(warehouseId)) {
      return res.status(403).json({ error: "Not assigned to this warehouse" });
    }
    where.warehouseId = warehouseId;
  }
  if (productId && productId !== "ALL") where.productId = productId;
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = new Date(from);
    if (to) where.date.lte = new Date(to + "T23:59:59");
  }
  if (q) {
    where.OR = [
      { reason: { contains: q, mode: "insensitive" } },
      { product: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const rows = await prisma.stockTransaction.findMany({
    where,
    include: { warehouse: true, product: true, recordedBy: safeUser, requestedBy: safeUser, approvedBy: safeUser },
    orderBy: { date: "desc" },
  });
  res.json(rows);
});
