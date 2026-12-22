// node scripts/test-export-projet.mjs — sans réseau ni compte réel.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { unzipSync, strFromU8 } from "fflate";
const bundle = await build({ entryPoints: ["supabase/functions/_shared/export-projet.ts"], bundle: true,
  write: false, platform: "node", format: "esm", alias: { "npm:fflate@0.8.2": "fflate" } });
const { exporterProjet } = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
const id = "12345678-1234-1234-1234-123456789012";
const owner = { ws: { id: "w" }, role: "owner", userId: "u" };
const user = { email: "jean@example.org", email_confirmed_at: "2026" };
const tables = {
  saas_apps: [{ id, workspace_id: "w", spec: { formules: [{ nom: "Pro", prix: 39 }], ecrans: [{ id: "accueil", code: "été" }] }, brouillon: { ecrans: [] } }],
  saas_app_users: [{ id: "u", app_id: id, email: user.email, role: "admin" }],
  saas_app_rows: ["u","client","u"].map((espace_id,i) => ({ id: String(i), espace_id, app_id: id, data: { _ip: "secret", i } })),
  dossiers_projet: [{ id: "d", workspace_id: "w", app_id: id }, { id: "z", workspace_id: "w", app_id: "autre" }],
  dossier_decisions: [{ id: "1", workspace_id: "w", dossier_id: "d", texte: "ok" }, { id: "2", workspace_id: "autre", dossier_id: "d" }]
};
let erreur;
const db = { auth: { admin: { getUserById: async () => ({ data: { user } }) } }, from(table) {
  let rows = tables[table];
  return { select() { return this; }, order() { return this; }, limit() { return this; },
    eq(k,v) { rows = rows.filter(r => r[k] === v); return this; },
    gt(k,v) { rows = rows.filter(r => r[k] > v); return this; },
    maybeSingle() { return { data: rows[0] }; },
    then(resolve) { resolve({ data: rows.slice(0,1), error: erreur === table }); } };
} };
async function lire() {
  const reponse = await exporterProjet(db,owner,id);
  assert.match(reponse.headers.get("cache-control"), /no-store/);
  const zip = unzipSync(new Uint8Array(await reponse.arrayBuffer()));
  return Object.fromEntries(Object.entries(zip).map(([k,v]) => [k,k.endsWith(".json") ? JSON.parse(strFromU8(v)) : strFromU8(v)]));
}
const archive = await lire();
assert.equal(archive["publication.json"].ecrans[0].code,"été");
assert.equal(archive["code/publication/accueil.js"],"été");
assert.equal(archive["publication.json"].formules[0].prix,39);
assert.deepEqual(archive["brouillon.json"].ecrans,[]);
assert.equal(archive["projet.json"].dossiers,1);
assert.equal(archive["projet.json"].decisions,1);
assert.equal(archive["decisions/d-1.json"][0].texte,"ok");
assert.equal(archive["projet.json"].lignes,2);
assert.deepEqual(archive["donnees/lignes-2.json"][0].data,{ i: 2 });
assert.ok(!JSON.stringify(archive).includes("secret"));
await assert.rejects(exporterProjet(db,{ ...owner,role:"member" },id),{ status:403 });
await assert.rejects(exporterProjet(db,{ ...owner,ws:{id:"autre"} },id),{ status:404 });
await assert.rejects(exporterProjet(db,owner,""),{ status:400 });
erreur = "saas_app_rows";
await assert.rejects(lire(),{ status:500 });
erreur = null;
user.email_confirmed_at = null;
assert.equal((await lire())["projet.json"].lignes,0);
tables.saas_apps[0].spec.ecrans[0].code = "x".repeat(8*1024*1024);
await assert.rejects(lire(),{ status:413 });
console.log("Export ZIP vérifié : contenu, pagination, isolation, refus et limite.");
