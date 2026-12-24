-- Une construction Bingoo en pause (crédit, panne, file) plus de 6 h était close d'office : écrans manquants retirés, SaaS livré incomplet
-- alors que Build allait la reprendre. Le garde ne touche plus à un SaaS dont la construction peut encore reprendre (14 jours).
create or replace function public.saas_apps_garde()
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare a record; e jsonb; n int := 0; manquants int;
begin
  for a in select id, brouillon, spec from saas_apps where statut = 'en_cours'
      and maj < now() - case when brouillon->>'construit_par' = 'ia_membre' then interval '6 hours' else interval '4 minutes' end
      and not exists (select 1 from build_v1_jobs j where j.app_id = saas_apps.id
                      and (j.statut = 'en_cours' or (j.statut = 'erreur' and j.cree > now() - interval '14 days'))) loop
    n := n + 1;
    if a.brouillon is null then
      update saas_apps set statut = case when jsonb_array_length(coalesce(a.spec->'ecrans','[]')) > 0 then 'pret' else 'erreur' end,
        etape = null, erreur = 'La construction a été interrompue, relance-la', maj = now() where id = a.id;
    else
      select count(*) into manquants from jsonb_array_elements(a.brouillon->'ecrans') x where not (x ? 'code');
      if manquants = 0 then
        update saas_apps set statut = 'pret', etape = null, maj = now() where id = a.id;
      else
        for e in select x from jsonb_array_elements(a.brouillon->'ecrans') x where not (x ? 'code') loop
          perform saas_app_ecran_set(a.id, e->>'id', '', false);
        end loop;
      end if;
    end if;
  end loop;
  return n;
end $function$;
