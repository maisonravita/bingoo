# Bingoo Opportunity Score

Un seul calcul, avant et après le paiement : `supabase/functions/_shared/opportunite.mjs`. Une note de 0 à 100 qui mesure la pertinence d'un modèle économique **pour ce membre**. Ni une chance de réussir, ni une prévision.

| Critère | Poids | Ce qui le nourrit |
|---|---|---|
| Accord avec le profil | 25 | domaine choisi (40 %), temps disponible face à l'effort de vente du métier (20 %), revenu de l'entreprise de référence face à l'objectif (20 %), motivation (20 %) |
| Demande du marché | 20 | revenu public de l'entreprise de référence, échelle logarithmique |
| Preuve du modèle | 15 | comptes déposés 95, chiffre du fondateur 85, moins 4 points par année d'ancienneté au-delà d'un an (16 au plus) |
| Faisabilité technique | 15 | niveau vérifié : constructible, ou version simplifiée (55 au plus, 50 pour un débutant) |
| Accessibilité de la clientèle | 10 | canaux connus ou métier reconnu ; pénalité si la clientèle est technique, selon le niveau du membre |
| Différenciation | 10 | pays de l'original, améliorations relevées sur ses pages |
| Vidéo | 5 | un problème qui se montre |
| Concurrence | 0 | **non mesurée** par Bingoo : affichée comme telle, hors du calcul |

Règles : une donnée absente sort du calcul et l'écran l'écrit (« Non mesuré ») ; jamais de moyenne inventée. Seules les notes de 80 et plus sont recommandées. Sous 80, la meilleure du domaine est montrée avec sa vraie note, sans « Le choix de Bingoo ».
Libellés : 80 « Fort potentiel », 90 « Très fort potentiel », 95 « Correspondance exceptionnelle ». Au 26 décembre 2026, les 36 entreprises vont de 75 à 88 dans leur domaine : personne n'atteint 90, et rien n'a été relevé pour y arriver.
Badge « Revenus vérifiés » : comptes déposés seulement. Un chiffre donné par le fondateur porte « Revenus publiés par le fondateur ».
