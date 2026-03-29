-- Політики для ЛОКАЛЬНОГО / STAGING тесту: після входу (role authenticated) дозволити CRUD по ключових таблицях.
-- У PRODUCTION замініть на вузькі політики (за role, factoryId, auth.uid()).
-- Виконайте в SQL Editor Supabase після schema.sql.

-- Увімкнути RLS (ідемпотентно без помилки, якщо вже увімкнено)
ALTER TABLE IF EXISTS public.factories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.housing ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.beds ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.chat_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.registration_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.app_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.tasks ENABLE ROW LEVEL SECURITY;

-- Допоміжна функція: однакова політика «авторизований — повний доступ» для деву
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'factories', 'users', 'housing', 'rooms', 'beds',
    'chat_messages', 'chat_groups', 'registration_links', 'app_state', 'tasks'
  ];
BEGIN
  FOREACH t IN ARRAY tables
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS dev_authenticated_all ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY dev_authenticated_all ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
      t
    );
  END LOOP;
END $$;

-- Анонімний клієнт без логіну не бачить даних (типова безпека).
-- Якщо потрібен публічний read для окремих таблиць — додайте окремі політики для anon.
