# Ouvrir Bingoo à tous, et le garder ouvert

Aujourd'hui `build_acces = beta` avec une liste vide : inscriptions ouvertes, achat Premium et construction fermés. L'ouverture est un bouton : Administration > « Qui peut construire » > « Ouvrir à tous ». Les abonnés déjà en place gardent leurs droits dans tous les cas, constructions comprises.

## Avant de cliquer
1. Recharger Anthropic, puis Administration > Dépenses IA > « J'ai rechargé », avec le solde réel.
2. Fixer l'argent autorisé (`app_secrets`) : `ia_plafond_jour` = base quotidienne (visiteurs, premières ventes) ; `ia_plafond_global_jour` = maximum absolu par jour, tous clients confondus ; `budget_depuis` = date d'ouverture. Chaque vente ajoute 25 % de son net encaissé (environ 7,32 €) au budget, pour une livraison qui coûte au plus 4,88 €. Remboursements et litiges sont retirés. Sans plafond global, rien ne grandit : seule la base compte.
3. Crédits : recharge automatique Anthropic (`ia_recharge_auto = 1`) avec une limite mensuelle dans la Console, recopiée dans `ia_limite_mois_usd` pour que les ventes se ferment avant elle. HeyGen : recharge automatique, ou solde prépayé (3,60 $ retenus par client).
4. Vérifier qu'aucun code promo à 100 % n'est actif dans Stripe.

## Ce qui se règle seul
- **File d'attente** : 2 constructions à la fois au calme, jusqu'à 6 quand la file grandit (`app_secrets.build_simultanes` = maximum), une seule si l'IA vient de refuser. Ordre d'arrivée ; le membre voit combien passent avant lui et le temps estimé, et le délai du moment s'affiche sur la page de paiement.
- **Pas de quota de clients** : la vente se ferme seulement si l'argent autorisé, un compte fournisseur ou le délai de 48 h ne suivent plus.
- **Alertes avant la fermeture** (chaque heure) : limite Anthropic, solde HeyGen, moins de 5 places, plus de 12 h d'attente.
- **Vente impossible** : crédit, argent autorisé ou IA indisponibles, le paiement se refuse avant Stripe, rien n'est encaissé, un e-mail part (un toutes les 3 heures au plus). La place est retenue 30 minutes pendant le paiement.
- **Échec** : deux reprises automatiques sur la même construction, sous le même plafond de 1,50 €, écrans finis gardés. « Relancer » reprend la même construction. Jamais de second paiement.
- **Publication** : un parcours essentiel en échec retient la mise en ligne.

## Remboursement, si Bingoo ne livre pas
1. L'e-mail « n'arrive pas à se construire » arrive après deux reprises. Ouvrir l'administration, lire l'erreur, relancer une fois.
2. Une alerte arrive à 48 h puis à 72 h sans livraison. Toujours pas livré 72 heures après le paiement : écrire au membre et lui proposer le remboursement complet ou l'attente. Il peut aussi le demander avant ; un consommateur a 14 jours pour se rétracter.
3. Stripe > Paiements > le paiement > Rembourser (total). Puis Abonnements > Annuler immédiatement. L'ordre compte : annuler seul ne rembourse pas.
4. Bingoo reçoit l'annulation et coupe Premium. Le compte, le projet et ce qui est déjà écrit restent.
5. Noter la cause, corriger le moteur, pas seulement ce SaaS.

## En cas de problème
- « Suspendre toutes les constructions » : effet en une minute ; ventes fermées, rien n'est perdu, tout reprend ensuite.
- Mauvaise mise en ligne : `git revert` sur `main`.
- Données : copie des membres et de leurs comptes chaque jour, copie complète le dimanche, restaurée à chaque fois dans une base jetable. Ailleurs : `RESTORE_URL=… bash scripts/restaurer-json.sh <dossier>`.
