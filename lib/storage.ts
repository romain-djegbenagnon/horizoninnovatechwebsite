import { list, put } from "@vercel/blob";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Stockage des images importées depuis le tableau de bord (Phase A — PLAN.md §A3).
 * - Driver "blob" : Vercel Blob dès que BLOB_READ_WRITE_TOKEN est présent
 *   (injecté automatiquement par Vercel quand un store Blob est connecté au
 *   projet — action du propriétaire du projet/dépôt, voir la note de
 *   configuration dans PLAN.md §A3). Les images sont publiques et servies
 *   directement par le CDN Vercel ; l'URL stockée est l'URL Blob complète.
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
    const blob = await put(filename, body, {
      access: "public",
      contentType,
      // Le nom est déjà unique (horodatage + aléatoire côté route upload).
      addRandomSuffix: false,
      token,
    });
    return { filename, url: blob.url };
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, filename), body);
  return { filename, url: `/uploads/${filename}` };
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
