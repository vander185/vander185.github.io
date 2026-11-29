-- Claire 10.7: safely claim reminder deliveries and retry transient delivery failures.
alter table public.claire_rappels
  add column if not exists processing_at timestamptz,
  add column if not exists attempted_at timestamptz;

create index if not exists claire_rappels_pending_due_idx
  on public.claire_rappels (quand)
  where envoye = false;

create index if not exists claire_rappels_attempted_at_idx
  on public.claire_rappels (attempted_at)
  where envoye = false;
