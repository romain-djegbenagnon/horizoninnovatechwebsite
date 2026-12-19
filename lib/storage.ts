import { del, get, list, put } from "@vercel/blob";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Stockage des images importées depuis le tableau de bord (Phase A — PLAN.md §A3).
 * - Driver "blob" : Vercel Blob dès que BLOB_READ_WRITE_TOKEN est présent
 *   (injecté automatiquement par Vercel quand un store Blob est connecté au
 *   projet — action du propriétaire du projet/dépôt, voir la note de
 *   configuration dans PLAN.md §A3). Store public : l'URL stockée est l'URL
 *   CDN Blob complète. Store privé : upload en accès privé et URL stockée
 *   en /uploads/<fichier>, servie par la route proxy authentifiée côté
 *   serveur (app/uploads/[filename]/route.ts via getImage ci-dessous).
 * - Driver "local" (dev sans token) : data/uploads/, servi par
 *   app/uploads/[filename]/route.ts. La route /uploads sert aussi en repli
 *   les anciens fichiers locaux et, à défaut, les blobs par pathname.
 */
const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

function blobToken(): string | undefined {
  return process.env.BLOB_READ_WRITE_TOKEN || undefined;
}

export function storageDriver(): "blob" | "local" {
  return blobToken() ? "blob" : "local";
}

export async function putImage(
  filename: string,
  body: Buffer,
  contentType: string,
): Promise<{ filename: string; url: string }> {
  const token = blobToken();
  if (token) {
    try {
      const blob = await put(filename, body, {
        access: "public",
        contentType,
        // Le nom est déjà unique (horodatage + aléatoire côté route upload).
        addRandomSuffix: false,
        token,
      });
      return { filename, url: blob.url };
    } catch (err) {
      if (!/private store/i.test(err instanceof Error ? err.message : "")) throw err;
      // Store privé : upload en privé, servi via /uploads/<fichier>.
      await put(filename, body, {
        access: "private",
        contentType,
        addRandomSuffix: false,
        token,
      });
      return { filename, url: `/uploads/${filename}` };
    }
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, filename), body);
  return { filename, url: `/uploads/${filename}` };
}

/**
 * Supprime physiquement une image uploadée du stockage.
 * Accepte un chemin `/uploads/<fichier>` (drivers local et Blob privé)
 * ou une URL Blob publique complète. Les URLs externes (ex. Unsplash)
 * sont ignorées. Les erreurs sont silencieuses (fichier déjà absent…).
 */
export async function deleteStoredImage(ref: string): Promise<void> {
  const isLocalPath = ref.startsWith("/uploads/");
  const isBlobUrl = ref.includes(".blob.vercel-storage.com");
  if (!isLocalPath && !isBlobUrl) return;

  const filename = isLocalPath
    ? path.basename(ref.slice("/uploads/".length))
    : path.basename(new URL(ref).pathname);

  // Driver local (dev) — aussi tenté en repli si un blob a un homonyme local
  if (isLocalPath) {
    await unlink(path.join(UPLOAD_DIR, filename)).catch(() => undefined);
  }

  // Driver Blob (production)
  const token = blobToken();
  if (token && (isLocalPath || isBlobUrl)) {
    await del(isBlobUrl ? ref : filename, { token }).catch(() => undefined);
  }
}

/** Indique si une référence d'image pointe vers notre stockage (supprimable). */
export function isStoredImageRef(ref: string): boolean {
  return ref.startsWith("/uploads/") || ref.includes(".blob.vercel-storage.com");
}

export async function getImage(
  filename: string,
  fallbackContentType = "application/octet-stream",
): Promise<{ body: Uint8Array; contentType: string } | null> {
  // 1) Fichier local (dev / anciens uploads avant l'activation de Blob).
  try {
    const data = await readFile(path.join(UPLOAD_DIR, filename));
    return { body: new Uint8Array(data), contentType: fallbackContentType };
  } catch {
    // pas de fichier local : tentative Blob ci-dessous
  }

  // 2) Blob Vercel par pathname (compat des URLs /uploads héritées).
  const token = blobToken();
  if (!token) return null;
  try {
    const { blobs } = await list({ prefix: filename, token });
    const found = blobs.find((b) => b.pathname === filename);
    if (!found) return null;
    if (/\.private\.blob\.vercel-storage\.com/.test(found.url)) {
      const res = await get(filename, { access: "private", token });
      if (!res) return null;
      return {
        body: new Uint8Array(await new Response(res.stream).arrayBuffer()),
        contentType: res.headers.get("content-type") ?? fallbackContentType,
      };
    }
    const res = await fetch(found.url);
    if (!res.ok) return null;
    return {
      body: new Uint8Array(await res.arrayBuffer()),
      contentType: fallbackContentType,
    };
  } catch {
    return null;
  }
}
