# Розсилки (Broadcasts)

## Навіщо

Масові комунікації з працівниками (email/SMS — залежно від UI): вибір сегмента, текст повідомлення, відправка.

## Як працює

- `pages/BroadcastsPage.tsx` використовує `broadcasts` у store та дію `addBroadcast`.
- Логіка сегментації (всі / по заводу / вручну) реалізована на сторінці.

## Файли

- `pages/BroadcastsPage.tsx`
- `types.ts` — `Broadcast`
