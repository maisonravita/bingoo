-- Bingoo sans TrustMRR (décision de Jean, 22 déc. 2026) : un catalogue à nous. Chaque SaaS est jugé à la main (Bingoo sait-il le livrer ?)
-- et chaque revenu a une preuve publique : comptes déposés (annuaire des entreprises) ou chiffre publié par le fondateur, avec date et lien.
-- L'ancien catalogue est archivé, sans accès public ; rien n'est supprimé ici.
alter table public.saas disable trigger explorer_sync_trustmrr_v7;
alter table public.saas disable trigger zz_explorer_catalogue_v7_saas;
drop function if exists public.explorer_reussites_chercher_v2(text, integer);
alter table public.explorer_reussites_v2 rename to explorer_reussites_archive;
drop trigger if exists zz_explorer_catalogue_v7_reussites on public.explorer_reussites_archive;
create table public.explorer_reussites_v2 (
  domaine text primary key, nom text not null, categorie text not null, pays text, tags text[], fait text not null, pour_qui text not null, probleme text,
  revenu_30j numeric not null, croissance_30j text, prix text, fonde date, source text not null check (source ~ '^https://' and source !~* 'trustmrr'), verifie_at timestamptz not null default now(),
  a_vendre boolean default false, recherche tsvector,
  montant_affiche text not null, preuve text not null check (preuve in ('comptes', 'fondateur')), date_chiffre text not null);
alter table public.explorer_reussites_v2 enable row level security;
revoke all on public.explorer_reussites_v2, public.explorer_reussites_archive from anon, authenticated;
comment on table public.explorer_reussites_v2 is 'Catalogue Bingoo : revenus à preuve publique. revenu_30j = équivalent mensuel, pour trier et filtrer seulement ; ce qui s''affiche est montant_affiche + date_chiffre + source.';

create temp table neuf (domaine text, nom text, categorie text, pays text, fait text, pour_qui text, mensuel numeric, montant text, preuve text, dt text, source text, niveau text, raison text, adaptation text, tags text[]) on commit drop;
insert into neuf values
('batappli.com','Batappli','BTP et artisans','FR','Crée les devis du bâtiment, suit les chantiers et les règlements.','Artisans et entreprises du bâtiment',184559,'2,2 M€ de chiffre d''affaires','comptes','2023','https://annuaire-entreprises.data.gouv.fr/entreprise/422467621','adaptable','la facturation électronique agréée','Devis de chantier en PDF, catalogue de prix, suivi des chantiers et des paiements, relances par e-mail.',array['devis','bâtiment','chantier']),
('henrri.com','Henrri','Facturation et comptabilité','FR','Crée des devis et suit les règlements des petites entreprises.','Indépendants et TPE',146188,'1,8 M€ de chiffre d''affaires','comptes','2024','https://annuaire-entreprises.data.gouv.fr/entreprise/838289437','adaptable','la facturation électronique agréée','Devis en PDF, clients, prestations, suivi des règlements et relances par e-mail.',array['devis','facture','indépendant']),
('planningpme.com','PlanningPME','Gestion de projet','FR','Planifie les équipes, les tâches et le matériel sur un même agenda.','PME avec des équipes sur le terrain',170350,'2 M€ de chiffre d''affaires','comptes','2024','https://annuaire-entreprises.data.gouv.fr/entreprise/440159721','constructible','','',array['planning','équipe','agenda']),
('dendreo.com','Dendreo','Éducation et formation','FR','Gère les sessions, les stagiaires et les documents des organismes de formation.','Organismes de formation',527493,'6,3 M€ de chiffre d''affaires','comptes','2024','https://annuaire-entreprises.data.gouv.fr/entreprise/799001391','constructible','','',array['formation','stagiaires','sessions']),
('sellsy.com','Sellsy','CRM et ventes','FR','Suit les prospects, les devis et les ventes au même endroit.','TPE et PME',1393069,'16,7 M€ de chiffre d''affaires','comptes','2024','https://annuaire-entreprises.data.gouv.fr/entreprise/509961074','adaptable','la comptabilité et la synchronisation bancaire','CRM simple : contacts, opportunités en colonnes, devis en PDF et rappels par e-mail.',array['crm','devis','prospects']),
('smartloc.fr','Smartloc','Immobilier','FR','Aide les propriétaires à gérer baux, loyers et quittances.','Propriétaires bailleurs',80560,'967 k€ de chiffre d''affaires','comptes','2025','https://annuaire-entreprises.data.gouv.fr/entreprise/751750548','constructible','','',array['location','bail','loyer','quittance']),
('xwiki.com','XWiki','Collaboration et documents','FR','Rassemble les connaissances d’une équipe dans un wiki.','Entreprises et organisations',352178,'4,2 M€ de chiffre d''affaires','comptes','2025','https://annuaire-entreprises.data.gouv.fr/entreprise/477865281','constructible','','',array['wiki','documentation','équipe']),
('yapla.com','Yapla','CRM et ventes','FR','Gère les adhésions, les événements et les dons des associations.','Associations et clubs',68312,'820 k€ de chiffre d''affaires (France)','comptes','2021','https://annuaire-entreprises.data.gouv.fr/entreprise/849330873','constructible','','',array['association','adhésion','dons']),
('eudonet.com','Eudonet','CRM et ventes','FR','Suit contacts, dons et adhésions avec un CRM adapté à chaque métier.','Associations, fédérations, enseignement',1874594,'22,5 M€ de chiffre d''affaires','comptes','2024','https://annuaire-entreprises.data.gouv.fr/entreprise/531852580','adaptable','les intégrations profondes avec les logiciels internes','CRM pour un seul métier : contacts, adhésions, relances et tableau de bord.',array['crm','association','contacts']),
('tally.so','Tally','Données et analytics','BE','Crée des formulaires et des sondages aussi simplement qu’un document.','Créateurs, équipes et petites entreprises',422000,'422 000 $ par mois','fondateur','avril 2026','https://blog.tally.so/the-road-from-4m-to-5m-arr/','constructible','','',array['formulaire','sondage','questionnaire']),
('youform.com','Youform','Données et analytics',null,'Crée des formulaires une question à la fois, à petit prix.','Indépendants et petites entreprises',18000,'18 000 $ par mois','fondateur','2026','https://www.indiehackers.com/post/tech/competing-on-price-to-carve-out-an-18k-mrr-foothold-Hp57IRVPq7v51y4jVDiD','constructible','','',array['formulaire','sondage']),
('recruitcrm.io','Recruit CRM','Recrutement','IN','Suit candidats, postes et clients des cabinets de recrutement.','Cabinets de recrutement',915000,'915 000 $ par mois','fondateur','mai 2026','https://www.indiehackers.com/post/tech/gaining-an-11m-arr-foothold-by-taking-on-an-outdated-incumbent-61O715V0AXD6kZ1j8hsc','constructible','','',array['crm','recrutement','candidats']),
('zigpoll.com','Zigpoll','E-commerce','US','Pose les bonnes questions aux acheteurs juste après leur commande.','Boutiques en ligne',125000,'125 000 $ par mois','fondateur','juin 2026','https://www.indiehackers.com/post/tech/hitting-125k-mrr-as-a-solo-founder-by-doubling-down-on-the-right-segment-c4o2Tfs6mjdpip5yZhaO','adaptable','l’intégration directe dans Shopify','Sondages courts envoyés par lien après achat, réponses analysées et résumées par IA.',array['sondage','e-commerce','avis']),
('savvycal.com','SavvyCal','Commerce et restauration','US','Partage un lien pour réserver un rendez-vous sans allers-retours.','Indépendants et équipes commerciales',10000,'Plus de 10 000 $ par mois','fondateur','2026','https://www.indiehackers.com/post/tech/analyzing-markets-for-months-before-finding-the-right-idea-and-building-a-5-figure-mrr-product-24ddaphAJ0Zn3m4RKtqc','adaptable','la synchronisation avec Google Agenda et Outlook','Page de réservation avec créneaux, rappels par e-mail et paiement, sur un agenda intégré.',array['rendez-vous','réservation','agenda']),
('schedo.app','Schedo','Commerce et restauration',null,'Prend les rendez-vous en ligne avec une page à son image.','Indépendants et petites équipes',5000,'5 000 $ par mois','fondateur','2025','https://www.indiehackers.com/post/my-niche-appointment-software-makes-5k-month-e24aae2369','constructible','','',array['rendez-vous','réservation','agenda']),
('750words.com','750 Words','Santé','US','Aide à écrire chaque jour et suit la régularité et l’humeur.','Personnes qui écrivent pour s’éclaircir les idées',26000,'26 000 $ par mois','fondateur','novembre 2025','https://www.indiehackers.com/post/tech/turning-a-neglected-17-year-old-side-project-into-a-26k-mo-business-ovMYCpcIKSpGMAUJaMJK','constructible','','',array['écriture','journal','habitude']),
('edusign.com','Edusign','Éducation et formation','FR','Remplace les feuilles de présence papier des écoles et formations.','Écoles et organismes de formation',500000,'500 000 $ par mois','fondateur','2025','https://www.indiehackers.com/post/tech/this-founder-grew-his-product-to-6m-arr-by-taking-advantage-of-being-small-yAw7nzk1w4kxgPXlHt0I','adaptable','les connexions aux logiciels des écoles','Présence par QR code, signature à l’écran, relances des absents et export PDF.',array['présence','émargement','formation']),
('subscribr.ai','Subscribr','IA et automatisation','US','Écrit des scripts de vidéos YouTube à partir d’une idée.','Créateurs de vidéos',62000,'Plus de 62 000 $ par mois','fondateur','2025','https://www.indiehackers.com/post/tech/leaving-a-funded-startup-and-bootstrapping-to-1m-yr-in-18-months-kPBpdxsTeQitOWOOVs2g','constructible','','',array['ia','script','contenu','youtube']),
('rentman.io','Rentman','Événements','NL','Organise le matériel, les équipes et les devis des prestataires d’événements.','Loueurs de matériel et prestataires événementiels',1250000,'Plus de 15 M$ par an','fondateur','2026','https://www.indiehackers.com/post/tech/building-a-15m-arr-saas-from-a-gap-he-found-at-his-brick-and-mortar-HFriCBQLHukAmdXVEj1q','adaptable','la logistique et les intégrations avancées','Stock de matériel, disponibilités, devis en PDF et planning des équipes par événement.',array['événement','location','matériel','devis']);
insert into public.saas (domaine, nom, statut, source, est_saas) select n.domaine, n.nom, 'ok', 'bingoo', true from neuf n where not exists (select 1 from public.saas s where s.domaine = n.domaine);
update public.saas s set nom = n.nom, statut = 'ok', categorie = n.categorie, constructible = true from neuf n where s.domaine = n.domaine;
insert into public.explorer_reussites_v2 (domaine, nom, categorie, pays, tags, fait, pour_qui, revenu_30j, source, montant_affiche, preuve, date_chiffre, recherche)
  select domaine, nom, categorie, pays, tags, fait, pour_qui, mensuel, source, montant, preuve, dt, to_tsvector('simple', concat_ws(' ', nom, categorie, fait, pour_qui, array_to_string(tags, ' '))) from neuf;
insert into public.faisabilite (cle, ok, niveau, raison, adaptation) select 'd:' || domaine, true, niveau, raison, adaptation from neuf
  on conflict (cle) do update set ok = true, niveau = excluded.niveau, raison = excluded.raison, adaptation = excluded.adaptation, at = now();

-- Recherche par mots
create function public.explorer_reussites_chercher_v2(q text, lim integer default 8) returns setof public.explorer_reussites_v2 language sql stable set search_path to '' as $f$
  with t as (select to_tsquery('simple', coalesce(nullif(array_to_string(array(select w || ':*' from unnest(regexp_split_to_array(lower(regexp_replace(coalesce(q,''), '[^[:alnum:] ]', ' ', 'g')), '\s+')) w where length(w) > 2), ' | '), ''), 'zzzzzz')) tq)
  select r.* from public.explorer_reussites_v2 r, t where coalesce(q,'') = '' or r.recherche @@ t.tq
  order by case when coalesce(q,'') = '' then 0 else ts_rank_cd(r.recherche, t.tq) end desc, r.revenu_30j desc nulls last limit least(lim, 20);
$f$;
revoke all on function public.explorer_reussites_chercher_v2(text, integer) from public, anon, authenticated;
grant execute on function public.explorer_reussites_chercher_v2(text, integer) to service_role;

-- L'index de l'Explorer ne contient plus que notre catalogue
create or replace function public.explorer_catalogue_v7_lignes(domaines text[] default null)
 returns table(domaine_brut text, priorite integer, saas_id uuid, origine text, categorie text, pays text, revenu_30j numeric, fonde date, verifie_at timestamptz, recherche text)
 language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
 select r.domaine,1,null::uuid,'bingoo'::text,r.categorie,r.pays,r.revenu_30j,r.fonde,r.verifie_at,lower(concat_ws(' ',r.nom,r.domaine,r.fait,r.pour_qui,r.categorie,array_to_string(r.tags,' ')))
 from public.explorer_reussites_v2 r where domaines is null or r.domaine=any(domaines);
$f$;
delete from public.explorer_catalogue_v7_index;
insert into public.explorer_catalogue_v7_index select * from public.explorer_catalogue_v7_lignes(null);
create trigger zz_explorer_catalogue_v7_reussites after insert or update or delete on public.explorer_reussites_v2 for each row execute function public.explorer_catalogue_v7_actualiser();

-- Ce que Bingoo livre en entier passe avant les versions simplifiées ; la preuve du chiffre suit la carte
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.explorer_catalogue_v7_historique(uuid,jsonb)'::regprocedure);
  n := replace(d, 'select * from selection order by verifie desc,revenu_30j desc nulls last,domaine offset off limit 12',
    'select *,coalesce((select f.niveau=''constructible'' from public.faisabilite f where f.cle=''d:''||selection.domaine),false) complet from selection order by complet desc,revenu_30j desc nulls last,domaine offset off limit 12');
  n := replace(n, 'r.prix prix', 'r.prix prix,p.complet,r.montant_affiche,r.preuve,r.date_chiffre');
  n := replace(n, 'when l.gratuit then ''Offre gratuite'' end', 'when l.gratuit then ''Offre gratuite'' end,false,null::text,null::text,null::text');
  n := replace(n, 'to_jsonb(cartes) order by verifie desc,revenu_30j', 'to_jsonb(cartes) order by complet desc,revenu_30j');
  if n not like '%r.montant_affiche%' or n not like '%false,null::text,null::text,null::text%' or n not like '%domaine) complet from%' and n not like '%,false) complet from selection%' or n not like '%order by complet desc,revenu_30j desc nulls last,domaine) from cartes%' then raise exception 'catalogue_v7_historique : texte inattendu'; end if;
  execute n;
  d := pg_get_functiondef('public.explorer_accueil_v3(jsonb)'::regprocedure);
  n := replace(d, 'r.fonde, r.a_vendre, r.recherche,', 'r.fonde, r.a_vendre, r.recherche, r.montant_affiche, r.preuve, r.date_chiffre, r.source, r.verifie_at,');
  if n = d then raise exception 'accueil_v3 : texte inattendu'; end if;
  execute n;
  d := pg_get_functiondef('public.explorer_accueil_v2(text)'::regprocedure);
  n := replace(d, 'verifie_at, a_vendre
    from', 'verifie_at, a_vendre, montant_affiche, preuve, date_chiffre
    from');
  if n = d then raise exception 'accueil_v2 : texte inattendu'; end if;
  execute n;
  d := pg_get_functiondef('public.bingoo_v1_pubs_marche(uuid,text,integer)'::regprocedure);
  n := replace(d, 'v.revenu_30j,', 'v.revenu_30j, v.montant_affiche, v.date_chiffre,');
  if n = d then raise exception 'pubs_marche : texte inattendu'; end if;
  execute n;
end $do$;

create or replace function public.explorer_fiche_v2(d text) returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('domaine', r.domaine, 'nom', r.nom, 'categorie', r.categorie, 'pays', r.pays, 'fait', r.fait, 'pour_qui', r.pour_qui, 'probleme', r.probleme,
    'revenu_30j', r.revenu_30j, 'montant_affiche', r.montant_affiche, 'preuve', r.preuve, 'date_chiffre', r.date_chiffre, 'source', r.source, 'verifie_at', r.verifie_at,
    'croissance_30j', null, 'g', null, 'prix', coalesce(s.prix_affiche, r.prix), 'fonde', r.fonde, 'a_vendre', false, 'vignette', s.image,
    'persona', s.cible, 'canaux', s.methode->'canaux', 'description', s.description, 'suspect', false,
    'decortique', (select jsonb_build_object('statut', dc.statut, 'fait_at', dc.fait_at) from saas_decortique dc where dc.domaine = r.domaine))
  from explorer_reussites_v2 r left join saas s using (domaine) where r.domaine = d $f$;

-- Recommandations : le métier choisi d'abord, puis ce que Bingoo livre en entier, puis la taille la plus proche de l'objectif
create or replace function public.onboarding_saas_cibles_v2(p jsonb default '{}'::jsonb) returns jsonb language sql stable security definer set search_path to 'public' as $f$
  with prm as (select nullif(p->>'categorie','') cat, greatest(500,least(1000000,coalesce(nullif(p->>'objectif','')::numeric,10000))) cible, coalesce(p->>'cartes','false')='true' cartes),
  base as materialized (
    select r.domaine,r.nom,r.categorie,r.pays,r.fait,r.pour_qui,r.revenu_30j,null::numeric g,r.fonde,r.verifie_at,r.montant_affiche,r.preuve,r.date_chiffre,r.source,s.image vignette,f.niveau,
      (case when prm.cat is null or r.categorie=prm.cat then 0 else 100 end)+(case when f.niveau='constructible' then 0 else 10 end)+abs(ln(r.revenu_30j/prm.cible)) distance
    from public.explorer_reussites_v2 r cross join prm left join public.saas s on s.domaine=r.domaine join public.faisabilite f on f.cle='d:'||r.domaine and f.niveau<>'non_constructible')
  select jsonb_build_object('total',(select count(*) from base),
    'filtres',jsonb_build_object('categories',coalesce((select jsonb_agg(categorie order by n desc,categorie) from (select categorie,count(*) n from base group by categorie) c),'[]'::jsonb)),
    'lignes',case when (select cartes from prm) then coalesce((select jsonb_agg(to_jsonb(x) order by x.distance,x.domaine) from (select * from base order by distance,domaine limit 8) x),'[]'::jsonb) else '[]'::jsonb end)
$f$;

create or replace function public.onboarding_vitrine_v1(ws uuid) returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $f$
begin
  if not coalesce(public.is_member(ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
  return (select jsonb_build_object('cartes',coalesce(jsonb_agg((x-'distance')||'{"mini":[]}'::jsonb order by n),'[]'::jsonb))
    from jsonb_array_elements(public.onboarding_saas_cibles_v2('{"objectif":15000,"cartes":true}'::jsonb)->'lignes') with ordinality t(x,n) where n<=5);
end $f$;

create or replace function public.saas_carrousel_public() returns jsonb language sql stable security definer set search_path to '' as $f$
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from (select r.domaine,r.nom,r.fait,r.montant_affiche,r.preuve,r.date_chiffre,r.source,s.image,f.niveau
    from public.explorer_reussites_v2 r join public.faisabilite f on f.cle='d:'||r.domaine join public.saas s on s.domaine=r.domaine
    where f.niveau<>'non_constructible' order by (f.niveau='constructible') desc, (s.image is not null) desc, r.revenu_30j desc, r.domaine limit 9) x $f$;
create or replace function public.saas_compte_public() returns bigint language sql stable security definer set search_path to 'public' as $f$ select count(*) from public.explorer_reussites_v2 $f$;

create or replace function public.saas_niveaux(p_domaines text[]) returns table(domaine text, niveau text, confirme boolean, adaptation text) language sql stable security definer set search_path to 'public' as $f$
  select substr(f.cle,3), f.niveau, true, f.adaptation from faisabilite f where auth.uid() is not null and f.niveau is not null and f.cle in (select 'd:'||x from unnest(p_domaines[1:60]) x)
$f$;
delete from public.explorer_accueil_cache;

-- Sélections déjà enregistrées avec l'ancien catalogue : archivées, elles se recalculent à la prochaine visite
create table public.onboarding_saas_previews_archive as select * from public.onboarding_saas_previews;
alter table public.onboarding_saas_previews_archive enable row level security;
revoke all on public.onboarding_saas_previews_archive from anon, authenticated;
delete from public.onboarding_saas_previews;
