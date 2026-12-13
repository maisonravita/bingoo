-- Accueil de l'Explorer gardé 6 h par jeu de filtres (les revenus TrustMRR ne bougent qu'une fois par jour). À appliquer ; la route l'utilisera ensuite.
create table if not exists public.explorer_accueil_cache (cle text primary key, data jsonb not null, at timestamptz not null default now());
alter table public.explorer_accueil_cache enable row level security;
create or replace function public.explorer_accueil_v3c(p jsonb default '{}'::jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare k text := md5(coalesce(p, '{}'::jsonb)::text); d jsonb;
begin
  select data into d from explorer_accueil_cache where cle = k and at > now() - interval '6 hours';
  if d is not null then return d; end if;
  d := explorer_accueil_v3(p);
  insert into explorer_accueil_cache (cle, data, at) values (k, d, now()) on conflict (cle) do update set data = excluded.data, at = excluded.at;
  delete from explorer_accueil_cache where at < now() - interval '2 days';
  return d;
end $$;
revoke all on function public.explorer_accueil_v3c(jsonb) from public, anon, authenticated;
grant execute on function public.explorer_accueil_v3c(jsonb) to service_role;
revoke all on table public.explorer_accueil_cache from anon, authenticated;
