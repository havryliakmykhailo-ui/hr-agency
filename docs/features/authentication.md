# Автентифікація (вхід / вихід)

## Навіщо

Забезпечити безпечний вхід через Supabase Auth і підвантажити бізнес-профіль з `public.users` (роль, блокування, тема).

## Як працює

1. Користувач вводить email і пароль у формі логіну в `App.tsx`.
2. Викликається `supabase.auth.signInWithPassword`.
3. При успіху береться `auth.users.id` з відповіді.
4. Виконується `select` з таблиці `users` за цим `id` (RLS зазвичай дозволяє читати «свій» рядок).
5. Якщо профілю немає або `accessStatus === 'BLOCKED'`, показується помилка; інакше встановлюється `currentUser` і рендериться інтерфейс за роллю.

Вихід: `supabase.auth.signOut()` і скидання `currentUser`.

## DEMO режим

Якщо `VITE_DEMO_MODE=true`, при помилці логіну можливий fallback на seed-користувачів з `constants.tsx` (окремий сценарій для UI).

## Файли

- `App.tsx` — форма логіну, `onLogin`, `handleLogout`
- `src/lib/supabase.ts` — клієнт
