# Contrat : missions Mingoo v2 et compteur IA (pour les écrans D4, D5 et D9)

Toutes les routes : `POST https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/v/<route>`,
en-tête `Authorization: Bearer <jeton de session Supabase>`, corps JSON. Erreur : statut HTTP + `{ "error": "message à afficher" }`.

## Lire les missions (écran D4)

Lecture directe, sans fonction : la table est protégée, un membre ne voit que les missions de ses espaces.

```js
const { data } = await supabase.from("mingoo_missions_v2")
  .select("id, kind, objective, state, steps_done, spent_eur, max_eur, max_steps, ends_at, journal, results, simulated, created_at, updated_at")
  .eq("workspace_id", ws.id).neq("state", "proposee").order("created_at", { ascending: false });
```

| Champ | Sens |
| --- | --- |
| `kind` | `fournisseurs`, `opportunites`, `publicites`, `radar` ou `espion` |
| `state` | `active` (en cours), `pause`, `terminee`, `arretee`, `echec` |
| `journal` | `[{ at, step, ok, text }]`, le plus récent en dernier : afficher `text` tel quel |
| `results.fournisseurs` | `[{ nom, pays, site, source, moq, prix_unitaire, delai_jours, contact, score }]` — `source` toujours affichée en lien |
| `results.opportunites` | `[{ titre, pourquoi, source, investissement, delai_semaines, score }]` |
| `results.pubs` | `[{ accroche, texte, visuel, audience, appel }]` |
| `results.demandes` | demandes de devis, voir D5 |
| `simulated` | `true` : afficher un bandeau « Simulation — données fictives » ; ne jamais le cacher |

Boutons pause, reprendre, arrêter : `POST /v/commande` avec `{ workspace_id, text: "Pause mission" }`
(ou `"Reprendre mission"`, `"Arrêter mission"`). Réponse `{ reply }` à afficher. Ces commandes agissent sur la mission la plus récente.

Lancer une mission depuis un écran : `POST /v/commande` avec `{ workspace_id, text: "Mission fournisseurs : …" }`,
afficher `reply` (il contient le code), puis `{ text: "Confirmer mission CODE" }` quand le membre confirme.

## Valider les demandes de devis (écran D5)

`POST /v/demande` avec `{ workspace_id, mission_id, index, action, objet?, message? }`

| `action` | Effet |
| --- | --- |
| `modifier` | remplace `objet` et/ou `message` ; la demande repasse « à valider » |
| `valider` | statut `validee` (l'envoi par la boîte mail connectée arrive avec le lot C6) |
| `refuser` | statut `refusee` |

Réponse : `{ demandes: [{ fournisseur, contact, langue, objet, message, statut }] }`, `statut` ∈ `a_valider`, `validee`, `refusee`, `envoyee`.
Une demande `envoyee` ne peut plus changer (erreur 400). **Rien n'est envoyé par cette route.**

## Compteur du mois (écran D9)

`POST /v/compteur` avec `{ workspace_id }` →

```json
{
  "offre": "biz", "enveloppe_eur": 11.6, "depense_eur": 3.42, "recharges_eur": 0, "utilise_pct": 29, "repart_le": "2027-01-01",
  "missions": { "comprises": true, "plafond_par_mission_eur": 2.32, "duree_max_heures": 168, "actives_max": 5,
                "actives": 1, "en_pause": 0, "terminees_ce_mois": 2, "cout_ce_mois_eur": 0.81 }
}
```

`missions.comprises = false` (offre gratuite) : afficher « Les missions font partie des offres payantes » et un lien vers Abonnement.
À 80 % puis 100 % de `utilise_pct`, le serveur ralentit puis met les tâches en pause : le compteur doit le montrer avant que le membre ne le découvre.

## Plafonds (un seul barème)

Tout découle de l'enveloppe IA du mois de l'espace (`PLANS[offre].ai` ou réglage propre à l'espace), déjà appliquée à chaque appel IA.
Une mission : au plus 1/5 de l'enveloppe (entre 0,50 € et 5 €), 48 h à 7 jours, 1 à 10 missions en même temps selon l'offre.
Une étape qui ferait dépasser le plafond n'est jamais commencée. Enveloppe du mois atteinte : la mission passe en pause, sans échec.

## Nouvel Explorer (écran D6)

`POST /v/explorer` avec `{ workspace_id, type, q, budget?, lieu? }`, `type` ∈ `idees`, `marches`, `fournisseurs`, `tendances` →

```json
{ "type": "idees", "q": "commerce local Lyon",
  "resultats": [ { "titre": "...", "pourquoi": "...", "investissement_eur": 1500, "delai_semaines": 4, "source": "https://..." } ],
  "reussites": [ { "nom": "...", "domaine": "...", "categorie": "...", "revenu_30j": 5510, "croissance_30j": "12%", "source": "https://trustmrr.com/..." } ],
  "actualise_le": "2026-12-12T20:00:00Z", "depuis_cache": false, "simule": false, "message": null }
```

Champs de `resultats` selon le type : `idees` (titre, pourquoi, investissement_eur, delai_semaines), `marches` (marche, signal, tendance, acteurs),
`fournisseurs` (nom, pays, site, moq, prix_unitaire, delai_jours, contact), `tendances` (tendance, signal, depuis). Toujours `source` : l'afficher en lien.
`reussites` : entreprises aux revenus vérifiés (TrustMRR), pour `idees` et `marches` seulement ; `revenu_30j` est en dollars.
`message` non nul : l'afficher (offre gratuite, IA indisponible avec la date des anciens résultats, aucun résultat vérifiable).
Limite : 30 recherches par jour et par espace (ajustée selon l'offre), une recherche identique est resservie depuis le cache 7 jours.

## Radar, Espion et bilan du matin (lot C5)

- `results.signaux` (missions `radar`) : `[{ id, title, company, why, url, score, deadline, note }]`, `note` sur 100, déjà triés.
- `results.veille` (missions `espion`) : `{ changements: [{ nom, url, quand, resume }], pubs: [{ marque, accroche, plateforme, depuis, lien }] }`.
- Bilan du matin : e-mail à 8 h 05 (Paris) quand une mission a avancé depuis la veille. Désactivation : le membre écrit « Bilan du matin : non »
  (réglage `workspaces.profile.bilan_missions`), ou un interrupteur dans Réglages qui envoie ce même texte à `/v/commande`.

## Connecteurs (écran D8) et envoi des devis validés (lot C6)

`POST /v/connecteurs` avec `{ workspace_id }` → `{ connecteurs: [{ id, nom, categorie, statut, mingoo, blocage?, connecte, detail }] }`.
- `statut` : `disponible` (code en place et testé) ou `bientot` ; pour `bientot`, afficher `blocage` (la vraie raison, ex. validation Meta).
- `connecte` : l'espace l'utilise déjà ; `detail` : adresse de la boîte connectée, ou « Déconnecté : reconnecte ta boîte ».
- Connexion Gmail / Outlook : routes existantes (`oauth.ts`, `googleUrl`, `microsoftUrl`) ; rien de nouveau à appeler.

`POST /v/envoyer` avec `{ workspace_id, mission_id, index }` → `{ envoyee: true, a, at }`.
- Seulement pour une demande au statut `validee` (sinon 400) ; elle part de la boîte du membre (Gmail, Outlook ou SMTP), jamais de Bingoo!.
- Pas de boîte connectée : 400 avec le message à afficher et un lien vers Connecteurs. Fournisseur sans e-mail : 400, proposer de copier le message.
- Deux clics ne font jamais deux e-mails (409 « déjà en cours d'envoi ») ; 10 envois de devis par jour et par espace au plus.
- Après envoi, la demande passe en `envoyee` avec `envoyee_at`.

Missions radar et espion : une première étape `collecter` met à jour les données de l'espace (Radar : sources publiques, aucune IA payante ;
Espion : contrôle des 5 sites suivis). Elle peut durer près d'une minute : afficher « Collecte en cours » tant que `journal` n'a pas d'étape `collecter`.

## Mingoo Ads (écran D7, lot C7)

- Analyse : la mission `publicites` lit d'abord la bibliothèque publicitaire officielle de Meta (si la clé `META_ADS_TOKEN` est posée) :
  `results.pubs_vues` contient alors `depuis`, `fin`, `portee` réels. La recherche web ne complète que s'il y a moins de 3 pubs officielles.
- Création : `results.pubs` = `[{ accroche, texte, visuel, audience, appel }]`, 3 pubs originales.
- Export : `POST /v/export-pubs` avec `{ workspace_id, mission_id, lien? }` → `{ fichier, csv, avertissements }`.
  Proposer `csv` en téléchargement sous le nom `fichier` et afficher `avertissements` AVANT (titre trop long, lien manquant, simulation).
  Colonnes : `Campaign Name, Ad Set Name, Ad Name, Body, Title, Link Description, Link, Call to Action` — à importer via
  Gestionnaire de publicités → Importer/Exporter → Importer des publicités en masse. Objectif, budget, audience et visuels se règlent
  dans le Gestionnaire : rien n'est diffusé par Bingoo!. Les noms de colonnes sont à vérifier une fois avec le modèle officiel de Meta.
