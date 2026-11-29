-- One-time, short-lived confirmation challenges for outbound email actions.
-- Browser roles must never read or write these tokens; Edge Functions use service_role.
create table if not exists public.claire_confirmations (
  id uuid primary key default gen_random_uuid(),
  action text not null check (action in ('email_envoyer')),
  payload_hash text not null check (payload_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at),
  check (consumed_at is null or consumed_at >= created_at)
);
create index if not exists claire_confirmations_expiry_idx on public.claire_confirmations (expires_at);
alter table public.claire_confirmations enable row level security;
revoke all privileges on table public.claire_confirmations from anon, authenticated;
grant all privileges on table public.claire_confirmations to service_role;
create policy claire_confirmations_deny_client_access
  on public.claire_confirmations
  for all to anon, authenticated
  using (false)
  with check (false);
