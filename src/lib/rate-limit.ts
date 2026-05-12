const attempts = new Map<string, { count: number; lockedUntil: number }>();

const MAX_ATTEMPTS = 8;
const LOCKOUT_MS = 15 * 60 * 1000;

export function checkRateLimit(ip: string): { allowed: boolean; retryAfterMs?: number } {
  const entry = attempts.get(ip);
  if (!entry) {
    attempts.set(ip, { count: 1, lockedUntil: 0 });
    return { allowed: true };
  }

  if (entry.lockedUntil > Date.now()) {
    return { allowed: false, retryAfterMs: entry.lockedUntil - Date.now() };
  }

  if (entry.lockedUntil > 0 && entry.lockedUntil <= Date.now()) {
    entry.count = 0;
    entry.lockedUntil = 0;
  }

  entry.count += 1;

  if (entry.count >= MAX_ATTEMPTS) {
    entry.lockedUntil = Date.now() + LOCKOUT_MS;
    return { allowed: false, retryAfterMs: LOCKOUT_MS };
  }

  return { allowed: true };
}

export function resetRateLimit(ip: string) {
  attempts.delete(ip);
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of attempts) {
    if (entry.lockedUntil > 0 && entry.lockedUntil <= now) {
      attempts.delete(ip);
    }
  }
}, 60 * 1000);
