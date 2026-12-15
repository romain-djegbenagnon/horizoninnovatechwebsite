import { z } from "zod";

/**
 * Schémas de validation des collections du CMS (Phase C — PLAN.md §5).
 * Utilisés par PUT /api/admin/content (422 propre plutôt que sauvegarde
 * aveugle). `z.looseObject` préserve les clés inconnues renvoyées par
 * l'admin (ex. passwordHash sur users, champs futurs) tout en vérifiant
 * la forme des champs connus. Testés contre les données seed réelles
 * par test/content-schemas.test.ts.
 */
const slug = z.string().trim().min(1, "slug requis").max(160);
const requiredText = z.string().min(1);
const text = z.string();

export const serviceSchema = z.looseObject({
  slug,
  title: requiredText,
  short: requiredText,
  description: requiredText,
  image: requiredText,
  imageAlt: text,
  points: z.array(z.string()),
});

export const projectSchema = z.looseObject({
  slug,
  title: requiredText,
  category: z.enum(["batiments", "routes", "genie-civil"]),
  location: requiredText,
  year: requiredText,
  client: text,
  surface: text.optional(),
  description: requiredText,
  challenge: text,
  result: text,
  image: requiredText,
  imageAlt: text,
  gallery: z.array(z.string()),
  featured: z.boolean().optional(),
});

export const articleSchema = z.looseObject({
  slug,
  title: requiredText,
  excerpt: text,
  body: z.array(z.string()),
  date: text,
  tag: text,
  image: requiredText,
  imageAlt: text,
});

export const testimonialSchema = z.looseObject({
  id: requiredText,
  quote: requiredText,
  author: requiredText,
  context: text,
});

export const faqSchema = z.looseObject({
  id: requiredText,
  question: requiredText,
  answer: requiredText,
});

const emailShape = z
  .string()
  .regex(/[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "adresse e-mail invalide");

export const userSchema = z.looseObject({
  id: requiredText,
  name: text,
  email: emailShape,
  role: z.enum(["Administrateur", "Éditeur"]),
  createdAt: text,
  passwordHash: z.string().optional(),
  resetTokenHash: z.string().optional(),
  resetTokenExpires: z.string().optional(),
});

export const settingsSchema = z.looseObject({
  siteName: requiredText,
  tagline: text,
  phoneDisplay: text,
  whatsappNumber: text,
  email: text,
  address: text,
  addressDetail: text,
  hours: text,
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  facebookUrl: text,
  linkedinUrl: text,
  tiktokUrl: text,
});

export const trashEntrySchema = z.looseObject({
  id: requiredText,
  kind: z.enum(["services", "projects", "articles", "testimonials", "faqs"]),
  label: text,
  slug: text,
  deletedAt: text,
  item: z.unknown(),
});

export const COLLECTION_SCHEMAS = {
  services: z.array(serviceSchema),
  projects: z.array(projectSchema),
  articles: z.array(articleSchema),
  testimonials: z.array(testimonialSchema),
  faqs: z.array(faqSchema),
  users: z.array(userSchema),
  settings: settingsSchema,
  trash: z.array(trashEntrySchema),
} as const;

export type ContentCollection = keyof typeof COLLECTION_SCHEMAS;

/** Valeurs de `key` dupliquées dans une collection (slugs ou e-mails). */
export function findDuplicates(
  items: readonly Record<string, unknown>[],
  key: string,
  caseInsensitive = false,
): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const item of items) {
    const raw = item[key];
    if (typeof raw !== "string" || raw === "") continue;
    const normalized = caseInsensitive ? raw.toLowerCase() : raw;
    if (seen.has(normalized)) duplicates.add(raw);
    seen.add(normalized);
  }
  return [...duplicates];
}

export type ValidationResult =
  | { ok: true; value: unknown }
  | { ok: false; issues: string[] };

/**
 * Valide la valeur d'un PUT : forme (Zod) + unicité des slugs
 * (services/projects/articles) et des e-mails/id (users).
 */
export function validateCollection(
  collection: string,
  value: unknown,
): ValidationResult {
  const schema =
    COLLECTION_SCHEMAS[collection as ContentCollection] as
      | (typeof COLLECTION_SCHEMAS)[ContentCollection]
      | undefined;
  if (!schema) return { ok: false, issues: [`Collection inconnue : ${collection}`] };

  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues
        .slice(0, 5)
        .map((i) => `${i.path.join(".") || "(racine)"} : ${i.message}`),
    };
  }

  const issues: string[] = [];
  if (Array.isArray(parsed.data)) {
    const items = parsed.data as Record<string, unknown>[];
    if (["services", "projects", "articles"].includes(collection)) {
      for (const dup of findDuplicates(items, "slug")) {
        issues.push(`slug en double : ${dup}`);
      }
    }
    if (collection === "users") {
      for (const dup of findDuplicates(items, "email", true)) {
        issues.push(`e-mail en double : ${dup}`);
      }
      for (const dup of findDuplicates(items, "id")) {
        issues.push(`id en double : ${dup}`);
      }
    }
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, value: parsed.data };
}
