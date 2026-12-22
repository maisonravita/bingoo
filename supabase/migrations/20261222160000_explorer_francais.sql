-- Explorer en français : texte traduit à la demande (pitch_fr), recherche en français sur des fiches anglaises,
-- filtre « constructible par Bingoo » et trois opportunités mises en avant selon le secteur et l'objectif du membre.
create or replace function public.explorer_mots_recherche(q text) returns text[] language sql immutable set search_path to 'pg_catalog' as $f$
 with d as (select '{"reservation":"booking|reserv","rendezvous":"appointment|booking|schedul","rdv":"appointment|booking|rendez","planning":"schedul|planning|calendar","agenda":"calendar|schedul|agenda","facture":"invoic|billing|factur","facturation":"invoic|billing|factur","devis":"quote|proposal|estimate|devis","recrutement":"recruit|hiring|applicant|recrut","candidat":"applicant|candidate|recruit","formation":"training|course|lms|learning|formation","cours":"course|lesson|learning","ecole":"school|classroom","immobilier":"real estate|property|immobili","location":"rental|rent|location","loyer":"rent|tenant|landlord","association":"nonprofit|membership|association","adherent":"member|adherent","avis":"review|testimonial|feedback|avis","sondage":"survey|poll|sondage","formulaire":"form builder|forms|survey|formulaire","enquete":"survey|enquet","client":"client|customer|crm","vente":"sales|vente","prospect":"lead|prospect","stock":"inventory|stock","commande":"order|commande","boutique":"shop|store|ecommerce|boutique","restaurant":"restaurant|menu","coiffeur":"salon|beauty|barber","beaute":"beauty|salon|spa","sante":"health|wellness|sante","sport":"fitness|sport|workout","projet":"project|projet","tache":"task|to-do|tache","equipe":"team|equipe","conge":"leave|time off|pto|conge","depense":"expense|depense","comptabilite":"accounting|bookkeeping|comptab","contrat":"contract|contrat","signature":"signature|esign|e-sign","juridique":"legal|law|juridi","evenement":"event|ticketing|evenement","billet":"ticket|billet","document":"document","reseau":"social|network|reseau","publicite":"ads|advertis|publicit","courriel":"email","traduction":"translat|traduc","ecriture":"writing|writer|copywrit","redaction":"writing|writer|copywrit|content","video":"video","chantier":"construction|contractor|chantier","batiment":"construction|contractor|batiment","maintenance":"maintenance","voiture":"car|vehicle|auto","transport":"fleet|logistic|transport","budget":"budget","temps":"time track|timesheet|temps","suivi":"track|suivi","menage":"cleaning|menage","conciergerie":"short-term rental|vacation rental|airbnb|property manag|concierge"}'::jsonb j),
 w as (select regexp_replace(translate(lower(x),'éèêëàâäîïôöûüùç-','eeeeaaaiioouuuc'),'\s','','g') n, lower(x) brut, o from regexp_split_to_table(btrim(coalesce(q,'')),'\s+') with ordinality t(x,o) where x<>'')
 select coalesce(array_agg(regexp_replace(brut,'([^[:alnum:]])','\\\1','g')||coalesce('|'||(j->>n),'|'||(j->>regexp_replace(n,'(s|x)$','')),'') order by o),'{}') from w,d where n not in ('de','des','du','la','le','les','un','une','pour','et','en','a','d','l','mon','ma','logiciel','outil','saas')
$f$;
revoke all on function public.explorer_mots_recherche(text) from public, anon, authenticated;

create or replace function public.explorer_catalogue_v7_lignes(domaines text[] default null)
 returns table(domaine_brut text, priorite integer, saas_id uuid, origine text, categorie text, pays text, revenu_30j numeric, fonde date, verifie_at timestamptz, recherche text)
 language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
 select r.domaine,1,null::uuid,'bingoo'::text,r.categorie,r.pays,r.revenu_30j,r.fonde,r.verifie_at,lower(concat_ws(' ',r.nom,r.domaine,r.fait,r.pour_qui,r.categorie,array_to_string(r.tags,' ')))
 from public.explorer_reussites_v2 r where domaines is null or r.domaine=any(domaines)
 union all
 select s.domaine,2,s.id,'bingoo'::text,s.categorie,s.pays,null::numeric,null::date,s.lu_at,lower(concat_ws(' ',s.nom,s.domaine,s.pitch_fr->>'fait',s.description,s.categorie))
 from public.saas s where (domaines is null or s.domaine=any(domaines)) and s.inspiration and s.statut='ok'
   and not exists (select 1 from public.explorer_reussites_v2 r where r.domaine=s.domaine)
   and public.explorer_catalogue_visible_v7(concat_ws(' ',s.nom,s.domaine,s.description));
$f$;

create or replace function public.explorer_catalogue_v7_historique(ws uuid, p jsonb default '{}'::jsonb) returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $f$
declare
 mots text[] := public.explorer_mots_recherche(left(coalesce(p->>'q',''),120));
 cat text := nullif(p->>'categorie',''); pay text := nullif(p->>'pays',''); niv text := nullif(p->>'niveau',''); prv text := nullif(p->>'preuve','');
 rmin numeric := case when p->>'revenu_min' ~ '^[0-9]{1,8}$' then (p->>'revenu_min')::numeric else 0 end;
 rmax numeric := case when p->>'revenu_max' ~ '^[0-9]{1,8}$' then (p->>'revenu_max')::numeric end;
 off integer := case when p->>'offset' ~ '^[0-9]{1,6}$' then least((p->>'offset')::integer,100000) else 0 end;
 obj numeric := case when p->>'profil_objectif' ~ '^[1-9][0-9]{1,7}$' then (p->>'profil_objectif')::numeric end; pcat text := nullif(p->>'profil_categorie','');
begin
 if not coalesce(public.is_member(ws),false) then raise exception 'Accès refusé' using errcode='42501'; end if;
 return (
 with base as materialized (
   select c.*,coalesce(f.niveau,'inspiration') niveau,f.adaptation,coalesce(r.preuve,'inconnu') preuve,
     case coalesce(f.niveau,'inspiration') when 'constructible' then 0 when 'adaptable' then 1 when 'inspiration' then 2 else 3 end rang
   from public.explorer_catalogue_v7_index c left join public.faisabilite f on f.cle='d:'||c.domaine_brut left join public.explorer_reussites_v2 r on r.domaine=c.domaine_brut and c.priorite=1
 ), filtres as materialized (
   select b.*,case when obj is not null and b.rang<2 and b.priorite=1 then row_number() over (partition by (b.rang<2 and b.priorite=1) order by (pcat is not null and b.categorie=pcat) desc,b.rang,abs(ln(greatest(b.revenu_30j,1)/obj)),b.domaine_brut) end choix
   from base b where (cat is null or b.categorie=cat) and (pay is null or b.pays=pay) and (niv is null or b.niveau=niv or (niv='bingoo' and b.rang<2)) and (prv is null or b.preuve=prv)
    and (rmin=0 or b.revenu_30j>=rmin) and (rmax is null or b.revenu_30j<rmax) and not exists (select 1 from unnest(mots) m where b.recherche !~ m)
 ), ordre as materialized (
   select f.domaine_brut,row_number() over (order by case when f.choix<=3 then f.choix else 9 end,f.rang,f.revenu_30j desc nulls last,(s.image is not null) desc,md5(f.domaine_brut)) o
   from filtres f left join public.saas s on s.domaine=f.domaine_brut
 ), cartes as (
   select x.o,p.domaine_brut domaine,coalesce(r.nom,public.saas_nom_affiche(s.nom,s.domaine)) nom,p.categorie,p.pays,coalesce(r.fait,nullif(s.pitch_fr->>'fait',''),s.description) fait,coalesce(r.pour_qui,nullif(s.pitch_fr->>'pour_qui',''),s.cible) pour_qui,p.revenu_30j,p.verifie_at,
     p.priorite=1 verifie,false verrouille,s.image vignette,r.source source_url,coalesce(s.prix_affiche,r.prix) prix,s.essai,r.montant_affiche,p.preuve,r.date_chiffre,p.niveau,p.adaptation,coalesce(p.choix<=3,false) pour_toi
   from ordre x join filtres p using(domaine_brut) left join public.explorer_reussites_v2 r on r.domaine=p.domaine_brut and p.priorite=1 left join public.saas s on s.domaine=p.domaine_brut
   where x.o>off and x.o<=off+12
 )
 select jsonb_build_object('total',(select count(*) from filtres),'trustmrr',0,'bingoo',(select count(*) from filtres),
   'cartes',coalesce((select jsonb_agg(to_jsonb(cartes)-'o' order by o) from cartes),'[]'::jsonb),
   'categories',coalesce((select jsonb_agg(categorie order by categorie) from (select distinct categorie from base where categorie is not null) c),'[]'::jsonb),
   'niveaux',coalesce((select jsonb_object_agg(niveau,n) from (select niveau,count(*) n from base group by 1) z),'{}'::jsonb)));
end $f$;

create or replace function public.explorer_inspirations_chercher(q text, lim integer default 10) returns table(domaine text, nom text, categorie text, pays text, fait text, pour_qui text, prix text)
 language sql stable security definer set search_path to 'public' as $f$
 with m as materialized (select explorer_mots_recherche(q) a)
 select s.domaine,saas_nom_affiche(s.nom,s.domaine),s.categorie,s.pays,coalesce(nullif(s.pitch_fr->>'fait',''),s.description),s.cible,s.prix_affiche from m,explorer_catalogue_v7_index c join saas s on s.id=c.saas_id
 where c.priorite=2 and cardinality(m.a)>0 and not exists (select 1 from unnest(m.a) x where c.recherche !~ x)
 order by (s.image is not null) desc,md5(s.domaine) limit least(lim,20) $f$;
