// Test de la migration de l'historique sur une base Postgres ISOLÉE (PGlite, en mémoire) : application, transaction atomique,
// espace du projet, anti-rejeu durable, filet anti-secret, ménage, droits (RLS), puis retour en arrière et réapplication.
// Lancer : PGLITE=/tmp/pgl node scripts/migration-historique.test.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

// Base isolée : un vrai serveur Postgres local si PG_URL est donné (deux connexions simultanées possibles), sinon PGlite
const req = createRequire((process.env.PGLITE || "/tmp/pgl") + "/package.json");
let db, connexion = null;
if (process.env.PG_URL) {
  const { Client } = req("pg");
  const admin = new Client({ connectionString: process.env.PG_URL }); await admin.connect();
  await admin.query("drop database if exists migtest"); await admin.query("create database migtest"); await admin.end();
  const url = process.env.PG_URL.replace(/\/[^/]*$/, "/migtest");
  connexion = async () => { const c = new Client({ connectionString: url }); await c.connect(); return c; };
  const c = await connexion();
  db = { query: (q, p) => c.query(q, p), exec: (q) => c.query(q), fin: () => c.end() };
  await db.exec("do $$ begin if not exists (select from pg_roles where rolname='anon') then create role anon; end if; if not exists (select from pg_roles where rolname='authenticated') then create role authenticated; end if; if not exists (select from pg_roles where rolname='service_role') then create role service_role; end if; end $$;");
} else { const { PGlite } = await import(req.resolve("@electric-sql/pglite")); const p = new PGlite(); db = { query: (q, a) => p.query(q, a), exec: (q) => p.exec(q), fin: () => p.close() }; }
const migration = readFileSync(new URL("../docs/moteur-central/migration-historique.sql", import.meta.url), "utf8");
const retour = readFileSync(new URL("../docs/moteur-central/migration-historique-retour.sql", import.meta.url), "utf8");
let ok = 0;
const t = async (nom, f) => { try { await f(); ok++; console.log("✓", nom); } catch (e) { console.log("✗", nom, "—", e.message); process.exitCode = 1; } };

// Ce qui existe déjà en production (reproduit à l'identique pour ce qui touche la migration)
await db.exec(`
  ${process.env.PG_URL ? "" : "create role anon; create role authenticated; create role service_role;"}
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth to authenticated, anon; grant execute on function auth.uid() to authenticated, anon;
  create table public.workspaces (id uuid primary key, name text);
  create table public.members (workspace_id uuid, user_id uuid);
  create function public.is_member(ws uuid) returns boolean language sql stable security definer set search_path to '' as
    $$ select exists (select 1 from public.members m where m.workspace_id = ws and m.user_id = (select auth.uid())); $$;
  create table public.saas_apps (id uuid primary key, workspace_id uuid not null references public.workspaces(id), spec jsonb not null,
    version integer not null default 1, maj timestamptz not null default now(), paiement_modif jsonb, brouillon jsonb);
  create table public.saas_app_versions (app_id uuid not null, version integer not null, spec jsonb not null, at timestamptz not null default now(), raison text, primary key (app_id, version));
  create function public.saas_app_versions_trg() returns trigger language plpgsql security definer set search_path to 'public' as $f$
  begin
    if old.spec is not null and jsonb_array_length(coalesce(old.spec->'ecrans', '[]')) > 0 and new.spec is distinct from old.spec then
      insert into saas_app_versions (app_id, version, spec, raison) values (old.id, old.version, old.spec, null) on conflict (app_id, version) do nothing;
      delete from saas_app_versions where app_id = old.id and version not in (select version from saas_app_versions where app_id = old.id order by version desc limit 15);
    end if; return new;
  end $f$;
  create trigger saas_app_versions_trg before update of spec on public.saas_apps for each row execute function public.saas_app_versions_trg();
  grant usage on schema public to authenticated, anon; grant select on public.saas_apps to authenticated;
  insert into auth.users values ('00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000b1');
  insert into public.workspaces values ('00000000-0000-0000-0000-00000000000a', 'A'), ('00000000-0000-0000-0000-00000000000b', 'B');
  insert into public.members values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1');
  insert into public.saas_apps (id, workspace_id, spec, version) values
    ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', '{"type":"site","ecrans":[{"id":"site"}],"site":{"titre":"v1"}}', 1),
    ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000b', '{"type":"site","ecrans":[{"id":"site"}],"site":{"titre":"autre"}}', 7);
`);
const A = "00000000-0000-0000-0000-000000000001", WA = "00000000-0000-0000-0000-00000000000a", WB = "00000000-0000-0000-0000-00000000000b";
const etatApps = async () => JSON.stringify((await db.query("select id, spec, version, paiement_modif from public.saas_apps order by id")).rows);
const avantMigration = await etatApps();
const enregistrer = (o = {}) => db.query(`select public.atelier_enregistrer($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) as r`, [
  o.app ?? A, o.ws ?? WA, o.version ?? 1, JSON.stringify(o.spec ?? { type: "site", ecrans: [{ id: "site" }], site: { titre: "v2" } }), o.auteur ?? "client", null,
  o.resume ?? "Titre modifié", JSON.stringify(o.ops ?? [{ op: "texte" }]), o.cibles ?? ["abc123"], JSON.stringify(o.avant ?? { abc123: "<h1>v1</h1>" }), JSON.stringify(o.apres ?? { abc123: "<h1>v2</h1>" }), o.cle ?? null]).then((x) => x.rows[0].r);
const compte = async (table) => Number((await db.query(`select count(*)::int n from ${table}`)).rows[0].n);

await t("la migration s'applique sans erreur et ne touche aucun site", async () => { await db.exec(migration); assert.equal(await etatApps(), avantMigration); });

await t("modification enregistrée : site, version, historique et clé dans la même transaction", async () => {
  const r = await enregistrer({ cle: "geste-0001" });
  assert.equal(r.statut, "ok"); assert.equal(r.version, 2);
  const app = (await db.query("select version, spec->'site'->>'titre' titre from public.saas_apps where id = $1", [A])).rows[0];
  assert.deepEqual(app, { version: 2, titre: "v2" });
  assert.equal(await compte("public.saas_app_operations"), 1); assert.equal(await compte("public.saas_app_operation_cles"), 1);
  assert.equal(await compte("public.saas_app_versions"), 1, "le déclencheur des versions existant a bien gardé la version 1");
});

await t("rejeu de la même commande (double clic, réseau) : rien ne s'applique une 2e fois", async () => {
  const r = await enregistrer({ cle: "geste-0001", version: 2, spec: { type: "site", ecrans: [{ id: "site" }], site: { titre: "REJOUÉ" } } });
  assert.equal(r.statut, "deja"); assert.equal(r.version, 2);
  assert.equal((await db.query("select spec->'site'->>'titre' t from public.saas_apps where id = $1", [A])).rows[0].t, "v2");
  assert.equal(await compte("public.saas_app_operations"), 1);
});

await t("version périmée (autre onglet) : refus, rien n'est écrit", async () => {
  const avant = await etatApps(), n = await compte("public.saas_app_operations");
  const r = await enregistrer({ version: 1, cle: "geste-0002" });
  assert.equal(r.statut, "conflit"); assert.equal(r.version, 2);
  assert.equal(await etatApps(), avant); assert.equal(await compte("public.saas_app_operations"), n); assert.equal(await compte("public.saas_app_operation_cles"), 1);
});

await t("espace qui n'est pas celui du projet : refus, rien n'est écrit", async () => {
  const avant = await etatApps();
  const r = await enregistrer({ ws: WB, version: 2, cle: "geste-0003" });
  assert.equal(r.statut, "espace"); assert.equal(await etatApps(), avant);
});

await t("une opération ne peut pas être rattachée à un autre espace que celui de son projet (clé étrangère)", async () => {
  await assert.rejects(db.query(`insert into public.saas_app_operations (app_id, workspace_id, version_avant, version_apres, auteur, resume, ops) values ($1, $2, 1, 2, 'client', 'x', '[]')`, [A, WB]));
});

await t("échec de l'historique (clé secrète dans les données) : la modification du site est annulée aussi", async () => {
  const avant = await etatApps(), n = await compte("public.saas_app_operations"), nc = await compte("public.saas_app_operation_cles");
  await assert.rejects(enregistrer({ version: 2, cle: "geste-0004", avant: { abc123: "sk_live_" + "51Habc" } }));
  assert.equal(await etatApps(), avant, "le site n'a pas bougé"); assert.equal(await compte("public.saas_app_operations"), n); assert.equal(await compte("public.saas_app_operation_cles"), nc);
});

await t("ménage au-delà de 500 opérations : l'historique est réduit, les clés anti-rejeu restent toutes", async () => {
  let v = 2;
  for (let i = 0; i < 510; i++) { const r = await enregistrer({ version: v, cle: `serie-${String(i).padStart(4, "0")}`, spec: { type: "site", ecrans: [{ id: "site" }], site: { titre: "v" + (v + 1) } } }); assert.equal(r.statut, "ok"); v = r.version; }
  assert.equal(Number((await db.query("select count(*)::int n from public.saas_app_operations where app_id = $1", [A])).rows[0].n), 500);
  assert.equal(await compte("public.saas_app_operation_cles"), 511);
  const r = await enregistrer({ version: v, cle: "geste-0001" });
  assert.equal(r.statut, "deja", "la toute première commande, dont l'opération a été ménagée, ne peut pas être rejouée");
  const r2 = await enregistrer({ version: v, cle: "serie-0000" });
  assert.equal(r2.statut, "deja");
});

await t("droits : un membre lit l'historique de son espace, jamais celui d'un autre, et n'écrit rien", async () => {
  await enregistrer({ app: "00000000-0000-0000-0000-000000000002", ws: WB, version: 7, cle: "autre-espace-01" });
  await db.exec(`set test.uid = '00000000-0000-0000-0000-0000000000a1'; set role authenticated;`);
  try {
    const vus = (await db.query("select distinct workspace_id from public.saas_app_operations")).rows.map((x) => x.workspace_id);
    assert.deepEqual(vus, [WA]);
    await assert.rejects(db.query(`insert into public.saas_app_operations (app_id, workspace_id, version_avant, version_apres, auteur, resume, ops) values ($1, $2, 1, 2, 'client', 'x', '[]')`, [A, WA]));
    await assert.rejects(db.query("select * from public.saas_app_operation_cles"));
    await assert.rejects(db.query("select public.atelier_enregistrer($1,$2,1,'{}'::jsonb,'client',null,'x','[]'::jsonb,'{}',null,null,null)", [A, WA]));
    await assert.rejects(db.query("delete from public.saas_app_operations"));
  } finally { await db.exec("reset role; reset test.uid;"); }
});

if (connexion) await t("simultanéité réelle : deux onglets → un seul passe ; le même geste envoyé 2 puis 8 fois → un « ok », les autres « déjà fait »", async () => {
  const v = (await db.query("select version from public.saas_apps where id = $1", [A])).rows[0].version;
  const [c1, c2] = [await connexion(), await connexion()];
  const appel = (c, cle, titre) => c.query(`select public.atelier_enregistrer($1,$2,$3,$4,'client',null,'x','[]'::jsonb,'{}','{}'::jsonb,'{}'::jsonb,$5) as r`, [A, WA, v, JSON.stringify({ type: "site", ecrans: [{ id: "site" }], site: { titre: titre } }), cle]).then((x) => x.rows[0].r);
  // c1 garde son verrou le temps que c2 arrive : c2 attend, puis voit la nouvelle version
  await c1.query("begin"); const p1 = appel(c1, "simul-aaaa-1", "onglet 1"); const r1 = await p1; const p2 = appel(c2, "simul-bbbb-2", "onglet 2");
  await new Promise((r) => setTimeout(r, 400)); await c1.query("commit"); const r2 = await p2;
  assert.equal(r1.statut, "ok"); assert.equal(r2.statut, "conflit");
  assert.equal((await db.query("select spec->'site'->>'titre' t from public.saas_apps where id = $1", [A])).rows[0].t, "onglet 1");
  // Même geste envoyé deux fois en même temps (double clic) : appliqué une seule fois
  const v2 = v + 1; await c1.query("begin");
  const q1 = await c1.query(`select public.atelier_enregistrer($1,$2,$3,'{"type":"site","ecrans":[{"id":"site"}],"site":{"titre":"double"}}'::jsonb,'client',null,'x','[]'::jsonb,'{}','{}'::jsonb,'{}'::jsonb,'double-clic-01') as r`, [A, WA, v2]).then((x) => x.rows[0].r);
  const q2p = c2.query(`select public.atelier_enregistrer($1,$2,$3,'{"type":"site","ecrans":[{"id":"site"}],"site":{"titre":"double"}}'::jsonb,'client',null,'x','[]'::jsonb,'{}','{}'::jsonb,'{}'::jsonb,'double-clic-01') as r`, [A, WA, v2]).then((x) => x.rows[0].r);
  await new Promise((r) => setTimeout(r, 400)); await c1.query("commit"); const q2 = await q2p;
  assert.equal(q1.statut, "ok"); assert.equal(q2.statut, "deja", "le second envoi du même geste reçoit « déjà fait » : " + q2.statut); assert.equal(q2.version, q1.version, "avec la même version que le premier");
  assert.equal(Number((await db.query("select count(*)::int n from public.saas_app_operations where resume = 'x' and app_id = $1 and version_avant = $2", [A, v2])).rows[0].n), 1);
  // Huit envois simultanés du même geste (réseau qui renvoie) : un seul « ok », sept « déjà fait », aucune erreur
  const v3 = v2 + 1, cs = []; for (let k = 0; k < 8; k++) cs.push(await connexion());
  const rs = await Promise.all(cs.map((c) => c.query(`select public.atelier_enregistrer($1,$2,$3,'{"type":"site","ecrans":[{"id":"site"}],"site":{"titre":"rafale"}}'::jsonb,'client',null,'rafale','[]'::jsonb,'{}','{}'::jsonb,'{}'::jsonb,'rafale-cle-0001') as r`, [A, WA, v3]).then((x) => x.rows[0].r)));
  const st = rs.map((x) => x.statut).sort();
  assert.deepEqual(st, ["deja", "deja", "deja", "deja", "deja", "deja", "deja", "ok"], st.join(","));
  assert.ok(rs.every((x) => x.version === v3 + 1), "tous reçoivent la même version finale");
  assert.equal(Number((await db.query("select count(*)::int n from public.saas_app_operations where resume = 'rafale'")).rows[0].n), 1);
  assert.equal((await db.query("select version from public.saas_apps where id = $1", [A])).rows[0].version, v3 + 1);
  for (const c of cs) await c.end();
  await c1.end(); await c2.end();
});

await t("retour en arrière : tout disparaît, les sites gardent leur contenu", async () => {
  const sites = (await db.query("select id, spec, version from public.saas_apps order by id")).rows;
  await db.exec(retour);
  const reste = (await db.query("select count(*)::int n from pg_class where relname in ('saas_app_operations','saas_app_operation_cles','saas_apps_id_workspace')")).rows[0].n;
  const fn = (await db.query("select count(*)::int n from pg_proc where proname in ('atelier_enregistrer','saas_app_operations_menage')")).rows[0].n;
  assert.equal(reste, 0); assert.equal(fn, 0);
  assert.deepEqual((await db.query("select id, spec, version from public.saas_apps order by id")).rows, sites);
});

await t("la migration se réapplique proprement après un retour en arrière", async () => { await db.exec(migration); assert.equal((await enregistrer({ version: (await db.query("select version from public.saas_apps where id=$1", [A])).rows[0].version, cle: "apres-retour-1" })).statut, "ok"); });

await db.fin();
console.log(`\n${process.env.PG_URL ? "Postgres local isolé" : "PGlite"} — MIGRATION : ${ok} vérifications réussies${process.exitCode ? ", au moins un échec" : ", aucun échec"}`);
