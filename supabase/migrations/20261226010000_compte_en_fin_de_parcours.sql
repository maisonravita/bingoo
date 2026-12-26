-- Le compte se crée à la fin du questionnaire (26 déc. 2026) : la visite anonyme devient un compte, l'adresse suit dans l'équipe (e-mails de service, facturation).
create or replace function public.adresse_du_compte() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if new.email is distinct from old.email and coalesce(new.email, '') <> '' then update members set email = new.email where user_id = new.id and (email = '' or email is not distinct from old.email); end if;
  return new;
end $f$;
revoke all on function public.adresse_du_compte() from public, anon, authenticated;
drop trigger if exists adresse_du_compte on auth.users;
create trigger adresse_du_compte after update of email on auth.users for each row execute function public.adresse_du_compte();

-- Visites abandonnées : effacées après 30 jours, même si le questionnaire n'a jamais été enregistré
create or replace function public.nettoyer_invites() returns int language plpgsql security definer set search_path = public as $f$
declare n int;
begin
  delete from workspaces w where w.created_at < now() - interval '30 days'
    and exists (select 1 from members m join auth.users u on u.id = m.user_id where m.workspace_id = w.id and u.is_anonymous)
    and not exists (select 1 from members m join auth.users u on u.id = m.user_id where m.workspace_id = w.id and not coalesce(u.is_anonymous, false));
  delete from auth.users where is_anonymous and created_at < now() - interval '30 days';
  get diagnostics n = row_count;
  return n;
end $f$;
revoke all on function public.nettoyer_invites() from public, anon, authenticated;
