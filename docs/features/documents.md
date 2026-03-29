# Документи

## Навіщо

Зберігання та перегляд документів, прив’язаних до працівників (паспорт, віза, тощо — згідно з моделлю `WorkerDocument`).

## Як працює

- `pages/DocumentsPage.tsx` читає `documents` з store і дозволяє завантаження/перегляд залежно від UI.
- Завантаження файлів у production зазвичай йде в **Supabase Storage**; політики бакетів налаштовуються окремо в консолі.

## Файли

- `pages/DocumentsPage.tsx`
- `types.ts` — `WorkerDocument`
