// Single shared Prisma Client instance for the whole server.
// Creating a new PrismaClient per request would exhaust database
// connections quickly — this pattern (one client, reused everywhere)
// is the standard approach for a long-running Node/Express process.

import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
