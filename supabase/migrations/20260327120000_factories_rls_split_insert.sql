-- Вирівняно з міграцією в Supabase (agency-erp): INSERT окремо від UPDATE/DELETE,
-- WITH CHECK через SECURITY DEFINER, щоб обійти нюанси FOR ALL + is_owner().

CREATE OR REPLACE FUNCTION public.factories_new_row_allowed(
  p_coordinator_id uuid,
  p_coordinator_ids uuid[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'OWNER')
    OR (
      EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'COORDINATOR')
      AND (
        p_coordinator_id = auth.uid()
        OR auth.uid() = ANY (COALESCE(p_coordinator_ids, '{}'::uuid[]))
      )
    );
$$;

DROP POLICY IF EXISTS factories_write ON public.factories;

CREATE POLICY factories_insert ON public.factories
FOR INSERT
TO authenticated
WITH CHECK (public.factories_new_row_allowed("coordinatorId", "coordinatorIds"));

CREATE POLICY factories_update ON public.factories
FOR UPDATE
TO authenticated
USING (is_owner() OR (is_coordinator() AND coordinator_can_access_factory(id)))
WITH CHECK (public.factories_new_row_allowed("coordinatorId", "coordinatorIds"));

CREATE POLICY factories_delete ON public.factories
FOR DELETE
TO authenticated
USING (is_owner() OR (is_coordinator() AND coordinator_can_access_factory(id)));
