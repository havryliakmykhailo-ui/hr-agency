-- BEFORE INSERT: якщо координатор не передав coordinatorId/coordinatorIds, заповнити з auth.uid().
-- Виконується до RLS WITH CHECK — знімає відмови, коли клієнт не відправив поля.

CREATE OR REPLACE FUNCTION public.factories_default_coordinator()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid() AND u.role = 'COORDINATOR'
  ) THEN
    IF NEW."coordinatorId" IS NULL
       AND (NEW."coordinatorIds" IS NULL OR cardinality(NEW."coordinatorIds") = 0) THEN
      NEW."coordinatorId" := auth.uid();
      NEW."coordinatorIds" := ARRAY[auth.uid()];
    ELSIF NEW."coordinatorId" IS NULL
          AND NEW."coordinatorIds" IS NOT NULL
          AND auth.uid() = ANY (NEW."coordinatorIds") THEN
      NEW."coordinatorId" := auth.uid();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS factories_before_insert_default_coordinator ON public.factories;
CREATE TRIGGER factories_before_insert_default_coordinator
BEFORE INSERT ON public.factories
FOR EACH ROW
EXECUTE FUNCTION public.factories_default_coordinator();
