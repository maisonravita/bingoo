// Sauvegarde de secours (sans mot de passe de base) : chaque table du schéma public, ligne par ligne en JSON,
// lue par l'API d'administration Supabase. Sert quand pg_dump ne peut pas se connecter.
// Sortie : un fichier par table dans ./sauvegarde/<table>.ndjson + schema.sql (définitions des tables et fonctions).
import { mkdirSync, writeFileSync, appendFileSync } from "node:fs";
const REF = "fbsjbnnmzazylmquzryo", TOK = process.env.SUPABASE_ACCESS_TOKEN;
if (!TOK) { console.log("SUPABASE_ACCESS_TOKEN absent"); process.exit(1); }
async function q(sql, essai = 0) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${TOK}`, "Content-Type": "application/json", "User-Agent": "bingoo-ci" }, body: JSON.stringify({ query: sql }) });
  if (r.status === 429 || r.status >= 500) { if (essai > 5) throw new Error(`API ${r.status}`); await new Promise((s) => setTimeout(s, 3000 * (essai + 1))); return q(sql, essai + 1); }
  if (!r.ok) throw new Error(`API ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
mkdirSync("sauvegarde", { recursive: true });
// LEGER=1 (chaque jour) : tout ce qui appartient aux membres, sans le catalogue public, qui se reconstruit et pèse 95 % de la base
const CATALOGUE = /^(_|explorer_|radar_|saas$|saas_(trustmrr|visibilite|releves|evenements|emails|pages|decortique))/;
const tables = (await q("select tablename t from pg_tables where schemaname = 'public' order by 1")).map((x) => x.t).filter((t) => process.env.LEGER !== "1" || !CATALOGUE.test(t));
// Comptes de connexion : sans eux, un membre restauré ne pourrait plus entrer. Rangés à part, dans la copie chiffrée.
mkdirSync("sauvegarde/connexion", { recursive: true });
for (const t of ["users", "identities"]) { const l = await q(`select translate(row_to_json(x)::text, chr(10) || chr(13), '  ') j from auth.${t} x`); writeFileSync(`sauvegarde/connexion/${t}.ndjson`, l.map((x) => x.j + "\n").join("")); console.log(`connexion/${t} : ${l.length}`); }
let total = 0;
for (const t of tables) {
  const f = `sauvegarde/${t}.ndjson`; writeFileSync(f, "");
  let n = 0;
  // Pages de 2 000 lignes, dans l'ordre physique (stable pendant la lecture)
  for (let k = 0; ; k++) {
    const rows = await q(`select translate(row_to_json(x)::text, chr(10) || chr(13), '  ') j from (select * from public."${t.replace(/"/g, '""')}" order by ctid limit 2000 offset ${k * 2000}) x`);
    if (!rows.length) break;
    appendFileSync(f, rows.map((r) => r.j).join("\n") + "\n"); n += rows.length;
    if (rows.length < 2000) break;
  }
  total += n; console.log(`${t} : ${n}`);
}
const fns = await q("select string_agg(pg_get_functiondef(p.oid), E';\n\n' order by p.proname) d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and not exists (select 1 from pg_depend x where x.objid = p.oid and x.deptype = 'e')");
writeFileSync("sauvegarde/fonctions.sql", "set check_function_bodies = off;\n" + (fns[0]?.d ?? "") + ";\n");
// Définition des tables : la copie se restaure seule, avec scripts/restaurer-json.sh
mkdirSync("sauvegarde/schema", { recursive: true });
const ecrire = async (f, sql) => writeFileSync(`sauvegarde/schema/${f}.sql`, (await q(sql)).map((x) => x.d).filter(Boolean).join("\n") + "\n");
const T = "c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not exists (select 1 from pg_depend x where x.objid = c.oid and x.deptype = 'e')";
await ecrire("1-types", "select format('create type public.%I as enum (%s);', t.typname, (select string_agg(quote_literal(enumlabel), ', ' order by enumsortorder) from pg_enum e where e.enumtypid = t.oid)) d from pg_type t where t.typnamespace = 'public'::regnamespace and t.typtype = 'e' union all select format('create sequence if not exists public.%I;', c.relname) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'S'");
// Schéma à part « mingoo_v1 » : une fonction appelée par un déclencheur (ses 2 tables ne servent plus)
await ecrire("1-mingoo", "select 'create schema if not exists mingoo_v1;' d union all select pg_get_functiondef(p.oid) || ';' from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'mingoo_v1' and p.prokind = 'f'");
await ecrire("2-tables", `select format('create table public.%I (%s);', c.relname, string_agg(format('%I %s%s%s', a.attname, format_type(a.atttypid, a.atttypmod), case when a.attgenerated = 's' then ' generated always as (' || pg_get_expr(d.adbin, d.adrelid) || ') stored' when a.attidentity <> '' then ' generated ' || case a.attidentity when 'a' then 'always' else 'by default' end || ' as identity' else '' end, case when a.attnotnull then ' not null' else '' end), ', ' order by a.attnum)) d from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped left join pg_attrdef d on d.adrelid = c.oid and d.adnum = a.attnum where ${T} group by c.oid, c.relname order by c.relname`);
await ecrire("3-defauts", `select format('alter table public.%I alter column %I set default %s;', c.relname, a.attname, pg_get_expr(d.adbin, d.adrelid)) d from pg_class c join pg_attrdef d on d.adrelid = c.oid join pg_attribute a on a.attrelid = c.oid and a.attnum = d.adnum where ${T} and a.attgenerated = ''`);
await ecrire("4-contraintes", `select format('alter table public.%I add constraint %I %s;', c.relname, k.conname, pg_get_constraintdef(k.oid)) d from pg_constraint k join pg_class c on c.oid = k.conrelid where ${T} and k.contype in ('p','u','c','f','x') and not (k.contype = 'f' and k.confrelid <> 0 and (select relnamespace from pg_class where oid = k.confrelid) <> 'public'::regnamespace) order by array_position(array['p','u','x','c','f'], k.contype::text), 1`);
await ecrire("5-index", `select pg_get_indexdef(i.indexrelid) || ';' d from pg_index i join pg_class c on c.oid = i.indrelid where ${T} and not exists (select 1 from pg_constraint k where k.conindid = i.indexrelid and k.contype in ('p','u','x'))`);
await ecrire("6-politiques", `select format('alter table public.%I enable row level security;', c.relname) d from pg_class c where ${T} and c.relrowsecurity union all select format('create policy %I on public.%I as %s for %s to %s%s%s;', policyname, tablename, permissive, cmd, array_to_string(roles, ', '), coalesce(' using (' || qual || ')', ''), coalesce(' with check (' || with_check || ')', '')) from pg_policies where schemaname = 'public'`);
await ecrire("7-declencheurs", `select pg_get_triggerdef(t.oid) || ';' d from pg_trigger t join pg_class c on c.oid = t.tgrelid where ${T} and not t.tgisinternal`);
await ecrire("8-vues", "select format('create %sview public.%I%s as %s', case c.relkind when 'm' then 'materialized ' else '' end, c.relname, coalesce(' with (' || array_to_string(c.reloptions, ', ') || ')', ''), pg_get_viewdef(c.oid)) d from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('v','m') order by c.oid");
// Droits : une base restaurée ne doit jamais être plus ouverte que l'originale
await ecrire("9-droits", `select format('revoke all on function %s from public;', p.oid::regprocedure) d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proacl is not null and not exists (select 1 from pg_depend x where x.objid = p.oid and x.deptype = 'e')
 union all select format('grant execute on function %s to %s;', p.oid::regprocedure, case when a.grantee = 0 then 'public' else quote_ident(a.grantee::regrole::text) end) from pg_proc p, aclexplode(p.proacl) a where p.pronamespace = 'public'::regnamespace and (a.grantee = 0 or a.grantee::regrole::text in ('anon','authenticated','service_role')) and not exists (select 1 from pg_depend x where x.objid = p.oid and x.deptype = 'e')
 union all select format('grant %s on public.%I to %I;', a.privilege_type, c.relname, a.grantee::regrole::text) from pg_class c, aclexplode(c.relacl) a where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','v','m','S') and a.grantee <> 0 and a.grantee::regrole::text in ('anon','authenticated','service_role')`);
// Tâches programmées : gardées pour mémoire, à relancer à la main (jamais pendant un essai de restauration)
await ecrire("taches-programmees", "select '-- ' || jobname || ' [' || schedule || ']' || chr(10) || command d from cron.job order by jobname");
console.log(`\n${tables.length} tables, ${total} lignes`);
