import { describe, expect, test } from "bun:test";
import { checkRateLimit, rateLimitKey } from "../lib/rate-limit";

const unique = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

describe("checkRateLimit", () => {
  test("autorise jusqu'a la limite puis bloque avec Retry-After", () => {
    const key = `test:${unique()}`;
    expect(checkRateLimit(key, 2, 60_000)).toEqual({ ok: true });
    expect(checkRateLimit(key, 2, 60_000)).toEqual({ ok: true });
    const third = checkRateLimit(key, 2, 60_000);
    expect(third.ok).toBe(false);
    if (!third.ok) {
      expect(third.retryAfterSeconds).toBeGreaterThan(0);
      expect(third.retryAfterSeconds).toBeLessThanOrEqual(60);
    }
  });

  test("les cles sont independantes", () => {
    const a = `test:a-${unique()}`;
    const b = `test:b-${unique()}`;
    checkRateLimit(a, 1, 60_000);
    expect(checkRateLimit(a, 1, 60_000).ok).toBe(false);
    expect(checkRateLimit(b, 1, 60_000).ok).toBe(true);
  });

  test("la fenetre expiree se reinitialise", async () => {
    const key = `test:win-${unique()}`;
    expect(checkRateLimit(key, 1, 20).ok).toBe(true);
    expect(checkRateLimit(key, 1, 20).ok).toBe(false);
    await new Promise((r) => setTimeout(r, 30));
    expect(checkRateLimit(key, 1, 20).ok).toBe(true);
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
