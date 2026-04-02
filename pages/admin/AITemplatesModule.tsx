import React, { useState, useMemo } from 'react';
import type { User, AIAction, QnA } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { toast } from 'sonner';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { IconSearch, IconX } from '../../components/Icons';
import { AITemplateFlipCard } from '../../components/admin/AITemplateFlipCard';

export const AITemplatesModule: React.FC<{ user: User }> = ({ user }) => {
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
