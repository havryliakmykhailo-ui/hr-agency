# Запити (Requests)

## Навіщо

Системні або робочі запити (`SystemRequest`) — оформлення, перегляд статусів, обробка з боку координатора/власника.

## Як працює

- `pages/RequestsPage.tsx` отримує поточного користувача і дані `requests` з store; додавання через `addRequest`.

## Файли

- `pages/RequestsPage.tsx`
- `types.ts` — `SystemRequest`
