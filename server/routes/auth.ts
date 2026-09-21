import { Router } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";
import { signToken } from "../lib/jwt";
import { createChallenge, consumeChallenge } from "../lib/challenges";

export const authRouter = Router();

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  const head = name.slice(0, 2);
  return `${head}${"•".repeat(Math.max(1, name.length - 2))}@${domain}`;
}

async function withWarehouseIds(user: { id: string; name: string; email: string; role: string }) {
  if (user.role !== "STAFF") return { ...user, warehouseIds: [] as string[] };
  const assignments = await prisma.warehouseStaff.findMany({ where: { userId: user.id } });
  return { ...user, warehouseIds: assignments.map(a => a.warehouseId) };
}

/** Step 1: verify credentials + owner device policy, then issue a 6-digit code. */
authRouter.post("/start-login", async (req, res) => {
  const { email, password, deviceId } = req.body as { email?: string; password?: string; deviceId?: string };
  if (!email || !password || !deviceId) {
    return res.status(400).json({ error: "email, password, and deviceId are required" });
  }

  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const passwordOk = await bcrypt.compare(password, user.passwordHash);
  if (!passwordOk) return res.status(401).json({ error: "Invalid credentials" });

  if (user.role === "OWNER_ADMIN" && user.ownerDeviceId && user.ownerDeviceId !== deviceId) {
    return res.status(403).json({
      error: "Owner access is locked to a registered device. Sign in from your own device.",
      locked: true,
    });
  }

  // Trusted-device fast path: if this exact device has already completed
  // 2FA for this user before, skip straight to issuing a token.
  const trusted = await prisma.trustedDevice.findUnique({
    where: { userId_deviceId: { userId: user.id, deviceId } },
  });
  if (trusted) {
    const token = signToken({ userId: user.id, role: user.role });
    return res.json({
      trusted: true,
      token,
      user: await withWarehouseIds(user),
    });
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const challengeId = createChallenge(user.id, code);

  // NOTE: no real SMS/email provider is wired up yet (flagged in Chapter 4/5
  // as a Phase 2 item). Until then, the code is returned directly in this
  // dev response so the app remains testable — this must NOT ship to a real
  // deployment without a real delivery channel replacing this.
  return res.json({
    trusted: false,
    challengeId,
    maskedEmail: maskEmail(user.email),
    devCode: code,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  });
});

/** Step 2: verify the 6-digit code, bind the owner device if applicable, issue a token. */
authRouter.post("/verify-code", async (req, res) => {
  const { challengeId, code, deviceId, rememberDevice } = req.body as {
    challengeId?: string; code?: string; deviceId?: string; rememberDevice?: boolean;
  };
  if (!challengeId || !code || !deviceId) {
    return res.status(400).json({ error: "challengeId, code, and deviceId are required" });
  }

  const result = consumeChallenge(challengeId, code);
  if (!result.ok) return res.status(401).json({ error: result.error });

  const user = await prisma.user.findUnique({ where: { id: result.userId } });
  if (!user) return res.status(401).json({ error: "Invalid session" });

  if (user.role === "OWNER_ADMIN" && !user.ownerDeviceId) {
    await prisma.user.update({ where: { id: user.id }, data: { ownerDeviceId: deviceId } });
  }

  if (rememberDevice) {
    await prisma.trustedDevice.upsert({
      where: { userId_deviceId: { userId: user.id, deviceId } },
      update: {},
      create: { userId: user.id, deviceId },
    });
  }

  const token = signToken({ userId: user.id, role: user.role });
  return res.json({
    token,
    user: await withWarehouseIds(user),
  });
});