import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../lib/authMiddleware";

export const alertsRouter = Router();
alertsRouter.use(requireAuth);

alertsRouter.get("/", async (req, res) => {
  let warehouseFilter: string[] | undefined;
  if (req.user!.role === "STAFF") {
    const assignments = await prisma.warehouseStaff.findMany({ where: { userId: req.user!.userId } });
    warehouseFilter = assignments.map(a => a.warehouseId);
  }

  const rows = await prisma.alert.findMany({
    where: warehouseFilter
      ? { OR: [{ warehouseId: { in: warehouseFilter } }, { warehouseId: null }] }
      : undefined,
    include: { warehouse: true, product: true },
    orderBy: { timestamp: "desc" },
  });
  res.json(rows);
});

alertsRouter.post("/:id/review", async (req, res) => {
  const id = req.params.id as string;
  const alert = await prisma.alert.findUnique({ where: { id } });
  if (!alert) return res.status(404).json({ error: "Alert not found" });
  await prisma.alert.update({ where: { id }, data: { reviewed: true } });
  res.json({ ok: true });
});