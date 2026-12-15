/**
 * Rate-limiting mémoire par instance (Phase A — PLAN.md §A2/§7).
 * Suffisant contre le brute-force de base ; à remplacer par un compteur
 * distribué (Upstash Redis) dès que le trafic serverless le justifiera (Phase E).
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number };

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (bucket.count >= limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { ok: true };
}

/** Clé IP + suffixe métier (identifiant, e-mail…). IP derrière proxy Vercel. */
export function rateLimitKey(
  request: Request,
  prefix: string,
  extra = "",
): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return `${prefix}:${ip}:${extra.toLowerCase()}`;
}
