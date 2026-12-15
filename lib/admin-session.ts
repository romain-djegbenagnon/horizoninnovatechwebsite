import {
  passwordFingerprint,
  tokenFromRequest,
  verifySessionToken,
  type SessionPayload,
} from "./auth";
import { readContent } from "./server-content";
import type { AdminUser } from "./admin-store";

/**
 * Résolution de session admin côté serveur (Phase A — PLAN.md §A2).
 * Le jeton (cookie httpOnly ou Bearer) est revérifié contre l'utilisateur
 * courant en base : compte supprimé, rôle modifié ou mot de passe changé
 * invalident immédiatement la session.
 */
export type AdminSession = { user: AdminUser; payload: SessionPayload };

export async function getAdminSession(
  request: Request,
): Promise<AdminSession | null> {
  const payload = verifySessionToken(tokenFromRequest(request));
  if (!payload) return null;
  const { users } = await readContent();
  const user = users.find((u) => u.id === payload.sub);
  if (!user) return null;
  if (payload.ph && passwordFingerprint(user.passwordHash) !== payload.ph) {
    return null;
  }
  return { user, payload };
}

export function isAdministrator(user: AdminUser): boolean {
  return user.role === "Administrateur";
}
