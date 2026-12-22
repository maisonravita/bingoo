-- Trois niveaux (Jean, 22 déc. 2026) : constructible, adaptable (version simplifiée et originale), non constructible.
alter table public.faisabilite add column if not exists niveau text check (niveau in ('constructible','adaptable','non_constructible')), add column if not exists adaptation text;

-- Niveau de chaque SaaS affiché. « confirme » = jugé par l'IA ; sinon estimation par les règles du catalogue, revérifiée avant tout paiement.
create or replace function public.saas_niveaux(p_domaines text[]) returns table (domaine text, niveau text, confirme boolean, adaptation text)
language sql stable security definer set search_path to 'public'
as $f$
  select s.domaine,
    case when f.niveau is not null then f.niveau
      when s.constructible_ia then 'constructible'
      when s.constructible_ia = false then 'non_constructible'
      when s.constructible then 'constructible'
      when lower(concat_ws(' ', s.description, s.trustmrr->>'proposition', s.trustmrr->>'description', array_to_string(s.tags, ' '))) ~
        '(blockchain|crypto|web3|\mvpn\M|proxy|hosting|h[ée]bergement|infrastructure|hardware|mat[ée]riel|\mdevices?\M|\mesim\M|voip|trading|betting|paris sportifs|banking|insurance|payroll|\mkyc\M|\maml\M|identity|marketplace|place de march|text-to-speech|voice clon|video generat|generates? (ai )?videos?|image generat|3d|\mgames?\M|undetect|bypass|scrap|crawl|agency|consulting|done-for-you|flights?|airlines?|shipping|logistics|database of|\msdk\M)' then 'non_constructible'
      when s.constructible = false then 'adaptable' end,
    f.niveau is not null or s.constructible_ia is not null, f.adaptation
  from saas s left join faisabilite f on f.cle = 'd:' || s.domaine
  where auth.uid() is not null and s.domaine = any(p_domaines[1:60])
$f$;
revoke all on function public.saas_niveaux(text[]) from public, anon;
grant execute on function public.saas_niveaux(text[]) to authenticated;

-- Parcours automatique : constructibles, et adaptables confirmés. Jamais un non constructible.
do $d$ declare def text := pg_get_functiondef('public.onboarding_saas_cibles_v2'::regproc); neuf text; begin
  neuf := replace(def, 'and coalesce(s.constructible_ia,s.constructible,false)', 'and coalesce((select f.niveau <> ''non_constructible'' from public.faisabilite f where f.cle = ''d:'' || s.domaine), s.constructible_ia, s.constructible, false)');
  if neuf = def then raise exception 'cibles_v2 inchangé'; end if;
  execute neuf;
end $d$;
