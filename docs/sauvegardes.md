# Vérifier une sauvegarde Bingoo!

Le workflow `.github/workflows/backup.yml` tente une sauvegarde le dimanche à 03 h UTC et sur lancement manuel. Il chiffre le fichier puis le dépose dans le dossier `bingoo/` du bucket privé Cloudflare R2. Aucun artefact GitHub n’est prévu. La rétention dépend des règles du bucket.

## Avant un nettoyage

1. Vérifier dans GitHub Actions que le workflow dispose de SUPABASE_DB_URL, BACKUP_PASSPHRASE, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY et R2_BUCKET. Ne jamais envoyer les valeurs dans un message ou dans le dépôt.
2. Contrôler le résumé du dernier lancement et la présence de l’objet correspondant dans R2. Une exécution verte ne suffit pas. Pour une opération sensible, obtenir une copie récente contenant les lignes concernées.
3. Distinguer les formats. Le fichier `.dump.enc` contient les schémas public et auth ; il demande un SUPABASE_DB_URL à jour. Le secours `-json.tar.gz.enc` contient tout le schéma public (structure, lignes, fonctions, droits, politiques, déclencheurs, vues) et se restaure avec `RESTORE_URL=<base neuve> bash scripts/restaurer-json.sh sauvegarde`. Il ne contient PAS les comptes de connexion (schéma auth) : les membres devraient recréer leur accès. Aucun format ne sauvegarde les fichiers du stockage. Chaque passage restaure la copie dans une base jetable et compare les lignes ; il est rouge si un seul écart apparaît. Sans accès R2, la copie est dans le seau privé « sauvegardes » de Supabase : elle ne protège pas d'une perte du projet Supabase.
4. Télécharger la copie chiffrée dans un répertoire privé temporaire, hors du dépôt. Utiliser une base de restauration isolée, sans envois ni tâches externes, avec les rôles et extensions nécessaires. Vérifier la destination avant toute restauration.

## Restaurer une archive PostgreSQL

Avec le client PostgreSQL 17 ou compatible, définir ARCHIVE comme chemin du fichier .dump.enc et RESTORE_URL comme adresse de la base isolée. OpenSSL demande la phrase de chiffrement au clavier.

```sh
umask 077
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in "${ARCHIVE:?}" -out verification.dump &&
pg_restore --list verification.dump > inventaire.txt &&
pg_restore --exit-on-error --single-transaction --no-owner --no-privileges -d "${RESTORE_URL:?}" verification.dump
```

Un inventaire lisible ne suffit pas. Vérifier les lignes restaurées et les relations. Consigner la date, la version de l’objet et les résultats des contrôles sans données personnelles. Supprimer les fichiers déchiffrés temporaires après vérification selon les règles de conservation.

## Tâche 11

Exécuter `scripts/maintenance/controle-v7.sql` avec le même UUID d’espace sur la source et sur la restauration. Le script ne modifie aucune donnée. Il signale les homonymes, les comptes et lignes associés, les décisions et les clés étrangères directes. Vérifier également les dépendances indirectes, les fichiers et les domaines. Un dossier redak.io seul n’identifie pas un test. Le dossier et le SaaS peuvent être indépendants.

Suspendre le nettoyage en cas d’écart, de cible ambiguë ou de donnée client. Faire valider les identifiants par Jean avant toute suppression. Le retrait d’une application peut détacher des dossiers et la suppression d’un dossier entraîne celle de ses décisions.
