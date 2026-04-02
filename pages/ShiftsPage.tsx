import React, { useMemo, useState } from 'react';
import type { ShiftSchedule, User, WorkerShiftAccess } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconCalendar, IconSearch, IconFactory } from '../components/Icons';
import { toast } from 'sonner';

const WorkerShiftsView: React.FC<{ user: User }> = ({ user }) => {
  const { factories, shiftSchedules, workerShiftAccesses, selectWorkerShift } = useStore();

  const factory = factories.find((f) => f.id === user.factoryId);
  const access = workerShiftAccesses.find((a) => a.workerId === user.id) as WorkerShiftAccess | undefined;
  const factorySchedules = shiftSchedules
    .filter((s) => s.factoryId && s.factoryId === user.factoryId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const allowed = factorySchedules.filter((s) => (access?.allowedShiftIds || []).includes(s.id));
  const selected = allowed.find((s) => s.id === access?.selectedShiftId);

  return (
    <div className="space-y-6 animate-fade-in-up pb-12 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Мій Графік</h1>
        <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">{factory?.name || 'Робота'}</p>
      </div>

      <div className="premium-card overflow-hidden">
        <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
          <h2 className="font-black text-lg uppercase tracking-widest text-surface-900 dark:text-white">Мої доступні графіки</h2>
          <div className="w-10 h-10 bg-brand-100 text-brand-600 rounded-xl flex items-center justify-center"><IconCalendar /></div>
        </div>
        
        <div className="p-4 space-y-3">
          {!access && (
            <div className="text-center p-8 text-surface-400 font-bold border-2 border-dashed border-surface-200 rounded-2xl">
              Немає виданого доступу до графіків. Зверніться до координатора.
            </div>
          )}

          {access && allowed.length === 0 && (
            <div className="text-center p-8 text-surface-400 font-bold border-2 border-dashed border-surface-200 rounded-2xl">
              Доступ є, але графіки ще не призначені. Зверніться до координатора.
            </div>
          )}

          {access && allowed.length > 0 && (
            <>
              {allowed.map((s) => {
                const isSelected = s.id === access.selectedShiftId;
                const status = access.selectionStatus || (isSelected ? 'APPROVED' : null);
                return (
                  <div key={s.id} className={`p-4 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${isSelected ? 'border-brand-500 bg-brand-50/50 shadow-md' : 'border-surface-100 bg-white hover:border-surface-300'}`}>
                    <div className="min-w-0">
                      <div className="text-xs font-black uppercase tracking-widest mb-1 text-surface-400">
                        {s.status || 'ACTIVE'} • {s.startTime?.slice(0,5)}–{s.endTime?.slice(0,5)}
                      </div>
                      <div className="font-bold text-surface-900 truncate">{s.name}</div>
                      {s.description && <div className="text-xs font-semibold text-surface-500 mt-1 line-clamp-2">{s.description}</div>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {status === 'PENDING' && (
                        <span className="px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border bg-amber-50 text-amber-700 border-amber-200">
                          На розгляді
                        </span>
                      )}
                      {status === 'REJECTED' && (
                        <span className="px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border bg-red-50 text-red-700 border-red-200">
                          Відхилено
                        </span>
                      )}
                      {isSelected && status === 'APPROVED' && (
                        <span className="px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border bg-emerald-50 text-emerald-700 border-emerald-200">
                          Погоджено
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          selectWorkerShift(user.id, s.id);
                          toast.success('Вибір графіка відправлено на погодження');
                        }}
                        className="bg-surface-900 dark:bg-brand-600 text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-brand-600 dark:hover:bg-brand-500 transition-colors shadow-md"
                      >
                        Обрати
                      </button>
                    </div>
                  </div>
                );
              })}

              {selected && (
                <div className="mt-2 p-4 rounded-2xl border border-surface-200 bg-white">
                  <div className="text-[10px] font-black uppercase tracking-widest text-surface-400">Поточний вибір</div>
                  <div className="font-black text-surface-900 mt-1">{selected.name}</div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const ShiftsPage: React.FC<{ user: User }> = ({ user }) => {
  if (user.role === 'WORKER') return <WorkerShiftsView user={user} />;

  const {
    users,
    factories,
    shiftSchedules,
    workerShiftAccesses,
    addShiftSchedule,
    updateShiftSchedule,
    deleteShiftSchedule,
    updateWorkerShiftAccess,
    updateWorkerShiftStatus,
  } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFactoryId, setSelectedFactoryId] = useState<string>('ALL');

  const isOwner = user.role === 'OWNER';
  const activeWorkers = users.filter((u) => u.role === 'WORKER' && u.status === 'ACTIVE');
  const factoryWorkers =
    selectedFactoryId === 'ALL' ? activeWorkers : activeWorkers.filter((w) => w.factoryId === selectedFactoryId);
  const filteredWorkers = factoryWorkers.filter((w) => w.name?.toLowerCase().includes(searchTerm.toLowerCase()));

  const schedulesForFactory = useMemo(() => {
    if (selectedFactoryId === 'ALL') return [];
    return shiftSchedules
      .filter((s) => s.factoryId === selectedFactoryId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [shiftSchedules, selectedFactoryId]);

  const selectionRequests = useMemo(() => {
    if (selectedFactoryId === 'ALL') return [];
    return workerShiftAccesses
      .filter((a) => a.factoryId === selectedFactoryId && a.selectionStatus === 'PENDING' && a.selectedShiftId)
      .sort((a, b) => new Date(b.updatedAt || '').getTime() - new Date(a.updatedAt || '').getTime());
  }, [workerShiftAccesses, selectedFactoryId]);

  const [scheduleModal, setScheduleModal] = useState<{ open: boolean; edit?: ShiftSchedule } | null>(null);
  const [assignScheduleId, setAssignScheduleId] = useState<string>('');
  const [assignWorkerIds, setAssignWorkerIds] = useState<string[]>([]);

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase">Графіки Змін</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">Розподіл змін, AI розпізнавання та планування</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto flex-wrap justify-end">
          
          {/* Factory Filter */}
          <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-3 py-2 w-full sm:w-auto shadow-sm focus-within:ring-2 focus-within:ring-brand-500 transition-all">
            <span className="text-surface-400"><IconFactory /></span>
            <select
              value={selectedFactoryId}
              onChange={e => {
                setSelectedFactoryId(e.target.value);
                setAssignWorkerIds([]); // Clear selection when changing factory scope
              }}
              className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full sm:w-40 text-surface-700 dark:text-surface-200 cursor-pointer appearance-none"
            >
              <option value="ALL">Всі заводи</option>
              {factories.map(f => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          {selectedFactoryId !== 'ALL' && schedulesForFactory.length > 0 && (
            <select
              value={assignScheduleId}
              onChange={(e) => setAssignScheduleId(e.target.value)}
              className="w-full sm:w-64 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
              title="Оберіть графік для призначення"
            >
              <option value="">— Оберіть графік —</option>
              {schedulesForFactory.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}

          {selectedFactoryId !== 'ALL' && assignScheduleId && assignWorkerIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const factoryId = selectedFactoryId;
                assignWorkerIds.forEach((workerId) => {
                  updateWorkerShiftAccess(workerId, factoryId, [assignScheduleId]);
                });
                toast.success('Доступ до графіка оновлено');
                setAssignWorkerIds([]);
              }}
              className="w-full sm:w-auto bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider shadow-lg transition-all active:scale-95 whitespace-nowrap"
            >
              Призначити вибраним ({assignWorkerIds.length})
            </button>
          )}
          
          {/* Search */}
          <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full sm:w-64 shadow-sm focus-within:ring-2 focus-within:ring-brand-500 transition-all">
            <span className="text-surface-400"><IconSearch /></span>
            <input 
              type="text" 
              placeholder="Пошук працівника..."
              className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full placeholder-surface-400 dark:placeholder-surface-500 text-surface-700 dark:text-surface-200"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Schedules */}
      {selectedFactoryId !== 'ALL' && (
        <div className="premium-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-surface-900 dark:text-white uppercase tracking-widest">Графіки заводу</h2>
              <p className="text-xs font-bold text-surface-500 uppercase tracking-widest mt-1">Створіть шаблони змін і призначайте доступ працівникам</p>
            </div>
            <button
              type="button"
              onClick={() => setScheduleModal({ open: true })}
              className="bg-surface-900 dark:bg-brand-600 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-brand-600 dark:hover:bg-brand-500 transition-colors shadow-md"
            >
              + Додати графік
            </button>
          </div>

          {schedulesForFactory.length === 0 ? (
            <div className="mt-4 text-center p-8 text-surface-400 font-bold border-2 border-dashed border-surface-200 rounded-2xl">
              Поки що немає графіків для цього заводу.
            </div>
          ) : (
            <div className="mt-4 grid gap-3">
              {schedulesForFactory.map((s) => (
                <div key={s.id} className="p-4 rounded-2xl border border-surface-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-1">
                      {s.startTime?.slice(0,5)}–{s.endTime?.slice(0,5)} • {s.status || 'ACTIVE'}
                    </div>
                    <div className="font-black text-surface-900 truncate">{s.name}</div>
                    {s.description && <div className="text-xs font-semibold text-surface-500 mt-1 line-clamp-2">{s.description}</div>}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setScheduleModal({ open: true, edit: s })}
                      className="px-4 py-2 bg-surface-100 text-surface-700 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-surface-200 transition-colors"
                    >
                      Редагувати
                    </button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteShiftSchedule(s.id);
                          toast.success('Графік видалено');
                        }}
                        className="px-4 py-2 bg-red-50 text-red-700 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-100 transition-colors"
                      >
                        Видалити
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Selection requests */}
      {selectedFactoryId !== 'ALL' && (
        <div className="premium-card p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black text-surface-900 dark:text-white uppercase tracking-widest">Запити на вибір графіка</h2>
            <span className="text-[10px] font-black uppercase tracking-widest text-surface-500">{selectionRequests.length}</span>
          </div>
          {selectionRequests.length === 0 ? (
            <div className="mt-4 text-xs font-bold text-surface-500 bg-white/60 border border-surface-200 rounded-2xl p-4">
              Немає запитів на погодження.
            </div>
          ) : (
            <div className="mt-4 grid gap-3">
              {selectionRequests.map((a) => {
                const w = users.find((u) => u.id === a.workerId);
                const s = schedulesForFactory.find((x) => x.id === a.selectedShiftId);
                return (
                  <div key={a.id} className="p-4 rounded-2xl border border-surface-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-black text-surface-900 truncate">{w?.name || a.workerId}</div>
                      <div className="text-xs font-semibold text-surface-500 mt-1">
                        Обрано: <span className="font-black text-surface-800">{s?.name || a.selectedShiftId}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          updateWorkerShiftStatus(a.workerId, 'APPROVED');
                          toast.success('Погоджено');
                        }}
                        className="px-4 py-2 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-emerald-700 transition-colors"
                      >
                        Погодити
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateWorkerShiftStatus(a.workerId, 'REJECTED');
                          toast.success('Відхилено');
                        }}
                        className="px-4 py-2 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-700 transition-colors"
                      >
                        Відхилити
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="premium-card overflow-hidden">
        <div className="overflow-x-auto min-h-[400px] custom-scrollbar">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-surface-50/90 dark:bg-surface-800/90 border-b border-surface-200 dark:border-surface-800 sticky top-0 z-10 backdrop-blur-md">
              <tr>
                <th className="px-6 py-5 w-10"></th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Працівник</th>
                {selectedFactoryId === 'ALL' && <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Завод</th>}
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Доступний графік</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
              {filteredWorkers.map(w => {
                const factory = factories.find(f => f.id === w.factoryId);
                const access = workerShiftAccesses.find(a => a.workerId === w.id && a.factoryId === (w.factoryId || a.factoryId));
                const selectedSchedule =
                  access?.selectedShiftId ? shiftSchedules.find(s => s.id === access.selectedShiftId) : undefined;
                const allowedCount = (access?.allowedShiftIds || []).length;
                return (
                  <tr key={w.id} className="hover:bg-surface-50/80 dark:hover:bg-surface-800/50 transition-colors">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={assignWorkerIds.includes(w.id)}
                        onChange={() => {
                          setAssignWorkerIds((prev) => (prev.includes(w.id) ? prev.filter((x) => x !== w.id) : [...prev, w.id]));
                        }}
                        className="rounded border-surface-300 text-brand-600 focus:ring-brand-500 w-4 h-4 cursor-pointer bg-white"
                        disabled={selectedFactoryId === 'ALL' || !assignScheduleId}
                        title={selectedFactoryId === 'ALL' ? 'Оберіть завод' : (!assignScheduleId ? 'Оберіть графік' : 'Вибрати працівника')}
                      />
                    </td>
                    <td className="px-6 py-4 font-bold text-surface-900 dark:text-white">{w.name}</td>
                    {selectedFactoryId === 'ALL' && <td className="px-6 py-4 font-semibold text-surface-600 dark:text-surface-400">{factory?.name || '---'}</td>}
                    <td className="px-6 py-4">
                      {allowedCount === 0 ? (
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">Не видано</span>
                      ) : (
                        <span className="text-xs font-black text-surface-900">{selectedSchedule?.name || `Доступів: ${allowedCount}`}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {access?.selectionStatus ? (
                        <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1.5 rounded-lg border ${
                          access.selectionStatus === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          access.selectionStatus === 'REJECTED' ? 'bg-red-50 text-red-700 border-red-200' :
                          'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {access.selectionStatus}
                        </span>
                      ) : (
                        <span className="text-[10px] font-black uppercase tracking-widest text-surface-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredWorkers.length === 0 && (
                <tr>
                  <td colSpan={selectedFactoryId === 'ALL' ? 5 : 4} className="px-6 py-8 text-center text-surface-500 dark:text-surface-400 font-bold">
                    Працівників не знайдено
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>

      {/* Schedule create/edit modal */}
      {scheduleModal?.open && selectedFactoryId !== 'ALL' && (
        <div className="fixed inset-0 bg-surface-900/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="premium-card shadow-2xl w-full max-w-md flex flex-col overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-surface-100 flex justify-between items-center bg-surface-50 shrink-0">
              <h2 className="text-xl font-black text-surface-900 uppercase tracking-widest">
                {scheduleModal.edit ? 'Редагувати графік' : 'Додати графік'}
              </h2>
              <button onClick={() => setScheduleModal(null)} className="text-surface-400 hover:text-red-500 transition-colors">×</button>
            </div>

            <form
              className="p-6 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const payload = {
                  factoryId: selectedFactoryId,
                  name: String(fd.get('name') || ''),
                  description: String(fd.get('description') || '') || undefined,
                  startTime: String(fd.get('startTime') || ''),
                  endTime: String(fd.get('endTime') || ''),
                  daysOfWeek: String(fd.get('daysOfWeek') || '')
                    .split(',')
                    .map((x) => x.trim())
                    .filter(Boolean),
                  status: String(fd.get('status') || 'ACTIVE'),
                  createdBy: user.id,
                } as any;

                if (!payload.name || !payload.startTime || !payload.endTime) {
                  toast.error('Заповніть назву та час');
                  return;
                }

                if (scheduleModal.edit) {
                  updateShiftSchedule(scheduleModal.edit.id, payload);
                  toast.success('Графік оновлено');
                } else {
                  addShiftSchedule(payload);
                  toast.success('Графік додано');
                }
                setScheduleModal(null);
              }}
            >
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Назва *</label>
                <input name="name" defaultValue={scheduleModal.edit?.name || ''} className="w-full mt-1 bg-surface-50 border border-surface-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Опис</label>
                <textarea name="description" defaultValue={scheduleModal.edit?.description || ''} rows={2} className="w-full mt-1 bg-surface-50 border border-surface-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Початок *</label>
                  <input type="time" name="startTime" defaultValue={(scheduleModal.edit as any)?.startTime?.slice(0,5) || ''} className="w-full mt-1 bg-surface-50 border border-surface-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Кінець *</label>
                  <input type="time" name="endTime" defaultValue={(scheduleModal.edit as any)?.endTime?.slice(0,5) || ''} className="w-full mt-1 bg-surface-50 border border-surface-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Дні тижня (через кому)</label>
                <input name="daysOfWeek" defaultValue={(scheduleModal.edit?.daysOfWeek || []).join(',')} className="w-full mt-1 bg-surface-50 border border-surface-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900" placeholder="Mon,Tue,Wed,Thu,Fri" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Статус</label>
                <select name="status" defaultValue={scheduleModal.edit?.status || 'ACTIVE'} className="w-full mt-1 bg-surface-50 border border-surface-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900">
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-3">
                <button type="button" onClick={() => setScheduleModal(null)} className="px-4 py-2 text-xs font-black uppercase tracking-widest text-surface-500 hover:text-surface-800 transition-colors">Скасувати</button>
                <button type="submit" className="bg-brand-600 text-white text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl shadow-lg hover:bg-brand-700 active:scale-95 transition-all">Зберегти</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default ShiftsPage;
