import { describe, expect, test } from "bun:test";
import { createHmac } from "node:crypto";
import {
  createResetToken,
  createSessionToken,
  hashPassword,
  hashResetToken,
  passwordFingerprint,
  tokenFromRequest,
  verifyPassword,
  verifySessionToken,
} from "../lib/auth";

process.env.AUTH_SECRET = "phase-c-test-secret-0123456789";

const user = {
  id: "user-test",
  email: "admin@test.local",
  role: "Administrateur" as const,
};

function craftToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = Buffer.from(
    createHmac("sha256", process.env.AUTH_SECRET as string)
      .update(body)
      .digest(),
  ).toString("base64url");
  return `${body}.${sig}`;
}

describe("mots de passe (scrypt)", () => {
  test("hash puis verify, jamais en clair", () => {
    const hash = hashPassword("mot-de-passe-long");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(hash).not.toContain("mot-de-passe-long");
    expect(verifyPassword("mot-de-passe-long", hash)).toBe(true);
    expect(verifyPassword("mauvais-mot-de-passe", hash)).toBe(false);
  });
  test("deux hashes du meme mot de passe different (sel aleatoire)", () => {
    expect(hashPassword("abc12345")).not.toBe(hashPassword("abc12345"));
  });
  test("hash absent ou malforme => false", () => {
    expect(verifyPassword("x", undefined)).toBe(false);
    expect(verifyPassword("x", "garbage")).toBe(false);
  });
});

describe("jeton de session", () => {
  test("aller-retour avec empreinte du mot de passe", () => {
    const passwordHash = hashPassword("mot-de-passe-long");
    const token = createSessionToken({ ...user, passwordHash });
    const payload = verifySessionToken(token);
    expect(payload?.sub).toBe("user-test");
    expect(payload?.email).toBe("admin@test.local");
    expect(payload?.exp).toBeGreaterThan(Date.now());
    expect(payload?.ph).toBe(passwordFingerprint(passwordHash));
  });
  test("signature alteree => null", () => {
    const token = createSessionToken(user);
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
    expect(verifySessionToken("")).toBeNull();
    expect(verifySessionToken(null)).toBeNull();
    expect(verifySessionToken(undefined)).toBeNull();
  });
  test("jeton expire => null", () => {
    const expired = craftToken({
      sub: "user-test",
      email: "admin@test.local",
      role: "Administrateur",
      exp: Date.now() - 1000,
    });
    expect(verifySessionToken(expired)).toBeNull();
  });
  test("empreinte differente apres changement de mot de passe", () => {
    const before = passwordFingerprint(hashPassword("ancien-mot-de-passe"));
    const after = passwordFingerprint(hashPassword("nouveau-mot-de-passe"));
    expect(before).toBeDefined();
    expect(before).not.toBe(after);
    expect(passwordFingerprint(undefined)).toBeUndefined();
    expect(passwordFingerprint(null)).toBeUndefined();
  });
});

describe("tokenFromRequest", () => {
  test("cookie httpOnly prioritaire", () => {
    const req = new Request("http://localhost/api", {
      headers: {
        cookie: "autre=1; hi_admin_sess=abc.def; x=y",
        authorization: "Bearer bearer.token",
      },
    });
    expect(tokenFromRequest(req)).toBe("abc.def");
  });
  test("cookie malforme (% invalide) ne leve pas d'exception", () => {
    const req = new Request("http://localhost/api", {
      headers: { cookie: "hi_admin_sess=%E0%A4%A" },
    });
    expect(() => tokenFromRequest(req)).not.toThrow();
    expect(tokenFromRequest(req)).toBe("%E0%A4%A");
  });
  test("Bearer en repli, sinon null", () => {
    const bearer = new Request("http://localhost/api", {
      headers: { authorization: "Bearer tok.en" },
    });
    expect(tokenFromRequest(bearer)).toBe("tok.en");
    expect(tokenFromRequest(new Request("http://localhost/api"))).toBeNull();
  });
});

describe("jeton de reinitialisation", () => {
  test("hash SHA-256 coherent et expiration future", () => {
    const { token, tokenHash, expiresAt } = createResetToken();
    expect(hashResetToken(token)).toBe(tokenHash);
    expect(new Date(expiresAt).getTime()).toBeGreaterThan(Date.now());
    expect(new Date(expiresAt).getTime()).toBeLessThanOrEqual(
      Date.now() + 15 * 60_000 + 1000,
    );
  });
});
