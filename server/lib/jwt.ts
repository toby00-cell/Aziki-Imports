import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error(
    "JWT_SECRET is not set. Add a long, random value to your .env file, e.g.:\n" +
    "JWT_SECRET=\"" + require("crypto").randomBytes(32).toString("hex") + "\""
  );
}

export interface AuthTokenPayload {
  userId: string;
  role: "OWNER_ADMIN" | "STAFF";
}

export function signToken(payload: AuthTokenPayload): string {
  // 8 hours: long enough for a work shift, short enough that a lost/stolen
  // token doesn't stay valid indefinitely.
  return jwt.sign(payload, JWT_SECRET!, { expiresIn: "8h" });
}

export function verifyToken(token: string): AuthTokenPayload {
  return jwt.verify(token, JWT_SECRET!) as AuthTokenPayload;
}
