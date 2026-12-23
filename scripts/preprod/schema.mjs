// Structure de la base (tables, règles, fonctions), SANS aucune donnée ni aucun secret, pour ouvrir une préproduction vide.
// lireStructure : lecture seule, avec l'accès déjà utilisé par les sauvegardes. enSql : le script qui la recrée sur une base neuve.
export const REQUETE = `with rel as (select c.oid, c.relname, c.relkind, c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and not exists (select 1 from pg_depend d where d.objid=c.oid and d.deptype='e'))
select json_build_object(
'types',(select json_agg(json_build_object('n',t.typname,'v',(select json_agg(enumlabel order by enumsortorder) from pg_enum where enumtypid=t.oid))) from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typtype='e'),
'sequences',(select json_agg(relname) from rel where relkind='S'),
'tables',(select json_agg(json_build_object('n',r.relname,'rls',r.relrowsecurity,'c',(select json_agg(json_build_object('n',a.attname,'t',format_type(a.atttypid,a.atttypmod),'nn',a.attnotnull,'d',pg_get_expr(ad.adbin,ad.adrelid),'i',a.attidentity,'g',a.attgenerated) order by a.attnum) from pg_attribute a left join pg_attrdef ad on ad.adrelid=a.attrelid and ad.adnum=a.attnum where a.attrelid=r.oid and a.attnum>0 and not a.attisdropped)) order by r.relname) from rel r where relkind in ('r','p')),
'constraints',(select json_agg(json_build_object('t',r.relname,'n',k.conname,'k',k.contype,'d',pg_get_constraintdef(k.oid))) from pg_constraint k join rel r on r.oid=k.conrelid where k.contype in ('p','u','f','c')),
'indexes',(select json_agg(pg_get_indexdef(i.indexrelid)) from pg_index i join rel r on r.oid=i.indrelid where not exists (select 1 from pg_constraint k where k.conindid=i.indexrelid and k.contype in ('p','u','x'))),
'views',(select json_agg(json_build_object('n',relname,'k',relkind,'d',pg_get_viewdef(oid))) from rel where relkind in ('v','m')),
'functions',(select json_agg(pg_get_functiondef(p.oid)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind in ('f','p') and not exists (select 1 from pg_depend d where d.objid=p.oid and d.deptype='e')),
'annexes',(select json_agg(pg_get_functiondef(p.oid)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='mingoo_v1' and p.prokind='f'),
'triggers',(select json_agg(pg_get_triggerdef(t.oid)) from pg_trigger t join rel r on r.oid=t.tgrelid where not t.tgisinternal),
'policies',(select json_agg(json_build_object('t',tablename,'n',policyname,'p',permissive,'r',roles,'c',cmd,'q',qual,'w',with_check)) from pg_policies where schemaname='public')) j`;
const id = (x) => '"' + String(x).replace(/"/g, '""') + '"', L = (x) => x ?? [];
/** Une instruction par élément : celles qui dépendent d'un service absent (cron, coffre) peuvent être laissées de côté et listées. */
export function enSql(s) {
  const o = ["set check_function_bodies = off", "set search_path = public, extensions"];
  for (const t of L(s.types)) o.push(`create type public.${id(t.n)} as enum (${t.v.map((v) => `'${v.replace(/'/g, "''")}'`).join(", ")})`);
  const identites = new Set(L(s.tables).flatMap((t) => t.c.filter((c) => c.i).map((c) => `${t.n}_${c.n}_seq`)));
  for (const q of L(s.sequences)) if (!identites.has(q)) o.push(`create sequence if not exists public.${id(q)}`);
  const col = (c, t, tard) => `${id(c.n)} ${c.t}${c.i ? ` generated ${c.i === "a" ? "always" : "by default"} as identity` : c.g ? ` generated always as (${c.d}) stored` : c.d && !tard ? ` default ${c.d}` : ""}${c.nn ? " not null" : ""}`;
  // Les valeurs par défaut qui appellent une fonction du projet viennent après les fonctions
  const tard = (c) => c.d && !c.g && !/^(?:'|\(?-?\d|now\(\)|true|false|gen_random_uuid\(\)|CURRENT_|nextval\(|ARRAY\[|\(now\(\))/i.test(c.d);
  // Une colonne calculée a besoin de sa fonction avant la table
  const nomF = (f) => /FUNCTION public\.(\w+)/i.exec(f)?.[1], calculees = L(s.tables).flatMap((t) => t.c.filter((c) => c.g).map((c) => c.d)).join(" "), avant = L(s.functions).filter((f) => calculees.includes(nomF(f) + "("));
  for (const n of new Set([...L(s.functions).join(" ").matchAll(/\b(mingoo_v1)\./g)].map((m) => m[1]))) o.push(`create schema if not exists ${n}`);
  o.push(...L(s.annexes), ...avant); for (const t of L(s.tables)) o.push(`create table public.${id(t.n)} (${t.c.map((c) => col(c, t, tard(c))).join(", ")})`);
  o.push(...L(s.functions).filter((f) => !avant.includes(f)));
  for (const t of L(s.tables)) for (const c of t.c.filter(tard)) o.push(`alter table public.${id(t.n)} alter column ${id(c.n)} set default ${c.d}`);
  const vue = (v) => `create ${v.k === "m" ? "materialized " : ""}view public.${id(v.n)} as ${v.d.replace(/;\s*$/, "")}`;
  for (const k of ["p", "u", "c", "index", "f"]) if (k === "index") o.push(...L(s.views).map(vue), ...L(s.indexes)); else for (const c of L(s.constraints).filter((x) => x.k === k)) o.push(`alter table public.${id(c.t)} add constraint ${id(c.n)} ${c.d}`);
  o.push(...L(s.triggers)); for (const t of L(s.tables).filter((x) => x.rls)) o.push(`alter table public.${id(t.n)} enable row level security`);
  for (const p of L(s.policies)) { const r = Array.isArray(p.r) ? p.r : String(p.r).replace(/[{}]/g, "").split(","); o.push(`create policy ${id(p.n)} on public.${id(p.t)} as ${p.p} for ${p.c} to ${r.join(", ")}${p.q ? ` using (${p.q})` : ""}${p.w ? ` with check (${p.w})` : ""}`); }
  return o;
}
export async function lireStructure({ ref, jeton }) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, { method: "POST", headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: REQUETE, read_only: true }) });
  if (!r.ok) throw new Error("Structure illisible : " + r.status); return (await r.json())[0].j;
}
