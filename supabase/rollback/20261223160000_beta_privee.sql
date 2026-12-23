drop function if exists public.admin_beta_regler(text, text);
drop function if exists public.admin_beta();
delete from public.app_secrets where name in ('build_acces', 'build_beta');
