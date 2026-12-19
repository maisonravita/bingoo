-- Les abonnés Bingoo V1 (Pro, Build, Studio) comptent comme payants pour l'accès au catalogue :
-- ils voient aussi les fiches sans revenus vérifiés (affichées « Revenus non vérifiés »).
create or replace function public.saas_paye()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from members m join workspaces w on w.id = m.workspace_id
    where m.user_id = auth.uid() and (
      w.plan = 'fondateur'
      or (w.plan in ('explorer','explorer_pro','lancer_pro','business','solo','pro') and w.plan_status in ('active','trialing','past_due'))
      or public.bingoo_v1_plan(w.id) in ('pro','build')));
$$;
