begin;
do $test$
declare w uuid := (select id from public.workspaces s where not exists(select 1 from mingoo_v1.wallet t where t.workspace_id=s.id) limit 1);
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
begin
  if w is null then raise exception 'fixture required'; end if;
  perform public.mingoo_wallet_v1(w,a,'grant','fixture',10);
  perform public.mingoo_wallet_v1(w,a,'grant','fixture',10);
  perform public.mingoo_wallet_v1(w,b,'held','studio',8);
  perform public.mingoo_wallet_v1(w,b,'held','studio',8);
  begin
    perform public.mingoo_wallet_v1(w,c,'held','extension',3);
    raise exception 'overspend';
  exception when others then if sqlerrm<>'insufficient' then raise; end if; end;
  perform public.mingoo_wallet_v1(w,b,'paid','studio',5);
  perform public.mingoo_wallet_v1(w,b,'paid','studio',5);
  perform public.mingoo_wallet_v1(w,c,'held','extension',5);
  perform public.mingoo_wallet_v1(w,c,'released','extension',0);
  begin
    perform public.mingoo_wallet_v1(w,c,'paid','extension',1);
    raise exception 'double settlement';
  exception when others then if sqlerrm<>'key_conflict' then raise; end if; end;
  if (select available from mingoo_v1.wallet where workspace_id=w)<>5 then raise exception 'balance'; end if;
  if has_function_privilege('authenticated','public.mingoo_wallet_v1(uuid,uuid,text,text,integer)','execute')
    or has_function_privilege('anon','public.mingoo_wallet_v1(uuid,uuid,text,text,integer)','execute')
    then raise exception 'permissions'; end if;
end $test$;
rollback;
