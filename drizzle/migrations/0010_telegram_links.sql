create table public.telegram_links (
  user_id uuid primary key,
  chat_id bigint not null unique,
  username text,
  default_home_id uuid,
  notify_due boolean not null default true,
  notify_overdue boolean not null default true,
  notify_low_balance boolean not null default true,
  chat_enabled boolean not null default true,
  linked_at timestamptz not null default now()
);
grant select, delete on public.telegram_links to authenticated;
grant update (default_home_id, notify_due, notify_overdue, notify_low_balance, chat_enabled) on public.telegram_links to authenticated;
grant all on public.telegram_links to service_role;
alter table public.telegram_links enable row level security;
create policy "own telegram link read" on public.telegram_links for select to authenticated using (auth.uid() = user_id);
create policy "own telegram link update" on public.telegram_links for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own telegram link delete" on public.telegram_links for delete to authenticated using (auth.uid() = user_id);

create table public.telegram_link_codes (
  code text primary key,
  user_id uuid not null,
  expires_at timestamptz not null
);
grant all on public.telegram_link_codes to service_role;
alter table public.telegram_link_codes enable row level security;

create table public.telegram_updates (
  update_id bigint primary key,
  created_at timestamptz not null default now()
);
grant all on public.telegram_updates to service_role;
alter table public.telegram_updates enable row level security;

create table public.telegram_notices (
  key text primary key,
  user_id uuid not null,
  sent_at timestamptz not null default now()
);
grant all on public.telegram_notices to service_role;
alter table public.telegram_notices enable row level security;