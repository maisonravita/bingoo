# Plan des tests avec crédit IA (à faire dès la recharge)

Écrit le 13 décembre 2026, après la simulation d'un compte neuf. Avant de commencer :

1. Fusionner #185 (parcours d'un compte neuf, D7, D9), #184 (test de nuit) et #174 (cache Explorer).
2. Recharger Anthropic, puis vider la marque d'épuisement : `delete from app_secrets where name = 'ia_credit_epuise_at';`
   (sinon Bingoo! reste en mode secours jusqu'au prochain appel réussi).
3. Utiliser des comptes **neufs** (un par parcours) : un compte qui a déjà construit n'a plus d'essai gratuit.

Chaque ligne se coche avec une capture. « Bloquant » = on ne lance pas tant que ce n'est pas réglé.

## A. Compte neuf, offre gratuite (ordinateur, puis iPhone)

| # | Action | Attendu | Bloquant |
|---|---|---|---|
| A1 | Inscription depuis l'accueil avec une idée tapée | Bureau « premier pas », carte « Ton idée » | oui |
| A2 | « J'ai une idée » → une phrase → Entrée | Page Idée, choix de l'offre, puis **aperçu** (modèle + nom) avant toute construction | oui |
| A3 | « Construire » sur l'aperçu | Studio ouvert sur un site du bon métier, adresse bingoo.fr | oui |
| A4 | « J'ai déjà un site » → une vraie adresse | Contrôle automatique : points vrais de la page, aucun exemple inventé | oui |
| A5 | « Analyse complète par Mingoo » | Analyse en 1 à 2 minutes, ou message clair si l'offre ne la comprend pas | non |
| A6 | « Je cherche une idée » → budget 2 000 € | Liste affichée ; noter si les résultats n'ont rien à voir avec le budget | non |
| A7 | Fiche Explorer → « Créer ma version » | Fenêtre avec « Construire avec mon IA » et « Créer dans Bingoo! » ; aperçu avant construction en gratuit | oui |
| A8 | Chat Mingoo : « fais-moi un site pour ma boulangerie » | Réponse de Mingoo (plus « en pause ») | oui |

## B. Abonné (Student puis Entrepreneur, paiement de test Stripe)

| # | Action | Attendu | Bloquant |
|---|---|---|---|
| B1 | Choisir Student, payer | Retour sur l'idée, construction automatique, compteur « Ton mois » à jour | oui |
| B2 | 3 demandes de modification dans le Studio | Faites, comptées (3 sur 30) | oui |
| B3 | Passer à Entrepreneur | Nom de domaine et retrait du badge proposés ; prix et noms identiques partout | oui |
| B4 | Vidéo depuis l'idée | Vidéo rendue, comptée (1 sur 10) | non |
| B5 | Mission « Trouver des clients » 1 h | Prospects avec source, messages à valider, rien n'est envoyé sans clic | oui |
| B6 | Mission « Préparer des publicités » | Mon activité : pubs des concurrents, 3 pubs, fichier Meta avec avertissements | non |
| B7 | Construire avec Claude (connecteur) | Adresse créée, Claude construit, le projet apparaît dans Mes projets | non |
| B8 | Bilan du matin activé | E-mail reçu le lendemain | non |

## C. Contrôles automatiques à relancer après la recharge

- `node scripts/test.mjs` (244 tests) et la vérification GitHub.
- Test de nuit (`nuit.mjs`) : « L'IA répond » doit repasser au vert.
- Banc simulé (`banc-simule.yml`) : aucune régression.
- Banc créatif C9 (avec IA) : à lancer une fois, liste des défauts pour D10.

## Ce qui ne peut pas être testé maintenant

Meta Ads et Google Ads en diffusion (validations externes, lot D11), envoi Gmail vérifié par Google, TikTok.
L'écran Mingoo Ads prépare et exporte seulement : rien n'est diffusé par Bingoo!.
