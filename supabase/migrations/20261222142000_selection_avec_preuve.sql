-- La sélection du parcours porte la preuve du revenu (montant, origine, date, source)
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.onboarding_selection_v3(uuid,jsonb,text)'::regprocedure);
  n := replace(d, '''g'',x->''g'',''verifie_at''', '''g'',x->''g'',''montant_affiche'',left(coalesce(x->>''montant_affiche'',''''),60),''preuve'',x->''preuve'',''date_chiffre'',left(coalesce(x->>''date_chiffre'',''''),30),''source'',x->''source'',''verifie_at''');
  if n = d then raise exception 'selection_v3 : texte inattendu'; end if;
  execute n;
end $do$;
