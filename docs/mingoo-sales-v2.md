# Sales v2

Les deux chats authentifiés reconnaissent « Enregistrer devis pour NOM | OFFRE | 2 », « PDF devis MS-… » et « Valider devis MS-… CODE ». Seule une commande directe peut écrire. Le modèle garde Sales v1 en lecture seule. Pas de validation par régénération, fichier ou page importée.

Le premier enregistrement crée un brouillon CRM à une ligne. Une même offre au même tarif et à la même quantité pour le même prospect est réutilisée le même jour UTC. Le PDF utilise les données courantes de facturation et le prix figé du brouillon. Un lien privé signé est valable dix minutes. Le dernier aperçu de chaque membre remplace le précédent pour ce devis.

Une validation est consommée une seule fois et liée à l’espace, au membre, au destinataire, au texte et aux octets du PDF. Toute modification exige un nouvel aperçu. Elle autorise uniquement la remise manuelle du document relu. Aucun appel de messagerie, aucune marque d’envoi, aucune relance automatique.