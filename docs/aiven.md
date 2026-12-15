# Base de données Aiven for PostgreSQL — runbook de préparation

> Objectif : faire tourner le site sur **Aiven for PostgreSQL** (service managé).
> Le code est prêt (`lib/prisma.ts` : pool pg + SSL/CA, `prisma.config.ts` :
> URL de migration directe, backups compatibles CA). Il ne manque que la
> création du service et la pose des secrets — actions du **propriétaire du
> compte Aiven et du projet Vercel** (le dépôt GitHub est tiers : aucun secret
> ne peut être provisionné depuis le code).

## 1. Créer le service (console Aiven, une fois)

1. Console Aiven → projet → **Services → Create service → PostgreSQL**.
2. Choisir un **plan** et un **cloud/région** proches de l'hébergement Vercel
   (ex. Europe) pour limiter la latence. Le **connection pooling PgBouncer
   requiert un plan Startup ou supérieur** ; un plan de développement suffit
   tant qu'il n'y a pas de pooler (§4).
3. Nommer le service (ex. `horizon-innovatech-pg`), créer, attendre le statut
   **Running**.
4. Sur l'**Overview**, ouvrir **Quick connect** : relever l'URI de connexion
   au format `postgresql://avnadmin:<mot-de-passe>@pg-<id>.<projet>.aivencloud.com:<port>/defaultdb?sslmode=require`
   et **télécharger le certificat CA** (`pgca.pem`, proposé dans la fenêtre de
   connexion). Encoder les caractères spéciaux du mot de passe dans l'URI.

## 2. Variables à définir (mapping Aiven → application)

| Variable | Valeur | Où |
|---|---|---|
| `DATABASE_URL` | URI Aiven (directe, ou URI pooler si §4) avec `?sslmode=require` | Vercel + `.env.local` |
| `DATABASE_DIRECT_URL` | URI directe (hors pooler) — uniquement si `DATABASE_URL` passe par PgBouncer ; sert aux migrations et backups | Vercel + local |
| `DATABASE_SSL_CA_CERT` | Contenu PEM de `pgca.pem` (secret multiligne) | **Vercel** (serverless : pas de fichier fiable) |
| `DATABASE_SSL_CA_CERT_PATH` | Chemin vers `pgca.pem` téléchargé | Local + CI uniquement |
| `DATABASE_POOL_MAX` | `5` par défaut (connexions par instance serverless) | Vercel (optionnel) |
| `DATABASE_DIRECT_URL` / `DATABASE_SSL_CA_CERT` (secrets GitHub) | Mêmes valeurs pour le workflow de sauvegarde quotidienne (le secret CA est écrit en fichier temporaire `PGSSLROOTCERT` par le workflow) | GitHub → Settings → Secrets |

Sans CA définie, le client refuse les certificats non vérifiables
(**fail-closed**) : l'application ne se connectera pas à Aiven tant que le CA
n'est pas posé — c'est voulu. `DATABASE_SSL_REJECT_UNAUTHORIZED=false` existe
comme échappatoire **dev local uniquement**.

## 3. Mise en route

```bash
# 1. .env.local : DATABASE_URL=...?sslmode=require + DATABASE_SSL_CA_CERT_PATH=/chemin/vers/pgca.pem
bun install                 # postinstall = prisma generate
bun run db:migrate          # prisma migrate deploy (via DATABASE_DIRECT_URL si définie)
bun run db:status           # vérifie que toutes les migrations sont appliquées
bun run build && bun run typecheck && bun test
```

Premier démarrage sur base vide : le site sert le contenu seedé
(`lib/content.ts`) sans l'écrire en base tant qu'aucune écriture n'a lieu.
Pour matérialiser le seed Aiven : se connecter à `/admin` avec le compte
seedé (`admin@horizoninnovatech.com` / `horizon-admin` — **à changer
immédiatement**), ouvrir **Paramètres** et **Enregistrer** : toutes les
collections seedées sont alors écrites en base dans une transaction.
Vérification possible en psql : `\dt` doit lister les 9 tables de l'app.

## 4. Connection pooling PgBouncer (optionnel, plan Startup+)

À activer seulement si le volume de connexions serverless l'exige (sinon
l'URI directe + `DATABASE_POOL_MAX=5` suffit largement) :

1. Activer le pooling sur le service (mode **transaction**, défaut Aiven ;
   `max_prepared_statements` par défaut 100 — compatible Prisma).
2. Relever l'**URI pooler** de la console → `DATABASE_URL` (app).
3. Garder l'**URI directe** → `DATABASE_DIRECT_URL` (migrations/backups
   uniquement : les verrous et DDL de migrate ne passent pas par un pooler
   en mode transaction).
4. Ne jamais utiliser l'URI pooler pour `db:migrate` ni pour `pg_dump`.

## 5. Sauvegarde / restauration

```bash
DATABASE_URL=... DATABASE_SSL_CA_CERT_PATH=/chemin/pgca.pem bun scripts/backup-db.mjs
# restauration sur une base vierge :
psql "postgresql://avnadmin:...@pg-...aivencloud.com:PORT/defaultdb?sslmode=require&sslrootcert=/chemin/pgca.pem" < backups/horizon-<ts>.sql
```

Le workflow quotidien (`.github/workflows/backup.yml`) fait la même chose
avec les secrets du dépôt ; les artefacts sont conservés 30 jours — pensez à
les restreindre (données clients) et préférez à terme un stockage externe privé.

## 6. Dépannage

| Symptôme | Cause probable | Correction |
|---|---|---|
| `self-signed certificate` / échec TLS | CA Aiven absent | Poser `DATABASE_SSL_CA_CERT` (Vercel) ou `DATABASE_SSL_CA_CERT_PATH` (local) |
| `too many connections` | Trop d'instances serverless × pool | Baisser `DATABASE_POOL_MAX`, ou activer le pooler (§4) |
| Erreurs de verrou pendant `db:migrate` | Migration via l'URI pooler | Utiliser `DATABASE_DIRECT_URL` (URI directe) |
| Échec d'authentification | Mot de passe mal encodé dans l'URI | URL-encoder les caractères spéciaux (`@`, `:`, `/`, `#`…) du mot de passe |
| Le site sert le seed mais rien en base | Base vide jamais écrite | Étape §3 : enregistrer les Paramètres une fois en admin |

## 7. Exploitation

- **Rotation du mot de passe `avnadmin`** : console Aiven (service →
  utilisateurs) puis mise à jour des variables Vercel/GitHub.
- **Mises à jour** : les montées de version mineures PostgreSQL sont gérées
  par Aiven (paramètre dédié du service) ; planifier les majeures avec
  `bun run db:migrate` + smoke (`bun run smoke`) après bascule.
- **Accès réseau** : ne pas restreindre aux IPs Vercel (sortantes dynamiques)
  sans source fixe ; la protection repose sur mot de passe fort + TLS vérifié.
