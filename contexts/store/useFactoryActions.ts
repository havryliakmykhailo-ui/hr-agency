import React, { useCallback, MutableRefObject } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../src/lib/supabase';
import { StoreState } from './types';
import { Factory, Task, ShiftSchedule, AppNotification, User } from '../../types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(id: string) {
  return UUID_RE.test(id);
}

/** Рядок role з БД може мати пробіли / інший регістр — для UI; RLS у Postgres порівнює строго. */
function normalizeDbRole(role: string | null | undefined): string | null {
  if (role == null || typeof role !== 'string') return null;
  const t = role.trim().toUpperCase();
  if (t === 'OWNER' || t === 'COORDINATOR' || t === 'WORKER') return t;
  return t || null;
}

function factoryToInsertPayload(factory: Omit<Factory, 'id'>) {
  const rawCoordId = factory.coordinatorId;
  const coordId =
    typeof rawCoordId === 'string' && rawCoordId.trim() !== '' && isUuid(rawCoordId.trim())
      ? rawCoordId.trim()
      : null;
  const coordIds = (factory.coordinatorIds ?? []).filter((id): id is string => typeof id === 'string' && isUuid(id.trim()));
  const posNames =
    (factory.positionsList ?? [])
      .map(p => (typeof p.name === 'string' ? p.name.trim() : ''))
      .filter(Boolean) || [];
  const positions = posNames.length ? posNames : (factory.positions ?? []);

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
    positions,
    positionsList: factory.positionsList ?? [],
    factoryModelConfig: factory.factoryModelConfig ?? null,
    agencyModelConfig: factory.agencyModelConfig ?? null,
    coordinatorId: coordId,
    coordinatorIds: coordIds,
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

      // getUser() валідує JWT на сервері; getSession() інколи віддає застарілий стан і ламає RLS.
      const {
        data: { user: authUser },
        error: authUserErr,
      } = await supabase.auth.getUser();
      let authUid = authUser?.id ?? null;
      if (!authUid) {
        const { data: refreshed } = await supabase.auth.refreshSession();
        authUid = refreshed.session?.user?.id ?? null;
      }
      if (!authUid) {
        return {
          ok: false as const,
          error:
            authUserErr?.message ||
            'Немає активної сесії Supabase (JWT). Вийдіть і увійдіть знову, потім збережіть завод.',
        };
      }

      const { data: dbProfile, error: dbProfileErr } = await supabase
        .from('users')
        .select('role')
        .eq('id', authUid)
        .single();

      const rawRole = (dbProfile as { role?: string } | null)?.role ?? null;
      const dbRole = normalizeDbRole(rawRole);

      if (dbProfileErr || !dbRole) {
        return {
          ok: false as const,
          error:
            dbProfileErr?.message ||
            'Немає рядка в public.users для цього акаунта (або RLS блокує читання). Без профілю RLS не дозволить INSERT у factories.',
        };
      }

      // Джерело правди для RLS — public.users.role і auth.uid(), не підпис у UI.
      if (dbRole === 'COORDINATOR') {
        const cids = new Set<string>(
          [...(merged.coordinatorIds || []), authUid].filter((id): id is string => typeof id === 'string' && isUuid(id.trim()))
        );
        cids.add(authUid);
        merged = {
          ...merged,
          coordinatorId: authUid,
          coordinatorIds: Array.from(cids),
        };
      }

      if (dbRole !== 'OWNER' && dbRole !== 'COORDINATOR') {
        return {
          ok: false as const,
          error: `Роль у БД: "${rawRole ?? ''}". Створювати заводи можуть лише OWNER і COORDINATOR. Виправте поле role у public.users (без зайвих пробілів).`,
        };
      }

      const row = factoryToInsertPayload(merged);

      try {
        // 1) RPC (обходить частину нюансів); 2) прямий insert — нова політика factories_insert у БД дозволяє OWNER/COORDINATOR
        let inserted: Factory | null = null;
        const rpc = await supabase.rpc('api_insert_factory', { p_row: row });
        if (!rpc.error && rpc.data) {
          const raw = rpc.data as Factory | Factory[] | null;
          const one = Array.isArray(raw) ? raw[0] : raw;
          if (one) inserted = { ...one };
        }
        if (!inserted) {
          const ins = await supabase.from('factories').insert([row]).select().single();
          if (ins.error) throw ins.error;
          if (!ins.data) throw new Error('insert factories: порожня відповідь');
          inserted = { ...(ins.data as Factory) };
        }
        if (!inserted) throw new Error('factories: не вдалося створити рядок');
        addAuditLog('CREATE', 'Заводи', `Додано чернетку заводу\n${factory.name}`);
        setState(prev => ({
          ...prev,
          factories: [inserted, ...prev.factories],
        }));
        return { ok: true as const };
      } catch (err: unknown) {
        const e = err as { message?: string; code?: string; details?: string; hint?: string };
        const msg =
          err instanceof Error
            ? err.message
            : e.message
              ? String(e.message)
              : JSON.stringify(err);
        console.error('Supabase insert factory error:', err);
        addAuditLog('CREATE', 'Заводи', `Помилка збереження заводу в БД\n${factory.name}`);

        if (msg.includes('Supabase not configured')) {
          return {
            ok: false as const,
            error: 'Supabase не налаштовано: задайте VITE_SUPABASE_URL та VITE_SUPABASE_ANON_KEY у .env',
          };
        }

        const missingRpc =
          /api_insert_factory|function .* does not exist|Could not find the function|PGRST202/i.test(msg);
        if (missingRpc) {
          return {
            ok: false as const,
            error:
              'У проєкті Supabase немає функції public.api_insert_factory. Відкрий SQL Editor і застосуй останню міграцію з репозиторію або створи функцію вручну (див. docs/features/factories.md).',
          };
        }

        return { ok: false as const, error: msg };
      }
    },
    [setState, addAuditLog]
  );

  const updateFactory = useCallback(
    async (id: string, data: Partial<Factory>) => {
      addAuditLog('EDIT', 'Заводи', `Оновлено завод\nID: ${id}`);
      const prevRow = stateRef.current.factories.find(f => f.id === id) || null;
      try {
        if (isUuid(id)) {
          const dbUpdate = partialFactoryToDb(data);
          if (Object.keys(dbUpdate).length > 0) {
            const { error } = await supabase.from('factories').update(dbUpdate).eq('id', id);
            if (error) {
              console.error('Supabase update factory error:', error);
              if (prevRow) {
                setState(prev => ({
                  ...prev,
                  factories: prev.factories.map(f => (f.id === id ? prevRow : f)),
                }));
              }
              toast.error(error.message || 'Не вдалося зберегти зміни заводу (RLS/доступ)');
              throw error;
            }
          }
        }
      } catch (err) {
        console.error('Unexpected error updating factory:', err);
        if (prevRow) {
          setState(prev => ({
            ...prev,
            factories: prev.factories.map(f => (f.id === id ? prevRow : f)),
          }));
        }
        toast.error('Помилка при збереженні заводу');
        throw err;
      }
      setState(prev => ({
        ...prev,
        factories: prev.factories.map(f => (f.id === id ? { ...f, ...data } : f)),
      }));
    },
    [setState, stateRef, addAuditLog]
  );

  const deleteFactory = useCallback(
    async (id: string) => {
      addAuditLog('DELETE', 'Заводи', `Видалено завод\nID: ${id}`);
      const rowToRestore = stateRef.current.factories.find(f => f.id === id) || null;

      // Optimistic UI: видаляємо одразу, але якщо Supabase відмовить — відкотимо.
      setState(prev => ({
        ...prev,
        factories: prev.factories.filter(f => f.id !== id),
      }));

      try {
        if (isUuid(id)) {
          // Use DB-side cleanup to avoid FK constraint failures (keeps users, detaches payrolls).
          const { error } = await supabase.rpc('api_delete_factory', { p_factory_id: id });
          if (error) {
            console.error('Supabase delete factory error:', error);
            if (rowToRestore) {
              setState(prev => {
                const alreadyThere = prev.factories.some(f => f.id === id);
                return alreadyThere ? prev : { ...prev, factories: [...prev.factories, rowToRestore] };
              });
            }
            toast.error(error.message || 'Не вдалося видалити завод');
            return;
          }
        }
      } catch (err) {
        console.error('Unexpected error deleting factory:', err);
        if (rowToRestore) {
          setState(prev => {
            const alreadyThere = prev.factories.some(f => f.id === id);
            return alreadyThere ? prev : { ...prev, factories: [...prev.factories, rowToRestore] };
          });
        }
        toast.error('Помилка при видаленні заводу');
        return;
      }

      // Якщо id не-UUID — це локальна/legacy сутність: Supabase не чіпаємо.
    },
    [setState, stateRef, addAuditLog]
  );

  const addTask = useCallback((task: Omit<Task, 'id' | 'createdAt'>) => {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    addAuditLog('CREATE', 'Завдання', `Додано завдання\n${task.title}`);
    const row: Task = { ...task, id, createdAt } as any;
    setState(prev => ({
      ...prev,
      tasks: [row, ...prev.tasks],
    }));

    void (async () => {
      const { error } = await supabase.from('tasks').insert(row as any);
      if (error) {
        setState(prev => ({ ...prev, tasks: prev.tasks.filter(t => t.id !== id) }));
        toast.error(error.message || 'Не вдалося зберегти завдання');
      }
    })();
  }, [setState, addAuditLog]);

  const updateTask = useCallback((id: string, data: Partial<Task>) => {
    addAuditLog('EDIT', 'Завдання', `Оновлено завдання\nID: ${id}`);
    setState(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => (t.id === id ? { ...t, ...data } : t)),
    }));

    void (async () => {
      const { error } = await supabase.from('tasks').update(data as any).eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося оновити завдання');
    })();
  }, [setState, addAuditLog]);

  const deleteTask = useCallback((id: string) => {
    addAuditLog('DELETE', 'Завдання', `Видалено завдання\nID: ${id}`);
    setState(prev => ({
      ...prev,
      tasks: prev.tasks.filter(t => t.id !== id),
    }));

    void (async () => {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося видалити завдання');
    })();
  }, [setState, addAuditLog]);

  const addShiftSchedule = useCallback((schedule: Omit<ShiftSchedule, 'id' | 'createdAt'>) => {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    addAuditLog('CREATE', 'Графіки', `Додано графік\n${schedule.name}`);
    const row: ShiftSchedule = { ...schedule, id, createdAt } as any;
    setState(prev => ({
      ...prev,
      shiftSchedules: [row, ...prev.shiftSchedules],
    }));

    void (async () => {
      const { error } = await supabase.from('shift_schedules').insert(row as any);
      if (error) {
        setState(prev => ({ ...prev, shiftSchedules: prev.shiftSchedules.filter(s => s.id !== id) }));
        toast.error(error.message || 'Не вдалося зберегти графік');
      }
    })();
  }, [setState, addAuditLog]);

  const updateShiftSchedule = useCallback((id: string, data: Partial<ShiftSchedule>) => {
    addAuditLog('EDIT', 'Графіки', `Оновлено графік\nID: ${id}`);
    setState(prev => ({
      ...prev,
      shiftSchedules: prev.shiftSchedules.map(s => (s.id === id ? { ...s, ...data } : s)),
    }));

    void (async () => {
      const { error } = await supabase.from('shift_schedules').update(data as any).eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося оновити графік');
    })();
  }, [setState, addAuditLog]);

  const deleteShiftSchedule = useCallback((id: string) => {
    addAuditLog('DELETE', 'Графіки', `Видалено графік\nID: ${id}`);
    setState(prev => ({
      ...prev,
      shiftSchedules: prev.shiftSchedules.filter(s => s.id !== id),
    }));

    void (async () => {
      const { error } = await supabase.from('shift_schedules').delete().eq('id', id);
      if (error) toast.error(error.message || 'Не вдалося видалити графік');
    })();
  }, [setState, addAuditLog]);

  const updateWorkerShiftAccess = useCallback(
    (workerId: string, factoryId: string, allowedShiftIds: string[]) => {
      addAuditLog('EDIT', 'Доступ до графіків', `Оновлено доступ для працівника\nID: ${workerId}`);
      const now = new Date().toISOString();
      const existing = stateRef.current.workerShiftAccesses.find(a => a.workerId === workerId && a.factoryId === factoryId);
      const optimisticId = existing?.id ?? crypto.randomUUID();

      setState(prev => {
        const ex = prev.workerShiftAccesses.find(a => a.workerId === workerId && a.factoryId === factoryId);
        if (ex) {
          return {
            ...prev,
            workerShiftAccesses: prev.workerShiftAccesses.map(a =>
              a.workerId === workerId && a.factoryId === factoryId ? { ...a, allowedShiftIds, updatedAt: now } : a
            ),
          };
        }
        return {
          ...prev,
          workerShiftAccesses: [
            ...prev.workerShiftAccesses,
            { id: optimisticId, workerId, factoryId, allowedShiftIds, updatedAt: now } as any,
          ],
        };
      });

      void (async () => {
        if (existing) {
          const { error } = await supabase
            .from('worker_shift_access')
            .update({ allowedShiftIds, updatedAt: now } as any)
            .eq('id', existing.id);
          if (error) toast.error(error.message || 'Не вдалося оновити доступ до графіків');
          return;
        }
        const row = {
          id: optimisticId,
          workerId,
          factoryId,
          allowedShiftIds,
          selectedShiftId: null,
          selectionStatus: null,
          updatedAt: now,
        };
        const { error } = await supabase.from('worker_shift_access').insert(row as any);
        if (error) toast.error(error.message || 'Не вдалося надати доступ до графіків');
      })();

      addNotification({
        userId: workerId,
        title: 'Доступ до графіків',
        message: `Вам відкрито доступ до нових графіків змін.`,
        type: 'INFO',
        linkTo: 'DASHBOARD',
      });
    },
    [setState, addAuditLog, addNotification, stateRef]
  );

  const selectWorkerShift = useCallback(
    (workerId: string, shiftId: string) => {
      addAuditLog('STATUS CHANGE', 'Вибір графіка', `Працівник вибрав графік\nID: ${shiftId}`);
      const now = new Date().toISOString();
      setState(prev => ({
        ...prev,
        workerShiftAccesses: prev.workerShiftAccesses.map(a =>
          a.workerId === workerId
            ? { ...a, selectedShiftId: shiftId, selectionStatus: 'PENDING', updatedAt: now }
            : a
        ),
      }));

      void (async () => {
        const access = stateRef.current.workerShiftAccesses.find(a => a.workerId === workerId);
        if (!access) return;
        // WORKER can't UPDATE worker_shift_access directly in RLS, so use a safe RPC.
        if (currentUser?.role === 'WORKER') {
          const rpc = await supabase.rpc('api_worker_select_shift', { p_shift_id: shiftId } as any);
          if (rpc.error) toast.error(rpc.error.message || 'Не вдалося зберегти вибір графіка');
          return;
        }
        const { error } = await supabase
          .from('worker_shift_access')
          .update({ selectedShiftId: shiftId, selectionStatus: 'PENDING', updatedAt: now } as any)
          .eq('id', access.id);
        if (error) toast.error(error.message || 'Не вдалося зберегти вибір графіка');
      })();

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
    [setState, stateRef, addAuditLog, addNotification, currentUser?.role]
  );

  const updateWorkerShiftStatus = useCallback(
    (workerId: string, status: 'PENDING' | 'APPROVED' | 'REJECTED') => {
      addAuditLog('STATUS CHANGE', 'Статус графіка', `Оновлено статус графіка працівника\nID: ${workerId}`);
      const now = new Date().toISOString();
      setState(prev => ({
        ...prev,
        workerShiftAccesses: prev.workerShiftAccesses.map(a =>
          a.workerId === workerId
            ? { ...a, selectionStatus: status, updatedAt: now }
            : a
        ),
      }));

      void (async () => {
        const access = stateRef.current.workerShiftAccesses.find(a => a.workerId === workerId);
        if (!access) return;
        const { error } = await supabase
          .from('worker_shift_access')
          .update({ selectionStatus: status, updatedAt: now } as any)
          .eq('id', access.id);
        if (error) toast.error(error.message || 'Не вдалося оновити статус графіка');
      })();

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
