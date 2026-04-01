# Імпорт зарплати: поля з файлу → рядок відомості → payroll

## Що змінено

1. **API `gemini-structure`** — у схему JSON для режиму `timesheet` додано поля: `weekendHoursTotal`, `vacationHours`, `sickLeaveHours`, `prumerVydalek`, `premium`, `bonus`, `housingCompensation`, `otherBonuses`, плюс інструкція моделі заповнювати їх з документа.

2. **`FinancePage` (імпорт)** — після відповіді AI/Brembo значення мапляться на `PayrollLine`: вихідні години суб+нд складаються з `weekendHoursTotal` або `saturdayHours` + `sundayHours`; числові суми (премії, бонуси, житло) йдуть у відповідні поля; `bonus` з AI → `PayrollLine.bonuses` (як «Bonusy» у payslip).

3. **`applyPayrollBatch`** — у `payrolls` і в локальний стор переносяться `prumerVydalek`, години (ніч, вихідні, свята, понаднорм, відпустка, лікарняні), `premium`, `bonus` (з `bonuses`), `housingCompensation`, `otherBonuses`, `parsedBreakdown`. Раніше в стейт потрапляли лише години/ставка/net — тому картка залишалась з нулями.

## Supabase

Якщо `INSERT` у `payroll_lines` падає на невідомі колонки, виконай SQL з `docs/sql/alter_payroll_lines_import_columns.sql` у проєкті Supabase.
