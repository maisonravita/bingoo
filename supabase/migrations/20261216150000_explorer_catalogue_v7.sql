-- Catalogue Explorer V7 : les revenus TrustMRR alimentent l'index existant,
-- la bibliothèque Bingoo reste filtrée par saas_liste (droits d'accès historiques).
-- Aucun effacement de données, ni nouvelle permission sur les tables.
begin;
create or replace function public.explorer_v7_date(v text) returns date
language plpgsql immutable set search_path = public, pg_temp as $$
begin return v::date; exception when others then return null; end $$;
create or replace function public.explorer_v7_timestamp(v text) returns timestamptz
language plpgsql stable set search_path = public, pg_temp as $$
begin return v::timestamptz; exception when others then return null; end $$;
revoke all on function public.explorer_v7_date(text), public.explorer_v7_timestamp(text) from public, anon, authenticated;

-- Upsert uniquement les snapshots TrustMRR récents et authentiquement sourcés.
-- Un revenu manquant reste NULL, jamais MRR extrapolé ou estimation.
create or replace function public.explorer_sync_trustmrr_v7(domaines text[] default null) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare n integer;
begin
 insert into public.explorer_reussites_v2 as r
 (domaine,nom,categorie,pays,tags,fait,pour_qui,probleme,revenu_30j,croissance_30j,prix,fonde,source,verifie_at,a_vendre,recherche)
 select s.domaine,s.nom,s.categorie,coalesce(s.pays,s.succes->>'pays'),s.tags,
   coalesce(nullif(s.pitch_fr->>'fait',''),s.description,s.succes->>'description'),s.pitch_fr->>'pour_qui',s.succes->>'probleme',
   case when s.succes->>'revenu_30j' ~ '^[0-9]+([.][0-9]+)?$' then (s.succes->>'revenu_30j')::numeric end,
   s.succes->>'croissance_30j',left(coalesce(s.prix_affiche,s.succes->>'prix'),200),
   public.explorer_v7_date(s.succes->>'fonde'),s.succes->>'source',
   public.explorer_v7_timestamp(s.succes->>'verifie_at'),
   coalesce(s.trustmrr->'vente'->>'a_vendre','false') = 'true',
   to_tsvector('simple',concat_ws(' ',s.nom,s.categorie,array_to_string(s.tags,' '),s.pitch_fr->>'fait',s.description,s.pitch_fr->>'pour_qui',s.succes->>'probleme'))
 from public.saas s
 where (domaines is null or s.domaine = any(domaines)) and s.statut='ok'
   and s.domaine is not null and s.succes->>'type'='revenu_verifie'
   and s.succes->>'source' ~ '^https://(www[.])?trustmrr[.]com/startup/[a-zA-Z0-9-]+/?$'
   and public.explorer_v7_timestamp(s.succes->>'verifie_at') is not null
 on conflict (domaine) do update set
   nom=coalesce(excluded.nom,r.nom),categorie=coalesce(excluded.categorie,r.categorie),pays=coalesce(excluded.pays,r.pays),
   tags=coalesce(excluded.tags,r.tags),fait=coalesce(excluded.fait,r.fait),pour_qui=coalesce(excluded.pour_qui,r.pour_qui),
   probleme=coalesce(excluded.probleme,r.probleme),revenu_30j=excluded.revenu_30j,croissance_30j=excluded.croissance_30j,
   prix=coalesce(excluded.prix,r.prix),fonde=coalesce(excluded.fonde,r.fonde),source=excluded.source,
   verifie_at=excluded.verifie_at,a_vendre=excluded.a_vendre,
   recherche=to_tsvector('simple',concat_ws(' ',coalesce(excluded.nom,r.nom),coalesce(excluded.categorie,r.categorie),
     array_to_string(coalesce(excluded.tags,r.tags),' '),coalesce(excluded.fait,r.fait),coalesce(excluded.pour_qui,r.pour_qui),coalesce(excluded.probleme,r.probleme)))
 where excluded.verifie_at >= coalesce(r.verifie_at,'-infinity'::timestamptz)
   and (r.source is null or r.source ~ '^https://(www[.])?trustmrr[.]com/');
 get diagnostics n = row_count;
 return n;
end $$;
revoke all on function public.explorer_sync_trustmrr_v7(text[]) from public, anon, authenticated;
grant execute on function public.explorer_sync_trustmrr_v7(text[]) to service_role;
create or replace function public.explorer_sync_trustmrr_trigger_v7() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
 if new.statut='ok' and new.succes->>'type'='revenu_verifie'
   and new.succes->>'source' ~ '^https://(www[.])?trustmrr[.]com/startup/' then
   perform public.explorer_sync_trustmrr_v7(array[new.domaine]);
 end if;
 return new;
end $$;
revoke all on function public.explorer_sync_trustmrr_trigger_v7() from public, anon, authenticated;
drop trigger if exists explorer_sync_trustmrr_v7 on public.saas;
create trigger explorer_sync_trustmrr_v7 after insert or update of succes,statut,nom,categorie,pays,tags,pitch_fr,description,prix_affiche,trustmrr on public.saas
for each row execute function public.explorer_sync_trustmrr_trigger_v7();

-- Même filtre de sécurité que l'accueil, plus médicaments, déjà exclus par le serveur.
create or replace function public.explorer_catalogue_visible_v7(texte text) returns boolean
language sql immutable set search_path = public, pg_temp as $$
 select coalesce(texte,'') !~* '(onlyfans|nsfw|porn|xxx|adult|escort|erotic|érotique|sexe|\msex\M|casino|betting|paris sportifs|compagnon|companion|romantasy|girlfriend|soulmate|\m(semaglutid\w*|tirzepatid\w*|ozempic|wegovy|mounjaro|zepbound|viagra|cialis|sildenafil|tadalafil|finasterid\w*|modafinil|peptides?)\M|online pharmacy|pharmacie en ligne)'
$$;
revoke all on function public.explorer_catalogue_visible_v7(text) from public, anon, authenticated;

-- La liste complète ne charge qu'une page. Les lignes payantes restent celles autorisées
-- par saas_liste. Les revenus TrustMRR en clair proviennent de l'index déjà ouvert aux membres.
create or replace function public.explorer_catalogue_v7(ws uuid, p jsonb default '{}'::jsonb) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
 q text := lower(left(trim(coalesce(p->>'q','')),120));
 cat text := nullif(left(coalesce(p->>'categorie',''),80),'');
 pay text := nullif(left(coalesce(p->>'pays',''),3),'');
 src text := case when p->>'source' in ('trustmrr','bingoo') then p->>'source' else 'tout' end;
 rmin numeric := case when p->>'revenu_min' ~ '^[0-9]{1,8}$' then (p->>'revenu_min')::numeric else 0 end;
 anc text := p->>'anciennete';
 off integer := case when p->>'offset' ~ '^[0-9]{1,6}$' then least((p->>'offset')::integer,100000) else 0 end;
begin
 if not coalesce(public.is_member(ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
 return (
 with verifie as (
   select regexp_replace(lower(r.domaine),'^www[.]','') domaine, r.nom,r.categorie,r.pays,
     coalesce(r.fait,s.description) fait,r.revenu_30j,r.croissance_30j,r.fonde,r.verifie_at,
     case when r.source ~ '^https://(www[.])?trustmrr[.]com/startup/' then 'trustmrr' else 'bingoo' end origine,
     true verifie,false verrouille,case when s.vignette_sombre then nullif(s.image,s.trustmrr->'captures'->0->>'url') else coalesce(s.trustmrr->'captures'->0->>'url',s.image) end vignette,
     case when r.source ~ '^https://' then r.source end source_url,
     r.prix prix, 1 priorite
   from public.explorer_reussites_v2 r left join public.saas s using(domaine)
   where r.revenu_30j>0 and not coalesce(s.revenu_suspect,false)
     and public.explorer_catalogue_visible_v7(concat_ws(' ',r.nom,r.domaine,r.fait,r.pour_qui,array_to_string(r.tags,' '),s.description))
     and (s.domaine is null or s.statut='ok')
 ), bibliotheque as (
   select regexp_replace(lower(l.domaine),'^www[.]','') domaine,l.nom,l.categorie,l.pays,l.description fait,
     null::numeric revenu_30j,null::text croissance_30j,null::date fonde,null::timestamptz verifie_at,
     case when s.succes->>'source' ~ '^https://(www[.])?trustmrr[.]com/startup/' then 'trustmrr' else 'bingoo' end origine,
     false verifie,coalesce(l.vitrine,false) verrouille,l.image vignette,null::text source_url,
     case when l.prix_entree_eur is not null then l.prix_entree_eur::text || ' € (prix d’entrée)' when l.gratuit then 'Offre gratuite' end prix,2 priorite
   from public.saas_liste l left join public.saas s using(domaine)
   where l.domaine is not null and not coalesce(s.revenu_suspect,false)
     and public.explorer_catalogue_visible_v7(concat_ws(' ',l.nom,l.domaine,l.description,array_to_string(l.tags,' ')))
 ), unique_domaine as (
   select distinct on (domaine) * from (select * from verifie union all select * from bibliotheque) u
   where domaine ~ '^[a-z0-9.-]+[.][a-z]{2,}$'
   order by domaine,priorite,verifie_at desc nulls last,revenu_30j desc nulls last
 ), filtres as (
   select * from unique_domaine u
   where (cat is null or u.categorie=cat) and (pay is null or u.pays=pay)
     and (q='' or strpos(lower(concat_ws(' ',u.nom,u.domaine,u.fait,u.categorie)),q)>0)
     and (rmin=0 or (u.verifie and u.revenu_30j>=rmin))
     and (anc is null or anc='' or (anc='moins1' and u.fonde between current_date-interval '1 year' and current_date) or
         (anc='1a3' and u.fonde<current_date-interval '1 year' and u.fonde>=current_date-interval '3 years') or
         (anc='plus3' and u.fonde<current_date-interval '3 years'))
 ), selection as (
   select * from filtres where src='tout' or origine=src
 ), page as (
   select * from selection order by verifie desc, revenu_30j desc nulls last, domaine offset off limit 12
 )
 select jsonb_build_object('total',(select count(*) from selection),
   'trustmrr',(select count(*) from filtres where origine='trustmrr'),
   'bingoo',(select count(*) from filtres where origine='bingoo'),
   'cartes',coalesce((select jsonb_agg(to_jsonb(page)-'priorite' order by verifie desc,revenu_30j desc nulls last,domaine) from page),'[]'::jsonb),
   'categories',coalesce((select jsonb_agg(categorie order by categorie) from (select distinct categorie from unique_domaine where categorie is not null) c),'[]'::jsonb),
   'verifie_le',(select max(verifie_at) from filtres))
 );
end $$;
revoke all on function public.explorer_catalogue_v7(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.explorer_catalogue_v7(uuid,jsonb) to authenticated, service_role;
-- Premier remplissage : aucune ligne historique supprimée. Le cache d’accueil sera recalculé.
select public.explorer_sync_trustmrr_v7();
delete from public.explorer_accueil_cache where at < now();
commit;
