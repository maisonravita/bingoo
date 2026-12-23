-- 23 déc. 2026 : budget IA ferme d'un espace, et réponses de l'IA refusées gardées avec leur motif.
-- Budget : app_secrets « ia_budget:<espace> » = {"max": 1.49, "depuis": "2026-12-23T18:00:00Z"} (euros). Sans cette ligne, rien ne change.
-- Le coût maximal de chaque appel est inscrit AVANT l'appel, un appel à la fois par espace, puis remplacé par le coût réel :
-- quatre écrans écrits ensemble ne peuvent pas dépasser le budget, et un appel coupé reste compté à son maximum.
create or replace function public.ia_reserver(p_ws uuid, p_feature text, p_model text, p_max numeric)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare b jsonb; depense numeric; n bigint;
begin
  select value::jsonb into b from app_secrets where name = 'ia_budget:' || p_ws;
  if b is null then return '{"libre": true}'::jsonb; end if;
  perform pg_advisory_xact_lock(hashtextextended('ia_budget:' || p_ws, 0));
  select coalesce(sum(cost_eur), 0) into depense from ai_usage where workspace_id = p_ws and at >= (b->>'depuis')::timestamptz;
  if depense + p_max > (b->>'max')::numeric then
    -- attente : d'autres appels en cours vont rendre une partie de leur réserve
    return jsonb_build_object('refus', true, 'depense', depense, 'max', (b->>'max')::numeric,
      'attente', exists (select 1 from ai_usage where workspace_id = p_ws and model like 'reserve:%' and at > now() - interval '3 minutes'));
  end if;
  insert into ai_usage (workspace_id, feature, model, input_tokens, output_tokens, searches, cost_eur)
    values (p_ws, left(p_feature, 80), 'reserve:' || p_model, 0, 0, 0, p_max) returning id into n;
  return jsonb_build_object('id', n);
end $$;
revoke all on function public.ia_reserver(uuid, text, text, numeric) from public, anon, authenticated;
grant execute on function public.ia_reserver(uuid, text, text, numeric) to service_role;

create table if not exists public.ia_refus (
  id bigint generated always as identity primary key, at timestamptz not null default now(),
  workspace_id uuid references public.workspaces(id) on delete cascade, etape text not null, motif text not null, reponse text);
alter table public.ia_refus enable row level security; -- aucune règle : serveur seulement
revoke all on public.ia_refus from anon, authenticated;
