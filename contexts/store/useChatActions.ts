import React, { useCallback, MutableRefObject } from 'react';
import { StoreState } from './types';
import { ChatGroup, ChatMessage, AppNotification } from '../../types';
import { supabase } from '../../src/lib/supabase';

export const useChatActions = (
  setState: React.Dispatch<React.SetStateAction<StoreState>>,
  stateRef: MutableRefObject<StoreState>,
  addNotification: (notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void
) => {
  const createChatGroup = useCallback(async (group: Omit<ChatGroup, 'id' | 'createdAt'>) => {
    try {
      const { data, error } = await supabase.from('chat_groups').insert([group]).select().single();
      if (error) throw error;
      setState(prev => ({ ...prev, chatGroups: [...prev.chatGroups, data] }));
    } catch (err) {
      console.error('Error creating chat group:', err);
    }
  }, [setState]);

  const updateChatGroup = useCallback(async (id: string, data: Partial<ChatGroup>) => {
    try {
      const { error } = await supabase.from('chat_groups').update(data).eq('id', id);
      if (error) throw error;
      setState(prev => ({
        ...prev,
        chatGroups: prev.chatGroups.map(g => g.id === id ? { ...g, ...data } : g)
      }));
    } catch (err) {
      console.error('Error updating chat group:', err);
    }
  }, [setState]);

  const markMessagesAsRead = useCallback(async (userId: string, targetId: string, isGroup: boolean) => {
    const current = stateRef.current;
    const messagesToUpdate = current.chatMessages.filter(m => {
      const isRelevant = isGroup 
        ? m.groupId === targetId 
        : (m.senderId === targetId && m.receiverId === userId);
      return isRelevant && !m.readBy?.includes(userId);
    });

    if (messagesToUpdate.length === 0) return;

    try {
      // Update locally first for fast UI
      setState(prev => ({
        ...prev,
        chatMessages: prev.chatMessages.map(m => {
          if (messagesToUpdate.some(mu => mu.id === m.id)) {
            return { ...m, readBy: [...(m.readBy || []), userId] };
          }
          return m;
        })
      }));

      // Update in DB
      for (const msg of messagesToUpdate) {
        const newReadBy = [...(msg.readBy || []), userId];
        await supabase.from('chat_messages').update({ readBy: newReadBy }).eq('id', msg.id);
      }
    } catch (err) {
      console.error('Error marking messages as read:', err);
    }
  }, [setState, stateRef]);

  const addChatMessage = useCallback(async (msg: Omit<ChatMessage, 'id' | 'createdAt'>) => {
    try {
      const dbMsg = {
        ...msg,
        readBy: [msg.senderId]
      };
      
      const { data, error } = await supabase.from('chat_messages').insert([dbMsg]).select().single();
      if (error) throw error;

      setState(prev => ({ ...prev, chatMessages: [...prev.chatMessages, data] }));

      // Notify Receiver
      if (msg.receiverId) {
        addNotification({
          userId: msg.receiverId,
          title: 'Нове повідомлення',
          message: 'У вас нове повідомлення в чаті.',
          type: 'INFO',
          linkTo: 'CHATS'
        });
      } else if (msg.groupId) {
        // For group messages, notify all members except sender
        const current = stateRef.current;
        const group = current.chatGroups.find(g => g.id === msg.groupId);
        if (group) {
          group.participantIds.forEach(memberId => {
            if (memberId !== msg.senderId) {
              addNotification({
                userId: memberId,
                title: `Нове повідомлення в групі ${group.name}`,
                message: 'У вас нове повідомлення в груповому чаті.',
                type: 'INFO',
                linkTo: 'CHATS'
              });
            }
          });
        }
      }
      
      return data;
    } catch (err) {
      console.error('Error adding chat message:', err);
    }
  }, [setState, stateRef, addNotification]);

  const updateChatMessage = useCallback(async (id: string, data: Partial<ChatMessage>) => {
    try {
      const { error } = await supabase.from('chat_messages').update(data).eq('id', id);
      if (error) throw error;
      setState(prev => ({
        ...prev,
        chatMessages: prev.chatMessages.map(m => m.id === id ? { ...m, ...data } : m)
      }));
    } catch (err) {
      console.error('Error updating chat message:', err);
    }
  }, [setState]);

  return {
    createChatGroup,
    updateChatGroup,
    markMessagesAsRead,
    addChatMessage,
    updateChatMessage
  };
};
