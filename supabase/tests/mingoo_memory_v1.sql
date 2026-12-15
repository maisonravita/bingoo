begin;
do $fixture$ begin perform set_config('test.member',user_id::text,true),set_config('test.workspace',workspace_id::text,true)
from public.members limit 1; end $fixture$;
set local role authenticated;
do $test$
declare
  w uuid:=current_setting('test.workspace')::uuid;
  u text:=current_setting('test.member');
  p text:=gen_random_uuid()::text;
  old_version uuid;
begin
  perform set_config('request.jwt.claim.sub',u,true);
  insert into public.mingoo_memory_v1(workspace_id,project_key,topic,kind,content)
    values(w,p,'price','decision','9'),(w,p,'price','hypothesis','12');
  select revision into strict old_version from public.mingoo_memory_v1 where project_key=p and kind='decision' and content='9';
  update public.mingoo_memory_v1 set content='10' where revision=old_version;
  if not found then raise exception 'edit'; end if;
  update public.mingoo_memory_v1 set content='8' where revision=old_version;
  if found then raise exception 'stale'; end if;
  begin
    insert into public.mingoo_memory_v1(workspace_id,project_key,topic,kind,content)
      values(gen_random_uuid(),p,'price','fact','8');
    raise exception 'foreign workspace';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  if exists(select from public.mingoo_memory_v1 where project_key=p) then raise exception 'foreign read'; end if;
  delete from public.mingoo_memory_v1 where project_key=p;
  if found then raise exception 'foreign delete'; end if;
  perform set_config('request.jwt.claim.sub',u,true);
  update public.mingoo_memory_v1 set obsolete=true where project_key=p and kind='decision';
  if exists(select from public.mingoo_memory_v1 where project_key=p and kind='decision' and not obsolete)
    then raise exception 'obsolete'; end if;
  delete from public.mingoo_memory_v1 where project_key=p;
  if not found then raise exception 'delete'; end if;
end $test$;
reset role;
rollback;
