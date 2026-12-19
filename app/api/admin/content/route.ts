import { NextResponse, after } from "next/server";
import { getAdminSession, isAdministrator } from "@/lib/admin-session";
import { canWriteCollection } from "@/lib/rbac";
import { validateCollection } from "@/lib/content-schemas";
import { deleteClientData, exportClientData, listNewsletterSubscribers, readContent, readContentDirect, readRequests, setQuoteStatus, writeContent } from "@/lib/server-content";
import { isValidEmail } from "@/lib/validation";
import { reportError } from "@/lib/monitoring";
import { sendNewContentNewsletter, type NewContentCollection } from "@/lib/email";
import type { ContentDB } from "@/lib/server-content";
import type { AdminUser, TrashEntry } from "@/lib/admin-store";
import type { Article, Faq, Project, Service, Testimonial } from "@/lib/content";

/**
 * API du tableau de bord (Phase A — PLAN.md §A2).
 *
 * Authentification : session signée (cookie httpOnly `hi_admin_sess` ou
 * Bearer), revérifiée contre l'utilisateur courant. RBAC serveur :
 * - lecture/écriture : tout compte connecté (Administrateur ou Éditeur) ;
 * - collections `users`, `settings`, `trash` : Administrateur uniquement ;
 * - les secrets des utilisateurs (hashes) ne sont renvoyés qu'aux admins.
 *
 * GET  -> { content, requests }
 * PUT  -> { collection: "services"|"projects"|"articles"|"testimonials"|"users"|"settings"|"trash", value }
 * POST -> { action: "setQuoteStatus", reference, status }
 */

const COLLECTIONS = ["services", "projects", "articles", "testimonials", "faqs", "users", "settings", "trash"] as const;
type Collection = (typeof COLLECTIONS)[number];

/** Collections dont l'ajout d'éléments déclenche une newsletter aux abonnés. */
const ANNOUNCEABLE_COLLECTIONS: ReadonlySet<NewContentCollection> = new Set([
  "services",
  "projects",
  "articles",
  "testimonials",
  "faqs",
]);

function newItemKey(collection: Collection, item: unknown): string | null {
  if (!item || typeof item !== "object") return null;
  const rec = item as Record<string, unknown>;
  const value = collection === "testimonials" || collection === "faqs" ? rec.id : rec.slug;
  return typeof value === "string" && value ? value : null;
}

/** Éléments présents dans `validated` mais absents de l'état précédent (ajouts). */
function findNewItems(
  collection: Collection,
  before: ContentDB,
  validated: unknown,
): Record<string, unknown>[] {
  if (!Array.isArray(validated)) return [];
  const existing = new Set(
    (before[collection] as unknown[])
      .map((item) => newItemKey(collection, item))
      .filter((k): k is string => k !== null),
  );
  return validated.filter((item): item is Record<string, unknown> => {
    const key = newItemKey(collection, item);
    return key !== null && !existing.has(key);
  });
}

/** RBAC par collection : voir lib/rbac.ts (Phase C, testé). */

function unauthorized() {
  return NextResponse.json({ error: "Non autorisé (session admin requise)." }, { status: 401 });
}

function forbidden() {
  return NextResponse.json({ error: "Réservé aux administrateurs." }, { status: 403 });
}

export async function GET(request: Request) {
  const session = await getAdminSession(request);
  if (!session) return unauthorized();
  const [content, requests] = await Promise.all([readContent(), readRequests()]);
  // Liste newsletter (e-mails = données personnelles) : administrateurs uniquement.
  const newsletter = isAdministrator(session.user) ? await listNewsletterSubscribers() : [];
  // Les Éditeurs ne reçoivent jamais les hashes de mots de passe / de reset.
  const users = isAdministrator(session.user)
    ? content.users
    : content.users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt,
      }));
  return NextResponse.json({ content: { ...content, users }, requests, newsletter });
}

export async function PUT(request: Request) {
  const session = await getAdminSession(request);
  if (!session) return unauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { collection, value } = (body ?? {}) as { collection?: unknown; value?: unknown };
  if (typeof collection !== "string" || !(COLLECTIONS as readonly string[]).includes(collection)) {
    return NextResponse.json({ error: "Collection inconnue." }, { status: 422 });
  }
  const key = collection as Collection;

  if (!canWriteCollection(session.user.role, key)) return forbidden();

  // Phase C : validation par schéma Zod (lib/content-schemas.ts),
  // unicité des slugs et des e-mails incluses — 422 propre si invalide.
  const validation = validateCollection(key, value);
  if (!validation.ok) {
    return NextResponse.json(
      { error: `Données invalides (${key}) : ${validation.issues.join(" ; ")}` },
      { status: 422 },
    );
  }
  const validated = validation.value;

  // Lecture directe hors cache : lire via readContent() ici créerait une
  // entrée de cache périmée pendant cette même requête d'écriture, qui
  // invalide ensuite le tag — l'ajout serait invisible sur le site à la
  // première visite (voir readContentDirect dans lib/server-content.ts).
  const db = await readContentDirect();

  // Les hashes ne sont pas renvoyés aux non-admins : ne jamais écraser un
  // hash existant par undefined lors d'un PUT users.
  let nextValue: unknown = validated;
  if (key === "users" && Array.isArray(validated)) {
    nextValue = (validated as AdminUser[]).map((u) => {
      const existing = db.users.find((x) => x.id === u.id);
      return {
        ...u,
        passwordHash: u.passwordHash ?? existing?.passwordHash,
        resetTokenHash: u.resetTokenHash ?? existing?.resetTokenHash,
        resetTokenExpires: u.resetTokenExpires ?? existing?.resetTokenExpires,
      };
    });
  }

  const next: ContentDB =
    key === "settings"
      ? { ...db, settings: nextValue as ContentDB["settings"] }
      : { ...db, [key]: nextValue };

  await writeContent(next);

  // Nouveaux éléments publiés : newsletter aux abonnés confirmés, envoyée
  // après la réponse (after()) pour ne pas ralentir la sauvegarde ; un
  // échec d'envoi ne fait jamais échouer l'enregistrement.
  if (ANNOUNCEABLE_COLLECTIONS.has(key as NewContentCollection)) {
    const added = findNewItems(key, db, validated);
    if (added.length > 0) {
      const origin = new URL(request.url).origin;
      after(async () => {
        try {
          await sendNewContentNewsletter({
            origin,
            collection: key as NewContentCollection,
            items: added,
          });
        } catch (err) {
          void reportError("newsletter:broadcast", err, { collection: key });
        }
      });
    }
  }

  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const session = await getAdminSession(request);
  if (!session) return unauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { action, reference, status } = (body ?? {}) as {
    action?: unknown;
    reference?: unknown;
    status?: unknown;
  };

  if (action === "setQuoteStatus" && typeof reference === "string") {
    if (status !== "Nouvelle" && status !== "En cours" && status !== "Traitée") {
      return NextResponse.json({ error: "Statut invalide." }, { status: 422 });
    }
    await setQuoteStatus(reference, status);
    return NextResponse.json({ ok: true });
  }

  // Déplacement atomique vers la corbeille : retrait de la collection +
  // ajout dans la corbeille en UNE écriture (évite les courses entre deux PUT).
  if (action === "moveToTrash") {
    const { kind, entry } = (body ?? {}) as { kind?: unknown; entry?: unknown };
    const kinds = ["services", "projects", "articles", "testimonials", "faqs"] as const;
    if (typeof kind !== "string" || !(kinds as readonly string[]).includes(kind)) {
      return NextResponse.json({ error: "Type d'élément invalide." }, { status: 422 });
    }
    const e = entry as { id?: unknown; label?: unknown; slug?: unknown; deletedAt?: unknown; item?: unknown } | null;
    if (!e || typeof e.slug !== "string" || typeof e.item !== "object" || e.item === null) {
      return NextResponse.json({ error: "Entrée de corbeille invalide." }, { status: 422 });
    }
    const db = await readContentDirect();
    const keyOf = (it: unknown) => {
      const r = it as { slug?: unknown; id?: unknown };
      return typeof r.slug === "string" ? r.slug : typeof r.id === "string" ? r.id : "";
    };
    const current = db[kind as (typeof kinds)[number]] as unknown[];
    const remaining = current.filter((it) => keyOf(it) !== e.slug);
    if (remaining.length === current.length) {
      return NextResponse.json({ error: "Élément introuvable (déjà supprimé ?)." }, { status: 404 });
    }
    const trashEntry: TrashEntry = {
      id: typeof e.id === "string" ? e.id : `trash-${Date.now().toString(36)}`,
      kind: kind as TrashEntry["kind"],
      label: typeof e.label === "string" ? e.label : e.slug,
      slug: e.slug,
      deletedAt: typeof e.deletedAt === "string" ? e.deletedAt : new Date().toISOString(),
      item: e.item,
    };
    await writeContent({ ...db, [kind]: remaining, trash: [trashEntry, ...db.trash] });
    return NextResponse.json({ ok: true });
  }

  // Restauration atomique depuis la corbeille (même raison que ci-dessus).
  if (action === "restoreFromTrash") {
    const { trashId } = (body ?? {}) as { trashId?: unknown };
    if (typeof trashId !== "string") {
      return NextResponse.json({ error: "Identifiant de corbeille invalide." }, { status: 422 });
    }
    const db = await readContentDirect();
    const entry = db.trash.find((t) => t.id === trashId);
    if (!entry) {
      return NextResponse.json({ error: "Élément introuvable dans la corbeille." }, { status: 404 });
    }
    const trash = db.trash.filter((t) => t.id !== trashId);
    let next: ContentDB;
    switch (entry.kind) {
      case "services":
        next = { ...db, services: [...db.services, entry.item as Service], trash };
        break;
      case "projects":
        next = { ...db, projects: [entry.item as Project, ...db.projects], trash };
        break;
      case "articles":
        next = { ...db, articles: [entry.item as Article, ...db.articles], trash };
        break;
      case "testimonials":
        next = { ...db, testimonials: [...db.testimonials, entry.item as Testimonial], trash };
        break;
      default:
        next = { ...db, faqs: [...db.faqs, entry.item as Faq], trash };
    }
    await writeContent(next);
    return NextResponse.json({ ok: true });
  }

  // Droits des personnes (Phase E) : export/suppression des données d'un client, admin uniquement.
  if (action === "exportClientData" || action === "deleteClientData") {
    if (!isAdministrator(session.user)) return forbidden();
    const emailRaw = ((body ?? {}) as { email?: unknown }).email;
    const email = typeof emailRaw === "string" ? emailRaw.trim().toLowerCase() : "";
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 422 });
    }
    try {
      if (action === "exportClientData") {
        return NextResponse.json({ ok: true, data: await exportClientData(email) });
      }
      const counts = await deleteClientData(email);
      return NextResponse.json({ ok: true, counts });
    } catch (err) {
      void reportError("admin:rgpd", err, { action });
      return NextResponse.json({ error: "Opération impossible pour le moment." }, { status: 503 });
    }
  }

  return NextResponse.json({ error: "Action inconnue." }, { status: 422 });
}
