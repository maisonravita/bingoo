-- Audit du 3 déc. 2026 : le plan du site envoyé à Google listait la page /p/ (page de vente d'un logiciel) de chaque SITE,
-- y compris ceux jamais publiés par leur membre. On indique maintenant si l'app est un site et si elle est publiée :
-- api/app.js n'envoie à Google que les sites publiés, à leur vraie adresse (/s/<app> ou leur domaine).
create or replace function public.saas_apps_plan_du_site()
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'domaine', case when domaine_statut = 'ok' then domaine end, 'maj', maj,
    'site', coalesce(spec->>'type', '') = 'site', 'publie', publie_at is not null,
    'articles', coalesce((select jsonb_agg(x->>'slug') from jsonb_array_elements(lancement->'articles') x), '[]'::jsonb)) order by maj desc), '[]'::jsonb)
  from saas_apps a where statut = 'pret' and jsonb_array_length(coalesce(spec->'ecrans', '[]'::jsonb)) > 0 and not saas_proprio_suspendu(workspace_id)
    and slug not like '%-modele'
    and not exists (select 1 from workspaces w where w.id = a.workspace_id and w.name like 'Robot %');
$function$;
