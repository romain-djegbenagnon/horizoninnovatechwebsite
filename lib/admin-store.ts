/**
 * Magasin de données du tableau de bord (client).
 *
 * Les contenus sont chargés depuis l'API serveur `/api/admin/content`
 * (source de vérité : `data/site-content.json`, voir lib/server-content.ts)
 * et affichés immédiatement avec les valeurs par défaut de `lib/content.ts`
 * pendant le chargement. Les sauvegardes sont optimistes puis persistées
 * côté serveur.
 *
 * Phase 2 : remplacer l'API fichier par Prisma + PostgreSQL et le mot de
 * passe démo par une session Auth.js — les formes de données restent les mêmes.
 */
import { useEffect, useSyncExternalStore } from "react";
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
  type Service,
  type Testimonial,
} from "./content";
import type {
  Candidature,
  ContactMessage,
  NewsletterSubscriberPublic,
  QuoteRequest,
} from "./requests";
import type { ContentDB, RequestsDB } from "./server-content";

export const ADMIN_CHANGE_EVENT = "hi-admin-change";
export const ADMIN_SESSION_KEY = "hi_admin_session";
export const ADMIN_PASSWORD_KEY = "hi_admin_pwd";
/** Identité affichée (non secrète) : le jeton vit en cookie httpOnly côté serveur. */
export const ADMIN_USER_KEY = "hi_admin_user";

/** Clés historiques (conservées pour compatibilité des anciens imports). */
export const ADMIN_KEYS = {
  services: "hi_admin_services",
  projects: "hi_admin_projects",
  articles: "hi_admin_articles",
  users: "hi_admin_users",
  settings: "hi_admin_settings",
} as const;

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "Administrateur" | "Éditeur";
  createdAt: string;
  /** Hash scrypt du mot de passe (jamais affiché). Absent pour les anciens comptes démo. */
  passwordHash?: string;
  /** Hash SHA-256 du code de réinitialisation en cours (mode démo). */
  resetTokenHash?: string;
  resetTokenExpires?: string;
};

/** Élément supprimé conservé dans la corbeille (restauration possible). */
export type TrashEntry = {
  id: string;
  kind: "services" | "projects" | "articles" | "testimonials" | "faqs";
  label: string;
  slug: string;
  deletedAt: string;
  item: unknown;
};

export type SiteSettings = {
  siteName: string;
  tagline: string;
  phoneDisplay: string;
  whatsappNumber: string;
  email: string;
  address: string;
  addressDetail: string;
  hours: string;
  latitude: number;
  longitude: number;
  facebookUrl: string;
  linkedinUrl: string;
  tiktokUrl: string;
};

const DEFAULT_SETTINGS: SiteSettings = {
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

const EMPTY_QUOTES: QuoteRequest[] = [];
const EMPTY_MESSAGES: ContactMessage[] = [];
const EMPTY_CANDIDATURES: Candidature[] = [];
const EMPTY_NEWSLETTER: NewsletterSubscriberPublic[] = [];

/* ------------------------------------------------------------------ */
/* Cache client + chargement API                                       */
/* ------------------------------------------------------------------ */

type AdminDB = ContentDB & {
  requests: RequestsDB;
  newsletter: NewsletterSubscriberPublic[];
};

let dbCache: AdminDB | null = null;
let loadPromise: Promise<void> | null = null;

export function subscribeAdminStore(onChange: () => void) {
  window.addEventListener(ADMIN_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(ADMIN_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function notifyAdminStore() {
  window.dispatchEvent(new Event(ADMIN_CHANGE_EVENT));
}

function adminHeaders(): Record<string, string> {
  // Phase A : la session voyage en cookie httpOnly (fetch same-origin
  // l'envoie automatiquement) ; aucun jeton n'est stocké côté client.
  return {};
}

/** Recharge le contenu depuis le serveur (après inscription/création de compte). */
export function reloadAdminDB() {
  dbCache = null;
  loadPromise = null;
  void ensureLoaded();
}

function ensureLoaded(): Promise<void> {
  if (dbCache) return Promise.resolve();
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      const res = await fetch("/api/admin/content", { headers: adminHeaders() });
      if (res.status === 401) {
        // Session démo absente/expirée : retour à l'écran de connexion
        try {
          sessionStorage.removeItem(ADMIN_SESSION_KEY);
          sessionStorage.removeItem(ADMIN_PASSWORD_KEY);
          sessionStorage.removeItem(ADMIN_USER_KEY);
        } catch {
          /* ignore */
        }
        notifyAdminStore();
        return;
      }
      if (!res.ok) return;
      const json = (await res.json()) as {
        content: ContentDB;
        requests: RequestsDB;
        newsletter?: NewsletterSubscriberPublic[];
      };
      dbCache = { ...json.content, requests: json.requests, newsletter: json.newsletter ?? [] };
      // Nettoyage des anciens stockages locaux (ère localStorage) :
      // la source de vérité est désormais le serveur uniquement.
      try {
        for (const key of [
          ADMIN_KEYS.services,
          ADMIN_KEYS.projects,
          ADMIN_KEYS.articles,
          ADMIN_KEYS.users,
          ADMIN_KEYS.settings,
          "hi_quote_requests",
          "hi_contact_messages",
        ]) {
          localStorage.removeItem(key);
        }
      } catch {
        /* ignore */
      }
      notifyAdminStore();
    } catch {
      /* hors-ligne : les valeurs par défaut restent affichées */
    } finally {
      loadPromise = null;
    }
  })();
  return loadPromise;
}

function useAdminDB(): AdminDB | null {
  useEffect(() => {
    void ensureLoaded();
  }, []);
  return useSyncExternalStore(
    subscribeAdminStore,
    () => dbCache,
    () => null,
  );
}

async function putCollection<K extends keyof ContentDB>(collection: K, value: ContentDB[K]) {
  // Mise à jour optimiste du cache local
  if (dbCache) {
    dbCache = { ...dbCache, [collection]: value };
    notifyAdminStore();
  }
  try {
    const res = await fetch("/api/admin/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...adminHeaders() },
      body: JSON.stringify({ collection, value }),
    });
    if (!res.ok) console.warn("[admin] sauvegarde refusée", collection, res.status);
  } catch (err) {
    console.warn("[admin] sauvegarde impossible", collection, err);
  }
}

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

export function useServices(): Service[] {
  return useAdminDB()?.services ?? SERVICES;
}
export function saveServices(items: Service[]) {
  void putCollection("services", items);
}
export const SERVICE_SEED = SERVICES;

export function useProjects(): Project[] {
  return useAdminDB()?.projects ?? PROJECTS;
}
export function saveProjects(items: Project[]) {
  void putCollection("projects", items);
}
export const PROJECT_SEED = PROJECTS;

export function useArticles(): Article[] {
  return useAdminDB()?.articles ?? ARTICLES;
}
export function saveArticles(items: Article[]) {
  void putCollection("articles", items);
}
export const ARTICLE_SEED = ARTICLES;

export function useTestimonials(): Testimonial[] {
  return useAdminDB()?.testimonials ?? TESTIMONIALS;
}
export function saveTestimonials(items: Testimonial[]) {
  void putCollection("testimonials", items);
}
export const TESTIMONIAL_SEED = TESTIMONIALS;

export function useFaqs(): Faq[] {
  return useAdminDB()?.faqs ?? DEFAULT_FAQS;
}
export function saveFaqs(items: Faq[]) {
  void putCollection("faqs", items);
}
export const FAQ_SEED = DEFAULT_FAQS;

export function useUsers(): AdminUser[] {
  return useAdminDB()?.users ?? [];
}
export function saveUsers(items: AdminUser[]) {
  void putCollection("users", items);
}

export function useSettings(): SiteSettings {
  return useAdminDB()?.settings ?? DEFAULT_SETTINGS;
}
export function saveSettings(settings: SiteSettings) {
  void putCollection("settings", settings);
}
export const SETTINGS_SEED = DEFAULT_SETTINGS;

export function useTrash(): TrashEntry[] {
  return useAdminDB()?.trash ?? EMPTY_TRASH;
}
export function saveTrash(items: TrashEntry[]) {
  void putCollection("trash", items);
}

/**
 * Déplacement ATOMIQUE vers la corbeille : une seule requête serveur
 * retire l'élément de sa collection et l'ajoute à la corbeille.
 * (Deux PUT séparés pouvaient se marcher dessus et faire réapparaître
 * l'élément supprimé sur le site public.)
 */
export function moveToTrash(kind: TrashEntry["kind"], item: unknown, label: string, slug: string) {
  const entry: TrashEntry = {
    id: makeId(),
    kind,
    label,
    slug,
    deletedAt: new Date().toISOString(),
    item,
  };
  if (dbCache) {
    const keyOf = (it: unknown) => {
      const r = it as { slug?: unknown; id?: unknown };
      return typeof r.slug === "string" ? r.slug : typeof r.id === "string" ? r.id : "";
    };
    const filtered = (dbCache[kind] as unknown[]).filter((it) => keyOf(it) !== slug);
    dbCache = { ...dbCache, [kind]: filtered, trash: [entry, ...dbCache.trash] } as AdminDB;
    notifyAdminStore();
  }
  void (async () => {
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminHeaders() },
        body: JSON.stringify({ action: "moveToTrash", kind, entry }),
      });
      if (!res.ok) console.warn("[admin] déplacement corbeille refusé", res.status);
    } catch (err) {
      console.warn("[admin] déplacement corbeille impossible", err);
    }
  })();
}

/** Restauration ATOMIQUE depuis la corbeille (une seule écriture serveur). */
export function restoreFromTrash(entry: TrashEntry) {
  if (dbCache) {
    const trash = dbCache.trash.filter((t) => t.id !== entry.id);
    switch (entry.kind) {
      case "services":
        dbCache = { ...dbCache, services: [...dbCache.services, entry.item as ContentDB["services"][number]], trash };
        break;
      case "projects":
        dbCache = { ...dbCache, projects: [entry.item as ContentDB["projects"][number], ...dbCache.projects], trash };
        break;
      case "articles":
        dbCache = { ...dbCache, articles: [entry.item as ContentDB["articles"][number], ...dbCache.articles], trash };
        break;
      case "testimonials":
        dbCache = { ...dbCache, testimonials: [...dbCache.testimonials, entry.item as ContentDB["testimonials"][number]], trash };
        break;
      default:
        dbCache = { ...dbCache, faqs: [...dbCache.faqs, entry.item as ContentDB["faqs"][number]], trash };
    }
    notifyAdminStore();
  }
  void (async () => {
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminHeaders() },
        body: JSON.stringify({ action: "restoreFromTrash", trashId: entry.id }),
      });
      if (!res.ok) console.warn("[admin] restauration refusée", res.status);
    } catch (err) {
      console.warn("[admin] restauration impossible", err);
    }
  })();
}

const EMPTY_TRASH: TrashEntry[] = [];

export function useQuoteRequests(): QuoteRequest[] {
  return useAdminDB()?.requests.quotes ?? EMPTY_QUOTES;
}
export function useContactMessages(): ContactMessage[] {
  return useAdminDB()?.requests.messages ?? EMPTY_MESSAGES;
}
export function useCandidatures(): Candidature[] {
  return useAdminDB()?.requests.candidatures ?? EMPTY_CANDIDATURES;
}
export function useNewsletterSubscribers(): NewsletterSubscriberPublic[] {
  return useAdminDB()?.newsletter ?? EMPTY_NEWSLETTER;
}

export function setQuoteStatus(reference: string, status: QuoteRequest["status"]) {
  if (dbCache) {
    dbCache = {
      ...dbCache,
      requests: {
        ...dbCache.requests,
        quotes: dbCache.requests.quotes.map((q) =>
          q.reference === reference ? { ...q, status } : q,
        ),
      },
    };
    notifyAdminStore();
  }
  void (async () => {
    try {
      await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminHeaders() },
        body: JSON.stringify({ action: "setQuoteStatus", reference, status }),
      });
    } catch (err) {
      console.warn("[admin] statut devis impossible", err);
    }
  })();
}

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

export function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 10);
}

export function formatDateFr(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}
