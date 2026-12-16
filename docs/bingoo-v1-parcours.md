# Bingoo V1 — Lot 1 : parcours et mode aperçu

Ce lot est prévu pour une branche de développement, non pour une fusion ou un déploiement immédiat.

## Expérience
- Six étapes : intention, objectif + tarif, marché + stratégie, opportunités, comparaison original / projet, choix de l'abonnement.
- Transition validée : « Ta sélection d’entreprises » → « Créer ma version » → comparaison côte à côte (nom du projet modifiable) → « Construire mon business » → sélection Pro ou Build. Le projet reste un exemple/brouillon avant activation.
- Chemins directs en quatre étapes pour l'analyse concurrentielle et les publicités.
- Aperçu Explorer agrégé côté serveur, états de chargement, erreur, sélection vide et retour.
- Démo Cooldock unique (montant historique issu de la maquette, pas de variation selon les filtres). Aucune autre fiche, image, courbe ou donnée individuelle dans les réponses de l'endpoint de prévisualisation.
- Projet nommé et objectif conservés dans le profil du workspace ; après activation réelle d'une offre, le bureau reprend ce brouillon et le composant de dossier partagé existant permet de l'enregistrer avec le connecteur.
- Écran gratuit restreint pour les nouveaux workspaces portant le marqueur V1. Comptes historiques inchangés.

## Contrat commercial à mettre en service dans le lot 2
| | Free | Bingoo Pro | Bingoo Build |
|---|---|---|---|
| Prix mensuel | 0 € | 19,99 € | 39,99 € |
| Fiches | Démo fixe | 50/mois | Catalogue complet |
| Publicités SaaS | Aucune | 30/mois, 5/SaaS | Bibliothèque complète |
| Rapports | Aucun | 10/mois | Complets |
| Projets actifs | Aucun | 3 | 10 |
| IA externe + publication | Non | Oui | Oui |
| Construction Bingoo | Non | Non | Oui, avec crédits |
| Hébergement intégré | Non | Option | Inclus avec limites |

Le paywall n'enclenche pas de paiement tant que le serveur ne renvoie pas explicitement le plan et son prix mensuel exact. Les identifiants proposés `bingoo_pro` et `bingoo_build` évitent de modifier les abonnements Entrepreneur/Business existants, qui ont des droits différents. En attendant, le choix est conservé comme préférence et le mode aperçu reste accessible. Il ne faut pas présenter ce lot comme une offre déjà commercialisable.

### Bloquants avant déploiement
- Créer et activer les nouveaux contrats Stripe, définir les crédits et l'hébergement, mettre à jour les écrans de facturation et le traitement des webhooks, sans modifier les contrats historiques.
- Mettre en place les droits et quotas **côté serveur**, notamment sur les RPC publiques et les routes Explorer/rapports/publicités/Studio/export déjà existantes. L'endpoint `v/explorer-apercu` ne renvoie aucun détail premium, mais le verrouillage visuel du bureau n'est pas à lui seul un contrôle de sécurité global.
- Vérifier les quotas de consultations uniques par mois et par SaaS ; protéger les accès directs et les utilisateurs qui changent de formule.
- Valider les coûts et le périmètre de la construction Build, et le mode d'import/déploiement Pro.
- Tester l'encaissement, le renouvellement, l'annulation, le retour de paiement et la reprise du dossier avec des comptes de test.
- Valider et lancer la suite CI complète avant fusion.

Les futurs modules de veille avancée, score, agent, growth, dropshipping et e-commerce ne font pas partie de ce lot.
