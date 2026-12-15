import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { putImage } from "@/lib/storage";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { reportError } from "@/lib/monitoring";

/**
 * Téléversement public de pièces jointes (devis/candidatures, Phase D).
 * Même contrat que /api/admin/upload mais sans session : protégé par
 * rate-limit IP strict, taille maximale et liste de types fermée
 * (images + PDF). Le fichier n'est rattaché à une demande que si son URL
 * (générée ici) est ensuite validée par la route métier concernée.
 * POST (corps = binaire, Content-Type = type MIME) -> { ok, url }
 */
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export async function POST(request: Request) {
  const rl = await checkRateLimit(rateLimitKey(request, "pieces-jointes"), 6, 10 * 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Trop de fichiers envoyés. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  const extension = ALLOWED_TYPES[contentType];
  if (!extension) {
    return NextResponse.json(
      { error: "Format non pris en charge. Utilisez JPG, PNG, WebP ou PDF." },
      { status: 415 },
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BYTES) {
    return NextResponse.json({ error: "Fichier trop lourd (5 Mo maximum)." }, { status: 413 });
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
      return NextResponse.json({ error: "Fichier trop lourd (5 Mo maximum)." }, { status: 413 });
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
    void reportError("pieces-jointes:stockage", err, { filename });
    return NextResponse.json(
      { error: "Service temporairement indisponible. Réessayez plus tard." },
      { status: 503 },
    );
  }
}
