-- Pièces jointes de Mingoo : seau privé, sans accès direct des membres.
-- Le serveur délivre une adresse d'envoi signée par fichier (espace/membre/…) et relit lui-même les fichiers.
-- Additif : aucune table existante n'est modifiée.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mingoo-pj', 'mingoo-pj', false, 10485760, array[
  'image/png','image/jpeg','image/gif','image/webp','application/pdf',
  'text/plain','text/csv','text/markdown','application/json',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do nothing;
