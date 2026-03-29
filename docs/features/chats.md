# Чати

## Навіщо

Внутрішні повідомлення між учасниками: особисті та групові (`ChatGroup`), індикатор непрочитаного в шапці та мобільній навігації.

## Як працює

- `pages/ChatsPage.tsx` читає `chatMessages` та `chatGroups`, надсилає нові повідомлення через дії з `useChatActions`.
- Лічильник непрочитаних рахується в `App.tsx` (`unreadChatsCount`) за правилами `readBy`, `groupId`, `receiverId`.

## Файли

- `pages/ChatsPage.tsx`
- `contexts/store/useChatActions.ts`
