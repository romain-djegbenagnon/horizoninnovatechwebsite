/**
 * Persistance locale (navigateur) des demandes — phase frontend.
 * La phase 2 basculera ces écritures vers PostgreSQL via Prisma
 * (voir prisma/schema.prisma). L'interface est volontairement stable.
 */

export type QuoteRequest = {
  reference: string;
  createdAt: string;
  name: string;
  phone: string;
  email?: string;
  projectType: string;
  location: string;
  budget?: string;
  deadline?: string;
  description: string;
  status: "Nouvelle" | "En cours" | "Traitée";
};

export type ContactMessage = {
  reference: string;
  createdAt: string;
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: "Nouvelle" | "En cours" | "Traitée";
};

export const QUOTES_KEY = "hi_quote_requests";
export const MESSAGES_KEY = "hi_contact_messages";

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, items: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* stockage indisponible (navigation privée…) : on ignore silencieusement */
  }
}

export function saveQuoteRequest(q: QuoteRequest) {
  write(QUOTES_KEY, [q, ...read<QuoteRequest>(QUOTES_KEY)]);
}
export function getQuoteRequests(): QuoteRequest[] {
  return read<QuoteRequest>(QUOTES_KEY);
}
export function saveContactMessage(m: ContactMessage) {
  write(MESSAGES_KEY, [m, ...read<ContactMessage>(MESSAGES_KEY)]);
}
export function getContactMessages(): ContactMessage[] {
  return read<ContactMessage>(MESSAGES_KEY);
}

export function makeReference(prefix: "DEV" | "MSG"): string {
  const year = new Date().getFullYear();
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${year}-${random}`;
}
