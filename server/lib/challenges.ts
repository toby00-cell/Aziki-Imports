// Short-lived login challenges (the 6-digit code step). Kept in memory,
// same approach the Phase 1 mock used — these are meant to live for a few
// minutes at most, so a server restart clearing them is an acceptable
// trade-off for the simplicity this brings. If the app is ever run across
// multiple server instances (horizontal scaling), this would need to move
// to a shared store (e.g. the database, or Redis) instead.

interface Challenge {
    userId: string;
    code: string;
    expiresAt: number;
  }
  
  const challenges = new Map<string, Challenge>();
  
  export function createChallenge(userId: string, code: string, ttlMs = 5 * 60 * 1000): string {
    const challengeId = "ch_" + Math.random().toString(36).slice(2, 12);
    challenges.set(challengeId, { userId, code, expiresAt: Date.now() + ttlMs });
    return challengeId;
  }
  
  export function consumeChallenge(challengeId: string, code: string): { ok: true; userId: string } | { ok: false; error: string } {
    const ch = challenges.get(challengeId);
    if (!ch) return { ok: false, error: "Verification session expired. Start again." };
    if (Date.now() > ch.expiresAt) {
      challenges.delete(challengeId);
      return { ok: false, error: "Code expired. Request a new one." };
    }
    if (code.trim() !== ch.code) return { ok: false, error: "Incorrect verification code" };
    challenges.delete(challengeId);
    return { ok: true, userId: ch.userId };
  }
  