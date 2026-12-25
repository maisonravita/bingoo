-- Démonstrations réelles d'un SaaS (relevées par le robot) et contrôle qualité des vidéos UGC, avec une seule reprise automatique par vidéo
alter table saas_apps add column if not exists demos jsonb;
alter table ugc_videos add column if not exists controle jsonb, add column if not exists reprises int not null default 0;
