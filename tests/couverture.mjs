import assert from "node:assert/strict"; import fs from "node:fs";
import { champJeton, manquesEcran, orphelines, promessesTenues, repartir, usages } from "../supabase/functions/_shared/couverture.mjs";
import { controlerEcran } from "../supabase/functions/_shared/qualite-ecran.mjs";
const spec = { collections: [{ nom: "clients", label: "Clients", champs: [] }, { nom: "postes", label: "Postes", champs: [] }, { nom: "profils", label: "Profils", champs: [{ nom: "jeton_client" }] }, { nom: "candidatures", label: "Candidatures", champs: [] }],
  ecrans: [{ id: "accueil", titre: "Tableau de bord", code: 'const P = useCollection("postes")' }, { id: "suivi", titre: "Suivi des postes", but: "candidatures par étape", code: 'const C = useCollection("candidatures"); C.add({})' }, { id: "clients", titre: "Clients", code: 'const C = useCollection("clients"); C.add({})' }, { id: "pub_offre", public: true, ecriture: "candidatures", code: 'db.add("candidatures", {})' }],
  page: { sections: [{ type: "hero", titre: "A", texte: "Simple. Un rappel vous prévient." }, { type: "fonctions", titre: "B", items: [{ titre: "Rappels par e-mail", texte: "x" }, { titre: "Suivi", texte: "y" }] }] }, formules: [{ nom: "Pro", inclus: ["Export PDF", "Jusqu'à 300 candidats"] }] };
assert.deepEqual(orphelines(spec), ["postes", "profils"], "cas Kelvo : personne ne peut créer de poste");
const r = repartir(spec, [{ id: "suivi", gere: ["postes"] }]); assert.ok(r.suivi.gere.includes("postes")); assert.ok(r.suivi.suit.includes("candidatures")); assert.ok(r.clients.gere.includes("clients"));
assert.equal(Object.values(r).flatMap((x) => [...x.gere, ...x.suit]).length, 4, "chaque donnée a un responsable, un seul");
assert.equal(champJeton(spec.collections[2]), "jeton_client");
assert.equal(manquesEcran('const P = useCollection("profils"); P.add({ jeton_client: 1 })', { gere: ["profils"] }, spec).length, 1, "lien privé sans bouton pour le copier");
assert.equal(manquesEcran('const P = useCollection("profils"); P.add({}); lienPublic("pub_x", 1)', { gere: ["profils"] }, spec).length, 0);
assert.ok(usages('const a = useCollection("x"), b = useCollection("y"); const c = t ? a : b; c.add({})').cree.has("y"), "ajout indirect reconnu"); assert.ok(usages('<${ui.Fiches} col="x"/>').cree.has("x"));
const p = promessesTenues(spec); assert.equal(p.retires.length, 3); assert.equal(p.spec.page.sections[0].texte, "Simple."); assert.deepEqual(p.spec.formules[0].inclus, ["Jusqu'à 300 candidats"]);
assert.ok(controlerEcran('function Ecran(){ email({ a: m.email, sujet: "Votre candidature", texte: "Bonjour " + m.nom + ",\\n\\n" }); return html`<${Entete}/>` }', { id: "a" }, spec).bloquant.some((x) => /vide/.test(x)));
const rt = fs.readFileSync("supabase/functions/_shared/app-runtime.ts", "utf8"); assert.ok(/if \(chJeton && !parLien && !drapeau\) return/.test(rt) && /q\.eq\(`data->>\$\{chJeton\}`, jeton\)/.test(rt), "lien privé : le tri est fait par le serveur");
assert.ok(/coeurAilleurs/.test(fs.readFileSync("supabase/functions/_shared/fidelite.ts", "utf8")));
console.log("couverture : ok");
{ // « les devis qui expirent » : tenu par un devis qui a une date de validité, jamais par n'importe quel écran
  const { codeProuve: cp, PREUVES: P } = await import("../supabase/functions/_shared/couverture.mjs"), s = (echeance) => ({ ecrans: [{ code: "<${Factures} type=\"devis\"/>" }], metier: { familles: { devis: { col: "devis", echeance } } } }), tenu = (x) => P.filter(([r]) => r.test("les devis qui expirent")).every(([, p]) => p.test(cp(x)));
  if (!tenu(s("echeance")) || tenu(s(null))) throw new Error("devis qui expirent"); if (P.filter(([r]) => r.test("date de validité des vaccins")).every(([, p]) => p.test(cp(s("echeance"))))) throw new Error("vaccins"); }
