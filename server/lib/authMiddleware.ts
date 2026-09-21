import type { Request, Response, NextFunction } from "express";
import { verifyToken, type AuthTokenPayload } from "./jwt";

// Augment Express's Request type so req.user is typed everywhere it's used.
declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid Authorization header" });
  }
  try {
    req.user = verifyToken(header.slice("Bearer ".length));
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireOwner(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== "OWNER_ADMIN") {
    return res.status(403).json({ error: "Owner/Admin access required" });
  }
  next();
}
