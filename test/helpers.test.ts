import { describe, expect, test } from "bun:test";
import { SERVICES_PER_PAGE, getServicePageIndex, SERVICES } from "../lib/content";
import { slugify } from "../lib/admin-store";

describe("getServicePageIndex", () => {
  test("premier service => page 1", () => {
    expect(getServicePageIndex(SERVICES[0].slug)).toBe(1);
  });
  test("slug inconnu => page 1 (repli)", () => {
    expect(getServicePageIndex("inexistant")).toBe(1);
  });
  test("pagination coherent avec SERVICES_PER_PAGE", () => {
    expect(SERVICES_PER_PAGE).toBeGreaterThan(0);
    const idx = SERVICES.findIndex((s) => s.slug === SERVICES[SERVICES.length - 1].slug);
    expect(getServicePageIndex(SERVICES[idx].slug)).toBe(
      Math.floor(idx / SERVICES_PER_PAGE) + 1,
    );
  });
});

describe("slugify", () => {
  test("supprime les accents et la ponctuation", () => {
    expect(slugify("Construction de Bâtiments & Routes !")).toBe(
      "construction-de-batiments-routes",
    );
    expect(slugify("Génie civil — ouvrages d'art")).toBe(
      "genie-civil-ouvrages-d-art",
    );
  });
  test("tronque a 80 caracteres et nettoie les extremes", () => {
    expect(slugify("  ---Déjà Vu---  ")).toBe("deja-vu");
    expect(slugify("a".repeat(200)).length).toBeLessThanOrEqual(80);
  });
});
