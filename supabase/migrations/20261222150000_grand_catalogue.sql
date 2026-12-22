-- Explorer redevient un grand catalogue (Jean, 22 déc. 2026) : découverte séparée de la faisabilité.
-- Rayon 1 : catalogue vérifié (revenu à preuve publique). Rayon 2 : « inspirations », vrais SaaS lus sur leur propre page d'accueil
-- (jamais TrustMRR), avec un prix ou un essai affiché, revenus inconnus. Statut : faisabilite.niveau, sinon « inspiration ».
alter table public.saas add column if not exists inspiration boolean not null default false;
alter table public.faisabilite add column if not exists etude jsonb;

create or replace function public.saas_inspirant(s public.saas) returns boolean language sql immutable set search_path to 'pg_catalog' as $f$
select s.statut='ok' and coalesce(s.source,'') !~* 'trustmrr' and length(coalesce(s.description,''))>=50 and length(coalesce(s.nom,''))>=2
 and s.domaine !~ '(\.gov|\.edu|\.mil|\.org)(\.|$)' and s.domaine !~ '^[^.]+\.(blogspot|wordpress|github)\.'
 and s.domaine !~ '^(app|api|docs|help|support|blog|status|www2|go|my|account|login|portal|dashboard|store|shop|cdn|m)\.'
 and (s.prix_entree_eur between 3 and 1500 or s.essai is not null)
 and lower(s.description) ~ '(software|platform|saas|\mtools?\M|\mapp\M|crm|logiciel|plateforme|application|\moutils?\M|automat|manage|gestion|gérez|track|schedul|planning|booking|invoic|factur|dashboard|workflow|all-in-one|tout-en-un|builder|generator|assistant|analytics|template)'
 and lower(s.nom||' '||s.description||' '||s.domaine) !~ '(casino|betting|gambl|poker|porn|xxx|\mnsfw|adult|escort|dating|onlyfans|\mvpn\M|proxy|proxies|torrent|crypto|bitcoin|onchain|blockchain|forex|trading|\mgames?\M|gaming|minecraft|movie|anime|\mnews\M|magazine|newspaper|hosting|\mdomain name|insurance|\mloans?\M|mortgage|bank|\mgym|university|hospital|clinic|pharmac|cannabis|cbd|astrolog|psychic|horoscope|government|railroad|freight|airline|hotel deals|flights|\mtv\M|radio|streaming|lottery|weight loss|supplement|undetect|anti-detect|bypass|uncensored|girlfriend|companion|jailbreak|essay writing|homework|followers|obituar|recipes|lyrics|wallpaper|\mfonts?\M|coupon|cashback|weapon|\mgun|tobacco|vape|semaglutid|viagra|fertil|ovulation|racing)'
$f$;
-- Un titre de page (« Find Motivated Property Owners ») n'est pas un nom : on reprend alors celui de l'adresse
create or replace function public.saas_nom_affiche(p_nom text, p_domaine text) returns text language sql immutable set search_path to 'pg_catalog' as $f$
 with x as (select regexp_replace(lower(split_part(p_domaine,'.',1)),'[^a-z0-9]','','g') r, regexp_replace(lower(coalesce(p_nom,'')),'[^a-z0-9]','','g') n)
 select case when length(n)>=2 and length(p_nom)<=28 and (strpos(n,left(r,4))>0 or strpos(r,left(n,4))>0) then p_nom else initcap(split_part(p_domaine,'.',1)) end from x
$f$;
revoke all on function public.saas_inspirant(public.saas), public.saas_nom_affiche(text,text) from public, anon, authenticated;

update public.saas s set inspiration = true where public.saas_inspirant(s) and not exists (select 1 from public.saas_trustmrr_archive a where a.saas_id = s.id)
  and not exists (select 1 from public.explorer_reussites_v2 r where r.domaine = s.domaine);

create or replace function public.explorer_catalogue_v7_lignes(domaines text[] default null)
 returns table(domaine_brut text, priorite integer, saas_id uuid, origine text, categorie text, pays text, revenu_30j numeric, fonde date, verifie_at timestamptz, recherche text)
 language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
 select r.domaine,1,null::uuid,'bingoo'::text,r.categorie,r.pays,r.revenu_30j,r.fonde,r.verifie_at,lower(concat_ws(' ',r.nom,r.domaine,r.fait,r.pour_qui,r.categorie,array_to_string(r.tags,' ')))
 from public.explorer_reussites_v2 r where domaines is null or r.domaine=any(domaines)
 union all
 select s.domaine,2,s.id,'bingoo'::text,s.categorie,s.pays,null::numeric,null::date,s.lu_at,lower(concat_ws(' ',s.nom,s.domaine,s.description,s.categorie))
 from public.saas s where (domaines is null or s.domaine=any(domaines)) and s.inspiration and s.statut='ok'
   and not exists (select 1 from public.explorer_reussites_v2 r where r.domaine=s.domaine)
   and public.explorer_catalogue_visible_v7(concat_ws(' ',s.nom,s.domaine,s.description));
$f$;
delete from public.explorer_catalogue_v7_index;
insert into public.explorer_catalogue_v7_index select * from public.explorer_catalogue_v7_lignes(null);
alter table public.saas enable trigger zz_explorer_catalogue_v7_saas;

create or replace function public.explorer_catalogue_v7_historique(ws uuid, p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $f$
declare
 q text := lower(btrim(left(coalesce(p->>'q',''),120)));
 cat text := nullif(p->>'categorie',''); pay text := nullif(p->>'pays',''); niv text := nullif(p->>'niveau',''); prv text := nullif(p->>'preuve','');
 rmin numeric := case when p->>'revenu_min' ~ '^[0-9]{1,8}$' then (p->>'revenu_min')::numeric else 0 end;
 rmax numeric := case when p->>'revenu_max' ~ '^[0-9]{1,8}$' then (p->>'revenu_max')::numeric end;
 off integer := case when p->>'offset' ~ '^[0-9]{1,6}$' then least((p->>'offset')::integer,100000) else 0 end;
begin
 if not coalesce(public.is_member(ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
 return (
 with base as materialized (
   select c.*,coalesce(f.niveau,'inspiration') niveau,f.adaptation,coalesce(r.preuve,'inconnu') preuve,
     case coalesce(f.niveau,'inspiration') when 'constructible' then 0 when 'adaptable' then 1 when 'inspiration' then 2 else 3 end rang
   from public.explorer_catalogue_v7_index c left join public.faisabilite f on f.cle='d:'||c.domaine_brut left join public.explorer_reussites_v2 r on r.domaine=c.domaine_brut and c.priorite=1
 ), filtres as materialized (
   select * from base b where (cat is null or b.categorie=cat) and (pay is null or b.pays=pay) and (niv is null or b.niveau=niv) and (prv is null or b.preuve=prv)
    and (rmin=0 or b.revenu_30j>=rmin) and (rmax is null or b.revenu_30j<rmax)
    and (q='' or not exists (select 1 from unnest(regexp_split_to_array(q,'\s+')) w where w<>'' and strpos(b.recherche,w)=0))
 ), page as materialized (
   select f.*,s.image is not null as a_image from filtres f left join public.saas s on s.domaine=f.domaine_brut
   order by rang,revenu_30j desc nulls last,(s.image is not null) desc,md5(f.domaine_brut) offset off limit 12
 ), cartes as (
   select p.domaine_brut domaine,coalesce(r.nom,public.saas_nom_affiche(s.nom,s.domaine)) nom,p.categorie,p.pays,coalesce(r.fait,s.description) fait,coalesce(r.pour_qui,s.cible) pour_qui,p.revenu_30j,p.verifie_at,
     p.priorite=1 verifie,false verrouille,s.image vignette,r.source source_url,coalesce(s.prix_affiche,r.prix) prix,s.essai,r.montant_affiche,p.preuve,r.date_chiffre,p.niveau,p.adaptation,p.rang,p.a_image
   from page p left join public.explorer_reussites_v2 r on r.domaine=p.domaine_brut and p.priorite=1 left join public.saas s on s.domaine=p.domaine_brut
 )
 select jsonb_build_object('total',(select count(*) from filtres),'trustmrr',0,'bingoo',(select count(*) from filtres),
   'cartes',coalesce((select jsonb_agg(to_jsonb(cartes)-'rang'-'a_image' order by rang,revenu_30j desc nulls last,a_image desc,md5(domaine)) from cartes),'[]'::jsonb),
   'categories',coalesce((select jsonb_agg(categorie order by categorie) from (select distinct categorie from base where categorie is not null) c),'[]'::jsonb),
   'niveaux',coalesce((select jsonb_object_agg(niveau,n) from (select niveau,count(*) n from base group by 1) z),'{}'::jsonb)));
end $f$;
create or replace function public.saas_compte_public() returns bigint language sql stable security definer set search_path to 'public' as $f$ select count(*) from public.explorer_catalogue_v7_index $f$;

-- Le connecteur cherche aussi dans les inspirations (montant absent : revenus inconnus)
create or replace function public.explorer_inspirations_chercher(q text, lim integer default 10) returns table(domaine text, nom text, categorie text, pays text, fait text, pour_qui text, prix text)
 language sql stable security definer set search_path to 'public' as $f$
 select s.domaine,saas_nom_affiche(s.nom,s.domaine),s.categorie,s.pays,s.description,s.cible,s.prix_affiche from explorer_catalogue_v7_index c join saas s on s.id=c.saas_id
 where c.priorite=2 and btrim(coalesce(q,''))<>'' and not exists (select 1 from unnest(regexp_split_to_array(lower(btrim(q)),'\s+')) w where strpos(c.recherche,w)=0)
 order by (s.image is not null) desc,md5(s.domaine) limit least(lim,20) $f$;
revoke all on function public.explorer_inspirations_chercher(text,integer) from public, anon, authenticated;
grant execute on function public.explorer_inspirations_chercher(text,integer) to service_role;
