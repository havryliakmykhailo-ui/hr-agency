import React, { useCallback } from 'react';
import { StoreState } from './types';
import { BlacklistEntry, QnA, AILog, Broadcast, AppNotification, Note, SystemRequest } from '../../types';
import { geminiOcr } from '../../utils/ocrClient';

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
    addAuditLog('CREATE', 'Чорний список', `Додано запис\n${entry.name}`);
    setState(prev => ({
      ...prev,
      blacklist: [{ ...entry, id: `bl${Date.now()}`, createdAt: new Date().toISOString() }, ...prev.blacklist]
    }));
  }, [setState, addAuditLog]);

  const removeBlacklist = useCallback((id: string) => {
    addAuditLog('DELETE', 'Чорний список', `Видалено запис\nID: ${id}`);
    setState(prev => ({
      ...prev,
      blacklist: prev.blacklist.filter(b => b.id !== id)
    }));
  }, [setState, addAuditLog]);

  const addQnA = useCallback((qna: Omit<QnA, 'id'>) => {
    addAuditLog('CREATE', 'База знань', `Додано питання\n${qna.title}`);
    setState(prev => ({
      ...prev,
      qna: [{ ...qna, id: `q${Date.now()}` }, ...prev.qna]
    }));
  }, [setState, addAuditLog]);

  const updateQnA = useCallback((id: string, data: Partial<QnA>) => {
    addAuditLog('EDIT', 'База знань', `Оновлено питання\nID: ${id}`);
    setState(prev => ({
      ...prev,
      qna: prev.qna.map(q => q.id === id ? { ...q, ...data } : q)
    }));
  }, [setState, addAuditLog]);

  const deleteQnA = useCallback((id: string) => {
    addAuditLog('DELETE', 'База знань', `Видалено питання\nID: ${id}`);
    setState(prev => ({
      ...prev,
      qna: prev.qna.filter(q => q.id !== id)
    }));
  }, [setState, addAuditLog]);

  const addAILog = useCallback((log: Omit<AILog, 'id' | 'timestamp'>) => {
    setState(prev => ({
      ...prev,
      aiLogs: [{ ...log, id: `ai${Date.now()}`, timestamp: new Date().toISOString() }, ...prev.aiLogs]
    }));
  }, [setState]);

  const updateAILogFeedback = useCallback((id: string, feedback: 'POSITIVE' | 'NEGATIVE') => {
    setState(prev => ({
      ...prev,
      aiLogs: prev.aiLogs.map(l => l.id === id ? { ...l, feedback } : l)
    }));
  }, [setState]);

  const addBroadcast = useCallback((broadcast: Omit<Broadcast, 'id' | 'createdAt'>) => {
    addAuditLog('CREATE', 'Розсилки', `Створено розсилку\n${broadcast.subject || 'Без теми'}`);
    setState(prev => ({
      ...prev,
      broadcasts: [{ ...broadcast, id: `br${Date.now()}`, createdAt: new Date().toISOString() }, ...prev.broadcasts]
    }));
    
    // In real app, this would trigger notifications for target audience
    addNotification({
      userId: 'all',
      title: broadcast.subject || 'Розсилка',
      message: broadcast.message,
      type: 'INFO',
      linkTo: 'DASHBOARD'
    });
  }, [setState, addAuditLog, addNotification]);

  const addNote = useCallback((note: Omit<Note, 'id' | 'createdAt' | 'isArchived' | 'isDone' | 'isPinned'>) => {
    setState(prev => ({
      ...prev,
      notes: [{ ...note, id: `n${Date.now()}`, createdAt: new Date().toISOString(), isArchived: false, isDone: false, isPinned: false }, ...prev.notes]
    }));
  }, [setState]);

  const updateNote = useCallback((id: string, data: Partial<Note>) => {
    setState(prev => ({
      ...prev,
      notes: prev.notes.map(n => n.id === id ? { ...n, ...data } : n)
    }));
  }, [setState]);

  const deleteNote = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      notes: prev.notes.filter(n => n.id !== id)
    }));
  }, [setState]);

  const addRequest = useCallback((req: Omit<SystemRequest, 'id' | 'createdAt' | 'status'>) => {
    setState(prev => ({
      ...prev,
      requests: [{ ...req, id: `r${Date.now()}`, createdAt: new Date().toISOString(), status: 'PENDING' }, ...prev.requests]
    }));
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
