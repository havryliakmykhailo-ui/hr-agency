-- Отримувач і учасники групи можуть оновлювати повідомлення (напр. readBy).
-- Застосовано в agency-erp через MCP.

DROP POLICY IF EXISTS chat_messages_update ON public.chat_messages;

CREATE POLICY chat_messages_update ON public.chat_messages
FOR UPDATE TO authenticated
USING (
  is_owner()
  OR ("senderId" = auth.uid())
  OR ("receiverId" = auth.uid())
  OR (
    "groupId" IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.chat_groups g
      WHERE g.id = chat_messages."groupId"
        AND auth.uid() = ANY(g."participantIds")
    )
  )
)
WITH CHECK (
  is_owner()
  OR ("senderId" = auth.uid())
  OR ("receiverId" = auth.uid())
  OR (
    "groupId" IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.chat_groups g
      WHERE g.id = chat_messages."groupId"
        AND auth.uid() = ANY(g."participantIds")
    )
  )
);
