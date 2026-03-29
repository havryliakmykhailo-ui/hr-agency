-- Застосовано в agency-erp через MCP (canonical helpers для 3 ролей: OWNER, COORDINATOR, WORKER).
-- auth_role() читає role з public.users; is_* використовують auth_role().

CREATE OR REPLACE FUNCTION public.auth_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.auth_role() = 'OWNER', false);
$$;

CREATE OR REPLACE FUNCTION public.is_coordinator()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.auth_role() = 'COORDINATOR', false);
$$;

CREATE OR REPLACE FUNCTION public.is_worker()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.auth_role() = 'WORKER', false);
$$;

CREATE OR REPLACE FUNCTION public.coordinator_can_access_factory(p_factory_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.factories f
    WHERE f.id = p_factory_id
      AND (
        f."coordinatorId" = auth.uid()
        OR auth.uid() = ANY(f."coordinatorIds")
        OR (
          EXISTS (
            SELECT 1
            FROM public.users u
            WHERE u.id = auth.uid()
              AND u.role = 'COORDINATOR'
              AND u."factoryId" = p_factory_id
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_user(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_owner()
    OR p_user_id = auth.uid()
    OR (
      public.is_coordinator()
      AND EXISTS (
        SELECT 1
        FROM public.users u
        WHERE u.id = p_user_id
          AND (
            u."coordinatorId" = auth.uid()
            OR (
              u."factoryId" IS NOT NULL
              AND public.coordinator_can_access_factory(u."factoryId")
            )
          )
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.can_access_housing(p_housing_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_owner()
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND u."housingId" = p_housing_id
    )
    OR (
      public.is_coordinator()
      AND EXISTS (
        SELECT 1
        FROM public.housing h
        WHERE h.id = p_housing_id
          AND (
            h."coordinatorId" = auth.uid()
            OR EXISTS (
              SELECT 1 FROM public.factories f
              WHERE public.coordinator_can_access_factory(f.id)
                AND p_housing_id = ANY(f."assignedHousingIds")
            )
          )
      )
    );
$$;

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
