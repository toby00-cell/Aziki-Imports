import { Router } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";
import { requireAuth, requireOwner } from "../lib/authMiddleware";

export const staffRouter = Router();
staffRouter.use(requireAuth, requireOwner);

staffRouter.get("/", async (_req, res) => {
  const staff = await prisma.user.findMany({
    where: { role: "STAFF" },
    select: { id: true, name: true, email: true, createdAt: true, warehouses: { include: { warehouse: true } } },
    orderBy: { name: "asc" },
  });
  res.json(staff.map(s => ({
    id: s.id, name: s.name, email: s.email, createdAt: s.createdAt,
    warehouses: s.warehouses.map(w => w.warehouse),
  })));
});

staffRouter.post("/", async (req, res) => {
  const { name, email, password, warehouseIds } = req.body as {
    name?: string; email?: string; password?: string; warehouseIds?: string[];
  };
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    return res.status(400).json({ error: "name, email, and a password (6+ chars) are required" });
  }
  const existing = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (existing) return res.status(409).json({ error: "A user with this email already exists" });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name: name.trim(), email: email.trim().toLowerCase(), passwordHash, role: "STAFF",
      warehouses: { create: (warehouseIds || []).map(warehouseId => ({ warehouseId })) },
    },
    select: { id: true, name: true, email: true, createdAt: true },
  });
  res.status(201).json(user);
});

/** Replace a staff member's warehouse assignments entirely with the given list. */
staffRouter.put("/:id/warehouses", async (req, res) => {
  const id = req.params.id as string;
  const { warehouseIds } = req.body as { warehouseIds?: string[] };
  if (!Array.isArray(warehouseIds)) return res.status(400).json({ error: "warehouseIds must be an array" });

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== "STAFF") return res.status(404).json({ error: "Staff member not found" });

  await prisma.$transaction([
    prisma.warehouseStaff.deleteMany({ where: { userId: id } }),
    prisma.warehouseStaff.createMany({ data: warehouseIds.map(warehouseId => ({ userId: id, warehouseId })) }),
  ]);
  res.json({ ok: true });
});