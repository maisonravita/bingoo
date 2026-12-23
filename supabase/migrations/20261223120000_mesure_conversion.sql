-- Mesure des conversions des SaaS construits (Conversion Engine, lot 1). Additif : rien d'existant ne change.
-- Des compteurs par jour, sans identité ni cookie. Chaque étape d'un COMPTE n'est comptée qu'une fois. « essai » isole chaque test A/B :
-- les chiffres d'un test ne se mélangent jamais à ceux du suivant ni aux jours sans test.
create table if not exists public.saas_app_etapes (
  app_id uuid not null references public.saas_apps(id) on delete cascade,
  jour date not null default current_date,
  etape text not null check (etape in ('visite','inscription','accueil_commence','accueil_termine','premiere_valeur','offre_vue','paiement_ouvert','abonnement','renouvellement','resiliation','retour_1','retour_7','retour_30')),
  source text not null default 'direct', essai text not null default '', variante text not null default 'A',
  n integer not null default 0 check (n >= 0),
  primary key (app_id, jour, etape, source, essai, variante)
);
alter table public.saas_app_etapes enable row level security;
revoke all on public.saas_app_etapes from anon, authenticated;
alter table public.saas_app_users add column if not exists etapes jsonb not null default '{}'::jsonb;

-- Compte une étape. p_user nul : visiteur anonyme (visite seulement). p_cle : ce qui rend l'étape unique pour ce compte (un renouvellement par période).
-- Les comptes de démonstration et les robots de contrôle ne comptent jamais. Rend vrai si l'étape vient d'être comptée.
create or replace function public.saas_app_etape(p_app uuid, p_etape text, p_user uuid default null, p_source text default 'direct', p_variante text default 'A', p_cle text default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_source text := p_source; v_variante text := p_variante; v_essai text; v_cle text := coalesce(p_cle, p_etape);
begin
  if p_user is null then
    if p_etape <> 'visite' then return false; end if;
  else
    update public.saas_app_users set etapes = etapes || jsonb_build_object(v_cle, now())
      where id = p_user and app_id = p_app and not (etapes ? v_cle) and email not like '%@demo.local' and email not like 'robot-%'
      returning coalesce(source, 'direct'), coalesce(variante, 'A') into v_source, v_variante;
    if not found then return false; end if;
  end if;
  select case when (ab->>'actif')::boolean is true then coalesce(ab->>'type', 'prix') || ':' || left(coalesce(ab->>'debut', ''), 10) else '' end into v_essai from public.saas_apps where id = p_app;
  if v_essai is null then return false; end if;
  insert into public.saas_app_etapes (app_id, etape, source, essai, variante, n) values (p_app, p_etape, left(v_source, 30), v_essai, case when v_variante = 'B' then 'B' else 'A' end, 1)
    on conflict (app_id, jour, etape, source, essai, variante) do update set n = public.saas_app_etapes.n + 1;
  return true;
end $$;
revoke all on function public.saas_app_etape(uuid, text, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.saas_app_etape(uuid, text, uuid, text, text, text) to service_role;
