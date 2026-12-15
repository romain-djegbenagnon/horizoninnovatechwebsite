# Audit de complétion et de sécurité — Horizon Innovatech

> Audit réalisé après implémentation des Phases A (productionisation), C (qualité)
> et D (fonctionnalités + backend), Resend/Vercel Blob inclus.
> Méthode : relecture du code via le graphe Gortex, suite de tests (57), smoke
> tests HTTP réels sur build de production et en mode dev (newsletter), `bun audit`,
> recherche de secrets en dur, contrôle des en-têtes sur réponse réelle.
>
> **Verdict synthétique : code complet côté fonctionnalités programmables, aucune
> vulnérabilité critique/haute dans le code applicatif ; activation en production
> conditionnée aux credentials et actions du propriétaire (voir §4).**

## 1. Audit de complétion

### Phase A — Productionisation du socle : ✅ code terminé, activation par credentials

| Élément | État |
|---|---|
| PostgreSQL/Prisma (double driver, migration `phase_a_init` + `phase_d`) | Fait — `DATABASE_URL` + `migrate deploy` par le propriétaire |
| Auth durcie (cookie httpOnly Secure, RBAC serveur, suppression démo, rate-limit, fingerprint `ph`) | Fait — migration Auth.js/NextAuth optionnelle (§A6 du PLAN) |
| Stockage Vercel Blob (`lib/storage.ts`) | Fait — store à connecter par le propriétaire du projet Vercel |
| E-mails Resend (`lib/email.ts`) | Fait — clé + domaine vérifié par le propriétaire |
| Erreurs non masquées (503), config documentée | Fait |

### Phase B — Contenu officiel : ❌ en attente de l'entreprise

Coordonnées/adresse/GPS réels, logo officiel, photos Unsplash de démo, textes/
actualités/témoignages officiels, réseaux sociaux `#`, jeton Mapbox production,
FAQ/offres provisoires (`DEFAULT_FAQS`, `JOBS`), immatriculation des mentions
légales. Restent 3 TODO formels dans le code (`lib/content.ts`, `Logo.tsx`) —
inchangés depuis l'audit initial, par conception (contenu à fournir).

### Phase C — Qualité/CI/déploiement : ✅ code terminé, déploiement par le propriétaire

57 tests unitaires Bun verts (validation, auth, rate-limit, RBAC, schémas Zod sur
données réelles, CSV, PDF, suivi), CI GitHub Actions, schémas Zod + unicité des
slugs sur les `PUT`, honeypot anti-spam, scaffold nettoyé, script smoke prod.
Restent : e2e navigateur (Playwright) non écrit, Turnstile (si volume),
déploiement effectif (variables/BLOB/migrate/smoke par le propriétaire).

### Phase D — Fonctionnalités produit : ✅ implémenté (sauf multilingue, décision métier)

- Suivi public de devis (`/suivi` + `GET /api/suivi`, DTO sans PII) — testé E2E.
- Pièces jointes devis/candidatures (`/api/pieces-jointes`, allowlist d'URLs) — testé E2E (upload, devis lié, URL externe refusée 422).
- Fiches services `/services/[slug]` (SEO, JSON-LD, breadcrumb, sitemap, footer) — 200 vérifiés.
- Exports CSV admin des 4 listes (devis, messages, candidatures, newsletter) avec garde anti-injection de formules.
- Newsletter double opt-in complète (inscription → confirmation → désinscription, jetons hashés) — parcours E2E testé en dev.
- Pages `/mentions-legales` et `/confidentialite` (contenu basé sur les paramètres ; compléments Phase B).
- Carrières (`/carrieres` + `POST /api/candidatures` avec CV) et FAQ éditable (`/faq`, manager admin, corbeille).
- PDF d'accusé de devis joint à la confirmation Resend (testé unitairement : en-tête %PDF, > 500 o).
- Notifications : e-mail Resend + webhook sortant générique (`WHATSAPP_NOTIFY_WEBHOOK_URL`). L'API officielle WhatsApp Business n'est pas branchée (webhook compatible passerelles).
- Analytics : aucun tracker tiers (choix privacy documenté) ; compteurs internes de l'admin.
- Multilingue FR/EN : **non implémenté**, décision métier en attente.

**Routes backend** (build de production, 24 routes API/pages nouvelles ou modifiées
vérifiées au build) : publiques `POST /api/contact`, `POST /api/devis`,
`POST /api/candidatures`, `POST /api/newsletter (+confirmer/desinscrire)`,
`POST /api/pieces-jointes`, `GET /api/suivi`, `GET /uploads/[filename]` ;
admin `POST /api/admin/auth`, `GET/PUT/POST /api/admin/content`,
`POST /api/admin/upload`. Toutes les écritures passent par `lib/server-content.ts`
(Prisma si `DATABASE_URL`, sinon JSON dev journalisé).

## 2. Audit de sécurité

### 2.1 Contrôles vérifiés effectifs

- **Mots de passe** : scrypt (sel aléatoire 16 o), jamais stockés ni renvoyés en clair ; comparaison à temps constant (`timingSafeEqual`).
- **Session** : HMAC-SHA256, cookie `HttpOnly; SameSite=Lax; Secure` en production (constaté sur réponse réelle), révocation par empreinte du hash (`ph`) revérifiée à chaque requête contre l'utilisateur courant.
- **RBAC serveur** : matrice collections × rôles testée ; `users`/`settings`/`trash` réservés aux Administrateurs ; secrets utilisateurs expurgés pour les Éditeurs ; liste newsletter (PII) réservée aux administrateurs.
- **Validation** : Zod sur tous les `PUT` admin (forme + unicité slugs/e-mails) ; validation métier + longueurs plafonnées sur formulaires publics ; URL de pièces jointes en allowlist stricte (`/uploads/…` ou `*.public.blob.vercel-storage.com`).
- **Anti-abus** : honeypots (contact/devis/candidature/newsletter), rate-limiting par IP sur login (8/15 min), forgot (3/15 min), register, formulaires publics, suivi (10/min), pièces jointes (6/10 min).
- **Jetons** : reset et newsletter stockés uniquement hashés (SHA-256), expiration (15 min reset, 7 j confirmation), réponses génériques anti-énumération (forgot/newsletter).
- **Fichiers** : types MIME fermés (images + PDF côté public), 5 Mo max dé enforced en streaming, noms générés serveur, protection anti-traversal sur `/uploads`.
- **CSV** : cellules quotées + préfixe anti-formule (`= + - @`) testé.
- **En-têtes** (constatés en réel) : `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Secrets** : aucun credential réel dans le dépôt (recherche `re_live_`, `vercel_blob_rw_`, `AKIA`, `sk_live` — seul le placeholder documentaire de `.env.example` matche) ; `AUTH_SECRET` obligatoire en production (échec explicite sinon).
- **SEO/robots** : `/admin` et `/api/` interdits aux robots.

### 2.2 Constats (par sévérité)

| # | Sévérité | Constat | Mitigation / recommandation |
|---|---|---|---|
| S1 | Moyenne | Rate-limiting **mémoire par instance** : en serverless multi-instance, les compteurs ne sont pas partagés (contournement partiel du brute-force et de l'anti-spam). | Redis distribué (Upstash) — Phase E du PLAN. |
| S2 | Moyenne | `POST /api/pieces-jointes` **non authentifié** : un tiers peut héberger des fichiers sous le domaine/Blob public (coût stockage, contenu abusif). | Rate-limit + taille + types fermés en place ; ajouter Turnstile et scan antivirus, quotas et expiration des blobs non rattachés. |
| S3 | Moyenne | Compte admin seedé au mot de passe **publiquement documenté** (`horizon-admin`, README + code de seed) sans changement forcé à la première connexion. | Rotation immédiate par le propriétaire à la mise en production ; idéalement flag `mustChangePassword` (Phase E). |
| S4 | Faible | Le jeton **Bearer reste accepté** en plus du cookie (compatibilité) : un ancien client stockant le jeton en `sessionStorage` réexposerait la session au XSS. Le client actuel ne stocke plus que le cookie. | Retirer le support Bearer après transition. |
| S5 | Faible | `writeContent` remplace **intégralement** les collections en transaction : deux admins simultanés → la dernière écriture écrase silencieusement l'autre (pas de verrouillage optimiste). | Versionnage/ETag sur les collections si édition concurrente réelle. |
| S6 | Faible | **Pas de CSP** globale (en-têtes présents sans `Content-Security-Policy`) : Mapbox/Unsplash/Blob imposent une politique sur mesure, non définie. | CSP restreinte testée par route (Phase E). |
| S7 | Faible | Jeton newsletter **réutilisé** confirmation + désinscription, sans expiration après confirmation : un ancien e-mail fuité permet de désinscrire un tiers (impact faible, irréversible seulement jusqu'à réinscription). | Jeton de désinscription séparé/signé. |
| S8 | Faible | Références devis courtes (5 car. base36) + oracle d'existence via `/api/suivi` (200/404, sans PII) : énumération possible malgré le rate-limit (cf. S1). | Allonger le générateur (8+ car.) — le format DTO `{4,}` y est déjà compatible. |
| S9 | Faible | Le **webhook** sortant envoie téléphone/e-mail à un endpoint tiers ; le secret d'en-tête est optionnel. | Secret obligatoire si URL définie en prod ; minimiser le payload. |
| S10 | Info | `bun audit` : **2 vulnérabilités "high" transitives** non corrigeables par `audit fix`/`update` (plages épinglées) — `effect@3.20` via `@prisma/config` (CLI dev uniquement) et `zod@4.1.11` transitif (eslint, `@vercel/cli-config`), alors que le `zod` direct utilisé par l'app est **4.6.7 (corrigé, ≥ 4.6.6)**. Surface runtime : négligeable (outillage dev). | Surveiller `bun audit` en CI ; overrides si correctif publié. |
| S11 | Info | Logs serveur/hébergeur : références, noms et téléphones peuvent apparaître dans les logs de plateforme (notifications, console dev). | Rétention des logs chez le fournisseur ; éviter les PII en logs (déjà limité aux références côté devis/contact). |
| S12 | Info | Sans `DATABASE_URL`, le driver JSON écrit sur disque éphémère **sans erreur visible** en serverless : risque de perte silencieuse si la variable est oubliée en production (seul un avertissement console le signale). | Exiger `DATABASE_URL` en production (même fail-fast que `AUTH_SECRET`) — décision d'exploitation. |

### 2.3 Corrigé pendant l'audit

- **Décodage cookie** : `decodeURIComponent` pouvait lever une exception sur un cookie malformé (`%` invalide) → 500 au lieu de 401. Corrigé (`try/catch`, valeur brute rejetée ensuite par la signature) + test ajouté (57/57 verts).
- **JSON-LD** : échappement `<` → `\u003c` dans les 3 blocs `dangerouslySetInnerHTML` (layout, FAQ, fiche service) pour empêcher toute sortie de balise `<script>` via un contenu édité en admin.

## 3. Synthèse chiffrée

- Tests : **57/57 verts** (7 fichiers) ; lint et typecheck propres ; build de production vert (40+ routes).
- Smoke E2E réels : parcours devis+pièce jointe+suivi, candidature, newsletter complète, RBAC (403 Éditeur), Zod (422), honeypot, en-têtes HTTP.
- Sécurité : **0 critique, 0 haute** dans le code applicatif ; **3 moyennes** (S1 rate-limit distribué, S2 upload public, S3 mot de passe seedé), 6 faibles, 3 infos. Les 2 alertes `bun audit` sont des transitifs d'outillage dev (S10).

## 4. Mise à jour Phase E (post-audit initial)

Implémenté après la rédaction initiale, avec vérification par tests (64/64) et smoke réel :

- **Observabilité** : logs structurés JSON avec redaction (`lib/log.ts`), `reportError` (`lib/monitoring.ts`) branché sur les 503 devis/contact/candidatures/pièces jointes/newsletter + webhook d'alerte optionnel ; pages `error.tsx`/`global-error.tsx`. Le SDK Sentry n'est pas intégré : le webhook générique couvre Slack/Discord/passerelles sans dépendance supplémentaire.
- **Rate-limit distribué** : compteur Redis via REST Upstash (INCR + fenêtre fixe) dès que `UPSTASH_REDIS_REST_URL/TOKEN` sont définis, repli mémoire fail-open sinon — atténue le constat **S1** dès configuration par le propriétaire (sinon inchangé).
- **Droits RGPD** : export JSON + suppression définitive par e-mail (admin uniquement, 403 Éditeur vérifié en réel) ; registre des traitements dans `REGISTRE.md`.
- **Sauvegardes** : script `pg_dump` + workflow quotidien (secret propriétaire requis, artefacts 30 jours, failsafe sans secret).
- **Sécurité continue** : **CSP + HSTS** ajoutées (constatées en réel ; `unsafe-inline` subsiste pour les scripts/styles Next/Mapbox — constat **S6** atténué, pas clos), formats AVIF/WebP, étape `bun audit` informative en CI (S10 inchangé : transitifs épinglés, `zod` direct corrigé).
- **Préparation Aiven PostgreSQL** : pool `pg` explicite avec SSL/CA (PEM serverless ou fichier pgca.pem, vérification stricte par défaut), `DATABASE_DIRECT_URL` pour les migrations hors pooler PgBouncer, backup compatible CA, runbook `docs/aiven.md` — testé unitairement (config du pool et URL de migration) ; aucune connexion Aiven réelle n'est possible dans cet environnement (credentials du propriétaire requis).

Non traités (inchangés) : S2 (upload public : Turnstile/scan AV), S3 (rotation seedée : action propriétaire), S4 (Bearer hérité), S5 (course d'écriture admin), S7 (jeton newsletter réutilisé), S8 (références courtes), S9 (secret webhook optionnel), S11 (logs hébergeur), S12 (fail-fast `DATABASE_URL` : décision d'exploitation). Correctifs déjà intégrés avant cette section : cookie malformé, échappement JSON-LD.

## 5. Actions restantes (ordre de priorité)

1. **Propriétaire** : provisionner `DATABASE_URL` (+ `migrate deploy`), `AUTH_SECRET`, Resend (clé + domaine), store Blob connecté, domaine final ; **changer le mot de passe seedé** (S3) ; décider du fail-fast `DATABASE_URL` en production (S12).
2. Contenu officiel (Phase B) : logo, coordonnées/GPS, photos réelles, offres/FAQ officielles, immatriculation.
3. Phase E : rate-limit Redis (S1), scan antivirus + Turnstile sur pièces jointes (S2), CSP (S6), retrait du Bearer (S4), références plus longues (S8), e2e navigateur, backups/monitoring.
