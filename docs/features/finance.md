# Фінанси

## Навіщо

Керування авансами, зарплатними періодами, історією виплат і пов’язаними налаштуваннями.

## Як працює

- `pages/finance/PayrollContent.tsx` / `pages/finance/AdvancesContent.tsx` агрегують дані `advances`, `payrolls`, `payrollBatches`, `payrollLines`, тощо з `StoreState` (вхід: `pages/finance/FinancePage.tsx`, реекспорт `pages/FinancePage.tsx`).
- Дії: запит авансу, підтвердження/відхилення, підтвердження payroll — через `usePayrollActions` та суміжні хуки.
- Коефіцієнти та шаблони імпорту зарплати зберігаються в Supabase; деталі: [payroll-coefficients-persistence.md](./payroll-coefficients-persistence.md).

## Файли

- `pages/finance/FinancePage.tsx` (реекспорт: `pages/FinancePage.tsx`)
- `contexts/store/usePayrollActions.ts`
- `types.ts` — `Advance`, `Payroll`, `PayrollBatch`, …
