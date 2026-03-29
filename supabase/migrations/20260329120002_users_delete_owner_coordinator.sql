-- Видалення профілів: OWNER або координатор у межах can_access_user (не себе).
-- Застосовано в agency-erp через execute_sql (MCP).

DROP POLICY IF EXISTS users_delete ON public.users;

CREATE POLICY users_delete ON public.users
FOR DELETE TO authenticated
USING (
  is_owner()
  OR (
    is_coordinator()
    AND can_access_user(id)
    AND id <> auth.uid()
  )
);
