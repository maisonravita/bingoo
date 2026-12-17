import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
const ids = Object.fromEntries(['legacy','free','pro','build','expired','stranger','proAds'].map((k,i)=>[k,'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0')]));
await db.exec(`
create role anon; create role authenticated; create role service_role bypassrls;
create table public.workspaces(id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), profile jsonb default '{}', plan text default 'essai', plan_status text, stripe_subscription text, period_end timestamptz);
create function public.is_member(ws uuid) returns boolean language sql as $$select ws::text <> '${ids.stranger}' and current_user <> 'anon'$$;
create table public.dossiers_projet(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references workspaces(id));
grant select,insert on dossiers_projet to authenticated;
grant select on workspaces to authenticated;
grant update(profile) on workspaces to authenticated;
insert into workspaces(id,created_at,plan,plan_status,stripe_subscription,period_end) values
('${ids.legacy}','2026-12-01','entrepreneur','active','sub_legacy',now()+interval '1 month'),
('${ids.free}','2026-12-16 23:00:00Z','essai',null,null,null),
('${ids.pro}','2026-12-16 23:00:00Z','bingoo_pro','active','sub_pro',now()+interval '1 month'),
('${ids.build}','2026-12-16 23:00:00Z','bingoo_build','active','sub_build',now()+interval '1 month'),
('${ids.expired}','2026-12-16 23:00:00Z','bingoo_pro','active','sub_expired',now()-interval '1 day'),
('${ids.stranger}','2026-12-16 23:00:00Z','essai',null,null,null);
create table public.saas(id uuid primary key default gen_random_uuid(),domaine text,nom text,categorie text,statut text);
create table public.saas_pubs(saas_id uuid references saas(id),ext_id text,page_name text,body text,titre text,snapshot_url text,plateformes text[],started date,stopped date,reach numeric,langues text[],last_seen date);
insert into saas(domaine,nom,categorie,statut) select 'saas'||i||'.example','SaaS '||i,'CRM','ok' from generate_series(1,8) i;
insert into saas_pubs(saas_id,ext_id,body,started,last_seen) select id,domaine||':'||i,'Ad '||i,current_date-i,current_date from saas cross join generate_series(1,8) i;
create function public.explorer_catalogue_v7(ws uuid,p jsonb) returns jsonb language sql as $$select '{"cartes":[{"domaine":"legacy.example"}]}'::jsonb$$;
grant execute on function public.explorer_catalogue_v7(uuid,jsonb) to authenticated;
create function public.saas_fiche(ws uuid,d text) returns jsonb language sql security definer as $$select '{"saas":{"nom":"Legacy"}}'::jsonb$$;
create function public.saas_pubs_de(ws uuid,d text) returns table(ext_id text) language sql security definer as $$select 'legacy-ad'::text$$;
create function public.saas_pubs_niche(ws uuid,cat text default null,tag text default null) returns jsonb language sql security definer as $$select '{"pubs":[{"ext_id":"legacy-ad"}]}'::jsonb$$;
revoke all on function public.saas_fiche(uuid,text),public.saas_pubs_de(uuid,text),public.saas_pubs_niche(uuid,text,text) from public,anon;
grant execute on function public.saas_fiche(uuid,text),public.saas_pubs_de(uuid,text),public.saas_pubs_niche(uuid,text,text) to authenticated;

`);
const path=new URL('../../supabase/migrations/20261217110000_bingoo_v1_droits.sql',import.meta.url);
try { await db.exec(readFileSync(path,'utf8')); } catch(e) { if(e.code !== 'ENOENT') throw e; }
const sql = async (q,params=[]) => (await db.query(q,params)).rows;
const plan = async id => (await sql('select public.bingoo_v1_plan($1::uuid) plan',[id]))[0].plan;
const reserve = async (id,kind,domain,item='') => (await sql('select public.bingoo_v1_reserver($1::uuid,$2,$3,$4) ok',[id,kind,domain,item]))[0].ok;
assert.equal(await plan(ids.legacy),'legacy');
assert.equal(await plan(ids.free),'free');
assert.equal(await plan(ids.pro),'pro');
assert.equal(await plan(ids.build),'build');
assert.equal(await plan(ids.expired),'free');
assert.equal(await reserve(ids.free,'fiche','x.example'),false);
for(let i=1;i<=50;i++) assert.equal(await reserve(ids.pro,'fiche','x'+i+'.example'),true);
assert.equal(await reserve(ids.pro,'fiche','www.X1.example'),true);
assert.equal(await reserve(ids.pro,'fiche','x51.example'),false);
for(let i=1;i<=10;i++) assert.equal(await reserve(ids.pro,'rapport','x'+i+'.example'),true);
assert.equal(await reserve(ids.pro,'rapport','x11.example'),false);
assert.equal(await reserve(ids.pro,'rapport','x1.example'),true);
assert.equal(await reserve(ids.pro,'publicite','a.example','ad1'),true);
assert.equal(await reserve(ids.pro,'publicite','a.example','ad1'),true);
for(let i=2;i<=5;i++) assert.equal(await reserve(ids.pro,'publicite','a.example','ad'+i),true);
assert.equal(await reserve(ids.pro,'publicite','a.example','ad6'),false);
for(let i=1;i<=5;i++) for(let j=1;j<=5;j++) assert.equal(await reserve(ids.pro,'publicite','b'+i+'.example','ad'+j),true);
assert.equal(await reserve(ids.pro,'publicite','b6.example','ad1'),false);
for(let i=1;i<=60;i++) assert.equal(await reserve(ids.build,'fiche','x'+i+'.example'),true);
assert.equal(await reserve(ids.build,'rapport','z.example'),true);
await db.exec(`insert into workspaces(id,plan,plan_status,stripe_subscription,period_end) values ('${ids.proAds}','bingoo_pro','active','sub_pro_ads',now()+interval '1 month');`);
assert.equal(await plan(ids.proAds),'pro');
assert.equal((await sql("select bingoo_generation from workspaces where id=$1",[ids.proAds]))[0].bingoo_generation,'v1');
assert.equal(await reserve(ids.proAds,'rapport','www.Y.example'),true);
assert.equal((await sql("select count(*)::int n from bingoo_v1_usage where workspace_id=$1",[ids.proAds]))[0].n,2);
await db.exec(`update workspaces set profile='{"onboarding_v1":{"version":1,"selectedPlan":"bingoo_build"}}' where id='${ids.free}'`);
assert.equal(await plan(ids.free),'free');
await db.exec(`update workspaces set plan='entrepreneur',plan_status='active',stripe_subscription='sub_fake',period_end=now()+interval '1 month' where id='${ids.free}'`);
assert.equal(await plan(ids.free),'free','un achat legacy ne transforme pas le nouveau Free');
await db.exec("set role authenticated");
assert.equal((await sql("select has_function_privilege(current_user,'public.bingoo_v1_reserver(uuid,text,text,text)','execute') ok"))[0].ok,false);
assert.equal((await sql("select has_table_privilege(current_user,'public.bingoo_v1_usage','select') ok"))[0].ok,false);
assert.equal((await sql("select public.bingoo_v1_droits($1::uuid) d",[ids.pro]))[0].d.plan,'pro');
await assert.rejects(sql("select public.bingoo_v1_droits($1::uuid)",[ids.stranger]),/Accès refusé/);
await assert.rejects(sql("select public.explorer_catalogue_v7($1::uuid,'{}')",[ids.free]),/abonnement/i);
assert.equal((await sql("select public.explorer_catalogue_v7($1::uuid,'{}') d",[ids.legacy]))[0].d.cartes[0].domaine,'legacy.example');
for (const id of [ids.free,ids.pro,ids.build]) {
  await assert.rejects(sql("select public.saas_fiche($1::uuid,'x.example')",[id]),/accès V1/i);
  await assert.rejects(sql("select * from public.saas_pubs_de($1::uuid,'x.example')",[id]),/accès V1/i);
  await assert.rejects(sql("select public.saas_pubs_niche($1::uuid)",[id]),/accès V1/i);
}
assert.equal((await sql("select public.saas_fiche($1::uuid,'x.example') d",[ids.legacy]))[0].d.saas.nom,'Legacy');
assert.equal((await sql("select * from public.saas_pubs_de($1::uuid,'x.example')",[ids.legacy]))[0].ext_id,'legacy-ad');
assert.equal((await sql("select public.saas_pubs_niche($1::uuid) d",[ids.legacy]))[0].d.pubs[0].ext_id,'legacy-ad');
await assert.rejects(sql('insert into dossiers_projet(workspace_id) values($1)',[ids.free]),/abonnement/i);
for(let i=0;i<3;i++)await sql('insert into dossiers_projet(workspace_id) values($1)',[ids.pro]);
await assert.rejects(sql('insert into dossiers_projet(workspace_id) values($1)',[ids.pro]),/3 projets/);
const replay=(await sql('select id from dossiers_projet where workspace_id=$1 limit 1',[ids.pro]))[0].id;
await assert.rejects(sql('insert into dossiers_projet(id,workspace_id) values($1,$2)',[replay,ids.pro]),e=>e.code==='23505');
await assert.rejects(sql("update workspaces set bingoo_generation='legacy' where id=$1",[ids.free]),/permission denied|Régime réservé/);
for(let i=1;i<=6;i++){
  const p=(await sql('select public.bingoo_v1_publicites($1::uuid,$2,0) d',[ids.proAds,'saas'+i+'.example']))[0].d;
  assert.equal(p.pubs.length,5);
}
assert.equal((await sql('select public.bingoo_v1_publicites($1::uuid,$2,0) d',[ids.proAds,'saas1.example']))[0].d.pubs.length,5);
assert.equal((await sql('select public.bingoo_v1_publicites($1::uuid,$2,0) d',[ids.proAds,'saas7.example']))[0].d.pubs.length,0);
assert.equal((await sql('select public.bingoo_v1_droits($1::uuid) d',[ids.proAds]))[0].d.utilisation.publicites,30);
for(let i=0;i<10;i++)await sql('insert into dossiers_projet(workspace_id) values($1)',[ids.build]);
await assert.rejects(sql('insert into dossiers_projet(workspace_id) values($1)',[ids.build]),/10 projets/);
await sql('insert into dossiers_projet(workspace_id) values($1)',[ids.legacy]);
await assert.rejects(sql('select public.bingoo_v1_publicites($1::uuid,$2,0)',[ids.free,'saas1.example']),/abonnement/i);
const ads=(await sql('select public.bingoo_v1_publicites($1::uuid,$2,0) d',[ids.build,'saas1.example']))[0].d;
assert.equal(ads.pubs.length,8);
await db.exec('reset role');
await db.exec(`update workspaces set plan_status='past_due' where id='${ids.pro}'`);
assert.equal(await reserve(ids.pro,'fiche','x1.example'),false);
await db.exec(`update workspaces set plan='bingoo_pro' where id='${ids.build}'`);
assert.equal(await reserve(ids.build,'fiche','new.example'),false);
await db.exec(readFileSync(path,'utf8')); // réexécution non destructive
assert.equal(await plan(ids.legacy),'legacy');
await db.close();
console.log('Bingoo V1 : cohorte, contrat actif, plafonds, refus directs, dossiers, pubs, impayés, downgrade et idempotence OK');
