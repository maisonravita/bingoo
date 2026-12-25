// Accueillir 10, 50 ou 100 clients le même jour sans jamais encaisser ce que Bingoo ne peut pas livrer ni payer.
import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { delaiMinutes, lignesNettes, NET_VENTE, peutVendre, placesRestantes, simultaneesPour, texteAttente, texteDelai } from "../supabase/functions/_shared/capacite.mjs"; import { VIDEOS_CLIENT_USD } from "../supabase/functions/_shared/acces-build.mjs";
const coutIA = 1.5, cout = coutIA + VIDEOS_CLIENT_USD * 0.94, budget = { base: 10, global: 250, part: 0.25, caisse: 0, plafond: 10 }, e = { budget, depense: 0, solde: 1000, avatar: Infinity, avatarClient: VIDEOS_CLIENT_USD, cout, coutIA, attente: 0, paiements: 0 };
assert.ok(NET_VENTE * 0.25 > cout, "une vente paie toujours sa propre livraison, au prix maximal");
assert.ok(placesRestantes(e) >= 100, "100 clients d'affilée le même jour : " + placesRestantes(e));
const cent = { ...e, attente: 100, budget: { ...budget, caisse: 100 * 0.25 * NET_VENTE, plafond: 250 } }; assert.equal(peutVendre({ ...cent, attente: 101 }).ok, true); assert.equal(peutVendre({ ...cent, attente: 110, budget: { ...cent.budget, caisse: 110 * 0.25 * NET_VENTE } }).ok, true, "le plafond global suit les ventes : jamais un quota"); assert.equal(peutVendre({ ...cent, attente: 160 }).raison, "ventes encaissées insuffisantes", "sans argent encaissé, rien ne s'engage");
// Chaque sécurité ferme la vente à elle seule
for (const [x, raison] of [[{ solde: 1.4 }, /Anthropic/], [{ solde: null }, /Anthropic/], [{ avatar: 3.5 }, /HeyGen/], [{ depense: 498 }, /insuffisantes|global/], [{ budget: { ...budget, base: 0 } }, /pause/], [{ budget: null }, /illisible/], [{ depense: NaN }, /illisible/], [{ attente: 40 }, /insuffisantes/], [{ attente: 5, solde: 7 }, /Anthropic/], [{ attente: 1, videos: 1, avatar: 10 }, /HeyGen/]]) { const r = peutVendre({ ...e, ...x }); assert.equal(r.ok, false, JSON.stringify(x)); assert.match(r.raison, raison); }
assert.equal(peutVendre({ ...e, avatar: null }).ok, true, "HeyGen injoignable : les vidéos partent plus tard");
assert.equal(peutVendre({ ...e, budget: { ...budget, global: 100000, caisse: 1e6 }, solde: 1e6, attente: 1200, max: 1 }).raison, "délai de livraison");
// Sans plafond global autorisé : l'ancienne règle, rien ne grandit
{ const b = (n) => ({ ...e, budget: { base: n, global: null, part: 0.25, caisse: 500, plafond: n } }); assert.equal(placesRestantes(b(8)), 1); assert.equal(placesRestantes(b(20)), 2); assert.equal(placesRestantes(b(5)), 0); }
// Remboursements : l'argent rendu ne finance plus rien
assert.equal(placesRestantes({ ...e, attente: 3, budget: { ...budget, caisse: 0 } }) , 0);
// File : monte avec la demande, une seule dès que l'IA refuse, jamais plus que le maximum
assert.deepEqual([0, 1, 2, 5, 8, 14, 100].map((total) => simultaneesPour({ total })), [2, 2, 2, 3, 4, 6, 6]); assert.equal(simultaneesPour({ total: 100, panneRecente: true }), 1); assert.equal(simultaneesPour({ total: 100, max: 1 }), 1);
assert.equal(texteDelai(delaiMinutes(0)), "1 à 2 heures"); assert.equal(texteDelai(delaiMinutes(100)), "6 à 7 heures"); assert.equal(texteAttente(15), "environ 15 minutes"); assert.equal(texteAttente(90), "environ 2 h");
// Argent net : frais déduits, remboursement et litige en négatif, versement bancaire et autres devises ignorés
assert.deepEqual(lignesNettes([{ id: "1", currency: "eur", type: "charge", net: 2929, created: 0, source: { customer: "c" } }, { id: "2", currency: "eur", type: "refund", net: -2999, created: 0, source: { charge: { customer: "c" } } }, { id: "3", currency: "eur", type: "payout", net: -500, created: 0 }, { id: "4", currency: "usd", type: "charge", net: 9, created: 0, source: { customer: "c" } }, { id: "5", currency: "eur", type: "adjustment", net: -4499, created: 0, source: { charge: { customer: "c" } } }]).map((x) => [x.id, x.client, x.net_eur]), [["1", "c", 29.29], ["2", "c", -29.99], ["5", "c", -44.99]]);
// La suite d'une construction n'ouvre jamais d'autres places : seule la minute le fait
{ const t = readFileSync(new URL("../supabase/functions/_shared/build-v1.ts", import.meta.url), "utf8"); assert.match(t, /if \(minute\) for \(let k = 1; k < libres\.length/); assert.match(t, /body: '\{"suite":1\}'/); }
console.log("capacite : ok");
