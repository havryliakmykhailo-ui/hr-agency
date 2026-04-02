import React, { useCallback } from 'react';
import { StoreState } from './types';
import { BlacklistEntry, QnA, AILog, Broadcast, AppNotification, Note, SystemRequest } from '../../types';
import { geminiOcr } from '../../utils/ocrClient';
import { supabase } from '../../src/lib/supabase';
import { toast } from 'sonner';

export const useOtherActions = (
  setState: React.Dispatch<React.SetStateAction<StoreState>>,
  addAuditLog: (action: string, entity: string, details: string) => void,
  addNotification: (notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void
) => {
  const approveLeave = useCallback((id: string) => {
    addAuditLog('STATUS CHANGE', 'Звільнення', `Схвалено звільнення\nID: ${id}`);
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === id ? { ...u, leaveStatus: 'APPROVED' as const, status: 'TERMINATED' as const } : u)
    }));
    addNotification({
      userId: id,
      title: 'Звільнення',
      message: 'Вашу заяву на звільнення схвалено.',
      type: 'SUCCESS',
      linkTo: 'DASHBOARD'
    });
  }, [setState, addAuditLog, addNotification]);

  const rejectLeave = useCallback((id: string) => {
    addAuditLog('STATUS CHANGE', 'Звільнення', `Відхилено звільнення\nID: ${id}`);
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === id ? { ...u, leaveStatus: 'REJECTED' as const, isLeaving: false } : u)
    }));
    addNotification({
      userId: id,
      title: 'Звільнення',
      message: 'Вашу заяву на звільнення відхилено.',
      type: 'ERROR',
      linkTo: 'DASHBOARD'
    });
  }, [setState, addAuditLog, addNotification]);

  const simulateOCR = useCallback(async (file: File) => {
    const runId = `doc_${Date.now()}`;
    return await geminiOcr({
      mode: 'document',
      file,
      runId,
      prompt:
        'Extract document fields from the file. Return JSON with: fullName, number, birthDate, expiryDate. If missing, set null and list missingFields. Do not invent values.',
    });
  }, []);

  const addBlacklist = useCallback((entry: Omit<BlacklistEntry, 'id' | 'createdAt'>) => {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    addAuditLog('CREATE', 'Чорний список', `Додано запис\n${entry.name}`);
    const row: BlacklistEntry = { ...entry, id, createdAt } as any;
    setState(prev => ({ ...prev, blacklist: [row, ...prev.blacklist] }));

    void (async () => {
      const { error } = await supabase.from('blacklist').insert(row as any);
      if (error) {
        setState(prev => ({ ...prev, blacklist: prev.blacklist.filter(b => b.id !== id) }));
        toast.error(error.message || 'Не вдалося додати запис у чорний список');
      }
    })();
  }, [setState, addAuditLog]);

  const removeBlacklist = useCallback((id: string) => {
    addAuditLog('DELETE', 'Чорний список', `Видалено запис\nID: ${id}`);
    setState(prev => ({
      ...prev,
      blacklist: prev.blacklist.filter(b => b.id !== id)
    }));

    void (async () => {
      const { error } = await supabase.from('blacklist').delete().eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося видалити запис з чорного списку');
    })();
  }, [setState, addAuditLog]);

  const addQnA = useCallback((qna: Omit<QnA, 'id'>) => {
    const id = crypto.randomUUID();
    addAuditLog('CREATE', 'База знань', `Додано питання\n${qna.title}`);
    const row: QnA = { ...qna, id } as any;
    setState(prev => ({ ...prev, qna: [row, ...prev.qna] }));

    void (async () => {
      const { error } = await supabase.from('qna').insert(row as any);
      if (error) {
        setState(prev => ({ ...prev, qna: prev.qna.filter(q => q.id !== id) }));
        toast.error(error.message || 'Не вдалося додати питання');
      }
    })();
  }, [setState, addAuditLog]);

  const updateQnA = useCallback((id: string, data: Partial<QnA>) => {
    addAuditLog('EDIT', 'База знань', `Оновлено питання\nID: ${id}`);
    setState(prev => ({
      ...prev,
      qna: prev.qna.map(q => q.id === id ? { ...q, ...data } : q)
    }));

    void (async () => {
      const { error } = await supabase.from('qna').update(data as any).eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося оновити питання');
    })();
  }, [setState, addAuditLog]);

  const deleteQnA = useCallback((id: string) => {
    addAuditLog('DELETE', 'База знань', `Видалено питання\nID: ${id}`);
    setState(prev => ({
      ...prev,
      qna: prev.qna.filter(q => q.id !== id)
    }));

    void (async () => {
      const { error } = await supabase.from('qna').delete().eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося видалити питання');
    })();
  }, [setState, addAuditLog]);

  const addAILog = useCallback((log: Omit<AILog, 'id' | 'timestamp'>) => {
    const id = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    const row: AILog = { ...log, id, timestamp } as any;
    setState(prev => ({
      ...prev,
      aiLogs: [row, ...prev.aiLogs]
    }));

    void (async () => {
      const { error } = await supabase.from('ai_logs').insert(row as any);
      if (error) console.warn('[supabase] insert ai_logs failed:', error.message);
    })();
  }, [setState]);

  const updateAILogFeedback = useCallback((id: string, feedback: 'POSITIVE' | 'NEGATIVE') => {
    setState(prev => ({
      ...prev,
      aiLogs: prev.aiLogs.map(l => l.id === id ? { ...l, feedback } : l)
    }));

    void (async () => {
      const { error } = await supabase.from('ai_logs').update({ feedback } as any).eq('id', id);
      if (error) console.warn('[supabase] update ai_logs failed:', error.message);
    })();
  }, [setState]);

  const addBroadcast = useCallback((broadcast: Omit<Broadcast, 'id' | 'createdAt'>) => {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    addAuditLog('CREATE', 'Розсилки', `Створено розсилку\n${broadcast.subject || 'Без теми'}`);
    const row: Broadcast = { ...broadcast, id, createdAt } as any;
    setState(prev => ({
      ...prev,
      broadcasts: [row, ...prev.broadcasts]
    }));
    
    // In real app, this would trigger notifications for target audience
    addNotification({
      userId: 'all',
      title: broadcast.subject || 'Розсилка',
      message: broadcast.message,
      type: 'INFO',
      linkTo: 'DASHBOARD'
    });

    void (async () => {
      const { error } = await supabase.from('broadcasts').insert(row as any);
      if (error) toast.error(error.message || 'Не вдалося зберегти розсилку');
    })();
  }, [setState, addAuditLog, addNotification]);

  const addNote = useCallback((note: Omit<Note, 'id' | 'createdAt' | 'isArchived' | 'isDone' | 'isPinned'>) => {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const row: Note = { ...note, id, createdAt, isArchived: false, isDone: false, isPinned: false } as any;
    setState(prev => ({
      ...prev,
      notes: [row, ...prev.notes]
    }));

    void (async () => {
      const { error } = await supabase.from('notes').insert(row as any);
      if (error) {
        setState(prev => ({ ...prev, notes: prev.notes.filter(n => n.id !== id) }));
        toast.error(error.message || 'Не вдалося зберегти нотатку');
      }
    })();
  }, [setState]);

  const updateNote = useCallback((id: string, data: Partial<Note>) => {
    setState(prev => ({
      ...prev,
      notes: prev.notes.map(n => n.id === id ? { ...n, ...data } : n)
    }));

    void (async () => {
      const { error } = await supabase.from('notes').update(data as any).eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося оновити нотатку');
    })();
  }, [setState]);

  const deleteNote = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      notes: prev.notes.filter(n => n.id !== id)
    }));

    void (async () => {
      const { error } = await supabase.from('notes').delete().eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося видалити нотатку');
    })();
  }, [setState]);

  const addRequest = useCallback((req: Omit<SystemRequest, 'id' | 'createdAt' | 'status'>) => {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const row: SystemRequest = { ...req, id, createdAt, status: 'PENDING' } as any;
    setState(prev => ({
      ...prev,
      requests: [row, ...prev.requests]
    }));

    void (async () => {
      const { error } = await supabase.from('system_requests').insert(row as any);
      if (error) {
        setState(prev => ({ ...prev, requests: prev.requests.filter(r => r.id !== id) }));
        toast.error(error.message || 'Не вдалося створити запит');
      }
    })();
  }, [setState]);

  return {
    approveLeave,
    rejectLeave,
    simulateOCR,
    addBlacklist,
    removeBlacklist,
    addQnA,
    updateQnA,
    deleteQnA,
    addAILog,
    updateAILogFeedback,
    addBroadcast,
    addNote,
    updateNote,
    deleteNote,
    addRequest
  };
};
