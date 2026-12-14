import { NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/auth";
import { readContent, readRequests, setQuoteStatus, writeContent } from "@/lib/server-content";
import type { ContentDB } from "@/lib/server-content";

/**
 * API du tableau de bord (phase démo).
 *
 * Authentification : en-tête `x-admin-password` comparé à la variable
 * ADMIN_DEMO_PASSWORD (défaut "horizon-admin", comme l'écran de connexion).
 * Phase 2 : remplacer par une vraie session Auth.js vérifiée côté serveur.
 *
 * GET  -> { content, requests }
 * PUT  -> { collection: "services"|"projects"|"articles"|"testimonials"|"users"|"settings", value }
 * POST -> { action: "setQuoteStatus", reference, status }
 */

const COLLECTIONS = ["services", "projects", "articles", "testimonials", "users", "settings", "trash"] as const;
type Collection = (typeof COLLECTIONS)[number];

function isAuthed(request: Request): boolean {
  // Session signée (nouveau) ou mot de passe démo historique (compatibilité tests)
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (verifySessionToken(bearer)) return true;
  const expected = process.env.ADMIN_DEMO_PASSWORD ?? "horizon-admin";
  return request.headers.get("x-admin-password") === expected;
}

function unauthorized() {
  return NextResponse.json({ error: "Non autorisé (mot de passe admin manquant ou invalide)." }, { status: 401 });
}

export async function GET(request: Request) {
  if (!isAuthed(request)) return unauthorized();
  const [content, requests] = await Promise.all([readContent(), readRequests()]);
  return NextResponse.json({ content, requests });
}

export async function PUT(request: Request) {
  if (!isAuthed(request)) return unauthorized();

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

  const db = await readContent();
  const next: ContentDB =
    key === "settings"
      ? { ...db, settings: value as ContentDB["settings"] }
      : { ...db, [key]: value };

  // Validation minimale : les collections doivent rester des tableaux (settings = objet)
  if (key !== "settings" && !Array.isArray(value)) {
    return NextResponse.json({ error: "La valeur doit être un tableau." }, { status: 422 });
  }
  if (key === "settings" && (typeof value !== "object" || value === null || Array.isArray(value))) {
    return NextResponse.json({ error: "Les paramètres doivent être un objet." }, { status: 422 });
  }

  await writeContent(next);
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  if (!isAuthed(request)) return unauthorized();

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

  return NextResponse.json({ error: "Action inconnue." }, { status: 422 });
}
