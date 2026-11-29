-- Claire 10.7: durable Telegram webhook inbox with retryable processing.
create table if not exists public.claire_telegram_updates (
  update_id bigint primary key,
  payload jsonb not null,
  status text not null default 'queued'
    check (status in ('queued', 'processing', 'processed')),
  attempts integer not null default 0 check (attempts >= 0),
  locked_at timestamptz,
  processed_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

create index if not exists claire_telegram_updates_retry_idx
  on public.claire_telegram_updates (status, locked_at)
  where status in ('queued', 'processing');

alter table public.claire_telegram_updates enable row level security;
revoke all privileges on table public.claire_telegram_updates from anon, authenticated;
grant all privileges on table public.claire_telegram_updates to service_role;

drop policy if exists claire_telegram_updates_deny_client_access on public.claire_telegram_updates;
create policy claire_telegram_updates_deny_client_access
  on public.claire_telegram_updates
  for all to anon, authenticated
  using (false) with check (false);
