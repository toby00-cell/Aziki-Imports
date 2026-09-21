import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireOwner } from "../lib/authMiddleware";

export const catalogRouter = Router();
// NOTE: no router-wide requireAuth here (unlike the other routers) — GET
// /products must stay public for the storefront. Every other route below
// adds requireAuth explicitly instead.

/** Warehouses visible to the current user — all of them for Owner/Admin,
 * only assigned ones for Staff (mirrors the fix already applied to
 * Transaction History on the frontend — ER-05). */
catalogRouter.get("/warehouses", requireAuth, async (req, res) => {
  const isStaff = req.user!.role === "STAFF";
  const warehouses = await prisma.warehouse.findMany({
    where: isStaff ? { staff: { some: { userId: req.user!.userId } } } : undefined,
    orderBy: { name: "asc" },
  });
  res.json(warehouses);
});

catalogRouter.post("/warehouses", requireAuth, requireOwner, async (req, res) => {
  const { name, location } = req.body as { name?: string; location?: string };
  if (!name?.trim() || !location?.trim()) {
    return res.status(400).json({ error: "name and location are required" });
  }
  const w = await prisma.warehouse.create({ data: { name: name.trim(), location: location.trim() } });
  res.status(201).json(w);
});

catalogRouter.get("/products", async (_req, res) => {
  const products = await prisma.product.findMany({ orderBy: { name: "asc" } });
  res.json(products);
});

catalogRouter.post("/products", requireAuth, requireOwner, async (req, res) => {
  const { name, unit, price, category, description, image, lowStockThreshold } = req.body as {
    name?: string; unit?: string; price?: number; category?: string;
    description?: string; image?: string; lowStockThreshold?: number;
  };
  if (!name?.trim() || !category?.trim() || price == null) {
    return res.status(400).json({ error: "name, category, and price are required" });
  }
  const p = await prisma.product.create({
    data: {
      name: name.trim(), unit: unit || "pc", price, category: category.trim(),
      description: description || "", image: image || "",
      lowStockThreshold: lowStockThreshold ?? 100,
    },
  });
  res.status(201).json(p);
});

catalogRouter.put("/products/:id", requireAuth, requireOwner, async (req, res) => {
  const id = req.params.id as string;
  const { name, unit, price, category, description, image, lowStockThreshold } = req.body as {
    name?: string; unit?: string; price?: number; category?: string;
    description?: string; image?: string; lowStockThreshold?: number;
  };
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: "Product not found" });
  if (!name?.trim() || !category?.trim() || price == null) {
    return res.status(400).json({ error: "name, category, and price are required" });
  }
  const updated = await prisma.product.update({
    where: { id },
    data: {
      name: name.trim(), unit: unit || existing.unit, price, category: category.trim(),
      description: description ?? existing.description, image: image ?? existing.image,
      lowStockThreshold: lowStockThreshold ?? existing.lowStockThreshold,
    },
  });
  res.json(updated);
});

/**
 * Deleting a product is only allowed if it has no real history attached —
 * removing a product that already has transactions, orders, or requests
 * against it would destroy part of the permanent audit trail this whole
 * project exists to protect. Genuinely unused/test products can still be
 * cleaned up; anything with real activity has to stay (rename/deprioritize
 * it instead of deleting).
 */
catalogRouter.delete("/products/:id", requireAuth, requireOwner, async (req, res) => {
  const id = req.params.id as string;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: "Product not found" });

  const [txCount, orderItemCount, allocationCount, reconCount, requestCount] = await Promise.all([
    prisma.stockTransaction.count({ where: { productId: id } }),
    prisma.orderItem.count({ where: { productId: id } }),
    prisma.allocation.count({ where: { productId: id } }),
    prisma.reconciliation.count({ where: { productId: id } }),
    prisma.withdrawalRequest.count({ where: { productId: id } }),
  ]);
  const totalHistory = txCount + orderItemCount + allocationCount + reconCount + requestCount;
  if (totalHistory > 0) {
    return res.status(409).json({
      error: `Can't delete "${existing.name}" — it has ${totalHistory} recorded transaction(s)/order(s)/request(s) attached. ` +
        `Deleting it would destroy part of the permanent audit trail. Edit it instead if it needs to change.`,
    });
  }

  await prisma.inventory.deleteMany({ where: { productId: id } }); // safe: zero-quantity rows only reach here if no transactions ever touched them
  await prisma.alert.deleteMany({ where: { productId: id } });
  await prisma.product.delete({ where: { id } });
  res.json({ ok: true });
});

/** Per-warehouse inventory, scoped to what a Staff member can actually see
 * (they can't reach a warehouse's page at all if it's not theirs, but this
 * is enforced server-side too, not just hidden client-side). */
catalogRouter.get("/warehouses/:id/inventory", requireAuth, async (req, res) => {
  const id = req.params.id as string;
  if (req.user!.role === "STAFF") {
    const assigned = await prisma.warehouseStaff.findUnique({
      where: { userId_warehouseId: { userId: req.user!.userId, warehouseId: id } },
    });
    if (!assigned) return res.status(403).json({ error: "Not assigned to this warehouse" });
  }
  const rows = await prisma.inventory.findMany({
    where: { warehouseId: id, quantity: { gt: 0 } },
    include: { product: true },
    orderBy: { product: { name: "asc" } },
  });
  res.json(rows.map(r => ({ product: r.product, quantity: r.quantity })));
});

/** Dashboard summary: per-warehouse product count + total units. */
catalogRouter.get("/warehouses-summary", requireAuth, async (req, res) => {
  const isStaff = req.user!.role === "STAFF";
  const warehouses = await prisma.warehouse.findMany({
    where: isStaff ? { staff: { some: { userId: req.user!.userId } } } : undefined,
    include: { inventory: true },
    orderBy: { name: "asc" },
  });
  res.json(warehouses.map(w => ({
    warehouse: { id: w.id, name: w.name, location: w.location },
    productCount: w.inventory.filter(i => i.quantity > 0).length,
    totalUnits: w.inventory.reduce((s, i) => s + i.quantity, 0),
  })));
});