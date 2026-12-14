/**
 * Magasin de contenu côté serveur (phase « dashboard réel »).
 *
 * Source de vérité du site public : `data/site-content.json`
 * (services, réalisations, actualités, utilisateurs, paramètres),
 * modifiable via le tableau de bord (/admin -> API /api/admin/content).
 * Les demandes de devis/messages sont conservées dans
 * `data/requests.json` (généré au runtime, non versionné).
 *
 * Phase 2 : remplacer ces lectures/écritures fichier par Prisma +
 * PostgreSQL — les formes de données sont déjà alignées sur
 * `prisma/schema.prisma`. Noter que sur un hébergeur serverless
 * (Vercel), le système de fichiers n'est pas persistant en écriture :
 * la migration vers PostgreSQL sera alors indispensable.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag, revalidatePath, revalidateTag } from "next/cache";
import { ARTICLES, PROJECTS, SERVICES, SITE, TESTIMONIALS, type Article, type Project, type Service, type Testimonial } from "./content";
import type { AdminUser, SiteSettings, TrashEntry } from "./admin-store";
import { hashPassword } from "./auth";
import type { ContactMessage, QuoteRequest } from "./requests";

export type ContentDB = {
  services: Service[];
  projects: Project[];
  articles: Article[];
  testimonials: Testimonial[];
  users: AdminUser[];
  settings: SiteSettings;
  trash: TrashEntry[];
};

export type RequestsDB = {
  quotes: QuoteRequest[];
  messages: ContactMessage[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const CONTENT_FILE = path.join(DATA_DIR, "site-content.json");
const REQUESTS_FILE = path.join(DATA_DIR, "requests.json");

const SEED_SETTINGS: SiteSettings = {
  siteName: SITE.name,
  tagline: SITE.tagline,
  phoneDisplay: SITE.phoneDisplay,
  whatsappNumber: SITE.whatsappNumber,
  email: SITE.email,
  address: SITE.address,
  addressDetail: SITE.addressDetail,
  hours: SITE.hours,
  latitude: SITE.latitude,
  longitude: SITE.longitude,
  facebookUrl: SITE.facebookUrl,
  linkedinUrl: SITE.linkedinUrl,
  tiktokUrl: SITE.tiktokUrl,
};

const SEED_DB: ContentDB = {
  services: SERVICES,
  projects: PROJECTS,
  articles: ARTICLES,
  testimonials: TESTIMONIALS,
  users: [
    {
      id: "user-admin",
      name: "Administrateur",
      email: "admin@horizoninnovatech.com",
      role: "Administrateur",
      createdAt: "2026-01-01",
      // Mot de passe démo seedé : "horizon-admin" (haché, jamais en clair)
      passwordHash: hashPassword("horizon-admin"),
    },
  ],
  settings: SEED_SETTINGS,
  trash: [],
};

const SEED_REQUESTS: RequestsDB = { quotes: [], messages: [] };

let requestsCache: RequestsDB | null = null;

/* ------------------------------------------------------------------ */
/* Contenu du site                                                     */
/* ------------------------------------------------------------------ */

/**
 * Lecture mise en cache des tags (exigence Cache Components) :
 * le fichier n'est relu que lors de l'invalidation par writeContent().
 */
async function loadContentFromFile(): Promise<ContentDB> {
  "use cache";
  cacheTag("site-content");
  cacheLife("hours");
  try {
    const raw = await readFile(CONTENT_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<ContentDB>;
    return {
      services: Array.isArray(parsed.services) ? parsed.services : SEED_DB.services,
      projects: Array.isArray(parsed.projects) ? parsed.projects : SEED_DB.projects,
      articles: Array.isArray(parsed.articles) ? parsed.articles : SEED_DB.articles,
      testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : SEED_DB.testimonials,
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : SEED_DB.users,
      settings: { ...SEED_SETTINGS, ...(parsed.settings ?? {}) },
      trash: Array.isArray(parsed.trash) ? parsed.trash : [],
    };
  } catch {
    return SEED_DB;
  }
}

export async function readContent(): Promise<ContentDB> {
  return loadContentFromFile();
}

async function writeContentFile(db: ContentDB): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(CONTENT_FILE, JSON.stringify(db, null, 2) + "\n", "utf8");
}

export async function writeContent(db: ContentDB): Promise<void> {
  await writeContentFile(db);
  // Invalide le cache de lecture et régénère le site public immédiatement
  revalidateTag("site-content", "max");
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------ */
/* Demandes de devis et messages de contact                            */
/* ------------------------------------------------------------------ */

export async function readRequests(): Promise<RequestsDB> {
  if (requestsCache) return requestsCache;
  try {
    const raw = await readFile(REQUESTS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<RequestsDB>;
    requestsCache = {
      quotes: Array.isArray(parsed.quotes) ? parsed.quotes : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    };
  } catch {
    requestsCache = SEED_REQUESTS;
  }
  return requestsCache;
}

async function writeRequestsFile(db: RequestsDB): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(REQUESTS_FILE, JSON.stringify(db, null, 2) + "\n", "utf8");
}

export async function appendQuote(quote: QuoteRequest): Promise<void> {
  const db = await readRequests();
  const next: RequestsDB = { ...db, quotes: [quote, ...db.quotes] };
  requestsCache = next;
  await writeRequestsFile(next);
}

export async function appendMessage(message: ContactMessage): Promise<void> {
  const db = await readRequests();
  const next: RequestsDB = { ...db, messages: [message, ...db.messages] };
  requestsCache = next;
  await writeRequestsFile(next);
}

export async function setQuoteStatus(reference: string, status: QuoteRequest["status"]): Promise<void> {
  const db = await readRequests();
  const next: RequestsDB = {
    ...db,
    quotes: db.quotes.map((q) => (q.reference === reference ? { ...q, status } : q)),
  };
  requestsCache = next;
  await writeRequestsFile(next);
}
