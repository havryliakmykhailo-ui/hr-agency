# Заводи в Supabase, дефолтні чати та «Контакти»

## Заводи (factories)

- `contexts/store/useFactoryActions.ts`: `addDraftFactory` робить `insert` у таблицю `factories` і повертає `{ ok: true }` лише після успішного запису; при помилці — `{ ok: false, error }` (toast з реальним текстом Supabase).
- Для **координатора** при збереженні нового заводу автоматично виставляються `coordinatorId` / `coordinatorIds`, інакше список на сторінці порожній через фільтр.
- Після `fetch` список заводів зливається з `mergeFactories` (не губляться старі локальні не-UUID чернетки).
- `updateFactory` / `deleteFactory` для UUID синхронізують з БД.

Детально про RLS, сид і тестові дані: `docs/SUPABASE_REAL_DATA.md`.

## Чати за замовчуванням

- `utils/chatContacts.ts` — `mergePinnedChatUsers`: після фільтрів у список додаються власник і координатори (за `coordinatorId`, заводом), щоб потоки DM були видимі без історії повідомлень.
- У `ChatsPage` та `WorkerChatsView` сортування списку: спочатку власник / координатори, потім за часом останнього повідомлення.

## Кнопка «Контакти»

- `components/ChatContactsModal.tsx` + `getColleagueUsers`: працівник — колеги з того ж `factoryId`; координатор — працівники на «своїх» заводах; власник — працівники з заводів ізі списку `factories`.
- Вибір контакту відкриває DM (`setSelectedThreadId`).
