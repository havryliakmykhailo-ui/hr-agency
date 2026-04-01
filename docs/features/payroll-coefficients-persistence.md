# Збереження коефіцієнтів і шаблонів зарплати

## Навіщо

Коефіцієнти (`PayrollCoefficient`) напряму впливають на розрахунок зарплати в `PayrollCard` і `utils/payrollUtils.ts`. Раніше вони жили лише в пам’яті сесії; після перезавантаження список скидався.

## Як працює

- **Завантаження:** при ініціалізації стора викликаються `fetchPayrollCoefficients()` і `fetchPayrollTemplates()` з `contexts/store/api.ts`; результат підставляється в `StoreState`.
- **Запис:** `addPayrollCoefficient`, `updatePayrollCoefficient`, `deletePayrollCoefficient`, `addPayrollTemplate`, `updatePayrollTemplate`, `deletePayrollTemplate` у `contexts/store/usePayrollActions.ts` роблять optimistic update у React-стані, потім `insert` / `update` / `delete` у таблицях Supabase `payroll_coefficients` та `payroll_templates`. При помилці стан відкочується, показується `toast` з текстом з Supabase.
- **Маппінг полів БД ↔ типів:** `utils/payrollMetaDb.ts`.
- **ID:** для нових рядків використовується `crypto.randomUUID()` (fallback — рядок з timestamp). У БД колонки `id` / `factoryId` / `workerId` зазвичай **uuid** — рядковий UUID з клієнта коректно приймається PostgREST.

## База даних

- Перевірка Supabase (проєкт agency-erp): таблиці `payroll_coefficients` і `payroll_templates` існують, **RLS увімкнено**, структура колонок збігається з очікуванням додатку.
- Якщо таблиць немає в іншому проєкті, чернетка DDL: `docs/sql/payroll_coefficients_templates_tables.sql`.
- Політики доступу: `docs/sql/rls_hardening_2026_04.sql` (політики `payroll_coefficients_owner_coord`, `payroll_templates_owner_coord`).

## Файли

- `contexts/store/api.ts` — `fetchPayrollCoefficients`, `fetchPayrollTemplates`
- `contexts/StoreContext.tsx` — merge при `init`
- `contexts/store/usePayrollActions.ts` — persistence
- `components/CoefficientsContent.tsx` — UI (у т.ч. видалення коефіцієнта)
