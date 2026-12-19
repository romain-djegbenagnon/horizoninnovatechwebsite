import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import { Pool, type PoolConfig } from "pg";

/**
 * Client Prisma sur PostgreSQL managé Aiven (voir docs/aiven.md).
 * Retourne null quand DATABASE_URL est absente : lib/server-content.ts
 * bascule alors sur le repli fichiers JSON réservé au développement local.
 *
 * SSL : l'URI Aiven contient `sslmode=require`. Le certificat CA Aiven
 * (pgca.pem) est fourni soit en contenu PEM via DATABASE_SSL_CA_CERT
 * (cas serverless/Vercel), soit par chemin via DATABASE_SSL_CA_CERT_PATH
 * (local/CI). Sans CA, la vérification reste stricte (fail-closed) :
 * définir DATABASE_SSL_REJECT_UNAUTHORIZED=false uniquement en dev local.
 */
let client: PrismaClient | null | undefined;

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function readCertFile(path: string | undefined): string | undefined {
  if (!path) return undefined;
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}

function parsePoolMax(raw: string | undefined): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  // Défaut 3 : Aiven offre 20 connexions max et chaque processus
  // (serveur dev/prod, workers du build) ouvre son propre pool — un
  // défaut pg de 10 sature la base en parallèle (erreur P2037 au build).
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 100 ? parsed : 3;
}

/**
 * Construit la configuration du pool pg pour une URL donnée.
 * Fonction pure (hors lecture de fichiers CA) et testée unitairement.
 */
export function buildPoolConfig(
  databaseUrl: string,
  env: Record<string, string | undefined> = process.env,
): PoolConfig {
  const caPem =
    env.DATABASE_SSL_CA_CERT?.trim() ||
    readCertFile(env.DATABASE_SSL_CA_CERT_PATH?.trim() || undefined);
  const certPem =
    env.DATABASE_SSL_CERT?.trim() ||
    readCertFile(env.DATABASE_SSL_CERT_PATH?.trim() || undefined);
  const keyPem =
    env.DATABASE_SSL_KEY?.trim() ||
    readCertFile(env.DATABASE_SSL_KEY_PATH?.trim() || undefined);

  let sslmode: string | null = null;
  let connectionString = databaseUrl;
  try {
    const url = new URL(databaseUrl);
    sslmode = url.searchParams.get("sslmode")?.toLowerCase() ?? null;
    const needsSsl =
      sslmode === "require" || sslmode === "verify-ca" || sslmode === "verify-full";
    if (needsSsl) {
      // L'objet ssl explicite ci-dessous fait foi : retirer sslmode de
      // l'URI pour éviter toute interprétation libpq divergente côté pg.
      url.searchParams.delete("sslmode");
      connectionString = url.toString();
    }
  } catch {
    // URL non parsable : on laisse pg gérer/valider.
  }

  const config: PoolConfig = {
    connectionString,
    max: parsePoolMax(env.DATABASE_POOL_MAX),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  };

  const sslRequested =
    sslmode === "require" ||
    sslmode === "verify-ca" ||
    sslmode === "verify-full" ||
    Boolean(caPem || certPem || keyPem);
  if (sslRequested) {
    config.ssl = {
      ...(caPem ? { ca: caPem } : {}),
      ...(certPem ? { cert: certPem } : {}),
      ...(keyPem ? { key: keyPem } : {}),
      rejectUnauthorized:
        env.DATABASE_SSL_REJECT_UNAUTHORIZED?.trim().toLowerCase() !== "false",
    };
  }

  return config;
}

export function getPrisma(): PrismaClient | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (client === undefined) {
    const pool = new Pool(buildPoolConfig(url));
    client = new PrismaClient({ adapter: new PrismaPg(pool) });
  }
  return client;
}
