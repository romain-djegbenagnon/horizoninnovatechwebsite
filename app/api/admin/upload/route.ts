import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { getAdminSession } from "@/lib/admin-session";
import { putImage } from "@/lib/storage";

/**
 * Import d'images du tableau de bord (Phase A — PLAN.md §A3).
 *
 * POST /api/admin/upload  (corps = fichier image binaire, Content-Type = type MIME)
 * -> { ok, url } où url est le chemin public sous /uploads/…
 *
 * Authentification : session admin signée (cookie httpOnly ou Bearer).
 * Stockage : Vercel Blob dès que BLOB_READ_WRITE_TOKEN est présent,
 * sinon local (data/uploads) en dev — voir lib/storage.ts.
 * Seuls JPG, PNG, WebP, GIF et AVIF sont acceptés (5 Mo max).
 */

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export async function POST(request: Request) {
  const session = await getAdminSession(request);
  if (!session) {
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
  try {
    const { url } = await putImage(filename, Buffer.concat(chunks), contentType);
    return NextResponse.json({ ok: true, url });
  } catch (err) {
    console.error("[upload] échec du stockage:", err);
    return NextResponse.json(
      { error: "Échec du stockage de l'image. Vérifiez la configuration du stockage (Vercel Blob)." },
      { status: 502 },
    );
  }
}
