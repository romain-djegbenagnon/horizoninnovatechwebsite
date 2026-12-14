import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { verifySessionToken } from "@/lib/auth";

/**
 * Import d'images du tableau de bord.
 *
 * POST /api/admin/upload  (corps = fichier image binaire, Content-Type = type MIME)
 * -> { ok, url } où url est le chemin public sous /uploads/…
 *
 * Authentification : jeton de session signé (Bearer) ou mot de passe démo
 * historique (x-admin-password), comme /api/admin/content.
 * Le fichier est enregistré dans data/uploads/ avec un nom généré côté
 * serveur, et servi publiquement par la route /uploads/[filename] (les
 * fichiers ajoutés dans public/ après le build ne sont pas servis en
 * production). Seuls JPG, PNG, WebP, GIF et AVIF sont acceptés (5 Mo max).
 */

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

function isAuthed(request: Request): boolean {
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (verifySessionToken(bearer)) return true;
  const expected = process.env.ADMIN_DEMO_PASSWORD ?? "horizon-admin";
  return request.headers.get("x-admin-password") === expected;
}

export async function POST(request: Request) {
  if (!isAuthed(request)) {
    return NextResponse.json({ error: "Non autorisé (session admin requise)." }, { status: 401 });
  }

  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  const extension = ALLOWED_TYPES[contentType];
  if (!extension) {
    return NextResponse.json(
      { error: "Format non pris en charge. Utilisez JPG, PNG, WebP, GIF ou AVIF." },
      { status: 415 },
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BYTES) {
    return NextResponse.json({ error: "Image trop lourde (5 Mo maximum)." }, { status: 413 });
  }

  if (!request.body) {
    return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
  }

  const chunks: Buffer[] = [];
  let total = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel().catch(() => undefined);
      return NextResponse.json({ error: "Image trop lourde (5 Mo maximum)." }, { status: 413 });
    }
    chunks.push(Buffer.from(value));
  }
  if (total === 0) {
    return NextResponse.json({ error: "Fichier vide." }, { status: 400 });
  }

  const filename = `${Date.now()}-${randomBytes(6).toString("hex")}.${extension}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, filename), Buffer.concat(chunks));

  return NextResponse.json({ ok: true, url: `/uploads/${filename}` });
}
