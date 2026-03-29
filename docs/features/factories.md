# Заводи (Factories)

## Навіщо

Вести довідник заводів, ставки, позиції, прив’язку координаторів і параметри для розрахунків/імпорту.

## Як працює

- Сторінка `pages/FactoriesPage.tsx` використовує `useStore()` для списку `factories` та дій `addDraftFactory`, `updateFactory`, `deleteFactory` (через відповідні хуки).
- Координатор зазвичай бачить лише заводи, де він указаний у `coordinatorId` / `coordinatorIds` (логіка фільтрації — у сторінці та типах `Factory`).

## Файли

- `pages/FactoriesPage.tsx`
- `contexts/store/useFactoryActions.ts`
- `types.ts` — `Factory`, `FactoryPosition`, тощо
