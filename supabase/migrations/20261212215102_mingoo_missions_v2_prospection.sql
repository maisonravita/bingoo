-- Lot C11 : type de mission « prospection » (trouver des clients, estimer leur besoin, chiffrer, préparer les messages à valider)
alter table public.mingoo_missions_v2 drop constraint mingoo_missions_v2_kind_check;
alter table public.mingoo_missions_v2 add constraint mingoo_missions_v2_kind_check check (kind in ('fournisseurs','opportunites','publicites','radar','espion','prospection'));
