import React, { useCallback, MutableRefObject } from 'react';
import { toast } from 'sonner';
import { StoreState } from './types';
import { 
  WorkerNote, WorkerGeneratedDocument, WorkerRequest, WorkerDocument, User, AppNotification 
} from '../../types';
import { supabase } from '../../src/lib/supabase';
import {
  mapWorkerGeneratedDocumentRow,
  toWorkerGeneratedDocumentInsert,
  toWorkerGeneratedDocumentUpdatePatch,
} from '../../utils/workerGeneratedDocumentDb';

export const useWorkerActions = (
  setState: React.Dispatch<React.SetStateAction<StoreState>>,
  stateRef: MutableRefObject<StoreState>,
  addAuditLog: (action: string, entity: string, details: string) => void,
  addNotification: (notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void,
  currentUser: User | null
) => {
  function newUuidLike(prefix: string) {
    try {
      if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
    } catch {
      // ignore
    }
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  const addWorkerNote = useCallback((note: Omit<WorkerNote, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newNote: WorkerNote = {
      ...note,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    addNotification({
      userId: 'all',
      title: 'Нова нотатка',
      message: `Додано нотатку до профілю працівника`,
      type: 'INFO',
      linkTo: '#worker-' + note.workerId
    });
    
    setState(prev => ({ ...prev, workerNotes: [newNote, ...prev.workerNotes] }));

    void (async () => {
      const { error } = await supabase.from('worker_notes').insert(newNote as any);
      if (error) toast.error(error.message || 'Не вдалося зберегти нотатку працівника');
    })();
  }, [setState, addNotification]);

  const updateWorkerNote = useCallback((id: string, data: Partial<WorkerNote>) => {
    setState(prev => ({
      ...prev,
      workerNotes: prev.workerNotes.map(n => n.id === id ? { ...n, ...data, updatedAt: new Date().toISOString() } : n)
    }));

    void (async () => {
      const patch = { ...data, updatedAt: new Date().toISOString() };
      const { error } = await supabase.from('worker_notes').update(patch as any).eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося оновити нотатку працівника');
    })();
  }, [setState]);

  const deleteWorkerNote = useCallback((id: string) => {
    setState(prev => ({ ...prev, workerNotes: prev.workerNotes.filter(n => n.id !== id) }));

    void (async () => {
      const { error } = await supabase.from('worker_notes').delete().eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося видалити нотатку працівника');
    })();
  }, [setState]);

  const addWorkerGeneratedDocument = useCallback(
    async (doc: Omit<WorkerGeneratedDocument, 'id' | 'generatedAt'>): Promise<WorkerGeneratedDocument> => {
      const insertPayload = toWorkerGeneratedDocumentInsert(doc);
      const { data: row, error } = await supabase
        .from('worker_generated_documents')
        .insert(insertPayload)
        .select('*')
        .single();
      if (error) {
        const m = error.message || 'Не вдалося зберегти згенерований документ';
        if (/row-level security|RLS|42501|permission denied/i.test(m)) {
          throw new Error(`${m}\n\nПеревірте права доступу (RLS) до worker_generated_documents.`);
        }
        throw new Error(m);
      }
      const mapped = mapWorkerGeneratedDocumentRow(row as Record<string, unknown>);
      setState((prev) => ({
        ...prev,
        workerGeneratedDocuments: [mapped, ...prev.workerGeneratedDocuments.filter((d) => d.id !== mapped.id)],
      }));
      return mapped;
    },
    [setState]
  );

  const updateWorkerGeneratedDocument = useCallback(
    async (id: string, data: Partial<WorkerGeneratedDocument>) => {
      const dbPatch = toWorkerGeneratedDocumentUpdatePatch(data);
      if (Object.keys(dbPatch).length > 0) {
        const { error } = await supabase.from('worker_generated_documents').update(dbPatch).eq('id', id);
        if (error) {
          console.warn('[supabase] worker_generated_documents update:', error.message);
        }
      }
      setState((prev) => ({
        ...prev,
        workerGeneratedDocuments: prev.workerGeneratedDocuments.map((d) => (d.id === id ? { ...d, ...data } : d)),
      }));
    },
    [setState]
  );

  const deleteWorkerGeneratedDocument = useCallback(async (id: string) => {
    const { error } = await supabase.from('worker_generated_documents').delete().eq('id', id);
    if (error) {
      console.warn('[supabase] worker_generated_documents delete:', error.message);
      throw new Error(error.message || 'Не вдалося видалити документ');
    }
    setState((prev) => ({
      ...prev,
      workerGeneratedDocuments: prev.workerGeneratedDocuments.filter((d) => d.id !== id),
    }));
  }, [setState]);

  const addWorkerRequest = useCallback((req: Omit<WorkerRequest, 'id' | 'status' | 'createdAt'>) => {
    const current = stateRef.current;
    const worker = current.users.find(u => u.id === req.workerId);
    
    const id = newUuidLike('wr');
    const newReq: WorkerRequest = {
      ...req,
      id,
      status: 'NEW',
      createdAt: new Date().toISOString()
    };

    if (worker?.coordinatorId) {
      addNotification({
        userId: worker.coordinatorId,
        title: 'Нова заявка',
        message: `${worker.name}: ${req.type}`,
        type: 'INFO',
        linkTo: 'REQUESTS'
      });
    }
    const owners = current.users.filter(u => u.role === 'OWNER');
    owners.forEach(o => {
       addNotification({
        userId: o.id,
        title: 'Нова заявка',
        message: `${worker?.name}: ${req.type}`,
        type: 'INFO',
        linkTo: 'REQUESTS'
      });
    });

    setState(prev => ({ ...prev, workerRequests: [newReq, ...prev.workerRequests] }));
    void (async () => {
      const { error } = await supabase.from('worker_requests').insert({
        id,
        workerId: req.workerId,
        type: req.type,
        status: 'NEW',
        title: (req as any).title ?? null,
        body: (req as any).body ?? null,
        priority: (req as any).priority ?? null,
        dateFrom: (req as any).dateFrom ?? null,
        dateTo: (req as any).dateTo ?? null,
        reason: (req as any).reason ?? null,
        preferredHousing: (req as any).preferredHousing ?? null,
        currentPosition: (req as any).currentPosition ?? null,
        desiredPosition: (req as any).desiredPosition ?? null,
        attachmentUrl: (req as any).attachmentUrl ?? null,
        attachments: (req as any).attachments ?? null,
        coordinatorComment: (req as any).coordinatorComment ?? null,
      });
      if (error) {
        setState(prev => ({ ...prev, workerRequests: prev.workerRequests.filter(r => r.id !== id) }));
        toast.error(error.message || 'Не вдалося зберегти заявку в Supabase');
        return;
      }
      addAuditLog('CREATE', 'Заявки', `Нова заявка: ${req.type} від ${worker?.name}`);
    })();
  }, [setState, stateRef, addAuditLog, addNotification]);

  const updateWorkerRequest = useCallback((id: string, data: Partial<WorkerRequest>) => {
    const current = stateRef.current;
    const req = current.workerRequests.find(r => r.id === id);
    if (!req) return;
    
    if (data.status && data.status !== req.status) {
       addNotification({
         userId: req.workerId,
         title: 'Оновлення заявки',
         message: `Ваша заявка ${req.type} змінила статус на ${data.status}`,
         type: data.status === 'APPROVED' ? 'SUCCESS' : data.status === 'REJECTED' ? 'ERROR' : 'INFO',
         linkTo: 'REQUESTS'
       });
       addAuditLog('STATUS CHANGE', 'Заявки', `Статус змінено: ${req.type} -> ${data.status}`);
    }

    setState(prev => ({
      ...prev,
      workerRequests: prev.workerRequests.map(r => r.id === id ? { ...r, ...data, updatedAt: new Date().toISOString() } : r)
    }));
    void (async () => {
      const patch: Record<string, unknown> = {};
      (['status','title','body','priority','dateFrom','dateTo','reason','preferredHousing','currentPosition','desiredPosition','attachmentUrl','attachments','coordinatorComment'] as const).forEach((k) => {
        if ((data as any)[k] !== undefined) patch[k] = (data as any)[k];
      });
      if (Object.keys(patch).length === 0) return;
      patch.updatedAt = new Date().toISOString();
      const { error } = await supabase.from('worker_requests').update(patch).eq('id', id);
      if (error) console.warn('[supabase] worker_requests update:', error.message);
    })();
  }, [setState, stateRef, addAuditLog, addNotification]);

  const addDocument = useCallback((doc: Omit<WorkerDocument, 'id' | 'status' | 'uploadDate'>) => {
    const imageFile = (doc as any)?.imageFile as File | undefined;
    const contentType = imageFile?.type || undefined;
    const newDoc: WorkerDocument = {
      ...doc,
      id: crypto.randomUUID(),
      status: 'UPLOADED',
      uploadDate: new Date().toISOString()
    };
    
    addAuditLog('UPLOAD', 'Документи', `Завантажено документ: ${doc.type}`);
    
    setState(prev => ({ ...prev, documents: [newDoc, ...prev.documents] }));

    void (async () => {
      let imageUrl = (newDoc as any)?.imageUrl ?? null;
      if (imageFile) {
        const bucket = 'worker-documents';
        const ext = (imageFile.name?.split('.').pop() || '').toLowerCase();
        const safeExt = ext && ext.length <= 8 ? `.${ext}` : '';
        const path = `${newDoc.workerId}/${newDoc.id}${safeExt}`;
        const up = await supabase.storage.from(bucket).upload(path, imageFile, {
          upsert: true,
          contentType,
        } as any);
        if (up.error) {
          setState(prev => ({ ...prev, documents: prev.documents.filter(d => d.id !== newDoc.id) }));
          toast.error(up.error.message || 'Не вдалося завантажити файл документа');
          return;
        }
        // Store storage pointer; will be resolved to signed URL on fetch.
        imageUrl = `storage://${bucket}/${path}`;
        setState(prev => ({
          ...prev,
          documents: prev.documents.map(d => (d.id === newDoc.id ? ({ ...d, imageUrl } as any) : d)),
        }));
      }

      const { error } = await supabase.from('worker_documents').insert({
        ...newDoc,
        imageUrl,
        reviewedAt: null,
        reviewedBy: null,
      } as any);
      if (error) {
        setState(prev => ({ ...prev, documents: prev.documents.filter(d => d.id !== newDoc.id) }));
        toast.error(error.message || 'Не вдалося зберегти документ');
      }
    })();

    setTimeout(() => {
       const extracted = { number: `DOC${Date.now()}`, expiry: '2030-01-01' };
       setState(prev => ({
         ...prev,
         documents: prev.documents.map(d => d.id === newDoc.id ? { 
           ...d, 
           status: 'OCR_DONE', 
           extractedFieldsJson: JSON.stringify(extracted) 
         } : d)
       }));

       void (async () => {
         const { error } = await supabase
           .from('worker_documents')
           .update({ status: 'OCR_DONE', extractedFieldsJson: JSON.stringify(extracted) } as any)
           .eq('id', newDoc.id);
         if (error) console.warn('[supabase] worker_documents update:', error.message);
       })();
       
       const current = stateRef.current;
       const worker = current.users.find(u => u.id === doc.workerId);
       
       addNotification({
         userId: 'all',
         title: 'Новий документ',
         message: `${worker?.name || 'Працівник'} завантажив ${doc.type}`,
         type: 'INFO',
         linkTo: 'DOCUMENTS'
       });
       
       if (worker?.coordinatorId) {
         addNotification({
           userId: worker.coordinatorId,
           title: 'Новий документ',
           message: `${worker.name} завантажив ${doc.type}`,
           type: 'INFO',
           linkTo: 'DOCUMENTS'
         });
       }
    }, 2000);
  }, [setState, stateRef, addAuditLog, addNotification]);

  const updateDocument = useCallback((id: string, data: Partial<WorkerDocument>) => {
    const current = stateRef.current;
    const doc = current.documents.find(d => d.id === id);
    if (!doc) return;

    if (data.status === 'APPROVED' && doc.status !== 'APPROVED') {
       const worker = current.users.find(u => u.id === doc.workerId);
       if (worker) {
          addAuditLog('SYSTEM', 'Документи', `Дані з документу ${doc.type} перенесено в профіль ${worker.name}`);
          addNotification({
            userId: doc.workerId,
            title: 'Документ прийнято',
            message: `Ваш документ ${doc.type} перевірено та схвалено.`,
            type: 'SUCCESS',
            linkTo: 'DOCUMENTS'
          });
       }
    } else if (data.status === 'NEEDS_FIX' || data.status === 'EXPIRED') {
       addNotification({
            userId: doc.workerId,
            title: 'Проблема з документом',
            message: `Ваш документ ${doc.type} ${data.status === 'EXPIRED' ? 'протерміновано' : 'потребує виправлення'}.`,
            type: 'ERROR',
            linkTo: 'DOCUMENTS'
       });
       
       addNotification({
         userId: 'all',
         title: 'Проблема з документом',
         message: `Документ ${doc.type} працівника потребує уваги.`,
         type: 'WARNING',
         linkTo: 'DOCUMENTS'
       });
    }

    setState(prev => ({
      ...prev,
      documents: prev.documents.map(d => d.id === id ? { ...d, ...data, reviewedAt: new Date().toISOString(), reviewedBy: currentUser?.id } : d)
    }));

    void (async () => {
      const patch: Record<string, unknown> = {};
      (['type','status','expiryDate','number','imageUrl','extractedFieldsJson','reviewedAt','reviewedBy'] as const).forEach((k) => {
        if ((data as any)[k] !== undefined) patch[k] = (data as any)[k];
      });
      patch.reviewedAt = new Date().toISOString();
      patch.reviewedBy = currentUser?.id ?? null;
      const { error } = await supabase.from('worker_documents').update(patch as any).eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося оновити документ');
    })();
  }, [setState, stateRef, addAuditLog, addNotification, currentUser]);

  const deleteDocument = useCallback((id: string) => {
    const current = stateRef.current;
    const doc = current.documents.find(d => d.id === id);
    if (!doc) return;
    const worker = current.users.find(u => u.id === doc.workerId);
    addAuditLog('DELETE', 'Документи', `Видалено документ: ${doc.type}\nПрацівник: ${worker?.name || doc.workerId}`);
    setState(prev => ({ ...prev, documents: prev.documents.filter(d => d.id !== id) }));

    void (async () => {
      const { error } = await supabase.from('worker_documents').delete().eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося видалити документ');
    })();
  }, [setState, stateRef, addAuditLog]);

  const approveVerification = useCallback((workerId: string) => {
    addAuditLog('STATUS CHANGE', 'Доступи', `Worker Verified\nID: ${workerId}`);
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === workerId ? { ...u, verificationStatus: 'VERIFIED', fixFields: [], fixComment: '' } : u)
    }));
    addNotification({ userId: workerId, title: 'Дані підтверджено', message: 'Координатор підтвердив ваші дані. Все вірно.', type: 'SUCCESS' });
  }, [setState, addAuditLog, addNotification]);

  const rejectVerification = useCallback((workerId: string, fields: string[], comment: string) => {
    addAuditLog('STATUS CHANGE', 'Доступи', `Worker Need Fix\nID: ${workerId}`);
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === workerId ? { ...u, verificationStatus: 'NEED_FIX', fixFields: fields, fixComment: comment } : u)
    }));
    addNotification({ userId: workerId, title: 'Потрібно виправити дані', message: `Поля: ${fields.join(', ')}. Коментар: ${comment}`, type: 'ERROR' });
  }, [setState, addAuditLog, addNotification]);

  const submitFixes = useCallback((workerId: string, updates: Partial<User>) => {
    addAuditLog('EDIT', 'Працівники', `Worker Submitted Fixes\nID: ${workerId}`);
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === workerId ? { ...u, ...updates, verificationStatus: 'PENDING' } : u)
    }));
  }, [setState, addAuditLog]);

  return {
    addWorkerNote,
    updateWorkerNote,
    deleteWorkerNote,
    addWorkerGeneratedDocument,
    updateWorkerGeneratedDocument,
    deleteWorkerGeneratedDocument,
    addWorkerRequest,
    updateWorkerRequest,
    addDocument,
    updateDocument,
    deleteDocument,
    approveVerification,
    rejectVerification,
    submitFixes
  };
};
