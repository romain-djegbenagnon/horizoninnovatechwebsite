# Horizon Innovatech — Site web

Site vitrine d'Horizon Innovatech (construction de bâtiments, routes et génie civil),
construit selon le cahier des charges : Next.js 16 · TypeScript · Tailwind CSS v4.

## Démarrage

```bash
bun install
bun run dev        # http://localhost:3000
```

Autres scripts : `bun run build` (production), `bun run start`, `bun run lint`, `bun run typecheck`.
Le schéma et la feuille de route complète sont dans **`PLAN.md`**.

## Structure

| Route | Contenu |
| --- | --- |
| `/` | Accueil : hero, statistiques, services, à-propos aperçu, réalisations à la une, méthode, actualités, CTA devis |
| `/a-propos` | Histoire, chiffres, vision, mission, valeurs |
| `/services` | Bâtiments, routes, génie civil, terrassement — pagination 4 services/page (`?page=`) |
| `/realisations` | Galerie filtrable (Bâtiments / Routes / Génie civil) + visionneuse photo |
| `/realisations/[slug]` | Fiche projet détaillée (défi, résultat, galerie, fiche technique) |
| `/actualites` + `/actualites/[slug]` | Actualités de l'entreprise (pagination 4 articles/page) |
| `/contact` | Coordonnées, WhatsApp, formulaire de contact, carte Mapbox du bureau (styles Plan/3D clairs) |
| `/devis` | Formulaire de demande de devis (validation client + serveur, référence de suivi) |
| `/admin` | Tableau de bord (session httpOnly, rôles Administrateur/Éditeur) : Aperçu, Services, Réalisations, Actualités, Témoignages, Contact (devis + messages), Utilisateurs, Paramètres, Corbeille — modifications persistées côté serveur (PostgreSQL via Prisma si `DATABASE_URL` est défini, sinon `data/site-content.json` en dev) et appliquées immédiatement au site public |

Fonctionnalités : design responsive, bouton WhatsApp flottant, SEO complet
(métadonnées par page, Open Graph, JSON-LD, `sitemap.xml`, `robots.txt`),
animations d'apparition au scroll respectant `prefers-reduced-motion`.

## Contenu à personnaliser (fourni par Horizon Innovatech)

Tout le contenu éditable est centralisé dans **`lib/content.ts`** :

- coordonnées (téléphone, WhatsApp, e-mail, adresse) — valeurs provisoires en tête de fichier ;
- logo officiel (composant `components/layout/Logo.tsx` + `public/favicon.svg`) ;
- photos des réalisations (actuellement des photos Unsplash de démonstration) ;
- textes de présentation, services, projets et actualités.

## Carte Mapbox (page Contact)

La carte du bureau utilise Mapbox GL JS. Elle nécessite un jeton public
(`NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`, format `pk.…`, à créer sur
[account.mapbox.com](https://account.mapbox.com/access-tokens)) dans
`.env.local` ou dans les variables d'environnement Vercel. Sans jeton,
la page affiche un repli propre en attendant la configuration. Les
coordonnées du marqueur se règlent dans `lib/content.ts`
(`SITE.latitude` / `SITE.longitude`, centre de Cotonou par défaut).

## Données du site & tableau de bord

Le contenu du site public (services, réalisations, actualités, utilisateurs,
coordonnées/paramètres) est lu par toutes les pages via `lib/server-content.ts`.
**Phase A réalisée (voir `PLAN.md`)** : dès que `DATABASE_URL` est défini, la
source de vérité est **PostgreSQL via Prisma** (`prisma/schema.prisma`,
migration `20260101000000_phase_a_init`) ; sans base, repli dev local sur les
fichiers JSON `data/site-content.json` / `data/requests.json` (non persistant
sur serverless). Le tableau de bord (`/admin`) lit et modifie ce contenu via
l'API `/api/admin/content` (session httpOnly + RBAC) ; chaque modification
régénère le site public immédiatement. Les demandes de devis et messages de
contact sont persistées en base (même driver) et notifiées par e-mail
(`lib/email.ts`, Resend si `RESEND_API_KEY` est défini).

Pour réinitialiser le contenu JSON aux valeurs par défaut de `lib/content.ts`
(dev local uniquement) : `bun scripts/seed-content.mjs`.

## Phase A — Productionisation (réalisée côté code)

1. Renseigner `DATABASE_URL`, `AUTH_SECRET`, `RESEND_API_KEY`/`EMAIL_FROM`
   et le stockage **Vercel Blob** (`BLOB_READ_WRITE_TOKEN`, injecté
   automatiquement quand un store Blob est connecté au projet)
   (voir `.env.example` et `PLAN.md` §3) ;
   > **Dépôt tiers** : la création du store Blob, sa connexion au projet
   > Vercel, la clé Resend, la vérification DNS du domaine et les variables
   > d'environnement doivent être faits par le **propriétaire du projet
   > Vercel / du dépôt GitHub** (et le titulaire du domaine pour Resend) —
   > le code bascule automatiquement dès que les secrets sont présents.
   > Détail dans `PLAN.md` §A3/§A4.
2. `bunx prisma migrate deploy` sur la base distante ;
3. **Aucun compte par défaut** : le système fonctionne avec un seul compte,
   celui du propriétaire, créé lors de la première inscription via l'écran
   de connexion (`/admin` → « Créer un compte », rôle Administrateur).
   Toute inscription ultérieure est refusée (« Un compte existe déjà ») ;
   supprimer ce compte (section Utilisateurs ou suppression de compte)
   rouvre l'inscription. Les collections `users`, `settings` et `trash`
   exigent le rôle Administrateur côté serveur.
4. Migration Auth.js/NextAuth planifiée (PLAN.md §A6) : non requise pour la
   mise en production, le socle actuel (scrypt + jeton signé + cookie httpOnly
   + RBAC) couvre les mêmes garanties.

## Déploiement

Hébergement prévu : Vercel (import GitHub du dépôt). La CI (`.github/workflows/ci.yml`)
exécute sur chaque PR : `bun install --frozen-lockfile`, lint, `bun test`, build,
typecheck. Tests unitaires locaux : `bun test` (46 tests, dossier `test/`).

Procédure, par le **propriétaire du projet Vercel** (le dépôt peut être tiers —
voir les notes §A3/§A4 de `PLAN.md`) :

1. Définir les variables d'environnement du projet (voir `.env.example`) :
   `DATABASE_URL` (PostgreSQL managé **Aiven** — runbook complet : `docs/aiven.md`),
   `AUTH_SECRET`, `RESEND_API_KEY` + `EMAIL_FROM`,
   `NEXT_PUBLIC_SITE_URL` (domaine final, SEO), `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`.
2. Créer un store **Vercel Blob** et le connecter au projet
   (`BLOB_READ_WRITE_TOKEN` est alors injecté automatiquement).
3. Base PostgreSQL : `bun run db:migrate` (`prisma migrate deploy`) — à
   exécuter avant la mise en trafic (le build Vercel ne migre pas les bases
   distantes tout seul).
4. Déployer, puis vérifier : `SMOKE_BASE_URL=https://<domaine> bun run smoke`
   (page d'accueil, robots/sitemap, auth refusée sans session, honeypot).
5. Optionnel (Phase E) : `UPSTASH_REDIS_REST_URL/TOKEN` (rate-limit distribué),
   `MONITORING_WEBHOOK_URL` (alertes erreurs), secret `DATABASE_URL` pour le
   workflow de sauvegarde quotidienne `backup.yml`.
