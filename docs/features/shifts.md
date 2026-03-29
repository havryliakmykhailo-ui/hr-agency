# Графіки змін (Shifts)

## Навіщо

Планування змін, розклади та доступ працівників до змін (залежно від моделі даних у `types.ts`).

## Як працює

- Сторінка `pages/ShiftsPage.tsx` працює з сутностями `Shift`, `ShiftSchedule`, `WorkerShiftAccess` у глобальному стані.
- Дії реалізовані в `contexts/store/` (перегляд відповідного `use*Actions` при зміні логіки).

## Файли

- `pages/ShiftsPage.tsx`
- `types.ts` — `Shift`, `ShiftSchedule`, `WorkerShiftAccess`
