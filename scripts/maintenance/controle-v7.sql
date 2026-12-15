-- Exécuter dans une session dédiée avec accès en lecture aux tables concernées.
-- Remplacer uniquement le NULL ci-dessous par l'UUID de l'espace de Jean.
-- Un nom est un indice, jamais une autorisation de suppression.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '15s';
SET LOCAL row_security = off; -- échouer si des politiques masqueraient des lignes

WITH cible AS (SELECT NULL::uuid AS espace),
apps AS (
  SELECT a.id, a.slug, a.statut, a.public, a.projet_id,
    (SELECT count(*) FROM public.saas_app_users u WHERE u.app_id=a.id) AS comptes,
    (SELECT count(*) FROM public.saas_app_rows r WHERE r.app_id=a.id) AS lignes,
    (SELECT count(*) FROM public.dossiers_projet d WHERE d.app_id=a.id) AS dossiers_lies
  FROM public.saas_apps a JOIN cible c ON c.espace=a.workspace_id
  LEFT JOIN public.saas_projets p ON p.id=a.projet_id AND p.workspace_id=a.workspace_id
  WHERE 'outil créatif' IN (lower(trim(a.spec->>'nom')), lower(trim(a.brouillon->>'nom')), lower(trim(p.data->>'nom')))
),
dossiers AS (
  SELECT d.id,d.app_id,d.created_at,
    (SELECT count(*) FROM public.dossier_decisions m WHERE m.dossier_id=d.id) AS decisions,
    EXISTS (SELECT 1 FROM apps a WHERE a.id=d.app_id) AS lie_au_candidat
  FROM public.dossiers_projet d JOIN cible c ON c.espace=d.workspace_id
  WHERE lower(trim(d.reference))='redak.io' AND lower(trim(d.concept)) LIKE 'test v7%'
)
SELECT CASE WHEN espace IS NULL THEN 'Espace à renseigner'
            WHEN (SELECT count(*) FROM apps) <> 1 OR (SELECT count(*) FROM dossiers) <> 1
              THEN 'Cible absente ou ambiguë'
            ELSE 'Identifiants à confirmer avec Jean' END AS controle,
       coalesce((SELECT jsonb_agg(a) FROM apps a),'[]'::jsonb) AS applications,
       coalesce((SELECT jsonb_agg(d) FROM dossiers d),'[]'::jsonb) AS dossiers,
       (SELECT jsonb_agg(jsonb_build_object('table',conrelid::regclass::text,
                 'contrainte',pg_get_constraintdef(oid)) ORDER BY conname)
        FROM pg_constraint WHERE contype='f'
        AND confrelid IN ('public.saas_apps'::regclass,'public.dossiers_projet'::regclass))
        AS dependances_directes
FROM cible;
ROLLBACK;
