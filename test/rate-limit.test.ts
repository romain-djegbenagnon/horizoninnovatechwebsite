import { describe, expect, test } from "bun:test";
import { checkRateLimit, rateLimitKey } from "../lib/rate-limit";

delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

const unique = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

describe("checkRateLimit (memoire, defaut)", () => {
  test("autorise jusqu'a la limite puis bloque avec Retry-After", async () => {
    const key = `test:${unique()}`;
    expect(await checkRateLimit(key, 2, 60_000)).toEqual({ ok: true });
    expect(await checkRateLimit(key, 2, 60_000)).toEqual({ ok: true });
    const third = await checkRateLimit(key, 2, 60_000);
    expect(third.ok).toBe(false);
    if (!third.ok) {
      expect(third.retryAfterSeconds).toBeGreaterThan(0);
      expect(third.retryAfterSeconds).toBeLessThanOrEqual(60);
    }
  });

  test("les cles sont independantes", async () => {
    const a = `test:a-${unique()}`;
    const b = `test:b-${unique()}`;
    await checkRateLimit(a, 1, 60_000);
    expect((await checkRateLimit(a, 1, 60_000)).ok).toBe(false);
    expect((await checkRateLimit(b, 1, 60_000)).ok).toBe(true);
  });

  test("la fenetre expiree se reinitialise", async () => {
    const key = `test:win-${unique()}`;
    expect((await checkRateLimit(key, 1, 20)).ok).toBe(true);
    expect((await checkRateLimit(key, 1, 20)).ok).toBe(false);
    await new Promise((r) => setTimeout(r, 30));
    expect((await checkRateLimit(key, 1, 20)).ok).toBe(true);
  });
});

describe("checkRateLimit (Redis distribue, Phase E)", () => {
  test("compteur via l'API REST Upstash (pipeline INCR+PTTL)", async () => {
    const originalFetch = globalThis.fetch;
    let pipelineCalls = 0;
    process.env.UPSTASH_REDIS_REST_URL = "https://fake.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "fake-token";
    globalThis.fetch = (async (input: unknown) => {
      const url = String(input);
      if (url.endsWith("/pipeline")) {
        pipelineCalls += 1;
        return new Response(
          JSON.stringify([{ result: pipelineCalls }, { result: 60_000 }]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ result: 1 }), { status: 200 });
    }) as typeof fetch;
    try {
      const key = `test:redis-${unique()}`;
      expect((await checkRateLimit(key, 2, 60_000)).ok).toBe(true);
      expect((await checkRateLimit(key, 2, 60_000)).ok).toBe(true);
      const blocked = await checkRateLimit(key, 2, 60_000);
      expect(blocked.ok).toBe(false);
      if (!blocked.ok) expect(blocked.retryAfterSeconds).toBe(60);
      expect(pipelineCalls).toBe(3);
    } finally {
      globalThis.fetch = originalFetch;
      delete process.env.UPSTASH_REDIS_REST_URL;
      delete process.env.UPSTASH_REDIS_REST_TOKEN;
    }
  });

  test("Redis injoignable => repli memoire, jamais d'exception", async () => {
    const originalFetch = globalThis.fetch;
    process.env.UPSTASH_REDIS_REST_URL = "https://fake.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "fake-token";
    globalThis.fetch = (async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    try {
      const key = `test:fallback-${unique()}`;
      expect((await checkRateLimit(key, 5, 60_000)).ok).toBe(true);
    } finally {
      globalThis.fetch = originalFetch;
      delete process.env.UPSTASH_REDIS_REST_URL;
      delete process.env.UPSTASH_REDIS_REST_TOKEN;
    }
  });
});

describe("rateLimitKey", () => {
  test("utilise la premiere IP de x-forwarded-for et le suffixe en minuscules", () => {
    const req = new Request("http://localhost/api", {
      headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" },
    });
    expect(rateLimitKey(req, "login", "Admin@Test.LOCAL")).toBe(
      "login:1.2.3.4:admin@test.local",
    );
  });
  test("sans en-tete proxy => 'unknown'", () => {
    const req = new Request("http://localhost/api");
    expect(rateLimitKey(req, "contact")).toBe("contact:unknown:");
  });
});
