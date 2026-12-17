# Bingoo V1 — Lot 1 : parcours et mode aperçu

Le 16/12/2026, le responsable produit a validé le remplacement du parcours actuel pour les nouveaux clients, en mode aperçu : les tarifs Pro/Build sont affichés, mais les paiements des nouvelles offres restent fermés jusqu'à l'activation réelle.

## Expérience
- Six étapes : intention, objectif + tarif, marché + stratégie, opportunités, comparaison original / projet, choix de l'abonnement.
- Transition validée : « Ta sélection d’entreprises » → « Créer le mien » → comparaison côte à côte (nom du projet modifiable) → « Construire mon business » → sélection Pro ou Build. Le projet reste un brouillon avant activation. Le SaaS choisi est conservé comme inspiration, avec la cible et la différenciation saisies par le client.
- Chemins directs en quatre étapes pour l'analyse concurrentielle et les publicités.
- Aperçu Explorer agrégé côté serveur, états de chargement, erreur, sélection vide et retour.
- Deux vraies fiches maximum par recherche, issues du catalogue vérifié. La réservation serveur persistante intervient uniquement au clic « Créer le mien ». Les autres fiches, courbes détaillées et rapports restent verrouillés.
- Projet nommé et objectif conservés dans le profil du workspace ; après activation réelle d'une offre, le bureau reprend ce brouillon et le composant de dossier partagé existant permet de l'enregistrer avec le connecteur.
- Écran gratuit restreint pour les nouveaux workspaces portant le marqueur V1. Comptes historiques inchangés.

## Contrat commercial à mettre en service dans le lot 2
| | Free | Bingoo Pro | Bingoo Build |
|---|---|---|---|
| Prix mensuel | 0 € | 19,99 € | 39,99 € |
| Fiches | Deux aperçus réels par recherche avant validation | 50/mois | Catalogue complet |
| Publicités SaaS | Aucune | 30/mois, 5/SaaS | Bibliothèque complète |
| Rapports | Aucun | 10/mois | Complets |
| Projets actifs | Aucun | 3 | 10 |
| IA externe + publication | Non | Oui | Oui |
| Construction Bingoo | Non | Non | Oui, avec crédits |
| Hébergement intégré | Non | Option | Inclus avec limites |

Le paywall n'enclenche pas de paiement tant que le serveur ne renvoie pas explicitement le plan et son prix mensuel exact. Les identifiants proposés `bingoo_pro` et `bingoo_build` évitent de modifier les abonnements Entrepreneur/Business existants, qui ont des droits différents. En attendant, le choix est conservé comme préférence et le mode aperçu reste accessible. Il ne faut pas présenter ce lot comme une offre déjà commercialisable.

### Bloquants avant activation commerciale des nouvelles offres
- Créer et activer les nouveaux contrats Stripe, définir les crédits et l'hébergement, mettre à jour les écrans de facturation et le traitement des webhooks, sans modifier les contrats historiques.
- Mettre en place les droits et quotas **côté serveur**, notamment sur les RPC publiques et les routes Explorer/rapports/publicités/Studio/export déjà existantes. L'endpoint `v/explorer-apercu` ne renvoie aucun détail premium ; `onboarding_selection_v3` réserve uniquement les deux cartes autorisées au clic, mais le verrouillage visuel du bureau n'est pas à lui seul un contrôle de sécurité global.
- Vérifier les quotas de consultations uniques par mois et par SaaS ; protéger les accès directs et les utilisateurs qui changent de formule.
- Valider les coûts et le périmètre de la construction Build, et le mode d'import/déploiement Pro.
- Tester l'encaissement, le renouvellement, l'annulation, le retour de paiement et la reprise du dossier avec des comptes de test.
- Appliquer et tester la migration de réservation en environnement de test : concurrence, RLS, zéro/un/deux résultats, cohérence des champs du RPC vérifié.
- Valider et lancer la suite CI complète avant fusion et vérifier la mise en ligne du parcours.

Les futurs modules de veille avancée, score, agent, growth, dropshipping et e-commerce ne font pas partie de ce lot.

## Infrastructure de mise en ligne
Le workflow existant applique la migration additive avant de déployer les fonctions, contrôle les droits de la table privée et vérifie au moins deux candidats réels dans le catalogue (en ne journalisant que le nombre). Le contrôle PR exécute aussi un PostgreSQL isolé : migration idempotente, restriction aux deux cartes, réservation immuable et refus des rôles publics.


## Correction de la sélection par objectif
Le montant mensuel souhaité n’est plus un minimum. La recherche parcourt l’ensemble des revenus vérifiés dans la bande [50 %, 150 %] de l’objectif numérique et trie par distance absolue ; l'interface indique les dollars et l'absence de conversion. Pour 3 000 €, la fourchette est 1 500–4 500 $, priorité aux plus proches de 3 000. Aucun géant hors bande ni élargissement silencieux si le secteur contient trop peu de SaaS. Le total est calculé dans la même bande. Les réservations V1 incorrectes sont réparées à la prochaine lecture ; les réservations valides et les dossiers sont préservés.


## Compteur global et vitrine d'introduction
Le compteur principal provient de la RPC publique existante `saas_compte_public` (SaaS actifs + applications mobiles), distinct du nombre de pistes vérifiées correspondant aux critères. Les quatre cartes illustrées et le panneau Explorer sont rétablis avec cinq mini-exemples communs, issus d'une requête fixe autour de 5 000 $ et sans filtres paramétrables. La RPC dédiée `onboarding_vitrine_v1`, réservée aux membres, ne renvoie que le nom, le domaine utilisé pour le logo, la catégorie, le chiffre vérifié, la date, la croissance et, si disponible, une miniature normalisée de vrais relevés. Aucun lien de rapport, détail, capture ou publicité supplémentaire ; les deux fiches personnalisées à l'étape de sélection restent inchangées.

## Validation de sélection au clic
La RPC `onboarding_selection_v3` renvoie deux aperçus par recherche, sans réserver de ligne. Elle autorise la modification de l’objectif, du domaine et de la stratégie jusqu’au clic « Créer le mien ». Le domaine choisi doit appartenir aux deux résultats recalculés ; le premier clic confirme ces deux cartes de façon atomique et immuable. Les anciennes réservations automatiques V1/V2 sont ignorées puis remplacées lors du premier vrai clic, sans supprimer les brouillons ni modifier les droits d’abonnement.

## Lot 2A — droits, quotas et séparation des offres (branche de validation)
- Cohorte V1 persistante, distincte du brouillon utilisateur. Les espaces historiques existants gardent leurs droits. Les nouveaux workspaces sont V1 ; reprise des Free du parcours déjà ouvert depuis le 16/12 22:26 UTC. Le choix de formule ne suffit jamais à débloquer un droit.
- Pour les nouvelles offres, seules un état Stripe actif, une référence d'abonnement et une période encore valide ouvrent des droits. Aucun paiement, essai payant, crédit ni hébergement n'est activé par ce lot.
- Compteurs en base privés (mois UTC) : Pro 50 fiches, 10 rapports (un rapport compte aussi comme fiche), 30 publicités, 5 par SaaS ; Build sans quota de lecture. Pro 3 / Build 10 dossiers. Même ressource revue dans le mois = pas de nouveau décompte. Les quotas sont vérifiés sous verrou de workspace ; refus sans consommation ; impayé/expiration/downgrade réévalués. Le dossier est l'unité de projet à ce stade ; l'archivage et l'association à une application construite seront finalisés avec Build/Deploy.
- Le bureau et l'Explorer distinguent fiches, rapports et publicité : les rapports et publicités ne sont pas préchargés automatiquement. Les actions de gestion du compte sont préservées. Les connecteurs historiques, la construction et les routes Edge non raccordées restent fermés aux espaces V1 jusqu'aux lots correspondants.
- La migration et les contrôles ne doivent être appliqués en production qu'après validation de la branche. Les tests isolés simulent contrats et données ; ils ne sont pas un test Stripe réel ni une validation du schéma de production.
- Points restant à vérifier avant ouverture commerciale : audit des anciennes vues/RPC sans identifiant d'espace et des permissions directes sur les tables (certaines définitions historiques ne sont pas intégralement transcrites dans le dépôt), accès de la nouvelle offre au catalogue non vérifié, interface globale de recherche des annonces, cycle de vie des projets, quotas de construction/hébergement, test du parcours réel sur trois comptes et vérification des anciens comptes. Ne pas activer Stripe tant que ces points de droits ne sont pas validés.


## Lot 2B — Stripe, branche de préparation (paiements fermés)
- Checkout distinct et tarifs Stripe fixes, EUR TTC, récurrents mensuels, 1 quantité, 1999/3999 centimes. Les anciens abonnements ne changent pas. Le choix sauvegardé ne donne aucun droit.
- Préparer dans un projet Stripe de test séparé deux prix `price_...`, puis un portail `bpc_...` avec résiliation de fin de période, factures et moyen de paiement, sans changement de formule. Configuration serveur : `BINGOO_V1_STRIPE_MODE=test`, `BINGOO_V1_STRIPE_PRICE_PRO`, `BINGOO_V1_STRIPE_PRICE_BUILD`, `BINGOO_V1_STRIPE_PORTAL_CONFIGURATION`, clés Stripe existantes de l'environnement de test. Laisser `BINGOO_V1_BILLING_ENABLED` absent/faux en production. Ne jamais coller les clés secrètes dans le dépôt ou le chat.
- Avant d'activer en test, appliquer la migration 20261217120000_bingoo_v1_billing.sql dans le projet de test et confirmer les événements Stripe (checkout, subscription, invoice). Les retours de Checkout sont en attente tant que l'abonnement et la facture ne sont pas confirmés côté serveur. Les notifications signées sont rapprochées du client, du contrat et de la réservation privée de deux heures.
- Vérifier avec Stripe réel en mode test : deux tarifs, paiement carte/3DS, abandon, refus, paiement différé, renouvellement, résiliation, retries et concurrence, anciens abonnements, retour de paiement et reprise de dossier. Le changement Pro/Build n'est pas encore automatisé, le portail permet de résilier sans modifier l'offre.
- Ne pas fusionner/ouvrir en production avant ces tests et les blocages Lot 2A (connecteurs, publication, catalogue, Studio et crédits Build). La migration n'est pas encore ajoutée au workflow de déploiement de production. Les références Stripe et l'accès au compte Stripe ne sont pas fournis dans cette branche.


### Raccordement production, préparation du 17 décembre 2026
Tarifs production communiqués par Jean et vérifiés via Stripe : Pro `price_1UnbgVDKSKriOe58qgWDb0PA` (19,99 EUR/mois) et Build `price_1Unbh4DKSKriOe58YZQukwej` (39,99 EUR/mois). Ils sont actifs en production, mais ont encore `tax_behavior=unspecified`. Ne pas assouplir la validation du prix pour contourner ce point : confirmer le régime fiscal et le prix final du client avant la mise en vente. Stripe Tax n'est pas activé.
- Le webhook de production existant `we_1UbdxADKSKriOe58sWbQUKYC` reçoit actuellement seulement checkout.session.completed et customer.subscription.created/updated/deleted. Le compléter après déploiement et validation des handlers de tous les événements (y compris les remboursements, litiges et alertes de fraude). Ne pas modifier/supprimer les événements historiques.
- Aucun portail distinct n'est encore configuré. Créer une configuration V1 avec résiliation à la fin de période, historique des factures et modification de la carte, sans changement de formule. Utiliser uniquement son identifiant `bpc_...` dédié.
- La migration de réservation Stripe fait maintenant partie du script de déploiement (contrôle SQL privé, sans ouverture des paiements).
- Pré-vérification lecture seule : `node scripts/explorer/bingoo-v1-stripe-preflight.mjs` dans un environnement autorisé avec une clé restreinte de lecture `BINGOO_V1_STRIPE_PREFLIGHT_KEY`, le mode, les deux références de prix, `BINGOO_V1_STRIPE_PORTAL_CONFIGURATION`, `BINGOO_V1_STRIPE_WEBHOOK_ENDPOINT` et `BINGOO_V1_STRIPE_WEBHOOK_URL`. Ne pas enregistrer de clé dans GitHub en clair.
- Garder `BINGOO_V1_BILLING_ENABLED=false` jusqu'aux tests de paiement intégrés, aux contrôles de gestion des litiges/remboursements et à la validation du périmètre réellement disponible avant vente. Le succès de la pré-vérification ne prouve pas le bon traitement des webhooks.


### Traitement des risques Stripe
Le webhook signé traite les remboursements, litiges et alertes de fraude en résolvant le PaymentIntent, ses InvoicePayments puis le contrat V1. Le journal de risque privé est dédoublonné par événement/contrat, avec alerte au responsable. Remboursement total ou litige : suspension locale des droits jusqu'à revue, y compris si un autre événement Stripe arrive plus tard. Remboursement partiel ou alerte de fraude : journal et alerte sans suspension automatique. Aucune annulation de contrat, aucun remboursement automatique. La résolution d'un signal relève du responsable : après contrôle dans Stripe, renseigner `resolved_at` sur la ligne de risque privée, puis resynchroniser le contrat par un webhook Stripe authentique. Tester ces cas dans le Sandbox avant ouverture et ne souscrire les nouvelles notifications qu'une fois le code déployé.
