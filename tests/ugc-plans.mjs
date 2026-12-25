import assert from "node:assert/strict";
import { bornes, segmentsEcrans, ongletDit } from "../scripts/ugc-plans.mjs";

assert.deepEqual(bornes("11-21 s"), [11, 21]);
assert.deepEqual(bornes("0–3 s"), [0, 3]);
assert.equal(bornes("début"), null);

// Le script réel de Temera (21 déc.) : deux plans montrent des écrans du SaaS, les autres le visage
const spec = { nom: "Temera", ecrans: [{ id: "accueil", titre: "Opportunités du jour" }, { id: "brouillon", titre: "Brouillon de réponse" }, { id: "pub_audit", titre: "Rapport gratuit", public: true }] };
const plans = [
  { temps: "0-3 s", a_montrer: "Visage face caméra, le soir, à son bureau." },
  { temps: "3-11 s", a_montrer: "Puis capture d'écran d'un ordinateur avec plusieurs onglets Reddit ouverts." },
  { temps: "11-21 s", a_montrer: "Enregistrement d'écran de l'écran « Opportunités du jour » : liste des discussions classées." },
  { temps: "21-30 s", a_montrer: "Écran « Brouillon de réponse » : discussion d'origine, règles du subreddit, brouillon." },
  { temps: "30-36 s", a_montrer: "Retour face caméra, ton détendu." },
  { temps: "36-38 s", a_montrer: "Face caméra, il pointe vers le haut de l'écran. Texte à l'écran : « Temera · lien en bio »." },
];
// Vidéo rendue plus courte que prévu (34,2 s au lieu de 38) : les temps sont recalés
const s = segmentsEcrans(plans, spec, 34.2);
assert.deepEqual(s.map((x) => x.ecran), ["accueil", "brouillon"]);
assert.equal(s[0].debut, 9.9); assert.equal(s[1].fin, 27);
// Les onglets Reddit (capture d'un autre site) ne sont jamais remplacés par un écran du SaaS
assert.ok(!s.some((x) => x.debut < 9));
// « l'écran de Temera » sans titre : premier écran du SaaS
assert.equal(segmentsEcrans([{ temps: "0-5 s", a_montrer: "Enregistrement de l'écran de Temera" }], spec, 5)[0].ecran, "accueil");
// Pas d'écran : pas de segment
assert.deepEqual(segmentsEcrans(plans, { nom: "X", ecrans: [] }, 30), []);
console.log("ugc-plans : ok");
{ const { calerSegments, parole, sousTitres } = await import("../scripts/ugc-plans.mjs"), a = (await import("node:assert/strict")).default;
  const voix = parole("silence_start: 4.0\nsilence_end: 5.0\nsilence_start: 9.8\n", 10); a.deepEqual(voix, [[0, 4], [5, 9.8]]);
  const texte = "J'ai perdu un mariage à cause d'une relance. Maintenant, Déclic relance mes clients tout seul ! Essaie gratuitement.", st = sousTitres(texte, voix); a.equal(st.map((x) => x.texte).join(" ").replace(/\u00a0/g, " "), texte, "aucun mot perdu"); a.ok(st.every((x, i) => x.fin > x.debut && x.texte.length <= 32 && (!i || x.debut >= st[i - 1].debut)), JSON.stringify(st)); a.ok(st.at(-1).fin <= 10.2);
  const spec = { nom: "Déclic", ecrans: [{ id: "devis", titre: "Devis" }] }, segs = calerSegments([{ temps: "0-3 s", a_dire: "Bonjour à tous mes amis.", a_montrer: "visage" }, { temps: "3-6 s", a_dire: "Je relance mes devis ici.", a_montrer: "l'écran Devis" }], spec, 10, [[0, 10]]); a.equal(segs.length, 1); a.ok(segs[0].debut > 4 && segs[0].debut < 6 && segs[0].fin > 9.5, JSON.stringify(segs)); console.log("sous-titres : ok"); }

assert.equal(ongletDit(["Devis", "Factures", "Tout", "Acceptés 1"], "Le client accepte. Je clique, la facture d'acompte est prête."), 1);
assert.equal(ongletDit(["Devis", "Factures", "Tout", "Acceptés 1"], "Ils touchent Accepter. Chez toi, le devis passe en accepté."), 3);
assert.equal(ongletDit(["Tout", "Acceptés 1"], "Je relance avant mon café."), -1);
assert.equal(segmentsEcrans([{ temps: "0-5 s", a_montrer: "Visage. Texte à l'écran : « Mes clients ne créeront jamais de compte. »" }], { nom: "Déclic", ecrans: [{ id: "clients", titre: "Clients" }] }, 5).length, 0);
