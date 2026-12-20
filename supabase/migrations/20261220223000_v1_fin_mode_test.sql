-- 20 déc. 2026 (accord de Jean, lot 1) : lancement payant. L'offre choisie dans le parcours n'ouvre plus de droits sans paiement Stripe.
update public.bingoo_reglages set valeur = 'false'::jsonb where cle = 'apercu_test';
