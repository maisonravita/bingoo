# Ouvrir la bêta privée au premier membre

Le réglage actuel est `build_acces = beta` avec une liste vide : personne ne peut payer Premium ni construire. C'est voulu (personne ne paie sans pouvoir construire). Les abonnements, leur facturation et les SaaS déjà livrés ne dépendent pas de cette liste ; les corrections d'un SaaS livré restent permises.

## Avant d'inviter
1. Recharger Anthropic, puis Administration > Dépenses IA > « J'ai rechargé » avec le solde réel. Sous le coût maximal d'une construction, le paiement Premium se refuse tout seul et un e-mail d'alerte part.
2. GitHub > Actions > « Sauvegarde de la base » : lancer, avec « legere » coché. Elle doit finir au vert.
3. Administration : aucune alerte ouverte, aucune construction en cours.

## Inviter (un seul membre à la fois)
4. Le membre crée son compte gratuit et confirme son adresse.
5. Administration > « Qui peut construire » : ajouter exactement cette adresse. C'est celle du compte de connexion qui compte.
6. Il choisit son projet, Bingoo vérifie qu'il sait le livrer, il paie, la construction démarre.

## Pendant la construction
7. Coût bloqué à 1,50 € par projet et 5 € par jour. Une coupure reprend à l'étape en cours, sans refaire les écrans finis.
8. Les défauts sont corrigés seuls ; un vrai défaut restant retient la livraison et envoie un e-mail. Le membre valide lui-même avant la mise en ligne.
9. Alertes par e-mail : lancement arrêté, échec après deux reprises, livraison retenue, avis ou demande du membre, 80 % puis 100 % du budget du jour.

## En cas de problème
- « Suspendre toutes les constructions » : effet en une minute, rien n'est perdu, tout reprend ensuite.
- Retirer l'adresse de la liste : son abonnement et son SaaS restent, il ne peut plus lancer de nouvelle construction.
- Site ou moteur en cause : annuler le dernier envoi sur `main` (`git revert`).
- Bingoo ne livre pas : remboursement dans Stripe, à la main.

Deuxième membre : seulement quand le premier est livré et qu'aucune alerte n'est ouverte.
