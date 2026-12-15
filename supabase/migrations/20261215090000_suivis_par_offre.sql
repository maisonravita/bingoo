-- 15 déc. 2026 (vision V7, tâche 4) : concurrents suivis selon l'offre. Free 0, Student 1, Entrepreneur 5, Business 15, Max sans limite.
-- Seuls les SaaS suivis comptent (pas les catégories). L'ancienne règle « Starter » (explorer : 10 suivis) est gardée.
-- Les suivis existants ne sont pas touchés : la limite ne joue qu'à l'ajout.
create or replace function public.saas_suivis_limite()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare p text; n int; m int;
begin
  select plan into p from public.workspaces where id = new.workspace_id;
  if p = 'explorer' then
    select count(*) into n from public.saas_suivis where workspace_id = new.workspace_id;
    if n >= 10 then raise exception 'Ta formule Starter suit 10 SaaS ou catégories au plus : passe à une offre supérieure pour en suivre davantage.' using errcode = 'P0001'; end if;
    return new;
  end if;
  if new.saas_id is null then return new; end if;
  m := case coalesce(p, 'essai') when 'essai' then 0 when 'student' then 1 when 'entrepreneur' then 5 when 'biz' then 15 else null end;
  if m is null then return new; end if;
  select count(*) into n from public.saas_suivis where workspace_id = new.workspace_id and saas_id is not null;
  if n >= m then
    raise exception '%', case when m = 0 then 'Suivre des concurrents fait partie des offres payantes (dès 9,99 € par mois).'
      else format('Ton offre suit %s concurrent%s au plus : passe à l''offre supérieure pour en suivre davantage.', m, case when m > 1 then 's' else '' end) end
      using errcode = 'P0001';
  end if;
  return new;
end $$;
