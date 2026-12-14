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
