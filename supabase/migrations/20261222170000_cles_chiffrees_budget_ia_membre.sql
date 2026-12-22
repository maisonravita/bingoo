-- Clés branchées par les membres (Anthropic, Stripe, GitHub, connexions) : chiffrées en base, clé maîtresse dans Supabase Vault,
-- lues par le serveur seulement. Budget IA mensuel par membre, alerte à 80 %, coût des SaaS dans l'espace administrateur. (Déjà appliquée)
do $do$ begin if not exists (select 1 from vault.secrets where name='bingoo_cles_membres') then perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'bingoo_cles_membres','Chiffre les clés que les membres branchent (saas_app_secrets)'); end if; end $do$;
create or replace function public.saas_cle_maitre() returns text language sql stable security definer set search_path to '' as $f$ select decrypted_secret from vault.decrypted_secrets where name='bingoo_cles_membres' $f$;
create or replace function public.saas_chiffrer(v text) returns text language sql volatile security definer set search_path to '' as $f$
 select case when v is null or v='' then null when v like 'chf1:%' then v else 'chf1:'||encode(extensions.pgp_sym_encrypt(v,public.saas_cle_maitre(),'cipher-algo=aes256'),'base64') end $f$;
create or replace function public.saas_dechiffrer(v text) returns text language sql stable security definer set search_path to '' as $f$
 select case when v is null or v='' then null when v like 'chf1:%' then extensions.pgp_sym_decrypt(decode(substr(v,6),'base64'),public.saas_cle_maitre()) end $f$;
revoke all on function public.saas_cle_maitre(), public.saas_chiffrer(text), public.saas_dechiffrer(text) from public, anon, authenticated, service_role;
create or replace function public.saas_app_secrets_chiffre() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
 new.stripe_key := public.saas_chiffrer(new.stripe_key); new.ia_cle := public.saas_chiffrer(new.ia_cle); new.github_token := public.saas_chiffrer(new.github_token);
 if new.connexions_cles is not null then new.connexions_cles := (select coalesce(jsonb_object_agg(k,public.saas_chiffrer(v)),'{}'::jsonb) from jsonb_each_text(new.connexions_cles) t(k,v)); end if;
 return new;
end $f$;
revoke all on function public.saas_app_secrets_chiffre() from public, anon, authenticated;
drop trigger if exists saas_app_secrets_chiffre on public.saas_app_secrets;
create trigger saas_app_secrets_chiffre before insert or update on public.saas_app_secrets for each row execute function public.saas_app_secrets_chiffre();
update public.saas_app_secrets set maj=maj;
revoke all on public.saas_app_secrets from anon, authenticated;
create or replace function public.saas_cle_lire(p_app uuid, p_champ text) returns text language sql stable security definer set search_path to '' as $f$
 select public.saas_dechiffrer(case p_champ when 'stripe_key' then stripe_key when 'ia_cle' then ia_cle when 'github_token' then github_token end) from public.saas_app_secrets where app_id=p_app $f$;
create or replace function public.saas_connexions_lire(p_app uuid) returns jsonb language sql stable security definer set search_path to '' as $f$
 select coalesce((select jsonb_object_agg(k,public.saas_dechiffrer(v)) from public.saas_app_secrets s, jsonb_each_text(coalesce(s.connexions_cles,'{}'::jsonb)) t(k,v) where s.app_id=p_app),'{}'::jsonb) $f$;
revoke all on function public.saas_cle_lire(uuid,text), public.saas_connexions_lire(uuid) from public, anon, authenticated;
grant execute on function public.saas_cle_lire(uuid,text), public.saas_connexions_lire(uuid) to service_role;
insert into public.app_secrets(name,value) values ('ia_budget_membre_eur','2') on conflict (name) do nothing;
create or replace function public.saas_ia_budget(p_app uuid) returns jsonb language sql stable security definer set search_path to 'public' as $f$
 with a as (select workspace_id w from saas_apps where id=p_app),
 c as (select coalesce(sum(u.cost_eur),0) eur from ai_usage u where u.workspace_id is null and u.at>=date_trunc('month',now()) and u.feature in (select left(x||s.slug,60) from saas_apps s, unnest(array['app/ia/','app/ia-public/']) x where s.workspace_id=(select w from a)))
 select jsonb_build_object('workspace_id',(select w from a),'mois',saas_app_ia_mois(p_app),'eur',round((select eur from c)::numeric,4),'budget',coalesce((select value::numeric from app_secrets where name='ia_budget_membre_eur' and value ~ '^[0-9]+([.][0-9]+)?$'),2),
  'premium',(select count(*) from workspaces where plan like 'bingoo%' and plan_status='active' and coalesce(stripe_subscription,'')<>'')) $f$;
create or replace function public.saas_ia_prevenir(p_ws uuid, p_texte text) returns text language plpgsql security definer set search_path to 'public' as $f$
declare mail text;
begin
 perform pg_advisory_xact_lock(hashtext('ia_quota'||p_ws::text));
 if exists (select 1 from activity where workspace_id=p_ws and kind='ia_quota_saas' and created_at>=date_trunc('month',now())) then return null; end if;
 insert into activity(workspace_id,kind,summary) values (p_ws,'ia_quota_saas',p_texte);
 select u.email into mail from workspaces w join auth.users u on u.id=w.created_by where w.id=p_ws; return mail;
end $f$;
revoke all on function public.saas_ia_budget(uuid), public.saas_ia_prevenir(uuid,text) from public, anon, authenticated;
grant execute on function public.saas_ia_budget(uuid), public.saas_ia_prevenir(uuid,text) to service_role;
do $do$ declare d text; n text; begin
 d := pg_get_functiondef('public.admin_tableau()'::regprocedure);
 if d like '%cout_saas%' then return; end if;
 n := replace(d,$a$'constructions', (select count(*) from saas_apps s where s.workspace_id = w.id$a$,$b$'cout_saas', (select round(coalesce(sum(a.cost_eur), 0)::numeric, 2) from ai_usage a where a.workspace_id is null and a.at >= mois and a.feature in (select left(x || s.slug, 60) from saas_apps s, unnest(array['app/ia/', 'app/ia-public/']) x where s.workspace_id = w.id)),
        'constructions', (select count(*) from saas_apps s where s.workspace_id = w.id$b$);
 if n=d then raise exception 'admin_tableau : texte inattendu'; end if; execute n;
end $do$;
