import React, { useCallback, MutableRefObject } from 'react';
import { supabase } from '../../src/lib/supabase';
import { StoreState } from './types';
import { Factory, Task, ShiftSchedule, AppNotification, User } from '../../types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(id: string) {
  return UUID_RE.test(id);
}

function factoryToInsertPayload(factory: Omit<Factory, 'id'>) {
  return {
    name: factory.name,
    location: factory.location ?? null,
    status: factory.status ?? 'DRAFT',
    marginPercent: factory.marginPercent ?? null,
    commercialTerms: factory.commercialTerms ?? null,
    contacts: factory.contacts ?? [],
    churnRate: factory.churnRate ?? null,
    avgHours: factory.avgHours ?? null,
    hourlyRateAgency: factory.hourlyRateAgency ?? null,
    positions: factory.positions ?? [],
    positionsList: factory.positionsList ?? [],
    factoryModelConfig: factory.factoryModelConfig ?? null,
    agencyModelConfig: factory.agencyModelConfig ?? null,
    coordinatorId: factory.coordinatorId ?? null,
    coordinatorIds: factory.coordinatorIds ?? [],
    baseRate: factory.baseRate ?? null,
    rates: factory.rates ?? [],
    assignedHousingIds: factory.assignedHousingIds ?? [],
  };
}

function partialFactoryToDb(data: Partial<Factory>): Record<string, unknown> {
  const db: Record<string, unknown> = {};
  const keys: (keyof Factory)[] = [
    'name',
    'location',
    'status',
    'marginPercent',
    'commercialTerms',
    'contacts',
    'churnRate',
    'avgHours',
    'hourlyRateAgency',
    'positions',
    'positionsList',
    'factoryModelConfig',
    'agencyModelConfig',
    'coordinatorId',
    'coordinatorIds',
    'baseRate',
    'rates',
    'assignedHousingIds',
  ];
  for (const k of keys) {
    if (data[k] !== undefined) db[k] = data[k];
  }
  return db;
}

export const useFactoryActions = (
  setState: React.Dispatch<React.SetStateAction<StoreState>>,
  stateRef: MutableRefObject<StoreState>,
  addAuditLog: (action: string, entity: string, details: string) => void,
  addNotification: (notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void,
  currentUser: User | null
) => {
  const addDraftFactory = useCallback(
    async (factory: Omit<Factory, 'id'>) => {
      let merged: Omit<Factory, 'id'> = { ...factory };
      if (currentUser?.role === 'COORDINATOR' && currentUser.id) {
        const cids = new Set([...(merged.coordinatorIds || []), currentUser.id]);
        merged = {
          ...merged,
          coordinatorId: merged.coordinatorId || currentUser.id,
          coordinatorIds: Array.from(cids),
        };
      }
      const row = factoryToInsertPayload(merged);

      let { data: authWrap } = await supabase.auth.getSession();
      if (!authWrap.session) {
        const { data: refreshed } = await supabase.auth.refreshSession();
        authWrap = { session: refreshed.session };
      }
      if (!authWrap.session?.user?.id) {
        try {
          localStorage.setItem(
            'debug_e03451',
            JSON.stringify({ t: Date.now(), hypothesisId: 'H1', noSession: true })
          );
        } catch {
          /* ignore */
        }
        return {
          ok: false as const,
          error:
            'Немає активної сесії Supabase (JWT). Вийдіть і увійдіть знову, потім збережіть завод.',
        };
      }

      const { data: dbProfile, error: dbProfileErr } = await supabase
        .from('users')
        .select('role')
        .eq('id', authWrap.session.user.id)
        .single();

      // #region agent log
      {
        const sess = authWrap;
        const payload = {
          sessionId: 'e03451',
          runId: 'post-fix',
          hypothesisId: 'H1-H6',
          location: 'useFactoryActions.ts:addDraftFactory',
          message: 'before factories insert',
          data: {
            hasSession: !!sess.session,
            authUidPrefix: sess.session?.user?.id?.slice(0, 8) ?? null,
            dbRole: (dbProfile as { role?: string } | null)?.role ?? null,
            dbProfileErr: dbProfileErr?.message ? String(dbProfileErr.message).slice(0, 120) : null,
            currentRole: currentUser?.role ?? null,
            currentIdPrefix: currentUser?.id?.slice(0, 8) ?? null,
            mergedHadCoordMerge: currentUser?.role === 'COORDINATOR' && !!currentUser.id,
            rowHasCoordinatorId: !!row.coordinatorId,
            coordinatorIdsLen: Array.isArray(row.coordinatorIds) ? row.coordinatorIds.length : -1,
            status: row.status,
            nameLen: (row.name || '').length,
          },
          timestamp: Date.now(),
        };
        try {
          localStorage.setItem('debug_e03451', JSON.stringify(payload));
        } catch {
          /* ignore */
        }
        fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
          body: JSON.stringify(payload),
        }).catch(() => {});
      }
      // #endregion
      try {
        const { data, error } = await supabase.from('factories').insert([row]).select().single();
        if (error) throw error;
        const inserted: Factory = { ...(data as Factory) };
        addAuditLog('CREATE', 'Заводи', `Додано чернетку заводу\n${factory.name}`);
        setState(prev => ({
          ...prev,
          factories: [inserted, ...prev.factories],
        }));
        return { ok: true as const };
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : err && typeof err === 'object' && 'message' in err && (err as { message?: string }).message
              ? String((err as { message: string }).message)
              : JSON.stringify(err);
        // #region agent log
        {
          const e = err as { code?: string; details?: string; hint?: string };
          const errPayload = {
            sessionId: 'e03451',
            runId: 'post-fix',
            hypothesisId: 'H-err',
            location: 'useFactoryActions.ts:addDraftFactory',
            message: 'factories insert error',
            data: {
              errMsg: typeof msg === 'string' ? msg.slice(0, 280) : String(msg),
              code: e.code ?? null,
              details: e.details ? String(e.details).slice(0, 120) : null,
            },
            timestamp: Date.now(),
          };
          try {
            localStorage.setItem('debug_e03451_err', JSON.stringify(errPayload));
          } catch {
            /* ignore */
          }
          fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
            body: JSON.stringify(errPayload),
          }).catch(() => {});
        }
        // #endregion
        console.error('Supabase insert factory error:', err);
        addAuditLog('CREATE', 'Заводи', `Помилка збереження заводу в БД\n${factory.name}`);
        return {
          ok: false as const,
          error: msg.includes('Supabase not configured')
            ? 'Supabase не налаштовано: задайте VITE_SUPABASE_URL та VITE_SUPABASE_ANON_KEY у .env'
            : `${msg}. Перевірте RLS, політики INSERT для role authenticated і таблицю factories.`,
        };
      }
    },
    [setState, addAuditLog, currentUser?.id, currentUser?.role]
  );

  const updateFactory = useCallback(
    async (id: string, data: Partial<Factory>) => {
      addAuditLog('EDIT', 'Заводи', `Оновлено завод\nID: ${id}`);
      try {
        if (isUuid(id)) {
          const dbUpdate = partialFactoryToDb(data);
          if (Object.keys(dbUpdate).length > 0) {
            const { error } = await supabase.from('factories').update(dbUpdate).eq('id', id);
            if (error) console.error('Supabase update factory error:', error);
          }
        }
      } catch (err) {
        console.error('Unexpected error updating factory:', err);
      }
      setState(prev => ({
        ...prev,
        factories: prev.factories.map(f => (f.id === id ? { ...f, ...data } : f)),
      }));
    },
    [setState, addAuditLog]
  );

  const deleteFactory = useCallback(
    async (id: string) => {
      addAuditLog('DELETE', 'Заводи', `Видалено завод\nID: ${id}`);
      try {
        if (isUuid(id)) {
          const { error } = await supabase.from('factories').delete().eq('id', id);
          if (error) console.error('Supabase delete factory error:', error);
        }
      } catch (err) {
        console.error('Unexpected error deleting factory:', err);
      }
      setState(prev => ({
        ...prev,
        factories: prev.factories.filter(f => f.id !== id),
      }));
    },
    [setState, addAuditLog]
  );

  const addTask = useCallback((task: Omit<Task, 'id' | 'createdAt'>) => {
    addAuditLog('CREATE', 'Завдання', `Додано завдання\n${task.title}`);
    setState(prev => ({
      ...prev,
      tasks: [{ ...task, id: `t${Date.now()}`, createdAt: new Date().toISOString() }, ...prev.tasks],
    }));
  }, [setState, addAuditLog]);

  const updateTask = useCallback((id: string, data: Partial<Task>) => {
    addAuditLog('EDIT', 'Завдання', `Оновлено завдання\nID: ${id}`);
    setState(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => (t.id === id ? { ...t, ...data } : t)),
    }));
  }, [setState, addAuditLog]);

  const deleteTask = useCallback((id: string) => {
    addAuditLog('DELETE', 'Завдання', `Видалено завдання\nID: ${id}`);
    setState(prev => ({
      ...prev,
      tasks: prev.tasks.filter(t => t.id !== id),
    }));
  }, [setState, addAuditLog]);

  const addShiftSchedule = useCallback((schedule: Omit<ShiftSchedule, 'id' | 'createdAt'>) => {
    addAuditLog('CREATE', 'Графіки', `Додано графік\n${schedule.name}`);
    setState(prev => ({
      ...prev,
      shiftSchedules: [{ ...schedule, id: `sch${Date.now()}`, createdAt: new Date().toISOString() }, ...prev.shiftSchedules],
    }));
  }, [setState, addAuditLog]);

  const updateShiftSchedule = useCallback((id: string, data: Partial<ShiftSchedule>) => {
    addAuditLog('EDIT', 'Графіки', `Оновлено графік\nID: ${id}`);
    setState(prev => ({
      ...prev,
      shiftSchedules: prev.shiftSchedules.map(s => (s.id === id ? { ...s, ...data } : s)),
    }));
  }, [setState, addAuditLog]);

  const deleteShiftSchedule = useCallback((id: string) => {
    addAuditLog('DELETE', 'Графіки', `Видалено графік\nID: ${id}`);
    setState(prev => ({
      ...prev,
      shiftSchedules: prev.shiftSchedules.filter(s => s.id !== id),
    }));
  }, [setState, addAuditLog]);

  const updateWorkerShiftAccess = useCallback(
    (workerId: string, factoryId: string, allowedShiftIds: string[]) => {
      addAuditLog('EDIT', 'Доступ до графіків', `Оновлено доступ для працівника\nID: ${workerId}`);
      setState(prev => {
        const existing = prev.workerShiftAccesses.find(a => a.workerId === workerId && a.factoryId === factoryId);
        if (existing) {
          return {
            ...prev,
            workerShiftAccesses: prev.workerShiftAccesses.map(a =>
              a.workerId === workerId && a.factoryId === factoryId
                ? { ...a, allowedShiftIds, updatedAt: new Date().toISOString() }
                : a
            ),
          };
        }
        return {
          ...prev,
          workerShiftAccesses: [
            ...prev.workerShiftAccesses,
            {
              id: `wsa${Date.now()}`,
              workerId,
              factoryId,
              allowedShiftIds,
              updatedAt: new Date().toISOString(),
            },
          ],
        };
      });

      addNotification({
        userId: workerId,
        title: 'Доступ до графіків',
        message: `Вам відкрито доступ до нових графіків змін.`,
        type: 'INFO',
        linkTo: 'DASHBOARD',
      });
    },
    [setState, addAuditLog, addNotification]
  );

  const selectWorkerShift = useCallback(
    (workerId: string, shiftId: string) => {
      addAuditLog('STATUS CHANGE', 'Вибір графіка', `Працівник вибрав графік\nID: ${shiftId}`);
      setState(prev => ({
        ...prev,
        workerShiftAccesses: prev.workerShiftAccesses.map(a =>
          a.workerId === workerId
            ? { ...a, selectedShiftId: shiftId, selectionStatus: 'PENDING', updatedAt: new Date().toISOString() }
            : a
        ),
      }));

      const current = stateRef.current;
      const worker = current.users.find(u => u.id === workerId);
      if (worker?.coordinatorId) {
        addNotification({
          userId: worker.coordinatorId,
          title: 'Вибір графіка',
          message: `${worker.name} вибрав графік змін.`,
          type: 'INFO',
          linkTo: 'WORKERS',
        });
      }
    },
    [setState, stateRef, addAuditLog, addNotification]
  );

  const updateWorkerShiftStatus = useCallback(
    (workerId: string, status: 'PENDING' | 'APPROVED' | 'REJECTED') => {
      addAuditLog('STATUS CHANGE', 'Статус графіка', `Оновлено статус графіка працівника\nID: ${workerId}`);
      setState(prev => ({
        ...prev,
        workerShiftAccesses: prev.workerShiftAccesses.map(a =>
          a.workerId === workerId
            ? { ...a, selectionStatus: status, updatedAt: new Date().toISOString() }
            : a
        ),
      }));

      addNotification({
        userId: workerId,
        title: 'Графік змін',
        message: `Ваш графік змін ${status === 'APPROVED' ? 'погоджено' : status === 'REJECTED' ? 'відхилено' : 'на розгляді'}.`,
        type: status === 'APPROVED' ? 'SUCCESS' : status === 'REJECTED' ? 'ERROR' : 'INFO',
        linkTo: 'DASHBOARD',
      });
    },
    [setState, addAuditLog, addNotification]
  );

  return {
    addDraftFactory,
    updateFactory,
    deleteFactory,
    addTask,
    updateTask,
    deleteTask,
    addShiftSchedule,
    updateShiftSchedule,
    deleteShiftSchedule,
    updateWorkerShiftAccess,
    selectWorkerShift,
    updateWorkerShiftStatus,
  };
};
