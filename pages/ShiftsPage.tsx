import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconCalendar, IconSearch, IconDocument, IconEdit, IconX, IconFactory } from '../components/Icons';
import { toast } from 'sonner';
import { ConfirmationModal } from '../components/ConfirmationModal';

const WorkerShiftsView: React.FC<{ user: User }> = ({ user }) => {
  const { shifts, factories } = useStore();
  
  const workerShifts = shifts.filter(s => s.workerId === user.id).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const factory = factories.find(f => f.id === user.factoryId);

  const getShiftTypeDetails = (code?: string) => {
    switch (code) {
      case 'A': return { label: 'Денна Зміна (06:00 - 18:00)', color: 'bg-emerald-50 text-emerald-600 border-emerald-200' };
      case 'B': return { label: 'Нічна Зміна (18:00 - 06:00)', color: 'bg-brand-50 text-brand-600 border-brand-200' };
      case 'C': return { label: 'Ранкова Зміна (06:00 - 14:00)', color: 'bg-blue-50 text-blue-600 border-blue-200' };
      case 'D': return { label: 'Денна Зміна (14:00 - 22:00)', color: 'bg-amber-50 text-amber-600 border-amber-200' };
      case 'N': return { label: 'Нічна Зміна (22:00 - 06:00)', color: 'bg-purple-50 text-purple-600 border-purple-200' };
      default: return { label: 'Вихідний / Не призначено', color: 'bg-surface-100 text-surface-500 border-surface-200' };
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-12 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Мій Графік</h1>
        <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">{factory?.name || 'Робота'}</p>
      </div>

      <div className="premium-card overflow-hidden">
        <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
          <h2 className="font-black text-lg uppercase tracking-widest text-surface-900 dark:text-white">Поточний тиждень</h2>
          <div className="w-10 h-10 bg-brand-100 text-brand-600 rounded-xl flex items-center justify-center"><IconCalendar /></div>
        </div>
        
        <div className="p-4 space-y-3">
           {workerShifts.length > 0 ? workerShifts.map((s, idx) => {
             const details = getShiftTypeDetails(s.shiftCode);
             const isToday = s.date === new Date().toISOString().split('T')[0];
             
             return (
               <div key={idx} className={`p-4 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${isToday ? 'border-brand-500 bg-brand-50/50 shadow-md' : 'border-surface-100 bg-white hover:border-surface-300'}`}>
                 <div>
                   <div className={`text-xs font-black uppercase tracking-widest mb-1 ${isToday ? 'text-brand-600' : 'text-surface-400'}`}>
                     {isToday ? 'Сьогодні' : new Date(s.date).toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'short' })}
                   </div>
                   <div className="font-bold text-surface-900">{details.label}</div>
                 </div>
                 <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border text-center ${details.color}`}>
                   {s.shiftCode ? `Код: ${s.shiftCode}` : 'Вихідний'}
                 </div>
               </div>
             )
           }) : (
             <div className="text-center p-8 text-surface-400 font-bold border-2 border-dashed border-surface-200 rounded-2xl">
               Ваш графік ще не сформований. Зверніться до координатора.
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

const ShiftsPage: React.FC<{ user: User }> = ({ user }) => {
  if (user.role === 'WORKER') return <WorkerShiftsView user={user} />;

  const { shifts, users, factories, updateUser } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFactoryId, setSelectedFactoryId] = useState<string>('ALL');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  
  // Real-time tracking
  const [currentTime, setCurrentTime] = useState(new Date());

  // Selection & Modal States
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalConfig, setModalConfig] = useState<{isOpen: boolean, workerIds: string[], initialCode?: string} | null>(null);

  const isOwner = user.role === 'OWNER';
  const activeWorkers = users.filter(u => u.role === 'WORKER' && u.status === 'ACTIVE');
  
  // Filter logic
  const factoryWorkers = selectedFactoryId === 'ALL' 
    ? activeWorkers 
    : activeWorkers.filter(w => w.factoryId === selectedFactoryId);
    
  const filtered = factoryWorkers.filter(w => w.name?.toLowerCase().includes(searchTerm.toLowerCase()));

  // Lock scroll when modal is open
  useEffect(() => {
    if (modalConfig) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [modalConfig]);

  // Timer for live status recalculation
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Check every minute
    return () => clearInterval(timer);
  }, []);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) setSelectedIds(filtered.map(w => w.id));
    else setSelectedIds([]);
  };

  const handleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter(i => i !== id));
    else setSelectedIds([...selectedIds, id]);
  };

  const handleSaveShift = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!modalConfig) return;
    
    const formData = new FormData(e.currentTarget);
    const shiftCode = formData.get('shiftCode') as string;
    
    modalConfig.workerIds.forEach(id => {
      updateUser(id, { shiftCode });
    });
    
    setCurrentTime(new Date()); // Force recalculation immediately
    setModalConfig(null);
    setSelectedIds([]);
  };

  const handleClearShift = () => {
    setShowClearConfirm(true);
  };

  const confirmClearShift = () => {
    if (!modalConfig) return;
    try {
      modalConfig.workerIds.forEach(id => {
        updateUser(id, { shiftCode: undefined });
      });
      setCurrentTime(new Date()); // Force recalculation immediately
      setModalConfig(null);
      setSelectedIds([]);
      toast.success('Призначення змін видалено');
    } catch (error) {
      toast.error('Помилка при видаленні призначення');
    } finally {
      setShowClearConfirm(false);
    }
  };

  const selectedFactoryName = selectedFactoryId === 'ALL' 
    ? 'будь-якого заводу' 
    : factories.find(f => f.id === selectedFactoryId)?.name || 'заводу';

  // Live status calculation based on current time and shift code
  const getLiveStatus = (shiftCode?: string): 'AT_WORK' | 'AT_HOME' | 'NO_SCHEDULE' => {
    if (!shiftCode) return 'NO_SCHEDULE';

    const currentHour = currentTime.getHours() + currentTime.getMinutes() / 60;
    let isWorking = false;

    switch (shiftCode) {
      case 'A': // Денна 06:00-18:00
        isWorking = currentHour >= 6 && currentHour < 18;
        break;
      case 'B': // Нічна 18:00-06:00
        isWorking = currentHour >= 18 || currentHour < 6;
        break;
      case 'C': // Ранкова 06:00-14:00
        isWorking = currentHour >= 6 && currentHour < 14;
        break;
      case 'D': // Денна 14:00-22:00
        isWorking = currentHour >= 14 && currentHour < 22;
        break;
      case 'N': // Нічна 22:00-06:00
        isWorking = currentHour >= 22 || currentHour < 6;
        break;
      default:
        isWorking = false;
    }

    return isWorking ? 'AT_WORK' : 'AT_HOME';
  };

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
                setSelectedIds([]); // Clear selection when changing factory scope
              }}
              className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full sm:w-40 text-surface-700 dark:text-surface-200 cursor-pointer appearance-none"
            >
              <option value="ALL">Всі заводи</option>
              {factories.map(f => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>

          {/* Mass Assign to Whole Factory (Visible only when a specific factory is selected) */}
          {isOwner && selectedFactoryId !== 'ALL' && filtered.length > 0 && (
             <button 
               onClick={() => setModalConfig({isOpen: true, workerIds: filtered.map(w => w.id)})}
               className="w-full sm:w-auto bg-brand-50 hover:bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:hover:bg-brand-500/20 dark:text-brand-400 px-5 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider shadow-sm transition-all active:scale-95 whitespace-nowrap border border-brand-200 dark:border-brand-500/30"
             >
               Всьому заводу ({filtered.length})
             </button>
          )}

          {/* Assign Selected */}
          {isOwner && selectedIds.length > 0 && (
            <button 
              onClick={() => setModalConfig({isOpen: true, workerIds: selectedIds})}
              className="w-full sm:w-auto bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider shadow-lg transition-all active:scale-95 whitespace-nowrap"
            >
              + Вибраним ({selectedIds.length})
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

      {/* AI Upload Stub */}
      <div className="premium-card p-8 border-dashed border-2 text-center group cursor-pointer hover:border-brand-400 transition-colors">
         <div className="w-16 h-16 bg-brand-50 dark:bg-brand-500/10 rounded-full flex items-center justify-center mx-auto mb-4 text-brand-600 dark:text-brand-400 group-hover:scale-110 transition-transform">
           <IconDocument />
         </div>
         <h3 className="text-lg font-black text-surface-900 dark:text-white uppercase tracking-widest">
           AI Імпорт Графіку {selectedFactoryId !== 'ALL' && <span className="text-brand-500">для {selectedFactoryName}</span>}
         </h3>
         <p className="text-sm font-semibold text-surface-500 dark:text-surface-400 mt-2 max-w-lg mx-auto">
           Завантажте PDF або Excel файл від {selectedFactoryName}. Система автоматично розпізнає зміни (Денна/Нічна/Вихідний) та прив'яже їх до працівників.
         </p>
         
         <div className="mt-6 mx-auto max-w-md">
           <label className="block text-left text-[10px] font-black uppercase tracking-widest text-surface-400 mb-2">Опис правил для AI (якщо складний формат)</label>
           <textarea 
             className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl p-3 text-sm outline-none focus:border-brand-500 font-semibold text-surface-900 dark:text-white"
             placeholder="Наприклад: Зміна 'A' це з 06:00 до 18:00, 'N' - нічна 12 годин..."
             rows={2}
           />
         </div>
         <button className="mt-4 bg-surface-900 dark:bg-brand-600 text-white text-xs font-black uppercase tracking-wider px-6 py-3 rounded-xl hover:bg-brand-600 dark:hover:bg-brand-500 transition-colors shadow-md">
           Завантажити Файл
         </button>
      </div>

      <div className="premium-card overflow-hidden">
        <div className="overflow-x-auto min-h-[400px] custom-scrollbar">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-surface-50/90 dark:bg-surface-800/90 border-b border-surface-200 dark:border-surface-800 sticky top-0 z-10 backdrop-blur-md">
              <tr>
                {isOwner && (
                  <th className="px-6 py-5 w-10">
                    <input 
                      type="checkbox" 
                      onChange={handleSelectAll} 
                      checked={selectedIds.length === filtered.length && filtered.length > 0} 
                      className="rounded border-surface-300 dark:border-surface-600 text-brand-600 focus:ring-brand-500 w-4 h-4 cursor-pointer bg-white dark:bg-surface-800" 
                    />
                  </th>
                )}
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Працівник</th>
                {selectedFactoryId === 'ALL' && <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Завод</th>}
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Код Зміни</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Прогноз (Міс)</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Поточний Статус</th>
                {isOwner && <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px] text-right">Дії</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
              {filtered.map(w => {
                const factory = factories.find(f => f.id === w.factoryId);
                const predictedHours = w.shiftCode ? (factory?.avgHours || 160) : 0;
                const liveStatus = getLiveStatus(w.shiftCode);

                return (
                  <tr key={w.id} className="hover:bg-surface-50/80 dark:hover:bg-surface-800/50 transition-colors">
                    {isOwner && (
                      <td className="px-6 py-4">
                        <input 
                          type="checkbox" 
                          checked={selectedIds.includes(w.id)} 
                          onChange={() => handleSelectOne(w.id)} 
                          className="rounded border-surface-300 dark:border-surface-600 text-brand-600 focus:ring-brand-500 w-4 h-4 cursor-pointer bg-white dark:bg-surface-800" 
                        />
                      </td>
                    )}
                    <td className="px-6 py-4 font-bold text-surface-900 dark:text-white">{w.name}</td>
                    {selectedFactoryId === 'ALL' && <td className="px-6 py-4 font-semibold text-surface-600 dark:text-surface-400">{factory?.name || '---'}</td>}
                    <td className="px-6 py-4 cursor-pointer" onClick={() => isOwner && setModalConfig({isOpen: true, workerIds: [w.id], initialCode: w.shiftCode})}>
                      {w.shiftCode ? (
                        <span className="bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-brand-400 font-black px-3 py-1.5 rounded-lg border border-brand-200 dark:border-brand-500/30 text-xs">Зміна {w.shiftCode}</span>
                      ) : (
                        <span className="bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 font-black px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-[10px] uppercase tracking-widest hover:bg-red-100 transition-colors">Не призначено</span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-black text-surface-900 dark:text-white">{predictedHours} г.</td>
                    <td className="px-6 py-4">
                      {liveStatus === 'NO_SCHEDULE' && (
                        <span className="text-[10px] font-black uppercase tracking-widest text-amber-500">Очікує розклад</span>
                      )}
                      {liveStatus === 'AT_WORK' && (
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-500/30 shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          На роботі
                        </span>
                      )}
                      {liveStatus === 'AT_HOME' && (
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-surface-500 bg-surface-100 dark:bg-surface-800 px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 shadow-sm">
                          Вдома (Відпочинок)
                        </span>
                      )}
                    </td>
                    {isOwner && (
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => setModalConfig({isOpen: true, workerIds: [w.id], initialCode: w.shiftCode})} 
                          className="p-2 text-surface-400 hover:text-brand-600 dark:hover:text-brand-400 bg-surface-100 dark:bg-surface-800 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-xl transition-colors shadow-sm"
                          title={w.shiftCode ? "Редагувати зміну" : "Призначити зміну"}
                        >
                          <IconEdit />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={isOwner ? (selectedFactoryId === 'ALL' ? 7 : 6) : (selectedFactoryId === 'ALL' ? 5 : 4)} className="px-6 py-8 text-center text-surface-500 dark:text-surface-400 font-bold">
                    Працівників не знайдено
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>

      {/* Edit / Assign Modal */}
      {modalConfig && (
        <div className="fixed inset-0 bg-surface-900/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="premium-card shadow-2xl w-full max-w-md flex flex-col overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50 shrink-0">
              <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest">
                {modalConfig.initialCode ? 'Редагування зміни' : 'Призначення зміни'}
              </h2>
              <button onClick={() => setModalConfig(null)} className="text-surface-400 hover:text-red-500 transition-colors"><IconX /></button>
            </div>

            <form id="shift-form" onSubmit={handleSaveShift} className="p-6 space-y-5">
               {/* Target info */}
               <div className="bg-surface-50 dark:bg-surface-800 p-4 rounded-2xl border border-surface-200 dark:border-surface-700">
                 <div className="text-[10px] font-black uppercase tracking-widest text-surface-500">Застосувати до:</div>
                 <div className="text-sm font-bold text-surface-900 dark:text-white mt-1">
                   {modalConfig.workerIds.length === 1 
                     ? users.find(u => u.id === modalConfig.workerIds[0])?.name 
                     : `Вибрано працівників: ${modalConfig.workerIds.length}`}
                 </div>
               </div>

               {/* Shift Code */}
               <div>
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Код Зміни *</label>
                 <select 
                   name="shiftCode" 
                   defaultValue={modalConfig.initialCode || ''} 
                   required 
                   className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                 >
                   <option value="" disabled>Оберіть зміну...</option>
                   <option value="A">Зміна A (Денна 06:00-18:00)</option>
                   <option value="B">Зміна B (Нічна 18:00-06:00)</option>
                   <option value="C">Зміна C (Ранкова 06:00-14:00)</option>
                   <option value="D">Зміна D (Денна 14:00-22:00)</option>
                   <option value="N">Зміна N (Нічна 22:00-06:00)</option>
                 </select>
               </div>

               {/* Dates */}
               <div className="grid grid-cols-2 gap-4">
                 <div>
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Дата від *</label>
                   <input type="date" name="dateFrom" required className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
                 </div>
                 <div>
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Дата до *</label>
                   <input type="date" name="dateTo" required className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
                 </div>
               </div>

               {/* Repeat */}
               <div>
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Повторення</label>
                 <select name="repeat" className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white">
                   <option value="everyday">Щодня в межах періоду</option>
                   <option value="weekdays">Тільки будні дні (Пн-Пт)</option>
                   <option value="none">Без повторення</option>
                 </select>
               </div>
            </form>

            <div className="p-6 border-t border-surface-100 dark:border-surface-800 bg-surface-50 dark:bg-surface-950/50 flex justify-between shrink-0">
               {modalConfig.initialCode ? (
                 <button type="button" onClick={handleClearShift} className="text-red-500 hover:text-red-600 text-xs font-black uppercase tracking-widest px-4 py-2 transition-colors">Очистити</button>
               ) : <div></div>}
               <div className="flex gap-3">
                 <button type="button" onClick={() => setModalConfig(null)} className="px-4 py-2 text-xs font-black uppercase tracking-widest text-surface-500 hover:text-surface-800 dark:hover:text-surface-300 transition-colors">Скасувати</button>
                 <button type="button" onClick={() => {
                   const form = document.getElementById('shift-form') as HTMLFormElement;
                   if (form) form.requestSubmit();
                 }} className="bg-brand-600 text-white text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl shadow-lg hover:bg-brand-700 active:scale-95 transition-all">Зберегти</button>
               </div>
            </div>
          </div>
        </div>
      )}
      {showClearConfirm && (
        <ConfirmationModal
          isOpen={showClearConfirm}
          onClose={() => setShowClearConfirm(false)}
          onConfirm={confirmClearShift}
          title="Видалити призначення"
          message="Ви впевнені, що хочете видалити призначення зміни для вибраних працівників?"
          confirmText="Видалити"
          cancelText="Скасувати"
          type="danger"
        />
      )}
    </>
  );
};

export default ShiftsPage;
