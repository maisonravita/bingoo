# Ménage de l'ancienne bibliothèque de SaaS (décision du 12 déc. 2026)

Base à 432 Mo le 12 déc. 2026. But : passer sous 150 Mo sans toucher aux projets des membres.

## Condition préalable (bloquante)

Aucune suppression tant qu'une sauvegarde complète n'est pas vérifiée :
les sauvegardes du dimanche étaient ignorées depuis au moins le 22 nov. (accès Cloudflare R2 absents des secrets GitHub).
1. Ajouter `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` dans GitHub → Settings → Secrets → Actions.
2. Lancer « Sauvegarde de la base » à la main ; vérifier le fichier `.enc` dans R2 et sa taille.
3. Restaurer la copie sur un projet vide et compter les lignes de `saas`, `saas_projets`, `saas_apps`.

## À supprimer (bibliothèque seule)

| Objet | Taille | Dépendances à couper d'abord |
| --- | --- | --- |
| `saas_candidats` | 39 Mo | robots `explorer-*` |
| `saas_mobiles` | 54 Mo | `saas_favoris` (clé étrangère) |
| `saas_notoriete_mois`, `saas_notoriete`, vue `saas_notoriete_jours` | 22 Mo | `saas_notoriete_de`, tâches de notoriété |
| `saas_visibilite`, `saas_releves`, `saas_pages`, `saas_evenements`, `saas_emails`, `saas_pubs`, `saas_histoires`, `saas_vitrine`, `saas_vues`, `saas_suivis`, `saas_favoris` | ≈ 22 Mo | clés étrangères vers `saas` |
| vue matérialisée `saas_choix` | 18 Mo | parcours « Trouver mon SaaS » |
| `saas_niches_cache`, vues `saas_liste`, `saas_public` | < 1 Mo | `Explorer.jsx`, `MonSaas.jsx` |
| `saas` : garder les lignes liées à `saas_projets` **et** celles des entreprises de `explorer_reussites_v2` (≈ 4 500, voir plus bas) | ≈ 150 Mo libérés | `saas_projets.saas_id` (projets des membres), Explorer v3 |

## Mise à jour du 13 déc. 2026 (Explorer v3)

L'Explorer v3 lit la table `saas` pour les entreprises aux revenus vérifiés : `trustmrr` (captures, revenus jour par jour, équipe,
paiement), `image`, `revenu_suspect`, `vignette_sombre` / `vignette_lue_at` (robot `explorer-vignettes`), `description`, `cible`, `prix_affiche`.
Fonctions concernées : `explorer_accueil_v3`, `explorer_accueil_v3c` (cache), `explorer_fiche_v2`. Garder aussi `saas_decortique` (fiche)
et `explorer_accueil_cache`. Les robots `explorer-vignettes` (mercredi) et ceux qui alimentent `explorer_reussites_v2` / `saas.trustmrr`
ne font pas partie des robots à arrêter. Avant toute suppression, vérifier : `select count(*) from explorer_reussites_v2 r join saas s using (domaine)`.

## À garder

`saas_trustmrr` (source complémentaire, 5 Mo), `saas_projets`, `saas_apps` et toutes les tables `saas_app_*`, `saas_bourse*`,
`saas_videos`, `saas_tiktok`, `saas_scripts`, `saas_api_cles`, `saas_annonces`, `saas_demandes`, `saas_lancements`, `saas_relances`.

## Code à adapter dans la même livraison

- `src/pages/Explorer.jsx` (requêtes `saas_liste`, `saas_ile`, `saas_a_vendre`) et `src/pages/MonSaas.jsx` : l'Explorer devient la découverte par recherche actualisée.
- `api/saas.js` (pages publiques `/saas` et `sitemap-saas.xml`) : rediriger ou retirer.
- `supabase/functions/_shared/mcp-bingoo.ts` (connecteur Bingoo) : basculer sur `saas_trustmrr`.
- Tâches en base : `bingoo-accueil-vitrine`, `bingoo-explorer-niches`, `bingoo-niches-cache`, `bingoo-estimation-trafic`.
- Robots GitHub `explorer-*` (≈ 2 750 minutes par semaine) : arrêter.
