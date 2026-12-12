# Audit visuel et fonctionnel v1

Commandes directes dans le chat (application et extension), sans IA :

- « Audit visuel de https://exemple.fr » ou « Audit visuel de NOM » (fiche CRM avec un site connu, ou son identifiant).
- « Résultat de l'audit » ou « Résultat de l'audit de NOM ».

Fonctionnement :

1. Mingoo vérifie la fiche ou le lien, le quota `site_audit` (10 par jour × facteur de l'offre) et réutilise un audit du même site demandé dans les 24 h.
2. La demande entre dans `mingoo_audits_v1` (statut `attente`) et le robot `audit-sites` est lancé tout de suite (clé `GITHUB_ACTIONS_TOKEN`), avec un passage de secours toutes les 15 minutes.
3. Le robot ouvre la page dans Chromium sur ordinateur (1366 px) puis sur iPhone (390 px) : vitesse d'affichage, poids, erreurs, débordement mobile, réglage mobile, textes et boutons trop petits, contacts cliquables, bouton d'action visible, titre, description, H1, images sans description ou trop lourdes, année du pied de page, jusqu'à 15 liens internes. Deux captures (seau privé `mingoo-audits`).
4. Le rapport est calculé sans IA : note sur 100, constats classés (bloquant, important, conseil) avec la mesure, refonte proposée, captures en liens privés d'une heure, puis la commande « Démo et offre pour NOM | OFFRE | 1 ».

Limites et règles :

- Aucun formulaire envoyé, aucun clic sur un bouton, aucune vérification anti-robot contournée (le site qui en affiche une est signalé comme non auditable).
- Aucune adresse interne ou locale, y compris après redirection (contrôle DNS de chaque requête).
- La vitesse est mesurée depuis un serveur : elle dépend aussi du réseau du visiteur.
- Le contenu des pages n'est jamais journalisé ni exécuté côté Bingoo!.
