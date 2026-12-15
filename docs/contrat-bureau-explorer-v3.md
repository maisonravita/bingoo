# Contrat — bureau, missions et Explorer v3 (13 déc. 2026)

Toutes les routes sont `POST /functions/v1/v/<route>` avec la session du membre ; `workspace_id` est obligatoire et contrôlé (membre de l'espace).
Erreurs : `{ error }` avec le code HTTP (400 entrée invalide, 402 non compris dans l'offre, 403 hors espace, 404 introuvable, 409 conflit d'état, 500 indisponible).

| Route | Entrée | Sortie | Notes |
| --- | --- | --- | --- |
| `lancer` | `kind` (prospection, fournisseurs, publicites, opportunites, espion, radar), `objectif` (5 à 300 caractères, coupé au-delà), `heures` | `{ lancee, heures, max_eur }` | Durée plafonnée par l'offre ; 402 si les missions ne sont pas comprises dans l'offre. Rien n'est envoyé sans validation. |
| `piloter` | `mission_id`, `op` (pause, reprendre, arreter) | la mission mise à jour | 402 sans offre ; 409 à la reprise si le plafond de missions actives est atteint. |
| `bilan-matin` | `actif` (booléen) | `{ actif }` | Active ou coupe le bilan des missions du matin (`workspaces.profile.bilan_missions`). Le résumé « pendant ton absence » du bureau est calculé à l'écran à partir des missions. |
| `demande` | `mission_id`, `index` (entier), `action` (valider, refuser), `version` (updated_at lu) | `{ ok }` | 409 si la mission est encore active ou a changé (#167). Valider ne fait partir aucun e-mail. |
| `explorer-accueil` | `categorie?`, `pays?`, `anciennete?` (moins1, 1a3, plus3), `revenu_min?`, `metier?`, `pitch?`, `objectif?` | `{ rubriques[], marches[], filtres, verifie_le, total }` | Sans IA. Revenus suspects, contenus adultes et jeux d'argent exclus. Cache 6 h en base (#174) et dans le navigateur. |
| `explorer-fiche` | `domaine` | fiche : revenus (`revenu_30j`, `g`, `jours[]`, `revenus`), `vignette`, `captures[]`, `pour_qui`, `prix`, `canaux`, `paiement`… | Capture voilée (cookies) remplacée par l'image de partage ou absente. |
| `explorer` | `type` (idees, marches, fournisseurs, tendances), `q`, `lieu?`, `budget?` | `{ resultats[], reussites[], actualise_le, depuis_cache, simule, message }` | Utilise l'IA ; cache 7 jours. |
| `connecteurs` | — | `{ connecteurs: [{ id, nom, statut, connecte, mingoo, blocage? }] }` | Registre unique `_shared/connecteurs-registre.ts`. |

Boîte mail (page Intégrations) : `k/mailbox-save`, `k/mailbox-remove`, `o/status`, `o/google-url`, `o/microsoft-url` ; retour OAuth sur `#/connexions?gmail=…` redirigé vers `#/explorer/integrations`.

Clés de passage entre écrans (navigateur) : `bingoo-mingoo-attente` (texte vers Mingoo), `bingoo-bureau-attente` (mission préremplie, 10 min),
`bingoo-idee` (idée de la page d'accueil, affichée sur le bureau 7 jours), `bingoo-idee-vue`. #170 (dev) remplace ces passages par des transferts à usage unique.
