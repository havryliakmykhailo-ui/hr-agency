-- Дозволити працівнику бачити та створювати власні згенеровані документи (дублікат міграції для інших інсталяцій).

DROP POLICY IF EXISTS "worker_generated_documents_worker_select_own" ON public.worker_generated_documents;
CREATE POLICY "worker_generated_documents_worker_select_own"
ON public.worker_generated_documents
FOR SELECT
TO authenticated
USING ("workerId" = auth.uid());

DROP POLICY IF EXISTS "worker_generated_documents_worker_insert_own" ON public.worker_generated_documents;
CREATE POLICY "worker_generated_documents_worker_insert_own"
ON public.worker_generated_documents
FOR INSERT
TO authenticated
WITH CHECK ("workerId" = auth.uid());

DROP POLICY IF EXISTS "worker_generated_documents_worker_update_own" ON public.worker_generated_documents;
CREATE POLICY "worker_generated_documents_worker_update_own"
ON public.worker_generated_documents
FOR UPDATE
TO authenticated
USING ("workerId" = auth.uid())
WITH CHECK ("workerId" = auth.uid());
