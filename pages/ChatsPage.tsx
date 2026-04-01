import React, { useState, useMemo, useRef, useEffect } from 'react';
import { User, ChatGroup, ChatMessage } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconSearch, IconX, IconUsers, IconPaperclip, IconSend, IconMicrophone, IconPlay, IconPause, IconStop, IconTask, IconPhoto, IconScan, IconMore, IconPlus, IconTrash } from '../components/Icons';

type FilterType = 'ALL' | 'WORKERS' | 'COORDS' | 'GROUPS' | 'UNREAD';

interface ChatThread {
  id: string; // userId or groupId
  isGroup: boolean;
  name: string;
  avatar?: string;
  role?: string;
  lastMessage?: ChatMessage;
  unreadCount: number;
}

const IconGroup = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

const IconChevronLeft = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

import { FileViewerModal } from '../components/FileViewerModal';
import { ChatContactsModal } from '../components/ChatContactsModal';
import { mergePinnedChatUsers } from '../utils/chatContacts';

const ChatsPage: React.FC<{ user: User; onExit?: () => void }> = ({ user, onExit }) => {
  const { users, factories, chatGroups, chatMessages, addChatMessage, updateChatMessage, createChatGroup, updateChatGroup, markMessagesAsRead, addTask } = useStore();

  const handleCreateTask = (msg: ChatMessage) => {
    addTask({
      coordinatorId: user.id,
      title: `Задача з чату: ${msg.text.substring(0, 20)}...`,
      description: msg.text,
      priority: 'MEDIUM',
      sourceMessageId: msg.id,
      sourceChatId: msg.groupId || msg.senderId,
      sourceType: 'chat_message',
      createdFromRole: user.role.toLowerCase() as any,
      createdFromUserId: user.id,
      workerId: msg.senderId !== user.id ? msg.senderId : undefined
    });
    
    // Update message to show it's linked to a task
    updateChatMessage(msg.id, { taskId: `t${Date.now()}`, taskStatus: 'OPEN' });
    setActiveMessageId(null);
  };
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [search, setSearch] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  
  // File viewer state
  const [viewingAttachment, setViewingAttachment] = useState<{url: string, type: 'image' | 'pdf' | 'other', name?: string} | null>(null);
  
  // Input states
  const [inputMsg, setInputMsg] = useState('');
  const [attachedFile, setAttachedFile] = useState<{url: string, type: 'IMAGE' | 'FILE' | 'DOCUMENT_SCAN', name: string, mimeType?: string} | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  // Recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState<{url: string, duration: number} | null>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimeRef = useRef(0);
  
  // Attachment menu state
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  
  // Message actions state
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
  
  // Audio playback state
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const toggleAudio = (id: string, url: string) => {
    if (playingAudioId === id) {
      audioRef.current?.pause();
      setPlayingAudioId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      audioRef.current = new Audio(url);
      audioRef.current.play();
      setPlayingAudioId(id);
      audioRef.current.onended = () => setPlayingAudioId(null);
    }
  };

  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash.startsWith('#chat-')) {
        const id = window.location.hash.replace('#chat-', '');
        setSelectedThreadId(id);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };
    
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Group Modal States
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [editGroup, setEditGroup] = useState<ChatGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupParticipants, setGroupParticipants] = useState<string[]>([]);

  // Derived Threads
  const threads = useMemo(() => {
    const list: ChatThread[] = [];
    
    let visibleUsers = users.filter(u => u.id !== user.id);

    // Get IDs of all users we have chat history with
    const chatHistoryUserIds = new Set<string>();
    chatMessages.forEach(m => {
      if (!m.groupId) {
        if (m.senderId === user.id && m.receiverId) chatHistoryUserIds.add(m.receiverId);
        if (m.receiverId === user.id) chatHistoryUserIds.add(m.senderId);
      }
    });

    // COORDINATOR FILTER: Only show Owner, Other Coordinators, and MY Workers
    if (user.role === 'COORDINATOR') {
      const myFactoryIds = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id)).map(f => f.id);
      visibleUsers = visibleUsers.filter(u => 
        u.role === 'OWNER' || 
        u.role === 'COORDINATOR' ||
        (u.role === 'WORKER' && ((u.factoryId && myFactoryIds.includes(u.factoryId)) || u.coordinatorId === user.id)) ||
        chatHistoryUserIds.has(u.id)
      );
    }

    // WORKER FILTER: show Owner, my Coordinators, and coworkers on my factory (plus anyone with chat history)
    if (user.role === 'WORKER') {
      const myFactory = factories.find(f => f.id === user.factoryId);
      const myCoordinatorIds = [
        user.coordinatorId,
        myFactory?.coordinatorId,
        ...(myFactory?.coordinatorIds || [])
      ].filter(Boolean); // Remove undefined/null

      visibleUsers = visibleUsers.filter(u => 
        u.role === 'OWNER' || 
        (u.role === 'COORDINATOR' && myCoordinatorIds.includes(u.id)) ||
        (u.role === 'WORKER' && user.factoryId && u.factoryId === user.factoryId) ||
        chatHistoryUserIds.has(u.id)
      );
    }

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

    // Process Direct Messages (DMs)
    visibleUsers.forEach(otherUser => {
      const dms = chatMessages.filter(m => !m.groupId && ((m.senderId === user.id && m.receiverId === otherUser.id) || (m.senderId === otherUser.id && m.receiverId === user.id)));
      const lastMessage = dms.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const unreadCount = dms.filter(m => m.senderId !== user.id && !m.readBy?.includes(user.id)).length;
      
      // Always show users in the list, even if no messages yet (so we can start a chat)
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

    // Process Groups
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

    const rankPriority = (t: ChatThread): number => {
      if (t.isGroup) return 10;
      if (user.role === 'WORKER') {
        if (t.role === 'OWNER') return 0;
        if (t.role === 'COORDINATOR') return 1;
      }
      if (user.role === 'COORDINATOR' && t.role === 'OWNER') return 0;
      return 5;
    };

    // Sort: спочатку закріплені (власник / координатор), потім за останнім повідомленням
    return list.sort((a, b) => {
      const ra = rankPriority(a);
      const rb = rankPriority(b);
      if (ra !== rb) return ra - rb;
      if (a.lastMessage && b.lastMessage) return new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime();
      if (a.lastMessage) return -1;
      if (b.lastMessage) return 1;
      return a.name.localeCompare(b.name);
    });

    // factories + role must be deps: coordinator «my factories» resolves only after factories load; without this, workers stay hidden on first paint.
  }, [users, chatGroups, chatMessages, user.id, user.role, user.factoryId, user.coordinatorId, factories]);

  const filteredThreads = useMemo(() => {
    let result = threads;
    if (filter === 'UNREAD') result = result.filter(t => t.unreadCount > 0);
    else if (filter === 'GROUPS') result = result.filter(t => t.isGroup);
    else if (filter === 'WORKERS') result = result.filter(t => !t.isGroup && t.role === 'WORKER');
    else if (filter === 'COORDS') result = result.filter(t => !t.isGroup && t.role === 'COORDINATOR');

    if (search) {
      result = result.filter(t => t.name?.toLowerCase().includes(search.toLowerCase()));
    }
    return result;
  }, [threads, filter, search]);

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
    // Mark as read when opening
    if (activeThread && activeThread.unreadCount > 0) {
      markMessagesAsRead(user.id, activeThread.id, activeThread.isGroup);
    }
  }, [currentMessages, activeThread, markMessagesAsRead, user.id]);

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeThread || (!inputMsg.trim() && !attachedFile && !recordedAudio)) return;

    const messageData: any = {
      senderId: user.id,
      receiverId: activeThread.isGroup ? undefined : activeThread.id,
      groupId: activeThread.isGroup ? activeThread.id : undefined,
      text: inputMsg.trim(),
    };

    if (recordedAudio) {
      messageData.messageType = 'voice';
      messageData.audioUrl = recordedAudio.url;
      messageData.durationSeconds = recordedAudio.duration;
    } else if (attachedFile) {
      messageData.messageType = attachedFile.type === 'IMAGE' ? 'image' : attachedFile.type === 'DOCUMENT_SCAN' ? 'document_scan' : 'file';
      messageData.fileUrl = attachedFile.url;
      messageData.fileName = attachedFile.name;
      messageData.fileType = attachedFile.type;
      
      // Legacy support
      messageData.attachmentUrl = attachedFile.url;
      messageData.attachmentType = attachedFile.type === 'DOCUMENT_SCAN' ? 'IMAGE' : attachedFile.type;
    } else {
      messageData.messageType = 'text';
    }

    const newMessage = addChatMessage(messageData);
    
    if (recordedAudio) {
      console.log('[Voice Message Debug] Uploaded file path (mock):', recordedAudio.url.substring(0, 50) + '...');
      console.log('[Voice Message Debug] Stored audio_url:', messageData.audioUrl.substring(0, 50) + '...');
      console.log('[Voice Message Debug] Message ID:', newMessage?.id || 'unknown');
    }

    setInputMsg('');
    setAttachedFile(null);
    setRecordedAudio(null);
    setRecordingTime(0);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const duration = recordingTimeRef.current;
        if (duration === 0 || audioChunksRef.current.length === 0) {
          alert('Запис занадто короткий або пошкоджений.');
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType });
        
        if (audioBlob.size === 0) {
          alert('Помилка запису: файл пустий.');
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          console.log('[Voice Message Debug] Recorded MIME type:', mediaRecorder.mimeType);
          console.log('[Voice Message Debug] Recorded duration:', duration);
          console.log('[Voice Message Debug] Recorded file size:', audioBlob.size);
          setRecordedAudio({
            url: base64data,
            duration: duration
          });
        };
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordingTimeRef.current = 0;
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(prev => {
          recordingTimeRef.current = prev + 1;
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Не вдалося отримати доступ до мікрофона');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      // We need to prevent onstop from saving the audio
      mediaRecorderRef.current.onstop = () => {
        mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    setRecordingTime(0);
    recordingTimeRef.current = 0;
    setRecordedAudio(null);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAttachedFile({ 
        url: reader.result as string, 
        type: file.type.startsWith('image/') ? 'IMAGE' : 'FILE', 
        name: file.name,
        mimeType: file.type
      });
    };
    reader.readAsDataURL(file);
  };

  const openGroupModal = (group?: ChatGroup) => {
    if (group) {
      setEditGroup(group);
      setGroupName(group.name);
      setGroupParticipants(group.participantIds);
    } else {
      setEditGroup(null);
      setGroupName('');
      setGroupParticipants([user.id]);
    }
    setShowGroupModal(true);
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (groupParticipants.length < 2) return alert('Група повинна мати щонайменше 2 учасників');
    
    if (editGroup) {
      updateChatGroup(editGroup.id, { name: groupName, participantIds: groupParticipants });
    } else {
      createChatGroup({ name: groupName, participantIds: groupParticipants, createdBy: user.id });
    }
    setShowGroupModal(false);
  };

  const toggleParticipant = (uId: string) => {
    if (uId === user.id) return; // Prevent removing self
    setGroupParticipants(prev => prev.includes(uId) ? prev.filter(id => id !== uId) : [...prev, uId]);
  };

  return (
    <div className="flex h-full w-full bg-white dark:bg-surface-900">
      {/* LEFT COLUMN: CHAT LIST */}
      <div className={`w-full md:w-[420px] 2xl:w-[520px] border-r border-surface-200 dark:border-surface-800 flex flex-col bg-surface-50/50 dark:bg-surface-950/50 shrink-0 ${activeThread ? 'hidden md:flex' : 'flex'}`}>
         <div className="p-4 border-b border-surface-200 dark:border-surface-800 shrink-0 bg-white/50 dark:bg-surface-900/50 backdrop-blur-md">
            <div className="flex justify-between items-center mb-4 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {onExit && (
                  <button
                    type="button"
                    onClick={onExit}
                    className="md:hidden p-2 -ml-2 text-surface-500 hover:text-brand-600 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-xl transition-colors"
                    aria-label="Назад"
                  >
                    <IconChevronLeft />
                  </button>
                )}
                <h2 className="text-xl font-bold text-surface-900 dark:text-white uppercase tracking-widest truncate">Чати</h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowContactsModal(true)}
                  className="bg-surface-100 text-surface-800 dark:bg-surface-800 dark:text-surface-100 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors border border-surface-200 dark:border-surface-600"
                  title="Контакти колег по заводу"
                >
                  Контакти
                </button>
                <button onClick={() => openGroupModal()} className="bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 p-2.5 rounded-xl hover:bg-brand-100 dark:hover:bg-brand-500/20 transition-colors shadow-sm border border-brand-100 dark:border-brand-900/30" title="Створити групу">
                  <IconUsers />
                </button>
              </div>
            </div>
            
            <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 mb-4 shadow-sm focus-within:ring-2 focus-within:ring-brand-500 focus-within:border-brand-500 transition-all">
               <span className="text-surface-400"><IconSearch /></span>
               <input type="text" placeholder="Пошук..." value={search} onChange={e=>setSearch(e.target.value)} className="bg-transparent border-none outline-none text-[16px] sm:text-sm font-medium ml-2 w-full text-surface-900 dark:text-white placeholder:text-surface-400" />
            </div>

            <div className="flex gap-1.5 overflow-x-auto custom-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
              {['ALL', 'UNREAD', 'WORKERS', 'COORDS', 'GROUPS'].map(f => (
                <button 
                  key={f} 
                  onClick={() => setFilter(f as FilterType)}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold uppercase tracking-widest rounded-xl transition-colors whitespace-nowrap ${filter === f ? 'bg-surface-800 text-white dark:bg-surface-200 dark:text-surface-900 shadow-sm' : 'bg-white dark:bg-surface-800 text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-700 border border-surface-200 dark:border-surface-700'}`}
                >
                  {f === 'ALL' ? 'Всі' : f === 'UNREAD' ? 'Непрочитані' : f === 'WORKERS' ? 'Працівники' : f === 'COORDS' ? 'Координатори' : 'Групи'}
                </button>
              ))}
            </div>
         </div>

         <div className="flex-1 overflow-y-auto custom-scrollbar p-2 sm:p-3 space-y-1 sm:space-y-2">
           {filteredThreads.map(t => (
             <div 
               key={t.id} 
               onClick={() => setSelectedThreadId(t.id)}
               className={`p-3 sm:p-4 rounded-2xl flex items-center gap-3 cursor-pointer transition-all border ${selectedThreadId === t.id ? 'bg-brand-50 border-brand-200 dark:bg-brand-900/30 dark:border-brand-700 shadow-sm' : 'bg-transparent border-transparent hover:bg-white dark:hover:bg-surface-800 hover:shadow-sm hover:border-surface-200 dark:hover:border-surface-700'}`}
             >
               <div className="relative shrink-0">
                 {t.isGroup ? (
                   <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-inner"><IconGroup /></div>
                 ) : t.avatar ? (
                   <img src={t.avatar} className="w-12 h-12 rounded-full object-cover shadow-sm ring-2 ring-white dark:ring-surface-900" />
                 ) : (
                   <div className="w-12 h-12 rounded-full bg-surface-200 dark:bg-surface-700 text-surface-600 dark:text-surface-300 font-bold flex items-center justify-center text-lg shadow-inner">{t.name.charAt(0)}</div>
                 )}
                 {t.unreadCount > 0 && <div className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white dark:border-surface-900 shadow-sm">{t.unreadCount}</div>}
               </div>

               <div className="flex-1 overflow-hidden">
                 <div className="flex justify-between items-start mb-0.5">
                   <span className="font-bold text-sm text-surface-900 dark:text-white truncate pr-2">{t.name}</span>
                   {t.lastMessage && <span className="text-[10px] font-medium text-surface-400 shrink-0">{new Date(t.lastMessage.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>}
                 </div>
                 <div className="text-[10px] font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400 mb-1">{t.role}</div>
                 <div className={`text-xs truncate ${t.unreadCount > 0 ? 'font-bold text-surface-900 dark:text-white' : 'text-surface-500 dark:text-surface-400'}`}>
                   {t.lastMessage ? (t.lastMessage.attachmentUrl ? '📎 Вкладення' : t.lastMessage.text) : 'Немає повідомлень'}
                 </div>
               </div>
             </div>
           ))}
           {filteredThreads.length === 0 && <div className="text-center p-8 text-surface-400 font-bold text-xs uppercase tracking-widest border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl m-4">Немає чатів</div>}
         </div>
      </div>

      {/* RIGHT COLUMN: CHAT WINDOW */}
      <div className={`flex-1 min-w-0 flex flex-col bg-surface-50 dark:bg-surface-950 ${!activeThread ? 'hidden md:flex relative' : 'fixed inset-0 z-50 md:relative md:inset-auto md:z-auto'}`}>
        {activeThread ? (
          <>
            {/* Chat Header */}
            <div className="h-16 border-b border-surface-200 dark:border-surface-800 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl flex items-center justify-between px-4 sm:px-6 shrink-0 z-10 shadow-sm">
              <div className="flex items-center gap-3 sm:gap-4">
                 <button onClick={() => setSelectedThreadId(null)} className="md:hidden p-2 -ml-2 text-surface-500 hover:text-brand-600 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-xl transition-colors">
                   <IconChevronLeft />
                 </button>
                 {activeThread.isGroup ? (
                   <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-inner"><IconGroup /></div>
                 ) : activeThread.avatar ? (
                   <img src={activeThread.avatar} className="w-10 h-10 rounded-full object-cover shadow-sm ring-2 ring-white dark:ring-surface-900" />
                 ) : (
                   <div className="w-10 h-10 rounded-full bg-surface-200 dark:bg-surface-700 text-surface-600 dark:text-surface-300 font-bold flex items-center justify-center shadow-inner">{activeThread.name.charAt(0)}</div>
                 )}
                 <div>
                   <h3 className="font-bold text-surface-900 dark:text-white leading-tight">{activeThread.name}</h3>
                   <div className="text-[10px] font-bold uppercase tracking-widest text-surface-500 dark:text-surface-400">{activeThread.role}</div>
                 </div>
              </div>
              <div className="flex items-center gap-2">
                {onExit && (
                  <button
                    type="button"
                    onClick={onExit}
                    className="md:hidden px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border border-surface-200 dark:border-surface-700"
                  >
                    Вийти
                  </button>
                )}
                {activeThread.isGroup && (
                  <button onClick={() => openGroupModal(chatGroups.find(g => g.id === activeThread.id))} className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-brand-600 bg-brand-50 px-3 sm:px-4 py-2 rounded-xl border border-brand-100 hover:bg-brand-100 dark:bg-brand-500/10 dark:border-brand-900/30 dark:text-brand-400 dark:hover:bg-brand-500/20 transition-colors shadow-sm">
                    <span className="hidden sm:inline">Керувати учасниками</span>
                    <span className="sm:hidden">Керувати</span>
                  </button>
                )}
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 custom-scrollbar">
               {currentMessages.map(m => {
                 const isMe = m.senderId === user.id;
                 const senderName = isMe ? 'Ви' : users.find(u => u.id === m.senderId)?.name || 'Користувач';
                 const showActions = activeMessageId === m.id;
                 
                 return (
                   <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-fade-in-up group relative`}>
                     <span className="text-[9px] font-bold text-surface-400 mb-1 px-1">{senderName} • {new Date(m.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                     
                     <div className="flex items-center gap-2 max-w-[85%] sm:max-w-[70%]">
                       {!isMe && (user.role === 'OWNER' || user.role === 'COORDINATOR') && (
                         <div className="relative">
                           <button 
                             onClick={() => setActiveMessageId(showActions ? null : m.id)}
                             className="p-1.5 text-surface-400 hover:text-brand-600 bg-white dark:bg-surface-800 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                           >
                             <IconMore />
                           </button>
                           {showActions && (
                             <div className="absolute left-0 top-full mt-1 bg-white dark:bg-surface-800 rounded-xl shadow-xl border border-surface-200 dark:border-surface-700 p-1 z-20 min-w-[160px]">
                               <button 
                                 onClick={() => handleCreateTask(m)}
                                 className="w-full text-left px-3 py-2 text-sm font-medium text-surface-700 dark:text-surface-200 hover:bg-surface-50 dark:hover:bg-surface-700 rounded-lg flex items-center gap-2"
                               >
                                 <IconTask /> Створити задачу
                               </button>
                             </div>
                           )}
                         </div>
                       )}

                       <div className={`px-4 sm:px-5 py-2.5 sm:py-3 rounded-[1.25rem] text-[15px] sm:text-sm shadow-sm whitespace-pre-wrap flex-1 ${isMe ? 'bg-brand-600 text-white rounded-tr-sm shadow-brand-500/20' : 'bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-800 dark:text-surface-200 rounded-tl-sm'}`}>
                         {m.messageType === 'voice' ? (
                           <div className="flex items-center gap-3 min-w-[200px]">
                             <button 
                               onClick={() => m.audioUrl && toggleAudio(m.id, m.audioUrl)}
                               className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isMe ? 'bg-white text-brand-600' : 'bg-brand-100 text-brand-600 dark:bg-brand-900/50 dark:text-brand-400'}`}
                             >
                               {playingAudioId === m.id ? <IconPause /> : <IconPlay />}
                             </button>
                             <div className="flex-1">
                               <div className="h-1.5 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                                 <div className={`h-full bg-current ${playingAudioId === m.id ? 'w-1/2 animate-pulse' : 'w-0'}`} />
                               </div>
                               <div className="text-[10px] mt-1 font-medium opacity-70">
                                 {formatTime(m.durationSeconds || 0)}
                               </div>
                             </div>
                           </div>
                         ) : (
                           <>
                             {m.text}
                             {(m.attachmentUrl || m.fileUrl) && (
                               <div className="mt-3">
                                 {(m.attachmentType === 'IMAGE' || m.messageType === 'image' || m.messageType === 'document_scan') ? (
                                   <div className="relative group/img">
                                     <img src={m.attachmentUrl || m.fileUrl} alt="attachment" className="rounded-lg max-h-60 object-cover border border-white/20 cursor-pointer hover:opacity-90" onClick={() => {
                                       console.log('[FileViewer Debug] Opening image:', { messageId: m.id, url: m.attachmentUrl || m.fileUrl });
                                       setViewingAttachment({
                                         url: m.attachmentUrl || m.fileUrl || '',
                                         type: 'image',
                                         name: m.fileName || 'Зображення'
                                       });
                                     }} />
                                     {m.messageType === 'document_scan' && (
                                       <div className="absolute top-2 right-2 bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded-md shadow-sm flex items-center gap-1">
                                         <IconScan /> Скан
                                       </div>
                                     )}
                                   </div>
                                 ) : (
                                   <a href={m.attachmentUrl || m.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 bg-black/10 dark:bg-white/10 p-2 rounded-lg hover:bg-black/20 transition-colors text-xs font-bold" onClick={(e) => {
                                     e.preventDefault();
                                     const url = m.attachmentUrl || m.fileUrl || '';
                                     const isPdf = m.fileType === 'application/pdf' || m.fileName?.toLowerCase().endsWith('.pdf');
                                     const isAudio = m.fileType?.startsWith('audio/') || m.fileName?.toLowerCase().match(/\.(mp3|wav|ogg|m4a)$/);
                                     
                                     if (isAudio) {
                                       toggleAudio(m.id, url);
                                     } else {
                                       setViewingAttachment({
                                         url,
                                         type: isPdf ? 'pdf' : 'other',
                                         name: m.fileName || 'Файл'
                                       });
                                     }
                                   }}>
                                     <IconPaperclip /> {m.fileName || 'Відкрити файл'}
                                   </a>
                                 )}
                               </div>
                             )}
                           </>
                         )}
                         
                         {m.taskId && (
                           <div className={`mt-3 pt-3 border-t text-xs font-medium flex items-center gap-2 ${isMe ? 'border-white/20 text-brand-100' : 'border-surface-200 dark:border-surface-700 text-surface-500 dark:text-surface-400'}`}>
                             <IconTask />
                             Задача створена
                             <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider ${m.taskStatus === 'DONE' || m.taskStatus === 'completed' ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'}`}>
                               {m.taskStatus === 'DONE' || m.taskStatus === 'completed' ? 'Виконано' : 'В процесі'}
                             </span>
                           </div>
                         )}
                       </div>

                       {isMe && (user.role === 'OWNER' || user.role === 'COORDINATOR') && (
                         <div className="relative">
                           <button 
                             onClick={() => setActiveMessageId(showActions ? null : m.id)}
                             className="p-1.5 text-surface-400 hover:text-brand-600 bg-white dark:bg-surface-800 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                           >
                             <IconMore />
                           </button>
                           {showActions && (
                             <div className="absolute right-0 top-full mt-1 bg-white dark:bg-surface-800 rounded-xl shadow-xl border border-surface-200 dark:border-surface-700 p-1 z-20 min-w-[160px]">
                               <button 
                                 onClick={() => handleCreateTask(m)}
                                 className="w-full text-left px-3 py-2 text-sm font-medium text-surface-700 dark:text-surface-200 hover:bg-surface-50 dark:hover:bg-surface-700 rounded-lg flex items-center gap-2"
                               >
                                 <IconTask /> Створити задачу
                               </button>
                             </div>
                           )}
                         </div>
                       )}
                     </div>
                   </div>
                 )
               })}
               <div ref={chatEndRef} />
            </div>

            {/* Attachment Preview Overlay */}
            {attachedFile && (
              <div className="px-6 py-2 bg-brand-50 dark:bg-brand-900/30 border-t border-brand-100 dark:border-brand-800 flex justify-between items-center">
                <span className="text-xs font-bold text-brand-700 dark:text-brand-300 flex items-center gap-2"><IconPaperclip /> Прикріплено: {attachedFile.name}</span>
                <button onClick={() => setAttachedFile(null)} className="text-red-500 hover:text-red-700"><IconX /></button>
              </div>
            )}
            
            {/* Recorded Audio Preview Overlay */}
            {recordedAudio && (
              <div className="px-6 py-2 bg-emerald-50 dark:bg-emerald-900/30 border-t border-emerald-100 dark:border-emerald-800 flex justify-between items-center">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                  <IconMicrophone /> Голосове повідомлення ({formatTime(recordedAudio.duration)})
                </span>
                <button onClick={() => setRecordedAudio(null)} className="text-red-500 hover:text-red-700"><IconX /></button>
              </div>
            )}

            {/* Chat Input */}
            <div className="p-4 sm:p-6 pb-safe bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-t border-surface-200/50 dark:border-surface-800/50 shrink-0 relative shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.05)] z-10">
              {showAttachmentMenu && (
                <div className="absolute bottom-full left-6 mb-2 bg-white dark:bg-surface-800 rounded-2xl shadow-xl border border-surface-200 dark:border-surface-700 p-2 flex flex-col gap-1 z-50 animate-fade-in-up min-w-[200px]">
                  <label className="flex items-center gap-3 px-4 py-3 hover:bg-surface-50 dark:hover:bg-surface-700 rounded-xl cursor-pointer transition-colors text-sm font-medium text-surface-700 dark:text-surface-200">
                    <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-100 dark:border-blue-800/50"><IconPhoto /></div>
                    Фото / Галерея
                    <input type="file" className="hidden" onChange={(e) => { handleFileAttach(e); setShowAttachmentMenu(false); }} accept="image/*" />
                  </label>
                  <label className="flex items-center gap-3 px-4 py-3 hover:bg-surface-50 dark:hover:bg-surface-700 rounded-xl cursor-pointer transition-colors text-sm font-medium text-surface-700 dark:text-surface-200">
                    <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-800/50"><IconScan /></div>
                    Скан документа
                    <input type="file" className="hidden" onChange={(e) => { 
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = () => setAttachedFile({ url: reader.result as string, type: 'DOCUMENT_SCAN', name: file.name });
                        reader.readAsDataURL(file);
                      }
                      setShowAttachmentMenu(false); 
                    }} accept="image/*,.pdf" capture="environment" />
                  </label>
                  <label className="flex items-center gap-3 px-4 py-3 hover:bg-surface-50 dark:hover:bg-surface-700 rounded-xl cursor-pointer transition-colors text-sm font-medium text-surface-700 dark:text-surface-200">
                    <div className="w-8 h-8 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-100 dark:border-purple-800/50"><IconPaperclip /></div>
                    Файл
                    <input type="file" className="hidden" onChange={(e) => { handleFileAttach(e); setShowAttachmentMenu(false); }} accept=".pdf,.doc,.docx,.xls,.xlsx" />
                  </label>
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex items-end gap-2 sm:gap-3">
                 <button type="button" onClick={() => setShowAttachmentMenu(!showAttachmentMenu)} className={`p-3.5 rounded-xl cursor-pointer transition-all shadow-sm shrink-0 border ${showAttachmentMenu ? 'bg-brand-50 text-brand-600 border-brand-200 dark:bg-brand-900/30 dark:text-brand-400 dark:border-brand-800' : 'bg-surface-50 text-surface-500 border-surface-200 hover:bg-surface-100 hover:text-brand-600 dark:bg-surface-800 dark:border-surface-700 dark:hover:bg-surface-700'}`}>
                   <IconPlus />
                 </button>
                 
                 {isRecording ? (
                   <div className="flex-1 flex items-center justify-between bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl px-4 py-3 sm:py-3.5 animate-pulse">
                     <div className="flex items-center gap-3 text-red-600 dark:text-red-400 font-medium">
                       <div className="w-2.5 h-2.5 rounded-full bg-red-600 dark:bg-red-400 animate-ping" />
                       Запис... {formatTime(recordingTime)}
                     </div>
                     <button type="button" onClick={cancelRecording} className="text-red-500 hover:text-red-700 p-1 bg-red-100 dark:bg-red-900/50 rounded-lg transition-colors"><IconTrash /></button>
                   </div>
                 ) : (
                   <textarea 
                     value={inputMsg}
                     onChange={e => setInputMsg(e.target.value)}
                     onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); } }}
                     placeholder="Напишіть повідомлення..."
                     className="flex-1 min-w-0 max-h-32 bg-surface-50/50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 sm:py-3.5 text-[16px] sm:text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 resize-none custom-scrollbar text-surface-900 dark:text-white placeholder:text-surface-400 transition-all shadow-inner"
                     rows={1}
                     disabled={!!recordedAudio}
                   />
                 )}
                 
                 {inputMsg.trim() || attachedFile || recordedAudio ? (
                   <button type="submit" className="p-3.5 rounded-xl shrink-0 transition-all shadow-md bg-brand-600 hover:bg-brand-700 hover:shadow-lg hover:-translate-y-0.5 text-white">
                     <IconSend />
                   </button>
                 ) : isRecording ? (
                   <button type="button" onClick={stopRecording} className="p-3.5 rounded-xl shrink-0 transition-all shadow-md bg-red-600 hover:bg-red-700 hover:shadow-lg hover:-translate-y-0.5 text-white">
                     <IconStop />
                   </button>
                 ) : (
                   <button type="button" onClick={startRecording} className="p-3.5 rounded-xl shrink-0 transition-all shadow-sm bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-500 hover:text-brand-600 hover:bg-brand-50 hover:border-brand-200 dark:hover:bg-brand-900/30 dark:hover:border-brand-800">
                     <IconMicrophone />
                   </button>
                 )}
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center opacity-50 select-none">
            <div className="w-32 h-32 text-surface-300 dark:text-surface-700 mb-4"><svg fill="currentColor" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.2L4 17.2V4h16v12z"/></svg></div>
            <p className="text-xl font-black uppercase tracking-widest text-surface-400">Оберіть чат для початку</p>
          </div>
        )}
      </div>

      {/* GROUP MANAGE MODAL */}
      {showGroupModal && (
        <div className="fixed inset-0 bg-surface-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="premium-card shadow-2xl w-full max-w-md flex flex-col overflow-hidden max-h-[85vh] animate-fade-in-up">
             <div className="p-5 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50 shrink-0">
               <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">{editGroup ? 'Управління групою' : 'Нова група'}</h3>
               <button onClick={() => setShowGroupModal(false)} className="text-surface-400 hover:text-red-500"><IconX /></button>
             </div>
             
             <form onSubmit={handleSaveGroup} className="p-6 space-y-5 overflow-y-auto flex-1 custom-scrollbar">
               <div>
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-1 block">Назва групи *</label>
                 <input 
                   required 
                   value={groupName} 
                   onChange={e => setGroupName(e.target.value)} 
                   placeholder="Напр: Skoda Нічна Зміна"
                   className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-[16px] sm:text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" 
                 />
               </div>
               
               <div>
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-3 block">Учасники ({groupParticipants.length})</label>
                 <div className="space-y-2 border border-surface-100 dark:border-surface-800 rounded-xl p-2 bg-surface-50/50 dark:bg-surface-950/50">
                    {users.filter(u => {
                      if (user.role !== 'COORDINATOR') return true;
                      const myFactoryIds = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id)).map(f => f.id);
                      return u.role === 'OWNER' || u.role === 'COORDINATOR' || (u.role === 'WORKER' && u.factoryId && myFactoryIds.includes(u.factoryId));
                    }).map(u => {
                      const isSelected = groupParticipants.includes(u.id);
                      const isMe = u.id === user.id;
                      return (
                        <label key={u.id} className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${isSelected ? 'bg-brand-50 border-brand-200 dark:bg-brand-900/30 dark:border-brand-800' : 'bg-white border-surface-200 dark:bg-surface-900 dark:border-surface-700 hover:border-brand-300'} ${isMe ? 'opacity-50 cursor-not-allowed' : ''}`}>
                          <div className="flex items-center gap-3">
                             <input type="checkbox" checked={isSelected} onChange={() => toggleParticipant(u.id)} disabled={isMe} className="w-4 h-4 text-brand-600 rounded border-surface-300 focus:ring-brand-500" />
                             <div>
                               <div className="text-sm font-bold text-surface-900 dark:text-white">{u.name} {isMe && '(Ви)'}</div>
                               <div className="text-[10px] font-black uppercase tracking-widest text-surface-500">{u.role}</div>
                             </div>
                          </div>
                        </label>
                      )
                    })}
                 </div>
               </div>
             </form>
             
             <div className="p-5 border-t border-surface-100 dark:border-surface-800 bg-surface-50 dark:bg-surface-950/50 shrink-0 flex justify-end gap-3">
               <button onClick={() => setShowGroupModal(false)} className="px-4 py-2 text-xs font-black uppercase tracking-widest text-surface-500 hover:text-surface-800 transition-colors">Скасувати</button>
               <button onClick={handleSaveGroup} className="bg-brand-600 text-white text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl shadow-lg hover:bg-brand-700 active:scale-95 transition-all">Зберегти групу</button>
             </div>
          </div>
        </div>
      )}

      {showContactsModal && (
        <ChatContactsModal
          user={user}
          users={users}
          factories={factories}
          onClose={() => setShowContactsModal(false)}
          onSelectContact={id => setSelectedThreadId(id)}
        />
      )}

      {viewingAttachment && (
        <FileViewerModal
          file={viewingAttachment}
          files={viewingAttachment.type === 'image' ? currentMessages.filter(m => m.attachmentType === 'IMAGE' || m.messageType === 'image' || m.messageType === 'document_scan').map(m => ({
            url: m.attachmentUrl || m.fileUrl || '',
            type: 'image',
            name: m.fileName || 'Зображення'
          })) : [viewingAttachment]}
          initialIndex={viewingAttachment.type === 'image' ? Math.max(0, currentMessages.filter(m => m.attachmentType === 'IMAGE' || m.messageType === 'image' || m.messageType === 'document_scan').findIndex(m => (m.attachmentUrl || m.fileUrl) === viewingAttachment.url)) : 0}
          onClose={() => setViewingAttachment(null)}
        />
      )}
    </div>
  );
};

export default ChatsPage;