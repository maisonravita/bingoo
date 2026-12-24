-- Les vidéos se paient sur le compte HeyGen : elles ne sont plus retirées du solde Anthropic affiché et surveillé. Le budget du jour les compte toujours.
do $do$
declare d text; r text;
begin
  d := pg_get_functiondef('public.admin_ia_credit()'::regprocedure);
  r := replace(d, 'into v_reel from ai_usage where at >= coalesce(v_depuis, now());', 'into v_reel from ai_usage where at >= coalesce(v_depuis, now()) and model is distinct from ''heygen'';');
  if r = d then raise exception 'admin_ia_credit : texte inattendu'; end if; execute r;
  d := pg_get_functiondef('public.bingoo_sante_calcul()'::regprocedure);
  r := replace(d, 'from ai_usage where at >= (select value::timestamptz', 'from ai_usage where model is distinct from ''heygen'' and at >= (select value::timestamptz');
  if r = d then raise exception 'bingoo_sante_calcul : texte inattendu'; end if; execute r;
end $do$;
