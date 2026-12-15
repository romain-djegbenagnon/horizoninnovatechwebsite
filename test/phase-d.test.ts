import { describe, expect, test } from "bun:test";
import { findQuotePublicStatus, type QuoteRequest } from "../lib/requests";
import { isAllowedAttachmentUrl } from "../lib/validation";
import { toCsv } from "../lib/csv";
import { validateCollection } from "../lib/content-schemas";
import { DEFAULT_FAQS } from "../lib/content";
import { generateQuotePdf } from "../lib/pdf";

const quote: QuoteRequest = {
  reference: "DEV-2026-ABC12",
  createdAt: "2026-01-15T10:00:00.000Z",
  name: "Client Test",
  phone: "+2290100000000",
  email: "client@test.local",
  projectType: "Construction d'un bâtiment",
  location: "Cotonou",
  description: "Projet de test suffisamment long pour passer la validation.",
  status: "En cours",
};

describe("findQuotePublicStatus (suivi public)", () => {
  test("retourne uniquement reference/statut/type/date (aucune donnee perso)", () => {
    const found = findQuotePublicStatus([quote], "dev-2026-abc12");
    expect(found).toEqual({
      reference: "DEV-2026-ABC12",
      status: "En cours",
      projectType: "Construction d'un bâtiment",
      createdAt: "2026-01-15T10:00:00.000Z",
    });
    expect(found).not.toHaveProperty("name");
    expect(found).not.toHaveProperty("phone");
    expect(found).not.toHaveProperty("email");
    expect(found).not.toHaveProperty("description");
  });
  test("reference inconnue ou mal formee => null", () => {
    expect(findQuotePublicStatus([quote], "DEV-2026-ZZZ99")).toBeNull();
    expect(findQuotePublicStatus([quote], "nimporte-quoi")).toBeNull();
    expect(findQuotePublicStatus([quote], "")).toBeNull();
    expect(findQuotePublicStatus([], "DEV-2026-ABC12")).toBeNull();
  });
});

describe("isAllowedAttachmentUrl", () => {
  test("accepte les chemins locaux generes par le serveur", () => {
    expect(isAllowedAttachmentUrl("/uploads/123-abcdef.png")).toBe(true);
    expect(isAllowedAttachmentUrl("/uploads/123-abcdef.pdf")).toBe(true);
  });
  test("accepte les URLs publiques Vercel Blob", () => {
    expect(
      isAllowedAttachmentUrl("https://store-abc.public.blob.vercel-storage.com/123-abcdef.png"),
    ).toBe(true);
  });
  test("rejette URLs arbitraires, traversal et protocoles", () => {
    expect(isAllowedAttachmentUrl("https://evil.example.com/x.png")).toBe(false);
    expect(isAllowedAttachmentUrl("/uploads/../secret.pdf")).toBe(false);
    expect(isAllowedAttachmentUrl("http://store.public.blob.vercel-storage.com/x.png")).toBe(false);
    expect(isAllowedAttachmentUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedAttachmentUrl("")).toBe(false);
  });
});

describe("toCsv (exports admin)", () => {
  test("quote les cellules avec separateurs et prefixe les formules", () => {
    const csv = toCsv(
      ["Nom", "Note"],
      [
        ["Jean;Dupont", "=2+5"],
        ['"cite"', "+2290100000000"],
        ["- formule", "@mention"],
      ],
    );
    const lines = csv.split("\n");
    expect(lines[0]).toBe('"Nom";"Note"');
    expect(lines[1]).toContain('"Jean;Dupont"');
    expect(lines[1]).toContain(`"'=2+5"`);
    expect(lines[2]).toContain(`"""cite"""`);
    expect(lines[2]).toContain(`"'+2290100000000"`);
    expect(lines[3]).toContain(`"'- formule"`);
    expect(lines[3]).toContain(`"'@mention"`);
  });
  test("valeurs nulles/vides => cellules vides", () => {
    expect(toCsv(["A"], [[null], [undefined], [""]])).toBe('"A"\n""\n""\n""');
  });
});

describe("schema FAQ (Phase D)", () => {
  test("les FAQs seed sont valides", () => {
    expect(validateCollection("faqs", DEFAULT_FAQS).ok).toBe(true);
  });
  test("une FAQ sans reponse est refusee", () => {
    expect(validateCollection("faqs", [{ id: "x", question: "Une question assez longue ?" }]).ok).toBe(
      false,
    );
  });
});

describe("generateQuotePdf", () => {
  test("produit un PDF non vide avec la reference", async () => {
    const pdf = await generateQuotePdf(quote);
    expect(pdf.length).toBeGreaterThan(500);
    expect(pdf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
  });
});
