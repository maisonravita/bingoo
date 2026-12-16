# Onboarding Explorer : parcours et conversion

## Promesse

Partir d'une intention, voir des entreprises documentées dans son domaine, comparer les pistes puis préparer un lancement avec Mingoo. Le Studio ne fait pas partie de ce parcours. La consultation du catalogue ne consomme pas de crédits IA.

## Parcours cible

1. **Intention** : trouver une idée, vérifier une idée, voir des concurrents ou trouver des publicités. Pour les deux intentions qui supposent une idée connue, demander une courte description.
2. **Objectif** : saisir un chiffre d'affaires mensuel souhaité. Montrer un calcul illustratif de clients à acquérir, avec son prix hypothétique. L'objectif oriente le classement, sans constituer un revenu minimum ni une promesse de résultat. Afficher les devises des données sources.
3. **Domaine** : n'afficher que les catégories effectivement disponibles. Les logos et statistiques doivent provenir des résultats du domaine ; afficher un état vide explicite si aucun résultat n'existe.
4. **Type de produit**, uniquement quand le domaine et l'intention rendent ce choix utile. Ne pas présenter « site vitrine » comme une sous-catégorie de SaaS ; ce choix décrit le projet à préparer, sans prétendre filtrer une donnée qui n'a pas cette classification.
5. **Marché** : leader établi ou jeune entreprise en croissance. La seconde option doit effectivement filtrer par ancienneté et croissance ; si elle est vide, proposer de modifier le critère.
6. **Résultats** : annoncer le nombre réellement retourné et les filtres appliqués. Montrer deux exemples consultables pour juger de la qualité, puis des pistes verrouillées. Le nombre annoncé dans le bouton de déblocage doit dériver du nombre réel, jamais d'une constante. Les profils gratuits doivent être choisis de façon déterministe pour un même résultat et un même compte.
7. **Décision** : comparer jusqu'à trois entreprises, consulter le rapport autorisé, puis « Préparer mon lancement » pour ouvrir le brief existant dans Explorer et continuer avec Mingoo. La navigation vers le comparateur doit conserver les domaines sélectionnés et ouvrir la comparaison.

## Limite gratuite et paiement

La liste gratuite donne deux exemples identifiés et un aperçu utile. Les autres cartes indiquent le secteur, les raisons de leur présence et leur état verrouillé sans révéler nom, domaine, logo, URL, description précise, revenus ou historique. Le rapport détaillé, les concurrents et les publicités des cartes verrouillées déclenchent un écran d'offre expliquant précisément l'accès obtenu, le prix réel du plan et les conditions. Le même écran est accessible par « Débloquer les autres pistes » après les deux exemples. Après paiement, revenir à la sélection et à l'action initialement demandée. « Continuer gratuitement » reste disponible.

**Frontière technique impérative** : déterminer l'abonnement et les deux identifiants gratuits côté serveur à partir du compte et des critères de recherche ; renvoyer une projection expurgée des cartes verrouillées. Appliquer le même contrôle aux endpoints des rapports, des comparaisons, des médias, des exports et des favoris. Ne pas envoyer les données secrètes au navigateur pour les masquer par CSS. Les accès Explorer existants doivent être audités ensemble avant la mise en ligne de cette limite.

## Vérité des données et tests d'acceptation

- Aucun total, revenu, historique, croissance, publicité ou nombre de résultats n'est fabriqué. Indiquer « indisponible » quand la source manque, sa date et son unité quand elles existent.
- Un objectif de 5 000 € n'exclut pas les entreprises à revenu inférieur ; la sélection explique que les encaissements observés en dollars ne sont pas un bénéfice ni une projection personnelle.
- Le nombre en titre, le nombre de cartes et le nombre à débloquer sont cohérents, y compris pour zéro, un ou deux résultats.
- Un visiteur gratuit ne peut obtenir les informations des cartes verrouillées en appelant directement une fonction ou en ouvrant une autre route ; un abonné peut ouvrir ces mêmes cartes.
- Une comparaison lancée depuis la sélection contient les deux ou trois domaines choisis ; « Préparer mon lancement » conserve l'entreprise et ouvre le brief.
- L'absence de publicités, de données sectorielles ou de captures a un état explicite et ne bloque pas la suite.
- Vérifier sur ordinateur, tablette et téléphone : retours en arrière, clavier, lecteur d'écran, connexion, paiement, retour après paiement et réouverture de la sélection.

## Ordre de réalisation

1. Corriger la sémantique du curseur et la cohérence du classement.
2. Concevoir la projection serveur des deux exemples gratuits et l'autorisation des rapports ; auditer les autres routes de lecture.
3. Ajouter les cartes verrouillées et l'écran d'offre avec le plan réellement commercialisé.
4. Rendre le choix de type conditionnel et compléter les états vides des catégories et des publicités.
5. Tester le parcours complet, puis déployer et contrôler les droits en production.
