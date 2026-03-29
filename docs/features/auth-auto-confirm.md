# Автопідтвердження реєстрації (Supabase Auth)

## Проблема

Коли в Supabase Auth увімкнено **Email confirmations**, `signUp` створює користувача, але він залишається **unconfirmed**. Це блокує логін/доступ або створює плутанину в UX під час реєстрації за invite-лінком.

З браузера (з `anon` ключем) **неможливо** підтвердити email для іншого користувача — для цього потрібен **service role**.

## Рішення в цьому проєкті

Деплойнуто Edge Function:

- `invite-register-confirm`

Вона:

1. Приймає `token`, `email`, `password`
2. Перевіряє, що invite token існує в `public.registration_links`
3. Створює користувача через `admin.createUser(..., email_confirm: true)`
4. Викликає DB RPC `register_user_via_link` для створення профілю `public.users` і обліку використання лінка
5. (Опційно) повертає `session` після `signInWithPassword`, щоб UI міг одразу авторизуватися

## Клієнтський флоу

`registerWorkerViaLink` (в `contexts/store/useUserActions.ts`) спочатку пробує викликати:

- `POST {VITE_SUPABASE_URL}/functions/v1/invite-register-confirm`

Якщо функція недоступна або повертає помилку — є fallback на старий шлях (`signUp` + `register_user_via_link`), але при confirmations ON він може вимагати ручного підтвердження.

## Альтернатива

Найпростіший спосіб — вимкнути Confirm email в Dashboard, але в цьому проєкті обрано server-side підтвердження, щоб зберегти confirmations увімкненими.

