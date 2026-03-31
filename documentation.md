## Огляд

Це Vite + React SPA, яка використовує Supabase напряму з браузера через `@supabase/supabase-js`.

**Архітектура (Mermaid) і покрокові схеми:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

**Структура БД, ER-зв’язки та повний перелік RLS-політик (production):** [docs/DATABASE_RLS_OVERVIEW.md](docs/DATABASE_RLS_OVERVIEW.md).

**COORDINATOR: клієнтські записи в Supabase (аудит і узгодження з RLS):** [docs/features/coordinator-supabase-audit.md](docs/features/coordinator-supabase-audit.md).

**Збереження даних при зміні/видаленні координатора (FK, задачі, нотатки):** [docs/features/coordinator-data-retention.md](docs/features/coordinator-data-retention.md).

**OCR/витяг даних з PDF/IMG через Gemini (Vercel serverless):** [docs/features/gemini-ocr.md](docs/features/gemini-ocr.md).

**Окрема документація по кожному модулю/фічі:** [docs/features/README.md](docs/features/README.md).

## Підключення Supabase

Змінні середовища:

- `VITE_SUPABASE_URL`: URL проєкту Supabase
- `VITE_SUPABASE_ANON_KEY`: publishable/anon ключ для клієнта

Файл клієнта: `src/lib/supabase.ts`.

## DEMO режим (щоб UI працював навіть без готових політик/даних)

Якщо `VITE_DEMO_MODE=true`, то при невдалому Supabase login можна увійти демо-користувачем із `constants.tsx` (масив `SEED_USERS`).

- Демо пароль: `demo12345`
- Email: один із `SEED_USERS` (наприклад `owner@demo.cz`)

Store підтягує дані з Supabase, але якщо таблиці порожні або доступ заблоковано RLS, підставляє seed-дані з `constants.tsx`, щоб усі модулі/кнопки були придатні для тестування UI/логіки.

## Реальна реєстрація Worker через invite link (без RLS конфліктів)

У БД створено RPC:

- `public.consume_registration_link(p_token text, p_new_user_id uuid)`

Клієнтський код `registerWorkerViaLink` тепер викликає цей RPC, а не робить прямий `UPDATE registration_links` після `signUp`.

UI-екран реєстрації більше не блокує форму через те, що `registration_links` могли не підвантажитися (часто anon доступ читання обмежений строгими RLS).

## Ручне створення користувача в `auth.users` (SQL)

Якщо користувача додають SQL-ом (не через `signUp` / Admin API), GoTrue може повернути **`Database error querying schema`** при логіні: драйвер очікує рядки, а в колонках токенів лежить `NULL`.

Обов’язково виставити **порожні рядки** замість `NULL` (див. [supabase/auth#1940](https://github.com/supabase/auth/issues/1940)):

- `confirmation_token`, `email_change`, `email_change_token_new`, `recovery_token`

Також для Supabase зазвичай потрібні:

- `instance_id = '00000000-0000-0000-0000-000000000000'::uuid` (не `NULL`)
- у `auth.identities` для `provider = 'email'`: `provider_id` = `user_id` (як у користувачів, створених через Auth API)

Надійніший шлях — **не вставляти в `auth.users` вручну**, а використовувати офіційний Admin API / dashboard.

## Зміна `role` в Table Editor (`cannot change role`)

Тригер `protect_user_fields` на `public.users` дозволяв змінювати чутливі поля лише коли `auth_role()` ∈ `OWNER` / `COORDINATOR`. У сесії SQL Editor / `service_role` часто **немає JWT** (`auth.uid()` IS NULL), тож перевірка падала і зміна ролі в UI блокувалась.

У БД на функції `protect_user_fields` додано обхід: якщо `auth.uid() IS NULL`, повертаємо `NEW` без обмежень (адмінські/сервісні оновлення, Table Editor). Для звичайних клієнтів з JWT логіка без змін.

