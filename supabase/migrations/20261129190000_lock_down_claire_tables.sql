-- Claire 10.7 security hardening
-- Claire accesses these tables through Edge Functions using the service role.
-- No anon/authenticated RLS policies exist; direct client access is not part of the design.
REVOKE ALL PRIVILEGES ON TABLE
  public.claire_appels,
  public.claire_contacts,
  public.claire_memoire,
  public.claire_rappels
FROM anon, authenticated;

REVOKE ALL PRIVILEGES ON SEQUENCE
  public.claire_appels_id_seq,
  public.claire_memoire_id_seq,
  public.claire_rappels_id_seq
FROM anon, authenticated;
