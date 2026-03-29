# Аудит: COORDINATOR і Supabase (клієнтський код)

Огляд усіх місць у репозиторії, де додаток виконує **запис** у Supabase (`insert` / `update` / `delete` / `upsert` / `rpc`), і що має збігатися з типовими RLS-політиками (див. `docs/DATABASE_RLS_OVERVIEW.md`).

## Підсумок ризиків

| Область | Файл | Операції | Ризик для COORDINATOR | Мітка в коді |
|--------|------|----------|------------------------|--------------|
| **users** | `useUserActions.ts` | insert, update, delete | INSERT: потрібні `coordinatorId`, `role`, тощо; UPDATE — лише доступні рядки (`can_access_user`) | `addUser` підставляє `coordinatorId` для координатора |
| **registration_links** | `useUserActions.ts` | insert, update | INSERT часто вимагає `createdBy = auth.uid()` | `generateInviteLink` підставляє `createdBy` з `currentUser` |
| **factories** | `useFactoryActions.ts` | rpc, insert, update, delete | INSERT: координатор у `coordinatorId` / `coordinatorIds` | Уже нормалізується з `auth` + БД role |
| **housing** | `useHousingActions.ts` | insert, update, … | INSERT житла: часто `coordinatorId` обов’язковий для write | `addHousing` підставляє `coordinatorId` для ролі COORDINATOR |
| **rooms / beds** | `useHousingActions.ts` | insert, update, delete | Залежить від `can_access_housing` для батьківського житла | Без змін (перевірка доступу в БД) |
| **chat_groups / chat_messages** | `useChatActions.ts` | insert, update | Участь у групі / право писати | Можливі 403, якщо політика вимагає membership |
| **app_state** | `StoreContext.tsx` | upsert | Часто лише OWNER; координатор може отримувати тихе `console.warn` | Як раніше |

## Деталі по файлах

### `contexts/store/useUserActions.ts`
- **registration_links**: оновлення глобального лінка / статусу — залежить від того, чи координатору дозволено чіпати цей рядок (`createdBy`, `isGlobal`).
- **users**: `toggleWorkerAccess`, `resetWorkerPassword`, `updateUser`, `deleteUser`, `addUser` — усі проходять через RLS на `users`.
- **registerWorkerVia_link**: основний безпечний шлях — **RPC** `register_user_via_link`.

### `contexts/store/useFactoryActions.ts`
- **api_insert_factory** + fallback `insert` у `factories` — узгоджено з політиками заводу.

### `contexts/store/useHousingActions.ts`
- **housing.insert**: для координатора автоматично виставляється **`coordinatorId`**, якщо не передано (інакше `WITH CHECK` часто відхиляє рядок).
- При помилці insert досі є fallback «локальний» рядок — це може маскувати RLS у dev; для production варто показувати toast і не додавати фейковий `id`.

### `contexts/store/useChatActions.ts`
- Прямі insert/update без додаткової серверної валідації в клієнті — у разі суворих політик можливі помилки; потрібна перевірка політик у Supabase або RPC.

### `contexts/StoreContext.tsx`
- **app_state.upsert**: якщо політика лише для OWNER, координатор не синхронізує глобальний стан у БД (очікувано).

### `contexts/store/api.ts`
- Лише **select** — ризик «порожніх списків» через RLS, а не запису.

## Рекомендації на майбутнє
1. Уніфікувати критичні INSERT (users, housing, links) через **RPC SECURITY DEFINER** з перевіркою ролі в одному місці.
2. Не показувати «успіх» у UI, поки `error` від Supabase не перевірено.
3. Для деплою з **свого GitHub**: див. відповідь у чаті (налаштування `user.name` / `user.email` і власник Vercel).
