# Ouvrir la bêta privée

Ordre obligatoire. Tout se fait après l'accord de Jean, sauf ce qui est marqué « retour arrière ».

1. Base de production : `20261223090000_cout_par_projet.sql`, `20261223120000_mesure_conversion.sql`, `20261223160000_beta_privee.sql` (additives, rejouées avec leur retour arrière en préproduction).
2. Avant toute mise en ligne du code : `build_acces = beta` et `build_beta` vide. Personne ne peut ni payer Premium ni construire tant que la liste est vide.
3. Fusion de `qualite/mobile-et-porte-livraison` dans `main` : le site et les fonctions partent seuls.
4. Contrôle après mise en ligne, sans IA : accueil, connexion, bureau, les six SaaS déjà livrés, la page Aide, l'administration.
5. Administration > « Qui peut construire » : ajouter les adresses, une par ligne. Un membre à la fois ; le suivant quand le précédent est livré.

En cas de problème : « Suspendre toutes les constructions » (effet en une minute, rien n'est perdu). Si le site lui-même est en cause : annuler la fusion (`git revert -m 1`), les migrations peuvent rester.

Alertes reçues par e-mail tout de suite : lancement arrêté, construction en échec après deux reprises, livraison retenue, avis d'un membre, demande au support, 80 % puis 100 % du budget IA du jour.
