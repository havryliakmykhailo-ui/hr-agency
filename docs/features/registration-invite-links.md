# Реєстрація за invite-посиланням

## Навіщо

Дозволити координатору/власнику запрошувати ролі (WORKER / COORDINATOR) через токен у URL, не відкриваючи вільну реєстрацію.

## Як працює

1. URL містить query `?register=<token>` — показується `RegistrationScreen` замість звичайного логіну.
2. Користувач вводить email і пароль.
3. Клієнт викликає `supabase.auth.signUp` з `user_metadata` (наприклад `invite_token`), щоб тригер на `auth.users` міг створити профіль.
4. Додатково викликається RPC `register_user_via_link` для атомарного створення/оновлення профілю в `public.users` і обліку використання лінка (обхід проблем RLS одразу після signUp). У рядку `registration_links` зберігаються **`factoryId`** і опційно **`housingId`**; RPC переносить їх у новий профіль (`users.factoryId`, `users.housingId`), а `coordinatorId` ставить з `createdBy` (хто створив посилання).

## Важливо: автопідтвердження в Supabase Auth

Якщо у Supabase увімкнено **Email confirmations**, то користувачі після `signUp` будуть у стані *unconfirmed* і логін/доступ може бути заблокований.

Щоб **усі зареєстровані** проходили **автопідтвердження**, є 2 коректні варіанти:

1. **Вимкнути підтвердження email** у Supabase Dashboard: `Authentication → Providers → Email → Confirm email` = **OFF**.
2. Використовувати **Admin API / service_role** (наприклад Edge Function), щоб **підтверджувати** користувача сервером після реєстрації. З браузера з `anon` ключем це зробити не можна.

## UI (Налаштування → Доступи)

- **Власник — швидке запрошення:** для ролей працівник і координатор потрібно **обрати завод**; для працівника можна додатково обрати **житло** (список залежить від заводу, якщо задано `assignedHousingIds` у заводу).
- **Власник — посилання для координаторів:** перед генерацією обирається **завод** — майбутній координатор отримає його в профілі.
- **Координатор — запрошення працівників:** показуються лише **свої** заводи; обов’язковий вибір заводу, житло опційно (житло з прив’язки до заводу або з `coordinatorId` координатора).

## RLS і генерація лінків координатором

У деяких Supabase-проєктах `registration_links` має політику, яка дозволяє `INSERT` лише OWNER. Тоді генерація посилання координатором буде падати з `new row violates row-level security policy`.

Клієнт спершу пробує RPC **`public.api_insert_registration_link(p_row jsonb)`**, а якщо RPC немає — робить прямий `insert`. Якщо прямий insert блокує RLS, потрібно або:

- додати RPC в БД (SECURITY DEFINER), або
- розширити RLS-політику `registration_links` для COORDINATOR.

Глобальні лінки (`isGlobal`) можуть використовуватися багато разів; одноразові — з обмеженням `maxUses`.

## Файли

- `App.tsx` — умова `registerToken`, `RegistrationScreen`
- `contexts/store/useUserActions.ts` — `registerWorkerViaLink`, `generateInviteLink` (поля `factoryId` / `housingId` у `registration_links`)
- `pages/AdminPage.tsx` — модуль «Налаштування Доступів», вибір заводу/житла перед генерацією посилання
