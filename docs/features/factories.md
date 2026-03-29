# Заводи (Factories)

## Навіщо

Вести довідник заводів, ставки, позиції, прив’язку координаторів і параметри для розрахунків/імпорту.

## Як працює

- Сторінка `pages/FactoriesPage.tsx` використовує `useStore()` для списку `factories` та дій `addDraftFactory`, `updateFactory`, `deleteFactory` (через відповідні хуки).
- **Створення заводу** у БД: `addDraftFactory` спочатку викликає RPC **`public.api_insert_factory(p_row jsonb)`**, якщо не вдалося — **прямий `insert`** з тим самим payload. Політика **`factories_insert`** у Supabase має дозволяти `OWNER` або `COORDINATOR`, у якого в новому рядку `coordinatorId` / `coordinatorIds` містить `auth.uid()` (див. SQL у проєкті Supabase / міграції).
- Координатор зазвичай бачить лише заводи, де він указаний у `coordinatorId` / `coordinatorIds` (логіка фільтрації — у сторінці та типах `Factory`).
- **Форма додавання/редагування**: на **desktop** кнопки в кінці `<form>`. На **mobile** та сама панель рендериться через **`createPortal(..., document.body)`**, щоб `position: fixed` не ламався через `transform` у предків (наприклад `animate-fade-in-up` у `App`). Кнопка «Зберегти» має `form="factory-form-panel"` і `type="submit"`, бо панель поза DOM-формою. Відступ контенту: `max-md:pb-44`; панель над нижньою навігацією (`pb-[calc(5.5rem+safe-area)]`).

## Файли

- `pages/FactoriesPage.tsx`
- `contexts/store/useFactoryActions.ts`
- `types.ts` — `Factory`, `FactoryPosition`, тощо
