/**
 * Authentification de démonstration (phase frontend).
 *
 * - Mots de passe hachés avec scrypt (node:crypto), jamais stockés en clair.
 * - Jeton de session signé HMAC-SHA256 (12 h), vérifié côté serveur.
 * - Réinitialisation : code aléatoire, seul son hash SHA-256 est conservé
 *   (15 minutes), affiché à l'écran en mode démo (aucun envoi d'e-mail).
 *
 * Phase 2 : remplacer par Auth.js (credentials/OAuth) + table `User`.
 */
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const RESET_TTL_MS = 15 * 60 * 1000;

function secret(): string {
  return process.env.AUTH_SECRET ?? "horizon-innovatech-demo-secret-a-changer-en-production";
}

/* ------------------------------------------------------------------ */
/* Mots de passe                                                       */
/* ------------------------------------------------------------------ */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string | undefined): boolean {
  if (!stored) return false;
  const [scheme, salt, expectedHex] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !expectedHex) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/* ------------------------------------------------------------------ */
/* Jetons de session (signés)                                          */
/* ------------------------------------------------------------------ */

export type SessionPayload = {
  sub: string;
  email: string;
  role: string;
  exp: number;
};

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

export function createSessionToken(user: { id: string; email: string; role: string }): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(createHmac("sha256", secret()).update(body).digest());
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string | null | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = b64url(createHmac("sha256", secret()).update(body).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Réinitialisation de mot de passe                                    */
/* ------------------------------------------------------------------ */

export function createResetToken(): { token: string; tokenHash: string; expiresAt: string } {
  const token = randomBytes(24).toString("hex");
  return {
    token,
    tokenHash: createHash("sha256").update(token).digest("hex"),
    expiresAt: new Date(Date.now() + RESET_TTL_MS).toISOString(),
  };
}

export function hashResetToken(token: string): string {
  return createHash("sha256").update(token.trim()).digest("hex");
}
