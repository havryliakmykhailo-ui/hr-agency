# Задачі (Tasks)

## Навіщо

Список задач для внутрішнього використання (модель `Task` у store).

## Як працює

- `pages/TasksPage.tsx` є в меню для **COORDINATOR**; для **OWNER** пункт «Задачі» прихований (`ownerNav.filter(i => i.view !== 'TASKS')` у `App.tsx`).

## Файли

- `pages/TasksPage.tsx`
- `types.ts` — `Task`
