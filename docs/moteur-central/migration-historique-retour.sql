-- Retour en arrière de migration-historique.sql (testé sur une base isolée). Sans effet sur le contenu des sites :
-- le serveur continue de modifier les sites sans historique détaillé (écriture conditionnelle sur la version).
begin;
drop function if exists public.atelier_enregistrer(uuid, uuid, integer, jsonb, text, uuid, text, jsonb, text[], jsonb, jsonb, text, jsonb, bigint);
drop trigger if exists saas_app_operations_menage on public.saas_app_operations;
drop function if exists public.saas_app_operations_menage();
drop table if exists public.saas_app_operation_cles;
drop table if exists public.saas_app_operations;
drop index if exists public.saas_apps_id_workspace;
commit;
