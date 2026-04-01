# Імпорт зарплати: поля з файлу → рядок відомості → payroll

## Окремий промпт для кожного заводу

- Текст зберігається в **`factories.factoryModelConfig`** (поле **`importTemplate`** у JSON), тобто **у кожного заводу свій** набір правил і формулювань.
- При імпорті в **Фінанси → Завантажити** використовується завод, обраний у вікні (**`uploadFactory`**), а не глобальний промпт.
- Якщо `importTemplate` порожній, спрацьовує зворотна сумісність: підставляються застарілі `conditions` + `logic` з того ж об’єкта.

## Перевірка колонок БД (MCP, проєкт agency-erp)

Нижче — зіставлення з тим, що реально пишуть `addPayrollBatch` / `applyPayrollBatch`.

### `payroll_lines` — колонки в БД покривають `INSERT`

У коді в `payroll_lines` при імпорті також передаються `personalNumber` (osobní číslo з файлу), `vacationHours`, `sickLeaveHours`, `premium`, `prumerVydalek`, `restBreakHours`, `housingCompensation`, `otherBonuses` (потрібні колонки в БД — див. `docs/sql/alter_payroll_lines_import_columns.sql`). Базовий набір:  
`batchId`, `workerId`, `workerName`, `gross`, `net`, `hours`, `rate`, `bonuses`, `deductions`, `detectedAdvancesTotal`, `matchedConfidence`, `status`, `notes`, `baseHours`, `odpoledniHours_14_22`, `nightHours`, `weekendHours`, `holidayHours`, `overtimeHours`, `overtimeWeekendHours`, `safetyBreakHours`, `obstaclesJson`, `vyrobniPremie`, `vyrobniPremieEligible`, `missingFields`.

Поля на кшталт `prumerVydalek`, `vacationHours`, `restBreakHours`, `housingCompensation` тощо **не дублюються колонками** в `payroll_lines`; вони лежать у **`payroll_batches.parsedJson.lineExtrasByWorkerId`** і після `SELECT` зливаються в пам’яті.

### `payrolls` — `upsert` узгоджений з колонками

Використовуються: `workerId`, `factoryId`, `month`, `workedHours`, `hourlyRate`, `baseSalary`, `advanceDeductions`, `netPay`, `nightHours`, `weekendHours`, `holidayHours`, `overtimeHours`, `vacationHours`, `sickLeaveHours`, `prumerVydalek`, `premium`, `bonus`, `housingCompensation`, `otherBonuses`, `parsedBreakdown`, `status`, `importedFrom` — **усі присутні в таблиці** (повний перелік колонок ширший; зайвих ключів у payload немає).

### `payroll_batches`

`parsedJson` (jsonb) — для `lineExtrasByWorkerId` та метаданих імпорту.

## Що змінено

1. **API `gemini-structure`** — у схему JSON для режиму `timesheet` додано поля: `weekendHoursTotal`, `vacationHours`, `sickLeaveHours`, `prumerVydalek`, `premium`, `bonus`, `housingCompensation`, `otherBonuses`, плюс інструкція моделі заповнювати їх з документа.

2. **`pages/finance/PayrollContent.tsx` (імпорт)** — після відповіді AI/Brembo значення мапляться на `PayrollLine`: зіставлення працівників із рядками файлу **один-до-одного** (`assignParsedRecordsToWorkers` у `utils/nameMatching.ts`) — один спаршений `fullName` не може прийти двом користувачам. Далі: вихідні години суб+нд з `weekendHoursTotal` або `saturdayHours` + `sundayHours`; суми в поля; `bonus` з AI → `PayrollLine.bonuses`.

3. **`applyPayrollBatch`** — у `payrolls` і в локальний стор переносяться `prumerVydalek`, години (ніч, вихідні, свята, понаднорм, відпустка, лікарняні), `premium`, `bonus` (з `bonuses`), `housingCompensation`, `otherBonuses`, `parsedBreakdown`. Раніше в стейт потрапляли лише години/ставка/net — тому картка залишалась з нулями.

## Supabase

Додаткові грошові/годинні поля **не обов’язкові** як окремі колонки в `payroll_lines`: вони зберігаються в `payroll_batches.parsedJson.lineExtrasByWorkerId`, а після завантаження з БД зливаються з рядками в пам’яті (`mergePayrollLinesWithBatchExtras`).

У `payrolls` деталі також лежать у `parsedBreakdown`; після перезавантаження сторінки `hydratePayrollFromParsedBreakdown` піднімає їх у поля payroll для картки.

Опційно можна додати колонки в БД і тоді дублювати дані напряму — див. `docs/sql/alter_payroll_lines_import_columns.sql`.

## Схема Gemini (timesheet) і чеські підписи

Модель отримує JSON-схему та підказки: `Čerpání dovolené` → `vacationHours`, `Přestávka na odpočinek` → `restBreakHours`, odpolední 14–22 → `odpoledniHours_14_22`, noc → `nightHours`, bezpečnostní přestávka в pauze → `safetyBreakHours`, SO+NE → `weekendHoursTotal` або `saturdayHours`+`sundayHours`, Bonus za nepřetržitý provoz (CZK) → `nepetrzityProvozBonusCzk`. Години можуть бути як `H:MM`, так і десятковим числом (`hoursFieldToFloat` у `utils/payrollUtils.ts`).

Якщо Gemini повертає альтернативні імена полів (`dovolenaHodiny`, `cerpaniDovolena`, `cerpaniDovolene` тощо), **`utils/payrollImportNormalize.ts`** зводить їх до канонічних значень. Для формату Brembo / «Pracovní list» у таблиці **Učet / Mzdové složky / Hod / Směny** рядок **210 — Čerpání dovolené** (колонка Hod/Měna, напр. `15:00`) мапиться на **`vacationHours`** (колонка «Доволенá» у перегляді відомості); парсер у **`utils/bremboTimesheetParser.ts`** (`pickVacationFromMzdoveTable`, regex за účet 210) враховує також зламаний порядок колонок у тексті PDF.
