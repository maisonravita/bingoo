#!/usr/bin/env bash
# Restaure une copie de secours (dossier « sauvegarde » de scripts/backup-api.mjs) et vérifie le résultat.
# Sans RESTORE_URL : essai dans un conteneur PostgreSQL 17 jetable (à chaque sauvegarde). Avec RESTORE_URL : base neuve et isolée.
# Journaux publics : seulement des totaux et des noms de tables, jamais une donnée.
set -euo pipefail
d="$1"; cible="${RESTORE_URL:-}"
if [ -z "$cible" ]; then
  C=bingoo-restauration; cible="postgresql://postgres:verif@localhost:55432/postgres"
  docker run -d --rm --name $C -e POSTGRES_PASSWORD=verif -p 55432:5432 postgres:17 >/dev/null; trap 'docker rm -f $C >/dev/null 2>&1 || true' EXIT
  for i in $(seq 1 60); do psql "$cible" -qAtc "select 1" >/dev/null 2>&1 && break; sleep 1; done
fi
P() { psql "$cible" -qAt "$@"; }
P -v ON_ERROR_STOP=1 <<'SQL'
do $$ declare r text; begin foreach r in array array['anon','authenticated','service_role'] loop if not exists (select 1 from pg_roles where rolname=r) then execute format('create role %I', r); end if; end loop; end $$;
create schema if not exists extensions; create schema if not exists auth;
create extension if not exists pgcrypto schema extensions; create extension if not exists "uuid-ossp" schema extensions; create extension if not exists pg_trgm schema extensions; create extension if not exists btree_gist schema extensions;
create or replace function auth.uid() returns uuid language sql stable as 'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
create or replace function auth.jwt() returns jsonb language sql stable as 'select nullif(current_setting(''request.jwt.claims'', true), '''')::jsonb';
create or replace function auth.role() returns text language sql stable as 'select current_setting(''request.jwt.claim.role'', true)';
SQL
export PGOPTIONS="-c search_path=public,extensions"
erreurs=0
jouer() { P -f "$1" >/dev/null 2> e.txt || true; n=$(grep -c "ERROR" e.txt || true); erreurs=$((erreurs+n)); echo "$(basename "$1") : $n erreur(s)"; grep "ERROR" e.txt | sed -E 's/.*ERROR: +//' | grep -v "Key (" | cut -c1-150 | sort | uniq -c | sort -rn | head -5 || true; }
jouer "$d/schema/1-types.sql"; jouer "$d/schema/1-mingoo.sql"
P -f "$d/fonctions.sql" >/dev/null 2>&1 || true # premier passage : des tables se servent de fonctions, et l'inverse ; seul le second compte
jouer "$d/schema/2-tables.sql"; jouer "$d/fonctions.sql"; jouer "$d/schema/3-defauts.sql"
P -c "create unlogged table if not exists _brut (j text)"
ok=0; ko=0; lignes=0
for f in "$d"/*.ndjson; do
  t=$(basename "$f" .ndjson); attendu=$(wc -l < "$f"); [ "$attendu" = 0 ] && { ok=$((ok+1)); continue; }
  P -c "truncate _brut" -c "\copy _brut from '$f' with (format csv, quote e'\x01', delimiter e'\x02')" >/dev/null
  if [ "$(P -c "select to_regclass('public.\"$t\"') is null")" = t ]; then ko=$((ko+1)); echo "table absente : $t"; continue; fi
  cols=$(P -c "select string_agg(quote_ident(attname), ',' order by attnum) from pg_attribute where attrelid='public.\"$t\"'::regclass and attnum>0 and not attisdropped and attgenerated=''")
  P -c "insert into public.\"$t\" ($cols) overriding system value select $cols from (select (json_populate_record(null::public.\"$t\", j::json)).* from _brut) x" >/dev/null 2> e.txt || true
  recu=$(P -c "select count(*) from public.\"$t\""); lignes=$((lignes+recu))
  if [ "$recu" = "$attendu" ]; then ok=$((ok+1)); else ko=$((ko+1)); echo "écart $t : $recu / $attendu ; $(grep ERROR e.txt | sed -E 's/: ".*//' | cut -c1-120 | head -1)"; fi
done
P -c "drop table _brut"
jouer "$d/schema/5-index.sql"; jouer "$d/schema/4-contraintes.sql"; # des clés étrangères s'appuient sur des index uniques
 jouer "$d/schema/6-politiques.sql"; jouer "$d/schema/7-declencheurs.sql"; jouer "$d/schema/8-vues.sql"; jouer "$d/schema/9-droits.sql"
echo "tables conformes : $ok ; en écart : $ko ; lignes restaurées : $lignes ; erreurs de structure : $erreurs"
P -c "select 'SaaS prêts avec leurs écrans : '||count(*) from saas_apps where statut='pret' and jsonb_array_length(coalesce(spec->'ecrans','[]'))>0" -c "select 'politiques de sécurité : '||count(*) from pg_policies where schemaname='public'" -c "select 'droit calculé par la base restaurée pour un abonné : '||coalesce((select public.bingoo_v1_plan(id) from workspaces where plan='bingoo_premium' limit 1),'?')"
[ "$ko" = 0 ] && [ "$erreurs" = 0 ] && echo "DONNÉES RESTAURÉES À L'IDENTIQUE"
