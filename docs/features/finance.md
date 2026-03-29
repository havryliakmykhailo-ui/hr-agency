# Фінанси

## Навіщо

Керування авансами, зарплатними періодами, історією виплат і пов’язаними налаштуваннями.

## Як працює

- `pages/FinancePage.tsx` агрегує дані `advances`, `payrolls`, `payrollBatches`, `payrollLines`, тощо з `StoreState`.
- Дії: запит авансу, підтвердження/відхилення, підтвердження payroll — через `usePayrollActions` та суміжні хуки.

## Файли

- `pages/FinancePage.tsx`
- `contexts/store/usePayrollActions.ts`
- `types.ts` — `Advance`, `Payroll`, `PayrollBatch`, …
