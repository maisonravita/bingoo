import test from "node:test"; import assert from "node:assert/strict";
import { diagnostiquer, mesurerEffet } from "../supabase/functions/_shared/diagnostic.mjs";
const S = (v, i, p) => [{ debut: "2026-12-06", visiteurs: 0, inscriptions: 0, paiements: 0 }, { debut: "2026-12-13", visiteurs: v / 2, inscriptions: i / 2, paiements: p / 2 }, { debut: "2026-12-20", visiteurs: v / 2, inscriptions: i / 2, paiements: p / 2 }];
const messages = [{ id: "probleme", angle: "Le problème", texte: "Les coachs : moins de temps perdu, plus de résultats." }, { id: "difference", angle: "La différence", texte: "Comme Cal.com, avec en plus des rappels SMS." }];
test("sans Stripe, l'obstacle est l'encaissement", () => assert.equal(diagnostiquer({ semaines: S(400, 20, 0), stripe: false }).obstacle, "encaissement"));
test("peu de visiteurs : trafic, avec le premier message du plan", () => { const d = diagnostiquer({ semaines: S(20, 1, 0), stripe: true, messages }); assert.equal(d.obstacle, "trafic"); assert.equal(d.action.message_id, "probleme"); });
test("des visiteurs mais < 2 % d'inscrits : proposition de valeur, nouveau titre applicable", () => { const d = diagnostiquer({ semaines: S(400, 4, 0), stripe: true, messages }); assert.equal(d.obstacle, "proposition"); assert.equal(d.action.type, "titre"); assert.match(d.constat, /1 %/); });
test("un titre déjà essayé n'est pas reproposé", () => { const d = diagnostiquer({ semaines: S(400, 4, 0), stripe: true, messages, deja: [{ action: { id: "titre_probleme" }, applique_at: "2026-12-01" }] }); assert.equal(d.action.id, "titre_difference"); });
test("des inscrits sans paiement : essai à 30 jours", () => { const d = diagnostiquer({ semaines: S(300, 12, 0), stripe: true, messages, essai: 14 }); assert.equal(d.obstacle, "paiement"); assert.equal(d.action.jours, 30); });
test("ça marche : doubler", () => assert.equal(diagnostiquer({ semaines: S(300, 12, 2), stripe: true, messages }).obstacle, "croissance"));
test("mesure avant / après sur deux semaines complètes de même durée", () => {
const m=mesurerEffet([{debut:"2026-11-22",visiteurs:100,inscriptions:1,paiements:0},{debut:"2026-11-29",visiteurs:100,inscriptions:1,paiements:0},{debut:"2026-12-06",visiteurs:100,inscriptions:99,paiements:10},{debut:"2026-12-13",visiteurs:100,inscriptions:5,paiements:1},{debut:"2026-12-20",visiteurs:100,inscriptions:5,paiements:1}], "2026-12-08T10:00:00Z", "2026-12-28T00:00:00Z"); assert.equal(m.avant.conversion,1);assert.equal(m.apres.inscriptions,10);assert.equal(m.statut,"observe");assert.equal(m.semaines_apres,2);
});
test("semaine chevauchant l'action et semaine incomplète exclues",()=>{const m=mesurerEffet(S(100,4,0),"2026-12-15T00:00:00Z","2026-12-21T00:00:00Z");assert.equal(m.statut,"en_attente");assert.equal(m.semaines_apres,0);});
test("faible trafic : effet non concluant",()=>{const m=mesurerEffet([{debut:"2026-11-29",visiteurs:3,inscriptions:1,paiements:0},{debut:"2026-12-06",visiteurs:4,inscriptions:1,paiements:0},{debut:"2026-12-13",visiteurs:5,inscriptions:2,paiements:0},{debut:"2026-12-20",visiteurs:6,inscriptions:3,paiements:0}],"2026-12-13T00:00:00Z","2026-12-27T00:00:00Z");assert.equal(m.statut,"non_concluant");});
test("quelques inscrits sans vente ne justifient pas de doubler",()=>assert.equal(diagnostiquer({semaines:S(100,3,0),stripe:true,messages}).obstacle,"donnees_insuffisantes"));

