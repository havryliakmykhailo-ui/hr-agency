# Глобальний стан (Store) і синхронізація

## Навіщо

Єдине джерело правди для списків (користувачі, заводи, житло, чати, зарплата тощо) в пам’яті React з читанням/записом у Supabase.

## Як працює

- **`StoreProvider`** (`contexts/StoreContext.tsx`) ініціалізує стан і підключає хуки дій: `useUserActions`, `useFactoryActions`, `useChatActions` тощо.
- При монтуванні паралельно викликаються `fetchUsers`, `fetchFactories`, `fetchHousing`, … з `contexts/store/api.ts`.
- DEMO/seed підмішування вимкнене: store працює тільки з реальними даними з Supabase.
- Частина «загального» стану може зберігатися в таблиці `app_state` (debounced upsert для ролей OWNER/COORDINATOR), щоб зберегти налаштування між сесіями; WORKER цей запис не робить (менше шуму та конфліктів з RLS).

## Файли

- `contexts/StoreContext.tsx`
- `contexts/store/api.ts` — запити до таблиць
- `contexts/store/types.ts` — форма `StoreState`
- `contexts/store/use*.ts` — дії по доменах
