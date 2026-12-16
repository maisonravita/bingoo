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
