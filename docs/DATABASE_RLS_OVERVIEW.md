# Структура `public` і RLS (огляд)

**Джерело правди по схемі:** база в Supabase (експорт DDL з Dashboard або `supabase db pull`).  
**Політики та функції:** описані тут; фактичний стан **production** (`agency-erp`) звіряти через `pg_policies` у SQL Editor.  
**Таблиці, поля та RPC:** див. [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md).

---

## 1. Логіка ролей (функції)

Усі перевірки для `authenticated` спираються на рядок у **`public.users`** з `id = auth.uid()`:

| Функція | Призначення |
|--------|----------------|
| `auth_role()` | роль з `users` для поточного `auth.uid()` |
| `is_owner()` | роль `OWNER` |
| `is_coordinator()` | роль `COORDINATOR` |
| `is_worker()` | роль `WORKER` |
| `coordinator_can_access_factory(factory_id)` | координатор призначений на завод (`coordinatorId` / `coordinatorIds` / `users.factoryId`) |
| `can_access_user(user_id)` | OWNER; або сам користувач; або координатор за `coordinatorId` / заводом |
| `can_access_housing(housing_id)` | OWNER; мешканець; координатор житла / через завод |
| `factories_new_row_allowed(coordinatorId, coordinatorIds)` | INSERT/UPDATE заводу: OWNER **або** координатор, який **сам** у полях координації нового рядка |

```mermaid
flowchart LR
  subgraph jwt[JWT сесія]
    A["auth.uid"]
  end
  subgraph profile[public.users]
    U["id, role, factoryId, coordinatorId"]
  end
  A --> U
  U --> R["auth_role OWNER COORDINATOR WORKER"]
  R --> F["factories_new_row_allowed"]
  R --> C["coordinator_can_access_factory"]
  R --> H["can_access_housing / can_access_user"]
```

**Важливо для координатора й `factories`:** при **INSERT** нового заводу `WITH CHECK` вимагає, щоб у вставленому рядку **`coordinatorId`** або масив **`coordinatorIds`** містив **`auth.uid()`** (або користувач — OWNER). Якщо UI шле `NULL` або чужий UUID — політика відхилить рядок.

Тригер **`factories_before_insert_default_coordinator`** на `factories` може підставити поточного координатора в `coordinatorId`, якщо поле порожнє — перевір узгодженість із клієнтом.

---

## 2. Схема сутностей (спрощено)

```mermaid
flowchart LR
  users[(users)]
  factories[(factories)]
  housing[(housing)]
  rooms[(rooms)]
  beds[(beds)]
  registration_links[(registration_links)]
  chat_messages[(chat_messages)]
  chat_groups[(chat_groups)]
  users -->|coordinatorId| factories
  users -->|coordinatorId| housing
  users -->|workerId| beds
  factories -->|assignedHousingIds| housing
  housing --> rooms
  rooms --> beds
  factories --> registration_links
  users -->|createdBy| registration_links
  users --> chat_messages
  chat_groups --> chat_messages
```

Таблиці в схемі (узагальнено): users, factories, housing, rooms, beds, registration_links, advances, payrolls та пов’язані payroll\_\*, tasks, app_state, app_notifications, blacklist, чат, qna, ai_logs, audit_logs, worker\_\*, shift\_\*, broadcasts, system_requests, notes тощо.

---

## 3. RLS: які таблиці під захистом

У **agency-erp** увімкнено RLS для таблиць `public` (перелік у Supabase Table Editor).

```mermaid
flowchart TB
  subgraph owner_coord[OWNER або COORDINATOR (частина — лише по заводу)]
    T1["app_state, tasks, notes, qna, ai_logs, audit_logs, blacklist, broadcasts, system_requests, shift tables, worker_notes, worker_shift_access, shifts"]
    T1b["payroll_batches, payroll_lines, payroll_templates, payroll_coefficients, payroll_files, payroll_history: coord лише якщо coordinator_can_access_factory(…); OWNER — повний доступ"]
  end
  subgraph mixed[Змішана логіка]
    T2["users: can_access_user та окремі INSERT DELETE"]
    T3["factories: coordinator_can_access_factory та factories_new_row_allowed"]
    T4["housing rooms: can_access_housing"]
    T5["beds: owner coord або worker на ліжку або своє житло"]
    T6["chat_messages chat_groups: учасники sender"]
    T7["registration_links: createdBy role factory"]
    T8["advances payrolls worker_documents worker_requests: owner coord або свій workerId"]
  end
```

---

## 4. Повний перелік політик `public` (production `agency-erp`)

Оновлено з `pg_policies` (роль **`authenticated`**, окрім явних винятків).

| Таблиця | Політики | Команди / суть |
|---------|-----------|----------------|
| **advances** | advances_select, advances_write | owner \| coord \| свій `workerId` |
| **ai_logs** | ai_logs_owner_coord | ALL: owner \| coord |
| **app_notifications** | app_notifications_owner_coord | ALL: owner \| coord |
| **app_notifications** | app_notifications_select_recipient, app_notifications_update_own | SELECT: `userId = auth.uid()` або broadcast `all`; UPDATE: лише свій `userId` |
| **app_state** | app_state_owner_coord | ALL: owner \| coord |
| **audit_logs** | audit_logs_owner_coord | ALL: owner \| coord |
| **beds** | beds_select, beds_write | SELECT: складна (owner/coord/worker/житло); WRITE: owner \| coord |
| **blacklist** | blacklist_owner_coord | ALL: owner \| coord |
| **broadcasts** | broadcasts_owner_coord | ALL: owner \| coord |
| **chat_groups** | chat_groups_select, chat_groups_write | SELECT: owner \| учасник; WRITE: owner \| `createdBy` |
| **chat_messages** | chat_messages_insert, select, update | INSERT: `senderId = auth.uid()`; read/update: owner, sender, receiver, група; `chat_messages_update_readby`: USING = WITH CHECK (без `true`) |
| **factories** | factories_select, insert, update, delete | Див. §1; INSERT `WITH CHECK`: `factories_new_row_allowed` |
| **housing** | housing_select, housing_write | SELECT: `can_access_housing`; WRITE: owner \| coord і `coordinatorId` |
| **notes** | notes_owner_coord | ALL: owner \| coord |
| payroll batches, lines, coefficients, templates, files, history | *_owner_coord | ALL: **OWNER** повністю; **COORDINATOR** — лише рядки, прив’язані до заводу з `coordinator_can_access_factory` (через `factoryId` або join до `payroll_batches` / `payrolls`) |
| **payrolls** | payrolls_select, payrolls_write | SELECT: + свій worker; WRITE: owner \| coord |
| **qna** | qna_owner_coord | ALL: owner \| coord |
| **registration_links** | select, insert, update, delete | Обмеження по `createdBy`, `role`, `factoryId` |
| **rooms** | rooms_select, rooms_write | SELECT: `can_access_housing(housingId)`; WRITE: owner \| coord |
| **shift_schedules** | shift_schedules_owner_coord | ALL: owner \| coord |
| **shifts** | shifts_owner_coord | ALL: owner \| coord |
| **system_requests** | system_requests_owner_coord | ALL: owner \| coord |
| **tasks** | tasks_owner_coord | ALL: owner \| coord |
| **users** | users_select, insert, update, delete | SELECT/UPDATE: `can_access_user`; INSERT: self worker/coord або owner/coord; DELETE: owner/coord + `can_access_user` і не себе |
| **worker_documents** | worker_documents_select, write | owner \| coord \| свій `workerId` |
| **worker_generated_documents** | worker_generated_documents_owner_coord | ALL: owner \| coord |
| **worker_generated_documents** | worker_generated_documents_worker_* | SELECT/INSERT/UPDATE/DELETE: `workerId = auth.uid()` (власні документи) |
| **worker_notes** | worker_notes_owner_coord | ALL: owner \| coord |
| **worker_requests** | worker_requests_select, write | owner \| coord \| свій worker |
| **worker_shift_access** | worker_shift_access_owner_coord | ALL: owner \| coord |

Тригер **`protect_user_fields`** на `users` додатково обмежує зміну чутливих полів для не-admins (деталі в `documentation.md`).

---

## 5. Відновлення схеми з нуля

Експортуй DDL з Supabase (**SQL → копіювання схеми**) або використай `supabase db pull`. Опис логіки RLS збережено в цьому файлі; виконані скрипти в репозиторії не зберігаються.

---

## 6. Швидка діагностика типових помилок

| Помилка | Напрям перевірки |
|---------|------------------|
| `new row violates row-level security policy for table 'factories'` | INSERT: `factories_new_row_allowed` — чи `coordinatorId` / `coordinatorIds` містять `auth.uid()`; чи рядок у `users.role = COORDINATOR` |
| `policy ... already exists` | Перед `CREATE POLICY` виконати `DROP POLICY IF EXISTS ...` |
| `cannot change role` (users) | Тригер `protect_user_fields`; для Dashboard потрібен обхід коли `auth.uid()` IS NULL |
| `Database error creating new user` | Тригер на `auth.users` → `public.users` (invite / email duplicate) |
