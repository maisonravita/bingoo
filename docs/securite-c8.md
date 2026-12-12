# Sécurité de la base — lot C8 (12 déc. 2026)

| Mesure | Avant | Après |
| --- | --- | --- |
| Fonctions à accès élevé ouvertes aux visiteurs sans session | 58 | 10 |
| Ouvertes à tout compte connecté | 94 | 81 |
| Fonction de cache appelable par tous (`saas_niches_rafraichir`) | ouverte | tâche programmée seulement |

Restent ouvertes aux visiteurs, car utilisées par des pages publiques : `entonnoir_compter` (accueil), `opt_out` (mentions légales),
`saas_accueil_vitrine`, `saas_compte_public`, `saas_resultats_bingoo` (accueil), `saas_app_article`, `saas_app_par_domaine`,
`saas_app_public`, `saas_apps_plan_du_site` (sites et articles publiés par les membres), `saas_liste_ok` (vue de l'ancienne bibliothèque, partira au ménage C2).

Les fonctions encore ouvertes aux comptes contrôlent l'accès en interne (membre de l'espace, abonnement ou administrateur) ;
les rares qui ne le font pas ne renvoient que des statistiques publiques de l'ancienne bibliothèque.

Règle pour la suite : toute nouvelle fonction à accès élevé commence par `revoke execute ... from public, anon, authenticated`,
puis n'ouvre que le rôle qui en a besoin (voir les migrations des missions v2 et de l'Explorer v2).

## Reste à faire

- Vue `saas_liste` en accès élevé (erreur Supabase) : disparaît avec la bibliothèque (lot C2, après sauvegarde vérifiée).
- Protection contre les mots de passe compromis : à activer par Jean dans Supabase → Authentication (réglage du tableau de bord).
- `opt_out` : n'importe qui peut inscrire une adresse en opposition. C'est voulu (droit d'opposition) mais peut être abusé ; à surveiller.
