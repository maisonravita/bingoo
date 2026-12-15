# Tâche 10 — Revue des anciennes PR

Base vérifiée sur main au commit c9db64b. Les six PR sont ouvertes. Aucune branche distante à supprimer. Jean garde la décision de fusion.

| PR et révision relue | Décision proposée | Justification |
|---|---|---|
| #170 a23d0e4 | Fermer après intégration du correctif V7 | Transferts isolés par espace, utilisateur, destination et identifiant dans sessionStorage. Reprise des tests Studio et du parcours Explorer vers le Bureau. La recherche rapide et Business Lens utilisent aussi ce mécanisme. |
| #20 ce48506 | Fermer après intégration du correctif V7 | Reprise ciblée de api/saas.js. Les refus 401/403 déclenchent un repli sur les exemples publics. Les tarifs et la vérification de quota de cette branche précèdent les règles V7 de #191 et sont exclus. |
| #21 6c3d856 | Fermer | Les fonctions servicesDuTexte et brouillonSiteSansIA de idee.ts traitent déjà prix et précisions. Idee.jsx alimente le vrai gabarit. Les quatre exemples de la PR ne sont pas certifiés à l’identique. |
| #85 67b3c40 | Fermer | Les consignes de hiérarchie sont dans gen-regles.ts et contrôlées dans scripts/test.mjs. |
| #87 5e0c6e2 | Fermer | Le choix du modèle par métier et le cas Onde sont déjà couverts par site-modeles-liste.ts et scripts/test.mjs. |
| #19 62eeffa | Garder ouverte pour correction avant validation | GitHub accepte la fusion technique. Toutefois app-build.ts initialise couverture avec base, ajoutes et non_couvert. La PR remplace cet objet par un audit lexical dont la structure diffère. Revelation.jsx perdrait les manques signalés. Conserver couverture, isoler cet audit dans un champ distinct et tester la restitution des manques avant décision. |

Après changement d'une révision ou de main, réexaminer la différence avant fermeture. Ne pas fusionner directement les cinq branches en conflit.
