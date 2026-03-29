# Реєстрація за invite-посиланням

## Навіщо

Дозволити координатору/власнику запрошувати ролі (WORKER / COORDINATOR) через токен у URL, не відкриваючи вільну реєстрацію.

## Як працює

1. URL містить query `?register=<token>` — показується `RegistrationScreen` замість звичайного логіну.
2. Користувач вводить email і пароль.
3. Клієнт викликає `supabase.auth.signUp` з `user_metadata` (наприклад `invite_token`), щоб тригер на `auth.users` міг створити профіль.
4. Додатково викликається RPC `register_user_via_link` для атомарного створення/оновлення профілю в `public.users` і обліку використання лінка (обхід проблем RLS одразу після signUp).

Глобальні лінки (`isGlobal`) можуть використовуватися багато разів; одноразові — з обмеженням `maxUses`.

## Файли

- `App.tsx` — умова `registerToken`, `RegistrationScreen`
- `contexts/store/useUserActions.ts` — `registerWorkerViaLink` та пов’язана логіка
