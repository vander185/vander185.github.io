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

-- Defense in depth: explicitly deny client roles even if grants are accidentally reintroduced.
DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'claire_cfg', 'claire_appels', 'claire_contacts', 'claire_memoire', 'claire_rappels'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS claire_deny_client_access ON public.%I', table_name);
    EXECUTE format(
      'CREATE POLICY claire_deny_client_access ON public.%I FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)',
      table_name
    );
  END LOOP;
END
$$;
