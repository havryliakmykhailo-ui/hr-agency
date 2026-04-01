-- Таблиці для збереження коефіцієнтів зарплати та AI-шаблонів (лише якщо таблиць ще немає).
-- У прод-проєкті agency-erp (Supabase MCP): колонки id / factoryId / workerId — тип uuid, RLS увімкнено.
-- Після застосування додайте політики: docs/sql/rls_hardening_2026_04.sql.

CREATE TABLE IF NOT EXISTS public.payroll_coefficients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "factoryId" uuid REFERENCES public.factories (id) ON DELETE SET NULL,
  "workerId" uuid REFERENCES public.users (id) ON DELETE CASCADE,
  base numeric NOT NULL DEFAULT 1,
  weekend numeric NOT NULL DEFAULT 1,
  holiday numeric NOT NULL DEFAULT 1,
  overtime numeric NOT NULL DEFAULT 1,
  night numeric NOT NULL DEFAULT 1,
  vacation numeric NOT NULL DEFAULT 1,
  sick numeric NOT NULL DEFAULT 1,
  bonus numeric NOT NULL DEFAULT 1,
  premium numeric NOT NULL DEFAULT 1,
  "housingCompensation" numeric NOT NULL DEFAULT 1,
  "otherAdditions" numeric NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS public.payroll_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "factoryId" uuid NOT NULL REFERENCES public.factories (id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  prompt text NOT NULL DEFAULT '',
  "isDefault" boolean NOT NULL DEFAULT false
);

-- RLS: docs/sql/rls_hardening_2026_04.sql
