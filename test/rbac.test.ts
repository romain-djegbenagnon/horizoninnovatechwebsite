import { describe, expect, test } from "bun:test";
import {
  ADMIN_ONLY_COLLECTIONS,
  canWriteCollection,
  isAdminOnlyCollection,
  type ContentCollection,
} from "../lib/rbac";

const EDITORIAL: ContentCollection[] = [
  "services",
  "projects",
  "articles",
  "testimonials",
];
const ALL: ContentCollection[] = [
  ...EDITORIAL,
  "users",
  "settings",
  "trash",
];

describe("matrice RBAC (collections x roles)", () => {
  test("Administrateur : toutes les collections", () => {
    for (const c of ALL) {
      expect(canWriteCollection("Administrateur", c)).toBe(true);
    }
  });
  test("Editeur : contenus editoriaux seulement", () => {
    for (const c of EDITORIAL) {
      expect(canWriteCollection("Éditeur", c)).toBe(true);
    }
    for (const c of ADMIN_ONLY_COLLECTIONS) {
      expect(canWriteCollection("Éditeur", c)).toBe(false);
    }
  });
  test("collections reservees = users/settings/trash", () => {
    expect([...ADMIN_ONLY_COLLECTIONS].sort()).toEqual([
      "settings",
      "trash",
      "users",
    ]);
    expect(isAdminOnlyCollection("users")).toBe(true);
    expect(isAdminOnlyCollection("services")).toBe(false);
    expect(isAdminOnlyCollection("inconnue")).toBe(false);
  });
});
