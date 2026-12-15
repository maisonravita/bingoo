# Chat du Studio et décisions personnelles v1

Le chat envoie une commande explicite à la fois. Le membre est identifié par la session. Le projet est l’identifiant de l’application ouverte. Le carnet général ne sert jamais de repli.

- Pour confirmer, remplacer, relire ou demander de l’aide, envoyer POST a/chat avec workspace_id, project_key égal à app.id, memory_only à true et messages contenant uniquement le message courant de rôle user. Une commande inconnue doit échouer sans appeler de modèle.
- Pour demander une construction fondée sur les décisions, envoyer POST r/saas-app-plan avec workspace_id, app_id et demande. Afficher les étapes et attendre le clic sur Construire ce plan. Ne pas joindre d’image ou de contexte local aux décisions.
- À la validation, conserver le format numéroté de r/saas-app-modifier. Un changement de valeur rend le plan caduc. HTTP 409 invite à redemander le plan. Aucun nouvel essai automatique.

Les requêtes du carnet sont ordonnées pour qu’une relecture ne dépasse pas un enregistrement. Les décisions actives sont privées. L’aperçu accepte un à six réglages pris en charge (prix affiché, couleur et police). Les autres demandes suivent le parcours Studio existant.
