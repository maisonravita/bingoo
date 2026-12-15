# Projections financières v1

POST /functions/v1/i/finance-v1 avec session membre (Bearer). Envoyer workspace_id et scenarios contenant pessimistic, baseline et optimistic. Chaque scénario contient toutes les hypothèses suivantes. Les trois jeux de valeurs sont choisis par le demandeur. Aucun scénario ne constitue une promesse.

```json
{
  "sales": 100,
  "price": 900,
  "variable": 300,
  "fixed": 50000,
  "advertising": 10000,
  "attributedRevenue": 30000,
  "acquired": 2,
  "subscribers": 10,
  "subscription": 2000,
  "subscriberCost": 500,
  "churnBps": 1000,
  "growthBps": -1000,
  "cash": 5000,
  "startup": 10000,
  "apiCalls": 100,
  "apiMicros": 10000,
  "months": 3,
  "taxBps": 2000,
  "arrMultipleBps": 30000
}
```

Montants en centimes HT d’une même devise, sauf apiMicros en millionièmes d’unité monétaire par appel. Les taux sont en points de base (1000 pour 10 %). Les volumes sont entiers. De 1 à 60 mois.

- sales ventes hors abonnements au premier mois, price et variable par vente. growthBps fait évoluer le volume mensuel arrondi à l’unité.
- subscribers abonnés payants initiaux, subscription et subscriberCost par abonné par mois. acquired nouveaux abonnés en fin de mois. churnBps s’applique au parc en début de mois, arrondi à l’unité.
- fixed charges mensuelles hors publicité et API. advertising dépenses d’acquisition, attributedRevenue part du chiffre déjà comptabilisé attribuée à ces campagnes. apiCalls par mois.
- cash trésorerie avant startup, décaissement initial unique. Paiements immédiats. Aucun décalage, emprunt, amortissement ou TVA simulé.
- taxBps taux simplifié fourni par l’utilisateur sur les résultats mensuels positifs. Aucun régime fiscal national déduit. arrMultipleBps multiple hypothétique de l’ARR (30000 pour ×3).

Chaque scénario renvoie assumptions, rows, monthlyApiCost, financingGap (déficit maximal de trésorerie), cac publicitaire, roas, ltv sur marge récurrente à churn constant. Les lignes incluent mrr, arr, revenue, gross, beforeTax, tax, net, cash, grossMargin et netMargin en ratios, breakEvenSales à parc constant et indicativeValue. Une division indéfinie ou un seuil inaccessible renvoie null. Une entrée invalide rejette la simulation entière avec HTTP 400. Aucune sauvegarde ni consommation de crédits.
