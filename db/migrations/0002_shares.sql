-- Read-only share links. Run after 0001_init.sql. Safe to re-run.
-- Same access model as tickets: only the server role touches the table.

create table if not exists public.shares (
  -- 32 hex chars from a random uuid: 122 random bits, no extension needed.
  token      text primary key default replace(gen_random_uuid()::text, '-', '')
               check (token ~ '^[0-9a-f]{32}$'),
  -- One link per account.
  user_id    uuid not null unique references neon_auth."user" (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.shares enable row level security;
revoke all on public.shares from public;
