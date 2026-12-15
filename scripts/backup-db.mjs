// Sauvegarde PostgreSQL (Phase E) via pg_dump.
// Usage : DATABASE_URL=... bun scripts/backup-db.mjs
// Sortie : backups/horizon-<horodatage>.sql (BACKUP_DIR pour personnaliser).
// Sans DATABASE_URL : avertissement et sortie propre (CI sans secret).
// Prerequis : le binaire `pg_dump` (client PostgreSQL) sur la machine/CI.
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const url = process.env.DATABASE_URL;
if (!url) {
  console.warn("[backup] DATABASE_URL absente : sauvegarde ignorée.");
  process.exit(0);
}

const dir = process.env.BACKUP_DIR || "backups";
await mkdir(dir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const file = path.join(dir, `horizon-${stamp}.sql`);

const child = spawn("pg_dump", ["--dbname", url, "--file", file], {
  stdio: "inherit",
});

child.on("error", (err) => {
  if (err && err.code === "ENOENT") {
    console.error(
      "[backup] pg_dump introuvable : installez le client PostgreSQL (paquet postgresql-client) puis réessayez.",
    );
  } else {
    console.error("[backup] échec du lancement de pg_dump", err);
  }
  process.exit(1);
});

child.on("close", (code) => {
  if (code !== 0) {
    console.error(`[backup] pg_dump a échoué (code ${code}).`);
    process.exit(code ?? 1);
  }
  console.log(`[backup] sauvegarde créée : ${file}`);
  console.log("[backup] Exercice de restauration : psql <url> < <fichier> sur une base vierge, puis vérifiez /api/admin/content.");
});
