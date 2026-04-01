-- RLS: factories INSERT, payroll по заводу для координатора, chat readBy WITH CHECK,
-- app_notifications для отримувачів, DELETE згенерованих документів для працівника.
-- Застосувати в Supabase SQL Editor або через apply_migration.

-- ─── 1) factories: INSERT (OWNER або COORDINATOR з прив’язкою в рядку) ───
DROP POLICY IF EXISTS "factories_insert" ON public.factories;
CREATE POLICY "factories_insert"
ON public.factories
FOR INSERT
TO authenticated
WITH CHECK (
  is_owner()
  OR (
    is_coordinator()
    AND factories_new_row_allowed("coordinatorId", "coordinatorIds")
  )
);

-- ─── 2) payroll_*: координатор лише для «своїх» заводів ───
DROP POLICY IF EXISTS "payroll_batches_owner_coord" ON public.payroll_batches;
CREATE POLICY "payroll_batches_owner_coord"
ON public.payroll_batches
FOR ALL
TO authenticated
USING (
  is_owner()
  OR (
    is_coordinator()
    AND "factoryId" IS NOT NULL
    AND coordinator_can_access_factory("factoryId")
  )
)
WITH CHECK (
  is_owner()
  OR (
    is_coordinator()
    AND "factoryId" IS NOT NULL
    AND coordinator_can_access_factory("factoryId")
  )
);

DROP POLICY IF EXISTS "payroll_lines_owner_coord" ON public.payroll_lines;
CREATE POLICY "payroll_lines_owner_coord"
ON public.payroll_lines
FOR ALL
TO authenticated
USING (
  is_owner()
  OR (
    is_coordinator()
    AND EXISTS (
      SELECT 1
      FROM public.payroll_batches b
      WHERE b.id = payroll_lines."batchId"
        AND b."factoryId" IS NOT NULL
        AND coordinator_can_access_factory(b."factoryId")
    )
  )
)
WITH CHECK (
  is_owner()
  OR (
    is_coordinator()
    AND EXISTS (
      SELECT 1
      FROM public.payroll_batches b
      WHERE b.id = payroll_lines."batchId"
        AND b."factoryId" IS NOT NULL
        AND coordinator_can_access_factory(b."factoryId")
    )
  )
);

DROP POLICY IF EXISTS "payroll_templates_owner_coord" ON public.payroll_templates;
CREATE POLICY "payroll_templates_owner_coord"
ON public.payroll_templates
FOR ALL
TO authenticated
USING (
  is_owner()
  OR (
    is_coordinator()
    AND "factoryId" IS NOT NULL
    AND coordinator_can_access_factory("factoryId")
  )
)
WITH CHECK (
  is_owner()
  OR (
    is_coordinator()
    AND "factoryId" IS NOT NULL
    AND coordinator_can_access_factory("factoryId")
  )
);

DROP POLICY IF EXISTS "payroll_coefficients_owner_coord" ON public.payroll_coefficients;
CREATE POLICY "payroll_coefficients_owner_coord"
ON public.payroll_coefficients
FOR ALL
TO authenticated
USING (
  is_owner()
  OR (
    is_coordinator()
    AND (
      (
        "factoryId" IS NOT NULL
        AND coordinator_can_access_factory("factoryId")
      )
      OR (
        "workerId" IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.users u
          WHERE u.id = payroll_coefficients."workerId"
            AND u."factoryId" IS NOT NULL
            AND coordinator_can_access_factory(u."factoryId")
        )
      )
    )
  )
)
WITH CHECK (
  is_owner()
  OR (
    is_coordinator()
    AND (
      (
        "factoryId" IS NOT NULL
        AND coordinator_can_access_factory("factoryId")
      )
      OR (
        "workerId" IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.users u
          WHERE u.id = payroll_coefficients."workerId"
            AND u."factoryId" IS NOT NULL
            AND coordinator_can_access_factory(u."factoryId")
        )
      )
    )
  )
);

DROP POLICY IF EXISTS "payroll_files_owner_coord" ON public.payroll_files;
CREATE POLICY "payroll_files_owner_coord"
ON public.payroll_files
FOR ALL
TO authenticated
USING (
  is_owner()
  OR (
    is_coordinator()
    AND EXISTS (
      SELECT 1
      FROM public.payrolls p
      WHERE p.id = payroll_files."payrollId"
        AND p."factoryId" IS NOT NULL
        AND coordinator_can_access_factory(p."factoryId")
    )
  )
)
WITH CHECK (
  is_owner()
  OR (
    is_coordinator()
    AND EXISTS (
      SELECT 1
      FROM public.payrolls p
      WHERE p.id = payroll_files."payrollId"
        AND p."factoryId" IS NOT NULL
        AND coordinator_can_access_factory(p."factoryId")
    )
  )
);

DROP POLICY IF EXISTS "payroll_history_owner_coord" ON public.payroll_history;
CREATE POLICY "payroll_history_owner_coord"
ON public.payroll_history
FOR ALL
TO authenticated
USING (
  is_owner()
  OR (
    is_coordinator()
    AND EXISTS (
      SELECT 1
      FROM public.payrolls p
      WHERE p.id = payroll_history."payrollId"
        AND p."factoryId" IS NOT NULL
        AND coordinator_can_access_factory(p."factoryId")
    )
  )
)
WITH CHECK (
  is_owner()
  OR (
    is_coordinator()
    AND EXISTS (
      SELECT 1
      FROM public.payrolls p
      WHERE p.id = payroll_history."payrollId"
        AND p."factoryId" IS NOT NULL
        AND coordinator_can_access_factory(p."factoryId")
    )
  )
);

-- ─── 3) chat_messages: прибрати WITH CHECK true на оновленні readBy ───
DROP POLICY IF EXISTS "chat_messages_update_readby" ON public.chat_messages;
CREATE POLICY "chat_messages_update_readby"
ON public.chat_messages
FOR UPDATE
TO authenticated
USING (
  ("receiverId" = auth.uid())
  OR (
    "groupId" IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.chat_groups g
      WHERE g.id = chat_messages."groupId"
        AND auth.uid() = ANY (COALESCE(g."participantIds", ARRAY[]::uuid[]))
    )
  )
)
WITH CHECK (
  ("receiverId" = auth.uid())
  OR (
    "groupId" IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.chat_groups g
      WHERE g.id = chat_messages."groupId"
        AND auth.uid() = ANY (COALESCE(g."participantIds", ARRAY[]::uuid[]))
    )
  )
);

-- ─── 4) app_notifications: читання та оновлення «своїх» + broadcast ───
DROP POLICY IF EXISTS "app_notifications_select_recipient" ON public.app_notifications;
CREATE POLICY "app_notifications_select_recipient"
ON public.app_notifications
FOR SELECT
TO authenticated
USING (
  "userId" = (auth.uid())::text
  OR "userId" = 'all'
);

DROP POLICY IF EXISTS "app_notifications_update_own" ON public.app_notifications;
CREATE POLICY "app_notifications_update_own"
ON public.app_notifications
FOR UPDATE
TO authenticated
USING ("userId" = (auth.uid())::text)
WITH CHECK ("userId" = (auth.uid())::text);

-- ─── 5) worker_generated_documents: видалення власних рядків працівником ───
DROP POLICY IF EXISTS "worker_generated_documents_worker_delete_own" ON public.worker_generated_documents;
CREATE POLICY "worker_generated_documents_worker_delete_own"
ON public.worker_generated_documents
FOR DELETE
TO authenticated
USING ("workerId" = auth.uid());
