-- Tickets for every Lotería Nacional draw, not only Navidad and El Niño.
-- Run after 0002_shares.sql and BEFORE deploying the version that reads
-- draw_date. The previous version keeps working with it. Safe to re-run.

alter table public.tickets add column if not exists draw_date date;

update public.tickets
set draw_date = case draw
  when 'navidad' then make_date(year, 12, 22)
  when 'nino' then make_date(year, 1, 6)
end
where draw_date is null;

alter table public.tickets drop constraint if exists tickets_draw_check;
alter table public.tickets add constraint tickets_draw_check
  check (draw in ('navidad', 'nino', 'nacional'));

-- Nullable for the other two: the previous version inserts without the column.
alter table public.tickets drop constraint if exists tickets_draw_date_check;
alter table public.tickets add constraint tickets_draw_date_check
  check (
    (draw <> 'nacional' or draw_date is not null)
    and (draw_date is null or extract(year from draw_date) = year)
  );
