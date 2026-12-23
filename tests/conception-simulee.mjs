// Conception de bout en bout, sans crédit : base et IA remplacées, conception-v1.ts est le vrai code.
// Le 23 déc. 2026, quatre conceptions de suite ont été payées puis refusées sans dire pourquoi.
import assert from "node:assert/strict";
import fs from "node:fs";
import { build } from "esbuild";
const H = globalThis.__C1 = { ws: null, dossier: null, demandes: [], reponses: [] };
const coeur = `const H=globalThis.__C1;
  export const admin={rpc:async()=>({data:{projets:9}}),from:(t)=>{const q=new Proxy({},{get:(_,k)=>{
    if(k==="update"||k==="insert")return(v)=>{if(t==="workspaces")Object.assign(H.ws,v);if(t==="dossiers_projet")H.dossier=v;return q};
    if(k==="single"||k==="maybeSingle")return async()=>({data:t==="workspaces"?H.ws:t==="dossiers_projet"?{id:"d"}:null});
    if(k==="then")return(ok)=>Promise.resolve({data:[],count:0}).then(ok);
    return()=>q}});return q}};
  export const setAi=()=>{}; export const garderRefus=async(ws,etape,motif,reponse)=>{H.refus.push({ws,etape,motif,reponse})}; export const cleAvant=()=>"avant:x"; export const plafondProjet=async()=>1.5; export const estPanneIA=()=>false;
  export const askJson=async(p)=>{if(!p.includes("directeur produit de Bingoo"))return{niveau:"constructible"};H.demandes.push(p);return H.reponses.shift()};`;
const r = await build({ entryPoints: ["supabase/functions/_shared/conception-v1.ts"], bundle: true, write: false, format: "esm", platform: "node", logLevel: "error",
  plugins: [{ name: "faux", setup(b) { b.onLoad({ filter: /_shared\/core\.ts$/ }, (a) => {
    const noms = [...fs.readFileSync(a.path, "utf8").matchAll(/^export (?:async )?(?:const|let|function|class) (\w+)/gm)].map((x) => x[1]).filter((x) => !new RegExp("const " + x + "=").test(coeur));
    return { contents: coeur + "\n" + noms.map((x) => `export const ${x} = undefined;`).join("\n"), loader: "js" };
  }); } }] });
globalThis.Deno ??= { env: { get: () => undefined } };
const { conceptionLue, conceptionV1 } = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const bonne = { concept: "Un outil pour les organismes de formation.", qui_paie: "L'organisme de formation", clientele: "Organismes de formation", famille: "gestion",
  formules: [{ nom: "Solo", prix: 39, pour: "Un formateur", inclus: ["Jusqu'à 100 stagiaires"] }], ecrans: [{ id: "sessions", titre: "Sessions", but: "Planifier" }, { id: "stagiaires", titre: "Stagiaires", but: "Suivre" }],
  donnees: [{ nom: "sessions", label: "Sessions", champs: [{ nom: "intitule", type: "texte" }] }], fonctions_cles: ["Émargement"],
  correspondance: [{ original: "Émargement", chez_nous: "Feuille de présence" }, { original: "Catalogue", chez_nous: "Page des sessions" }, { original: "Conventions", chez_nous: "Écran Sessions" }] };
const concevoir = async (...reponses) => {
  Object.assign(H, { ws: { id: "w", plan: "bingoo_premium", bingoo_generation: "v1", plan_status: "active", stripe_subscription: "s", period_end: "2099-01-01", profile: { onboarding_v1: { projectName: "Essai", idea: "Gérer un organisme de formation" } } }, dossier: null, demandes: [], refus: [], reponses });
  const avant = console.warn; H.alertes = []; console.warn = (...a) => H.alertes.push(a.join(" "));
  try { return (await conceptionV1(H.ws)).conception; } finally { console.warn = avant; }
};
let c = await concevoir(bonne);
assert.equal(c.source, "ia"); assert.equal(H.demandes.length, 1, "une seule demande payée");
c = await concevoir({ conception: { ...bonne, formules: [{ nom: "Solo", prix: "39 €/mois" }], correspondance: bonne.correspondance.map((x) => `${x.original} → ${x.chez_nous}`) } });
assert.equal(c.source, "ia"); assert.equal(c.formules[0].prix, 39); assert.equal(H.demandes.length, 1, "une forme différente ne fait plus repayer");
c = await concevoir({ ...bonne, correspondance: [] }, bonne);
assert.equal(c.source, "ia"); assert.match(H.demandes[1], /refusée : correspondance : au moins 3 lignes/); assert.match(H.demandes[1], /Un outil pour les organismes/, "l'IA corrige sa réponse au lieu de recommencer");
assert.ok(H.alertes.some((x) => /refusée, essai 1 : correspondance/.test(x)), "le motif est écrit dans les journaux");
c = await concevoir({ ...bonne, correspondance: [] }, { ...bonne, ecrans: [] });
assert.equal(c.source, "regles", "une conception infidèle reste refusée"); assert.equal(H.demandes.length, 2);
assert.deepEqual(H.refus.map((x) => x.etape), ["conception", "conception"]); assert.match(H.refus[0].motif, /correspondance/); assert.equal(H.refus[0].reponse.qui_paie, bonne.qui_paie, "la réponse payée est gardée en entier avec son motif");

// Ouvrir ou recharger un écran ne paie jamais, quel que soit l'état du projet
const ouvrir = async (extra) => { Object.assign(H, { demandes: [], reponses: [bonne, bonne] }); H.ws.profile.onboarding_v1 = { projectName: "Essai", idea: "Gérer un organisme de formation", ...extra }; const r = [await conceptionLue(H.ws), await conceptionLue(H.ws)][1]; assert.equal(H.demandes.length, 0, "aucun appel payant à l'ouverture"); return r; };
assert.equal((await ouvrir({})).a_lancer, true); assert.equal((await ouvrir({ auto: { demande: "x", etat: "stop" } })).a_lancer, true); assert.equal((await ouvrir({ auto: { demande: "x", etat: "analyse" } })).analyse.statut, "attente");
assert.equal((await ouvrir({ conception: { ...c, source: "regles" } })).a_lancer, true, "une conception provisoire n'est pas refaite toute seule à l'ouverture");
const faite = await concevoir(bonne); assert.equal(faite.source, "ia"); assert.equal((await ouvrir({ conception: faite, auto: { demande: "x", etat: "stop" } })).conception.concept, bonne.concept, "la conception payée est relue");
// Reprise : la conception déjà payée sert telle quelle à la construction
Object.assign(H, { demandes: [], reponses: [] }); assert.equal((await conceptionV1(H.ws)).conception.concept, bonne.concept); assert.equal(H.demandes.length, 0);
for (const f of ["supabase/functions/_shared/bureau-v1.ts"]) assert.doesNotMatch(fs.readFileSync(f, "utf8"), /demarrerAuto/, "le bureau ne fait pas avancer un travail payant en s'ouvrant");
console.log("conception-simulee : ok");
