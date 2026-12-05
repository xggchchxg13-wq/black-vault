-- BLACK VAULT tables. They hold the answers, so only the "blackvault" function may touch them:
-- row level security is on and there is no policy for browsers.
create table public.bv_rooms (
  code text primary key,
  state jsonb not null,
  version int not null default 0,
  updated_at timestamptz not null default now()
);

create table public.bv_seen (
  code text not null references public.bv_rooms on delete cascade,
  team_id text not null,
  at bigint not null,
  primary key (code, team_id)
);

alter table public.bv_rooms enable row level security;
alter table public.bv_seen enable row level security;

revoke all on public.bv_rooms, public.bv_seen from anon, authenticated;
grant usage on schema public to service_role;
grant all on public.bv_rooms, public.bv_seen to service_role;
