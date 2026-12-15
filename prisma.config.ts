import { defineConfig } from "prisma/config";

/**
 * Configuration Prisma 7 (voir PLAN.md, Phase A1).
 * L'URL sert aux commandes migrate ; le client applicatif reçoit la même
 * DATABASE_URL via l'adapter @prisma/adapter-pg (lib/prisma.ts).
 * Le repli ci-dessous permet `prisma generate` sans base (build CI) :
 * la génération ne se connecte pas.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://localhost:5432/horizon_innovatech",
  },
});
