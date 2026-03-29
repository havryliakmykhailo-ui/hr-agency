# Центр сповіщень

## Навіщо

Показ внутрішніх сповіщень (`AppNotification`) і перехід до пов’язаних екранів (чати, працівники тощо).

## Як працює

- `components/NotificationCenter.tsx` вбудований у шапку `MainLayout`.
- При кліку може викликати `onNavigate`, щоб перемкнути `currentView` (наприклад на `CHATS`).

## Файли

- `components/NotificationCenter.tsx`
- `types.ts` — `AppNotification`
