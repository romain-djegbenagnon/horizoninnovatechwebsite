# Horizon Innovatech — Site web

Site vitrine d'Horizon Innovatech (construction de bâtiments, routes et génie civil),
construit selon le cahier des charges : Next.js 16 · TypeScript · Tailwind CSS v4.

## Démarrage

```bash
npm install
npm run dev        # http://localhost:3000
```

Autres scripts : `npm run build` (production), `npm run start`, `npm run lint`.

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
| `/admin` | Tableau de bord (connexion démo `horizon-admin`) : Aperçu, Services, Réalisations, Actualités, Contact (devis + messages), Utilisateurs, Paramètres — modifications persistées côté serveur (`data/site-content.json`) et appliquées immédiatement au site public ; migration PostgreSQL/Prisma/Auth.js prévue en phase 2 |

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
coordonnées/paramètres) est stocké côté serveur dans **`data/site-content.json`**
et lu par toutes les pages (`lib/server-content.ts`). Le tableau de bord
(`/admin`, mot de passe `horizon-admin`) lit et modifie ce contenu via
l'API `/api/admin/content` ; chaque modification régénère le site public
immédiatement. Les demandes de devis et messages de contact sont persistés
dans `data/requests.json` (généré au runtime, non versionné).

Pour réinitialiser le contenu aux valeurs par défaut de `lib/content.ts` :
`node scripts/seed-content.mjs`.

> Hébergement : le système de fichiers d'un hébergeur serverless (Vercel)
> n'est pas persistant en écriture. Pour la production, migrez vers
> PostgreSQL (voir ci-dessous) — les écritures y échoueront proprement
> sinon.

## Phase 2 — Base de données PostgreSQL & authentification réelle

Le schéma PostgreSQL est prêt dans `prisma/schema.prisma`
(modèles `QuoteRequest`, `ContactMessage`, `Project`, `Article`, `Service`, `User`).
Pour l'activer :

1. Renseigner `DATABASE_URL` (voir `.env.example`) ;
2. `npm install prisma @prisma/client && npx prisma migrate dev` ;
3. Remplacer les lectures/écritures de `lib/server-content.ts` par Prisma
   (mêmes formes de données) ;
4. Remplacer l'authentification démo de `/admin` par Auth.js
   (l'API `/api/admin/content` vérifiera alors la vraie session).

## Déploiement

Hébergement prévu : Vercel (`vercel` depuis la racine, ou import GitHub).
Penser à définir `NEXT_PUBLIC_SITE_URL` avec le domaine final pour le SEO.
