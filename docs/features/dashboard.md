# Дашборд

## Навіщо

Оглядова панель для власника/координатора: швидкі метрики, пошук по працівниках, перехід у розділи (відпустки, аванси, документи тощо).

## Як працює

- Сторінка `pages/Dashboard.tsx` читає дані з `useStore()` (користувачі, нотатки, запити, чати, сповіщення — залежно від реалізації).
- Є глобальний пошук (`GlobalSearch`), картки швидких дій (`WorkerQuickActions`), блок нотаток (`NotesBlock`).
- Може вбудовувати `WorkerScreen` для drill-down у картку працівника.
- Навігація в інші модулі через `onNavigate` (зміна `currentView` у `App.tsx`).

## Ролі

Зазвичай OWNER / COORDINATOR (у навігації дашборд є для owner-набору; координатор бачить той самий layout з обмеженнями по фабриках у дочірніх екранах).

## Файли

- `pages/Dashboard.tsx`
- `components/GlobalSearch.tsx`, `components/WorkerQuickActions.tsx`, `components/NotesBlock.tsx`
