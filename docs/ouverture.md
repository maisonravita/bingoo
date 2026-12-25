# Ouvrir Bingoo à tous, et le garder ouvert

Aujourd'hui `build_acces = beta` avec une liste vide : inscriptions ouvertes, achat Premium et construction fermés. L'ouverture est un bouton : Administration > « Qui peut construire » > « Ouvrir à tous ». Les abonnés déjà en place gardent leurs droits dans tous les cas, constructions comprises.

## Avant de cliquer
1. Recharger Anthropic, puis Administration > Dépenses IA > « J'ai rechargé », avec le solde réel.
2. Fixer l'argent autorisé (`app_secrets`) : `ia_plafond_jour` = base quotidienne (visiteurs, premières ventes) ; `ia_plafond_global_jour` = maximum absolu par jour, tous clients confondus ; `budget_depuis` = date d'ouverture. Chaque vente ajoute 25 % de son net encaissé (environ 7,32 €) au budget, pour une livraison qui coûte au plus 4,88 €. Remboursements et litiges sont retirés. Sans plafond global, rien ne grandit : seule la base compte.
3. Crédits : recharge automatique Anthropic (`ia_recharge_auto = 1`) avec une limite mensuelle dans la Console, recopiée dans `ia_limite_mois_usd` pour que les ventes se ferment avant elle. HeyGen : recharge automatique, ou solde prépayé (6 $ retenus par client).
4. Vérifier qu'aucun code promo à 100 % n'est actif dans Stripe.

## Ce qui se règle seul
- **File d'attente** : 2 constructions à la fois au calme, jusqu'à 6 quand la file grandit (`app_secrets.build_simultanes` = maximum), une seule si l'IA vient de refuser. Ordre d'arrivée ; le membre voit combien passent avant lui et le temps estimé, et le délai du moment s'affiche sur la page de paiement.
- **Pas de quota de clients** : la vente se ferme seulement si l'argent autorisé, un compte fournisseur ou le délai de 48 h ne suivent plus.
- **Alertes avant la fermeture** (chaque heure) : limite Anthropic, solde HeyGen, moins de 5 places, plus de 12 h d'attente.
- **Vente impossible** : crédit, argent autorisé ou IA indisponibles, le paiement se refuse avant Stripe, rien n'est encaissé, un e-mail part (un toutes les 3 heures au plus). La place est retenue 30 minutes pendant le paiement.
- **Échec** : deux reprises automatiques sur la même construction, sous le même plafond de 1,50 €, écrans finis gardés. « Relancer » reprend la même construction. Jamais de second paiement.
- **Publication** : un parcours essentiel en échec retient la mise en ligne.

## Pic de demande (25 déc. 2026)
- **Plafond** : `ia_plafond_global_jour` n'est qu'un départ. Chaque client payant des 3 derniers jours l'élève de 7,50 €, toujours dans la limite de 25 % du net encaissé. Aucune vente : rien ne monte.
- **Réservation** : argent, crédits Anthropic et HeyGen, stockage et délai sont vérifiés, puis la place est prise en base (`reserver_achat`, un membre à la fois) avant d'ouvrir Stripe.
- **Pas de place** : liste d'attente gratuite, dans l'ordre. Dès qu'une place revient (contrôle chaque heure), e-mail automatique et place gardée 24 h. Passé 24 h, le membre se réinscrit en recliquant.
- **Robots** : 1 au calme, jusqu'à 8 pour vérifier les SaaS et 10 pour monter les vidéos.
- **Limites à lever avant un pic** : e-mails Resend (100 par jour en gratuit ; au-delà ils attendent), stockage Supabase (60 Mo par client et par mois, `stockage_max_mo` à relever après changement d'offre), solde HeyGen (6 $ réservés par client : 3 vidéos et 2 reprises ; 3,60 $ si rien n'est repris), solde Anthropic (1,50 € au plus par client).
- Rejouer la simulation : `node tests/pic-demande.mjs --tableau`.

- **Client payé** : le plafond du jour lui laisse toujours 7,50 € au plus pour être livré, reprises comprises, même si les 5 € de base sont dépensés.

## Limites Supabase et Resend
- Trafic relevé chaque nuit (« Test de nuit »), fichiers chaque heure. Alerte à 80 %, ou dès que le rythme du cycle mène au dépassement. Resend : alerte à 80 e-mails par jour ou 2 400 par mois.
- Au passage à Supabase Pro : `supabase_trafic_go` = 250 et `stockage_max_mo` = 100000 dans app_secrets.
- Cause du dépassement de décembre 2026 : deux tâches relisaient le contenu complet de tous les SaaS (une chaque heure, l'autre toutes les 2 heures). Corrigé ; `tests/consommation.mjs` empêche le retour.

## Créateur qui arrête Bingoo
- 5 jours après la fin (ou l'impayé) : les abonnements de ses clients à ce SaaS sont mis en pause dans son Stripe, aucun nouveau prélèvement, aucun nouvel abonné. Chaque client est prévenu par e-mail. Le SaaS reste ouvert jusqu'à la fin de la dernière période payée, abonnements annuels compris (achat unique : un an depuis l'achat, 90 jours au moins). S'il revient, tout reprend et les clients sont prévenus avant leur prochain prélèvement.
- Clé Stripe révoquée : la pause échoue, une alerte part et l'essai recommence chaque jour.
- Données : avis à 60 jours, dernier avis à 83 jours, effacement à 90 jours au plus tôt, comptés depuis l'arrêt ou la dernière période payée par un client. Sans dernier avis parti depuis 6 jours, la base refuse d'effacer.

## Remboursement, si Bingoo ne livre pas
1. L'e-mail « n'arrive pas à se construire » arrive après deux reprises. Ouvrir l'administration, lire l'erreur, relancer une fois.
2. Plafond de livraison atteint (7,50 €), puis 48 h et 72 h sans livraison complète : le membre reçoit un e-mail, et Jean une alerte. À 72 h sans logiciel, l'e-mail du membre lui propose le remboursement intégral ou d'attendre ; sa réponse arrive sur bingoo@maisonravita.fr. Toujours pas livré 72 heures après le paiement : écrire au membre et lui proposer le remboursement complet ou l'attente. Il peut aussi le demander avant ; un consommateur a 14 jours pour se rétracter.
3. Stripe > Paiements > le paiement > Rembourser (total). Puis Abonnements > Annuler immédiatement. L'ordre compte : annuler seul ne rembourse pas.
4. Bingoo reçoit l'annulation et coupe Premium. Le compte, le projet et ce qui est déjà écrit restent.
5. Noter la cause, corriger le moteur, pas seulement ce SaaS.

## En cas de problème
- « Suspendre toutes les constructions » : effet en une minute ; ventes fermées, rien n'est perdu, tout reprend ensuite.
- Mauvaise mise en ligne : `git revert` sur `main`.
- Données : copie des membres et de leurs comptes chaque jour, copie complète le dimanche, restaurée à chaque fois dans une base jetable. Ailleurs : `RESTORE_URL=… bash scripts/restaurer-json.sh <dossier>`.
