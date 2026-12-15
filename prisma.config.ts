import { defineConfig } from "prisma/config";

/**
 * Configuration Prisma 7 (voir PLAN.md, Phase A1 ; Aiven : docs/aiven.md).
 * L'URL sert aux commandes migrate ; le client applicatif reçoit la même
 * DATABASE_URL via l'adapter @prisma/adapter-pg (lib/prisma.ts).
 * DATABASE_DIRECT_URL prime sur DATABASE_URL pour les migrations quand
 * DATABASE_URL passe par un pooler PgBouncer (mode transaction).
 * Le repli ci-dessous permet `prisma generate` sans base (build CI) :
 * la génération ne se connecte pas.
 */
export function migrateUrl(): string {
  const base =
    process.env.DATABASE_DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();
  if (!base) return "postgresql://localhost:5432/horizon_innovatech";

  try {
    const url = new URL(base);
    if (
      url.hostname.endsWith(".aivencloud.com") &&
      !url.searchParams.has("sslmode")
    ) {
      url.searchParams.set("sslmode", "require");
    }
    const caPath = process.env.DATABASE_SSL_CA_CERT_PATH?.trim();
    if (caPath && !url.searchParams.has("sslrootcert")) {
      url.searchParams.set("sslrootcert", caPath);
    }
    return url.toString();
  } catch {
    return base;
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: migrateUrl(),
  },
});
