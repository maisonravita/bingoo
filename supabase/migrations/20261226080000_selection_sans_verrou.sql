-- La première entreprise choisie bloquait tous les autres secteurs sur la même sélection. La recherche suit désormais toujours les critères ; seul le dernier choix est gardé.
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.onboarding_selection_v3(uuid,jsonb,text)'::regprocedure);
  n := regexp_replace(d, '  -- Le serveur ne renvoie que la sélection déjà confirmée.*?if found then return snap; end if;\n', '');
  if n = d then raise exception 'selection_v3 : verrou introuvable'; end if;
  d := n;
  n := regexp_replace(d, '  -- Le premier clic validé gagne[^\n]*\n', '');
  n := regexp_replace(n, E'created_at=now\\(\\)\\s+where s\\.snapshot->>''version'' is distinct from ''3'';', 'created_at=now();');
  if n = d or n like '%is distinct from ''3''%' then raise exception 'selection_v3 : écriture inattendue'; end if;
  execute n;
end $do$;
