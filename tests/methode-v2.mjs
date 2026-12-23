import assert from "node:assert/strict";
import fs from "node:fs";
import { squelette, sansReprise, retoucher, codeDe, prochaine, coupeAuMot } from "../supabase/functions/_shared/methode-v2.mjs";
import { DIRECTIONS, appliquer, candidats, choisir, contraste } from "../supabase/functions/_shared/direction-artistique.mjs";
import { controlerEcran } from "../supabase/functions/_shared/qualite-ecran.mjs";
import { auditStructure, specCreation } from "../supabase/functions/_shared/qualite-v1.mjs";
const conception = { concept: "Un agenda", clientele: "Coiffeurs", famille: "reservation", formules: [{ nom: "Pro", prix: 19 }], ecrans: [{ id: "agenda", titre: "Agenda", but: "Voir" }], pages_publiques: [{ id: "reserver", titre: "Réserver", but: "Réserver" }],
  donnees: [{ nom: "services", label: "Services", champs: [{ nom: "nom", type: "texte" }, { nom: "statut", type: "choix", valeurs: ["actif", "masque"] }] }] };
const a = squelette({ conception, nom: "Test", dossierId: "d", archi: { collections: [{ nom: "Rendez-vous", champs: [{ nom: "debut", type: "texte" }] }, { nom: "services", champs: [{ nom: "duree", type: "nombre" }] }],
  pages_publiques: [{ id: "pub_reserver", lecture: ["services", "inconnue"], ecriture: "rendez_vous" }], ecrans: [{ id: "agenda", icone: "agenda" }], demo: { services: [{ nom: "Coupe", statut: "inventé", faux: 1 }] } } });
assert.ok(auditStructure(conception, specCreation(a), false).ok, "la conception validée est reprise sans oubli");
assert.deepEqual(a.pages_publiques[0].lecture, ["services"]); assert.equal(a.pages_publiques[0].ecriture, "rendez_vous");
assert.equal(a.collections.length, 2); assert.equal(a.collections[0].champs.length, 3);
assert.deepEqual(a.demo.services, [{ nom: "Coupe" }]);
assert.equal(coupeAuMot("Pensé pour les métiers de la beauté et du soin", 22), "Pensé pour les métiers");
assert.equal(sansReprise([{ titre: "A", items: [] }, { titre: "B" }, { titre: "C" }], ["B"], {}).length, 2);
assert.equal(retoucher("abc", [{ cherche: "b", remplace: "x" }]), "axc"); assert.equal(retoucher("abb", [{ cherche: "b", remplace: "x" }]), null);
assert.equal(codeDe("Voici\n```js\nfunction Ecran(){}\n```"), "function Ecran(){}");
assert.equal(prochaine({}, null).faire, "fondations"); assert.equal(prochaine({ essais: { a: 3 } }, { ecrans: [{ id: "a" }] }).faire, "echec"); assert.equal(prochaine({}, { ecrans: [{ id: "a", code: "x" }] }).faire, "fini");
for (const d of DIRECTIONS) for (const c of d.couleurs) { const k = appliquer({}, { direction: d, couleur: c }).design.couleurs; assert.ok(contraste(k.primary, "#FFFFFF") >= 4.5 && contraste(k.muted_foreground, k.muted) >= 4.5 && contraste(k.primary, k.background) >= 4.4, d.id + c); }
assert.equal(candidats("salon de coiffure et beauté", "X")[0].id, "salon"); assert.ok(choisir({ texte: "x", nom: "Y", id: "n'existe pas" }).direction);
{ const t = "tableau de bord des ventes, prospects et statistiques", a = choisir({ texte: t, nom: "Un" }), b = choisir({ texte: t, nom: "Un", recents: [{ id: a.direction.id, couleur: a.couleur }, { id: a.direction.id, couleur: a.couleur }] });
  assert.notEqual(a.direction.id + a.couleur, b.direction.id + b.couleur, "deux SaaS du même métier n'ont pas la même identité"); }
const spec = { collections: [{ nom: "clients" }], ecrans: [{ id: "agenda" }] };
const q = (c, e = { id: "x" }) => controlerEcran("function Ecran(){" + c + "}", e, spec).bloquant.length;
assert.equal(q('const C=useCollection("clients"); return html`<${Entete} titre="A"/><${Kpi}/>`'), 0);
assert.ok(q("return html`<${Inconnu}/>`")); assert.ok(q('useCollection("factures")')); assert.ok(q('go("rien")')); assert.ok(q("alert(1)")); assert.ok(q("html`<button onClick=${() => {}}>`"));
assert.ok(q('useCollection("clients")', { id: "p", public: true, lecture: [] }), "page publique : données non ouvertes refusées");
for (const f of ["modeles-commun.ts"]) assert.equal(fs.readFileSync("supabase/functions/_shared/" + f, "utf8"), fs.readFileSync("src/lib/composantsPro.js", "utf8"));
console.log("methode-v2 : ok");
{ const { coupeAuMot } = await import('../supabase/functions/_shared/methode-v2.mjs'); assert.equal(coupeAuMot('Stagiaires et entreprises clientes', 24), 'Stagiaires'); assert.equal(coupeAuMot('Sessions', 24), 'Sessions'); }
