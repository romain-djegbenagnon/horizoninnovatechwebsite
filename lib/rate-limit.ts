/**
 * Rate-limiting (Phase E — PLAN.md §7).
 * - Si UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN sont définis :
 *   compteur distribué Redis (fenêtre fixe alignée, INCR atomique) —
 *   valable en serverless multi-instance.
 * - Sinon repli mémoire par instance (dev et petits déploiements),
 *   comportement historique. Toute erreur Redis retombe aussi sur la
 *   mémoire (fail-open journalisé une seule fois) : mieux vaut un
 *   compteur local qu'un service indisponible.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();
let redisWarned = false;

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number };

function memoryCheck(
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

function redisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

async function checkRedis(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult | null> {
  const cfg = redisConfig();
  if (!cfg) return null;

  const now = Date.now();
  const windowIndex = Math.floor(now / windowMs);
  const redisKey = `rl:${key}:${windowIndex}`;
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["PTTL", redisKey],
      ]),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as Array<{ result?: unknown }>;
    const count = data?.[0]?.result;
    if (typeof count !== "number") return null;

    let pttl = typeof data?.[1]?.result === "number" ? (data[1].result as number) : -1;
    if (count === 1 && pttl < 0) {
      // Première touche de la fenêtre : poser l'expiration (best effort).
      pttl = windowMs;
      void fetch(`${cfg.url}/pexpire/${encodeURIComponent(redisKey)}/${windowMs}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${cfg.token}` },
      }).catch(() => undefined);
    }

    if (count > limit) {
      const windowRetry = Math.max(
        1,
        Math.ceil(((windowIndex + 1) * windowMs - now) / 1000),
      );
      return {
        ok: false,
        retryAfterSeconds: pttl > 0 ? Math.max(1, Math.ceil(pttl / 1000)) : windowRetry,
      };
    }
    return { ok: true };
  } catch {
    if (!redisWarned) {
      redisWarned = true;
      console.warn("[rate-limit] Redis injoignable, repli mémoire par instance.");
    }
    return null;
  }
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const redisResult = await checkRedis(key, limit, windowMs);
  if (redisResult) return redisResult;
  return memoryCheck(key, limit, windowMs);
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
