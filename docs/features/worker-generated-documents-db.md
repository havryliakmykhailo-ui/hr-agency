# Згенеровані документи працівника (БД)

- **Таблиця:** `worker_generated_documents` (camelCase колонки). Джерело правди для списку документів — **SELECT з Supabase**, не `app_state`.
- **Запис:** `addWorkerGeneratedDocument` робить `insert` і оновлює стор; **`pdfUrl` у БД не пишеться** (PDF збирається в браузері при «PDF» / друку з HTML або з `templateData` для Potvrzení).
- **Поля в БД:** метадані періоду, `type`, `title`, `status`, `htmlContent` (знімок HTML для друку), `templateData` (json для відтворення PDF-форм), `fileName`, `storagePath` тощо.
- **Завантаження:** `fetchWorkerGeneratedDocuments` при ініціалізації стору; з `app_state` масив `workerGeneratedDocuments` прибирається (`stripPayrollFromAppState`), щоб не дублювати застарілі дані.
- **RLS:** власник/координатор — як раніше; додано політики для **працівника**: читання/створення/оновлення **лише своїх** рядків (`workerId = auth.uid()`).
