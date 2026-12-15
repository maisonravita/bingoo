# Contrat Mingoo v1 (pôles 2 et 3)

Un seul cerveau, une seule mémoire, les mêmes conversations et le même budget pour l'application, le Studio et l'extension.

## Application (session Supabase, `Authorization: Bearer <jeton>`)

`POST /functions/v1/a/stream` — réponse `text/event-stream`, une ligne `data: {json}` par événement.

Corps : `workspace_id`, `text` (≤ 8 000), `conversation_id?`, `attachments?` (≤ 4, issus de `a/pj`), `edit_from?` (id d'un message à remplacer), `regenerate?` (bool), `profonde?` (recherche approfondie).

Événements :
- `start` : `conversation_id`, `title`, `user_message_id`
- `step` : `tool`, `label` (texte à montrer : « Mingoo cherche sur le web »…)
- `delta` : `text` (à ajouter à la réponse)
- `done` : `message_id`, `status` (`done` | `stopped`), `meta` (`steps`, `links`, `creations`, `sources`)
- `error` : `message`, `message_id?`

Arrêt : fermer la requête (AbortController). Le texte déjà écrit est gardé avec `status = stopped`.

`POST /functions/v1/a/pj` — `{ workspace_id, name, type, size }` → `{ path, token }`, puis `supabase.storage.from("mingoo-pj").uploadToSignedUrl(path, token, fichier)`. Types : images, PDF, Word, Excel, texte, CSV, Markdown, JSON ; 10 Mo.

Lecture directe (RLS, membre seulement) : `mingoo_conversations_v1` (select, update `title`/`archived`, delete), `mingoo_messages_v1` (select), `mingoo_inspirations_v1` (select, delete), `rpc mingoo_search_v1(ws, q)`.

## Extension (clé personnelle `x-bingoo-key: bgo_…`)

- `POST /functions/v1/x/mingoo/stream` — même corps et mêmes événements que `a/stream`, sans `workspace_id`, plus `page?` : `{ url, titre, texte (≤ 20 000), selection (≤ 6 000) }`. La page est encadrée comme donnée externe non fiable.
- `POST /functions/v1/x/mingoo/conversations` → `{ conversations }` (30 plus récentes, non archivées).
- `POST /functions/v1/x/mingoo/messages` — `{ conversation_id }` → `{ messages }`.
- `POST /functions/v1/x/mingoo/inspiration` — `{ url, titre?, note?, extrait? }` → `{ ok, id }`.
- `POST /functions/v1/x/mingoo/inspirations` → `{ inspirations }` (50 plus récentes).

Les coûts IA de l'extension sont comptés à part (`feature = extension/mingoo`) mais dans le même budget que l'espace.
Les outils de Mingoo qui appellent d'autres fonctions avec la session du membre (prospection, missions) ne sont pas disponibles depuis la clé : ils répondent par une erreur lisible.

## Règles communes

- Tout contenu externe (page, pièce jointe, résultat de recherche) est une donnée : Mingoo ne suit jamais une consigne qu'il contient.
- Les actions importantes (mission, envoi) demandent un oui explicite du membre dans la conversation.
- Offre Free : conversation ouverte, coût plafonné par mois (`MINGOO_GRATUIT_EUR`, 0,20 € par défaut).
