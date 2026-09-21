import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireOwner } from "../lib/authMiddleware";

export const reconciliationRouter = Router();
reconciliationRouter.use(requireAuth, requireOwner);

reconciliationRouter.get("/", async (_req, res) => {
  const rows = await prisma.reconciliation.findMany({
    include: { warehouse: true, product: true },
    orderBy: { date: "desc" },
  });
  res.json(rows);
});

/**
 * Records a physical count against a warehouse/product. If it differs from
 * the system's current figure, the stock is corrected to match the physical
 * count AND the variance is logged as its own transaction — a reconciliation
 * never silently overwrites a number, same guarantee as the Phase 1 mock.
 */
reconciliationRouter.post("/", async (req, res) => {
  const { warehouseId, productId, countedQty, note } = req.body as {
    warehouseId?: string; productId?: string; countedQty?: number; note?: string;
  };
  if (!warehouseId || !productId || countedQty == null || countedQty < 0) {
    return res.status(400).json({ error: "warehouseId, productId, and a non-negative countedQty are required" });
  }

  const result = await prisma.$transaction(async tx => {
    const inv = await tx.inventory.findUnique({ where: { warehouseId_productId: { warehouseId, productId } } });
    const systemQty = inv?.quantity ?? 0;
    const variance = countedQty - systemQty;

    await tx.inventory.upsert({
      where: { warehouseId_productId: { warehouseId, productId } },
      update: { quantity: countedQty },
      create: { warehouseId, productId, quantity: countedQty },
    });

    const recon = await tx.reconciliation.create({
      data: {
        warehouseId, productId, systemQty, countedQty, variance,
        note: note?.trim() || "", recordedById: req.user!.userId,
      },
    });

    if (variance !== 0) {
      await tx.stockTransaction.create({
        data: {
          warehouseId, productId,
          direction: variance > 0 ? "IN" : "OUT",
          quantity: Math.abs(variance),
          reason: `Reconciliation adjustment${note ? `: ${note.trim()}` : ""}`,
          source: "MANUAL",
          recordedById: req.user!.userId,
        },
      });
    }

    return recon;
  }, { maxWait: 10000, timeout: 20000 });

  res.status(201).json(result);
});
