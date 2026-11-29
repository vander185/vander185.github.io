-- Claire 10.7: one-time server-side confirmation challenges for sensitive actions.
-- The Edge Function uses the service role; browser roles must never access these tokens.
CREATE TABLE IF NOT EXISTS public.claire_confirmations (
  id uuid PRIMARY KEY,
  action text NOT NULL CHECK (action IN ('email_envoyer')),
  payload_hash text NOT NULL CHECK (payload_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at),
  CHECK (consumed_at IS NULL OR consumed_at >= created_at)
);

ALTER TABLE public.claire_confirmations ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.claire_confirmations FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.claire_confirmations TO service_role;
CREATE INDEX IF NOT EXISTS claire_confirmations_expires_at_idx
  ON public.claire_confirmations (expires_at);
