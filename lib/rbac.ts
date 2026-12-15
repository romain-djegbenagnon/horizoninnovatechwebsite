import type { AdminUser } from "./admin-store";
import type { ContentDB } from "./server-content";

/**
 * Matrice RBAC du tableau de bord (Phase C — PLAN.md §5, testée par test/rbac.test.ts).
 * - Administrateur : écriture de toutes les collections.
 * - Éditeur : écriture des contenus éditoriaux uniquement.
 * - Lecture des secrets utilisateurs : Administrateur uniquement (route GET).
 */
export type ContentCollection = keyof ContentDB;

export const ADMIN_ONLY_COLLECTIONS: readonly ContentCollection[] = [
  "users",
  "settings",
  "trash",
];

export function isAdminOnlyCollection(collection: string): boolean {
  return (ADMIN_ONLY_COLLECTIONS as readonly string[]).includes(collection);
}

export function canWriteCollection(
  role: AdminUser["role"],
  collection: ContentCollection,
): boolean {
  if (role === "Administrateur") return true;
  return !isAdminOnlyCollection(collection);
}
