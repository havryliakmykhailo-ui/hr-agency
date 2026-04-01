# Osobní čísло в рядку відомості

- **Джерело:** парсер / Gemini повертає `personalNumber` у записі працівника з файлу.
- **UI:** колонка «Osobní č.» у прев’ю чернетки (`PAYROLL_BATCH_PREVIEW_COLS` у `components/finance/payrollBatchPreview.ts`).
- **БД:** `payroll_lines.personalNumber` (text); міграція `add_payroll_lines_personal_number`; дублікат DDL у `docs/sql/alter_payroll_lines_import_columns.sql`.
- **Запис:** `addPayrollBatch` у `usePayrollActions.ts` передає поле в `insert` разом з іншими колонками рядка.
