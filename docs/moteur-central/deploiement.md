# Déploiement contrôlé du moteur central

## Déjà fait (9 déc. 2026)

- Sauvegarde du code en ligne : branche `sauvegarde-avant-moteur-central` (commit 4ec72f1, la version en production).
- Sauvegarde des sites : table `sauvegarde_moteur_central` (282 projets : contenu, version publiée, brouillon, version),
  vérifiée identique à `saas_apps` au moment de la copie. Lecture et écriture interdites depuis le navigateur.

## Étapes (dans cet ordre, chacune vérifiée avant la suivante)

1. **Migration** : `migration-historique.sql` (nouvelles tables et fonction ; aucun site modifié).
   Vérifier : la fonction `atelier_enregistrer` existe, les 282 projets sont inchangés (empreintes = sauvegarde).
2. **Code** : fusion de `moteur-central` dans `main` → déploiement des fonctions (GitHub Action) et du site (Vercel).
   Le moteur central reste INACTIF sur tous les sites (aucun n'a la marque `spec.site.moteur = "central"`).
3. **Contrôle après déploiement** : empreintes des 282 projets comparées à la sauvegarde (seules les modifications faites
   par les clients eux-mêmes après le déploiement peuvent différer, chacune visible dans saas_app_versions).
4. **Activation sur la copie de test seulement** : le robot `moteur-central` crée une copie isolée de Crousty One dans un
   espace de test, marquée `moteur = "central"`, et la teste (chat, Sélectionner, texte, deux onglets, coupure réseau,
   rechargement, annulation, site publié ordinateur et téléphone).

## Retour en arrière immédiat

- **Désactiver le moteur sur un site** (sans rien redéployer) :
  `update saas_apps set spec = spec #- '{site,moteur}' where id = '<id>';`
- **Code** : remettre `main` sur la branche `sauvegarde-avant-moteur-central` (`git revert` du commit de fusion, puis push :
  les fonctions et le site se redéploient seuls).
- **Base** : `migration-historique-retour.sql` (supprime la fonction, les deux tables et l'index ; aucun site touché).
- **Contenu d'un site** (si jamais un site était abîmé) :
  `update saas_apps a set spec = b.spec, publie = b.publie, brouillon = b.brouillon, version = a.version + 1, maj = now()
   from sauvegarde_moteur_central b where a.id = b.id and a.id = '<id>';`
  (l'ancienne version reste aussi dans saas_app_versions, les 15 dernières par site).
- La table de sauvegarde se supprime une fois le déploiement validé : `drop table public.sauvegarde_moteur_central;`
