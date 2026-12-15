/**
 * Génération CSV pour les exports admin (Phase D).
 * Séparateur ";" (Excel FR), cellules toujours quotées, et protection
 * anti-injection de formules : une cellule commençant par =, +, -, @,
 * tab ou retour chariot est préfixée d'une apostrophe pour qu'un tableur
 * ne l'exécute pas comme une formule.
 */
function escapeCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function toCsv(
  headers: readonly string[],
  rows: readonly (readonly unknown[])[],
): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(";"));
  return lines.join("\n");
}

/** Déclenche le téléchargement d'un CSV dans le navigateur (admin). */
export function downloadCsv(filename: string, csv: string): void {
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
