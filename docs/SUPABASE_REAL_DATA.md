# Реальні дані в Supabase: чому завод «додався» в toast, але не видно

## Оновлення RLS (agency-erp у Supabase)

- Політика **`factories_write` FOR ALL** з `WITH CHECK` через `is_owner()` інколи давала відмову на **INSERT** (особливо для OWNER).
- У проді застосовано розділення: **`factories_insert`**, **`factories_update`**, **`factories_delete`** і функція **`factories_new_row_allowed(...)`** (`SECURITY DEFINER`) для `WITH CHECK`.

Якщо помилка лишається: переконайся, що є **активна сесія Supabase Auth** (`authenticated`), а не лише демо-логін без JWT — для ролі `anon` політики не спрацьовують.

### Production RLS для трьох ролей (OWNER / COORDINATOR / WORKER)

У проєкті **agency-erp** застосовано вузькі політики на ключових таблицях (не `dev_authenticated_all`). Допоміжні функції: `auth_role()`, `is_owner()`, `is_coordinator()`, `is_worker()`, `coordinator_can_access_factory()`, `can_access_user()`, `can_access_housing()`, `factories_new_row_allowed()`. Окремо: оновлення `chat_messages` для отримувача та учасників групи (наприклад `readBy`); `DELETE` на `users` для власника та координатора в межах доступу. Повний перелік: [DATABASE_RLS_OVERVIEW.md](DATABASE_RLS_OVERVIEW.md).

### Як працює посилання запрошення

Користувач відкриває `?register=<token>` → реєстрація через `supabase.auth.signUp` (за потреби) і RPC **`register_user_via_link`** — перевірка токена та запис у `public.users` виконуються в БД (`SECURITY DEFINER`), тож **anon не зобов’язаний** читати `registration_links` з клієнта. Детальніше: [docs/features/registration-invite-links.md](features/registration-invite-links.md).

## Що ламало очікування (коротко)

1. **Координатор** бачить лише заводи, де `coordinatorId` або `coordinatorIds` містять його `id`. Нова форма часто зберігала **порожні** `coordinatorIds` → рядок у БД є, але **відфільтровано** на сторінці.
2. **Toast «успіх»** показувався навіть коли **INSERT у Supabase падав** (RLS, мережа, не налаштований клієнт). Тепер при помилці показується **повідомлення з текстом з Supabase**, а успіх — лише після реального `insert`.
3. **Повторне завантаження стору** з `fetchFactories()` могло **перезаписати** список; локальні не-UUID чернетки зливаються через `mergeFactories`.
4. **Supabase без env** (`VITE_SUPABASE_URL` / `KEY`) — клієнт повертає помилку «not configured», insert неможливий.

## Нове середовище / порожня база

1. Створи проєкт у Supabase і відтвори схему з **експорту** існуючого проєкту або через **Supabase CLI** (`supabase db pull` після `supabase link`), якщо потрібна локальна копія DDL.
2. Не покладайся на широкі dev-політики типу «authenticated — все дозволено» у проді; орієнтуйся на [DATABASE_RLS_OVERVIEW.md](DATABASE_RLS_OVERVIEW.md).

## Обов’язково: `public.users.id` = `auth.users.id`

Додаток логіниться через Supabase Auth і шукає профіль у `public.users` за **`id` з сесії**. Якщо вставити лише `public.users` з випадковими UUID, але в Authentication **інші** користувачі — вхід покаже «не знайдено в базі».

**Практичний шлях для тесту:** у Supabase Dashboard створи користувача (Owner/Coordinator), скопіюй його `id` з `auth.users`, додай відповідний рядок у `public.users` з цим `id` і потрібним `role`. Далі додавай заводи через UI — політики мають дозволяти INSERT для координатора з коректними полями координації.

## Паролі

Паролі задаються лише в **Authentication** (Supabase).

## Тригер для координатора (agency-erp)

Якщо INSERT падав на RLS: на таблиці `factories` є **`BEFORE INSERT`** тригер `factories_before_insert_default_coordinator` — для ролі `COORDINATOR` підставляє `coordinatorId` / `coordinatorIds` з `auth.uid()`, якщо вони порожні. Це виконується **до** перевірки RLS.
