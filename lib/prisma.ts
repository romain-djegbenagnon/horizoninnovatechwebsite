import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

/**
 * Client Prisma (Phase A — PLAN.md §A1).
 * Retourne null quand DATABASE_URL est absente : lib/server-content.ts
 * bascule alors sur le repli fichiers JSON réservé au développement local.
 * En production DATABASE_URL est obligatoire (.env.example).
 */
let client: PrismaClient | null | undefined;

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPrisma(): PrismaClient | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (client === undefined) {
    client = new PrismaClient({ adapter: new PrismaPg(url) });
  }
  return client;
}
