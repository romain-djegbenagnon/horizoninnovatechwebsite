/**
 * Authentification du tableau de bord (Phase A — PLAN.md §A2).
 *
 * - Mots de passe hachés avec scrypt (node:crypto), jamais stockés en clair.
 * - Jeton de session signé HMAC-SHA256 (12 h), vérifié côté serveur à chaque
 *   requête contre l'utilisateur courant (rôle et empreinte du mot de passe
 *   revérifiés : un changement de mot de passe invalide les anciens jetons).
 * - Secret de signature obligatoire en production (AUTH_SECRET), aucun repli.
 * - Réinitialisation : code aléatoire envoyé par e-mail, seul son hash
 *   SHA-256 est conservé (15 minutes).
 *
 * Migration Auth.js/NextAuth planifiée (PLAN.md §A6) : les claims actuels
 * (sub/email/role/exp/ph) restent compatibles d'une session JWT Credentials.
 */
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const RESET_TTL_MS = 15 * 60 * 1000;

let devSecretWarned = false;

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET est requis en production (voir .env.example).",
    );
  }
  if (!devSecretWarned) {
    devSecretWarned = true;
    console.warn(
      "[auth] AUTH_SECRET absent : secret de développement utilisé. Définissez AUTH_SECRET avant toute mise en production.",
    );
  }
  return "horizon-innovatech-dev-secret";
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
  /** Empreinte du hash de mot de passe au moment de l'émission (révocation). */
  ph?: string;
};

/** Empreinte courte du hash stocké : permet de révoquer les anciens jetons. */
export function passwordFingerprint(
  passwordHash?: string | null,
): string | undefined {
  if (!passwordHash) return undefined;
  return createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

export function createSessionToken(user: {
  id: string;
  email: string;
  role: string;
  passwordHash?: string;
}): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
    ph: passwordFingerprint(user.passwordHash),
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

/* ------------------------------------------------------------------ */
/* Cookie de session httpOnly (Phase A)                                */
/* ------------------------------------------------------------------ */

export const SESSION_COOKIE = "hi_admin_sess";
export const SESSION_TTL_SECONDS = Math.floor(SESSION_TTL_MS / 1000);

export function sessionCookieValue(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

export function clearSessionCookieValue(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`;
}

/**
 * Jeton de session d'une requête : cookie httpOnly prioritaire, sinon
 * en-tête Authorization Bearer (clients historiques/tests, même signature).
 */
export function tokenFromRequest(request: Request): string | null {
  const cookie = request.headers.get("cookie") ?? "";
  for (const part of cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE && rest.length > 0) {
      let value = "";
      try {
        value = decodeURIComponent(rest.join("="));
      } catch {
        // Cookie malformé (% invalide) : valeur brute, la signature la rejettera.
        value = rest.join("=");
      }
      if (value) return value;
    }
  }
  const bearer = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "")
    .trim();
  return bearer || null;
}
