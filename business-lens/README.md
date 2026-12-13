# Business Lens par Bingoo!

Extension Chrome : sur n'importe quel site (entreprise, SaaS, boutique, fournisseur), Mingoo analyse le business
(modèle économique, offres et tarifs, cible, forces, faiblesses, avantages, opportunités, budget pour lancer, comment faire mieux)
et le transforme en projet sur Bingoo!.

- Connexion : le membre se connecte sur bingoo.fr ; `session.js` transmet sa session à l'extension. Rien d'autre n'est lu sur bingoo.fr.
- Analyse : `popup.js` lit le texte visible, les prix et les liens de la page ouverte, puis appelle `POST /functions/v1/v/lens`
  (`supabase/functions/_shared/business-lens.ts`). Offre gratuite ou Mingoo indisponible : seuls les constats lus dans la page sont affichés.
- Projet : « En faire mon projet » ouvre `bingoo.fr/#/explorer/bureau?idee=…` (page Idée) ; « En parler avec Mingoo » ouvre `?mingoo=…`.

## Publier sur le Chrome Web Store

1. Zipper le contenu de ce dossier (manifest.json à la racine du zip).
2. Chrome Web Store Developer Dashboard → nouvel élément → envoyer le zip.
3. Justifier les autorisations : `activeTab` + `scripting` (lire la page ouverte quand le membre clique), `storage` (garder la session),
   accès à bingoo.fr (récupérer la session du membre connecté), accès à Supabase (le serveur de Bingoo!).
4. Politique de confidentialité : https://www.bingoo.fr/#/confidentialite (à vérifier qu'elle mentionne l'extension).
