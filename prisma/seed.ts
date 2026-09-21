// Seeds the real database with the exact same starting data the Phase 1
// mock used (src/services/api.ts), so the Phase 2 backend starts from an
// identical, known state. Passwords are real bcrypt hashes here — the mock's
// "any password works" demo shortcut does not carry over to Phase 2.
//
// Run with: npx prisma db seed
// (configured via the "prisma.seed" entry in package.json — see setup notes)

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // ---- Users ----
  // NOTE: these are demo passwords for development/testing only. Change
  // them (or better, delete these accounts and create real ones) before
  // any real deployment.
  const ownerPasswordHash = await bcrypt.hash("owner-demo-pass", 10);
  const staffPasswordHash = await bcrypt.hash("staff-demo-pass", 10);

  const owner = await prisma.user.upsert({
    where: { email: "owner@import.co" },
    update: {},
    create: {
      name: "Amaka Okafor",
      email: "owner@import.co",
      passwordHash: ownerPasswordHash,
      role: "OWNER_ADMIN",
    },
  });

  const staff1 = await prisma.user.upsert({
    where: { email: "staff@import.co" },
    update: {},
    create: {
      name: "Tunde Balogun",
      email: "staff@import.co",
      passwordHash: staffPasswordHash,
      role: "STAFF",
    },
  });

  const staff2 = await prisma.user.upsert({
    where: { email: "chidinma@import.co" },
    update: {},
    create: {
      name: "Chidinma Eze",
      email: "chidinma@import.co",
      passwordHash: staffPasswordHash,
      role: "STAFF",
    },
  });

  // ---- Warehouses ----
  const w1 = await prisma.warehouse.upsert({
    where: { id: "w1" }, update: {},
    create: { id: "w1", name: "Lagos Mega-Hub", location: "Apapa, Lagos" },
  });
  const w2 = await prisma.warehouse.upsert({
    where: { id: "w2" }, update: {},
    create: { id: "w2", name: "Ikeja Distribution", location: "Ikeja, Lagos" },
  });
  const w3 = await prisma.warehouse.upsert({
    where: { id: "w3" }, update: {},
    create: { id: "w3", name: "Port Harcourt Terminal", location: "Rumuola, PH" },
  });

  // ---- Staff warehouse assignments (mirrors User.warehouseIds in the mock) ----
  // Tunde: ["w1"], Chidinma: ["w2", "w3"]
  await prisma.warehouseStaff.upsert({
    where: { userId_warehouseId: { userId: staff1.id, warehouseId: w1.id } },
    update: {}, create: { userId: staff1.id, warehouseId: w1.id },
  });
  await prisma.warehouseStaff.upsert({
    where: { userId_warehouseId: { userId: staff2.id, warehouseId: w2.id } },
    update: {}, create: { userId: staff2.id, warehouseId: w2.id },
  });
  await prisma.warehouseStaff.upsert({
    where: { userId_warehouseId: { userId: staff2.id, warehouseId: w3.id } },
    update: {}, create: { userId: staff2.id, warehouseId: w3.id },
  });

  // ---- Products ----
  // price is in kobo (naira minor units) — mock values were already in kobo
  // (e.g. 148500 = ₦1,485.00), so these carry over unchanged.
  const productData = [
    { id: "p1", name: "Aziki Pro Scanner X1", unit: "pc", price: 148500, category: "Scanning",
      description: "Rugged 2D barcode scanner with Bluetooth base, 12-hour shift battery and drop-tested housing.",
      image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&q=70", lowStockThreshold: 120 },
    { id: "p2", name: "Thermal Label Rolls", unit: "roll", price: 6500, category: "Consumables",
      description: "Direct thermal 4x6 labels, 500 per roll. Smudge-resistant, adhesive rated for cold storage.",
      image: "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=600&q=70", lowStockThreshold: 500 },
    { id: "p3", name: "Heavy Duty Trolley", unit: "pc", price: 92000, category: "Handling",
      description: "350kg-rated steel platform trolley with puncture-proof wheels and folding handle.",
      image: "https://images.unsplash.com/photo-1553413077-190dd305871c?w=600&q=70", lowStockThreshold: 60 },
    { id: "p4", name: "Inventory Terminal T7", unit: "pc", price: 265000, category: "Terminals",
      description: "Handheld Android stock terminal, 6\" sunlight-readable screen, integrated scan engine and Wi-Fi 6.",
      image: "https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&q=70", lowStockThreshold: 40 },
    { id: "p5", name: "Eco-Pack Cartons", unit: "pack", price: 8200, category: "Packaging",
      description: "Recycled double-wall shipping cartons, pack of 25. Flat-packed for storage.",
      image: "https://images.unsplash.com/photo-1595246140625-573b715d11dc?w=600&q=70", lowStockThreshold: 400 },
    { id: "p6", name: "Precision Servo Core v4", unit: "pc", price: 187500, category: "Components",
      description: "Conveyor drive servo module with encoder feedback and sealed IP65 gearbox.",
      image: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600&q=70", lowStockThreshold: 50 },
  ];

  for (const p of productData) {
    await prisma.product.upsert({ where: { id: p.id }, update: {}, create: p });
  }

  // ---- Inventory (warehouseId::productId -> quantity, from the mock) ----
  const inventoryData: [string, string, number][] = [
    ["w1", "p1", 1250], ["w1", "p2", 3400], ["w1", "p3", 420], ["w1", "p4", 60],
    ["w2", "p1", 800], ["w2", "p2", 2100], ["w2", "p5", 900], ["w2", "p6", 220],
    ["w3", "p3", 90], ["w3", "p4", 340], ["w3", "p5", 410], ["w3", "p6", 45],
  ];

  for (const [warehouseId, productId, quantity] of inventoryData) {
    await prisma.inventory.upsert({
      where: { warehouseId_productId: { warehouseId, productId } },
      update: { quantity },
      create: { warehouseId, productId, quantity },
    });
  }

  console.log("Seed complete:");
  console.log(`  Users: ${owner.name} (Owner), ${staff1.name} (Staff), ${staff2.name} (Staff)`);
  console.log(`  Warehouses: ${w1.name}, ${w2.name}, ${w3.name}`);
  console.log(`  Products: ${productData.length}`);
  console.log(`  Inventory rows: ${inventoryData.length}`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });