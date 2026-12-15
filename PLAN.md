# PLAN — Horizon Innovatech : feuille de route vers la solution complète

> Fil conducteur du projet. Chaque phase a des critères d'acceptation vérifiables.
> Mettre à jour les cases au fur et à mesure de l'implémentation.
> Dernière mise à jour : Phase A implémentée (voir §3).

## 1. Produit cible

Site vitrine + génération de demandes (contact/devis) + CMS admin pour une entreprise BTP
(Bénin), hébergé en production serverless (Vercel), données persistantes en PostgreSQL,
images en stockage objet, notifications par e-mail/WhatsApp, authentification réelle par rôles.

### État actuel (livré, mode démo local)

- [x] Site public complet : accueil, à propos, services (pagination), réalisations
      (galerie filtrable + fiches `[slug]`), actualités (liste + fiches), contact (Mapbox),
      devis, 404, sitemap/robots/JSON-LD/SEO, WhatsApp flottant, cookie consent.
- [x] Admin CMS : aperçu, services, réalisations, articles, témoignages, contacts
      (statuts devis), utilisateurs, paramètres, corbeille ; édition persistée serveur
      (`data/site-content.json`) et appliquée immédiatement au site public.
- [x] API : `/api/contact`, `/api/devis` (validation + références), `/api/admin/content`
      (CRUD collections), `/api/admin/auth` (login/register/reset/change/delete),
      `/api/admin/upload` + `/uploads/[filename]`.
- [x] Auth maison : mots de passe scrypt, jeton HMAC-SHA256 12 h.

### Limites du mode actuel (pourquoi les phases suivantes)

Persistance fichiers JSON non adaptée au serverless (écritures perdues, pas de
concurence), mot de passe démo `horizon-admin` et secret de repli en dur acceptés,
aucun RBAC serveur (un Éditeur pouvait écrire la collection `users`), aucun e-mail,
images locales éphémères, contenu de démonstration (photos Unsplash, coordonnées
provisoires), zéro test automatisé.

## 2. Architecture cible

```
Navigateur ──► Next.js 16 (Vercel)
                 ├─ Pages publiques (cache `site-content`) ──► lib/server-content.ts
                 ├─ /admin (Cookie httpOnly `hi_admin_sess`) ─► API admin (RBAC)
                 ├─ POST /api/contact · /api/devis ──────────► PostgreSQL (Prisma)
                 ├─ Uploads ─► lib/storage.ts ─► Vercel Blob (images publiques)
                 └─ Notifications ─► lib/email.ts ─► Resend (e-mail transactionnel)
PostgreSQL (Neon/Supabase/Vercel Postgres) : source de vérité dès que DATABASE_URL est défini.
Repli local dev uniquement : fichiers JSON `data/` quand DATABASE_URL est absent.
```

## 3. Phase A — Productionisation du socle ✅ implémentée

Critère de sortie : aucun secret en dur utilisable en production, RBAC serveur effectif,
données et images persistantes hors disque éphémère dès que les credentials sont fournis,
aucune perte silencieuse de demande.

### A1. Base de données PostgreSQL + Prisma

- [x] Dépendances `prisma` + `@prisma/client` ; `postinstall: prisma generate`.
- [x] Schéma complété : `Testimonial`, `SiteSettings` (singleton), `TrashEntry`,
      `User.resetTokenHash/resetTokenExpires`, `date` sur `Article`, champs `order`
      déterministes (Service/Project/Article/Testimonial).
- [x] Migration initiale versionnée : `prisma/migrations/20260101000000_phase_a_init/`.
- [x] `lib/prisma.ts` : client paresseux, `null` si `DATABASE_URL` absent (dev local).
- [x] `lib/server-content.ts` : mêmes signatures publiques (`readContent`, `writeContent`,
      `readRequests`, `appendQuote`, `appendMessage`, `setQuoteStatus`), double driver
      Prisma (prioritaire) / JSON (repli dev, journalisé). Base vide → seed depuis
      `lib/content.ts`. Mappings enum/statuts FR↔EN centralisés.
- [ ] **Reste à faire (exploitation)** : créer la base distante, renseigner
      `DATABASE_URL`, `bunx prisma migrate deploy`, vérifier le seed.

### A2. Authentification réelle et RBAC

- [x] Secret requis en production : `lib/auth.ts::secret()` lève une erreur si
      `AUTH_SECRET` est absent en `NODE_ENV=production` (plus de repli codé en dur).
- [x] Suppression totale du mot de passe démo `horizon-admin` / header
      `x-admin-password` (routes content, upload, auth).
- [x] Session par **cookie httpOnly** `hi_admin_sess` (SameSite=Lax, Secure en prod)
      posée aux login/register/change-password ; le client ne stocke plus le jeton en
      `sessionStorage` (seul un indicateur + l'identité affichée y restent). Le jeton
      Bearer reste accepté côté serveur pendant la transition (tests/scripts).
- [x] Empreinte du mot de passe dans le jeton (`ph`) : un changement de mot de passe
      invalide les anciens jetons (revérifiée à chaque requête contre l'utilisateur courant).
- [x] **RBAC serveur** (`lib/admin-session.ts`) : collections `users`, `settings`, `trash`
      réservées au rôle `Administrateur` ; contenus éditoriaux ouverts à Éditeur+Admin ;
      lecture des utilisateurs expurgée des secrets pour les non-admins ; les `PUT users`
      préservent les hashes existants non renvoyés par le client.
- [x] Inscription publique fermée : créer un compte exige une session Administrateur
      (exception amorçage : base sans aucun utilisateur).
- [x] Rate-limiting (`lib/rate-limit.ts`, mémoire — voir Phase E pour Redis/Upstash) :
      login 8/15 min, forgot 3/15 min, register 5/15 min, formulaires publics 10/h par IP.
- [x] Logout explicite (efface le cookie).
- [ ] **A6 — Migration Auth.js/NextAuth** (standardisation, pas un correctif de sécurité) :
      le format de jeton actuel (claims `sub/email/role/exp/ph`) est compatible d'une
      migration `Credentials` + sessions JWT ou base. À planifier quand un SSO/OAuth
      (Google/Microsoft) deviendra utile ; aucun OAuth n'est requis par le métier aujourd'hui.

### A3. Stockage d'images — Vercel Blob

- [x] `lib/storage.ts` : driver **Vercel Blob** (`@vercel/blob`, `put` en accès
      public) dès que `BLOB_READ_WRITE_TOKEN` est présent ; repli local
      `data/uploads/` en dev sans token. Les uploads Blob stockent l'URL CDN
      complète (`*.public.blob.vercel-storage.com`, autorisée dans
      `next.config.ts` pour `next/image`) ; la route `/uploads/[filename]`
      continue de servir les anciens fichiers locaux et, en repli, les blobs
      par pathname (`list` + `fetch`).
- [x] Upload admin authentifié (session + RBAC), limites inchangées (5 Mo, types image).
- [ ] **Reste à faire (exploitation — propriétaire du projet Vercel)** : créer
      un store Blob (Vercel > Storage > Blob) et le **connecter à ce projet** :
      `BLOB_READ_WRITE_TOKEN` est alors injecté automatiquement. À défaut,
      définir manuellement `BLOB_READ_WRITE_TOKEN` dans les variables
      d'environnement du projet.
  > ⚠️ **Dépôt tiers** : le dépôt GitHub et le projet Vercel n'appartiennent
  > pas au contributeur. La création/connexion du store Blob et la définition
  > des secrets ne peuvent donc pas être provisionnées depuis le code : elles
  > doivent être exécutées par le propriétaire du compte Vercel (ou par un
  > membre disposant des droits Settings du projet). Sans ce token, l'app
  > retombe proprement sur `data/uploads/` (dev uniquement, non persistant
  > en production serverless).

### A4. E-mails transactionnels — Resend

- [x] `lib/email.ts` : API **Resend** (`resend` SDK, `emails.send`) dès que
      `RESEND_API_KEY` est défini ; en dev sans clé, les messages sont
      journalisés (driver `console`) ; en production sans clé, un
      avertissement est loggé mais le flux ne plante pas (résultat `noop`).
- [x] Notifications : nouvelle demande de devis et nouveau message de contact →
      `CONTACT_NOTIFY_EMAIL` (défaut : e-mail des paramètres du site) ; accusé de
      réception au client quand son e-mail est fourni.
- [x] Reset mot de passe par e-mail ; `demoResetToken` n'est retourné que si le driver
      est `console` (dev local sans clé Resend) — jamais en production.
- [ ] **Reste à faire (exploitation — propriétaire des comptes)** : créer la clé
      `RESEND_API_KEY`, vérifier le domaine d'expédition dans Resend
      (enregistrements DNS SPF/DKIM chez le registrar), définir `EMAIL_FROM`
      sur ce domaine. Pour de simples tests, `onboarding@resend.dev` n'envoie
      qu'à l'adresse e-mail du compte Resend.
  > ⚠️ **Dépôt tiers** : la clé API Resend, la vérification DNS du domaine et
  > les variables d'environnement du projet Vercel relèvent du propriétaire
  > du dépôt/projet et du titulaire du domaine — à lui de les provisionner
  > (voir la note §A3). Le code bascule automatiquement dès que
  > `RESEND_API_KEY` est présent.

### A5. Durcissement erreurs & configuration

- [x] `/api/contact` et `/api/devis` répondent **503** si la persistance échoue
      (au lieu d'un faux succès 201) ; échec d'e-mail = log, demande conservée.
- [x] `.env.example` documente toutes les variables des drivers DB/stockage/e-mail.
- [x] README mis à jour (drivers, ordre de migration).

### Variables d'environnement Phase A (référence : `.env.example`)

| Variable | Rôle | Requis prod |
|---|---|---|
| `DATABASE_URL` | PostgreSQL/Prisma | ✅ |
| `AUTH_SECRET` | Signature des sessions (≥32 car. aléatoires) | ✅ |
| `NEXT_PUBLIC_SITE_URL` | SEO/sitemap | ✅ |
| `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` | Carte contact | ✅ (sinon repli propre) |
| `BLOB_READ_WRITE_TOKEN` (auto si store connecté) | Stockage images Vercel Blob | ✅ |
| `RESEND_API_KEY`, `EMAIL_FROM` | E-mails (Resend) | ✅ |
| `CONTACT_NOTIFY_EMAIL` | Destinataire des notifications | optionnel |

## 4. Phase B — Contenu officiel & identité (à recevoir de l'entreprise)

- [ ] Coordonnées réelles : téléphone/WhatsApp, e-mail, adresse exacte + GPS du siège (`lib/content.ts`, puis Paramètres admin).
- [ ] Logo officiel (remplace le SVG provisoire de `components/layout/Logo.tsx`) + favicon/OG image de marque.
- [ ] Photos réelles des réalisations/services (remplacer Unsplash) via l'upload admin.
- [ ] Histoire officielle de `/a-propos`, textes services/projets, actualités réelles, témoignages clients nominatifs.
- [ ] URLs réseaux sociaux officielles (Facebook/LinkedIn/TikTok, aujourd'hui `#`).
- [ ] Jeton Mapbox production sur le domaine final ; vérifier le marqueur GPS.

Critère de sortie : zéro TODO de contenu dans `lib/content.ts`, `Logo.tsx`, `app/a-propos/page.tsx`.

## 5. Phase C — Qualité, tests, CI, déploiement

- [x] Tests unitaires Bun (`bun test`, 46 tests dans `test/`) : validation, auth (hash/scrypt, jeton signé+expiré, empreinte `ph`, cookie/Bearer, reset), rate-limit, matrice RBAC collections×rôles, schémas Zod contre les données réelles (`lib/content.ts` + `data/site-content.json`), helpers (`slugify`, pagination). Script `test` ajouté.
- [ ] Tests d'intégration/e2e navigateur : tunnel admin complet et 503 contact/devis en base réelle (couverts indirectement par le smoke test ci-dessous, à compléter par Playwright si le besoin croît).
- [x] CI GitHub Actions (`.github/workflows/ci.yml`) : `bun install --frozen-lockfile`, `lint`, `bun test`, `build`, `typecheck` (dans cet ordre : le build génère les types Next) sur push/PR.
- [x] Migration Bun du lockfile réalisée en Phase A : `bun.lock` versionné, `package-lock.json` supprimé, README en `bun run …` (conforme aux règles globales du poste de travail).
- [x] Validation stricte des `PUT /api/admin/content` par schémas **Zod** (`lib/content-schemas.ts`, objets `looseObject` préservant les clés inconnues) : forme des collections + unicité des slugs (services/projets/articles) et des e-mails/id (users), 422 détaillée. Matrice RBAC extraite dans `lib/rbac.ts` testable.
- [x] Anti-spam formulaires publics : **honeypot** (champ `website` invisible ; bot → faux 201 `…-IGNORE`, rien n'est persisté ni envoyé) + rate-limit IP existant. Journalisation structurée déjà en place (`console.info` avec référence).
- [ ] Anti-spam renforcé si volume : Turnstile/captcha (à n'activer que si les abus le justifient).
- [x] Nettoyage scaffold : `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` supprimés (0 référence, seul `favicon.svg` subsiste).
- [x] Outillage déploiement : script `db:migrate` (`prisma migrate deploy`), script `smoke` (`scripts/smoke-prod.mjs`, vérifications non destructives dont le honeypot), procédure documentée dans le README (variables Vercel, domaine final, ordre build→migrate→smoke).
- [ ] Déploiement Vercel effectif : par le **propriétaire du projet** (variables d'environnement, store Blob connecté, domaine final `NEXT_PUBLIC_SITE_URL`, `bun run db:migrate`, puis `SMOKE_BASE_URL=… bun run smoke`).

Critère de sortie : CI verte, build de production vérifié, preuve de restauration d'une sauvegarde DB.

## 6. Phase D — Fonctionnalités produit pour une solution complète

Priorisées par valeur métier pour un site BTP de génération de demandes :

- [x] **Suivi public de demande** : page `/suivi` + `GET /api/suivi?reference=DEV-…` (DTO sans données personnelles, rate-limit), implémentés et testés.
- [x] **Pièces jointes au devis** : téléversement via `POST /api/pieces-jointes` (images/PDF, 5 Mo, rate-limit), URLs validées par allowlist (`/uploads/…` ou Blob public) dans `/api/devis`, liens affichés dans l'admin et mentionnés dans l'e-mail. Reste : scan antivirus côté provider (Phase E).
- [x] **Fiches services dédiées** `/services/[slug]` (métadonnées, JSON-LD Service + fil d'Ariane, autres services, CTA devis), liées depuis la liste, le footer et le sitemap.
- [x] **Export CRM** : exports CSV devis/messages/candidatures/newsletter dans l'admin (`lib/csv.ts`, anti-injection de formules) + **webhook sortant générique** (`WHATSAPP_NOTIFY_WEBHOOK_URL`, compatible passerelle WhatsApp/Make/Zapier) en complément de l'e-mail — l'API officielle WhatsApp Business reste à brancher par l'entreprise si besoin.
- [x] **Newsletter double opt-in** : inscription (`POST /api/newsletter`, honeypot, réponses génériques), confirmation/désinscription par jeton hashé (`/newsletter/confirmer|desinscrire`), formulaire footer, liste admin (administrateurs uniquement) + export CSV. Parcours testé de bout en bout en dev.
- [x] **Pages légales** : `/mentions-legales` et `/confidentialite` (contenu réel basé sur les paramètres du site ; immatriculation/capital = Phase B), liens footer.
- [x] **Carrières** : page `/carrieres` (offres `JOBS` provisoires de `lib/content.ts`, Phase B) + formulaire de candidature avec CV (`POST /api/candidatures`), liste admin.
- [x] **FAQ éditable** : collection `faqs` (schéma Zod, manager admin avec corbeille, seed provisoire `DEFAULT_FAQS`), page `/faq` avec JSON-LD FAQPage.
- [x] **Analytics privacy-first** : aucun tracker tiers (choix documenté) ; les compteurs de l'aperçu admin (devis par statut, messages, candidatures, abonnés) font office de tableau de bord de conversion sobre. À rouvrir si un outil (Plausible/Matomo) est souhaité, avec consentement.
- [ ] **Multilingue FR/EN** : non implémenté — décision métier explicite requise (validé dans l'audit de complétion, cf. `AUDIT.md`).
- [x] **Génération PDF** : accusé de devis `pdf-lib` joint à l'e-mail de confirmation Resend (best effort), testé unitairement.
- [x] **Notifications admin temps réel** : e-mail (Resend) + webhook sortant optionnel (`lib/webhook.ts`).

## 7. Phase E — Exploitation & conformité continue

- [x] Observabilité : logs structurés JSON avec redaction des données sensibles (`lib/log.ts`), remontée d'erreurs (`lib/monitoring.ts` : journal + webhook d'alerte optionnel `MONITORING_WEBHOOK_URL` sur les 503 devis/contact/candidatures/pièces jointes/newsletter), pages d'erreur `app/error.tsx` + `global-error.tsx`. SDK Sentry non retenu (webhook générique compatible Slack/Discord/passerelles) — branchement possible plus tard via le même point d'entrée.
- [x] Rate-limit distribué : compteur Redis via l'API REST **Upstash** dès que `UPSTASH_REDIS_REST_URL/TOKEN` sont définis (fenêtre fixe, INCR atomique), repli mémoire par instance sinon et en cas d'erreur Redis — `lib/rate-limit.ts` devenu async, 8 routes migrées, testé avec stub Redis + fallback.
- [x] Sauvegardes : `scripts/backup-db.mjs` (pg_dump horodaté) + workflow GitHub Actions quotidien (secret `DATABASE_URL` du propriétaire requis, artefacts 30 jours) ; exercice de restauration documenté dans le script. Droits RGPD : export JSON et suppression définitive par e-mail dans l'admin (`POST /api/admin/content` actions `exportClientData`/`deleteClientData`, administrateur uniquement), testés E2E.
- [x] Sécurité continue : en-têtes **CSP + HSTS** dans `next.config.ts` (constatés en réel), formats d'images AVIF/WebP, étape `bun audit` informative en CI (transitifs épinglés voir AUDIT.md S10). Rotation des secrets : procédure propriétaire (§4 AUDIT.md).
- [x] Accessibilité/performance (socle) : images via `next/image` y compris le contenu `/uploads` et Blob (remotePattern dédié), formats AVIF/WebP, skip-link existant, formulaires labellisés, FAQ en `<details>` natif. Reste : audit RGAA/Lighthouse formel par l'entreprise sur le domaine en production.
- [x] Registre des traitements : `REGISTRE.md` (finalités, données, prestataires, durées, droits) aligné sur la page `/confidentialite` ; procédure d'accès/suppression exercée par l'admin (boutons RGPD de la section Contact).

## 8. Ordre d'exécution recommandé

1. **Phase A (faite côté code)** → brancher les credentials réels (DB, Resend, Vercel Blob — par le propriétaire du projet, voir §A3/§A4) et valider en pré-production.
2. **Phase B** en parallèle dès réception des éléments officiels.
3. **Phase C** avant tout trafic réel (tests + CI + déploiement vérifié).
4. **Phase D** par itérations valeur (suivi de demande et fiches services d'abord).
5. **Phase E** en continu après mise en ligne.
