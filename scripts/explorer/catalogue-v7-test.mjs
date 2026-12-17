import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
await db.exec(`
create role anon; create role authenticated; create role service_role bypassrls;
create table saas(id uuid default gen_random_uuid(),domaine text primary key, nom text, categorie text, pays text, tags text[], pitch_fr jsonb, description text, succes jsonb, trustmrr jsonb, statut text, prix_affiche text, revenu_suspect boolean, vignette_sombre boolean, image text, prix_entree_eur numeric, gratuit boolean);
create table explorer_reussites_v2(domaine text primary key,nom text,categorie text,pays text,tags text[],fait text,pour_qui text,probleme text,revenu_30j numeric,croissance_30j text,prix text,fonde date,source text,verifie_at timestamptz,a_vendre boolean,recherche tsvector);
create table explorer_accueil_cache(cle text primary key,data jsonb,at timestamptz);
create function is_member(ws uuid) returns boolean language sql as $$select ws='11111111-1111-1111-1111-111111111111'::uuid$$;
create function saas_acces() returns boolean language sql as $$select coalesce(current_setting('app.paid',true),'off')='on'$$;
create function saas_liste_ok() returns boolean language sql as $$select true$$;
create table saas_vitrine(id uuid primary key,en_clair boolean not null default false);
create view saas_liste as select s.*,not (saas_acces() or coalesce(v.en_clair,false)) as vitrine from saas s left join saas_vitrine v on v.id=s.id where s.statut='ok' and (saas_acces() or v.id is not null) and saas_liste_ok();
insert into saas(domaine,nom,categorie,statut,succes,description,revenu_suspect) values
 ('alpha.example','Alpha','CRM','ok','{"type":"revenu_verifie","source":"https://trustmrr.com/startup/alpha","revenu_30j":5000,"verifie_at":"2026-12-15T12:00:00Z","fonde":"2026-10-01"}','Software',false),
 ('www.alpha.example','Alpha duplicate','CRM','ok',null,'Duplicate',false),
 ('free.example','Free','CRM','ok',null,'Software',false),
 ('paid.example','Paid','CRM','ok',null,'Software',false),
 ('suspect.example','Suspect','CRM','ok','{"type":"revenu_verifie","source":"https://trustmrr.com/startup/suspect","revenu_30j":7000,"verifie_at":"2026-12-15T12:00:00Z"}','Suspect',true),
 ('casino.example','Casino','CRM','ok',null,'Gambling',false),
 ('mrr.example','MRR only','CRM','ok','{"type":"revenu_verifie","source":"https://trustmrr.com/startup/mrr","mrr":500000,"verifie_at":"2026-12-15T12:00:00Z"}','Software',false);
insert into saas_vitrine(id) select id from saas where domaine='free.example';
`);
await db.exec(readFileSync(new URL('../../supabase/migrations/20261216150000_explorer_catalogue_v7.sql',import.meta.url),'utf8'));
await db.exec(readFileSync(new URL('../../supabase/migrations/20261216160000_explorer_catalogue_v7_rapide.sql',import.meta.url),'utf8'));
const get=async (p={},ws='11111111-1111-1111-1111-111111111111')=>(await db.query('select explorer_catalogue_v7($1::uuid,$2::jsonb) d',[ws,JSON.stringify(p)])).rows[0].d;
let d=await get();assert.equal(d.total,2);assert.equal(d.trustmrr,1);assert.equal(d.bingoo,1);assert.equal(d.cartes[0].revenu_30j,5000);assert.equal(d.cartes[1].verrouille,true);
await db.exec("set app.paid='on'");d=await get();assert.equal(d.total,4);assert.equal(d.cartes.filter(c=>c.domaine==='alpha.example').length,1);assert.equal(d.cartes.find(c=>c.domaine==='mrr.example').revenu_30j,null);assert.equal((await get({source:'trustmrr'})).total,2);assert.equal((await get({q:'paid'})).total,1);assert.equal((await get({revenu_min:1000})).total,1);assert.equal((await get({categorie:'absent'})).total,0);
await assert.rejects(get({},'22222222-2222-2222-2222-222222222222'),/Accès refusé/);
await db.exec(`update saas set succes=succes||'{"revenu_30j":8000,"verifie_at":"2026-12-16T12:00:00Z"}' where domaine='alpha.example';`);
assert.equal((await get({source:'trustmrr'})).cartes[0].revenu_30j,8000);
await db.exec(`update saas set succes=succes||'{"revenu_30j":10,"verifie_at":"2026-12-14T12:00:00Z"}' where domaine='alpha.example';`);
assert.equal((await get({source:'trustmrr'})).cartes[0].revenu_30j,8000);
await db.exec(`insert into saas(domaine,nom,categorie,statut,succes) values ('new.example','New','CRM','ok','{"type":"revenu_verifie","source":"https://trustmrr.com/startup/new","revenu_30j":3000,"verifie_at":"2026-12-16T12:00:00Z"}')`);
assert.equal((await get({source:'trustmrr'})).total,3);
await db.exec(`update saas set succes=succes||'{"revenu_30j":null,"verifie_at":"2026-12-17T12:00:00Z"}' where domaine='new.example';`);
assert.equal((await get({source:'trustmrr'})).total,3);assert.equal((await get({source:'trustmrr'})).cartes.find(c=>c.domaine==='new.example').revenu_30j,null);
await db.exec(`update saas set statut='retire' where domaine='paid.example'`);assert.equal((await get({q:'paid'})).total,0);
await db.exec(`update saas set statut='ok', description='A unique search term pineapple' where domaine='paid.example'`);assert.equal((await get({q:'pineapple'})).total,1);
await db.exec(`update saas set description='casino' where domaine='paid.example'`);assert.equal((await get({q:'paid'})).total,0);
await db.exec(`set app.paid='off'; update saas_vitrine set en_clair=true`);assert.equal((await get({q:'free'})).cartes[0].verrouille,false);
await db.exec(`delete from saas_vitrine`);assert.equal((await get({q:'free'})).total,0);
assert.equal((await db.query("select has_table_privilege('authenticated','public.explorer_catalogue_v7_index','select') as ok")).rows[0].ok,false);
await db.exec(`set app.paid='on'; create or replace view saas_liste as select s.*,not (saas_acces() or coalesce(v.en_clair,false)) as vitrine from saas s left join saas_vitrine v on v.id=s.id where s.statut='ok' and s.domaine<>'mrr.example' and (saas_acces() or v.id is not null) and saas_liste_ok()`);
assert.equal((await get({q:'mrr only'})).total,0); // Les droits changent : retour à la vraie vue.
console.log('SQL : fusion, dédoublonnage, droits, filtres, vrais revenus, mises à jour et historique OK');
// Le nouvel aperçu est réservé une seule fois en base et invisible depuis les rôles publics.
await db.exec("create table public.workspaces(id uuid primary key); insert into public.workspaces values ('11111111-1111-1111-1111-111111111111'),('22222222-2222-2222-2222-222222222222');");
const migrationPreview=readFileSync(new URL('../../supabase/migrations/20261216230000_onboarding_two_saas.sql',import.meta.url),'utf8');
await db.exec(migrationPreview);await db.exec(migrationPreview);
await db.exec("set role service_role;");
const reserver=(ws,cartes)=>db.query("insert into public.onboarding_saas_previews(workspace_id,snapshot) values ($1,$2::jsonb) on conflict(workspace_id) do nothing", [ws,JSON.stringify({cartes})]);
const premier='11111111-1111-1111-1111-111111111111',second='22222222-2222-2222-2222-222222222222';
await reserver(premier,[{domaine:"a.example"},{domaine:"b.example"}]);
await reserver(premier,[{domaine:"c.example"},{domaine:"d.example"}]);
assert.deepEqual((await db.query("select snapshot from public.onboarding_saas_previews")).rows[0].snapshot.cartes,[{domaine:"a.example"},{domaine:"b.example"}]);
await assert.rejects(reserver(second,[1,2,3]),/check constraint/i);
await assert.rejects(reserver(second,[]),/check constraint/i);
await db.exec("reset role; set role authenticated;");
await assert.rejects(db.query("select snapshot from public.onboarding_saas_previews"),/permission denied/i);
await assert.rejects(reserver(second,[{domaine:"x.example"}]),/permission denied/i);
await db.exec("reset role; set role anon;");
await assert.rejects(db.query("select snapshot from public.onboarding_saas_previews"),/permission denied/i);
await db.exec("reset role;");
console.log("SQL : accès service-role, RLS, limite deux fiches, réservation immuable OK");
// Régression de production : un objectif 3 000 doit interroger toutes les
// lignes et privilégier les valeurs proches, pas les plus grosses.
await db.exec(String.raw`create function public.explorer_croissance_num(t text) returns numeric language sql immutable as $$ select case when t ~ '^[+-]?[0-9]+(\.[0-9]+)?%$' then replace(t,'%','')::numeric end $$;`);
await db.exec(`insert into public.explorer_reussites_v2(domaine,nom,categorie,revenu_30j,croissance_30j,fonde,verifie_at) values
 ('1lookup.io','1Lookup','Analytics',486785,'-12.2%',current_date-100,now()),
 ('proche-a.test','A','Analytics',3010,'10%',current_date-100,now()),
 ('www.proche-a.test','A duplicate','Analytics',3010,'10%',current_date-100,now()),
 ('proche-b.test','B','Analytics',2950,'10%',current_date-100,now()),
 ('autre.test','Autre','Analytics',4400,'10%',current_date-100,now()),
 ('trop-petit.test','Petit','Analytics',1499,'10%',current_date-100,now()),
 ('trop-grand.test','Grand','Analytics',4501,'10%',current_date-100,now()),
 ('non-verifie.test','Non vérifié','Analytics',3000,'10%',current_date-100,null),
 ('ancien.test','Ancien','Analytics',3100,'10%',current_date-900,now()),
 ('recul.test','Recul','Analytics',3020,'-1%',current_date-100,now()),
 ('autre-cat.test','Autre catégorie','CRM',3000,'10%',current_date-100,now());`);
const migCible=readFileSync(new URL('../../supabase/migrations/20261216233500_onboarding_objectif.sql',import.meta.url),'utf8');
await db.exec(migCible);await db.exec(migCible);
const cibler=async(p)=>(await db.query("select public.onboarding_saas_cibles_v2($1::jsonb) d",[JSON.stringify(p)])).rows[0].d;
const paramsCible={objectif:3000,categorie:"Analytics",jeune:true};
let cible=await cibler({...paramsCible,cartes:true});
assert.equal(cible.total,3);
assert.deepEqual(cible.lignes.map(c=>c.revenu_30j),[3010,2950,4400]);
assert.deepEqual((await cibler(paramsCible)).lignes,[]);
assert.equal((await cibler(paramsCible)).total,3);
assert.equal((await cibler({objectif:3000,categorie:"inexistante",cartes:true})).total,0);
assert.equal((await cibler({...paramsCible,jeune:false,cartes:true})).total,5);
// La première réservation trop haute est réparée, mais pas une réservation valide/V2.
await db.exec("delete from onboarding_saas_previews;");
await db.query("insert into onboarding_saas_previews values ($1,$2::jsonb,now()),($3,$4::jsonb,now())",[premier,JSON.stringify({cartes:[{revenu_30j:486785}],filtres:{revenu_min:3000}}),second,JSON.stringify({cartes:[{revenu_30j:3100}],filtres:{revenu_min:3000}})]);
await db.exec("set role service_role;");
assert.equal((await db.query("select public.onboarding_saas_reservation_v2($1) d",[premier])).rows[0].d,null);
assert.equal((await db.query("select public.onboarding_saas_reservation_v2($1) d",[second])).rows[0].d.cartes[0].revenu_30j,3100);
await db.exec("reset role; set role authenticated;");
await assert.rejects(cibler({...paramsCible,cartes:true}),/permission denied/i);
await assert.rejects(db.query("select public.onboarding_saas_reservation_v2($1)",[second]),/permission denied/i);
await db.exec("reset role;");
console.log("SQL : cible 3 000, fourchette, classement, dédoublonnage, critères et réparation ancienne réservation OK");
// Vitrine distincte : cinq extraits, membre seulement, aucun historique brut.
await db.exec(`insert into public.explorer_reussites_v2(domaine,nom,categorie,revenu_30j,croissance_30j,verifie_at) values
 ('vitrine-a.test','Vitrine A','CRM',5000,'+10%',now()),('vitrine-b.test','Vitrine B','CRM',5001,'+10%',now());
 insert into public.saas(domaine,nom,statut,trustmrr) values ('vitrine-a.test','Vitrine A','ok','{"jours":[{"v":4},{"v":5},{"v":"malforme"},{"v":6},{"v":7},{"v":8}]}');`);
const migVitrine=readFileSync(new URL('../../supabase/migrations/20261217000000_onboarding_vitrine.sql',import.meta.url),'utf8');
await db.exec(migVitrine);await db.exec(migVitrine);
await db.exec("set role authenticated");
const vitrineResult=(await db.query("select public.onboarding_vitrine_v1($1) d",[premier])).rows[0].d;
assert.equal(vitrineResult.cartes.length,5);
assert.ok(vitrineResult.cartes.every(c=>Object.keys(c).sort().join(',')==='categorie,domaine,g,mini,nom,revenu_30j,verifie_at'));
assert.deepEqual(vitrineResult.cartes.find(c=>c.domaine==='vitrine-a.test').mini,[0,25,50,75,100]);
assert.deepEqual(vitrineResult.cartes.find(c=>c.domaine==='vitrine-b.test').mini,[]);
const cached=(await db.query("select public.onboarding_vitrine_v2($1) d",[premier])).rows[0].d;
assert.deepEqual(cached,vitrineResult);
await assert.rejects(db.query("select public.onboarding_vitrine_v2($1)",[second]),/Accès refusé/);
await db.exec("reset role");
const cacheAt=(await db.query("select at from public.explorer_accueil_cache where cle='onboarding-vitrine-v2'")).rows[0].at;
await db.exec("set role authenticated");
assert.deepEqual((await db.query("select public.onboarding_vitrine_v2($1) d",[premier])).rows[0].d,cached);
await db.exec("reset role");
assert.deepEqual((await db.query("select at from public.explorer_accueil_cache where cle='onboarding-vitrine-v2'")).rows[0].at,cacheAt);
await db.exec("update public.explorer_accueil_cache set at=now()-interval '11 minutes' where cle='onboarding-vitrine-v2'; set role authenticated");
assert.deepEqual((await db.query("select public.onboarding_vitrine_v2($1) d",[premier])).rows[0].d,cached);
await db.exec("reset role");
assert.ok(new Date((await db.query("select at from public.explorer_accueil_cache where cle='onboarding-vitrine-v2'")).rows[0].at)>new Date(Date.now()-60000));
await db.exec("set role authenticated");
await assert.rejects(db.query("select public.onboarding_vitrine_v1($1)",[second]),/Accès refusé/);
await db.exec("reset role; set role anon");
await assert.rejects(db.query("select public.onboarding_vitrine_v1($1)",[premier]),/permission denied/i);
await assert.rejects(db.query("select public.onboarding_vitrine_v2($1)",[premier]),/permission denied/i);
await db.exec("reset role");
console.log("SQL : vitrine commune limitée, champs autorisés, courbes réelles et droits OK");
// Changer de critères avant validation n'écrit aucune réservation ; le premier
// clic valide la paire. Les anciennes réservations automatiques sont ignorées.
await db.exec(`insert into public.explorer_reussites_v2(domaine,nom,categorie,revenu_30j,croissance_30j,fonde,verifie_at) values
 ('petit-a.test','Petit A','Analytics',990,'10%',current_date-100,now()),
 ('petit-b.test','Petit B','Analytics',1020,'10%',current_date-100,now());`);
const migClick=readFileSync(new URL('../../supabase/migrations/20261217010000_onboarding_selection_click.sql',import.meta.url),'utf8');
await db.exec(migClick);await db.exec(migClick);
const selectionClick=async (objectif,choix=null,ws=premier,categorie='Analytics')=>(await db.query("select public.onboarding_selection_v3($1,$2::jsonb,$3) d",[ws,JSON.stringify({objectif,categorie,jeune:false}),choix])).rows[0].d;
await db.exec("set role authenticated");
const avant=await selectionClick(3000);assert.equal(avant.verrouille,false);
assert.deepEqual(avant.cartes.map(c=>c.revenu_30j),[3010,3020]);
const petit=await selectionClick(1000);assert.equal(petit.verrouille,false);
assert.deepEqual(petit.cartes.map(c=>c.revenu_30j),[990,1020]);
assert.equal((await selectionClick(1000,"autre.test")).verrouille,false);
await db.exec("reset role");
assert.equal((await db.query("select count(*)::int n from onboarding_saas_previews where workspace_id=$1",[premier])).rows[0].n,0);
await db.query("insert into onboarding_saas_previews(workspace_id,snapshot) values ($1,$2::jsonb)",[premier,JSON.stringify({...avant,version:2})]);
await db.exec("set role authenticated");
assert.deepEqual((await selectionClick(1000)).cartes,petit.cartes);
assert.equal((await selectionClick(3000,null,premier,'CRM')).cartes[0].domaine,'autre-cat.test');
const confirme=await selectionClick(1000,"petit-a.test");assert.equal(confirme.verrouille,true);
assert.deepEqual(confirme.cartes,petit.cartes);
assert.deepEqual(await selectionClick(3000),confirme);
assert.deepEqual(await selectionClick(3000,"proche-a.test"),confirme);
assert.deepEqual(await selectionClick(1000,"petit-b.test"),confirme);
assert.ok(confirme.cartes.every(c=>Object.keys(c).sort().join(',')==='categorie,domaine,fait,g,nom,pays,pour_qui,revenu_30j,verifie_at,vignette'));
await assert.rejects(selectionClick(3000,null,second),/Accès refusé/);
await assert.rejects(db.query("select snapshot from public.onboarding_saas_previews"),/permission denied/i);
await db.exec("reset role; set role anon");
await assert.rejects(selectionClick(3000),/permission denied/i);
await db.exec("reset role; set role service_role");
assert.deepEqual((await db.query("select public.onboarding_saas_reservation_v2($1) d",[premier])).rows[0].d,confirme);
await db.exec("reset role");
console.log("SQL : recherche libre, anciennes réservations ignorées, validation au clic, choix invalide et droits OK");
await db.close();


