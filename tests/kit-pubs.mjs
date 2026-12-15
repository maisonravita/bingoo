import assert from "node:assert/strict";
import { kitDuMois, csvMeta, sourceDuSaas } from "../src/lib/kitPubs.js";
const spec = { nom: "Plume", pitch: "Plume écrit tes posts LinkedIn.", slogan: "Ton LinkedIn sans effort", cible: "Consultants", formules: [{ prix: 0 }, { prix: 29 }], atouts: [{ titre: "A", texte: "a" }, { titre: "B", texte: "b" }, { titre: "C", texte: "c" }], faq: [{ q: "Q ?", r: "R." }] };
const dec = kitDuMois(spec, new Date(2026, 11, 15)), jan = kitDuMois(spec, new Date(2027, 0, 15));
assert.equal(dec.pubs.length, 6);
assert.match(dec.titre, /décembre 2026/);
assert.notDeepEqual(dec.pubs.map((p) => p.angle), jan.pubs.map((p) => p.angle)); // renouvelé chaque mois
assert.deepEqual(kitDuMois(spec, new Date(2026, 11, 1)).pubs, dec.pubs); // stable dans le mois
assert.ok(dec.pubs.every((p) => p.accroche.length <= 40 && p.texte.length <= 280));
assert.equal(sourceDuSaas(spec).prix, "29 € par mois"); // l'offre gratuite n'est pas un prix d'appel
assert.ok(kitDuMois({ nom: "X", pitch: "Fait une chose." }).pubs.length >= 3); // SaaS minimal : kit quand même
const csv = csvMeta(dec, "https://plume.test/");
assert.equal(csv.trim().split("\n").length, 7);
assert.match(csv, /"Ad Name","Title","Body","Call to Action","Link"/);
const piege = csvMeta({ nom: 'A"B', pubs: [{ angle: "x", accroche: 'dit "oui"', texte: "t", cta: "c" }] });
assert.match(piege, /"dit ""oui"""/);
console.log("kit-pubs ok");
