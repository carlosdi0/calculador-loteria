-- Controla tu Lotería: tickets table.
-- Only the server (owner role, via DATABASE_URL) touches these tables: every
-- query is scoped by the session user id in the application. RLS is enabled
-- with no policies and nothing is granted, so no other role can read or write
-- them even if the Data API were switched on. Safe to re-run.

create table if not exists public.tickets (
  id           uuid primary key default gen_random_uuid(),
  -- No default: the server always supplies it from the session.
  user_id      uuid not null references neon_auth."user" (id) on delete cascade,
  draw         text not null check (draw in ('navidad', 'nino')),
  year         smallint not null check (year between 2000 and 2100),
  number       text not null check (number ~ '^[0-9]{5}$'),
  amount_cents integer not null check (amount_cents between 1 and 2000000),
  note         text not null default '' check (char_length(note) <= 200),
  -- clock_timestamp(), not now(): rows of one batch insert keep their order.
  created_at   timestamptz not null default clock_timestamp()
);

create index if not exists tickets_user_draw_year_idx
  on public.tickets (user_id, draw, year);

alter table public.tickets enable row level security;
revoke all on public.tickets from public;

-- Per-user ticket limit (keep in sync with MAX_TICKETS_PER_USER in the app).
create or replace function public.enforce_ticket_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Serialize concurrent inserts of the same user so the count is reliable.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  if (select count(*) from public.tickets where user_id = new.user_id) >= 300 then
    raise exception 'ticket_limit_reached';
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_ticket_limit() from public;

drop trigger if exists tickets_enforce_limit on public.tickets;
create trigger tickets_enforce_limit
  before insert on public.tickets
  for each row execute function public.enforce_ticket_limit();
