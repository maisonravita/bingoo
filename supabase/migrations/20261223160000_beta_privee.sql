-- Bêta privée (additif) : qui peut construire, arrêt d'urgence, coûts par construction et avis des membres, dans l'administration
create or replace function public.admin_beta() returns jsonb language plpgsql stable security definer set search_path to 'public'
as $f$
begin
  if not public.is_admin() then raise exception 'Accès réservé à l''administrateur' using errcode = '42501'; end if;
  return jsonb_build_object(
    'mode', coalesce((select value from app_secrets where name = 'build_acces'), 'ouvert'),
    'emails', coalesce((select value from app_secrets where name = 'build_beta'), ''),
    'constructions', (select coalesce(jsonb_agg(x order by x->>'cree' desc), '[]') from (
      select jsonb_build_object('id', j.id, 'cree', j.cree, 'email', u.email, 'nom', coalesce(s.spec->>'nom', s.brouillon->>'nom'), 'statut', j.statut, 'livrable', coalesce((s.verif->'parcours'->'note'->>'livrable')::boolean, false),
        'minutes', round(extract(epoch from j.maj - j.cree) / 60), 'cout', (select round(sum(coalesce(e.cout_eur, e.reserve_eur)), 3) from ia_engagements e where e.projet = j.id::text)) x
      from build_v1_jobs j left join workspaces w on w.id = j.workspace_id left join auth.users u on u.id = w.created_by left join saas_apps s on s.id = j.app_id where j.plan->>'methode' = '2' order by j.cree desc limit 20) q),
    'avis', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]') from (
      select jsonb_build_object('at', f.created_at, 'email', u.email, 'note', f.score, 'paierait', f.would_pay, 'texte', f.message) x from feedback f left join auth.users u on u.id = f.user_id where f.page = 'saas-livre' order by f.created_at desc limit 30) q));
end $f$;

create or replace function public.admin_beta_regler(p_mode text, p_emails text) returns jsonb language plpgsql security definer set search_path to 'public'
as $f$
begin
  if not public.is_admin() then raise exception 'Accès réservé à l''administrateur' using errcode = '42501'; end if;
  if p_mode is null or p_mode not in ('ouvert', 'beta', 'pause') or length(coalesce(p_emails, '')) > 4000 then raise exception 'Réglage invalide' using errcode = '22023'; end if;
  insert into app_secrets (name, value) values ('build_acces', p_mode), ('build_beta', coalesce(p_emails, '')) on conflict (name) do update set value = excluded.value;
  insert into admin_journal (user_id, action, detail) values (auth.uid(), 'constructions', p_mode || ' · ' || coalesce(array_length(regexp_split_to_array(nullif(trim(p_emails), ''), '[\s,;]+'), 1), 0) || ' invité(s)');
  return public.admin_beta();
end $f$;
revoke all on function public.admin_beta(), public.admin_beta_regler(text, text) from public, anon;
grant execute on function public.admin_beta(), public.admin_beta_regler(text, text) to authenticated;
