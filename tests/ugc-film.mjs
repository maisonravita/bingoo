import assert from "node:assert/strict";
import { alignerMots, choisirDemos, lignes, momentGeste, pageFilm, rythme, tempsPlans } from "../scripts/ugc-film.mjs";
import { accord, defautsScript, rangerDemos, relierScript } from "../supabase/functions/_shared/script-ugc.mjs";
import { consolider } from "../supabase/functions/_shared/consolider.mjs";
import { readFileSync } from "node:fs";
import { juger } from "../scripts/ugc-controle.mjs"; import { bornes, parole } from "../scripts/ugc-plans.mjs"; import { voixPour } from "../supabase/functions/_shared/presentateur.mjs";

assert.deepEqual(bornes("11-21 s"), [11, 21]); assert.deepEqual(parole("silence_start: 4.0\nsilence_end: 5.0\nsilence_start: 9.8\n", 10), [[0, 4], [5, 9.8]]);
// Voix : chaque mot du script reçoit l'heure entendue ; « 12 » dit « douze » se place entre ses voisins, un mot mal entendu ne décale pas la suite
const dits = "un devis oublié c'est un client perdu dès douze euros essaie Suie".split(" ").map((mot, i) => ({ mot, debut: i * 0.4 + (i > 6 ? 1.2 : 0), fin: i * 0.4 + 0.3 + (i > 6 ? 1.2 : 0) }));
const v = alignerMots("Un devis oublié, c'est un client perdu. Dès 12 euros, essaie Suie !", dits); assert.equal(v.mots.length, 13 - 1); assert.ok(v.fidelite > 0.9 && v.fidelite < 1); assert.ok(v.mots.every((m, i) => m.fin > m.debut && (!i || m.debut >= v.mots[i - 1].debut)), JSON.stringify(v.mots)); assert.equal(v.mots.at(-1).debut, dits.at(-1).debut);
// Silences raccourcis : la vidéo est plus courte, l'heure montée et l'heure d'origine se répondent
const R = rythme(v.mots, 9); assert.ok(R.garder.length === 2 && R.total < 9 - 0.8); for (const t of [0.5, 2.2, 4.5]) assert.ok(Math.abs(R.depuis(R.vers(t)) - t) < 0.02, String(t));
const L = lignes(v.mots); assert.equal(L.flatMap((l) => l.mots).length, v.mots.length, "aucun mot perdu"); assert.ok(L.every((l, i) => l.fin > l.debut && (!i || l.debut >= L[i - 1].fin - 1e-9) && l.mots.map((m) => m.mot).join(" ").length <= 24));

// Suie, 25 déc. 2026 : la phrase choisit son geste, jamais un autre
const demos = [{ n: 1, ecran: "devis", titre: "Devis et factures", geste: "Nouveau devis", sur: "", avant: "", apres: "Nouveau devis · Client" }, { n: 2, ecran: "rappels", titre: "Rappels annuels", geste: "Relancer", sur: "Pierre Vidal", avant: "3 foyers à relancer · Relancer", apres: "2 foyers à relancer · 1 rappel envoyé" }, { n: 3, ecran: "espace", titre: "Mon espace ramonage", client: true, geste: "Accepter le devis", sur: "", avant: "Envoyé", apres: "Accepté · Devis accepté, merci." }, { n: 4, ecran: "devis", titre: "Devis et factures", geste: "Acceptés 2", onglet: true, avant: "Tout", apres: "D-2026-041" }];
assert.ok(accord(demos[2], "Ton client lit et touche Accepter le devis.") > accord(demos[3], "Ton client lit et touche Accepter le devis.")); assert.ok(accord(demos[1], "Tu touches Relancer, le rappel part.") >= 5); assert.equal(accord(demos[0], "Essaie Suie, lien en bio."), 0);
const plans = [{ a_dire: "Combien de clients as-tu oubliés cette année ?", demo: null }, { a_dire: "Dans Suie, tu touches Relancer : le rappel part, et le foyer passe en relancé.", demo: 2 }, { a_dire: "Le tien sera à jour chaque matin, sans cahier ni tableau à recopier le soir.", demo: null }, { a_dire: "Dès 12 euros par mois. Essaie Suie, lien en bio.", demo: null }];
const bon = relierScript({ titre: "x", legende: "Essaie Suie.", plans }, demos); assert.equal(bon.plans[1].demo.geste, "Relancer"); assert.equal(bon.texte_complet, plans.map((p) => p.a_dire).join(" "));
const regle = { nom: "Suie", demos, formules: [{ prix: 12 }] }; assert.deepEqual(defautsScript(bon, regle), []); assert.equal(choisirDemos(bon.plans, demos, {})[1].n, 2);
const mal = (f, re, o = {}) => { const s = structuredClone(bon); f(s); assert.ok(defautsScript(relierScript(s, demos), { ...regle, ...o }).some((x) => re.test(x)), `${re} : ${defautsScript(relierScript(s, demos), { ...regle, ...o }).join(" | ")}`); };
mal((s) => { s.plans[1].demo = { n: 1 }; }, /ne raconte pas/); mal((s) => { s.plans[1].demo = null; }, /aucun plan ne cite/); mal((s) => { s.plans[0].a_dire = "Ton client de l'an dernier, est-ce que tu l'as vraiment bien rappelé cette année ?"; }, /accroche/); mal((s) => { s.plans[3].a_dire = "Dès 9 euros par mois. Essaie Suie, lien en bio."; }, /9 €/); mal((s) => { s.plans[3].a_dire = "Moi, je suis passé à Suie, lien en bio."; }, /comme un client/); mal((s) => { s.plans[3].a_dire = "Voilà, c'est tout pour aujourd'hui."; }, /nommer Suie/);
mal(() => {}, /autre vidéo montre déjà/, { deja: [bon] }); mal(() => {}, /répète/, { deja: [bon] });
assert.ok(rangerDemos(demos)[0].n === 3 && rangerDemos(demos).at(-1).n === 4 || rangerDemos(demos).at(-1).n === 1);
// Un ancien script (sans numéro) est rapproché par ses mots, seulement s'il nommait un écran
assert.equal(choisirDemos([{ a_dire: "Bonjour" }, { a_dire: "J'appuie, le rappel part.", a_montrer: "écran Rappels annuels de Suie" }], demos, { ecrans: [{ titre: "Rappels annuels" }] })[1]?.n, 2);

// Temps : le doigt touche quand la voix nomme le geste
const M = alignerMots(bon.texte_complet, bon.texte_complet.split(" ").map((mot, i) => ({ mot, debut: i * 0.3, fin: i * 0.3 + 0.25 }))).mots, T = tempsPlans(bon.plans, M), g = momentGeste(demos[1], T[1]), dit = T[1].mots.find((m) => /Relancer/.test(m.mot)).debut; assert.ok(Math.abs(g - dit) < 0.7 && g > T[1].debut && g < T[1].fin, `${g} ${dit}`);
const spec = { nom: "Suie </script>", slogan: "a", formules: [{ prix: 12 }], design: { couleurs: { primary: "#96460F" } } }, html = pageFilm({ spec, total: 9, lignes: [], plans: [], shots: [], coupes: [], face: {}, cta: 5 }); assert.ok(html.includes("#96460F") && html.includes("Présentateur généré par IA") && html.includes("Dès 12 €/mois") && !html.includes("Suie </script>"));

// Contrôle : une vidéo saine passe ; chaque défaut connu est arrêté, avec la bonne suite (réparer, refaire)
const f = { l: 1080, h: 1920, codec: "h264", pix: "yuv420p", son: "aac", ips: 30, duree: 17, volume: -14.2, noir: 0, fige: 0 }, P = T.map((t, i) => ({ debut: t.debut, fin: t.fin, demo: i === 1 ? demos[1] : null })), base = { f, script: bon, spec: { nom: "Suie", couleur: "#96460F" }, plans: P, shots: [{ n: 2, change: { x: 0 }, neuf: ["1 rappel envoyé"] }], rates: [], sousTitres: [{ g: 100, d: 900 }], lignes: lignes(M), fidelite: 0.97, cta: 12, total: 17 };
assert.deepEqual(juger(base).defauts, []); const def = (x) => juger({ ...base, ...x });
assert.ok(def({ f: { ...f, l: 720 } }).defauts[0].action === "technique"); assert.ok(def({ fidelite: 0.5 }).refaire); assert.ok(def({ sousTitres: [{ g: -40, d: 1100 }] }).defauts.length); assert.deepEqual(def({ shots: [{ n: 2, change: null, neuf: [] }] }).remplacer, [2]); assert.ok(def({ plans: P.map((p) => ({ ...p, demo: null })) }).refaire); assert.ok(def({ script: { ...bon, texte_complet: bon.texte_complet + " Moi, c'est douze euros." } }).refaire);
assert.equal(voixPour([{ name: "Tanguy - Balanced", gender: "male" }, { name: "Loïc - Dynamic", gender: "male" }, { name: "Solange", gender: "female" }], "male").name, "Loïc - Dynamic"); assert.equal(voixPour([{ name: "Zoé", gender: "female" }], "male").name, "Zoé");
const { TENUES, promptTenue, tenueMetier } = await import("../supabase/functions/_shared/presentateur.mjs"), { QUI } = await import("../supabase/functions/_shared/cibles-metier.mjs"); for (const g of QUI) assert.ok(TENUES[g.id] && promptTenue(g.id).length <= 1000, g.id + " a sa tenue");
assert.equal(tenueMetier('{"etat":"pret","id":"abcdef0123456789abcd"}', { id: "batiment" }).id, "tenue:abcdef0123456789abcd"); for (const v of ["", "pas du json", '{"etat":"en_cours","id":"abcdef0123456789abcd"}', '{"etat":"echec"}']) assert.equal(tenueMetier(v, { id: "batiment" }), null);
console.log("ugc-film : ok");
// La mention légale n'est pas une fonction promise (Nonoon, 26 déc. 2026) ; une vraie promesse d'IA reste arrêtée
{ const n = consolider(JSON.parse(readFileSync(new URL("../scripts/qualite/references/nonoon.json", import.meta.url)))).spec, promesse = (legende) => juger({ ...base, spec: { ...n, couleur: "#0A6E56" }, script: { ...bon, accroche: "", texte_complet: "", legende } }).controles.find((c) => /promesse/.test(c.nom)).ok;
  assert.equal(promesse("Essaie Nonoon, lien en bio. Présentateur généré par IA."), true); assert.equal(promesse("Nonoon écrit tes devis par IA. Présentateur généré par IA."), false); }
