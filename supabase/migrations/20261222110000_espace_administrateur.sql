-- Contrôle « livrable ou pas » avant paiement, reprises des constructions, espace administrateur en une page.
create table if not exists public.faisabilite (cle text primary key, ok boolean not null, raison text, at timestamptz not null default now());
alter table public.faisabilite enable row level security;
create table if not exists public.admin_journal (id bigint generated always as identity primary key, at timestamptz not null default now(), user_id uuid, action text not null, detail text);
alter table public.admin_journal enable row level security;
revoke all on public.faisabilite, public.admin_journal from anon, authenticated;
alter table public.build_v1_jobs add column if not exists reprises int not null default 0, add column if not exists reprise_demandee boolean not null default false, add column if not exists alerte_at timestamptz;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path to 'public'
as $f$ select exists (select 1 from admins where user_id = auth.uid()) and coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false $f$;

create or replace function public.admin_ia_plafond(p_eur numeric) returns jsonb language plpgsql security definer set search_path to 'public'
as $f$
begin
  if not public.is_admin() then raise exception 'Accès réservé à l''administrateur' using errcode = '42501'; end if;
  if p_eur is null or p_eur < 0 or p_eur > 200 then raise exception 'Montant invalide (0 à 200 €)' using errcode = '22023'; end if;
  insert into app_secrets (name, value) values ('ia_plafond_jour', round(p_eur, 2)::text) on conflict (name) do update set value = excluded.value;
  delete from app_secrets where name in ('ia_plafond_alerte_80', 'ia_plafond_alerte_stop');
  insert into admin_journal (user_id, action, detail) values (auth.uid(), 'plafond IA', round(p_eur, 2)::text || ' € par jour');
  return public.admin_ia_credit();
end $f$;

create or replace function public.admin_construction(p_job uuid, p_action text) returns void language plpgsql security definer set search_path to 'public'
as $f$
declare j build_v1_jobs;
begin
  if not public.is_admin() then raise exception 'Accès réservé à l''administrateur' using errcode = '42501'; end if;
  select * into j from build_v1_jobs where id = p_job for update;
  if not found then raise exception 'Construction introuvable'; end if;
  if p_action = 'relancer' then
    if j.statut = 'en_cours' then update build_v1_jobs set verrou = null where id = p_job;
    elsif j.statut in ('erreur', 'arrete') then
      if exists (select 1 from build_v1_jobs where workspace_id = j.workspace_id and statut = 'en_cours') then raise exception 'Une autre construction est déjà en cours pour ce membre'; end if;
      update build_v1_jobs set statut = 'erreur', reprise_demandee = true where id = p_job;
    else raise exception 'Cette construction est terminée'; end if;
  elsif p_action = 'arreter' then
    if j.statut <> 'en_cours' then raise exception 'Cette construction n''est pas en cours'; end if;
    update build_v1_jobs set statut = 'arrete', verrou = null, maj = now() where id = p_job;
  else raise exception 'Action inconnue' using errcode = '22023'; end if;
  insert into admin_journal (user_id, action, detail) values (auth.uid(), 'construction : ' || p_action, p_job::text);
end $f$;

create or replace function public.admin_tableau() returns jsonb language plpgsql stable security definer set search_path to 'public', 'cron'
as $f$
declare mois timestamptz := date_trunc('month', now() at time zone 'utc') at time zone 'utc';
begin
  if not public.is_admin() then raise exception 'Accès réservé à l''administrateur' using errcode = '42501'; end if;
  return jsonb_build_object(
    'at', now(),
    'membres', (select coalesce(jsonb_agg(x order by x->>'payant' desc, x->>'cree' desc), '[]') from (
      select jsonb_build_object('id', w.id, 'email', u.email, 'plan', coalesce(w.plan, 'essai'), 'statut', w.plan_status, 'fin', w.period_end, 'cree', w.created_at, 'vu', u.last_sign_in_at,
        'payant', w.plan like 'bingoo%' and w.plan_status in ('active', 'trialing', 'past_due') and coalesce(w.stripe_subscription, '') <> '',
        'projet', w.profile->'onboarding_v1'->>'projectName',
        'cout', (select round(coalesce(sum(a.cost_eur), 0)::numeric, 2) from ai_usage a where a.workspace_id = w.id and a.at >= mois),
        'constructions', (select count(*) from saas_apps s where s.workspace_id = w.id and s.statut not in ('remplace', 'erreur') and s.at >= mois),
        'videos', (select count(*) from ugc_videos v where v.workspace_id = w.id and v.cree >= mois),
        'en_ligne', (select count(*) from saas_apps s where s.workspace_id = w.id and s.statut = 'pret' and s.public)) x
      from workspaces w join auth.users u on u.id = w.created_by where u.email is not null order by w.created_at desc limit 300) q),
    'constructions', (select coalesce(jsonb_agg(x order by x->>'maj' desc), '[]') from (
      select jsonb_build_object('id', j.id, 'email', u.email, 'nom', coalesce(s.spec->>'nom', s.brouillon->>'nom', w.profile->'onboarding_v1'->>'projectName'), 'statut', j.statut, 'etape', j.etape, 'erreur', j.erreur,
        'tours', j.tours, 'reprises', j.reprises, 'demandee', j.reprise_demandee, 'alerte', j.alerte_at, 'cree', j.cree, 'maj', j.maj, 'app', s.statut, 'public', s.public, 'slug', s.slug, 'a_valider', s.attente_validation) x
      from build_v1_jobs j join workspaces w on w.id = j.workspace_id left join auth.users u on u.id = w.created_by left join saas_apps s on s.id = j.app_id order by j.maj desc limit 50) q),
    'bloques', (select coalesce(jsonb_agg(jsonb_build_object('email', u.email, 'etat', w.profile->'onboarding_v1'->'auto'->>'etat', 'texte', w.profile->'onboarding_v1'->'auto'->>'erreur')), '[]')
      from workspaces w left join auth.users u on u.id = w.created_by where w.profile->'onboarding_v1'->'auto'->>'etat' in ('erreur', 'projet_a_choisir') and w.plan_status = 'active'),
    'alertes', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'at', a.at, 'texte', a.texte) order by a.at desc), '[]') from (select * from admin_alertes where traitee_at is null order by at desc limit 30) a),
    'incidents', platform_incidents(),
    'sauvegarde', (select value::jsonb from app_secrets where name = 'sauvegarde_etat'),
    'journal', (select coalesce(jsonb_agg(jsonb_build_object('at', at, 'action', action, 'detail', detail) order by at desc), '[]') from (select * from admin_journal order by at desc limit 15) z),
    'base_mo', round(pg_database_size(current_database()) / 1048576.0));
end $f$;
revoke all on function public.admin_ia_plafond(numeric), public.admin_construction(uuid, text), public.admin_tableau() from public, anon;
grant execute on function public.admin_ia_plafond(numeric), public.admin_construction(uuid, text), public.admin_tableau() to authenticated;

-- Le questionnaire ne recommande que ce que Bingoo sait livrer (jugé par l'IA d'abord, puis par les règles du catalogue)
do $d$ declare def text := pg_get_functiondef('public.onboarding_saas_cibles_v2'::regproc); neuf text; begin
  neuf := replace(def, 'and coalesce(s.revenu_suspect,false)=false', 'and coalesce(s.revenu_suspect,false)=false' || chr(10) || '      and coalesce(s.constructible_ia,s.constructible,false)');
  if neuf = def then raise exception 'cibles_v2 : filtre non posé'; end if;
  execute neuf;
end $d$;
delete from public.explorer_accueil_cache where cle = 'onboarding-vitrine-v2';

-- Compte administrateur désigné par Jean le 22 déc. 2026, créé par lui le même jour (identifiant exact, jamais une adresse e-mail)
insert into public.admins (user_id) values ('bcd0f14c-9b03-4344-95ea-eca1c1b783f7') on conflict do nothing;
