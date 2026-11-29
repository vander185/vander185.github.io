-- One-time, short-lived confirmation challenges for outbound email actions.
create table if not exists public.claire_confirmations (
  id uuid primary key default gen_random_uuid(),
  action text not null check (action in ('email_envoyer')),
  payload_hash text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists claire_confirmations_expiry_idx on public.claire_confirmations (expires_at);
alter table public.claire_confirmations enable row level security;
revoke all privileges on table public.claire_confirmations from anon, authenticated;
grant all privileges on table public.claire_confirmations to service_role;
