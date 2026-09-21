# StockWise Hub

Build a mobile-first web app for an import business that has two distinct sides: an internal stock management system, and a public online storefront. This is fundamentally a stock accountability system — the core purpose is to know exactly how much of each product is in each warehouse, and to make sure no stock can disappear without a clear, permanent, traceable record.

USERS & ROLES

Three types of users:

- Owner/Admin: full access. Only role that can create warehouses, add products, record imports, record stock withdrawals, view all reports, view the full audit trail, and manage staff accounts. This is deliberate — staff should never be able to create or edit a stock record, so there's no way for a false entry to hide theft.

- Staff: read-only. Can view current stock levels for warehouses they're assigned to, and see the product catalog. Cannot create, edit, or delete anything.

- Customer: no login required. Can only browse the public storefront and place orders.

PART A — INTERNAL SYSTEM (Owner/Admin + Staff)

1. Login page — email + password, redirects based on role.

2. Dashboard (Owner/Admin) — total stock count across all warehouses, a card per warehouse showing product count and total units, a "recent activity" feed of the last 10 stock transactions (who did what, when), and a notifications panel showing recent online orders.

3. Warehouses page — list of warehouses (name, location). Clicking one shows every product currently stocked there with quantity on hand. Owner/Admin can add/edit warehouses here.

4. Products page — catalog of products (name, unit of measure, price for the storefront). Owner/Admin can add new products here.

5. Record Import page (Owner/Admin only) — log a new shipment: date, supplier reference, then a repeatable section to split the shipment across warehouses (e.g. "Product: Sneakers, Quantity: 5000, Warehouse: Warehouse A" — allow multiple rows before submitting one shipment).

6. Record Withdrawal page (Owner/Admin only) — select warehouse, select product (only show products with stock in that warehouse), enter quantity, enter a reason/note. Show current stock before submitting and confirm the new level after. Include a visible "Offline" indicator/badge concept — design this page so it looks like it would work even with no connection (e.g. a small "saved, will sync" state), since this page needs to work in warehouses with poor signal.

7. Transaction History / Audit Trail page — searchable, filterable table of every stock movement: date, warehouse, product, direction (IN/OUT), quantity, source (Owner/Admin manual entry vs automatic online order), reason, and — for manual entries — who recorded it. Filters by warehouse, product, and date range. Read-only for everyone, no editing or deleting rows, ever.

8. Alerts page — low-stock warnings (products below a threshold) and flagged unusual withdrawals (larger than the typical pattern for that warehouse/product), each with a "mark as reviewed" action.

9. Staff Management page (Owner/Admin only) — list of staff accounts, add new staff, assign them to specific warehouses.

PART B — PUBLIC STOREFRONT (no login)

10. Storefront/catalog page — grid of products with photos (use placeholders), name, price, and live combined stock across all warehouses (just show "In Stock" / "Low Stock" / "Out of Stock" rather than exposing exact internal numbers to the public). Search and filter by category.

11. Product detail page — larger image, price, description, quantity selector, add to cart.

12. Cart and checkout page — review items, enter customer name/phone/email/delivery info, proceed to payment. Design a clean "Pay with Paystack" button as the final step (mock the actual payment call for now).

13. Order confirmation page — order summary, confirmation message, note that the business owner has been notified.

DESIGN DIRECTION

Two visually distinct zones sharing one design language: the internal system should feel calm, professional, and trustworthy (navy/slate blue, clear data tables, generous whitespace, persistent sidebar nav) — this handles real accountability, avoid anything playful or gimmicky. The public storefront can be slightly warmer and more retail-like (still clean, product-photo-forward, clear pricing) since it's customer-facing. Mobile-first throughout — most Owner/Admin usage and all customer browsing will happen on a phone. Keep the internal system's UI especially simple and low-jargon (e.g. "Take out stock" not "Debit inventory") since the primary user may not be very tech-comfortable — big touch targets, minimal steps, clear confirmations.

DATA MODEL (for reference, use mock data for now)

Company, User (role: OWNER_ADMIN/STAFF), Warehouse, Product (with price), ImportShipment, Allocation (shipment → warehouse + product + quantity), Inventory (warehouse + product → current quantity), StockTransaction (warehouse, product, direction, quantity, reason, timestamp, source: MANUAL or ONLINE_ORDER, recordedBy: user or null for system), Order (customer info, items, total, payment status), Notification (type, message, read/unread, timestamp).

Use mock/dummy data to make all pages functional and demonstrable for now — I will connect it to a real Node.js/Express + PostgreSQL/Prisma backend afterward, plus real Paystack integration and offline sync. Keep all API calls isolated in one place (a single api.js or services folder) so it's easy to swap mock data for real calls later, rather than fetch calls scattered across components.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/03870627-89c4-4d26-8055-f49fd67c345f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
