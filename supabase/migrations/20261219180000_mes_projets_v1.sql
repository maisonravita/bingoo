-- Pro : pas de vidéo UGC
create or replace function public.bingoo_v1_plafonds(p_formule text)
returns jsonb language sql immutable set search_path to 'pg_catalog' as $function$
  select case p_formule
    when 'free' then jsonb_build_object('fiches',0,'rapports',0,'publicites',0,'publicites_par_saas',0,'projets',0,'hebergements',0,'ugc',0,'motion_autonome',0)
    when 'pro' then jsonb_build_object('fiches',50,'rapports',10,'publicites',30,'publicites_par_saas',5,'projets',2,'hebergements',1,'ugc',0,'motion_autonome',0)
    when 'build' then jsonb_build_object('fiches',200,'rapports',50,'publicites',150,'publicites_par_saas',null,'projets',4,'hebergements',3,'ugc',4,'motion_autonome',2)
    when 'studio' then jsonb_build_object('fiches',500,'rapports',100,'publicites',500,'publicites_par_saas',null,'projets',8,'hebergements',6,'ugc',12,'motion_autonome',8)
    else null end
$function$;
-- Mes projets : chaque dossier garde le parcours du projet (nom, SaaS d'inspiration, conception) pour pouvoir y revenir
alter table public.dossiers_projet add column if not exists brouillon jsonb;
