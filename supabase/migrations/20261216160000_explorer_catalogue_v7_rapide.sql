-- Index privé de recherche : pas de calcul des filtres de sécurité sur 30 000 fiches à chaque requête.
-- La liste applique les mêmes gardes (saas_liste_ok, saas_acces, saas_vitrine) que saas_liste.
-- Les détails de chaque fiche sont toujours relus dans la vue protégée; aucun droit sur l’index.
begin;
create or replace function public.explorer_catalogue_v7_lignes(domaines text[] default null)
returns table(domaine_brut text,priorite integer,saas_id uuid,origine text,categorie text,pays text,revenu_30j numeric,fonde date,verifie_at timestamptz,recherche text)
language sql stable security definer set search_path=public,pg_temp as $$
 select r.domaine::text,1,null::uuid,
   case when r.source ~ '^https://(www[.])?trustmrr[.]com/startup/' then 'trustmrr' else 'bingoo' end,
   r.categorie::text,r.pays::text,r.revenu_30j,r.fonde,r.verifie_at,
   lower(concat_ws(' ',r.nom,regexp_replace(lower(r.domaine),'^www[.]',''),coalesce(r.fait,s.description),r.categorie))
 from public.explorer_reussites_v2 r left join public.saas s using(domaine)
 where (domaines is null or r.domaine=any(domaines)) and r.revenu_30j>0 and not coalesce(s.revenu_suspect,false)
    and public.explorer_catalogue_visible_v7(concat_ws(' ',r.nom,r.domaine,r.fait,r.pour_qui,array_to_string(r.tags,' '),s.description))
    and (s.domaine is null or s.statut='ok')
 union all
 select s.domaine::text,2,s.id,
   case when s.succes->>'source' ~ '^https://(www[.])?trustmrr[.]com/startup/' then 'trustmrr' else 'bingoo' end,
   s.categorie::text,s.pays::text,null::numeric,null::date,null::timestamptz,
   lower(concat_ws(' ',s.nom,regexp_replace(lower(s.domaine),'^www[.]',''),s.description,s.categorie))
 from public.saas s
 where (domaines is null or s.domaine=any(domaines)) and s.statut='ok' and s.domaine is not null
   and not coalesce(s.revenu_suspect,false)
   and public.explorer_catalogue_visible_v7(concat_ws(' ',s.nom,s.domaine,s.description,array_to_string(s.tags,' ')));
$$;
revoke all on function public.explorer_catalogue_v7_lignes(text[]) from public,anon,authenticated;
create table if not exists public.explorer_catalogue_v7_index as select * from public.explorer_catalogue_v7_lignes() with no data;
alter table public.explorer_catalogue_v7_index enable row level security;
revoke all on public.explorer_catalogue_v7_index from public,anon,authenticated;
create unique index if not exists explorer_catalogue_v7_index_cle on public.explorer_catalogue_v7_index(domaine_brut,priorite);
-- Invalidation des seules adresses modifiées. L'index n'est pas exposé aux clients.
create or replace function public.explorer_catalogue_v7_actualiser() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
declare ds text[];
begin
  if TG_OP='INSERT' then ds:=array[NEW.domaine];
  elsif TG_OP='DELETE' then ds:=array[OLD.domaine];
  else ds:=array[OLD.domaine,NEW.domaine]; end if;
  -- Les imports périodiques ne réécrivent pas les lignes dont les champs utiles n'ont pas changé.
  with nouvelles as materialized (select * from public.explorer_catalogue_v7_lignes(ds)),
  maj as (
    insert into public.explorer_catalogue_v7_index as i select * from nouvelles
    on conflict(domaine_brut,priorite) do update set
      saas_id=excluded.saas_id,origine=excluded.origine,categorie=excluded.categorie,pays=excluded.pays,
      revenu_30j=excluded.revenu_30j,fonde=excluded.fonde,verifie_at=excluded.verifie_at,recherche=excluded.recherche
    where (i.saas_id,i.origine,i.categorie,i.pays,i.revenu_30j,i.fonde,i.verifie_at,i.recherche) is distinct from
          (excluded.saas_id,excluded.origine,excluded.categorie,excluded.pays,excluded.revenu_30j,excluded.fonde,excluded.verifie_at,excluded.recherche)
    returning 1
  ) delete from public.explorer_catalogue_v7_index i where i.domaine_brut=any(ds) and not exists (select 1 from nouvelles n where n.domaine_brut=i.domaine_brut and n.priorite=i.priorite);
  return null;
end $$;
revoke all on function public.explorer_catalogue_v7_actualiser() from public,anon,authenticated;
drop trigger if exists zz_explorer_catalogue_v7_saas on public.saas;
create trigger zz_explorer_catalogue_v7_saas after insert or delete or update of domaine,nom,categorie,pays,description,statut,succes,revenu_suspect,tags on public.saas
for each row execute function public.explorer_catalogue_v7_actualiser();
drop trigger if exists zz_explorer_catalogue_v7_reussites on public.explorer_reussites_v2;
create trigger zz_explorer_catalogue_v7_reussites after insert or delete or update of domaine,nom,categorie,pays,fait,pour_qui,tags,revenu_30j,fonde,source,verifie_at on public.explorer_reussites_v2
for each row execute function public.explorer_catalogue_v7_actualiser();
insert into public.explorer_catalogue_v7_index select * from public.explorer_catalogue_v7_lignes()
 on conflict(domaine_brut,priorite) do nothing;
analyze public.explorer_catalogue_v7_index;
-- Si la vue d'accès évolue ultérieurement, le catalogue repasse par la vue elle-même.
create table if not exists public.explorer_catalogue_v7_meta (id boolean primary key default true check(id),empreinte text not null);
alter table public.explorer_catalogue_v7_meta enable row level security;
revoke all on public.explorer_catalogue_v7_meta from public,anon,authenticated;
insert into public.explorer_catalogue_v7_meta(id,empreinte) values (true,md5(pg_get_viewdef('public.saas_liste'::regclass,true)))
 on conflict(id) do nothing;

create or replace function public.explorer_catalogue_v7(ws uuid, p jsonb default '{}'::jsonb) returns jsonb
language plpgsql stable security definer set search_path=public,pg_temp as $$
declare
 q text := lower(left(trim(coalesce(p->>'q','')),120));
 cat text := nullif(left(coalesce(p->>'categorie',''),80),'');
 pay text := nullif(left(coalesce(p->>'pays',''),3),'');
 src text := case when p->>'source' in ('trustmrr','bingoo') then p->>'source' else 'tout' end;
 rmin numeric := case when p->>'revenu_min' ~ '^[0-9]{1,8}$' then (p->>'revenu_min')::numeric else 0 end;
 anc text := p->>'anciennete';
 vue_identique boolean;
 liste_ok boolean;
 acces boolean;
 off integer := case when p->>'offset' ~ '^[0-9]{1,6}$' then least((p->>'offset')::integer,100000) else 0 end;
begin
 if not coalesce(public.is_member(ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
 vue_identique := coalesce((select empreinte=md5(pg_get_viewdef('public.saas_liste'::regclass,true)) from public.explorer_catalogue_v7_meta where id),false);
 liste_ok := coalesce(public.saas_liste_ok(),false);
 acces := coalesce(public.saas_acces(),false);
 return (
 with candidats as (
   select c.domaine_brut,case when lower(left(c.domaine_brut,4))='www.' then lower(substr(c.domaine_brut,5)) else lower(c.domaine_brut) end domaine,c.priorite,c.origine,c.categorie,c.pays,c.revenu_30j,c.fonde,c.verifie_at,
     true verifie,false verrouille,case when q='' then true else strpos(c.recherche,q)>0 end correspond
   from public.explorer_catalogue_v7_index c where c.priorite=1
   union all
   select c.domaine_brut,case when lower(left(c.domaine_brut,4))='www.' then lower(substr(c.domaine_brut,5)) else lower(c.domaine_brut) end domaine,c.priorite,c.origine,c.categorie,c.pays,c.revenu_30j,c.fonde,c.verifie_at,
     false verifie,not (acces or coalesce(v.en_clair,false)) verrouille,
     case when q='' then true else strpos(c.recherche,q)>0 end correspond
   from public.explorer_catalogue_v7_index c left join public.saas_vitrine v on v.id=c.saas_id
   where c.priorite=2 and vue_identique and liste_ok and (acces or v.id is not null)
   union all
   select c.domaine_brut,case when lower(left(c.domaine_brut,4))='www.' then lower(substr(c.domaine_brut,5)) else lower(c.domaine_brut) end,c.priorite,c.origine,l.categorie::text,l.pays::text,c.revenu_30j,c.fonde,c.verifie_at,
     false,coalesce(l.vitrine,false),case when q='' then true else strpos(lower(concat_ws(' ',l.nom,regexp_replace(lower(l.domaine),'^www[.]',''),l.description,l.categorie)),q)>0 end
   from public.explorer_catalogue_v7_index c join public.saas_liste l on l.domaine=c.domaine_brut where c.priorite=2 and not vue_identique
 ), unique_domaine as materialized (
   select distinct on (domaine) * from candidats where domaine ~ '^[a-z0-9.-]+[.][a-z]{2,}$'
   order by domaine,priorite,verifie_at desc nulls last,revenu_30j desc nulls last,domaine_brut
 ), filtres as materialized (
   select * from unique_domaine u
   where (cat is null or u.categorie=cat) and (pay is null or u.pays=pay) and u.correspond
   and (rmin=0 or (u.verifie and u.revenu_30j>=rmin))
   and (anc is null or anc='' or (anc='moins1' and u.fonde between current_date-interval '1 year' and current_date) or
       (anc='1a3' and u.fonde<current_date-interval '1 year' and u.fonde>=current_date-interval '3 years') or
       (anc='plus3' and u.fonde<current_date-interval '3 years'))
 ), selection as materialized (
   select * from filtres where src='tout' or origine=src
 ), page as materialized (
   select * from selection order by verifie desc,revenu_30j desc nulls last,domaine offset off limit 12
 ), cartes as (
   select p.domaine,r.nom,p.categorie,p.pays,coalesce(r.fait,s.description) fait,p.revenu_30j,r.croissance_30j,p.fonde,p.verifie_at,p.origine,p.verifie,p.verrouille,
     case when s.vignette_sombre then nullif(s.image,s.trustmrr->'captures'->0->>'url') else coalesce(s.trustmrr->'captures'->0->>'url',s.image) end vignette,
     case when r.source ~ '^https://' then r.source end source_url,r.prix prix
   from page p join public.explorer_reussites_v2 r on p.domaine_brut=r.domaine left join public.saas s on s.domaine=p.domaine_brut where p.priorite=1
   union all
   select p.domaine,l.nom,p.categorie,p.pays,l.description,p.revenu_30j,null::text,p.fonde,p.verifie_at,p.origine,p.verifie,coalesce(l.vitrine,false),l.image,null::text,
     case when l.prix_entree_eur is not null then l.prix_entree_eur::text || ' € (prix d’entrée)' when l.gratuit then 'Offre gratuite' end
   from page p join public.saas_liste l on l.domaine=p.domaine_brut where p.priorite=2
 )
 select jsonb_build_object('total',(select count(*) from selection),
   'trustmrr',(select count(*) from filtres where origine='trustmrr'),
   'bingoo',(select count(*) from filtres where origine='bingoo'),
   'cartes',coalesce((select jsonb_agg(to_jsonb(cartes) order by verifie desc,revenu_30j desc nulls last,domaine) from cartes),'[]'::jsonb),
   'categories',coalesce((select jsonb_agg(categorie order by categorie) from (select distinct categorie from unique_domaine where categorie is not null) c),'[]'::jsonb),
   'verifie_le',(select max(verifie_at) from filtres))
 );
end $$;
revoke all on function public.explorer_catalogue_v7(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.explorer_catalogue_v7(uuid,jsonb) to authenticated,service_role;
commit;
