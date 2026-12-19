/**
 * Magasin de contenu côté serveur (Phase A — PLAN.md §A1).
 *
 * Deux drivers, mêmes formes de données et mêmes signatures publiques :
 * - PostgreSQL via Prisma dès que DATABASE_URL est défini (production) :
 *   source de vérité, écritures transactionnelles.
 * - Fichiers JSON `data/site-content.json` / `data/requests.json` en repli
 *   de développement local uniquement (le disque serverless est éphémère).
 *
 * Base PostgreSQL vide → contenu seedé depuis `lib/content.ts` à la lecture.
 * Les demandes de devis/messages ne sont jamais perdues en silence : toute
 * erreur du driver configuré est propagée à l'appelant (routes en 503).
 */
import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag, revalidatePath, revalidateTag } from "next/cache";
import { deleteStoredImage, isStoredImageRef } from "./storage";
import {
  ARTICLES,
  DEFAULT_FAQS,
  PROJECTS,
  SERVICES,
  SITE,
  TESTIMONIALS,
  type Article,
  type Faq,
  type Project,
  type ProjectCategory,
  type Service,
  type Testimonial,
} from "./content";
import type { AdminUser, SiteSettings, TrashEntry } from "./admin-store";

import { getPrisma, hasDatabase } from "./prisma";
import type {
  Candidature,
  ContactMessage,
  NewsletterStatus,
  NewsletterSubscriberPublic,
  QuoteRequest,
} from "./requests";
import type { Prisma } from "@prisma/client";

export type ContentDB = {
  services: Service[];
  projects: Project[];
  articles: Article[];
  testimonials: Testimonial[];
  faqs: Faq[];
  users: AdminUser[];
  settings: SiteSettings;
  trash: TrashEntry[];
};

export type RequestsDB = {
  quotes: QuoteRequest[];
  messages: ContactMessage[];
  candidatures: Candidature[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const CONTENT_FILE = path.join(DATA_DIR, "site-content.json");
const REQUESTS_FILE = path.join(DATA_DIR, "requests.json");
const NEWSLETTER_FILE = path.join(DATA_DIR, "newsletter.json");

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
  faqs: DEFAULT_FAQS,
  // Aucun compte par défaut : le système fonctionne avec un seul compte,
  // celui du propriétaire, créé lors de la première inscription.
  users: [],
  settings: SEED_SETTINGS,
  trash: [],
};

const SEED_REQUESTS: RequestsDB = { quotes: [], messages: [], candidatures: [] };

let requestsCache: RequestsDB | null = null;
let jsonFallbackWarned = false;

function warnJsonFallback(): void {
  if (jsonFallbackWarned) return;
  jsonFallbackWarned = true;
  console.warn(
    "[server-content] DATABASE_URL absent : repli fichiers JSON (dev local uniquement, voir PLAN.md Phase A).",
  );
}

/* ------------------------------------------------------------------ */
/* Mappings applicatif (FR) <-> Prisma (EN)                            */
/* ------------------------------------------------------------------ */

const CATEGORY_TO_DB = {
  batiments: "BATIMENTS",
  routes: "ROUTES",
  "genie-civil": "GENIE_CIVIL",
} as const satisfies Record<ProjectCategory, string>;

const CATEGORY_FROM_DB: Record<string, ProjectCategory> = {
  BATIMENTS: "batiments",
  ROUTES: "routes",
  GENIE_CIVIL: "genie-civil",
};

const STATUS_TO_DB = {
  Nouvelle: "NOUVELLE",
  "En cours": "EN_COURS",
  Traitée: "TRAITEE",
} as const satisfies Record<QuoteRequest["status"], string>;

const STATUS_FROM_DB: Record<string, QuoteRequest["status"]> = {
  NOUVELLE: "Nouvelle",
  EN_COURS: "En cours",
  TRAITEE: "Traitée",
};

/* ------------------------------------------------------------------ */
/* Contenu du site — driver fichiers JSON (dev local)                  */
/* ------------------------------------------------------------------ */

/**
 * Lecture directe du fichier JSON (sans cache) : implémentation de
 * loadContentFromFile, aussi utilisée par readContentDirect() pour les
 * handlers d'écriture (qui ne doivent pas créer d'entrée de cache
 * périmée pendant la requête qui invalide ensuite le tag).
 */
async function loadContentFromFileUncached(): Promise<ContentDB> {
  try {
    const raw = await readFile(CONTENT_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<ContentDB>;
    return {
      services: Array.isArray(parsed.services) ? parsed.services : SEED_DB.services,
      projects: Array.isArray(parsed.projects) ? parsed.projects : SEED_DB.projects,
      articles: Array.isArray(parsed.articles) ? parsed.articles : SEED_DB.articles,
      testimonials: Array.isArray(parsed.testimonials)
        ? parsed.testimonials
        : SEED_DB.testimonials,
      faqs: Array.isArray(parsed.faqs) ? parsed.faqs : SEED_DB.faqs,
      users: Array.isArray(parsed.users) ? parsed.users : SEED_DB.users,
      settings: { ...SEED_SETTINGS, ...(parsed.settings ?? {}) },
      trash: Array.isArray(parsed.trash) ? parsed.trash : [],
    };
  } catch {
    return SEED_DB;
  }
}

async function loadContentFromFile(): Promise<ContentDB> {
  "use cache";
  cacheTag("site-content");
  cacheLife("hours");
  return loadContentFromFileUncached();
}

async function writeContentFile(db: ContentDB): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(CONTENT_FILE, JSON.stringify(db, null, 2) + "\n", "utf8");
}

/* ------------------------------------------------------------------ */
/* Contenu du site — driver PostgreSQL/Prisma (production)             */
/* ------------------------------------------------------------------ */

/** Ligne `User` Prisma -> AdminUser (partagé lecture contenu + session). */
export type DbUserRow = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  createdAt: Date;
  passwordHash: string | null;
  resetTokenHash: string | null;
  resetTokenExpires: Date | null;
};

export function mapDbUserRow(u: DbUserRow): AdminUser {
  return {
    id: u.id,
    name: u.name ?? "",
    email: u.email,
    role: (u.role === "Éditeur" ? "Éditeur" : "Administrateur") as AdminUser["role"],
    createdAt: u.createdAt.toISOString().slice(0, 10),
    ...(u.passwordHash ? { passwordHash: u.passwordHash } : {}),
    ...(u.resetTokenHash ? { resetTokenHash: u.resetTokenHash } : {}),
    ...(u.resetTokenExpires ? { resetTokenExpires: u.resetTokenExpires.toISOString() } : {}),
  };
}

/** Lecture directe PostgreSQL (sans cache) : implémentation de loadContentFromDb. */
async function loadContentFromDbUncached(): Promise<ContentDB> {
  const prisma = getPrisma();
  if (!prisma) return SEED_DB;

  const [services, projects, articles, testimonials, faqs, users, settingsRow, trash] =
    await Promise.all([
      prisma.service.findMany({ orderBy: { order: "asc" } }),
      prisma.project.findMany({ orderBy: { order: "asc" } }),
      prisma.article.findMany({ orderBy: { order: "asc" } }),
      prisma.testimonial.findMany({ orderBy: { order: "asc" } }),
      prisma.faq.findMany({ orderBy: { order: "asc" } }),
      prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.siteSettings.findUnique({ where: { id: "site" } }),
      prisma.trashEntry.findMany({ orderBy: { createdAt: "asc" } }),
    ]);

  // Base fraîchement migrée : servir le seed (persisté au premier writeContent).
  if (
    services.length === 0 &&
    projects.length === 0 &&
    articles.length === 0 &&
    users.length === 0
  ) {
    return JSON.parse(JSON.stringify(SEED_DB)) as ContentDB;
  }

  return {
    services: services.map((s) => ({
      slug: s.slug,
      title: s.title,
      short: s.short,
      description: s.description,
      image: s.image,
      imageAlt: s.imageAlt,
      points: s.points,
    })),
    projects: projects.map((p) => ({
      slug: p.slug,
      title: p.title,
      category: CATEGORY_FROM_DB[p.category] ?? "batiments",
      location: p.location,
      year: p.year,
      client: p.client,
      ...(p.surface ? { surface: p.surface } : {}),
      description: p.description,
      challenge: p.challenge,
      result: p.result,
      image: p.image,
      imageAlt: p.imageAlt,
      gallery: p.gallery,
      ...(p.featured ? { featured: true } : {}),
    })),
    articles: articles.map((a) => ({
      slug: a.slug,
      title: a.title,
      excerpt: a.excerpt,
      body: a.body,
      date: a.date,
      tag: a.tag,
      image: a.image,
      imageAlt: a.imageAlt,
    })),
    testimonials: testimonials.map((t) => ({
      id: t.id,
      quote: t.quote,
      author: t.author,
      context: t.context,
    })),
    faqs: faqs.map((f) => ({ id: f.id, question: f.question, answer: f.answer })),
    users: users.map(mapDbUserRow),
    settings: settingsRow
      ? {
          siteName: settingsRow.siteName,
          tagline: settingsRow.tagline,
          phoneDisplay: settingsRow.phoneDisplay,
          whatsappNumber: settingsRow.whatsappNumber,
          email: settingsRow.email,
          address: settingsRow.address,
          addressDetail: settingsRow.addressDetail,
          hours: settingsRow.hours,
          latitude: settingsRow.latitude,
          longitude: settingsRow.longitude,
          facebookUrl: settingsRow.facebookUrl,
          linkedinUrl: settingsRow.linkedinUrl,
          tiktokUrl: settingsRow.tiktokUrl,
        }
      : SEED_SETTINGS,
    trash: trash.map((t) => ({
      id: t.id,
      kind: t.kind as TrashEntry["kind"],
      label: t.label,
      slug: t.slug,
      deletedAt: t.deletedAt,
      item: t.item,
    })),
  };
}

async function loadContentFromDb(): Promise<ContentDB> {
  "use cache";
  cacheTag("site-content");
  cacheLife("hours");
  return loadContentFromDbUncached();
}

async function writeContentToDb(db: ContentDB): Promise<void> {
  const prisma = getPrisma();
  if (!prisma) throw new Error("Base de données non configurée (DATABASE_URL).");

  await prisma.$transaction([
    prisma.service.deleteMany(),
    prisma.project.deleteMany(),
    prisma.article.deleteMany(),
    prisma.testimonial.deleteMany(),
    prisma.faq.deleteMany(),
    prisma.user.deleteMany(),
    prisma.trashEntry.deleteMany(),
    prisma.service.createMany({
      data: db.services.map((s, order) => ({ ...s, order })),
    }),
    prisma.project.createMany({
      data: db.projects.map((p, order) => ({
        slug: p.slug,
        title: p.title,
        category: CATEGORY_TO_DB[p.category],
        location: p.location,
        year: p.year,
        client: p.client,
        surface: p.surface ?? null,
        description: p.description,
        challenge: p.challenge,
        result: p.result,
        image: p.image,
        imageAlt: p.imageAlt,
        gallery: p.gallery,
        featured: p.featured ?? false,
        order,
      })),
    }),
    prisma.article.createMany({
      data: db.articles.map((a, order) => ({ ...a, order })),
    }),
    prisma.testimonial.createMany({
      data: db.testimonials.map((t, order) => ({
        id: t.id,
        quote: t.quote,
        author: t.author,
        context: t.context,
        order,
      })),
    }),
    prisma.faq.createMany({
      data: db.faqs.map((f, order) => ({
        id: f.id,
        question: f.question,
        answer: f.answer,
        order,
      })),
    }),
    prisma.user.createMany({
      data: db.users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        passwordHash: u.passwordHash ?? null,
        resetTokenHash: u.resetTokenHash ?? null,
        resetTokenExpires: u.resetTokenExpires
          ? new Date(u.resetTokenExpires)
          : null,
      })),
    }),
    prisma.trashEntry.createMany({
      data: db.trash.map((t) => ({
        id: t.id,
        kind: t.kind,
        label: t.label,
        slug: t.slug,
        deletedAt: t.deletedAt,
        item: t.item as Prisma.InputJsonValue,
      })),
    }),
    prisma.siteSettings.upsert({
      where: { id: "site" },
      create: { id: "site", ...db.settings },
      update: { ...db.settings },
    }),
    // Timeout relevé : la transaction supprime/recrée toutes les collections
    // (~15 requêtes séquentielles) — sur une base distante (Aiven), le
    // défaut Prisma de 5 s peut expirer en pleine écriture du dashboard.
  ], { timeout: 30_000 });
}

/* ------------------------------------------------------------------ */
/* Accès contenu (driver auto : PostgreSQL si configuré, sinon JSON)   */
/* ------------------------------------------------------------------ */

export async function readContent(): Promise<ContentDB> {
  if (hasDatabase()) return loadContentFromDb();
  warnJsonFallback();
  return loadContentFromFile();
}

/**
 * Lecture toujours fraîche, hors cache "use cache".
 * Réservée aux handlers d'écriture (PUT contenu, actions d'authentif.) :
 * y lire via readContent() créait une entrée de cache périmée pendant la
 * requête même qui invalide ensuite le tag — l'ajout du dashboard
 * n'apparaissait alors sur le site qu'à la visite suivante.
 */
export async function readContentDirect(): Promise<ContentDB> {
  if (hasDatabase()) return loadContentFromDbUncached();
  warnJsonFallback();
  return loadContentFromFileUncached();
}

/** Références d'images stockées chez nous (supprimables) présentes dans un contenu. */
function collectStoredImageRefs(db: ContentDB): Set<string> {
  const out = new Set<string>();
  const add = (v: unknown) => {
    if (typeof v === "string" && isStoredImageRef(v)) out.add(v);
  };
  const fromItem = (item: unknown) => {
    if (!item || typeof item !== "object") return;
    const rec = item as Record<string, unknown>;
    add(rec.image);
    if (Array.isArray(rec.gallery)) for (const g of rec.gallery) add(g);
  };
  for (const s of db.services) add(s.image);
  for (const p of db.projects) {
    add(p.image);
    for (const g of p.gallery) add(g);
  }
  for (const a of db.articles) add(a.image);
  for (const t of db.trash) fromItem(t.item);
  return out;
}

export async function writeContent(db: ContentDB): Promise<void> {
  const before = await readContentDirect().catch(() => null);
  if (hasDatabase()) {
    await writeContentToDb(db);
  } else {
    warnJsonFallback();
    await writeContentFile(db);
  }
  // Suppression physique des fichiers images devenus orphelins :
  // suppression définitive depuis la corbeille, vidage de la corbeille,
  // ou remplacement d'image d'un élément. Les images encore référencées
  // (y compris dans la corbeille, donc restaurables) sont conservées.
  if (before) {
    const afterRefs = collectStoredImageRefs(db);
    const orphans = [...collectStoredImageRefs(before)].filter((r) => !afterRefs.has(r));
    if (orphans.length > 0) {
      await Promise.allSettled(orphans.map((ref) => deleteStoredImage(ref)));
      console.info("[contenu] images orphelines supprimées du stockage:", orphans);
    }
  }
  // Invalide le cache de lecture et régénère le site public immédiatement.
  // expire: 0 (et non le profil "max") : la prochaine requête doit bloquer
  // sur des données fraîches — avec "max", elle recevrait l'ancien contenu
  // pendant la revalidation en arrière-plan, et un ajout du dashboard
  // semblerait absent du site à la première visite.
  revalidateTag("site-content", { expire: 0 });
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------ */
/* Demandes de devis et messages de contact                            */
/* ------------------------------------------------------------------ */

export async function readRequests(): Promise<RequestsDB> {
  const prisma = getPrisma();
  if (prisma) {
    const [quotes, messages, candidatures] = await Promise.all([
      prisma.quoteRequest.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.candidature.findMany({ orderBy: { createdAt: "desc" } }),
    ]);
    return {
      quotes: quotes.map((q) => ({
        reference: q.reference,
        createdAt: q.createdAt.toISOString(),
        name: q.name,
        phone: q.phone,
        ...(q.email ? { email: q.email } : {}),
        projectType: q.projectType,
        location: q.location,
        ...(q.budget ? { budget: q.budget } : {}),
        ...(q.deadline ? { deadline: q.deadline } : {}),
        description: q.description,
        ...(q.attachments.length > 0 ? { attachments: q.attachments } : {}),
        status: STATUS_FROM_DB[q.status] ?? "Nouvelle",
      })),
      messages: messages.map((m) => ({
        reference: m.reference,
        createdAt: m.createdAt.toISOString(),
        name: m.name,
        phone: m.phone,
        ...(m.email ? { email: m.email } : {}),
        subject: m.subject,
        message: m.message,
        status: STATUS_FROM_DB[m.status] ?? "Nouvelle",
      })),
      candidatures: candidatures.map((c) => ({
        reference: c.reference,
        createdAt: c.createdAt.toISOString(),
        name: c.name,
        phone: c.phone,
        ...(c.email ? { email: c.email } : {}),
        jobSlug: c.jobSlug,
        jobTitle: c.jobTitle,
        message: c.message,
        ...(c.cvUrl ? { cvUrl: c.cvUrl } : {}),
        status: STATUS_FROM_DB[c.status] ?? "Nouvelle",
      })),
    };
  }

  warnJsonFallback();
  if (requestsCache) return requestsCache;
  try {
    const raw = await readFile(REQUESTS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<RequestsDB>;
    requestsCache = {
      quotes: Array.isArray(parsed.quotes) ? parsed.quotes : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      candidatures: Array.isArray(parsed.candidatures) ? parsed.candidatures : [],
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
  const prisma = getPrisma();
  if (prisma) {
    await prisma.quoteRequest.create({
      data: {
        reference: quote.reference,
        name: quote.name,
        phone: quote.phone,
        email: quote.email ?? null,
        projectType: quote.projectType,
        location: quote.location,
        budget: quote.budget ?? null,
        deadline: quote.deadline ?? null,
        description: quote.description,
        attachments: quote.attachments ?? [],
        status: STATUS_TO_DB[quote.status],
        createdAt: new Date(quote.createdAt),
      },
    });
    return;
  }
  const db = await readRequests();
  const next: RequestsDB = { ...db, quotes: [quote, ...db.quotes] };
  requestsCache = next;
  await writeRequestsFile(next);
}

export async function appendMessage(message: ContactMessage): Promise<void> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.contactMessage.create({
      data: {
        reference: message.reference,
        name: message.name,
        phone: message.phone,
        email: message.email ?? null,
        subject: message.subject,
        message: message.message,
        status: STATUS_TO_DB[message.status],
        createdAt: new Date(message.createdAt),
      },
    });
    return;
  }
  const db = await readRequests();
  const next: RequestsDB = { ...db, messages: [message, ...db.messages] };
  requestsCache = next;
  await writeRequestsFile(next);
}

export async function setQuoteStatus(
  reference: string,
  status: QuoteRequest["status"],
): Promise<void> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.quoteRequest.updateMany({
      where: { reference },
      data: { status: STATUS_TO_DB[status] },
    });
    return;
  }
  const db = await readRequests();
  const next: RequestsDB = {
    ...db,
    quotes: db.quotes.map((q) => (q.reference === reference ? { ...q, status } : q)),
  };
  requestsCache = next;
  await writeRequestsFile(next);
}

export async function appendCandidature(candidature: Candidature): Promise<void> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.candidature.create({
      data: {
        reference: candidature.reference,
        name: candidature.name,
        phone: candidature.phone,
        email: candidature.email ?? null,
        jobSlug: candidature.jobSlug,
        jobTitle: candidature.jobTitle,
        message: candidature.message,
        cvUrl: candidature.cvUrl ?? null,
        status: STATUS_TO_DB[candidature.status],
        createdAt: new Date(candidature.createdAt),
      },
    });
    return;
  }
  const db = await readRequests();
  const next: RequestsDB = {
    ...db,
    candidatures: [candidature, ...db.candidatures],
  };
  requestsCache = next;
  await writeRequestsFile(next);
}

/* ------------------------------------------------------------------ */
/* Newsletter double opt-in (Phase D)                                  */
/* ------------------------------------------------------------------ */

type NewsletterRecord = {
  email: string;
  status: NewsletterStatus;
  tokenHash: string;
  tokenExpires: string | null;
  createdAt: string;
  confirmedAt?: string;
};

const NEWSLETTER_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashNewsletterToken(token: string): string {
  return createHash("sha256").update(token.trim()).digest("hex");
}

const NEWSLETTER_STATUS_TO_DB: Record<NewsletterStatus, string> = {
  pending: "PENDING",
  confirmed: "CONFIRMED",
  unsubscribed: "UNSUBSCRIBED",
};
const NEWSLETTER_STATUS_FROM_DB: Record<string, NewsletterStatus> = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  UNSUBSCRIBED: "unsubscribed",
};

async function readNewsletterRecords(): Promise<NewsletterRecord[]> {
  const prisma = getPrisma();
  if (prisma) {
    const rows = await prisma.newsletterSubscriber.findMany({
      orderBy: { createdAt: "desc" },
    });
    return rows.map((r) => ({
      email: r.email,
      status: NEWSLETTER_STATUS_FROM_DB[r.status] ?? "pending",
      tokenHash: r.tokenHash,
      tokenExpires: r.tokenExpires ? r.tokenExpires.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
      ...(r.confirmedAt ? { confirmedAt: r.confirmedAt.toISOString() } : {}),
    }));
  }
  warnJsonFallback();
  try {
    const raw = await readFile(NEWSLETTER_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as NewsletterRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeNewsletterRecords(records: NewsletterRecord[]): Promise<void> {
  const prisma = getPrisma();
  if (prisma) {
    await prisma.$transaction([
      prisma.newsletterSubscriber.deleteMany(),
      prisma.newsletterSubscriber.createMany({
        data: records.map((r) => ({
          email: r.email,
          status: NEWSLETTER_STATUS_TO_DB[r.status],
          tokenHash: r.tokenHash,
          tokenExpires: r.tokenExpires ? new Date(r.tokenExpires) : null,
          confirmedAt: r.confirmedAt ? new Date(r.confirmedAt) : null,
          createdAt: new Date(r.createdAt),
        })),
      }),
    ]);
    return;
  }
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(NEWSLETTER_FILE, JSON.stringify(records, null, 2) + "\n", "utf8");
}

/**
 * Inscrit (ou réinscrit) un e-mail en attente de confirmation.
 * Retourne le jeton clair à envoyer par e-mail, ou null si l'adresse est
 * déjà confirmée (la route répond alors de façon générique, sans e-mail).
 */
export async function subscribeNewsletter(
  emailRaw: string,
): Promise<{ token: string } | null> {
  const email = emailRaw.trim().toLowerCase();
  const records = await readNewsletterRecords();
  const existing = records.find((r) => r.email === email);
  if (existing?.status === "confirmed") return null;

  const token = randomBytes(32).toString("hex");
  const record: NewsletterRecord = {
    email,
    status: "pending",
    tokenHash: hashNewsletterToken(token),
    tokenExpires: new Date(Date.now() + NEWSLETTER_TTL_MS).toISOString(),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  const next = [record, ...records.filter((r) => r.email !== email)];
  await writeNewsletterRecords(next);
  return { token };
}

/** Confirme un abonné via son jeton (même jeton ensuite valide pour se désinscrire). */
export async function confirmNewsletter(token: string): Promise<boolean> {
  const hash = hashNewsletterToken(token);
  const records = await readNewsletterRecords();
  const target = records.find((r) => r.tokenHash === hash);
  if (!target || target.status !== "pending") return false;
  if (target.tokenExpires && new Date(target.tokenExpires).getTime() < Date.now()) {
    return false;
  }
  const next = records.map((r) =>
    r.email === target.email
      ? { ...r, status: "confirmed" as NewsletterStatus, confirmedAt: new Date().toISOString() }
      : r,
  );
  await writeNewsletterRecords(next);
  return true;
}

export async function unsubscribeNewsletter(token: string): Promise<boolean> {
  const hash = hashNewsletterToken(token);
  const records = await readNewsletterRecords();
  const target = records.find((r) => r.tokenHash === hash);
  if (!target || target.status !== "confirmed") return false;
  const next = records.map((r) =>
    r.email === target.email ? { ...r, status: "unsubscribed" as NewsletterStatus } : r,
  );
  await writeNewsletterRecords(next);
  return true;
}

/**
 * Prépare une diffusion newsletter aux abonnés confirmés : fait pivoter
 * le jeton de désinscription de chacun (30 jours) et retourne les jetons
 * clairs pour construire les liens personnalisés des e-mails.
 * Les anciens liens de désinscription cessent de fonctionner ; le
 * dernier e-mail reçu porte toujours le lien valide.
 */
export async function prepareConfirmedSubscribersForBroadcast(): Promise<
  Array<{ email: string; unsubscribeToken: string }>
> {
  const records = await readNewsletterRecords();
  const recipients: Array<{ email: string; unsubscribeToken: string }> = [];
  const next = records.map((r) => {
    if (r.status !== "confirmed") return r;
    const unsubscribeToken = randomBytes(32).toString("hex");
    recipients.push({ email: r.email, unsubscribeToken });
    return {
      ...r,
      tokenHash: hashNewsletterToken(unsubscribeToken),
      tokenExpires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
  });
  if (recipients.length === 0) return recipients;
  await writeNewsletterRecords(next);
  return recipients;
}

/** Liste admin des abonnés, sans aucun secret (hashes de jetons exclus). */
export async function listNewsletterSubscribers(): Promise<NewsletterSubscriberPublic[]> {
  const records = await readNewsletterRecords();
  return records.map((r) => ({
    email: r.email,
    status: r.status,
    createdAt: r.createdAt,
    ...(r.confirmedAt ? { confirmedAt: r.confirmedAt } : {}),
  }));
}

/* ------------------------------------------------------------------ */
/* Droits des personnes : export et suppression par e-mail (Phase E)   */
/* ------------------------------------------------------------------ */

export type ClientDataExport = {
  email: string;
  quotes: QuoteRequest[];
  messages: ContactMessage[];
  candidatures: Candidature[];
  newsletter: NewsletterSubscriberPublic | null;
};

function sameEmail(value: string | undefined, email: string): boolean {
  return value?.trim().toLowerCase() === email;
}

export async function exportClientData(emailRaw: string): Promise<ClientDataExport> {
  const email = emailRaw.trim().toLowerCase();
  const db = await readRequests();
  const subscribers = await listNewsletterSubscribers();
  return {
    email,
    quotes: db.quotes.filter((q) => sameEmail(q.email, email)),
    messages: db.messages.filter((m) => sameEmail(m.email, email)),
    candidatures: db.candidatures.filter((c) => sameEmail(c.email, email)),
    newsletter: subscribers.find((s) => s.email === email) ?? null,
  };
}

export async function deleteClientData(
  emailRaw: string,
): Promise<{ quotes: number; messages: number; candidatures: number; newsletter: number }> {
  const email = emailRaw.trim().toLowerCase();
  const prisma = getPrisma();
  if (prisma) {
    const whereEmail = { email: { equals: email, mode: "insensitive" as const } };
    const [quotes, messages, candidatures, newsletter] = await Promise.all([
      prisma.quoteRequest.deleteMany({ where: whereEmail }),
      prisma.contactMessage.deleteMany({ where: whereEmail }),
      prisma.candidature.deleteMany({ where: whereEmail }),
      prisma.newsletterSubscriber.deleteMany({ where: whereEmail }),
    ]);
    return {
      quotes: quotes.count,
      messages: messages.count,
      candidatures: candidatures.count,
      newsletter: newsletter.count,
    };
  }

  const db = await readRequests();
  const counts = {
    quotes: db.quotes.filter((q) => sameEmail(q.email, email)).length,
    messages: db.messages.filter((m) => sameEmail(m.email, email)).length,
    candidatures: db.candidatures.filter((c) => sameEmail(c.email, email)).length,
    newsletter: 0,
  };
  const next: RequestsDB = {
    quotes: db.quotes.filter((q) => !sameEmail(q.email, email)),
    messages: db.messages.filter((m) => !sameEmail(m.email, email)),
    candidatures: db.candidatures.filter((c) => !sameEmail(c.email, email)),
  };
  requestsCache = next;
  await writeRequestsFile(next);

  const records = await readNewsletterRecords();
  const kept = records.filter((r) => r.email !== email);
  counts.newsletter = records.length - kept.length;
  if (counts.newsletter > 0) await writeNewsletterRecords(kept);
  return counts;
}
