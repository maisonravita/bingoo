// Construction v2 de bout en bout, sans crédit : base et IA remplacées, tout le reste est le vrai code.
// La fausse IA refuse ce que l'API refuse vraiment (outil imposé, réflexion « disabled ») : la v2 livrée le 22 déc. 2026 échouait là-dessus.
import assert from "node:assert/strict";
import fs from "node:fs";
import { build } from "esbuild";
const H = globalThis.__B2 = { job: null, app: null, dossier: null, appels: [], enCours: 0, max: 0, rates: {} };
const faux = {
  "core.ts": `const H=globalThis.__B2; const copie=(x)=>JSON.parse(JSON.stringify(x??null));
    export const admin={from:(t)=>{const q={op:null,v:null,select(){return q},eq(){return q},neq(){return q},not(){return q},is(){return q},gte(){return q},or(){return q},like(){return q},order(){return q},limit(){return q},insert(v){q.op="i";q.v=v;return q},update(v){q.op="u";q.v=v;return q},
      lire(){const l=t==="build_v1_jobs"?H.job:t==="saas_apps"?H.app:t==="dossiers_projet"?H.dossier:null; if(q.op==="u"&&l)Object.assign(l,copie(q.v)); return copie(l)},
      async single(){return{data:q.lire()}},async maybeSingle(){return{data:q.lire()}},then(ok,ko){return Promise.resolve({data:q.op?q.lire():t==="ai_usage"?(H.usage??[]):[]}).then(ok,ko)}};return q}};
    admin.rpc=async()=>H.compteurEnPanne?{error:{code:"X"}}:{data:0,error:null};
    export const plafondProjet=async()=>1.5, cleAvant=(w,d)=>"avant:"+w+":"+(d??"idee");
    export const iaMessages=(b)=>H.ia(b); export const garderRefus=async()=>{};`,
  "mcp-construire.ts": `const H=globalThis.__B2; export const appelerConstruire=async function(ws,nom,a){ if(nom==="creer_saas"){H.cree=a;const ecrans=[...a.ecrans,...a.pages_publiques.map(p=>({...p,id:"pub_"+p.id,public:true}))];H.app={statut:"en_cours",attente_validation:true,brouillon:{nom:a.nom,pitch:a.pitch,cible:a.cible,famille:a.famille,collections:a.collections,ecrans,demo:a.demo,page:a.page}};return{app_id:"app1"}}
    const s=H.app.brouillon;s.ecrans.find(e=>e.id===a.ecran_id).code=a.code;if(s.ecrans.every(e=>e.code)){H.app.spec=s;H.app.brouillon=null;H.app.statut="pret"}return{} };`,
  "plafond-ia.mjs": `export const estPauseIA=()=>false, MSG_PLAFOND_IA="x";`,
};
const r = await build({ stdin: { contents: 'export { toursV2 } from "./supabase/functions/_shared/build-v2.ts"; export { SPEC } from "./supabase/functions/_shared/modeles.ts";', resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "error", external: ["npm:*"],
  plugins: [{ name: "faux", setup(b) { b.onLoad({ filter: /_shared\/(core\.ts|mcp-construire\.ts|plafond-ia\.mjs)$/ }, (a) => {
      // Les autres exports du vrai fichier existent encore, vides : rien d'autre ne doit être appelé
      const c = faux[a.path.split("/").pop()], noms = [...fs.readFileSync(a.path, "utf8").matchAll(/^export (?:async )?(?:const|let|function|class) (\w+)/gm)].map((x) => x[1]).filter((x) => !new RegExp("\\b" + x + "\\s*=").test(c));
      return { contents: c + (/core/.test(a.path) ? "\nexport const setAi = undefined;" : "") + "\n" + noms.map((x) => `export const ${x} = undefined;`).join("\n"), loader: "js" };
    }); } }] });
globalThis.Deno ??= { env: { get: () => undefined } };
const m = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const ref = m.SPEC.crm({}), prives = ref.ecrans.filter((e) => !e.public), pub = ref.ecrans.find((e) => e.public);
const conception = { concept: "Un suivi commercial simple pour les artisans.", clientele: "Artisans", qui_paie: "L'entreprise", famille: "crm", formules: [{ nom: "Solo", prix: 19, pour: "Seul", inclus: ["Tout"] }], fonctions_cles: ["Pipeline"], ameliorations: [],
  ecrans: prives.map((e) => ({ id: e.id, titre: e.titre, but: e.but })), pages_publiques: [{ id: pub.id.replace("pub_", ""), titre: pub.titre, but: pub.but }], donnees: ref.collections };
const codeSans = (c) => c.slice(c.lastIndexOf("function Ecran"));
const lancer = async (options = {}) => {
  Object.assign(H, { app: null, cree: null, appels: [], enCours: 0, max: 0, dossier: { brouillon: { projectName: "Relevia", conception }, origine: "libre" }, job: { id: "j", statut: "en_cours", app_id: null, dossier_id: "d", plan: { methode: 2, nom: "Relevia" }, journal: [], tours: 0, workspace_id: "w", cree: new Date().toISOString(), maj: new Date().toISOString() } });
  let casse = options.casse ?? 0, refus = options.refusVitrine ?? 0;
  // Caisse en réduction : chaque appel réserve son maximum, puis rend la différence (la vraie est éprouvée sur PostgreSQL dans tests/caisse-projet.mjs)
  H.depense = options.depense ?? 0; H.pic = 0;
  H.ia = async (b) => {
    const max = 0.02 + b.max_tokens * 1.38e-5; if (options.depense != null && H.depense + max > 1.38) throw Object.assign(new Error("Le plafond de dépense de ce projet est atteint."), { status: 402 });
    H.depense += max; H.pic = Math.max(H.pic, H.depense); try { return await repondre(b); } finally { H.depense += 0.07 - max; } };
  const repondre = async (b) => {
    assert.ok(!b.tool_choice, "outil imposé : refusé par Sonnet 5.5 (400)"); assert.notEqual(b.thinking?.type, "disabled");
    H.enCours++; H.max = Math.max(H.max, H.enCours); await new Promise((ok) => setTimeout(ok, 5)); H.enCours--;
    const t = b.messages[0].content, outil = b.tools?.[0]?.name; H.appels.push({ outil: outil ?? (b.max_tokens === 1 ? "cache" : "ecran"), entree: JSON.stringify(b.messages).length, systeme: JSON.stringify(b.system).length });
    if (outil === "poser_la_structure") return { stop_reason: "tool_use", content: [{ type: "tool_use", input: { ecrans: prives.map((e) => ({ id: e.id, icone: e.icone, reference: "crm/" + e.id, intention: "Voir l'essentiel.", gere: { contacts: ["contacts"], pipeline: ["affaires"], taches: ["taches"] }[e.id] ?? [] })), pages_publiques: [{ id: "contact", lecture: [], ecriture: "contacts", reference: "crm/pub_contact", intention: "Écrire." }], collections: [], demo: { contacts: [{ nom: "Claire Martin", statut: "prospect" }] } } }] };
    if (outil === "poser_la_direction") { if (refus-- > 0) throw new Error("coupure"); return { stop_reason: "tool_use", content: [{ type: "tool_use", input: { direction: "atelier", couleur: "#C2410C", slogan: "Vos devis suivis", sections: [{ type: "hero", titre: "Vos devis ne dorment plus", texte: "Relancez à temps." }], atouts: [], faq: [] } }] }; }
    if (b.max_tokens === 1) return { stop_reason: "max_tokens", content: [] };
    assert.ok(!t.includes("partagés par tous les modèles"), "le début commun de la bibliothèque n'est pas envoyé à l'IA");
    const id = /ÉCRAN À ÉCRIRE : (\w+)/.exec(t)[1], code = codeSans(ref.ecrans.find((e) => e.id === id).code);
    return { stop_reason: "end_turn", content: [{ type: "text", text: "```js\n" + (casse-- > 0 ? "function Ecran( {" : code) + "\n```" }] };
  };
  let n = 0; while (H.job.statut === "en_cours" && n++ < 8) await m.toursV2("j", "w");
  return n;
};
let n = await lancer();
assert.equal(H.job.statut, "fini", H.job.erreur + JSON.stringify(H.job.journal)); assert.equal(n, 1, "un seul passage");
assert.ok(H.app.spec.ecrans.every((e) => e.code)); assert.equal(H.app.spec.direction.id, "atelier"); assert.equal(H.app.spec.composants, "pro"); assert.ok(H.max >= 3, "écrans écrits ensemble");
if (process.env.VOIR) console.log(JSON.stringify(H.job.journal.filter((x) => x.corrige || x.erreur), null, 1));
const base = H.appels.length; assert.ok(base <= 3 + H.app.spec.ecrans.length, "aucun appel superflu : " + base);
const moy = (k, f) => Math.round(H.appels.filter(f).reduce((a, x) => a + x[k], 0) / H.appels.filter(f).length);
console.log(`construction simulée : ${base} appels pour ${H.app.spec.ecrans.length} écrans, ${H.max} ensemble, demande moyenne d'un écran ${moy("entree", (x) => x.outil === "ecran")} caractères (+ ${moy("systeme", (x) => x.outil === "ecran")} en cache)`);
assert.deepEqual(H.job.plan.ecrans.contacts.suit, ["contacts"], "les demandes des visiteurs arrivent à l'écran Contacts");
// Bingoo Quality Engine : le contrat est posé avant l'écriture, présent dans chaque demande, et la mise en ligne reste fermée tant que le robot n'a pas joué
assert.ok(H.app.spec.parcours.some((p) => p.id === "creer:affaires") && H.app.spec.parcours.some((p) => p.type === "metier"), "contrat de parcours dans le SaaS livré"); assert.ok(H.app.spec.qualite?.roles);
{ const { refusDeLivraison } = await import("../supabase/functions/_shared/parcours.mjs"); assert.ok(refusDeLivraison({ version: 1, spec: H.app.spec, verif: { ok: true, version: 1 } }), "un robot d'écrans content ne suffit plus"); }
await lancer({ casse: 2 }); assert.equal(H.job.statut, "fini", "un écran cassé est réécrit, jamais enregistré");
await lancer({ refusVitrine: 1 }); assert.equal(H.job.statut, "fini"); assert.equal(H.appels.filter((x) => x.outil === "poser_la_structure").length, 1, "la moitié déjà payée n'est pas repayée");
await lancer({ refusVitrine: 99 }); assert.equal(H.job.statut, "erreur", "un échec répété s'arrête et alerte, au lieu de tourner sans fin");
// Plafond par projet : au bout du budget rien ne part ; à mi-chemin, la construction se resserre (moins d'appels ensemble) au lieu de dépasser, et garde ce qui est écrit
H.usage = [{ at: new Date().toISOString(), feature: "build/v1", cost_eur: 1.45, contexte: { projet: "j", phase: "ecran", cible: "x" } }];
await lancer({ depense: 1.36 }); assert.equal(H.appels.length, 0, "aucun appel au-delà du plafond"); assert.equal(H.job.statut, "erreur"); assert.match(H.job.erreur, /plafond de 1,50 €.*1,45 €/);
await lancer({ depense: 0.7 }); assert.equal(H.job.statut, "fini", "assez pour finir en se resserrant : " + H.job.erreur); assert.ok(H.pic <= 1.38 && H.max < 4, `réservé au plus haut ${H.pic}, ${H.max} ensemble`);
await lancer({ depense: 0.93 }); assert.equal(H.job.statut, "erreur"); assert.ok(H.pic <= 1.38); assert.ok(H.app.brouillon.ecrans.some((e) => e.code), "ce qui est écrit est gardé");
// Compteur illisible : la construction attend, elle n'appelle jamais l'IA sans compter
H.usage = []; H.compteurEnPanne = true; await lancer(); assert.equal(H.appels.length, 0); assert.equal(H.job.statut, "en_cours"); H.compteurEnPanne = false;
// Coupure brutale : la tâche meurt pendant l'écriture. La suivante n'écrit que ce qui manque ; la structure et les écrans faits ne sont pas repayés.
{ await lancer({}); const total = H.app.spec.ecrans.length, ia = H.ia, dossier = H.dossier;
  Object.assign(H, { app: null, cree: null, appels: [], dossier, job: { id: "j", statut: "en_cours", app_id: null, dossier_id: "d", plan: { methode: 2, nom: "Relevia" }, journal: [], tours: 0, cree: new Date().toISOString() } });
  let k = 0; H.ia = (b) => !b.tools && b.max_tokens > 1 && ++k > 2 ? new Promise(() => {}) : ia(b); // les écrans suivants ne répondent jamais
  m.toursV2("j", "w"); await new Promise((ok) => setTimeout(ok, 600)); const faits = H.app.brouillon.ecrans.filter((e) => e.code).length; assert.ok(faits >= 1 && faits < total, "coupé en plein travail : " + faits + "/" + total);
  H.ia = ia; H.appels = []; H.job.verrou = null; for (let n = 0; H.job.statut === "en_cours" && n < 8; n++) await m.toursV2("j", "w");
  assert.equal(H.job.statut, "fini", H.job.erreur); assert.equal(H.appels.filter((x) => /^poser_/.test(x.outil)).length, 0, "structure et direction gardées"); assert.ok(H.appels.filter((x) => x.outil === "ecran").length <= total - faits, "seuls les écrans manquants sont écrits"); }
console.log("build-v2-simule : ok");
