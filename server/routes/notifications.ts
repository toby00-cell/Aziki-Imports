import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../lib/authMiddleware";

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

/** Owner/Admin sees untargeted (order/system) notifications + any addressed
 * to them; Staff see only ones addressed to them (request decisions). */
notificationsRouter.get("/", async (req, res) => {
  const rows = await prisma.notification.findMany({
    where: req.user!.role === "OWNER_ADMIN"
      ? { OR: [{ targetUserId: null }, { targetUserId: req.user!.userId }] }
      : { targetUserId: req.user!.userId },
    orderBy: { timestamp: "desc" },
    take: 50,
  });
  res.json(rows);
});

notificationsRouter.post("/:id/read", async (req, res) => {
  const id = req.params.id as string;
  await prisma.notification.update({ where: { id }, data: { read: true } });
  res.json({ ok: true });
});