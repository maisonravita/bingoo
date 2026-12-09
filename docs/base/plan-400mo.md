# Base de données sous 400 Mo, en restant sur l'offre gratuite (9 déc. 2026)

État : 557 Mo pour une limite de 500 Mo (au-delà, Supabase peut passer la base en lecture seule).
Aucun espace perdu à récupérer par compactage : moins de 11 % de vide dans chaque grande table.

## Ce qui grossit vraiment

| Table | Taille | Croissance | Rôle |
|---|---|---|---|
| saas | 166 Mo | collecteurs Explorer | fiches SaaS (utile) |
| saas_notoriete | 99 Mo | ≈ 30 000 lignes/jour ≈ 95 Mo/mois | courbe de notoriété (utile) |
| saas_mobiles | 54 Mo | lente | applis mobiles (utile) |
| dgfip_sci | 40 Mo | aucune | fichier public DGFiP rechargeable (prospection SCI) |
| saas_candidats | 37 Mo | lente | file de découverte (utile) |
| saas_app_versions | 27 Mo | avec les clients | 15 versions complètes par site |
| sauvegarde_moteur_central | 11 Mo | aucune | copie faite avant le moteur central (copie externe existe) |
| saas_visibilite | 11 Mo | ≈ 3 Mo/semaine | relevés hebdomadaires (utile) |

La notoriété est le vrai danger : à ce rythme, +95 Mo chaque mois.

## Plan

| # | Mesure | Gain | Perte de donnée | Accord |
|---|---|---|---|---|
| 1 | Notoriété stockée par mois (docs/base/notoriete-par-mois.sql), testée sur un vrai Postgres : 0 écart, mêmes rangs, mêmes fiches, collecteur inchangé | −83 Mo, croissance ÷ 12 | aucune | migration |
| 2 | Index en double sur saas (saas_ok_croissance = saas_ok_croissance_idx) | −2 Mo | aucune | migration |
| 3 | Supprimer la table de sauvegarde (copie hors base : artefact GitHub, 90 jours) | −11 Mo | aucune (copie externe) | suppression |
| 4 | dgfip_sci archivé hors base (fichier compressé dans le stockage Supabase, quota séparé de 1 Go) ou déplacé vers le projet « maison ravita » | −40 Mo | aucune (fichier public rechargeable) | décision : la prospection SCI sert-elle encore ? |
| 5 | Versions de site gardées : 15 → 8 (l'historique des opérations prend le relais pour annuler) | ≈ −12 Mo | les versions 9 à 15 de chaque site | décision produit |
| 6 | Visibilité stockée par mois (même principe que 1) | ≈ −8 Mo, croissance ÷ 4 | aucune | migration |
| 7 | Trois index presque jamais utilisés sur saas_mobiles (1, 3 et 27 usages depuis le 2 oct.) | −3 Mo | aucune | migration |

Estimation : 1 à 3 → ≈ 461 Mo ; + 4 → ≈ 421 Mo ; + 5 à 7 → ≈ 398 Mo.
Ces estimations reposent sur les tailles mesurées aujourd'hui ; le gain réel de 1 a été mesuré sur une copie de même volume.

## Architecture évolutive

- Données « chaudes » dans la base (ce que l'écran lit), données « froides » archivées par mois dans le stockage Supabase
  (1 Go, quota distinct de la base), lues par une fonction unique : passer à une offre payante = allonger la rétention, sans
  changer le code.
- Chaque série temporelle (notoriété, visibilité, relevés) au même format : une ligne par sujet et par mois.
- Une sonde quotidienne (« bingoo-limites » existe déjà) alerte à 400 Mo puis 450 Mo.

## Décisions et mesures du 9 déc. 2026 (soir)

- Jean valide 1, 2, 3, 6 et 7.
- 6 abandonnée après mesure : la visibilité par mois prend plus de place (13,8 → 16,6 Mo), car un relevé par semaine
  ne remplit pas assez la ligne du mois.
- 7 abandonnée après mesure : sans ces index, les tris « meilleure note » et « plus d'avis » des applis mobiles passent
  de quelques millisecondes à 3,6 s. Gain de 3 Mo, pas acceptable.
- 1 : reprise réécrite en une seule lecture de l'ancienne table (5 s pour 890 000 relevés au lieu de plusieurs minutes).
- Copie hors base des séries avant tout vidage : robot, mode « sauvegarde-base », vérifiée jour par jour.
- Appliqué : 1 (notoriété par mois, 0 écart, 0 rang modifié), 2 (index en double), 3 (table de sauvegarde).
  Base : 557 Mo → 464 Mo. Restent possibles : 4 (dgfip_sci, 40 Mo) et 5 (versions 15 → 8, ≈ 12 Mo).
- 9 déc. 23 h 50 : dgfip_sci supprimée (accord de Jean, ancien Bingoo), copie hors base vérifiée. Base : 423 Mo.
