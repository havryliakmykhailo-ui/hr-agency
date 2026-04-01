import React, { useState, useMemo } from 'react';
import { User, BlacklistEntry, QnA, AIAction, RegistrationLink, Role } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconSearch, IconX, IconShield, IconBot, IconCheck, IconEdit, IconInbox, IconFactory, IconUsers, IconHousing } from '../components/Icons';
import { toast } from 'sonner';
import { ConfirmationModal } from '../components/ConfirmationModal';

const BlacklistFlipCard: React.FC<{ entry: BlacklistEntry, onRemove: () => void }> = ({ entry, onRemove }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [touchStartPos, setTouchStartPos] = useState<{x: number, y: number} | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartPos({ x: e.targetTouches[0].clientX, y: e.targetTouches[0].clientY });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartPos) return;
    const diffX = touchStartPos.x - e.changedTouches[0].clientX;
    const diffY = touchStartPos.y - e.changedTouches[0].clientY;
    if (Math.abs(diffY) > Math.abs(diffX) || Math.abs(diffY) > 30) return;
    if (diffX > 50 && !isFlipped) setIsFlipped(true); 
    if (diffX < -50 && isFlipped) setIsFlipped(false); 
    setTouchStartPos(null);
  };

  const flipToBack = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a, .no-flip')) return;
    setIsFlipped(true);
  };

  return (
    <div style={{ perspective: '1500px' }} className="w-full h-[400px] relative z-10 group" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
       <div style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)', transition: 'transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1)' }} className="w-full h-full relative">
         
         {/* FRONT */}
         <div style={{ backfaceVisibility: 'hidden', zIndex: isFlipped ? 1 : 2, pointerEvents: isFlipped ? 'none' : 'auto' }} className="absolute inset-0 w-full h-full bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-[2rem] p-6 shadow-sm hover:shadow-xl transition-all flex flex-col overflow-hidden cursor-pointer" onClick={flipToBack}>
            <div className="flex items-center gap-4 mb-4 shrink-0">
              <div className="w-14 h-14 rounded-2xl bg-red-200 dark:bg-red-900 text-red-700 dark:text-red-300 font-black flex items-center justify-center text-2xl shadow-inner shrink-0">
                {entry.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <h3 className="text-lg font-black text-red-950 dark:text-red-100 truncate">{entry.name}</h3>
                <div className="text-xs font-bold text-red-700 dark:text-red-400 mt-0.5">{entry.phone || 'Немає телефону'}</div>
              </div>
            </div>

            <div className="text-[10px] font-bold text-red-800 dark:text-red-300 mb-3 uppercase tracking-widest shrink-0">Дата народження: {entry.dob || '---'}</div>

            <div className="bg-white/60 dark:bg-red-900/20 p-4 rounded-xl border border-red-100 dark:border-red-800/30 mb-4 flex-1 overflow-hidden">
              <span className="text-[10px] uppercase font-black tracking-widest text-red-500 mb-1 block">Причина блокування</span>
              <p className="text-sm font-bold text-red-900 dark:text-red-200 line-clamp-4">{entry.reason}</p>
            </div>

            <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest text-red-600 dark:text-red-400 mb-4 shrink-0">
              <span className="truncate pr-2">Додав: {entry.addedBy}</span>
              <span className="shrink-0">{entry.date}</span>
            </div>

            <div className="flex gap-3 shrink-0 no-flip">
              <button onClick={(e) => { e.stopPropagation(); setIsFlipped(true); }} className="flex-1 bg-white dark:bg-red-900/40 text-red-700 dark:text-red-300 font-black py-3 rounded-xl border border-red-200 dark:border-red-800 shadow-sm hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors text-xs uppercase tracking-widest">Переглянути</button>
              <button onClick={(e) => { e.stopPropagation(); onRemove(); }} className="flex-1 bg-red-600 text-white font-black py-3 rounded-xl shadow-md hover:bg-red-700 transition-colors text-xs uppercase tracking-widest">Видалити</button>
            </div>
         </div>

         {/* BACK */}
         <div style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', zIndex: isFlipped ? 2 : 1, pointerEvents: isFlipped ? 'auto' : 'none' }} className="absolute inset-0 w-full h-full bg-gradient-to-br from-red-600 to-red-800 rounded-[2rem] p-6 shadow-2xl text-white flex flex-col overflow-hidden">
            <div className="flex justify-between items-center mb-6 shrink-0 border-b border-red-500/50 pb-4">
              <h3 className="font-black uppercase tracking-widest text-red-100 flex items-center gap-2"><IconShield /> Досьє (ЧС)</h3>
              <button onClick={() => setIsFlipped(false)} className="bg-red-500/50 hover:bg-red-500 p-2 rounded-xl transition-colors text-white"><IconX /></button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2 text-sm" style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-red-300 mb-0.5">ПІБ</div>
                <div className="font-bold text-lg">{entry.name}</div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-red-300 mb-0.5">Телефон</div>
                  <div className="font-bold">{entry.phone || '---'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-red-300 mb-0.5">Дата народження</div>
                  <div className="font-bold">{entry.dob || '---'}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-red-300 mb-0.5">Номер документа</div>
                  <div className="font-bold font-mono">{entry.docNumber || '---'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-red-300 mb-0.5">Паспорт / Віза</div>
                  <div className="font-bold font-mono">{entry.passportNumber || '---'}</div>
                </div>
              </div>
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-red-300 mb-0.5">Останній завод</div>
                <div className="font-bold">{entry.lastFactory || '---'}</div>
              </div>

              <div className="bg-black/20 p-4 rounded-xl border border-white/10 mt-4">
                <div className="text-[10px] font-black uppercase tracking-widest text-red-300 mb-1">Причина блокування</div>
                <div className="font-bold text-red-50 leading-snug">{entry.reason}</div>
              </div>

              {entry.comment && (
                <div className="bg-black/10 p-4 rounded-xl border border-white/5 mt-2">
                  <div className="text-[10px] font-black uppercase tracking-widest text-red-300 mb-1">Коментар</div>
                  <div className="font-semibold text-red-100 text-xs italic">"{entry.comment}"</div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-red-500/50 flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-red-200 shrink-0">
              <span>Додав: {entry.addedBy}</span>
              <span>{entry.date}</span>
            </div>
         </div>
       </div>
    </div>
  );
};


const BlacklistModule = () => {
  const { blacklist, removeBlacklist, addBlacklist } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'TODAY' | 'MONTH'>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [entryToRemove, setEntryToRemove] = useState<string | null>(null);

  const confirmRemoveBlacklist = () => {
    if (!entryToRemove) return;
    try {
      removeBlacklist(entryToRemove);
      toast.success('Запис видалено з чорного списку');
    } catch (error) {
      toast.error('Помилка при видаленні запису');
    } finally {
      setEntryToRemove(null);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const thisMonthStr = todayStr.slice(0, 7);

  const filteredList = blacklist.filter(entry => {
     const matchesSearch = entry.name?.toLowerCase().includes(searchTerm.toLowerCase()) || (entry.phone && entry.phone.includes(searchTerm));
     let matchesDate = true;
     if (filter === 'TODAY') matchesDate = entry.date === todayStr;
     if (filter === 'MONTH') matchesDate = entry.date.startsWith(thisMonthStr);
     return matchesSearch && matchesDate;
  });

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
     e.preventDefault();
     const fd = new FormData(e.currentTarget);
     addBlacklist({
       name: fd.get('name') as string,
       phone: fd.get('phone') as string,
       dob: fd.get('dob') as string,
       reason: fd.get('reason') as string,
       comment: fd.get('comment') as string,
     });
     setShowAddModal(false);
  };

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12">
        {/* Header */}
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
         <div>
           <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Чорний список працівників</h1>
           <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Керування заблокованими особами</p>
         </div>
         <button onClick={() => setShowAddModal(true)} className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-xl text-sm font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 whitespace-nowrap">
           + Додати до чорного списку
         </button>
       </div>

       {/* Filters and Search */}
       <div className="flex flex-col md:flex-row gap-4">
          <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full md:w-80 shadow-sm focus-within:ring-2 focus-within:ring-red-500 transition-all">
            <span className="text-surface-400"><IconSearch /></span>
            <input
              type="text"
              placeholder="Пошук за ПІБ або телефоном..."
              className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200 placeholder-surface-400"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-1 shadow-sm w-full md:w-auto overflow-x-auto">
             <button onClick={() => setFilter('ALL')} className={`flex-1 md:flex-none px-4 py-2 text-xs font-black uppercase tracking-widest rounded-lg transition-colors whitespace-nowrap ${filter === 'ALL' ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}>Всі</button>
             <button onClick={() => setFilter('TODAY')} className={`flex-1 md:flex-none px-4 py-2 text-xs font-black uppercase tracking-widest rounded-lg transition-colors whitespace-nowrap ${filter === 'TODAY' ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}>Сьогодні</button>
             <button onClick={() => setFilter('MONTH')} className={`flex-1 md:flex-none px-4 py-2 text-xs font-black uppercase tracking-widest rounded-lg transition-colors whitespace-nowrap ${filter === 'MONTH' ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}>Цього місяця</button>
          </div>
       </div>

       {/* Grid */}
       <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
         {filteredList.map(entry => (
            <BlacklistFlipCard key={entry.id} entry={entry} onRemove={() => setEntryToRemove(entry.id)} />
         ))}
         {filteredList.length === 0 && (
            <div className="col-span-full p-12 text-center border-2 border-dashed border-red-200 dark:border-red-900/30 rounded-[2rem] bg-red-50/50 dark:bg-red-900/10">
               <p className="text-red-500 dark:text-red-400 font-bold text-lg uppercase tracking-widest">Список порожній</p>
            </div>
         )}
       </div>

       {/* Add Modal */}
       {showAddModal && (
         <div className="fixed inset-0 bg-surface-900/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
           <div className="premium-card shadow-2xl w-full max-w-lg flex flex-col overflow-hidden animate-fade-in-up max-h-[90vh] sm:max-h-[85vh]">
             <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50 shrink-0">
               <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest">Новий запис (Чорний список)</h2>
               <button onClick={() => setShowAddModal(false)} className="text-surface-400 hover:text-red-500 transition-colors"><IconX /></button>
             </div>
             <form onSubmit={handleAdd} className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
                <div className="p-6 space-y-4 flex-1">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">ПІБ *</label>
                    <input name="name" required className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-red-500 text-surface-900 dark:text-white" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Телефон</label>
                      <input name="phone" className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-red-500 text-surface-900 dark:text-white" placeholder="+420..." />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Дата народження</label>
                      <input type="date" name="dob" className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-red-500 text-surface-900 dark:text-white" />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Причина блокування *</label>
                    <input name="reason" required className="w-full mt-1 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/50 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-red-500 text-red-900 dark:text-red-100 placeholder-red-300" placeholder="Коротко: крадіжка, алкоголь тощо" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Коментар</label>
                    <textarea name="comment" rows={3} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-red-500 text-surface-900 dark:text-white resize-none" placeholder="Детальний опис ситуації..." />
                  </div>
                </div>
                <div className="p-6 pt-4 mt-2 border-t border-surface-100 dark:border-surface-800 flex justify-end gap-3 shrink-0 sticky bottom-0 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl z-10 py-2">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-xs font-black uppercase tracking-widest text-surface-500 hover:text-surface-800 dark:hover:text-surface-300 transition-colors">Скасувати</button>
                  <button type="submit" className="bg-red-600 text-white text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl shadow-lg hover:bg-red-700 active:scale-95 transition-all">Зберегти в ЧС</button>
                </div>
             </form>
           </div>
         </div>
       )}
       {entryToRemove && (
         <ConfirmationModal
           isOpen={!!entryToRemove}
           onClose={() => setEntryToRemove(null)}
           onConfirm={confirmRemoveBlacklist}
           title="Видалити з чорного списку"
           message="Ви впевнені, що хочете видалити цей запис з чорного списку?"
           confirmText="Видалити"
           cancelText="Скасувати"
           type="danger"
         />
       )}
      </div>
    </>
  )
};

const AuditModule: React.FC<{ user: User }> = ({ user }) => {
  const { auditLogs, users, factories } = useStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [userFilter, setUserFilter] = useState('ALL');

  const coordinatorFactories = factories.filter(f => f.coordinatorIds?.includes(user.id) || f.coordinatorId === user.id);
  const coordinatorWorkerIds = users.filter(u => u.role === 'WORKER' && coordinatorFactories.some(f => f.id === u.factoryId)).map(u => u.id);
  
  const visibleLogs = user.role === 'OWNER' ? auditLogs : auditLogs.filter(log => 
    log.userId === user.id || coordinatorWorkerIds.includes(log.userId)
  );

  // Extract unique values for filters
  const uniqueUsers = Array.from(new Set(visibleLogs.map(l => l.userEmail)));
  const uniqueModules = ['ALL', 'Працівники', 'Заводи', 'Житло', 'Аванси', 'Зарплати', 'Чорний список', 'База клієнтів', 'Розсилки', 'Шаблони AI', 'Нотатки', 'Система', 'Документи', 'Доступи'];
  const actionTypes = ['ALL', 'CREATE', 'EDIT', 'DELETE', 'STATUS CHANGE', 'PAYMENT', 'SYSTEM'];

  const filteredLogs = visibleLogs.filter(log => {
    const matchSearch = log.details?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        log.userEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        log.entity?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchAction = actionFilter === 'ALL' || log.action === actionFilter;
    const matchModule = moduleFilter === 'ALL' || log.entity === moduleFilter;
    const matchUser = userFilter === 'ALL' || log.userEmail === userFilter;

    return matchSearch && matchAction && matchModule && matchUser;
  });

  const sortedLogs = [...filteredLogs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const getActionStyles = (action: string) => {
    switch(action) {
      case 'CREATE': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30';
      case 'EDIT': return 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400 border-blue-200 dark:border-blue-500/30';
      case 'DELETE': return 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30';
      case 'STATUS CHANGE': return 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border-amber-200 dark:border-amber-500/30';
      case 'PAYMENT': return 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400 border-purple-200 dark:border-purple-500/30';
      default: return 'bg-surface-100 text-surface-700 dark:bg-surface-800 dark:text-surface-300 border-surface-200 dark:border-surface-700';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-12">
      <div>
        <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Audit Log</h1>
        <p className="text-sm font-bold text-surface-500 dark:text-surface-400 uppercase tracking-widest mt-1">Журнал усіх дій у системі (Тільки перегляд)</p>
      </div>

      {/* Filters Area */}
      <div className="flex flex-col xl:flex-row gap-4">
         <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full xl:w-96 shadow-sm focus-within:ring-2 focus-within:ring-brand-500 transition-all shrink-0">
           <span className="text-surface-400"><IconSearch /></span>
           <input
             type="text"
             placeholder="Пошук (ім'я, email, деталі)..."
             className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200 placeholder-surface-400"
             value={searchTerm}
             onChange={e => setSearchTerm(e.target.value)}
           />
         </div>
         
         <div className="flex gap-4 w-full overflow-x-auto custom-scrollbar pb-2 xl:pb-0">
            <select value={actionFilter} onChange={e=>setActionFilter(e.target.value)} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2.5 text-sm font-bold outline-none cursor-pointer min-w-[150px]">
               {actionTypes.map(a => <option key={a} value={a}>{a === 'ALL' ? 'Всі типи дій' : a}</option>)}
            </select>
            <select value={moduleFilter} onChange={e=>setModuleFilter(e.target.value)} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2.5 text-sm font-bold outline-none cursor-pointer min-w-[150px]">
               {uniqueModules.map(m => <option key={m} value={m}>{m === 'ALL' ? 'Всі модулі' : m}</option>)}
            </select>
            <select value={userFilter} onChange={e=>setUserFilter(e.target.value)} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2.5 text-sm font-bold outline-none cursor-pointer min-w-[200px]">
               <option value="ALL">Всі користувачі</option>
               {uniqueUsers.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
         </div>
      </div>

      {/* Table */}
      <div className="premium-card overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar min-h-[500px]">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-800">
              <tr>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Timestamp</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">User</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Action Type</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Module</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px] w-1/2">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
              {sortedLogs.map(log => (
                <tr key={log.id} className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                  <td className="px-6 py-4">
                     <div className="text-xs font-mono font-bold text-surface-600 dark:text-surface-400">{new Date(log.timestamp).toLocaleDateString('uk-UA')}</div>
                     <div className="text-[10px] font-mono font-bold text-surface-400 mt-0.5">{new Date(log.timestamp).toLocaleTimeString('uk-UA')}</div>
                  </td>
                  <td className="px-6 py-4 font-bold text-surface-800 dark:text-surface-200">{log.userEmail}</td>
                  <td className="px-6 py-4">
                     <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider border shadow-sm ${getActionStyles(log.action)}`}>
                        {log.action}
                     </span>
                  </td>
                  <td className="px-6 py-4 font-bold text-surface-600 dark:text-surface-400 uppercase tracking-widest text-[10px]">{log.entity}</td>
                  <td className="px-6 py-4">
                     <div className="text-xs font-semibold text-surface-700 dark:text-surface-300 whitespace-pre-wrap leading-relaxed max-w-2xl bg-surface-50/50 dark:bg-surface-800/30 p-3 rounded-xl border border-surface-100 dark:border-surface-700/50">
                       {log.details}
                     </div>
                  </td>
                </tr>
              ))}
              {sortedLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center text-surface-400 font-bold uppercase tracking-widest">
                    Не знайдено жодного запису
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// AI TEMPLATES (KNOWLEDGE BASE) MODULE
// ==========================================
const AITemplateFlipCard: React.FC<{ template: QnA, onEdit: () => void, onDelete: () => void }> = ({ template, onEdit, onDelete }) => {
  const { factories } = useStore();
  const [isFlipped, setIsFlipped] = useState(false);
  const [touchStartPos, setTouchStartPos] = useState<{x: number, y: number} | null>(null);

  const factory = factories.find(f => f.id === template.conditions?.factoryId);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartPos({ x: e.targetTouches[0].clientX, y: e.targetTouches[0].clientY });
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartPos) return;
    const diffX = touchStartPos.x - e.changedTouches[0].clientX;
    const diffY = touchStartPos.y - e.changedTouches[0].clientY;
    if (Math.abs(diffY) > Math.abs(diffX) || Math.abs(diffY) > 30) return;
    if (diffX > 50 && !isFlipped) setIsFlipped(true); 
    if (diffX < -50 && isFlipped) setIsFlipped(false); 
    setTouchStartPos(null);
  };
  const flipToBack = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a, .no-flip')) return;
    setIsFlipped(true);
  };

  return (
    <div style={{ perspective: '1500px' }} className="w-full h-[400px] relative z-10 group" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
       <div style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)', transition: 'transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1)' }} className="w-full h-full relative">
         
         {/* FRONT SIDE */}
         <div style={{ backfaceVisibility: 'hidden', zIndex: isFlipped ? 1 : 2, pointerEvents: isFlipped ? 'none' : 'auto' }} className={`absolute inset-0 w-full h-full premium-card p-6 hover:shadow-xl transition-all flex flex-col overflow-hidden cursor-pointer border-t-4 ${template.isActive ? 'border-t-brand-500 border border-surface-200 dark:border-surface-800' : 'border-t-surface-300 border border-surface-200 dark:border-surface-800 opacity-80'}`} onClick={flipToBack}>
            
            <div className="flex justify-between items-start mb-4 shrink-0">
               <span className={`px-2.5 py-1 rounded text-[10px] font-black uppercase tracking-widest border ${template.isActive ? 'bg-brand-50 text-brand-600 border-brand-200 dark:bg-brand-500/10 dark:border-brand-500/30 dark:text-brand-400' : 'bg-surface-100 text-surface-500 border-surface-200 dark:bg-surface-800 dark:border-surface-700'}`}>
                 {template.isActive ? 'Active' : 'Inactive'}
               </span>
               <div className="flex items-center gap-2">
                 <span className="bg-surface-100 dark:bg-surface-800 text-surface-500 text-[10px] font-black px-2 py-1 rounded shadow-sm">Pri: {template.priority}</span>
                 <span className="text-xl leading-none shadow-sm" title={`Language: ${template.language}`}>
                   {template.language === 'uk' ? '🇺🇦' : template.language === 'en' ? '🇬🇧' : template.language === 'ru' ? '🇷🇺' : template.language === 'cz' ? '🇨🇿' : '🌐'}
                 </span>
               </div>
            </div>

            <div className="mb-4">
              <h3 className="text-lg font-black text-surface-900 dark:text-white leading-tight mb-2 line-clamp-2">{template.title}</h3>
              <div className="text-[10px] font-bold text-surface-500 uppercase tracking-widest bg-surface-50 dark:bg-surface-800 inline-block px-2 py-1 rounded-md border border-surface-100 dark:border-surface-700">{template.category}</div>
            </div>

            <div className="flex-1 overflow-hidden relative">
              <p className="text-sm font-semibold text-surface-600 dark:text-surface-400 line-clamp-4">{template.answer}</p>
              <div className="absolute bottom-0 left-0 w-full h-8 bg-gradient-to-t from-white dark:from-surface-900 to-transparent"></div>
            </div>

            <div className="mt-4 pt-3 border-t border-surface-100 dark:border-surface-800 flex justify-between items-center shrink-0 no-flip">
               <div className="flex items-center gap-1.5 text-xs font-bold text-brand-600 dark:text-brand-400">
                 <IconBot /> <span className="uppercase tracking-widest text-[9px]">{template.triggers.length} Тригерів</span>
               </div>
               <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="p-2 bg-surface-100 dark:bg-surface-800 text-surface-500 hover:text-brand-600 dark:hover:text-brand-400 rounded-xl transition-colors">
                 <IconEdit />
               </button>
            </div>
            
            <div className="absolute bottom-2 left-1/2 -transurface-x-1/2 text-[8px] font-black uppercase tracking-widest text-surface-300 dark:text-surface-600 flex items-center gap-1 pointer-events-none">
              Деталі на звороті
            </div>
         </div>

         {/* BACK SIDE */}
         <div style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', zIndex: isFlipped ? 2 : 1, pointerEvents: isFlipped ? 'auto' : 'none' }} className="absolute inset-0 w-full h-full bg-surface-50 dark:bg-surface-950 rounded-[2rem] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.1)] border border-surface-300 dark:border-surface-700 flex flex-col overflow-hidden">
            
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-surface-200 dark:border-surface-800 shrink-0">
               <button onClick={() => setIsFlipped(false)} className="p-2 bg-white dark:bg-surface-800 text-surface-500 hover:text-brand-600 rounded-xl shadow-sm transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg></button>
               <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-xs">Деталі Шаблону</h3>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-1 text-sm pb-4" style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
               
               <div>
                 <span className="text-[10px] font-black uppercase tracking-widest text-surface-400 block mb-1">Тригери (Ключові слова)</span>
                 <div className="flex flex-wrap gap-1.5">
                   {template.triggers.map(t => (
                     <span key={t} className="bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider">{t}</span>
                   ))}
                 </div>
               </div>

               {(template.conditions?.factoryId || template.conditions?.workerStatus) && (
                 <div className="bg-white dark:bg-surface-900 p-3 rounded-xl border border-surface-200 dark:border-surface-800 shadow-sm">
                   <span className="text-[10px] font-black uppercase tracking-widest text-surface-400 block mb-2">Умови спрацювання</span>
                   {template.conditions.factoryId && <div className="text-xs font-bold text-surface-700 dark:text-surface-300 mb-1 flex items-center gap-1.5"><IconFactory /> Завод: {factory?.name || '---'}</div>}
                   {template.conditions.workerStatus && <div className="text-xs font-bold text-surface-700 dark:text-surface-300 flex items-center gap-1.5"><IconCheck /> Статус: {template.conditions.workerStatus}</div>}
                 </div>
               )}

               <div>
                 <span className="text-[10px] font-black uppercase tracking-widest text-surface-400 block mb-1">Відповідь AI</span>
                 <div className="bg-white dark:bg-surface-900 p-3 rounded-xl border border-surface-200 dark:border-surface-800 text-surface-700 dark:text-surface-300 font-semibold text-xs whitespace-pre-wrap leading-relaxed">
                   {template.answer}
                 </div>
               </div>

               {template.actions && template.actions.length > 0 && (
                 <div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-surface-400 block mb-1">Дії (Кнопки)</span>
                   <div className="flex flex-col gap-1.5">
                     {template.actions.map(act => (
                       <span key={act} className="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-3 py-1.5 rounded-lg text-xs font-bold border border-emerald-200 dark:border-emerald-900/50 shadow-sm">{act}</span>
                     ))}
                   </div>
                 </div>
               )}
            </div>

            <div className="pt-3 border-t border-surface-200 dark:border-surface-800 shrink-0">
               <button onClick={onDelete} className="w-full text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-colors border border-transparent hover:border-red-200 dark:hover:border-red-900/50">Видалити шаблон</button>
            </div>
         </div>

       </div>
    </div>
  );
};

const AITemplatesModule: React.FC<{ user: User }> = ({ user }) => {
  const { qna, factories, aiLogs, addQnA, updateQnA } = useStore();
  const [activeTab, setActiveTab] = useState<'TEMPLATES' | 'LOGS'>('TEMPLATES');
  
  // Template Search/Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLang, setFilterLang] = useState<string>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<QnA>>({});

  const filteredQnA = React.useMemo(() => {
    let list = qna;
    if (user?.role === 'COORDINATOR') {
        const myFactories = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
        const myFactoryIds = myFactories.map(f => f.id);
        list = list.filter(q => !q.conditions?.factoryId || myFactoryIds.includes(q.conditions.factoryId));
    }

    return list.filter(q => {
        const matchSearch = q.title?.toLowerCase().includes(searchTerm.toLowerCase()) || q.category?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchLang = filterLang === 'ALL' || q.language === filterLang;
        return matchSearch && matchLang;
    });
  }, [qna, searchTerm, filterLang, user, factories]);

  const unresolvedLogs = aiLogs.filter(l => !l.isResolved).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const { deleteQnA } = useStore();

  const confirmDeleteTemplate = () => {
    if (!templateToDelete) return;
    try {
      deleteQnA(templateToDelete);
      toast.success('Шаблон видалено');
    } catch (error) {
      toast.error('Помилка при видаленні шаблону');
    } finally {
      setTemplateToDelete(null);
    }
  };

  const openModal = (template?: QnA) => {
    if (template) {
      setEditingId(template.id);
      setFormData(template);
    } else {
      setEditingId(null);
      setFormData({
        title: '', category: '', language: 'uk', triggers: [], answer: '', priority: 5, isActive: true, actions: []
      });
    }
    setShowModal(true);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.answer) return;

    if (editingId) {
      updateQnA(editingId, formData as QnA);
    } else {
      addQnA({
        ...(formData as Omit<QnA, 'id'|'createdAt'>),
        createdBy: 'Owner', // Should be dynamic based on current user
      });
    }
    setShowModal(false);
  };

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Шаблони AI</h1>
          <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Шаблони відповідей для AI асистента працівників</p>
        </div>
        <button onClick={() => openModal()} className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl text-sm font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 whitespace-nowrap">
          + Додати шаблон
        </button>
      </div>

      <div className="flex border-b border-surface-200 dark:border-surface-800">
         <button onClick={() => setActiveTab('TEMPLATES')} className={`py-3 px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 ${activeTab === 'TEMPLATES' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
           Шаблони ({qna.length})
         </button>
         <button onClick={() => setActiveTab('LOGS')} className={`py-3 px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'LOGS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
           Невирішені питання
           {unresolvedLogs.length > 0 && <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[9px]">{unresolvedLogs.length}</span>}
         </button>
      </div>

      {activeTab === 'TEMPLATES' ? (
        <>
          <div className="flex flex-col sm:flex-row gap-4">
             <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full sm:w-80 shadow-sm focus-within:ring-2 focus-within:ring-brand-500 transition-all">
               <span className="text-surface-400"><IconSearch /></span>
               <input type="text" placeholder="Пошук (назва, категорія)..." value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200" />
             </div>
             <select value={filterLang} onChange={e=>setFilterLang(e.target.value)} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 text-sm font-bold outline-none cursor-pointer">
               <option value="ALL">Всі мови</option>
               <option value="uk">Українська (UK)</option>
               <option value="ru">Російська (RU)</option>
               <option value="en">Англійська (EN)</option>
               <option value="cz">Чеська (CZ)</option>
             </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredQnA.map(template => (
              <AITemplateFlipCard 
                key={template.id} 
                template={template} 
                onEdit={() => openModal(template)} 
                onDelete={() => setTemplateToDelete(template.id)}
              />
            ))}
            {filteredQnA.length === 0 && (
              <div className="col-span-full p-12 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem]">
                 <p className="text-surface-500 dark:text-surface-400 font-bold text-lg uppercase tracking-widest">Шаблонів не знайдено</p>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="premium-card p-6 min-h-[400px]">
           <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white mb-6">Лог питань, які AI не зрозумів</h3>
           <div className="space-y-4">
             {unresolvedLogs.map(log => (
               <div key={log.id} className="p-4 rounded-2xl border border-red-100 dark:border-red-900/30 bg-red-50/50 dark:bg-red-500/5 shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-black text-red-600 dark:text-red-400 uppercase tracking-widest">Від: {log.workerName}</span>
                    <span className="text-[10px] font-bold text-surface-500">{new Date(log.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="font-bold text-sm text-surface-900 dark:text-white mb-3">"{log.question}"</div>
                  <button onClick={() => {
                    setFormData({
                      title: 'Нова відповідь',
                      category: 'Нова Категорія',
                      language: 'uk',
                      triggers: log.question.split(' ').filter(w => w.length > 3),
                      answer: '',
                      priority: 5,
                      isActive: true,
                      actions: []
                    });
                    setEditingId(null);
                    setShowModal(true);
                  }} className="text-[10px] font-black uppercase tracking-widest bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 px-3 py-1.5 rounded shadow-sm hover:border-brand-400 transition-colors">
                    Створити шаблон на основі цього
                  </button>
               </div>
             ))}
             {unresolvedLogs.length === 0 && <p className="text-surface-500 font-bold p-4 text-center">Немає невирішених питань.</p>}
           </div>
        </div>
      )}
      </div>

      {/* MODAL: ADD/EDIT TEMPLATE */}
      {showModal && (
        <div className="fixed inset-0 bg-surface-900/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="premium-card shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden animate-fade-in-up max-h-[90vh] sm:max-h-[85vh]">
            <div className="p-5 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50 shrink-0">
               <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest">{editingId ? 'Редагувати Шаблон' : 'Новий Шаблон'}</h2>
               <button onClick={() => setShowModal(false)} className="text-surface-400 hover:text-red-500 transition-colors"><IconX /></button>
            </div>

            <form onSubmit={handleSaveTemplate} className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
               <div className="p-6 space-y-5 flex-1">
                 <div className="grid grid-cols-2 gap-4">
                   <div>
                     <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Назва шаблону *</label>
                     <input value={formData.title} onChange={e=>setFormData({...formData, title: e.target.value})} required className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500" />
                   </div>
                   <div>
                     <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Категорія</label>
                     <input value={formData.category} onChange={e=>setFormData({...formData, category: e.target.value})} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500" placeholder="Напр: Фінанси" />
                   </div>
                 </div>

                 <div className="grid grid-cols-3 gap-4">
                   <div>
                     <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Мова</label>
                     <select value={formData.language} onChange={e=>setFormData({...formData, language: e.target.value})} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold outline-none">
                       <option value="uk">Українська</option>
                       <option value="ru">Російська</option>
                       <option value="en">English</option>
                       <option value="cz">Čeština</option>
                     </select>
                   </div>
                   <div>
                     <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Пріоритет (1-10)</label>
                     <input type="number" min="1" max="10" value={formData.priority} onChange={e=>setFormData({...formData, priority: Number(e.target.value)})} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none" />
                   </div>
                   <div className="flex items-center mt-6">
                     <label className="flex items-center gap-3 cursor-pointer">
                       <input type="checkbox" checked={formData.isActive} onChange={e=>setFormData({...formData, isActive: e.target.checked})} className="w-5 h-5 rounded text-brand-600 focus:ring-brand-500 cursor-pointer" />
                       <span className="text-sm font-bold text-surface-900 dark:text-white">Шаблон Активний</span>
                     </label>
                   </div>
                 </div>

                 <div className="pt-3 border-t border-surface-100 dark:border-surface-800">
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-1">Тригери (слова через кому) *</label>
                   <textarea value={formData.triggers?.join(', ')} onChange={e=>setFormData({...formData, triggers: e.target.value.split(',').map(s=>s.trim()).filter(Boolean)})} required rows={2} className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl p-3 text-sm font-bold outline-none focus:border-brand-500 resize-none custom-scrollbar" placeholder="аванс, гроші, zaloha..." />
                   <p className="text-[9px] text-surface-400 mt-1 font-bold">Якщо користувач напише одне з цих слів, спрацює шаблон.</p>
                 </div>

                 <div className="bg-surface-50 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-200 dark:border-surface-700">
                   <span className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-3">Умови (Опціонально)</span>
                   <div className="grid grid-cols-2 gap-4">
                     <div>
                       <label className="text-[9px] font-bold uppercase text-surface-400">Тільки для заводу:</label>
                       <select value={formData.conditions?.factoryId || ''} onChange={e=>setFormData({...formData, conditions: {...formData.conditions, factoryId: e.target.value || undefined}})} className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-lg px-2 py-2 text-xs font-bold outline-none">
                         <option value="">Всі заводи</option>
                         {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                       </select>
                     </div>
                     <div>
                       <label className="text-[9px] font-bold uppercase text-surface-400">Тільки для статусу:</label>
                       <select value={formData.conditions?.workerStatus || ''} onChange={e=>setFormData({...formData, conditions: {...formData.conditions, workerStatus: e.target.value as any || undefined}})} className="w-full mt-1 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-lg px-2 py-2 text-xs font-bold outline-none">
                         <option value="">Всі статуси</option>
                         <option value="ACTIVE">Тільки Працюючі</option>
                         <option value="INACTIVE">Тільки Звільнені</option>
                       </select>
                     </div>
                   </div>
                 </div>

                 <div>
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-1">Текст відповіді *</label>
                   <textarea value={formData.answer} onChange={e=>setFormData({...formData, answer: e.target.value})} required rows={4} className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl p-3 text-sm font-medium outline-none focus:border-brand-500 resize-none custom-scrollbar" placeholder="Напишіть готову відповідь тут..." />
                 </div>

                 <div>
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-2">Швидкі Дії (Кнопки для працівника)</label>
                   <div className="flex flex-col gap-2">
                     {[
                       { val: 'REQUEST_ADVANCE', label: '💸 Заявка на аванс' },
                       { val: 'SHOW_HOUSING', label: '🏠 Показати житло' },
                       { val: 'CONTACT_COORD', label: '📞 Контакти координатора' }
                     ].map(act => {
                       const isChecked = formData.actions?.includes(act.val as AIAction);
                       return (
                         <label key={act.val} className="flex items-center gap-3 cursor-pointer">
                           <input type="checkbox" checked={isChecked} onChange={(e) => {
                             const arr = formData.actions || [];
                             setFormData({...formData, actions: e.target.checked ? [...arr, act.val as AIAction] : arr.filter(a => a !== act.val)});
                           }} className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500" />
                           <span className="text-sm font-bold text-surface-700 dark:text-surface-300">{act.label}</span>
                         </label>
                       )
                     })}
                   </div>
                 </div>
               </div>
                 
               <div className="p-6 pt-4 mt-6 border-t border-surface-100/50 dark:border-surface-800/50 flex justify-end gap-3 shrink-0 sticky bottom-0 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl z-10 py-2">
                 <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs font-black uppercase tracking-widest text-surface-500 hover:text-surface-800 dark:hover:text-surface-300 transition-colors">Скасувати</button>
                 <button type="submit" className="bg-brand-600 text-white text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl shadow-lg hover:bg-brand-700 active:scale-95 transition-all">Зберегти шаблон</button>
               </div>
            </form>
          </div>
        </div>
      )}
      {templateToDelete && (
        <ConfirmationModal
          isOpen={!!templateToDelete}
          onClose={() => setTemplateToDelete(null)}
          onConfirm={confirmDeleteTemplate}
          title="Видалити шаблон"
          message="Ви впевнені, що хочете видалити цей шаблон?"
          confirmText="Видалити"
          cancelText="Скасувати"
          type="danger"
        />
      )}
       {templateToDelete && (
        <ConfirmationModal
          isOpen={!!templateToDelete}
          onClose={() => setTemplateToDelete(null)}
          onConfirm={confirmDeleteTemplate}
          title="Видалити шаблон"
          message="Ви впевнені, що хочете видалити цей шаблон?"
          confirmText="Видалити"
          cancelText="Скасувати"
          type="danger"
        />
      )}
    </>
  );
};

const SettingsModule: React.FC<{ user: User }> = ({ user }) => {
  const { registrationLinks, users, factories, housing, toggleWorkerAccess, resetWorkerPassword, regenerateGlobalLink, toggleGlobalLinkStatus, updateGlobalLinkBindings, generateInviteLink, updateInviteLinkStatus, deleteUser, updateFactory, updateHousing } = useStore();
  const [activeTab, setActiveTab] = useState<'LINKS' | 'ACCESS' | 'COORD_LINKS' | 'COORD_ACCESS'>('LINKS');
  const [assignModalCoord, setAssignModalCoord] = useState<User | null>(null);
  const [quickInviteRole, setQuickInviteRole] = useState<Role>('WORKER');
  const [quickInviteFactory, setQuickInviteFactory] = useState<string | undefined>(undefined);
  const [quickInviteHousing, setQuickInviteHousing] = useState<string | undefined>(undefined);
  const [coordLinkFactoryId, setCoordLinkFactoryId] = useState<string | undefined>(undefined);
  const [coordWorkerFactory, setCoordWorkerFactory] = useState<string | undefined>(undefined);
  const [coordWorkerHousing, setCoordWorkerHousing] = useState<string | undefined>(undefined);
  const [userToReset, setUserToReset] = useState<User | null>(null);
  const [showRegenGlobalConfirm, setShowRegenGlobalConfirm] = useState(false);
  const [coordToDelete, setCoordToDelete] = useState<string | null>(null);

  const globalLink = registrationLinks.find(l => l.isGlobal);
  const coordLinks = registrationLinks.filter(l => !l.isGlobal && l.role === 'COORDINATOR');
  const myWorkerLinks = registrationLinks
    .filter(l => !l.isGlobal && l.role === 'WORKER' && l.createdBy === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const coordinatorFactories = useMemo(() => {
    if (user.role !== 'COORDINATOR') return [];
    return factories.filter(
      f => f.coordinatorId === user.id || (f.coordinatorIds || []).includes(user.id)
    );
  }, [user.role, user.id, factories]);

  const ownerQuickHousingOptions = useMemo(() => {
    if (!quickInviteFactory) return [];
    const f = factories.find(x => x.id === quickInviteFactory);
    if (f?.assignedHousingIds?.length) {
      return housing.filter(h => f.assignedHousingIds!.includes(h.id));
    }
    return housing;
  }, [quickInviteFactory, factories, housing]);

  const coordWorkerHousingOptions = useMemo(() => {
    if (!coordWorkerFactory) return [];
    const f = factories.find(x => x.id === coordWorkerFactory);
    if (f?.assignedHousingIds?.length) {
      const linked = housing.filter(h => f.assignedHousingIds!.includes(h.id));
      if (linked.length) return linked;
    }
    return housing.filter(h => h.coordinatorId === user.id);
  }, [coordWorkerFactory, factories, housing, user.id]);

  const copyToClipboard = (token: string) => {
    const url = `${window.location.origin}${window.location.pathname}?register=${token}`;
    navigator.clipboard.writeText(url);
    toast.success('Посилання скопійовано');
  };

  const handleResetPassword = (w: User) => {
    setUserToReset(w);
  };

  const confirmResetPassword = () => {
    if (!userToReset) return;
    try {
      resetWorkerPassword(userToReset.id);
      toast.success(`Тимчасовий пароль згенеровано для ${userToReset.email}`);
    } catch (error) {
      toast.error('Помилка при скиданні пароля');
    } finally {
      setUserToReset(null);
    }
  };

  const confirmRegenerateGlobalLink = () => {
    try {
      regenerateGlobalLink();
      toast.success('Глобальне посилання оновлено');
    } catch (error) {
      toast.error('Помилка при оновленні посилання');
    } finally {
      setShowRegenGlobalConfirm(false);
    }
  };

  const confirmDeleteCoordinator = () => {
    if (!coordToDelete) return;
    try {
      deleteUser(coordToDelete);
      toast.success('Координатора видалено');
    } catch (error) {
      toast.error('Помилка при видаленні координатора');
    } finally {
      setCoordToDelete(null);
    }
  };

  const accessWorkers = users.filter(u => u.role === 'WORKER');

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12 w-full min-w-0 max-w-full overflow-x-hidden">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight leading-tight break-words">Налаштування Доступів</h1>
        <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Управління доступом працівників до додатку</p>
      </div>

      <div className="flex border-b border-surface-200 dark:border-surface-800 overflow-x-auto custom-scrollbar snap-x snap-mandatory -mx-1 px-1 sm:mx-0 sm:px-0">
         <button onClick={() => setActiveTab('LINKS')} className={`py-3 px-3 sm:px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 whitespace-nowrap shrink-0 snap-start ${activeTab === 'LINKS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
           Посилання працівників
         </button>
         <button onClick={() => setActiveTab('ACCESS')} className={`py-3 px-3 sm:px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 whitespace-nowrap shrink-0 snap-start ${activeTab === 'ACCESS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
           Доступи працівників
         </button>
         {user.role === 'OWNER' && (
           <>
             <button onClick={() => setActiveTab('COORD_LINKS')} className={`py-3 px-3 sm:px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 whitespace-nowrap shrink-0 snap-start ${activeTab === 'COORD_LINKS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
               Посилання координаторів
             </button>
             <button onClick={() => setActiveTab('COORD_ACCESS')} className={`py-3 px-3 sm:px-6 text-xs font-black uppercase tracking-widest transition-colors border-b-2 whitespace-nowrap shrink-0 snap-start ${activeTab === 'COORD_ACCESS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-800 dark:hover:text-surface-200'}`}>
               Доступи координаторів
             </button>
           </>
         )}
      </div>

      {activeTab === 'LINKS' && (
        <div className="space-y-6">
          {/* Quick Invite Section */}
          {user.role === 'OWNER' && (
            <div className="premium-card p-4 sm:p-6 border-brand-200 dark:border-brand-500/30 bg-brand-50/30 dark:bg-brand-500/5">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/20">
                  <IconUsers />
                </div>
                <div>
                  <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Швидке запрошення</h2>
                  <p className="text-xs font-bold text-surface-500 uppercase tracking-widest">Створіть посилання для миттєвого підключення</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Роль користувача</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button 
                      type="button"
                      onClick={() => { setQuickInviteRole('WORKER'); setQuickInviteHousing(undefined); }}
                      className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all border w-full ${quickInviteRole === 'WORKER' ? 'bg-brand-600 text-white border-brand-600 shadow-md' : 'bg-white dark:bg-surface-800 text-surface-600 border-surface-200 dark:border-surface-700 hover:border-brand-300'}`}
                    >
                      Працівник
                    </button>
                    <button 
                      type="button"
                      onClick={() => { setQuickInviteRole('COORDINATOR'); setQuickInviteHousing(undefined); }}
                      className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all border w-full ${quickInviteRole === 'COORDINATOR' ? 'bg-brand-600 text-white border-brand-600 shadow-md' : 'bg-white dark:bg-surface-800 text-surface-600 border-surface-200 dark:border-surface-700 hover:border-brand-300'}`}
                    >
                      Координатор
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Завод (обов&apos;язково)</label>
                  <select 
                    className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                    onChange={(e) => {
                      const v = e.target.value || undefined;
                      setQuickInviteFactory(v);
                      setQuickInviteHousing(undefined);
                    }}
                    value={quickInviteFactory || ''}
                  >
                    <option value="">— Оберіть завод —</option>
                    {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
              </div>

              {quickInviteRole === 'WORKER' && (
                <div className="mt-4 space-y-2 w-full max-w-none">
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Житло (опціонально)</label>
                  <select
                    className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                    disabled={!quickInviteFactory}
                    value={quickInviteHousing || ''}
                    onChange={(e) => setQuickInviteHousing(e.target.value || undefined)}
                  >
                    <option value="">— Без житла —</option>
                    {ownerQuickHousingOptions.map(h => (
                      <option key={h.id} value={h.id}>{h.address.split(',')[0]}</option>
                    ))}
                  </select>
                  <p className="text-[10px] font-semibold text-surface-400">Після реєстрації працівник отримає обраний завод і житло в профілі.</p>
                </div>
              )}

              <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center">
                <button 
                  type="button"
                  onClick={() => {
                    if (!quickInviteFactory) {
                      toast.error('Оберіть завод для запрошення');
                      return;
                    }
                    generateInviteLink({
                      role: quickInviteRole,
                      createdBy: user.id,
                      factoryId: quickInviteFactory,
                      housingId: quickInviteRole === 'WORKER' ? quickInviteHousing : undefined,
                      maxUses: quickInviteRole === 'COORDINATOR' ? 1 : 100,
                      isGlobal: false
                    }).then((ok) => {
                      if (ok) toast.success('Посилання згенеровано');
                    });
                  }}
                  className="bg-surface-900 dark:bg-brand-600 text-white py-3.5 px-6 sm:px-8 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-surface-800 dark:hover:bg-brand-500 transition-all shadow-lg active:scale-95 w-full sm:w-auto"
                >
                  Згенерувати посилання
                </button>
              </div>
            </div>
          )}

          {user.role === 'COORDINATOR' && (
            <div className="premium-card p-6 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-500/5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                  <IconUsers />
                </div>
                <div>
                  <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Запрошення працівників</h2>
                  <p className="text-xs font-bold text-surface-500 uppercase tracking-widest">Оберіть завод і за потреби житло — дані потраплять у профіль після реєстрації</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Завод (обов&apos;язково)</label>
                  <select
                    className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-emerald-500 text-surface-900 dark:text-white"
                    value={coordWorkerFactory || ''}
                    onChange={(e) => {
                      setCoordWorkerFactory(e.target.value || undefined);
                      setCoordWorkerHousing(undefined);
                    }}
                  >
                    <option value="">— Оберіть завод —</option>
                    {coordinatorFactories.map(f => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Житло (опціонально)</label>
                  <select
                    className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-emerald-500 text-surface-900 dark:text-white disabled:opacity-50"
                    disabled={!coordWorkerFactory}
                    value={coordWorkerHousing || ''}
                    onChange={(e) => setCoordWorkerHousing(e.target.value || undefined)}
                  >
                    <option value="">— Без житла —</option>
                    {coordWorkerHousingOptions.map(h => (
                      <option key={h.id} value={h.id}>{h.address.split(',')[0]}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                className="mt-4 bg-emerald-700 hover:bg-emerald-800 text-white py-3 px-8 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-lg"
                onClick={async () => {
                  if (!coordWorkerFactory) {
                    toast.error('Оберіть завод для запрошення працівника');
                    return;
                  }
                  const ok = await generateInviteLink({
                    role: 'WORKER',
                    createdBy: user.id,
                    factoryId: coordWorkerFactory,
                    housingId: coordWorkerHousing,
                    maxUses: 100,
                    isGlobal: false
                  });
                  if (ok) toast.success('Посилання згенеровано');
                }}
              >
                Згенерувати посилання для працівника
              </button>

              <div className="mt-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white">
                    Мої посилання для працівників
                  </h3>
                  <span className="text-[10px] font-black uppercase tracking-widest text-surface-500">
                    {myWorkerLinks.length}
                  </span>
                </div>

                {myWorkerLinks.length === 0 ? (
                  <div className="mt-3 text-xs font-bold text-surface-500 bg-white/60 dark:bg-surface-900/40 border border-surface-200 dark:border-surface-800 rounded-2xl p-4">
                    Поки що немає згенерованих посилань. Згенеруйте перше — і воно з’явиться тут одразу.
                  </div>
                ) : (
                  <div className="mt-3 grid gap-3">
                    {myWorkerLinks.slice(0, 6).map(link => (
                      <div key={link.id} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl p-4 shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-1">
                              Статус: <span className="text-surface-900 dark:text-white">{link.status}</span> • Використано: <span className="text-surface-900 dark:text-white">{link.currentUses ?? 0}</span>
                            </div>
                            <code className="block text-emerald-700 dark:text-emerald-400 font-bold text-xs break-all select-all">
                              {window.location.origin}{window.location.pathname}?register={link.token}
                            </code>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(link.token)}
                            className="bg-white dark:bg-surface-800 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-surface-200 dark:border-surface-700 hover:border-emerald-300 dark:hover:border-emerald-500 px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-sm shrink-0 w-full sm:w-auto"
                          >
                            Копіювати
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {globalLink && (
            <div className="premium-card p-8 max-w-4xl relative overflow-hidden">
           
           <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-8 relative z-10">
              <div>
                 <h2 className="text-2xl font-black text-surface-900 dark:text-white uppercase tracking-tight mb-2">Глобальне посилання Worker App</h2>
                 <p className="text-sm font-semibold text-surface-500 dark:text-surface-400 max-w-md">
                   Єдине постійне посилання. Створіть один раз та надсилайте всім новим працівникам для швидкої самореєстрації. Без лімітів.
                 </p>
              </div>
              <span className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border shadow-sm shrink-0 ${globalLink.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30'}`}>
                 {globalLink.status === 'ACTIVE' ? 'Активне' : 'Деактивовано'}
              </span>
           </div>

           <div className="bg-surface-50 dark:bg-surface-800/50 rounded-2xl p-5 border border-surface-200 dark:border-surface-700 flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 shadow-inner relative z-10">
              <code className="text-brand-600 dark:text-brand-400 font-bold text-sm sm:text-base break-all w-full text-center sm:text-left select-all">
                {window.location.origin}{window.location.pathname}?register={globalLink.token}
              </code>
              <button onClick={() => copyToClipboard(globalLink.token)} className="bg-white dark:bg-surface-800 hover:bg-brand-50 dark:hover:bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-surface-200 dark:border-surface-700 hover:border-brand-300 dark:hover:border-brand-500 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-sm shrink-0 w-full sm:w-auto">
                Копіювати
              </button>
           </div>

           <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8 relative z-10">
              <div className="premium-card p-5">
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-2">Дефолтний завод (Опціонально)</label>
                <select 
                  value={globalLink.factoryId || ''} 
                  onChange={e => updateGlobalLinkBindings(e.target.value || undefined, globalLink.housingId)} 
                  className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 cursor-pointer text-surface-900 dark:text-white transition-colors"
                >
                  <option value="">Без прив'язки</option>
                  {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
                <p className="text-[10px] font-semibold text-surface-400 mt-2">Всі зареєстровані будуть автоматично закріплені за цим заводом.</p>
              </div>

              <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl p-5 shadow-sm">
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-2">Дефолтне житло (Опціонально)</label>
                <select 
                  value={globalLink.housingId || ''} 
                  onChange={e => updateGlobalLinkBindings(globalLink.factoryId, e.target.value || undefined)} 
                  className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 cursor-pointer text-surface-900 dark:text-white transition-colors"
                >
                  <option value="">Без прив'язки</option>
                  {housing.map(h => <option key={h.id} value={h.id}>{h.address.split(',')[0]}</option>)}
                </select>
                <p className="text-[10px] font-semibold text-surface-400 mt-2">Всі зареєстровані будуть автоматично закріплені за цим житлом.</p>
              </div>
           </div>

           <div className="flex flex-col sm:flex-row justify-between items-center pt-6 border-t border-surface-100 dark:border-surface-800 gap-4 relative z-10">
              <div className="text-sm font-bold text-surface-500 flex items-center gap-2">
                <IconUsers />
                Зареєстровано: <span className="text-brand-600 dark:text-brand-400 font-black text-lg">{globalLink.currentUses}</span> людей
              </div>
              <div className="flex gap-3 w-full sm:w-auto">
                 <button onClick={toggleGlobalLinkStatus} className={`flex-1 sm:flex-none px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-sm border ${globalLink.status === 'ACTIVE' ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100 dark:bg-amber-900/20 dark:border-amber-700/50 dark:text-amber-400' : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-700/50 dark:text-emerald-400'}`}>
                   {globalLink.status === 'ACTIVE' ? 'Деактивувати' : 'Активувати'}
                 </button>
                 <button onClick={() => setShowRegenGlobalConfirm(true)} className="flex-1 sm:flex-none bg-surface-900 dark:bg-brand-600 text-white hover:bg-surface-800 dark:hover:bg-brand-500 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-md active:scale-95">
                   Перегенерувати
                 </button>
              </div>
           </div>
        </div>
          )}
        </div>
      )}

      {activeTab === 'ACCESS' && (
        <div className="premium-card overflow-hidden">
          {/* Mobile: cards */}
          <div className="md:hidden p-4 space-y-3 pb-24">
            {accessWorkers.map(w => {
              const isBlocked = w.accessStatus === 'BLOCKED';
              const isGlobalLink = w.registeredViaLinkId === globalLink?.id;

              return (
                <div
                  key={w.id}
                  className="bg-white/70 dark:bg-surface-900/40 border border-surface-200 dark:border-surface-800 rounded-2xl p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-black text-surface-900 dark:text-white text-sm break-all">
                        {w.email}
                      </div>
                      <div className="text-[10px] font-bold text-surface-500 mt-1">
                        {w.name} {w.joinedAt ? `• Реєстр: ${w.joinedAt}` : ''}
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-2">
                      <span
                        className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${
                          isBlocked
                            ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                        }`}
                      >
                        {isBlocked ? 'Blocked' : 'Active'}
                      </span>
                      <span
                        className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md border ${
                          isGlobalLink
                            ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 border-brand-100 dark:border-brand-500/20'
                            : 'text-surface-500 bg-surface-100 dark:bg-surface-800 border-surface-200 dark:border-surface-700'
                        }`}
                      >
                        {isGlobalLink ? 'Global link' : 'Вручну / інше'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="text-xs font-bold">
                      {w.hasPassword ? (
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <IconCheck /> Встановлено
                        </span>
                      ) : (
                        <span className="text-amber-500 flex items-center gap-1">
                          <IconX /> Потрібно скинути
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2">
                    <button
                      onClick={() => toggleWorkerAccess(w.id)}
                      className={`w-full px-4 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl shadow-sm transition-colors border ${
                        isBlocked
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-700/50 dark:text-emerald-300'
                          : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:border-red-800/50 dark:text-red-300'
                      }`}
                    >
                      {isBlocked ? 'Розблокувати' : 'Заблокувати'}
                    </button>
                    <button
                      onClick={() => handleResetPassword(w)}
                      className="w-full px-4 py-3 bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-200 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors shadow-sm border border-surface-200 dark:border-surface-700"
                    >
                      Скинути пароль
                    </button>
                  </div>
                </div>
              );
            })}

            {accessWorkers.length === 0 && (
              <div className="p-8 text-center text-surface-500 font-bold uppercase tracking-widest text-xs">
                Немає працівників
              </div>
            )}
          </div>

          {/* Desktop: table */}
          <div className="hidden md:block overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-800">
                <tr>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Email / ПІБ</th>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Джерело</th>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Статус Доступу</th>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Пароль</th>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px] text-right">Управління</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                {accessWorkers.map(w => {
                  const isBlocked = w.accessStatus === 'BLOCKED';
                  const isGlobalLink = w.registeredViaLinkId === globalLink?.id;

                  return (
                    <tr key={w.id} className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-surface-900 dark:text-white">{w.email}</div>
                        <div className="text-[10px] font-bold text-surface-500 mt-0.5">{w.name} • Реєстр: {w.joinedAt}</div>
                      </td>
                      <td className="px-6 py-4">
                         {isGlobalLink ? (
                           <span className="text-[10px] font-black uppercase tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-2.5 py-1 rounded-md border border-brand-100 dark:border-brand-500/20">Global Link</span>
                         ) : (
                           <span className="text-[10px] font-black uppercase tracking-widest text-surface-500 bg-surface-100 dark:bg-surface-800 px-2.5 py-1 rounded-md border border-surface-200 dark:border-surface-700">Вручну / Інше</span>
                         )}
                      </td>
                      <td className="px-6 py-4">
                         {isBlocked ? (
                           <span className="bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-red-200 dark:border-red-500/30">Blocked</span>
                         ) : (
                           <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-emerald-200 dark:border-emerald-500/30">Active</span>
                         )}
                      </td>
                      <td className="px-6 py-4">
                         {w.hasPassword ? (
                           <span className="text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1"><IconCheck /> Встановлено</span>
                         ) : (
                           <span className="text-amber-500 text-xs font-bold flex items-center gap-1"><IconX /> Потрібно скинути</span>
                         )}
                      </td>
                      <td className="px-6 py-4 flex justify-end gap-2">
                        <button onClick={() => toggleWorkerAccess(w.id)} className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-md shadow-sm transition-colors border ${isBlocked ? 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100' : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'}`}>
                          {isBlocked ? 'Розблокувати' : 'Заблокувати'}
                        </button>
                        <button onClick={() => handleResetPassword(w)} className="px-3 py-1.5 bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 text-[10px] font-black uppercase tracking-widest rounded-md hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors shadow-sm">
                          Скинути Пароль
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {accessWorkers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-surface-500 font-bold uppercase tracking-widest">
                      Немає працівників
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'COORD_LINKS' && user.role === 'OWNER' && (
        <div className="premium-card p-4 sm:p-6 w-full min-w-0 max-w-full overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 min-w-0">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight leading-tight break-words">Посилання для координаторів</h2>
              <p className="text-xs font-bold text-surface-500 mt-1 break-words">Спочатку оберіть завод — новий координатор отримає його в профілі після реєстрації</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end w-full lg:w-auto min-w-0">
              <div className="space-y-1 w-full sm:min-w-[220px] min-w-0">
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Завод *</label>
                <select
                  className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold text-surface-900 dark:text-white"
                  value={coordLinkFactoryId || ''}
                  onChange={(e) => setCoordLinkFactoryId(e.target.value || undefined)}
                >
                  <option value="">— Оберіть —</option>
                  {factories.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
              <button 
                type="button"
                onClick={() => {
                  if (!coordLinkFactoryId) {
                    toast.error('Оберіть завод для майбутнього координатора');
                    return;
                  }
                  generateInviteLink({
                    role: 'COORDINATOR',
                    createdBy: user.id,
                    factoryId: coordLinkFactoryId,
                    maxUses: 1,
                    isGlobal: false
                  });
                  toast.success('Посилання згенеровано');
                }}
                className="bg-brand-600 text-white px-4 py-3 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest hover:bg-brand-700 transition-colors w-full sm:w-auto min-w-0 leading-tight"
              >
                <span className="sm:hidden">+ Згенерувати</span>
                <span className="hidden sm:inline">+ Згенерувати посилання</span>
              </button>
            </div>
          </div>
          
          <div className="space-y-4">
            {coordLinks.map(link => (
              <div key={link.id} className="p-4 rounded-2xl border border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-800/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex-1 min-w-0 w-full">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border ${
                      link.status === 'PENDING' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                      link.status === 'REGISTERED' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                      'bg-surface-200 text-surface-600 border-surface-300'
                    }`}>
                      {link.status}
                    </span>
                    <span className="text-xs font-bold text-surface-500">Створено: {new Date(link.createdAt).toLocaleDateString()}</span>
                    {link.factoryId && (
                      <span className="text-[10px] font-black uppercase tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-2 py-0.5 rounded border border-brand-100 dark:border-brand-500/20">
                        Завод: {factories.find(f => f.id === link.factoryId)?.name || link.factoryId.slice(0, 8)}
                      </span>
                    )}
                  </div>
                  <code className="text-brand-600 dark:text-brand-400 font-bold text-xs sm:text-sm block mt-2 break-all select-all">
                    {window.location.origin}{window.location.pathname}?register={link.token}
                  </code>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
                  <button 
                    onClick={() => copyToClipboard(link.token)}
                    className="px-4 py-2 bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 rounded-lg text-xs font-bold text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-600 transition-colors w-full sm:w-auto"
                  >
                    Копіювати
                  </button>
                  {link.status === 'PENDING' && (
                    <button 
                      onClick={() => updateInviteLinkStatus(link.id, 'INACTIVE')}
                      className="px-4 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors w-full sm:w-auto"
                    >
                      Деактивувати
                    </button>
                  )}
                </div>
              </div>
            ))}
            {coordLinks.length === 0 && (
              <div className="text-center py-8 text-surface-500 font-bold uppercase tracking-widest text-sm">
                Немає згенерованих посилань
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'COORD_ACCESS' && user.role === 'OWNER' && (
        <div className="premium-card overflow-hidden w-full min-w-0 max-w-full">
          <div className="md:hidden p-4 space-y-3 pb-24">
            {users
              .filter(u => u.role === 'COORDINATOR')
              .map(coord => {
                const isBlocked = coord.accessStatus === 'BLOCKED';
                const assignedFactories = factories.filter(f => f.coordinatorId === coord.id || f.coordinatorIds?.includes(coord.id));
                const assignedHousing = housing.filter(h => h.coordinatorId === coord.id);
                return (
                  <div
                    key={coord.id}
                    className="bg-white/70 dark:bg-surface-900/40 border border-surface-200 dark:border-surface-800 rounded-2xl p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="min-w-0">
                        <div className="font-black text-surface-900 dark:text-white text-sm break-words">{coord.name}</div>
                        <div className="text-[10px] font-bold text-surface-500 mt-1 break-all">{coord.email}</div>
                        <div className="text-[10px] font-bold text-surface-500 mt-0.5">{coord.phone || '—'}</div>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${
                          isBlocked
                            ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                        }`}
                      >
                        {isBlocked ? 'Заблокований' : 'Активний'}
                      </span>
                    </div>
                    <div className="mt-3 text-xs font-bold text-surface-600 dark:text-surface-300">
                      Заводів: {assignedFactories.length} · Житла: {assignedHousing.length}
                    </div>
                    <div className="mt-4 grid grid-cols-1 gap-2">
                      <button
                        onClick={() => setAssignModalCoord(coord)}
                        className="w-full px-4 py-3 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 text-[10px] font-black uppercase tracking-widest rounded-xl shadow-sm border border-brand-100 dark:border-brand-500/30"
                      >
                        Призначення
                      </button>
                      <button
                        onClick={() => toggleWorkerAccess(coord.id)}
                        className={`w-full px-4 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl shadow-sm border ${
                          isBlocked
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                        }`}
                      >
                        {isBlocked ? 'Розблокувати' : 'Заблокувати'}
                      </button>
                      <button
                        onClick={() => setCoordToDelete(coord.id)}
                        className="w-full px-4 py-3 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-700"
                      >
                        Видалити
                      </button>
                    </div>
                  </div>
                );
              })}
            {users.filter(u => u.role === 'COORDINATOR').length === 0 && (
              <div className="p-8 text-center text-surface-500 font-bold uppercase tracking-widest text-xs">
                Немає координаторів
              </div>
            )}
          </div>
          <div className="hidden md:block overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-800">
                <tr>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Координатор</th>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Контакти</th>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Статус</th>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Призначення</th>
                  <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px] text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                {users.filter(u => u.role === 'COORDINATOR').map(coord => {
                  const isBlocked = coord.accessStatus === 'BLOCKED';
                  const assignedFactories = factories.filter(f => f.coordinatorId === coord.id || f.coordinatorIds?.includes(coord.id));
                  const assignedHousing = housing.filter(h => h.coordinatorId === coord.id);

                  return (
                    <tr key={coord.id} className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-surface-900 dark:text-white">{coord.name}</div>
                        <div className="text-[10px] font-bold text-surface-500 mt-0.5">Реєстр: {coord.joinedAt}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-surface-700 dark:text-surface-300">{coord.email}</div>
                        <div className="text-[10px] font-bold text-surface-500 mt-0.5">{coord.phone || '---'}</div>
                      </td>
                      <td className="px-6 py-4">
                         {isBlocked ? (
                           <span className="bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-red-200 dark:border-red-500/30">Заблокований</span>
                         ) : (
                           <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-emerald-200 dark:border-emerald-500/30">Активний</span>
                         )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs font-bold text-surface-700 dark:text-surface-300">Заводів: {assignedFactories.length}</div>
                        <div className="text-xs font-bold text-surface-700 dark:text-surface-300">Житла: {assignedHousing.length}</div>
                      </td>
                      <td className="px-6 py-4 flex justify-end gap-2">
                        <button onClick={() => setAssignModalCoord(coord)} className="px-3 py-1.5 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 text-[10px] font-black uppercase tracking-widest rounded-md hover:bg-brand-100 dark:hover:bg-brand-900/40 transition-colors shadow-sm">
                          Призначення
                        </button>
                        <button onClick={() => toggleWorkerAccess(coord.id)} className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-md shadow-sm transition-colors border ${isBlocked ? 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100' : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'}`}>
                          {isBlocked ? 'Розблокувати' : 'Заблокувати'}
                        </button>
                        <button onClick={() => setCoordToDelete(coord.id)} className="px-3 py-1.5 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-md hover:bg-red-700 transition-colors shadow-sm">
                          Видалити
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {users.filter(u => u.role === 'COORDINATOR').length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-surface-500 font-bold uppercase tracking-widest">
                      Немає координаторів
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>

      {assignModalCoord && (
        <div className="fixed inset-0 bg-surface-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="premium-card shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Призначення ресурсів</h3>
                <p className="text-xs font-bold text-surface-500 mt-1">Координатор: {assignModalCoord.name}</p>
              </div>
              <button onClick={() => setAssignModalCoord(null)} className="p-2 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 transition-colors">
                <IconX />
              </button>
            </div>
            <div className="p-6 space-y-6 flex-1 overflow-y-auto custom-scrollbar">
              <div>
                <h4 className="text-sm font-black text-surface-900 dark:text-white uppercase tracking-widest mb-3">Заводи</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {factories.map(f => {
                    const isAssigned = f.coordinatorId === assignModalCoord.id || f.coordinatorIds?.includes(assignModalCoord.id);
                    return (
                      <label key={f.id} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${isAssigned ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10 shadow-sm' : 'border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 hover:border-brand-300'}`}>
                        <input 
                          type="checkbox" 
                          className="hidden" 
                          checked={isAssigned}
                          onChange={() => {
                            const newIds = isAssigned 
                              ? (f.coordinatorIds || []).filter(id => id !== assignModalCoord.id)
                              : [...(f.coordinatorIds || []), assignModalCoord.id];
                            updateFactory(f.id, { coordinatorIds: newIds, coordinatorId: newIds[0] || undefined });
                          }}
                        />
                        <div className={`w-5 h-5 rounded flex items-center justify-center border-2 shrink-0 transition-colors ${isAssigned ? 'bg-brand-500 border-brand-500 text-white' : 'bg-white dark:bg-surface-900 border-surface-300 dark:border-surface-600 text-transparent'}`}>
                          <IconCheck />
                        </div>
                        <div className="overflow-hidden">
                          <div className="text-sm font-bold text-surface-900 dark:text-white truncate">{f.name}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <h4 className="text-sm font-black text-surface-900 dark:text-white uppercase tracking-widest mb-3">Житло</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {housing.map(h => {
                    const isAssigned = h.coordinatorId === assignModalCoord.id;
                    return (
                      <label key={h.id} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${isAssigned ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10 shadow-sm' : 'border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 hover:border-brand-300'}`}>
                        <input 
                          type="checkbox" 
                          className="hidden" 
                          checked={isAssigned}
                          onChange={() => {
                            updateHousing(h.id, { coordinatorId: isAssigned ? undefined : assignModalCoord.id });
                          }}
                        />
                        <div className={`w-5 h-5 rounded flex items-center justify-center border-2 shrink-0 transition-colors ${isAssigned ? 'bg-brand-500 border-brand-500 text-white' : 'bg-white dark:bg-surface-900 border-surface-300 dark:border-surface-600 text-transparent'}`}>
                          <IconCheck />
                        </div>
                        <div className="overflow-hidden">
                          <div className="text-sm font-bold text-surface-900 dark:text-white truncate">{h.address.split(',')[0]}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-surface-100 dark:border-surface-800 flex justify-end shrink-0 sticky bottom-0 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl z-10 py-2">
              <button onClick={() => setAssignModalCoord(null)} className="bg-brand-600 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-brand-700 transition-colors">
                Готово
              </button>
            </div>
          </div>
        </div>
      )}
      {userToReset && (
        <ConfirmationModal
          isOpen={!!userToReset}
          onClose={() => setUserToReset(null)}
          onConfirm={confirmResetPassword}
          title="Скинути пароль"
          message={`Згенерувати новий пароль для ${userToReset.email}?`}
          confirmText="Скинути"
          cancelText="Скасувати"
          type="warning"
        />
      )}
      {showRegenGlobalConfirm && (
        <ConfirmationModal
          isOpen={showRegenGlobalConfirm}
          onClose={() => setShowRegenGlobalConfirm(false)}
          onConfirm={confirmRegenerateGlobalLink}
          title="Перегенерувати посилання"
          message="Старе посилання перестане працювати. Ви впевнені?"
          confirmText="Перегенерувати"
          cancelText="Скасувати"
          type="warning"
        />
      )}
      {coordToDelete && (
        <ConfirmationModal
          isOpen={!!coordToDelete}
          onClose={() => setCoordToDelete(null)}
          onConfirm={confirmDeleteCoordinator}
          title="Видалити координатора"
          message="Ви впевнені, що хочете видалити цього координатора?"
          confirmText="Видалити"
          cancelText="Скасувати"
          type="danger"
        />
      )}
    </>
  );
};

const AdminPage: React.FC<{ user: User; initialTab?: string }> = ({ user, initialTab }) => {
  const [tab, setTab] = useState<'AUDIT' | 'BLACKLIST' | 'KB' | 'SETTINGS'>((initialTab as any) || 'AUDIT');

  if (user.role !== 'OWNER' && user.role !== 'COORDINATOR') {
    return <div className="p-6 text-red-500 font-bold bg-red-50 dark:bg-red-500/10 rounded-xl m-6 border border-red-200 dark:border-red-500/20 text-center uppercase tracking-widest">Access Denied.</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in-up pb-12 relative w-full min-w-0 max-w-full overflow-x-hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase leading-tight break-words">Контроль та Налаштування</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">Управління системою, аудит та безпека</p>
        </div>
      </div>

      <div className="flex space-x-2 border-b border-surface-200 dark:border-surface-800 overflow-x-auto custom-scrollbar pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 snap-x snap-mandatory">
        <button 
          className={`py-3 px-3 sm:px-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 snap-start ${tab === 'AUDIT' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('AUDIT')}
        >
          Аудит
        </button>
        {user.role === 'OWNER' && (
          <button 
            className={`py-3 px-3 sm:px-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 snap-start ${tab === 'BLACKLIST' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
            onClick={() => setTab('BLACKLIST')}
          >
            Чорний список
          </button>
        )}
        <button 
          className={`py-3 px-3 sm:px-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 snap-start ${tab === 'KB' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('KB')}
        >
          Шаблони AI
        </button>
        <button 
          className={`py-3 px-3 sm:px-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 snap-start ${tab === 'SETTINGS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('SETTINGS')}
        >
          Налаштування
        </button>
      </div>

      {tab === 'AUDIT' && <AuditModule user={user} />}
      {tab === 'BLACKLIST' && user.role === 'OWNER' && <BlacklistModule />}
      {tab === 'KB' && <AITemplatesModule user={user} />}
      {tab === 'SETTINGS' && <SettingsModule user={user} />}
    </div>
  );
};

export default AdminPage;