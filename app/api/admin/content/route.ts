import { NextResponse } from "next/server";
import { getAdminSession, isAdministrator } from "@/lib/admin-session";
import { canWriteCollection } from "@/lib/rbac";
import { validateCollection } from "@/lib/content-schemas";
import { deleteClientData, exportClientData, listNewsletterSubscribers, readContent, readRequests, setQuoteStatus, writeContent } from "@/lib/server-content";
import { isValidEmail } from "@/lib/validation";
import { reportError } from "@/lib/monitoring";
import type { ContentDB } from "@/lib/server-content";
import type { AdminUser } from "@/lib/admin-store";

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

  const db = await readContent();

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
