import type { Prisma } from "@prisma/client";

// How much larger than the historical average a withdrawal needs to be
// before it's flagged as unusual. Requires at least MIN_SAMPLE prior
// withdrawals for the same warehouse+product, so a product's first-ever
// withdrawal is never flagged purely for lack of history to compare against.
const UNUSUAL_MULTIPLIER = 3;
const MIN_SAMPLE = 3;

/**
 * Checks whether the withdrawal just recorded should raise a low-stock
 * and/or unusual-withdrawal alert, and creates one if so (skipping if an
 * unreviewed alert of that type already exists for the same product, so a
 * string of withdrawals doesn't spam duplicate alerts).
 *
 * Must be called with the *same* transaction client used to record the
 * withdrawal itself, so the check sees the post-withdrawal stock level
 * consistently even under concurrent requests.
 */
export async function checkAndCreateAlerts(
  tx: Prisma.TransactionClient,
  warehouseId: string,
  productId: string,
  quantity: number
) {
  const product = await tx.product.findUnique({ where: { id: productId } });
  if (!product) return;

  // --- Low stock: combined stock across every warehouse vs. threshold ---
  const inventoryRows = await tx.inventory.findMany({ where: { productId } });
  const combinedStock = inventoryRows.reduce((s, r) => s + r.quantity, 0);

  if (combinedStock < product.lowStockThreshold) {
    const existing = await tx.alert.findFirst({
      where: { type: "LOW_STOCK", productId, reviewed: false },
    });
    if (!existing) {
      await tx.alert.create({
        data: {
          type: "LOW_STOCK",
          productId,
          message: `${product.name} is low on stock (${combinedStock} ${product.unit} left, threshold ${product.lowStockThreshold})`,
        },
      });
    }
  }

  // --- Unusual withdrawal: this quantity vs. historical average for this
  //     exact warehouse+product pair ---
  const priorWithdrawals = await tx.stockTransaction.findMany({
    where: { warehouseId, productId, direction: "OUT" },
    select: { quantity: true },
    orderBy: { date: "desc" },
    take: 50, // recent history is enough; avoids scanning unbounded history
  });

  if (priorWithdrawals.length >= MIN_SAMPLE) {
    const avg = priorWithdrawals.reduce((s, t) => s + t.quantity, 0) / priorWithdrawals.length;
    if (quantity > avg * UNUSUAL_MULTIPLIER) {
      const existing = await tx.alert.findFirst({
        where: { type: "UNUSUAL_WITHDRAWAL", productId, warehouseId, reviewed: false },
      });
      if (!existing) {
        await tx.alert.create({
          data: {
            type: "UNUSUAL_WITHDRAWAL",
            warehouseId,
            productId,
            message: `Unusual withdrawal: ${quantity} ${product.name} (recent average ${Math.round(avg)})`,
          },
        });
      }
    }
  }
}
