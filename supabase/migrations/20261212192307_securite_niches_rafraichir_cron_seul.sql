-- saas_niches_rafraichir vide puis reconstruit un cache : seule la tâche programmée (rôle postgres) doit pouvoir l'appeler.
-- Appliquée en base le 12 déc. 2026. Vérifié : anon = non, authenticated = non, postgres (tâche bingoo-niches-cache) = oui.
revoke execute on function public.saas_niches_rafraichir() from public, anon, authenticated;
