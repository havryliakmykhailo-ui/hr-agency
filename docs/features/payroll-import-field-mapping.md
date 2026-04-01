# Імпорт зарплати: поля з файлу → рядок відомості → payroll

## Що змінено

1. **API `gemini-structure`** — у схему JSON для режиму `timesheet` додано поля: `weekendHoursTotal`, `vacationHours`, `sickLeaveHours`, `prumerVydalek`, `premium`, `bonus`, `housingCompensation`, `otherBonuses`, плюс інструкція моделі заповнювати їх з документа.

2. **`FinancePage` (імпорт)** — після відповіді AI/Brembo значення мапляться на `PayrollLine`: вихідні години суб+нд складаються з `weekendHoursTotal` або `saturdayHours` + `sundayHours`; числові суми (премії, бонуси, житло) йдуть у відповідні поля; `bonus` з AI → `PayrollLine.bonuses` (як «Bonusy» у payslip).

3. **`applyPayrollBatch`** — у `payrolls` і в локальний стор переносяться `prumerVydalek`, години (ніч, вихідні, свята, понаднорм, відпустка, лікарняні), `premium`, `bonus` (з `bonuses`), `housingCompensation`, `otherBonuses`, `parsedBreakdown`. Раніше в стейт потрапляли лише години/ставка/net — тому картка залишалась з нулями.

## Supabase

Додаткові грошові/годинні поля **не обов’язкові** як окремі колонки в `payroll_lines`: вони зберігаються в `payroll_batches.parsedJson.lineExtrasByWorkerId`, а після завантаження з БД зливаються з рядками в пам’яті (`mergePayrollLinesWithBatchExtras`).

У `payrolls` деталі також лежать у `parsedBreakdown`; після перезавантаження сторінки `hydratePayrollFromParsedBreakdown` піднімає їх у поля payroll для картки.

Опційно можна додати колонки в БД і тоді дублювати дані напряму — див. `docs/sql/alter_payroll_lines_import_columns.sql`.

## Схема Gemini (timesheet) і чеські підписи

Модель отримує JSON-схему та підказки: `Čerpání dovolené` → `vacationHours`, `Přestávka na odpočinek` → `restBreakHours`, odpolední 14–22 → `odpoledniHours_14_22`, noc → `nightHours`, bezpečnostní přestávka v pauze → `safetyBreakHours`, SO+NE → `weekendHoursTotal` або `saturdayHours`+`sundayHours`, Bonus za nepřetržitý provoz (CZK) → `nepetrzityProvozBonusCzk`. Години можуть бути як `H:MM`, так і десятковим числом (`hoursFieldToFloat` у `utils/payrollUtils.ts`).
