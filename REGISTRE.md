# Registre des traitements — Horizon Innovatech

> Registre interne (Phase E). À faire valider par l'entreprise (direction /
> conseil juridique) et à tenir à jour à chaque évolution du site.
> La version publique destinée aux visiteurs est la page `/confidentialité`.

| Traitement | Données concernées | Finalité | Base / consentement | Destinataires & prestataires | Durée de conservation |
|---|---|---|---|---|---|
| Demandes de devis (`/devis`, `/api/devis`) | Nom, téléphone, e-mail, type/lieu/budget/délai, description, pièces jointes, statut | Étude du projet, établissement du devis, suivi via la référence publique | Demande de l'intéressé (formulaire) | Équipe Horizon Innovatech ; hébergeur Vercel, PostgreSQL, Resend (e-mails), Vercel Blob (pièces jointes) | Traitement du projet puis archivage comptable applicable ; suppression sur demande (admin, section Contact) |
| Messages de contact (`/contact`, `/api/contact`) | Nom, téléphone/e-mail, objet, message | Réponse aux demandes d'information | Demande de l'intéressé | Idem | Idem devis |
| Candidatures (`/carrieres`, `/api/candidatures`) | Nom, téléphone, e-mail, offre visée, message, CV joint | Recrutement | Demande de l'intéressé | Idem + équipe recrutement | Durée du recrutement puis suppression si non retenu (12 mois max recommandé) ; suppression sur demande |
| Newsletter (`/api/newsletter`) | Adresse e-mail, statut, dates, jeton hashé | Envoi des actualités de l'entreprise | Double opt-in explicite | Resend (envoi), base PostgreSQL | Jusqu'à désinscription (lien dans chaque e-mail + suppression admin RGPD) |
| Comptes administrateurs (`/admin`) | Nom, e-mail, rôle, hash scrypt du mot de passe, jetons de reset hashés | Administration du site | Lien contractuel / mission | Équipe autorisée uniquement | Durée du compte ; suppression du compte par l'administrateur connecté |
| Journaux techniques & monitoring | Références de demandes, erreurs, métadonnées expurgées (jamais de mots de passe ni jetons) | Sécurité, diagnostic, alertes 5xx | Intérêt légitime (sécurité du service) | Hébergeur (logs plateforme), webhook de monitoring configuré par l'exploitant | Rotation courte des logs plateforme ; alertes sans contenu métier |
| Sauvegardes base de données | Copie complète (dont données ci-dessus) | Reprise d'activité | Intérêt légitime | Artefacts CI à accès restreint (30 jours) ou stockage privé de l'exploitant | 30 jours (artefacts) ; purge après restauration validée |

## Droits des personnes

Accès, rectification, suppression : via l'e-mail des paramètres du site
(`settings.email`, page `/confidentialite`). En pratique admin : section
Contact → bloc « Droits des personnes (RGPD) » (export JSON complet par
e-mail + suppression définitive multi-collections, réservés aux
administrateurs et journalisés côté serveur).

## Prestataires (sous-traitants techniques)

Vercel (hébergement + Blob), PostgreSQL managé (Neon/Supabase/Vercel Postgres
selon `DATABASE_URL`), Resend (e-mails), Mapbox (carte page Contact),
Upstash Redis (rate-limit distribué, si configuré), webhook de monitoring
et webhook de notification (endpoints configurés par l'exploitant).
Les données peuvent transiter hors du Bénin selon ces prestataires.
