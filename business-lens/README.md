# Business Lens par Bingoo!

Extension Chrome (panneau latéral) : sur n'importe quel site (entreprise, SaaS, boutique, fournisseur, publicité), Mingoo analyse
le business — modèle économique, offres et tarifs, cible, forces, faiblesses, avantages, opportunités, budget pour lancer,
comment faire mieux — et le transforme en projet sur Bingoo!.

## Deux versions (`node scripts/business-lens-zip.mjs`)

| | 1.0.0 légère | 1.1.0 complète |
|---|---|---|
| Panneau latéral qui reste ouvert, analyses gardées (20) | oui | oui |
| Lecture de la page des tarifs du même site | oui | oui |
| Outils repérés (Stripe, Shopify, Webflow…) | oui | oui |
| Surveiller ce concurrent (Espion), devis fournisseurs | oui | oui |
| Pastille « revenu vérifié » sur l'icône, sans clic | non | oui |
| Clic droit « Analyser cette pub » | non | oui |
| Autorisations | activeTab, scripting, storage, sidePanel | + tabs, contextMenus |

La 1.1 demande `tabs` : Chrome affiche à l'installation « Lire votre historique de navigation », et l'examen du Store peut être plus long.

## Fonctionnement

- Connexion : le membre se connecte sur bingoo.fr ; `session.js` transmet sa session à l'extension. Rien d'autre n'est lu sur bingoo.fr.
- Analyse : `panel.js` lit le texte visible, les prix, les liens et les outils de la page ouverte (et sa page des tarifs, même site),
  puis appelle `POST /functions/v1/v/lens` (`supabase/functions/_shared/business-lens.ts`). Offre gratuite ou Mingoo indisponible :
  seuls les constats lus dans la page sont affichés.
- Pastille (1.1) : `POST /v/lens-badge { domaine }` → revenu vérifié s'il est dans l'Explorer ; gardé 24 h par domaine.
- Dans Bingoo! : `?idee=` (page Idée), `?mingoo=` (conversation), `?mission=espion|fournisseurs&texte=` (mission préparée dans la barre, le membre la lance).

## Publier sur le Chrome Web Store

1. Envoyer `Business-Lens-1.0.0.zip` (ou 1.1.0) dans le Developer Dashboard.
2. Justifier les autorisations : `activeTab` + `scripting` (lire la page ouverte quand le membre clique), `storage` (session, analyses),
   `sidePanel` (panneau), accès à bingoo.fr (session du membre connecté), à Supabase (serveur de Bingoo!) ; 1.1 : `tabs` (pastille du site ouvert),
   `contextMenus` (clic droit sur une pub).
3. Politique de confidentialité : https://www.bingoo.fr/#/confidentialite (doit mentionner l'extension et les données lues).

### Dossier de soumission V7

Voir [la fiche et les précautions de publication](../docs/lens-store/fiche.md).
Après génération des ZIP, avec Playwright installé, lancer
`node scripts/captures/lens-store.mjs /chemin/vers/chrome docs/lens-store`
avec Google Chrome for Testing. Le test charge les deux extensions dans des profils
temporaires et utilise une analyse fictive locale sans solliciter l’IA.
