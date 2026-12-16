-- Une lecture de la sélection ne réserve rien. Seul un choix explicite valide
-- les deux aperçus (version 3). Les réservations historiques V1/V2 ne bloquent
-- plus les utilisateurs, car elles ne prouvent pas qu'un clic a eu lieu.
create or replace function public.onboarding_selection_v3(ws uuid, p jsonb, choix text default null)
returns jsonb language plpgsql volatile security definer set search_path = pg_catalog, public as $$
declare
  cible numeric;
  cat text;
  jeune boolean;
  src jsonb;
  cartes jsonb;
  snap jsonb;
begin
  if not coalesce(public.is_member(ws),false) then
    raise exception 'Accès refusé' using errcode='42501';
  end if;
  -- Le serveur ne renvoie que la sélection déjà confirmée si elle existe.
  select s.snapshot into snap from public.onboarding_saas_previews s
    where s.workspace_id=ws and s.snapshot->>'version'='3';
  if found then return snap; end if;
  if coalesce(jsonb_typeof(p->'objectif'),'null')<>'number' then
    raise exception 'Objectif mensuel manquant' using errcode='22023';
  end if;
  cible := (p->>'objectif')::numeric;
  if cible<500 or cible>1000000 then
    raise exception 'Objectif mensuel invalide' using errcode='22023';
  end if;
  cat := nullif(btrim(p->>'categorie'),'');
  if length(cat)>60 or (cat is not null and jsonb_typeof(p->'categorie')<>'string') then
    raise exception 'Domaine invalide' using errcode='22023';
  end if;
  jeune := coalesce(p->'jeune'='true'::jsonb,false);
  src := public.onboarding_saas_cibles_v2(jsonb_build_object('objectif',cible,'categorie',cat,'jeune',jeune,'cartes',true));
  -- Même liste blanche que les deux cartes actuelles. Aucun rapport, historique,
  -- donnée de contact ou résultat supplémentaire n'est renvoyé.
  with candidats as (
    select x,n from jsonb_array_elements(src->'lignes') with ordinality t(x,n)
    order by n limit 2
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'domaine',x->>'domaine','nom',left(x->>'nom',100),'categorie',left(coalesce(x->>'categorie',''),60),
    'pays',left(coalesce(x->>'pays',''),3),'fait',left(coalesce(x->>'fait',''),280),
    'pour_qui',left(coalesce(x->>'pour_qui',''),180),'revenu_30j',x->'revenu_30j',
    'g',x->'g','verifie_at',x->'verifie_at','vignette',case when length(x->>'vignette')<=2000 and x->>'vignette' ~ '^https://[^[:space:]@]+' then x->>'vignette' else null end
  ) order by n),'[]'::jsonb) into cartes from candidats;
  snap := jsonb_build_object('version',3,'verrouille',false,'cartes',cartes,'total',src->'total',
    'filtres',jsonb_build_object('categorie',cat,'jeune',jeune,'objectif',cible,'revenu_min',cible));
  if choix is null then return snap; end if;
  -- Un domaine arbitraire ou un résultat ayant disparu ne peut rien réserver.
  if not exists(select 1 from jsonb_array_elements(cartes) c where c->>'domaine'=choix) then return snap; end if;
  snap := snap || jsonb_build_object('verrouille',true);
  -- Le premier clic validé gagne, même si plusieurs onglets sont ouverts.
  insert into public.onboarding_saas_previews as s(workspace_id,snapshot)
    values(ws,snap)
    on conflict(workspace_id) do update set snapshot=excluded.snapshot,created_at=now()
    where s.snapshot->>'version' is distinct from '3';
  select s.snapshot into snap from public.onboarding_saas_previews s where s.workspace_id=ws;
  return snap;
end;
$$;
revoke all on function public.onboarding_selection_v3(uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.onboarding_selection_v3(uuid,jsonb,text) to authenticated;
