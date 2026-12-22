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
// Le lancement automatique suit le membre qui change de projet, une seule fois
const { avecLancementAuto } = await import("../src/lib/onboardingV1.js");
const refuse = { inspiration: { domaine: "usemirage.io" }, auto: { demande: "t", etat: "projet_a_choisir", refus: "d:usemirage.io", erreur: "x" } };
assert.deepEqual(avecLancementAuto(refuse, { inspiration: { domaine: "yuuna.app" } }).auto, { demande: "t", etat: "attente", refus: "d:usemirage.io" });
assert.equal(avecLancementAuto(refuse, { inspiration: { domaine: "usemirage.io" } }).auto.etat, "projet_a_choisir");
assert.equal(avecLancementAuto({ ...refuse, auto: { demande: "t", etat: "fini" } }, { idea: "autre" }).auto, undefined);
assert.equal(avecLancementAuto({}, { idea: "a" }).auto, undefined);
assert.equal(etatProjet({ ...base, app: { statut: "erreur" }, job: { statut: "arrete" }, auto: { etat: "projet_a_choisir", refus: "d:x", erreur: "non" } }).action.cible.module, "explorer");
// Trois niveaux : une version simplifiée n'est vendable que si on sait dire ce qui sera livré
const { lireVerdict, texteAdaptation } = await import("../supabase/functions/_shared/faisabilite-regles.mjs");
assert.equal(lireVerdict({ niveau: "peut-être" }), null); assert.equal(lireVerdict(null), null);
assert.deepEqual(lireVerdict({ niveau: "constructible", raison: "x", adaptation: "y" }), { niveau: "constructible", raison: "", adaptation: "" });
assert.equal(lireVerdict({ niveau: "adaptable", raison: "poste seul", adaptation: "" }).niveau, "non_constructible");
const ad = lireVerdict({ niveau: "adaptable", raison: "publie seul.", adaptation: "Écrit et planifie les publications, à copier soi-même." });
assert.equal(ad.niveau, "adaptable"); assert.match(texteAdaptation({ ...ad, nom: "Toto" }), /Toto \(publie seul\)\. .*version simplifiée.*Écrit et planifie/);
const { scoreOpportunite } = await import("../supabase/functions/_shared/opportunite.mjs");
const note = (niveau) => scoreOpportunite({ fiche: { revenu_30j: 5000 }, famille: "gestion", niveau }).axes.find((a) => a.id === "faisabilite").note;
assert.ok(note("non_constructible") < 20 && note("adaptable") <= 55 && note(null) > 80);
// Construction avec l'IA du membre : aucun lancement automatique, et retour possible à Bingoo
const pre = { inspiration: { domaine: "a.fr" }, auto: { demande: "t", etat: "attente" } };
assert.equal(avecLancementAuto(pre, { inspiration: { domaine: "a.fr" }, mode: "ia" }).auto.etat, "stop");
assert.equal(avecLancementAuto({ ...pre, mode: "ia", auto: { demande: "t", etat: "stop" } }, { inspiration: { domaine: "a.fr" } }).auto.etat, "attente");
assert.equal(avecLancementAuto({ ...pre, auto: { demande: "t", etat: "stop" } }, { inspiration: { domaine: "a.fr" } }).auto.etat, "stop");
const { lireCarteSaas, normaliserBrouillon } = await import("../src/lib/onboardingV1.js");
const insp = { domaine: "b.fr", nom: "B", revenu_30j: null, preuve: "inconnu", verifie_at: "2026-12-22" };
assert.equal(lireCarteSaas(insp).revenu_30j, 0); assert.equal(lireCarteSaas({ ...insp, preuve: "comptes" }), null);
assert.equal(normaliserBrouillon({ inspiration: insp, mode: "ia" }).mode, "ia"); assert.equal(normaliserBrouillon({ mode: "x" }).mode, undefined);
