import { NextResponse } from "next/server";
import { getImage } from "@/lib/storage";

/**
 * Sert les images importées depuis le tableau de bord (/api/admin/upload),
 * stockées via lib/storage.ts (local en dev, S3-compatible en production).
 * Indispensable en production : les fichiers ajoutés dans public/ après
 * le build ne sont pas servis par Next.js.
 */

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;

  // Nom strictement validé : aucun séparateur ni traversal possible.
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(filename) || filename.includes("..")) {
    return new NextResponse("Not found", { status: 404 });
  }

  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  const contentType = CONTENT_TYPES[extension];
  if (!contentType) {
    return new NextResponse("Not found", { status: 404 });
  }

  const image = await getImage(filename, contentType);
  if (!image) {
    return new NextResponse("Not found", { status: 404 });
  }

  // Copie dans un buffer propre : BodyInit exige un Uint8Array<ArrayBuffer>.
  const body = new Uint8Array(image.body.byteLength);
  body.set(image.body);

  return new NextResponse(body, {
    headers: {
      "Content-Type": image.contentType,
      // Noms uniques (horodatage + aléatoire) : cache long sans risque.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
