// Smoke tests production (non destructifs) — Phase C (PLAN.md §5).
// Usage : SMOKE_BASE_URL=https://horizoninnovatech.com bun run smoke
// Par defaut : http://localhost:3000
const base = (process.env.SMOKE_BASE_URL || "http://localhost:3000").replace(/\/$/, "");

let failures = 0;

async function check(label, fn) {
  try {
    await fn();
    console.log(`PASS ${label}`);
  } catch (err) {
    failures += 1;
    console.log(`FAIL ${label} — ${err instanceof Error ? err.message : String(err)}`);
  }
}

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

await check("GET / => 200 et marque Horizon Innovatech", async () => {
  const res = await fetch(`${base}/`);
  assert(res.status === 200, `statut ${res.status}`);
  const html = await res.text();
  assert(html.includes("Horizon Innovatech"), "contenu introuvable");
});

await check("GET /robots.txt => /admin interdit", async () => {
  const res = await fetch(`${base}/robots.txt`);
  assert(res.status === 200, `statut ${res.status}`);
  const txt = await res.text();
  assert(txt.includes("/admin"), "regle /admin absente");
});

await check("GET /sitemap.xml => contient /contact", async () => {
  const res = await fetch(`${base}/sitemap.xml`);
  assert(res.status === 200, `statut ${res.status}`);
  const xml = await res.text();
  assert(xml.includes("/contact"), "URL /contact absente du sitemap");
});

await check("POST /api/admin/auth (mauvais identifiants) => 401", async () => {
  const res = await fetch(`${base}/api/admin/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login", identifier: "smoke@invalid.local", password: "wrong-password" }),
  });
  assert(res.status === 401, `statut ${res.status}`);
});

await check("GET /api/admin/content sans session => 401", async () => {
  const res = await fetch(`${base}/api/admin/content`);
  assert(res.status === 401, `statut ${res.status}`);
});

await check("Honeypot devis => 201 sans persistance (reference IGNORE)", async () => {
  const res = await fetch(`${base}/api/devis`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ website: "http://spam.example" }),
  });
  assert(res.status === 201, `statut ${res.status}`);
  const json = await res.json().catch(() => ({}));
  assert(String(json.reference ?? "").endsWith("IGNORE"), `reference inattendue ${json.reference}`);
});

if (failures > 0) {
  console.log(`\n${failures} verification(s) en echec`);
  process.exit(1);
}
console.log("\nSmoke tests OK");
