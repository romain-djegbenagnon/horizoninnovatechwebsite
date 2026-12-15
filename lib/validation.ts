/** Validation partagée client / serveur — sans dépendance externe. */

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s().-]/g, "");
  return /^\+?\d{8,15}$/.test(cleaned);
}

export function str(v: FormDataEntryValue | null | undefined, max = 2000): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/**
 * URL de pièce jointe acceptée pour une demande (Phase D) :
 * chemin local /uploads/<fichier> généré par le serveur, ou URL publique
 * Vercel Blob (*.public.blob.vercel-storage.com). Rien d'autre (pas
 * d'URL arbitraire fournie par le client).
 */
export function isAllowedAttachmentUrl(url: string): boolean {
  if (url.length === 0 || url.length > 600) return false;
  if (/^\/uploads\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(url) && !url.includes("..")) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname.endsWith(".public.blob.vercel-storage.com") ||
        parsed.hostname === "public.blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}
