-- Recharge automatique Anthropic (app_secrets ia_recharge_auto = 1) : l'administration l'affiche à la place du solde déclaré, et un refus « solde vide » compte toujours.
do $do$
declare d text := pg_get_functiondef('public.admin_ia_credit()'::regprocedure); r text;
begin
  r := replace(d, $a$'epuise', v_epuise is not null and v_depuis is not null and v_epuise > v_depuis,$a$, $a$'recharge_auto', coalesce((select value = '1' from app_secrets where name = 'ia_recharge_auto'), false),
    'epuise', v_epuise is not null and (coalesce((select value = '1' from app_secrets where name = 'ia_recharge_auto'), false) or (v_depuis is not null and v_epuise > v_depuis)),$a$);
  if r = d then raise exception 'admin_ia_credit : texte inattendu'; end if; execute r;
end $do$;
