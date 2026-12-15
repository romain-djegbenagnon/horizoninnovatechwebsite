// Sauvegarde PostgreSQL (Phase E, Aiven : docs/aiven.md) via pg_dump.
// Usage : DATABASE_URL=... bun scripts/backup-db.mjs
// DATABASE_DIRECT_URL (URI directe, hors pooler) est preferée si définie.
// Certificat CA Aiven : DATABASE_SSL_CA_CERT_PATH (fichier) ou
// DATABASE_SSL_CA_CERT (contenu PEM, écrit dans un fichier temporaire 0600
// le temps du dump puis supprimé ; PGSSLROOTCERT pour pg_dump/libpq).
// Sortie : backups/horizon-<horodatage>.sql (BACKUP_DIR pour personnaliser).
// Sans DATABASE_URL : avertissement et sortie propre (CI sans secret).
// Prerequis : le binaire `pg_dump` (client PostgreSQL) sur la machine/CI.
import { spawn } from "node:child_process";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

let url = process.env.DATABASE_DIRECT_URL || process.env.DATABASE_URL;
if (!url) {
  console.warn("[backup] DATABASE_URL absente : sauvegarde ignorée.");
  process.exit(0);
}

const dir = process.env.BACKUP_DIR || "backups";
await mkdir(dir, { recursive: true });

let tempCaPath = null;
try {
  const parsed = new URL(url);
  if (
    parsed.hostname.endsWith(".aivencloud.com") &&
    !parsed.searchParams.has("sslmode")
  ) {
    parsed.searchParams.set("sslmode", "require");
  }
  const caPath = process.env.DATABASE_SSL_CA_CERT_PATH;
  if (caPath && !parsed.searchParams.has("sslrootcert")) {
    parsed.searchParams.set("sslrootcert", caPath);
  }
  url = parsed.toString();
} catch {
  // URL non parsable : pg_dump la traitera telle quelle.
}

const caPem = process.env.DATABASE_SSL_CA_CERT?.trim();
if (caPem && !process.env.DATABASE_SSL_CA_CERT_PATH) {
  tempCaPath = path.join(dir, `.ca-${process.pid}.pem`);
  await writeFile(tempCaPath, caPem.endsWith("\n") ? caPem : `${caPem}\n`, { mode: 0o600 });
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const file = path.join(dir, `horizon-${stamp}.sql`);

const child = spawn("pg_dump", ["--dbname", url, "--file", file], {
  stdio: "inherit",
  env: {
    ...process.env,
    ...(tempCaPath ? { PGSSLROOTCERT: tempCaPath } : {}),
  },
});

async function cleanup() {
  if (tempCaPath) await unlink(tempCaPath).catch(() => undefined);
}

child.on("error", async (err) => {
  await cleanup();
  if (err && err.code === "ENOENT") {
    console.error(
      "[backup] pg_dump introuvable : installez le client PostgreSQL (paquet postgresql-client) puis réessayez.",
    );
  } else {
    console.error("[backup] échec du lancement de pg_dump", err);
  }
  process.exit(1);
});

child.on("close", async (code) => {
  await cleanup();
  if (code !== 0) {
    console.error(`[backup] pg_dump a échoué (code ${code}).`);
    process.exit(code ?? 1);
  }
  console.log(`[backup] sauvegarde créée : ${file}`);
  console.log(
    "[backup] Restauration (Aiven) : psql '<uri-directe>?sslmode=require&sslrootcert=<pgca.pem>' < <fichier> sur une base vierge, puis bun run build et vérification /api/admin/content.",
  );
});
