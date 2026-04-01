# Схема БД Agency ERP (public)

Довідник полів і функцій для проєкту Supabase **agency-erp**. Деталі **RLS і політик** — у [`DATABASE_RLS_OVERVIEW.md`](./DATABASE_RLS_OVERVIEW.md).

## Узгодженість з додатком

- У Postgres імена колонок у **camelCase** у лапках (`"workerId"`), як у TypeScript.
- Типи в клієнті (`types.ts`) можуть містити поля, яких **ще немає в БД** (наприклад `User.employeeNumber`) — тоді вони живуть лише в UI / `app_state` або потребують міграції.
- Частина сутностей **не дублюється** в `app_state`: наприклад `payrolls`, `payroll_batches`, `payroll_lines`, `worker_generated_documents` — джерело правди в таблицях.

---

## Зв’язки (спрощена схема)

```mermaid
erDiagram
  users ||--o{ factories : "coordinatorId"
  users ||--o{ payrolls : workerId
  users ||--o{ payroll_lines : workerId
  users ||--o{ advances : workerId
  users ||--o{ worker_documents : workerId
  users ||--o{ worker_generated_documents : workerId
  factories ||--o{ payroll_batches : factoryId
  factories ||--o{ payrolls : factoryId
  payroll_batches ||--o{ payroll_lines : batchId
  payrolls ||--o{ payroll_files : payrollId
  payrolls ||--o{ payroll_history : payrollId
  housing ||--o{ rooms : housingId
  rooms ||--o{ beds : roomId
  chat_groups ||--o{ chat_messages : groupId
```

---

## Функції `public` (для RLS і API)

| Функція | Аргументи | Призначення |
|--------|-----------|-------------|
| `auth_role()` | — | Роль поточного користувача з `users.role` для `auth.uid()`. |
| `auth_uid()` | — | Допоміжна обгортка над `auth.uid()` (перевіряти `search_path` у проді). |
| `current_role()` | — | Текстова роль з `public.users`. |
| `current_factory_id()` | — | `factoryId` поточного користувача (для WORKER / обмеження видимості). |
| `is_owner()` | — | `true`, якщо роль `OWNER`. |
| `is_coordinator()` | — | `true`, якщо роль `COORDINATOR`. |
| `is_worker()` | — | `true`, якщо роль `WORKER`. |
| `coordinator_can_access_factory(p_factory_id uuid)` | UUID заводу | Чи призначений координатор на цей завод (`coordinatorId` / `coordinatorIds` / `users.factoryId`). |
| `can_access_user(p_user_id uuid)` | UUID користувача | Чи може поточний суб’єкт бачити/редагувати профіль (owner, self, coord по заводу). |
| `can_access_housing(p_housing_id uuid)` | UUID житла | Доступ до об’єкта житла (owner, мешканець, coord житла / через завод). |
| `factories_new_row_allowed(coordinatorId, coordinatorIds)` | UUID, uuid[] | Чи дозволено **створити** рядок `factories` (owner або coord «у списку» координаторів нового заводу). |
| `worker_coordinator_ids()` | — | Допоміжна для RLS (зв’язок worker ↔ координатори). |
| `api_insert_factory(p_row jsonb)` | JSON рядка | RPC: вставка заводу з валідацією (обхід частини нюансів клієнта). |
| `api_insert_user(p_row jsonb)` | JSON | RPC: створення користувача. |
| `api_insert_registration_link(p_row jsonb)` | JSON | RPC: посилання реєстрації. |
| `register_user_via_link(...)` | token, id, email, name, has_password | Реєстрація за посиланням. |
| `consume_registration_link(p_token, p_new_user_id)` | text, uuid | Списання використання лінка. |
| `get_bootstrap()` | — | Початкові дані для клієнта (якщо використовується). |
| `handle_new_auth_user_from_invite()` | — | Тригерний сценарій після `auth.users`. |
| `protect_user_fields()` | — | Тригер: обмеження зміни чутливих полів `users` для не-привілейованих. |
| `factories_default_coordinator()` | — | Тригер/логіка підстановки координатора при INSERT заводу. |
| `storage_folder_uuid(object_name text)` | text | Допоміжна для шляхів у Storage. |

---

## Таблиці та поля

Нижче — **призначення полів** у бізнес-логіці; типи й `NOT NULL` звіряй з Table Editor або `information_schema`.

### `users`

Профіль учасника системи: власник, координатор або працівник.

| Поле | За що відповідає |
|------|------------------|
| `id` | PK, збігається з `auth.users.id` після реєстрації. |
| `name`, `email` | ПІБ, логін (email унікальний). |
| `role` | `OWNER` \| `COORDINATOR` \| `WORKER`. |
| `status` | Статус облікового запису / працевлаштування в домені продукту. |
| `phone`, `dob`, `gender` | Контакт і демографія. |
| `hourlyRate`, `avgHours` | Ставка та орієнтовні години (для прогнозів / дефолтів). |
| `joinedAt`, `terminationDate` | Початок / кінець співпраці. |
| `factoryId` | Завод, на якому працює WORKER або закріплений COORDINATOR. |
| `housingId`, `roomId`, `bedId` | Прив’язка до житла. |
| `coordinatorId`, `ownerId` | Зв’язки кураторства (залежно від ролі). |
| `accessStatus`, `verificationStatus`, `hasPassword` | Доступ, верифікація профілю, наявність пароля. |
| `registeredViaLinkId` | З якого `registration_links` створено. |
| `theme`, `language`, `avatar` | UI. |
| `iban` | Реквізити виплат. |
| `passportNumber`, `passportExpiry`, `visaType`, `visaExpiry`, `pesel` | Документи / ідентифікація. |
| `insuranceName`, `insuranceExpiry` | Страхування. |
| `birthPlace`, `rodneCislo` | Місце народження, rodné číslo (CZ). |
| `shiftCode`, `position` | Зміна, посада. |
| `paymentModel` | Модель оплати (наприклад агентська / пряма). |
| `housingType`, `housingAmount` | Тип житла в моделі зарплати / утримань. |
| `viber`, `telegram`, `whatsapp` | Месенджери. |
| `isLeaving`, `leaveStatus`, `leaveDate`, `leaveReason`, `leaveRequestDate` | Вихід з компанії. |
| `calculationConditions`, `calculationLogic`, `importTemplate` | Застарілі/дубльовані поля під промпти (частина логіки перенесена на `factories.factoryModelConfig`). |
| `tags` | Мітки (JSON масив). |
| `addressUA`, `addressCZ` | Адреси. |
| `maritalStatus`, `childrenCount`, `childrenAges` | Сімейний стан / діти (податки, пільги в UI). |
| `fixFields`, `fixComment` | Поля, які працівник має виправити після перевірки координатора. |
| `createdAt` | Час створення рядка. |

---

### `factories`

Клієнтський завод (роботодавець на стороні агенції).

| Поле | За що відповідає |
|------|------------------|
| `id` | PK. |
| `name`, `location`, `status` | Назва, локація, активність. |
| `marginPercent`, `commercialTerms`, `churnRate` | Комерція / KPI. |
| `contacts` | JSON контактів. |
| `avgHours`, `hourlyRateAgency`, `baseRate`, `rates` | Норми годин і ставки (агенція / довідково). |
| `positions`, `positionsList` | Посади (JSON). |
| `factoryModelConfig` | **Конфіг заводу**: умови, логіка, **`importTemplate`** для імпорту відомості. |
| `agencyModelConfig` | Модель агенції для заводу. |
| `coordinatorId`, `coordinatorIds` | Основний і додаткові координатори (RLS + доступ). |
| `assignedHousingIds` | Прив’язані об’єкти житла. |
| `createdAt` | Створення. |

---

### `housing`, `rooms`, `beds`

| Таблиця | Поля (коротко) |
|---------|----------------|
| **housing** | `address`, `capacity`, `occupied`, `status`, `type`, ціни (`pricePerMonth`, `fixedPriceTotal`), `amenities`, `coordinatorId`, `createdAt`. |
| **rooms** | Кімната в житлі: `housingId`, `number`, `capacity`, `gender`, `amenities`. |
| **beds** | Ліжко в кімнаті: `roomId`, `number`, `status` (FREE/…), `price`, `workerId` (хто зайняв). |

---

### `registration_links`

Запрошення з токеном для реєстрації WORKER/COORDINATOR.

| Поле | За що відповідає |
|------|------------------|
| `token` | Унікальний рядок посилання. |
| `factoryId`, `housingId` | Контекст реєстрації. |
| `expiresAt`, `maxUses`, `currentUses` | Термін і ліміт використань. |
| `createdBy`, `status`, `isGlobal`, `role` | Хто створив, стан, глобальне посилання, цільова роль. |
| `registeredUserId` | Хто вже зареєструвався за цим лінком. |

---

### `payroll_batches`

Одна завантажена **відомість** (файл / місяць / завод).

| Поле | За що відповідає |
|------|------------------|
| `month` | `YYYY-MM`. |
| `factoryId` | Завод (важливо для RLS координатора). |
| `fileUrl` | Посилання або плейсхолдер джерела файлу. |
| `uploadedBy`, `roleUploaded` | Хто завантажив і з якою роллю. |
| `parsedJson` | Сирі/структуровані дані парсингу, `lineExtrasByWorkerId` тощо. |
| `status` | Напр. `DRAFT`, `APPLIED`. |
| `appliedAt` | Коли застосовано до `payrolls`. |
| `createdAt` | Створення батча. |

---

### `payroll_lines`

Один **рядок відомості** на працівника в межах батча.

| Поле | За що відповідає |
|------|------------------|
| `batchId`, `workerId` | Зв’язки. |
| `workerName` | Ім’я з файлу (аудит / прев’ю). |
| `personalNumber` | Osobní číslo з файлу. |
| `gross`, `net`, `hours`, `rate`, `bonuses`, `deductions` | Гроші та базові величини. |
| `detectedAdvancesTotal` | Виявлені аванси з файлу (якщо є). |
| `matchedConfidence`, `status`, `notes` | Якість зіставлення з ERP, статус рядка, примітки. |
| `baseHours`, `odpoledniHours_14_22`, `nightHours`, `weekendHours`, `holidayHours`, `overtimeHours`, `overtimeWeekendHours`, `safetyBreakHours`, `restBreakHours` | Розбивка годин. |
| `vacationHours`, `sickLeaveHours` | Відпустка / лікарняний. |
| `prumerVydalek`, `premium`, `housingCompensation`, `otherBonuses` | Додаткові суми / показники з файлу. |
| `obstaclesJson` | Перешкоди (JSON). |
| `vyrobniPremie`, `vyrobniPremieEligible` | Виробнича премія. |
| `missingFields` | Список полів, які не вдалося заповнити. |

---

### `payrolls`

**Нарахована зарплата** за місяць на працівника (після застосування батча або ручного вводу).

| Поле | За що відповідає |
|------|------------------|
| `workerId`, `factoryId`, `month` | Унікальність на пару worker + month (upsert у додатку). |
| `hourlyRate`, `workedHours`, `baseSalary` | База розрахунку. |
| `nightHours`, `weekendHours`, `holidayHours`, `overtimeHours`, `vacationHours`, `sickLeaveHours`, `unpaidLeaveHours`, `dayHours` | Години за типами. |
| `*Multiplier` | Коефіцієнти на надбавки. |
| `bonus`, `premium`, `otherBonuses`, `housingCompensation`, `prumerVydalek` | Додатки. |
| `advanceDeductions`, `advanceIds` | Аванси. |
| `housingType`, `housingDeductions` | Житло в розрахунку. |
| `socialInsurance`, `healthInsurance`, `tax`, `grossPay`, `netPay`, `employerCost` | Податки та підсумки. |
| `signedTaxDeclaration`, `monthlyTaxRelief`, `childBonus`, `extraTaxReliefs` | Податкові прапорці / пільги. |
| `penalty`, `otherDeductions`, `adjustments`, `note` | Утримання та правки. |
| `status`, `statusChangedBy`, `statusUpdatedAt`, `paymentDate` | Життєвий цикл виплати. |
| `qrCodeUrl` | QR для виплати (якщо генерується). |
| `importedFrom`, `templateId` | Джерело даних. |
| `parsedBreakdown` | JSON деталізації з рядка відомості (для UI після перезавантаження). |
| `manualCoefficients` | Ручні коефіцієнти (JSON). |
| `rateType` | Погодинно / місячно тощо. |
| `createdAt` | Створення запису. |

---

### `payroll_templates`, `payroll_coefficients`, `payroll_files`, `payroll_history`

| Таблиця | Призначення |
|---------|-------------|
| **payroll_templates** | Шаблони текстів для AI/імпорту: `factoryId`, `name`, `prompt`, `isDefault`. Додаток читає/пише через Supabase (`fetchPayrollTemplates`, дії в `usePayrollActions`). |
| **payroll_coefficients** | Коефіцієнти нарахувань: прив’язка до `factoryId` і/або `workerId`, поля `base`, `weekend`, `holiday`, `overtime`, `night`, `vacation`, `sick`, `bonus`, `premium`, `housingCompensation`, `otherAdditions`. Джерело істини для UI — ці таблиці (див. `docs/features/payroll-coefficients-persistence.md`). |
| **payroll_files** | Файли, прив’язані до `payrollId`: `workerId`, `month`, `name`, `url`, `type`, `uploadedBy`, `uploadedAt`. |
| **payroll_history** | Історія змін `payrolls`: `payrollId`, `changedBy`, `changes`, `oldNetPay`, `newNetPay`, `version`, `changedAt`. |

---

### `advances`

Аванси працівникам.

| Поле | За що відповідає |
|------|------------------|
| `workerId`, `amount`, `currency`, `status`, `date` | Хто, скільки, стан, дата. |
| `qrCodeUrl` | QR для видачі. |
| `payrollId` | Опційне посилання на зарплату (FK у схемі може бути відсутній). |
| `givenByUserId` | Хто схвалив / ініціював. |
| `deductedFromSalary`, `deductedMonth`, `deductedPayrollBatchId`, `deductedAt`, `deductedBy` | Вирахування з відомості. |
| `comment`, `notes` | Тексти. |

---

### `worker_documents` / `worker_generated_documents`

| Таблиця | Призначення |
|---------|-------------|
| **worker_documents** | Завантажені скани: `type`, `status`, `expiryDate`, `number`, `imageUrl`, `extractedFieldsJson`, `reviewedBy`, `reviewedAt`, `uploadDate`. |
| **worker_generated_documents** | Згенеровані PDF/HTML-документи: `type`, `title`, період (`periodMonth`, `periodYear`, `periodFrom`, `periodTo`), `generatedBy`, `status`, `htmlContent`, `templateData` (основа для друку без збереження великого PDF у БД), опційно `fileUrl`, `previewUrl`, `pdfUrl` (не рекомендовано для великих data URI), `fileName`, `storagePath`. |

---

### `worker_notes`, `worker_requests`, `worker_shift_access`

| Таблиця | Призначення |
|---------|-------------|
| **worker_notes** | Внутрішні нотатки по `workerId`: `title`, `content`, часові мітки. |
| **worker_requests** | Заявки працівника: `type`, `status`, `title`, `body`, `priority`, дати, `reason`, житло/посада, вкладення, `coordinatorComment`. |
| **worker_shift_access** | Доступ до змін на заводі: `allowedShiftIds`, `selectedShiftId`, `selectionStatus`. |

---

### `shift_schedules`, `shifts`

| Таблиця | Поля (коротко) |
|---------|----------------|
| **shift_schedules** | Шаблон зміни на заводі: `factoryId`, `name`, `startTime`, `endTime`, `daysOfWeek`, `status`, `createdBy`. |
| **shifts** | Факт зміни: `workerId`, `factoryId`, `date`, `hours`, `status`, `shiftCode`. |

---

### `tasks`

Завдання координатора: `coordinatorId`, `workerId`, `title`, `description`, `priority`, `status`, `dueDate`, `doneAt`, зв’язок з чатом (`sourceMessageId`, `sourceChatId`, `sourceType`), `createdFromRole`, `createdFromUserId`.

---

### `chat_groups`, `chat_messages`

| Таблиця | За що відповідає |
|---------|------------------|
| **chat_groups** | `name`, `type`, `participantIds` (uuid[]), `createdBy`, `lastMessageAt`. |
| **chat_messages** | `senderId`, `receiverId` (DM), `groupId` (група), `text`, `messageType`, медіа (`audioUrl`, `fileUrl`, …), `taskId`, `taskStatus`, `readBy` (uuid[] хто прочитав), `linkedWorkerId`, `createdAt`. |

---

### `qna`, `ai_logs`

| Таблиця | Призначення |
|---------|-------------|
| **qna** | Шаблони відповідей AI: `title`, `category`, `language`, `triggers`, `conditions`, `answer`, `actions`, `priority`, `isActive`, `createdBy`. |
| **ai_logs** | Лог запитів: `workerId`, `workerName`, `question`, `matchedTemplateId`, `isResolved`, `feedback`, `timestamp`. |

---

### `app_state`, `app_notifications`

| Таблиця | Призначення |
|---------|-------------|
| **app_state** | Рядок `id = 'current'`, поле `state` (JSONB) — кеш UI без payroll / worker_generated_documents (виключені в додатку). |
| **app_notifications** | Сповіщення: `userId` (uuid як text або `'all'` для broadcast), `title`, `message`, `type`, `isRead`, `linkTo`, `createdAt`. |

---

### Решта адміністративних таблиць

| Таблиця | Призначення |
|---------|-------------|
| **audit_logs** | Аудит дій: `userId`, `userEmail`, `role`, `action`, `entity`, `entityId`, `details`, `diffJson`, `visibilityScope`, `timestamp`. |
| **blacklist** | Чорний список кандидатів: ПІБ, документи, `lastFactory`, `reason`, `addedBy`, `date`. |
| **broadcasts** | Масові розсилки: `segment`, `channel`, `message`, лічильники, `sentBy`, `sentAt`. |
| **notes** | Нотатки власник↔координатор: тип, пріоритет, дедлайн, видимість, `isDone`, `isPinned`, `assignedToOwner`, тощо. |
| **system_requests** | Системні звернення: `fromId`, `title`, `description`, `status`. |

---

## Оновлення документації після змін у БД

1. У Supabase: **SQL →** експорт DDL або `supabase db pull`.
2. Оновити цей файл (нові таблиці / колонки / функції).
3. За змін RLS — [`DATABASE_RLS_OVERVIEW.md`](./DATABASE_RLS_OVERVIEW.md).

---

## SQL-скрипти в репозиторії

- Додаткові колонки `payroll_lines`: [`docs/sql/alter_payroll_lines_import_columns.sql`](./sql/alter_payroll_lines_import_columns.sql)
- RLS працівника для згенерованих документів: [`docs/sql/worker_generated_documents_worker_rls.sql`](./sql/worker_generated_documents_worker_rls.sql)
- Підсилення RLS (factories insert, payroll по заводу, чат, notifications, delete WGD): [`docs/sql/rls_hardening_2026_04.sql`](./sql/rls_hardening_2026_04.sql)
