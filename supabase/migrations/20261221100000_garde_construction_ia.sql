-- Le garde des constructions bloquées (toutes les 5 min) mettait en erreur toute construction immobile depuis 4 minutes.
-- Une construction par IA (Bingoo Build ou l'IA du membre via le connecteur) écrit un écran en plusieurs minutes :
-- le premier SaaS d'Alvorieo a été vidé ainsi en pleine construction (20/12, 23 h 32). Délai de 6 heures pour elles.
create or replace function public.saas_apps_garde()
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare a record; e jsonb; n int := 0; manquants int;
begin
  for a in select id, brouillon, spec from saas_apps where statut = 'en_cours'
      and maj < now() - case when brouillon->>'construit_par' = 'ia_membre' then interval '6 hours' else interval '4 minutes' end loop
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
