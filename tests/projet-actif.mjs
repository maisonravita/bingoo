import assert from "node:assert/strict";
import { etatResultats } from "../supabase/functions/_shared/qualite-v1.mjs";
import { projetActif, qualiteProjet } from "../supabase/functions/_shared/projet-actif.mjs";
const rows={dossiers_projet:[{id:"a",reference:"a.fr",origine:"explorer",workspace_id:"w",app_id:"app-a"},{id:"b",reference:"b.fr",origine:"explorer",workspace_id:"w",app_id:"app-b"},{id:"c",reference:"c.fr",origine:"explorer",workspace_id:"w",app_id:null}],saas_apps:[{id:"app-a",workspace_id:"w",statut:"pret"},{id:"app-b",workspace_id:"w",statut:"retire"}],build_v1_jobs:[{id:"jb",workspace_id:"w",dossier_id:"b",statut:"fini"},{id:"ja",workspace_id:"w",dossier_id:"a",statut:"en_cours",app_id:"app-a"}]};
const client={from(table){let xs=[...rows[table]];const q={select(){return q},eq(k,v){xs=xs.filter(x=>x[k]===v);return q},not(k,op,val){xs=xs.filter(x=>!val.slice(1,-1).split(",").includes(x[k]));return q},order(){return q},limit(n){xs=xs.slice(0,n);return q},maybeSingle(){return Promise.resolve({data:xs[0]??null,error:null})}};return q;}};
const a=await projetActif(client,"w",{inspiration:{domaine:"A.FR"}});
assert.equal(a.app.id,"app-a");assert.equal(a.job.id,"ja");
const b=await projetActif(client,"w",{inspiration:{domaine:"b.fr"}});assert.equal(b.app,null);
const c=await projetActif(client,"w",{inspiration:{domaine:"c.fr"}});assert.equal(c.app,null);assert.equal(c.job,null);
assert.deepEqual(await projetActif(client,"other",{inspiration:{domaine:"a.fr"}}),{dossier:null,app:null,job:null});
assert.deepEqual(await projetActif(client,"w",{}),{dossier:null,app:null,job:null});
rows.dossiers_projet.push({id:"idee",reference:"idee:mon idée",origine:"explorer",workspace_id:"w",app_id:"app-a"});
assert.equal((await projetActif(client,"w",{idea:"Mon idée"})).app.id,"app-a");
assert.equal((await projetActif(client,"w",{idea:"Une autre idée"})).app,null);
const spec={ecrans:[{id:"a"},{id:"b"}]};
assert.equal(qualiteProjet({version:2,spec,verif:{version:1,resultats:[{id:"a",ok:true},{id:"b",ok:true}]}},etatResultats),"attente");
assert.equal(qualiteProjet({version:2,spec,verif:{version:2,resultats:[{id:"a",ok:true}]}},etatResultats),"attente");
assert.equal(qualiteProjet({version:2,spec,verif:{version:2,resultats:[{id:"a",ok:false}]}},etatResultats),"a_corriger");
console.log("projet actif : OK");

// Deux idées d'un même membre = deux projets : la seconde n'ouvre ni n'écrase le SaaS de la première
{
  const { refProjet } = await import("../supabase/functions/_shared/faisabilite-regles.mjs"), assert2 = (await import("node:assert/strict")).default;
  const a = { intent: "idee_personnelle", idea: "Un logiciel pour les photographes de mariage" }, b = { ...a, idea: "Un logiciel pour les paysagistes" };
  assert2.notEqual(refProjet(a), refProjet(b));
  assert2.equal(refProjet(a), refProjet({ ...a, idea: "  Un logiciel  pour les Photographes de mariage " }));
  assert2.notEqual(refProjet({ ...a, inspiration: { domaine: "henrri.com" } }), refProjet({ ...b, inspiration: { domaine: "henrri.com" } }));
  assert2.equal(refProjet({ intent: "idee", inspiration: { domaine: "Schedo.app" } }), "schedo.app"); // les dossiers existants gardent leur clé
  assert2.equal(refProjet({}), "");
}
