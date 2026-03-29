# Реальні дані в Supabase: чому завод «додався» в toast, але не видно

## Оновлення RLS (agency-erp у Supabase)

- Політика **`factories_write` FOR ALL** з `WITH CHECK` через `is_owner()` інколи давала відмову на **INSERT** (особливо для OWNER).
- Застосовано розділення: **`factories_insert`**, **`factories_update`**, **`factories_delete`** і функція **`factories_new_row_allowed(...)`** (`SECURITY DEFINER`) для `WITH CHECK` — перевірка ролі через `public.users` без залежності від нюансів `FOR ALL`.
- SQL у репозиторії: `supabase/migrations/20260327120000_factories_rls_split_insert.sql`.

Якщо помилка лишається: переконайся, що є **активна сесія Supabase Auth** (`authenticated`), а не лише демо-логін без JWT — для ролі `anon` політики не спрацьовують.

### Production RLS для трьох ролей (OWNER / COORDINATOR / WORKER)

У проєкті **agency-erp** у Supabase застосовано вузькі політики на ключових таблицях (не `dev_authenticated_all`). Допоміжні функції: `auth_role()`, `is_owner()`, `is_coordinator()`, `is_worker()`, `coordinator_can_access_factory()`, `can_access_user()`, `can_access_housing()`, `factories_new_row_allowed()` — див. `supabase/migrations/20260329120000_rls_helpers_three_roles.sql`. Оновлення **20260329120001** дозволяє отримувачу та учасникам групи оновлювати `chat_messages` (наприклад `readBy`); **20260329120002** — `DELETE` на `users` для власника та координатора в межах доступу. Повний набір політик накочується історичними міграціями в Supabase; для нового середовища не використовуйте лише `rls_dev_policies.sql` у проді.

### Як працює посилання запрошення

Користувач відкриває `?register=<token>` → реєстрація через `supabase.auth.signUp` (за потреби) і RPC **`register_user_via_link`** — перевірка токена та запис у `public.users` виконуються в БД (`SECURITY DEFINER`), тож **anon не зобов’язаний** читати `registration_links` з клієнта. Детальніше: [docs/features/registration-invite-links.md](features/registration-invite-links.md).

## Що ламало очікування (коротко)

1. **Координатор** бачить лише заводи, де `coordinatorId` або `coordinatorIds` містять його `id`. Нова форма часто зберігала **порожні** `coordinatorIds` → рядок у БД є, але **відфільтровано** на сторінці.
2. **Toast «успіх»** показувався навіть коли **INSERT у Supabase падав** (RLS, мережа, не налаштований клієнт). Тепер при помилці показується **повідомлення з текстом з Supabase**, а успіх — лише після реального `insert`.
3. **Повторне завантаження стору** з `fetchFactories()` могло **перезаписати** список; локальні не-UUID чернетки зливаються через `mergeFactories`.
4. **Supabase без env** (`VITE_SUPABASE_URL` / `KEY`) — клієнт повертає помилку «not configured», insert неможливий.

## Що зробити в проєкті Supabase

1. Застосуйте `supabase/schema.sql` (якщо ще не застосовано).
2. Виконайте **`supabase/rls_dev_policies.sql`** — політики для ролі `authenticated` на таблицях (інакше RLS блокує INSERT/SELECT після входу).
3. Виконайте **`supabase/seed_demo_linked_data.sql`** на **чистій** або тестовій базі (або після резервної копії).

## Обов’язково: `public.users.id` = `auth.users.id`

Додаток логіниться через Supabase Auth і шукає профіль у `public.users` за **`id` з сесії**. Якщо вставити лише `public.users` з випадковими UUID, але в Authentication **інші** користувачі — вхід покаже «не знайдено в базі».

**Варіанти:**

- Створити в **Authentication** користувачів з email з сиду (`demo.owner@agency.test` тощо), потім у SQL оновити **id** у `public.users`, щоб збігалися з `auth.users.id` (складно через FK).
- Краще: **спочатку** виконати seed у **порожню** `public.users`, потім у Dashboard **не** створювати дублікатів з тими email — або видалити auth-користувачів і створити через **SQL** у `auth` (потрібні права; для cloud — зазвичай через Dashboard + ручне вирівнювання id не рекомендується).

**Практичний шлях для тесту:** у Supabase Dashboard створіть одного користувача (Owner/Coordinator), скопіюйте його `id` з `auth.users`, вставте рядок у `public.users` з цим `id` і потрібним `role`. Далі додавайте заводи через UI — вони мають `INSERT` за політиками `rls_dev_policies.sql`.

## Паролі

Паролі задаються лише в **Authentication** (Supabase), не в `seed_demo_linked_data.sql`.

## Файли

| Файл | Призначення |
|------|-------------|
| `supabase/rls_dev_policies.sql` | RLS + політики для `authenticated` (dev) |
| `supabase/seed_demo_linked_data.sql` | 5+ рядків users, factories, housing, rooms, beds, chat, groups, links, tasks |

**Production:** замініть політики `dev_authenticated_all` на обмежені за `auth.uid()` и ролями.

## Тригер для координатора (agency-erp)

Якщо INSERT усе ще падав на RLS: на таблиці `factories` додано **`BEFORE INSERT`** тригер `factories_before_insert_default_coordinator` — для ролі `COORDINATOR` підставляє `coordinatorId` / `coordinatorIds` з `auth.uid()`, якщо вони порожні. Це виконується **до** перевірки RLS. Файл: `supabase/migrations/20260327133000_factories_trigger_default_coordinator.sql`.
