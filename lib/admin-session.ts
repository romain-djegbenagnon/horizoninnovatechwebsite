import {
  passwordFingerprint,
  tokenFromRequest,
  verifySessionToken,
  type SessionPayload,
} from "./auth";
import { getPrisma } from "./prisma";
import { mapDbUserRow, readContentDirect } from "./server-content";
import type { AdminUser } from "./admin-store";

/**
 * Résolution de session admin côté serveur (Phase A — PLAN.md §A2).
 * Le jeton (cookie httpOnly ou Bearer) est revérifié contre l'utilisateur
 * courant en base : compte supprimé, rôle modifié ou mot de passe changé
 * invalident immédiatement la session.
 *
 * La recherche se fait par requête ciblée sur l'utilisateur (ou lecture
 * directe du contenu en repli JSON), JAMAIS via le cache de contenu
 * readContent() : pendant une requête d'écriture du dashboard, une
 * lecture cachée créerait une entrée périmée que l'invalidation de fin
 * de requête ne purgerait pas — l'ajout serait alors invisible sur le
 * site à la première visite.
 */
export type AdminSession = { user: AdminUser; payload: SessionPayload };

async function findUserById(id: string): Promise<AdminUser | null> {
  const prisma = getPrisma();
  if (prisma) {
    const row = await prisma.user.findUnique({ where: { id } });
    return row ? mapDbUserRow(row) : null;
  }
  const { users } = await readContentDirect();
  return users.find((u) => u.id === id) ?? null;
}

export async function getAdminSession(
  request: Request,
): Promise<AdminSession | null> {
  const payload = verifySessionToken(tokenFromRequest(request));
  if (!payload) return null;
  const user = await findUserById(payload.sub);
  if (!user) return null;
  if (payload.ph && passwordFingerprint(user.passwordHash) !== payload.ph) {
    return null;
  }
  return { user, payload };
}

export function isAdministrator(user: AdminUser): boolean {
  return user.role === "Administrateur";
}
