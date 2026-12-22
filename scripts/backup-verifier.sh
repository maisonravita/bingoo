#!/usr/bin/env bash
# Restaure la copie dans une base PostgreSQL 17 jetable (conteneur du robot) et compare les lignes table par table avec la source.
# Le dépôt est public, donc ses journaux aussi : on n'affiche que des totaux et des noms de tables, jamais une donnée.
# Usage : backup-verifier.sh fichier.dump   (DB_URL = source, en lecture seule)
set -euo pipefail
dump="$1"; C=bingoo-restauration; cible="postgresql://postgres:verif@localhost:55432/postgres"
docker run -d --rm --name $C -e POSTGRES_PASSWORD=verif -p 55432:5432 postgres:17 >/dev/null
trap 'docker rm -f $C >/dev/null 2>&1 || true' EXIT
for i in $(seq 1 60); do psql "$cible" -qAtc "select 1" >/dev/null 2>&1 && break; sleep 1; done
psql "$cible" -q -v ON_ERROR_STOP=1 <<'SQL'
create role anon; create role authenticated; create role service_role bypassrls; create role supabase_auth_admin; create role dashboard_user; create role supabase_admin;
create schema extensions;
create extension pgcrypto schema extensions; create extension "uuid-ossp" schema extensions; create extension pg_trgm schema extensions; create extension btree_gist schema extensions;
alter database postgres set search_path to "$user", public, extensions;
drop schema public;
SQL
pg_restore --no-owner --no-privileges -d "$cible" "$dump" 2> erreurs.txt || true
echo "erreurs de restauration : $(grep -c '^pg_restore: error' erreurs.txt || true)"
grep '^pg_restore: error' erreurs.txt | sed -E 's/(Key|DETAIL|CONTEXT).*//' | cut -c1-200 | sort | uniq -c | head -15 || true
compter() { # une ligne « schema.table nombre » par table
  psql "$1" -qAtF' ' -c "select format('select %L, count(*) from %I.%I;', schemaname||'.'||tablename, schemaname, tablename) from pg_tables where schemaname in ('public','auth') order by 1" | psql "$1" -qAtF' ' ; }
compter "$cible" > restaure.txt; compter "$DB_URL" > source.txt
python3 - "$2" <<'PY'
import sys
lire=lambda f:{l.split()[0]:int(l.split()[1]) for l in open(f) if len(l.split())==2}
avant,apres,r=lire(sys.argv[1]),lire('source.txt'),lire('restaure.txt')
manquantes=[t for t in avant if t not in r]
# La base vit pendant la copie : le nombre restauré doit tomber entre celui d'avant et celui d'après (ou à 1 % près)
ecarts=[(t,avant[t],r[t],apres.get(t)) for t in avant if t in r and not (min(avant[t],apres.get(t,0))<=r[t]<=max(avant[t],apres.get(t,0)) or abs(r[t]-avant[t])<=max(3,avant[t]*0.01))]
print(f"tables : {len(r)} restaurées sur {len(avant)} ; lignes : {sum(r.values())} restaurées, {sum(avant.values())} dans la source")
print("tables manquantes :",manquantes or "aucune"); print("écarts :",ecarts or "aucun")
essentielles=["public.workspaces","public.saas_apps","public.dossiers_projet","public.members","auth.users"]
vides=[t for t in essentielles if avant.get(t,0)>0 and not r.get(t,0)]
sys.exit(1 if manquantes or ecarts or vides else 0)
PY
psql "$cible" -qAt -c "select 'liens membres -> comptes cassés : '||count(*) from public.members m left join auth.users u on u.id=m.user_id where u.id is null" -c "select 'SaaS sans espace : '||count(*) from public.saas_apps a left join public.workspaces w on w.id=a.workspace_id where w.id is null" -c "select 'SaaS prêts avec leurs écrans : '||count(*) from public.saas_apps where statut='pret' and jsonb_array_length(coalesce(spec->'ecrans','[]'))>0" -c "select 'politiques de sécurité restaurées : '||count(*) from pg_policies where schemaname='public'"
echo "RESTAURATION VÉRIFIÉE"
