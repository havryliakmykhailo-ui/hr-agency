## Огляд

Модуль **Графіки змін** працює через таблиці Supabase:

- `shift_schedules`: шаблони графіків для заводу (назва, час, дні тижня).
- `worker_shift_access`: кому з працівників видано доступ до яких графіків, який графік обрано, та статус погодження.

## Як це працює в UI

- **OWNER/COORDINATOR**
  - Створює графіки для конкретного заводу (CRUD `shift_schedules`).
  - Видає працівникам доступ до графіка (оновлює `worker_shift_access.allowedShiftIds`).
  - Погоджує/відхиляє вибір працівника (`worker_shift_access.selectionStatus`).

- **WORKER**
  - Бачить тільки графіки, які йому дозволені (`allowedShiftIds`).
  - Обирає графік → створюється “заявка на погодження” (статус `PENDING`).

## Безпека (RLS)

`worker_shift_access` за замовчуванням обмежений для OWNER/COORDINATOR.  
Щоб WORKER міг безпечно подати вибір графіка без широких прав на UPDATE, використовується RPC:

- `public.api_worker_select_shift(p_shift_id uuid)`

RPC перевіряє `auth.uid()` і оновлює вибір тільки для рядка поточного працівника.

