-- 3 déc. 2026 : la liste « SaaS à succès » mettait 3 à 7 s (la vue lisait les 27 000 SaaS à chaque page de 30).
-- Même résultat, sans UNION : l'index saas_ok_croissance sert directement le tri par croissance (2,7 s → 6 ms).
create index if not exists saas_ok_croissance on public.saas (score_croissance desc nulls last, nom) where statut = 'ok';
do $$ declare d text; p int; begin
 d := pg_get_viewdef('public.saas_liste'::regclass, true);
 p := position('FROM ( SELECT s1.id' in d);
 if p = 0 then return; end if;
 d := left(d, p-1) || 'FROM saas s LEFT JOIN saas_vitrine v ON v.id = s.id WHERE s.statut = ''ok''::text AND (( SELECT saas_acces() AS saas_acces) OR v.id IS NOT NULL) AND ( SELECT saas_liste_ok() AS saas_liste_ok);';
 execute 'create or replace view public.saas_liste as ' || d;
end $$;
