-- Coût par projet : à quel projet, quelle étape et quel écran chaque appel IA a servi (additif, sans effet sur l'existant)
alter table public.ai_usage add column if not exists contexte jsonb;
create index if not exists ai_usage_projet on public.ai_usage ((contexte->>'projet')) where contexte is not null;
