-- Appliquée via MCP le 20 déc. 2026 (menage_versions_orphelines) : bingoo_menage() supprime aussi les versions et les
-- données d'exemple des SaaS supprimés, ou retirés depuis plus de 30 jours. Ménage manuel du jour : 462 versions
-- orphelines + VACUUM FULL de saas_app_versions et saas_app_rows (351 Mo → 321 Mo).
select 1;
