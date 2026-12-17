-- Vitrine commune : aucun choix de filtre, aucune fiche détaillée ni historique brut.
create or replace function public.onboarding_vitrine_v1(ws uuid)
returns jsonb language plpgsql stable security definer set search_path = pg_catalog, public as $$
begin
  if not coalesce(public.is_member(ws),false) then
    raise exception 'Accès refusé' using errcode='42501';
  end if;
  return (
    with exemples as materialized (
      select x,n from jsonb_array_elements(public.onboarding_saas_cibles_v2('{"objectif":5000,"cartes":true,"jeune":false}'::jsonb)->'lignes')
      with ordinality t(x,n) order by n limit 5
    ), cartes as (
      select n,jsonb_build_object(
        'domaine',x->>'domaine','nom',left(x->>'nom',100),'categorie',left(coalesce(x->>'categorie',''),60),
        'revenu_30j',x->'revenu_30j','verifie_at',x->'verifie_at','g',x->'g',
        'mini',coalesce(courbe.mini,'[]'::jsonb)
      ) carte
      from exemples
      left join lateral (
        select trustmrr->'jours' as jours from public.saas
        where domaine in (x->>'domaine','www.'||(x->>'domaine'))
        order by (domaine=x->>'domaine') desc limit 1
      ) hist on true
      left join lateral (
        with raw as (
          select j,ord from jsonb_array_elements(case when jsonb_typeof(hist.jours)='array' then hist.jours else '[]'::jsonb end)
          with ordinality z(j,ord) order by ord desc limit 30
        ), val as (
          select ord,case when jsonb_typeof(j)='object' then j->>'v' else j#>>'{}' end v from raw
        ), points as (
          select ord,v::numeric v from val where v ~ '^[0-9]{1,18}([.][0-9]{1,12})?$'
        ), numerotes as (
          select v,row_number() over(order by ord) rang,count(*) over() total from points
        ), echantillon as (
          select v,rang from numerotes
          where total<=12 or rang in (select 1+round(i*(total-1)/11.0)::bigint from generate_series(0,11) i)
        ), bornes as (
          select v,rang,min(v) over() bas,max(v) over() haut,count(*) over() nombre from echantillon
        )
        select jsonb_agg(case when haut=bas then 50 else round((v-bas)*100/(haut-bas)) end order by rang)
        filter (where nombre>=5 and haut>0) mini from bornes
      ) courbe on true
    )
    select jsonb_build_object('cartes',coalesce(jsonb_agg(carte order by n),'[]'::jsonb)) from cartes
  );
end;
$$;
revoke all on function public.onboarding_vitrine_v1(uuid) from public,anon,authenticated;
grant execute on function public.onboarding_vitrine_v1(uuid) to authenticated;

-- V2 : même vitrine fixe pour tous les membres. Ce cache privé préexistant
-- ne contient que les cinq cartes autorisées ; aucun résultat personnalisé.
create or replace function public.onboarding_vitrine_v2(ws uuid)
returns jsonb language plpgsql volatile security definer set search_path = pg_catalog, public as $$
declare d jsonb;
declare k constant text := 'onboarding-vitrine-v2';
begin
  if not coalesce(public.is_member(ws),false) then
    raise exception 'Accès refusé' using errcode='42501';
  end if;
  select c.data into d from public.explorer_accueil_cache c where c.cle=k and c.at>now()-interval '10 minutes';
  if d is not null then return d; end if;
  -- Évite plusieurs recalculs coûteux simultanés après expiration.
  perform pg_advisory_xact_lock(hashtext(k));
  select c.data into d from public.explorer_accueil_cache c where c.cle=k and c.at>now()-interval '10 minutes';
  if d is not null then return d; end if;
  d := public.onboarding_vitrine_v1(ws);
  if jsonb_array_length(d->'cartes')>0 then
    insert into public.explorer_accueil_cache(cle,data,at) values(k,d,now())
      on conflict(cle) do update set data=excluded.data,at=excluded.at;
  end if;
  return d;
end;
$$;
revoke all on function public.onboarding_vitrine_v2(uuid) from public,anon,authenticated;
grant execute on function public.onboarding_vitrine_v2(uuid) to authenticated;
