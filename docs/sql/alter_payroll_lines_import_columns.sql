-- Додаткові поля для рядків відомості після імпорту (якщо колонок ще немає в проєкті).
-- Виконати в Supabase SQL Editor за потреби.

ALTER TABLE public.payroll_lines
  ADD COLUMN IF NOT EXISTS "personalNumber" text,
  ADD COLUMN IF NOT EXISTS "prumerVydalek" double precision,
  ADD COLUMN IF NOT EXISTS "vacationHours" double precision,
  ADD COLUMN IF NOT EXISTS "sickLeaveHours" double precision,
  ADD COLUMN IF NOT EXISTS "premium" double precision,
  ADD COLUMN IF NOT EXISTS "housingCompensation" double precision,
  ADD COLUMN IF NOT EXISTS "otherBonuses" double precision,
  ADD COLUMN IF NOT EXISTS "restBreakHours" double precision;
