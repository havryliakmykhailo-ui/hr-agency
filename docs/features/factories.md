# Заводи (Factories)

## Навіщо

Вести довідник заводів, ставки, позиції, прив’язку координаторів і параметри для розрахунків/імпорту.

## Як працює

- Сторінка `pages/FactoriesPage.tsx` використовує `useStore()` для списку `factories` та дій `addDraftFactory`, `updateFactory`, `deleteFactory` (через відповідні хуки).
- **Створення заводу** у БД: `addDraftFactory` спочатку викликає RPC **`public.api_insert_factory(p_row jsonb)`**, якщо не вдалося — **прямий `insert`** з тим самим payload. Політика **`factories_insert`** у Supabase має дозволяти `OWNER` або `COORDINATOR`, у якого в новому рядку `coordinatorId` / `coordinatorIds` містить `auth.uid()` (див. SQL у проєкті Supabase / міграції).
- Координатор зазвичай бачить лише заводи, де він указаний у `coordinatorId` / `coordinatorIds` (логіка фільтрації — у сторінці та типах `Factory`).
- **Форма додавання/редагування**: один вертикальний потік зі скролом у `main` (без окремого внутрішнього flex-скролу + «плаваючого» футера), кнопки дій — останній блок у формі з відступом знизу (`pb-32` на мобільному), щоб не накладатись на поля та нижню навігацію.

## Файли

- `pages/FactoriesPage.tsx`
- `contexts/store/useFactoryActions.ts`
- `types.ts` — `Factory`, `FactoryPosition`, тощо
