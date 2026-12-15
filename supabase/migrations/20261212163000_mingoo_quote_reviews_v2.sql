create table public.mingoo_quote_reviews_v2 (
 workspace_id uuid not null, user_id uuid not null,
 quote_id uuid not null references public.quotes(id) on delete cascade,
 primary key(workspace_id,user_id,quote_id),
 foreign key(workspace_id,user_id) references public.members(workspace_id,user_id) on delete cascade,
 digest text not null, code text not null, expires_at timestamptz not null, approved_at timestamptz
);
alter table public.mingoo_quote_reviews_v2 enable row level security;
revoke all on public.mingoo_quote_reviews_v2 from public,anon,authenticated;
grant select,insert,update on public.mingoo_quote_reviews_v2 to service_role;
create index mingoo_quote_review_quote_v2 on public.mingoo_quote_reviews_v2(quote_id);