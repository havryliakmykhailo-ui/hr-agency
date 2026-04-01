import React, { useState } from 'react';
import { useStore } from '../../contexts/StoreContext';
import { toast } from 'sonner';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { IconSearch, IconX } from '../../components/Icons';
import { BlacklistFlipCard } from '../../components/admin/BlacklistFlipCard';

export const BlacklistModule = () => {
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
