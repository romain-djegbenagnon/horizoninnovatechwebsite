import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { QuoteRequest } from "./requests";

/**
 * PDF d'accusé de demande de devis (Phase D), joint à l'e-mail de
 * confirmation Resend. Document simple et sobre : référence, date,
 * coordonnées du demandeur et descriptif du projet.
 */

const DARK = rgb(0.11, 0.1, 0.09);
const MUTED = rgb(0.42, 0.4, 0.38);
const BRAND = rgb(0.85, 0.35, 0.08);

function wrap(
  text: string,
  font: { widthOfTextAtSize(text: string, size: number): number },
  size: number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (current && font.widthOfTextAtSize(next, size) > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function generateQuotePdf(quote: QuoteRequest): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Accusé de demande de devis ${quote.reference}`);
  doc.setAuthor("Horizon Innovatech");
  doc.setSubject("Accusé de réception de demande de devis");

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595, 842]);
  const margin = 56;
  const maxWidth = 595 - margin * 2;
  let y = 800;

  const draw = (
    text: string,
    opts: { size?: number; font?: typeof regular; color?: typeof DARK; gap?: number } = {},
  ) => {
    const size = opts.size ?? 11;
    const font = opts.font ?? regular;
    for (const line of wrap(text, font, size, maxWidth)) {
      page.drawText(line, {
        x: margin,
        y,
        size,
        font,
        color: opts.color ?? DARK,
      });
      y -= size + 5;
    }
    y -= opts.gap ?? 4;
  };

  draw("HORIZON INNOVATECH", { size: 13, font: bold, color: BRAND, gap: 2 });
  draw("Construction de bâtiments, routes & génie civil", {
    size: 10,
    color: MUTED,
    gap: 18,
  });
  draw("Accusé de réception — demande de devis", { size: 20, font: bold, gap: 10 });
  draw(`Référence : ${quote.reference}`, { size: 13, font: bold, gap: 16 });

  const date = new Date(quote.createdAt).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  draw(`Date de réception : ${date}`);

  const fields: Array<[string, string | undefined]> = [
    ["Nom", quote.name],
    ["Téléphone", quote.phone],
    ["E-mail", quote.email],
    ["Type de projet", quote.projectType],
    ["Lieu du projet", quote.location],
    ["Budget indicatif", quote.budget],
    ["Délai souhaité", quote.deadline],
  ];
  for (const [label, value] of fields) {
    if (value) draw(`${label} : ${value}`);
  }

  y -= 8;
  draw("Description du projet", { size: 13, font: bold, gap: 8 });
  draw(quote.description);

  y -= 16;
  draw(
    "Merci pour votre confiance. Un conseiller Horizon Innovatech reviendra vers vous sous 48 h ouvrées. Conservez la référence ci-dessus pour le suivi de votre demande sur le site (page Suivi).",
    { color: MUTED },
  );

  const bytes = await doc.save();
  return Buffer.from(bytes);
}
