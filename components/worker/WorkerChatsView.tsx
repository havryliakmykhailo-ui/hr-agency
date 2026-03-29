import React, { useState, useEffect, useRef, useMemo } from 'react';
import { User } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { ChatContactsModal } from '../ChatContactsModal';
import { mergePinnedChatUsers } from '../../utils/chatContacts';

export const WorkerChatsView: React.FC<{ user: User }> = ({ user }) => {
  const { users, factories, chatGroups, chatMessages, addChatMessage, markMessagesAsRead } = useStore();
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [inputMsg, setInputMsg] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash.startsWith('#chat-')) {
        const id = window.location.hash.replace('#chat-', '');
        setSelectedThreadId(id);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };
    
    window.addEventListener('hashchange', handleHash);
    handleHash();
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const threads = useMemo(() => {
    const list: any[] = [];
    let visibleUsers = users.filter(u => u.id !== user.id);

    const myFactory = factories.find(f => f.id === user.factoryId);
    const myCoordinatorIds = [
      user.coordinatorId,
      myFactory?.coordinatorId,
      ...(myFactory?.coordinatorIds || [])
    ].filter(Boolean);

    // Get IDs of all users we have chat history with
    const chatHistoryUserIds = new Set<string>();
    chatMessages.forEach(m => {
      if (!m.groupId) {
        if (m.senderId === user.id && m.receiverId) chatHistoryUserIds.add(m.receiverId);
        if (m.receiverId === user.id) chatHistoryUserIds.add(m.senderId);
      }
    });

    visibleUsers = visibleUsers.filter(u => 
      u.role === 'OWNER' || 
      (u.role === 'COORDINATOR' && myCoordinatorIds.includes(u.id)) ||
      chatHistoryUserIds.has(u.id)
    );

    visibleUsers = mergePinnedChatUsers(user, users, factories, visibleUsers);

    if (chatHistoryUserIds.has('system')) {
      visibleUsers.push({
        id: 'system',
        name: 'Система',
        role: 'ADMIN',
        email: 'system@agency.com',
        theme: 'light',
        status: 'ACTIVE',
        createdAt: new Date().toISOString()
      } as User);
    }

    visibleUsers.forEach(otherUser => {
      const dms = chatMessages.filter(m => !m.groupId && ((m.senderId === user.id && m.receiverId === otherUser.id) || (m.senderId === otherUser.id && m.receiverId === user.id)));
      const lastMessage = dms.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const unreadCount = dms.filter(m => m.senderId !== user.id && !m.readBy?.includes(user.id)).length;
      
      list.push({
        id: otherUser.id,
        isGroup: false,
        name: otherUser.name,
        avatar: otherUser.avatar,
        role: otherUser.role,
        lastMessage,
        unreadCount
      });
    });

    chatGroups.filter(g => g.participantIds.includes(user.id)).forEach(group => {
      const gMsgs = chatMessages.filter(m => m.groupId === group.id);
      const lastMessage = gMsgs.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const unreadCount = gMsgs.filter(m => m.senderId !== user.id && !m.readBy?.includes(user.id)).length;

      list.push({
        id: group.id,
        isGroup: true,
        name: group.name,
        role: 'Група',
        lastMessage,
        unreadCount
      });
    });

    const rankPriority = (t: (typeof list)[0]): number => {
      if (t.isGroup) return 10;
      if (t.role === 'OWNER') return 0;
      if (t.role === 'COORDINATOR') return 1;
      return 5;
    };

    return list.sort((a, b) => {
      const ra = rankPriority(a);
      const rb = rankPriority(b);
      if (ra !== rb) return ra - rb;
      if (a.lastMessage && b.lastMessage) return new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime();
      if (a.lastMessage) return -1;
      if (b.lastMessage) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [users, chatGroups, chatMessages, user, factories]);

  const activeThread = threads.find(t => t.id === selectedThreadId);

  const currentMessages = useMemo(() => {
    if (!activeThread) return [];
    if (activeThread.isGroup) {
      return chatMessages.filter(m => m.groupId === activeThread.id).sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      return chatMessages.filter(m => !m.groupId && ((m.senderId === user.id && m.receiverId === activeThread.id) || (m.senderId === activeThread.id && m.receiverId === user.id)))
                         .sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }
  }, [chatMessages, activeThread, user.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView();
    if (activeThread && activeThread.unreadCount > 0) {
      markMessagesAsRead(user.id, activeThread.id, activeThread.isGroup);
    }
  }, [currentMessages, activeThread, markMessagesAsRead, user.id]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !inputMsg.trim()) return;

    addChatMessage({
      senderId: user.id,
      receiverId: activeThread.isGroup ? undefined : activeThread.id,
      groupId: activeThread.isGroup ? activeThread.id : undefined,
      text: inputMsg.trim()
    });

    setInputMsg('');
  };

  const contactsModal =
    showContactsModal ? (
      <ChatContactsModal
        user={user}
        users={users}
        factories={factories}
        onClose={() => setShowContactsModal(false)}
        onSelectContact={id => setSelectedThreadId(id)}
      />
    ) : null;

  if (selectedThreadId && activeThread) {
    return (
      <>
      <div className="flex flex-col h-full bg-surface-50 dark:bg-surface-950 fixed inset-0 sm:max-w-md sm:mx-auto sm:border-x sm:border-surface-200 dark:sm:border-surface-800 z-50 animate-fade-in-up">
        {/* Chat Header */}
        <div className="h-16 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-b border-surface-200/50 dark:border-surface-800/50 flex items-center px-4 shrink-0 shadow-sm relative z-10">
          <button onClick={() => setSelectedThreadId(null)} className="mr-3 p-2 -ml-2 text-surface-500 hover:text-surface-900 dark:hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <div className="flex items-center gap-3">
            {activeThread.isGroup ? (
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-inner font-bold">Г</div>
            ) : activeThread.avatar ? (
              <img src={activeThread.avatar} className="w-10 h-10 rounded-full object-cover shadow-sm ring-1 ring-surface-200" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-surface-200 dark:bg-surface-700 text-surface-500 font-black flex items-center justify-center">{activeThread.name.charAt(0)}</div>
            )}
            <div>
              <h3 className="font-bold text-surface-900 dark:text-white leading-tight">{activeThread.name}</h3>
              <div className="text-[10px] font-black uppercase tracking-widest text-brand-500 dark:text-brand-400">{activeThread.role}</div>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-surface-50 dark:bg-surface-950">
          {currentMessages.map(m => {
            const isMe = m.senderId === user.id;
            const senderName = isMe ? 'Ви' : users.find(u => u.id === m.senderId)?.name || 'Користувач';
            return (
              <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <span className="text-[9px] font-bold text-surface-400 mb-1 px-1">{senderName} • {new Date(m.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                <div className={`px-4 py-2.5 rounded-2xl text-sm max-w-[85%] shadow-sm whitespace-pre-wrap ${isMe ? 'bg-brand-600 text-white rounded-tr-sm' : 'bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-800 dark:text-surface-200 rounded-tl-sm'}`}>
                  {m.text}
                </div>
              </div>
            )
          })}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="w-full p-3 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-t border-surface-200/50 dark:border-surface-800/50 pb-safe shrink-0 relative z-10">
          <form onSubmit={handleSendMessage} className="flex items-end gap-2">
            <textarea 
              value={inputMsg}
              onChange={e => setInputMsg(e.target.value)}
              onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); } }}
              placeholder="Повідомлення..."
              className="flex-1 min-w-0 max-h-32 bg-surface-100 dark:bg-surface-800 border-none rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none custom-scrollbar text-surface-900 dark:text-white"
              rows={1}
            />
            <button type="submit" disabled={!inputMsg.trim()} className={`p-3 rounded-full shrink-0 transition-colors shadow-sm ${inputMsg.trim() ? 'bg-brand-600 hover:bg-brand-700 text-white' : 'bg-surface-200 dark:bg-surface-700 text-surface-400'}`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
            </button>
          </form>
        </div>
      </div>
      {contactsModal}
      </>
    );
  }

  return (
    <>
    <div className="p-4 space-y-2 animate-fade-in-up pb-24 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4 gap-2">
        <h2 className="text-2xl font-black text-surface-900 dark:text-white">Чати</h2>
        <button
          type="button"
          onClick={() => setShowContactsModal(true)}
          className="bg-surface-100 text-surface-800 dark:bg-surface-800 dark:text-surface-100 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-surface-200 dark:hover:bg-surface-700 border border-surface-200 dark:border-surface-600"
        >
          Контакти
        </button>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
        {threads.map(t => (
          <div 
            key={t.id} 
            onClick={() => setSelectedThreadId(t.id)}
            className="p-3 premium-card premium-card-hover flex items-center gap-3 cursor-pointer active:scale-[0.98] transition-transform"
          >
            <div className="relative shrink-0">
              {t.isGroup ? (
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-inner font-bold text-lg">Г</div>
              ) : t.avatar ? (
                <img src={t.avatar} className="w-12 h-12 rounded-full object-cover shadow-sm ring-1 ring-surface-200" />
              ) : (
                <div className="w-12 h-12 rounded-full bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 font-black flex items-center justify-center text-lg border-2 border-white dark:border-surface-800 shadow-sm">{t.name.charAt(0)}</div>
              )}
              {t.unreadCount > 0 && <div className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full border-2 border-white dark:border-surface-900 shadow-sm">{t.unreadCount}</div>}
            </div>

            <div className="flex-1 overflow-hidden">
              <div className="flex justify-between items-start">
                <span className="font-bold text-sm text-surface-900 dark:text-white truncate pr-2">{t.name}</span>
                {t.lastMessage && <span className="text-[10px] font-bold text-surface-400 shrink-0">{new Date(t.lastMessage.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>}
              </div>
              <div className="text-[10px] font-black uppercase tracking-widest text-brand-500 dark:text-brand-400 mb-0.5">{t.role}</div>
              <div className={`text-xs truncate ${t.unreadCount > 0 ? 'font-bold text-surface-800 dark:text-surface-200' : 'text-surface-500 dark:text-surface-400'}`}>
                {t.lastMessage ? t.lastMessage.text : 'Немає повідомлень'}
              </div>
            </div>
          </div>
        ))}
        {threads.length === 0 && (
          <div className="text-center p-8 text-surface-400 font-bold text-xs uppercase tracking-widest">Немає доступних чатів</div>
        )}
      </div>
    </div>
    {contactsModal}
    </>
  );
};
