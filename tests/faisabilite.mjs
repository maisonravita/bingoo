import assert from "node:assert/strict";
import { cleProjet, refusProjet, decisionReprise, messagesReprise } from "../supabase/functions/_shared/faisabilite-regles.mjs";
import { etatProjet } from "../supabase/functions/_shared/etape-projet.mjs";
assert.equal(cleProjet({}), null);
assert.equal(cleProjet({ inspiration: { domaine: " UseMirage.io " }, idea: "x" }), "d:usemirage.io");
assert.equal(cleProjet({ idea: " Un  outil de RÉSERVATION " }), "i:un outil de réservation");
assert.match(refusProjet({ nom: "Rankhog", raison: "publie seul sur Reddit." }, true), /Rankhog : publie seul sur Reddit\. .*rien n'a été débité/);
// 2 reprises automatiques, puis alerte une seule fois, puis reprise seulement à la demande
assert.deepEqual([0, 1, 2].map((r) => decisionReprise({ reprises: r })), ["reprendre", "reprendre", "alerter"]);
assert.equal(decisionReprise({ reprises: 2, alerte: true }), "attendre");
assert.equal(decisionReprise({ reprises: 5, alerte: true, demandee: true }), "reprendre");
// Un outil en attente n'est jamais séparé de sa réponse ; deux messages « user » ne se suivent jamais
const outil = [{ role: "user", content: "a" }, { role: "assistant", content: [{ type: "tool_use", id: "1" }] }];
assert.deepEqual(messagesReprise(outil, "x"), outil);
const apres = messagesReprise([...outil, { role: "user", content: [{ type: "tool_result", tool_use_id: "1", content: "ok" }] }], "écran vide");
assert.equal(apres.length, 3); assert.equal(apres[2].content[0].type, "tool_result"); assert.match(apres[2].content[1].text, /écran vide/);
assert.equal(messagesReprise([{ role: "assistant", content: [{ type: "text", text: "fini" }] }], "").at(-1).role, "user");
const base = { regime: "build", projet: true, inspiration: "X", nomProjet: "Y", analyse: null, conception: { source: "ia" }, job: null, app: null, plan_valide: false, videos: 0 };
assert.equal(etatProjet({ ...base, auto: { etat: "projet_a_choisir", refus: "d:x", erreur: "non" } }).action.cible.module, "explorer");
assert.equal(etatProjet({ ...base, job: { statut: "erreur", reprise: "auto" } }).action.enCours, true);
assert.match(etatProjet({ ...base, job: { statut: "erreur", reprise: "equipe" } }).action.titre, /équipe/);
console.log("faisabilité et reprises : ok");
