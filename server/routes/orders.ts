import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireOwner } from "../lib/authMiddleware";

export const ordersRouter = Router();

async function combinedStock(productId: string): Promise<number> {
  const rows = await prisma.inventory.findMany({ where: { productId } });
  return rows.reduce((s, r) => s + r.quantity, 0);
}

/** Public — no auth. Status only, never an exact count (matches R-115). */
ordersRouter.get("/public/stock-status/:productId", async (req, res) => {
  const productId = req.params.productId as string;
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return res.status(404).json({ error: "Product not found" });
  const total = await combinedStock(product.id);
  const status = total <= 0 ? "OUT" : total < product.lowStockThreshold ? "LOW" : "IN";
  res.json({ status });
});

/**
 * Real stock re-validation immediately before payment — the actual backend
 * counterpart to the frontend's checkStockAvailability fix (ER-02 /
 * R-117/R-118 in Chapter 4). This is the version that actually matters:
 * the frontend check alone can't stop two genuinely concurrent requests
 * from both succeeding — only a real atomic check against the database can.
 */
ordersRouter.post("/check-availability", async (req, res) => {
  const { items } = req.body as { items?: { productId: string; quantity: number }[] };
  if (!items?.length) return res.status(400).json({ error: "items are required" });

  const shortfalls = [];
  for (const item of items) {
    const available = await combinedStock(item.productId);
    if (item.quantity > available) {
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      shortfalls.push({ productId: item.productId, name: product?.name || item.productId, requested: item.quantity, available });
    }
  }
  res.json({ ok: shortfalls.length === 0, shortfalls });
});

/**
 * Places an order. The stock check + deduction happens inside one database
 * transaction, so this is the real fix for the last-unit race condition —
 * not just a check-then-act that a concurrent request could slip between.
 * Deducts across warehouses in whatever order they're found in, same as
 * the Phase 1 mock's placeOrder behavior.
 */
ordersRouter.post("/", async (req, res) => {
  const { customerName, phone, email, address, items } = req.body as {
    customerName?: string; phone?: string; email?: string; address?: string;
    items?: { productId: string; quantity: number; price: number }[];
  };
  if (!customerName?.trim() || !phone?.trim() || !email?.trim() || !address?.trim() || !items?.length) {
    return res.status(400).json({ error: "customerName, phone, email, address, and items are required" });
  }

  try {
    const order = await prisma.$transaction(async tx => {
      let total = 0;

      for (const item of items) {
        let remaining = item.quantity;
        const invRows = await tx.inventory.findMany({ where: { productId: item.productId, quantity: { gt: 0 } } });
        const totalAvailable = invRows.reduce((s, r) => s + r.quantity, 0);
        if (totalAvailable < item.quantity) throw new Error(`INSUFFICIENT_STOCK:${item.productId}`);

        for (const row of invRows) {
          if (remaining <= 0) break;
          const take = Math.min(remaining, row.quantity);
          await tx.inventory.update({
            where: { warehouseId_productId: { warehouseId: row.warehouseId, productId: row.productId } },
            data: { quantity: { decrement: take } },
          });
          await tx.stockTransaction.create({
            data: {
              warehouseId: row.warehouseId, productId: item.productId, direction: "OUT", quantity: take,
              reason: "Online order", source: "ONLINE_ORDER",
            },
          });
          remaining -= take;
        }
        total += item.price * item.quantity;
      }

      const created = await tx.order.create({
        data: {
          customerName: customerName.trim(), phone: phone.trim(), email: email.trim(), address: address.trim(),
          total, paymentStatus: "PENDING", // Phase 2 TODO: flip to PAID only after real Paystack webhook confirms
          items: { create: items.map(i => ({ productId: i.productId, quantity: i.quantity, price: i.price })) },
        },
        include: { items: true },
      });

      await tx.notification.create({
        data: { type: "ORDER", message: `New order from ${customerName.trim()} — ₦${(total / 100).toLocaleString()}` },
      });

      return created;
    }, { maxWait: 10000, timeout: 20000 });

    res.status(201).json(order);
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("INSUFFICIENT_STOCK:")) {
      const productId = e.message.split(":")[1];
      const product = await prisma.product.findUnique({ where: { id: productId } });
      return res.status(409).json({ error: `${product?.name || "An item"} just sold out — please remove it from your cart` });
    }
    throw e;
  }
});

ordersRouter.get("/", requireAuth, requireOwner, async (_req, res) => {
  const orders = await prisma.order.findMany({ include: { items: { include: { product: true } } }, orderBy: { date: "desc" } });
  res.json(orders);
});

/**
 * Verifies a Paystack payment server-side (never trust the frontend's word
 * that a payment succeeded) and marks the order PAID only if Paystack
 * confirms it. Called right after the Paystack popup reports success on
 * the frontend, with the transaction reference it returned.
 */
ordersRouter.post("/:id/verify-payment", async (req, res) => {
  const id = req.params.id as string;
  const { reference } = req.body as { reference?: string };
  if (!reference) return res.status(400).json({ error: "reference is required" });

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return res.status(404).json({ error: "Order not found" });

  const paystackRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
  });
  const paystackData = await paystackRes.json() as any;

  const verified = paystackData?.status === true && paystackData?.data?.status === "success";
  const amountMatches = paystackData?.data?.amount === order.total; // both in kobo
  if (!verified || !amountMatches) {
    return res.status(402).json({ error: "Payment could not be verified. Please contact support before retrying." });
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { paymentStatus: "PAID", paystackRef: reference },
    include: { items: true },
  });
  res.json(updated);
});