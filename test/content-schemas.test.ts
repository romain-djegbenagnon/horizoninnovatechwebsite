import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  ARTICLES,
  PROJECTS,
  SERVICES,
  TESTIMONIALS,
} from "../lib/content";
import { validateCollection } from "../lib/content-schemas";

type SiteContentJson = {
  services?: unknown;
  projects?: unknown;
  articles?: unknown;
  testimonials?: unknown;
  users?: unknown;
  settings?: unknown;
  trash?: unknown;
};

const siteContent = JSON.parse(
  readFileSync(new URL("../data/site-content.json", import.meta.url), "utf8"),
) as SiteContentJson;

describe("schemas contre les donnees seed reelles (lib/content.ts)", () => {
  test("services valides", () => {
    expect(validateCollection("services", SERVICES).ok).toBe(true);
  });
  test("projects valides", () => {
    expect(validateCollection("projects", PROJECTS).ok).toBe(true);
  });
  test("articles valides", () => {
    expect(validateCollection("articles", ARTICLES).ok).toBe(true);
  });
  test("testimonials valides", () => {
    expect(validateCollection("testimonials", TESTIMONIALS).ok).toBe(true);
  });
});

describe("schemas contre data/site-content.json (fixture reelle)", () => {
  for (const key of ["services", "projects", "articles", "testimonials"] as const) {
    test(`collection ${key} valide`, () => {
      const value = siteContent[key];
      expect(Array.isArray(value)).toBe(true);
      expect(validateCollection(key, value).ok).toBe(true);
    });
  }
  test("users valides (cles supplementaires preservees)", () => {
    expect(validateCollection("users", siteContent.users).ok).toBe(true);
  });
  test("settings valides", () => {
    expect(validateCollection("settings", siteContent.settings).ok).toBe(true);
  });
  test("trash valide (ou absent => tableau vide accepte)", () => {
    const trash = siteContent.trash ?? [];
    expect(validateCollection("trash", trash).ok).toBe(true);
  });
});

describe("rejets (422 attendus)", () => {
  test("collection inconnue", () => {
    const r = validateCollection("nope", []);
    expect(r.ok).toBe(false);
  });
  test("slug en double refuse", () => {
    const r = validateCollection("services", [SERVICES[0], SERVICES[0]]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues.join(" ")).toContain("slug en double");
  });
  test("categorie de projet inconnue refusee", () => {
    const bad = [{ ...PROJECTS[0], category: "ponts" }];
    expect(validateCollection("projects", bad).ok).toBe(false);
  });
  test("champ requis manquant refuse", () => {
    const bad = [{ ...SERVICES[0], title: undefined }];
    expect(validateCollection("services", bad).ok).toBe(false);
  });
  test("latitude hors bornes refusee", () => {
    const settings = {
      ...(siteContent.settings as Record<string, unknown>),
      latitude: 999,
    };
    expect(validateCollection("settings", settings).ok).toBe(false);
  });
  test("e-mail utilisateur en double (casse indifferent) refuse", () => {
    const users = siteContent.users as Array<Record<string, unknown>>;
    const first = users[0];
    const dupe = { ...first, id: "user-dupe", email: String(first.email).toUpperCase() };
    const r = validateCollection("users", [first, dupe]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues.join(" ")).toContain("e-mail en double");
  });
  test("valeur non tableau pour une collection refusee", () => {
    expect(validateCollection("services", { slug: "x" }).ok).toBe(false);
    expect(validateCollection("settings", []).ok).toBe(false);
  });
});
