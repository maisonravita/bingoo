-- Audit du 30 nov. 2026 : fonctions internes de saas_pour_moi3, appelables directement sans contrôle d'abonnement.
revoke execute on function public.saas_pour_moi_coeur(jsonb) from public, anon, authenticated;
do $$ declare r record; begin
  for r in select pg_get_function_identity_arguments(p.oid) a from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'saas_pour_moi_strict' loop
    execute format('revoke execute on function public.saas_pour_moi_strict(%s) from public, anon, authenticated', r.a);
  end loop;
end $$;
