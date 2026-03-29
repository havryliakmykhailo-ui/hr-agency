import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { User, Factory, FactoryRate } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconPhone, IconMore, IconHousing, IconUsers, IconX, IconEdit, IconCheck, IconHome, IconCalendar } from '../components/Icons';
import { t } from '../constants';
import { WorkerQuickActions } from '../components/WorkerQuickActions';
import { toast } from 'sonner';
import { ConfirmationModal } from '../components/ConfirmationModal';

interface FactoryCardProps {
  factory: Factory;
  users: User[];
  housing: any[];
  onEdit: (f: Factory) => void;
  onDelete: (id: string) => void;
  onAssignHousing: (f: Factory) => void;
  onUnassignHousing: (f: Factory, hId: string) => void;
  onViewWorker: (w: User) => void;
}

const isWithinLast30Days = (dateStr?: string) => {
  if (!dateStr) return false;
  const d = new Date(dateStr).getTime();
  const now = Date.now();
  return (now - d) <= 30 * 86400000 && (now - d) >= 0;
};

const FactoryFlipCard: React.FC<FactoryCardProps> = ({ factory, users, housing, onEdit, onDelete, onAssignHousing, onUnassignHousing, onViewWorker }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [touchStartPos, setTouchStartPos] = useState<{x: number, y: number} | null>(null);

  // KPIs calculation isolated for this factory
  const factoryWorkers = users.filter(u => u.factoryId === factory.id && u.role === 'WORKER');
  
  const activeCount = factoryWorkers.filter(w => w.status === 'ACTIVE').length;
  const plannedCount = factoryWorkers.filter(w => w.status === 'ACTIVE' && w.isLeaving).length;
  const resignedTotal = factoryWorkers.filter(w => w.status === 'INACTIVE').length;
  const resignedMonth = factoryWorkers.filter(w => w.status === 'INACTIVE' && isWithinLast30Days(w.leaveDate)).length;

  const assignedHousing = housing.filter(h => factory.assignedHousingIds?.includes(h.id));
  
  // Find all coordinators assigned to this factory
  const coordinators = users.filter(u => u.role === 'COORDINATOR' && factory.coordinatorIds?.includes(u.id));

  // Swipe Gesture logic for mobile (Swipe Left to Flip, Swipe Right to return)
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartPos({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY
    });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartPos) return;
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    
    const diffX = touchStartPos.x - touchEndX;
    const diffY = touchStartPos.y - touchEndY;
    
    // Ignore swipe if it's primarily vertical (user is scrolling) or if vertical movement is significant
    if (Math.abs(diffY) > Math.abs(diffX) || Math.abs(diffY) > 30) {
      setTouchStartPos(null);
      return;
    }

    if (diffX > 50 && !isFlipped) setIsFlipped(true); // Swipe left
    if (diffX < -50 && isFlipped) setIsFlipped(false); // Swipe right
    
    setTouchStartPos(null);
  };

  const flipToBack = (e: React.MouseEvent) => {
    // Only flip if clicking directly on the card background, not on buttons/links
    if ((e.target as HTMLElement).closest('button, a, .no-flip')) return;
    setIsFlipped(true);
  };

  return (
    <div 
      style={{ perspective: '1500px' }} 
      className="w-full h-[650px] relative z-10 group"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div 
        style={{ 
          transformStyle: 'preserve-3d', 
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)', 
          transition: 'transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1)' 
        }} 
        className="w-full h-full relative"
      >
        {/* ======================= FRONT SIDE ======================= */}
        <div 
          style={{ 
            backfaceVisibility: 'hidden',
            zIndex: isFlipped ? 1 : 2, // Ensure front doesn't block back when flipped
            pointerEvents: isFlipped ? 'none' : 'auto' // CRITICAL: prevents front clicks when flipped
          }} 
          className="absolute inset-0 w-full h-full premium-card flex flex-col overflow-hidden cursor-pointer"
          onClick={flipToBack}
        >
          {/* Header Gradient */}
          <div className="h-32 bg-gradient-to-br from-brand-600 to-purple-700 p-6 relative flex justify-between items-start shrink-0">
             <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl -transurface-y-1/2 transurface-x-1/4"></div>
             <div className="relative z-10 text-white">
               <h2 className="text-3xl font-black tracking-tight drop-shadow-md truncate max-w-[200px]">{factory.name}</h2>
               <p className="text-sm font-semibold text-brand-100 uppercase tracking-widest mt-1 flex items-center gap-1">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                 {factory.location}
               </p>
             </div>
             
             <div className="relative z-20">
               <button 
                 type="button"
                 className="text-white/80 hover:text-white p-2 hover:bg-white/20 rounded-full transition-colors" 
                 onClick={(e) => { e.stopPropagation(); onEdit(factory); }}
               >
                 <IconEdit />
               </button>
             </div>
          </div>

          <div className="p-6 flex-1 flex flex-col relative z-10 overflow-hidden">
             {/* Multiple Rates Block */}
             <div className="mb-4 bg-surface-50 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-100 dark:border-surface-700 no-flip shrink-0">
               <span className="text-[10px] font-black uppercase tracking-widest text-surface-400 block mb-2">Ставки (CZK/год)</span>
               <div className="space-y-1.5 max-h-20 overflow-y-auto custom-scrollbar pr-2 overscroll-contain" style={{ touchAction: 'pan-y' }}>
                 {factory.rates?.map(r => (
                   <div key={r.id} className="flex justify-between items-center text-sm font-bold">
                     <span className="text-surface-600 dark:text-surface-300">{r.name}</span>
                     <span className="text-brand-600 dark:text-brand-400">{r.amount}</span>
                   </div>
                 ))}
                 {(!factory.rates || factory.rates.length === 0) && (
                   <div className="text-xs text-surface-400 font-medium italic">Ставки не вказані</div>
                 )}
               </div>
             </div>

             {/* Positions Tags */}
             <div className="mb-5 flex flex-wrap gap-2 shrink-0">
               {factory.positions?.map(pos => (
                 <span key={pos} className="bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg shadow-sm">
                   {pos}
                 </span>
               ))}
               {(!factory.positions || factory.positions.length === 0) && <span className="text-xs text-surface-400 font-medium italic">Позиції не вказані</span>}
             </div>

             {/* KPI Grid */}
             <div className="grid grid-cols-2 gap-3 mb-5 shrink-0">
                <div className="bg-emerald-50 dark:bg-emerald-500/5 rounded-2xl p-4 border border-emerald-100 dark:border-emerald-900/30 flex flex-col justify-center">
                  <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{activeCount}</div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-emerald-800 dark:text-emerald-500 mt-1">Активні</div>
                </div>
                <div className="bg-amber-50 dark:bg-amber-500/5 rounded-2xl p-4 border border-amber-100 dark:border-amber-900/30 flex flex-col justify-center">
                  <div className="text-3xl font-black text-amber-600 dark:text-amber-400">{plannedCount}</div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-amber-800 dark:text-amber-500 mt-1">Очікують зв.</div>
                </div>
                <div className="bg-red-50 dark:bg-red-500/5 rounded-2xl p-4 border border-red-100 dark:border-red-900/30 flex flex-col justify-center">
                  <div className="text-3xl font-black text-red-600 dark:text-red-400">{resignedTotal}</div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-red-800 dark:text-red-500 mt-1">Звільнено (Всі)</div>
                </div>
                <div className="bg-rose-50 dark:bg-rose-500/5 rounded-2xl p-4 border border-rose-100 dark:border-rose-900/30 flex flex-col justify-center">
                  <div className="text-3xl font-black text-rose-600 dark:text-rose-400">{resignedMonth}</div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-rose-800 dark:text-rose-500 mt-1">Звільнено (Міс)</div>
                </div>
             </div>

             {/* Multiple Coordinators Footer */}
             <div className="mt-auto border-t border-surface-100 dark:border-surface-800 pt-3 flex-1 flex flex-col overflow-hidden no-flip">
               <span className="text-[10px] font-black uppercase tracking-widest text-surface-400 block mb-2 shrink-0">Координатори ({coordinators.length})</span>
               <div className="space-y-2 overflow-y-auto custom-scrollbar pr-1 flex-1 overscroll-contain" style={{ touchAction: 'pan-y' }}>
                 {coordinators.map(c => (
                   <div key={c.id} className="flex items-center justify-between bg-white dark:bg-surface-900 p-1.5 rounded-xl border border-surface-50 dark:border-surface-800">
                     <div className="flex items-center gap-2">
                       <div className="w-8 h-8 rounded-full bg-surface-200 dark:bg-surface-700 flex items-center justify-center font-bold text-xs text-surface-500 dark:text-surface-400 shadow-inner">
                         {c.name.charAt(0)}
                       </div>
                       <div>
                         <div className="text-xs font-bold text-surface-900 dark:text-white truncate max-w-[100px] leading-tight">{c.name}</div>
                         <div className="text-[9px] text-surface-400 font-semibold">{c.phone || '---'}</div>
                       </div>
                     </div>
                     <WorkerQuickActions worker={c} />
                   </div>
                 ))}
                 {coordinators.length === 0 && <div className="text-xs text-surface-400 font-medium italic mt-2">Не призначено жодного</div>}
               </div>
             </div>
          </div>
          
          <div className="absolute bottom-2 left-1/2 -transurface-x-1/2 text-[8px] font-black uppercase tracking-widest text-surface-300 dark:text-surface-600 flex items-center gap-1 pointer-events-none">
            <svg className="w-3 h-3 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
            Клік або свайп для управління
          </div>
        </div>

        {/* ======================= BACK SIDE ======================= */}
        <div 
          style={{ 
            backfaceVisibility: 'hidden', 
            transform: 'rotateY(180deg)',
            zIndex: isFlipped ? 2 : 1, // Bring back to front when flipped
            pointerEvents: isFlipped ? 'auto' : 'none' // CRITICAL: prevents back clicks when front is visible
          }} 
          className="absolute inset-0 w-full h-full bg-surface-50 dark:bg-surface-950 rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.1)] border border-surface-300 dark:border-surface-700 flex flex-col overflow-hidden"
        >
          {/* Back Header */}
          <div className="p-4 border-b border-surface-200/50 dark:border-surface-800/50 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl flex justify-between items-center shrink-0 relative z-10">
             <div className="flex items-center gap-3">
               <button 
                 type="button"
                 onClick={(e) => { 
                   e.preventDefault(); 
                   e.stopPropagation(); 
                   setIsFlipped(false); 
                 }} 
                 className="p-2 bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 rounded-xl hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors"
                 title="Повернутись назад"
               >
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
               </button>
               <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-sm truncate max-w-[150px]">{factory.name}</h3>
             </div>
             <span className="text-[10px] font-black bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-400 px-2 py-1 rounded shadow-sm">УПРАВЛІННЯ</span>
          </div>

          <div 
            className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar overscroll-contain"
            style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
          >
            {/* Housing Section */}
            <section className="premium-card p-4">
               <div className="flex justify-between items-center mb-4">
                 <h4 className="text-[10px] font-black uppercase tracking-widest text-surface-400 flex items-center gap-1.5"><IconHousing /> Прикріплене Житло</h4>
                 <button 
                   type="button"
                   onClick={(e) => { e.stopPropagation(); onAssignHousing(factory); }} 
                   className="text-[10px] font-black uppercase tracking-widest bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 px-3 py-1.5 rounded-lg hover:bg-brand-100 dark:hover:bg-brand-500/20 transition-colors"
                 >
                   + Призначити
                 </button>
               </div>
               
               <div className="space-y-3">
                 {assignedHousing.map(h => (
                   <div key={h.id} className="p-3 border border-surface-100 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 rounded-xl flex items-center justify-between">
                     <div>
                       <div className="font-bold text-sm text-surface-900 dark:text-white leading-tight">{h.address}</div>
                       <div className="text-[10px] font-bold text-surface-500 mt-1">Вільних місць: <span className="text-emerald-600">{h.capacity - h.occupied}</span> / {h.capacity}</div>
                     </div>
                     <button 
                       type="button"
                       onClick={(e) => { e.stopPropagation(); onUnassignHousing(factory, h.id); }} 
                       className="p-2 text-surface-400 hover:text-red-500 dark:hover:text-red-400 bg-white dark:bg-surface-800 rounded-lg shadow-sm transition-colors border border-surface-100 dark:border-surface-700"
                       title="Відкріпити житло"
                     >
                       <IconX />
                     </button>
                   </div>
                 ))}
                 {assignedHousing.length === 0 && <div className="text-center p-4 text-[10px] font-bold uppercase tracking-widest text-surface-400 border-2 border-dashed border-surface-200 dark:border-surface-700 rounded-xl">Житло не прикріплено</div>}
               </div>
            </section>

            {/* Workers Section */}
            <section className="premium-card p-4">
               <div className="flex items-center gap-1.5 mb-4">
                 <IconUsers />
                 <h4 className="text-[10px] font-black uppercase tracking-widest text-surface-400">Працівники ({factoryWorkers.length})</h4>
               </div>
               <div className="space-y-2">
                 {factoryWorkers.map(w => (
                   <div key={w.id} className="flex justify-between items-center p-2 hover:bg-surface-50 dark:hover:bg-surface-800/50 rounded-xl transition-colors group border border-transparent hover:border-surface-100 dark:hover:border-surface-700">
                     <div className="flex flex-col">
                       <span className="text-sm font-bold text-surface-900 dark:text-white">{w.name}</span>
                       <span className="text-[10px] font-bold text-surface-500">{w.position || 'Без позиції'} • {w.joinedAt}</span>
                     </div>
                     <div className="flex items-center gap-2">
                       <span className={`w-2 h-2 rounded-full ${w.status === 'ACTIVE' ? (w.isLeaving ? 'bg-amber-400' : 'bg-emerald-500') : 'bg-red-500'}`} title={w.status}></span>
                       <WorkerQuickActions worker={w} />
                       <button 
                         type="button"
                         onClick={(e) => { e.stopPropagation(); onViewWorker(w); }} 
                         className="p-1.5 text-surface-400 hover:text-brand-500 bg-surface-100 dark:bg-surface-800 rounded-md transition-colors"
                         title="Відкрити профіль"
                       >
                         <IconMore />
                       </button>
                     </div>
                   </div>
                 ))}
                 {factoryWorkers.length === 0 && <div className="text-center p-4 text-[10px] font-bold uppercase tracking-widest text-surface-400">Немає працівників</div>}
               </div>
            </section>
          </div>
        </div>

      </div>
    </div>
  );
};

// ==========================================
// MODAL FOR ADD/EDIT FACTORY
// ==========================================
const FactoryFormView: React.FC<{
  factory: Partial<Factory> | null;
  users: User[];
  onClose: () => void;
  onSave: (data: Partial<Factory>) => void | Promise<void>;
  onDelete?: (id: string) => void;
}> = ({ factory, users, onClose, onSave, onDelete }) => {
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<Factory>>(
    factory || { 
      name: '', 
      location: '', 
      positionsList: [], 
      rates: [], 
      coordinatorIds: [], 
      status: 'ACTIVE',
      factoryModelConfig: { conditions: '', logic: '', importTemplate: '' },
      agencyModelConfig: { conditions: '', logic: '', importTemplate: '' }
    }
  );

  const isEdit = !!factory?.id;
  const allCoordinators = users.filter(u => u.role === 'COORDINATOR');
  const formDomId = 'factory-form-panel';
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      await Promise.resolve(onSave(formData));
    } finally {
      setIsSaving(false);
    }
  };

  const toggleCoordinator = (cId: string) => {
    setFormData(prev => {
      const current = prev.coordinatorIds || [];
      if (current.includes(cId)) return { ...prev, coordinatorIds: current.filter(id => id !== cId) };
      return { ...prev, coordinatorIds: [...current, cId] };
    });
  };

  const renderActionFooter = () => (
    <div className="rounded-2xl bg-white dark:bg-surface-900 p-4 sm:p-5 shadow-sm border border-surface-200 dark:border-surface-800 md:shadow-sm max-md:shadow-[0_-12px_40px_-12px_rgba(0,0,0,0.15)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between w-full">
        <div className="min-w-0 order-2 sm:order-1 sm:flex sm:justify-start">
          {isEdit && onDelete ? (
            <button
              type="button"
              onClick={() => onDelete(factory!.id as string)}
              className="text-xs font-black uppercase tracking-widest text-red-500 px-2 sm:px-4 py-2.5 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all active:scale-95"
            >
              Видалити завод
            </button>
          ) : (
            <span className="sr-only">Новий завод</span>
          )}
        </div>
        <div className="flex flex-row flex-wrap items-stretch sm:items-center justify-end gap-2 sm:gap-3 w-full sm:w-auto order-1 sm:order-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="flex-1 sm:flex-initial min-w-[8rem] px-4 sm:px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest text-surface-700 dark:text-surface-200 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-800 transition-all disabled:opacity-50"
          >
            Скасувати
          </button>
          <button
            type="submit"
            form={formDomId}
            disabled={isSaving}
            className="flex-1 sm:flex-initial min-w-[10rem] px-4 sm:px-8 py-3 rounded-xl bg-brand-600 text-white text-xs font-black uppercase tracking-widest shadow-md hover:bg-brand-700 transition-all disabled:opacity-60"
          >
            {isSaving ? 'Збереження…' : 'Зберегти зміни'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full animate-fade-in">
      <div className="flex items-center gap-4 mb-6 shrink-0">
        <button 
          onClick={onClose} 
          className="p-3 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl hover:bg-surface-50 dark:hover:bg-surface-800 transition-all active:scale-95"
          title="Назад до списку"
        >
          <svg className="w-6 h-6 text-surface-600 dark:text-surface-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
        </button>
        <div>
          <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">{isEdit ? 'Редагування заводу' : 'Новий завод'}</h1>
          <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Параметри об'єкта та комерційні моделі</p>
        </div>
      </div>
      
      {/* Мобільна панель у createPortal(body) — інакше position:fixed ламається через transform у предків (animate-fade-in-up). Десктоп — панель у кінці форми. */}
      <form id={formDomId} onSubmit={handleSave} className="max-w-5xl mx-auto w-full overflow-x-hidden pr-1">
           <div className="space-y-8 max-md:pb-44 md:pb-10">
           {/* Basic Info */}
           <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-[2rem] p-6 sm:p-8 shadow-sm">
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
               <div className="space-y-1.5">
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-400 ml-1">Назва підприємства</label>
                 <input 
                   value={formData.name} 
                   onChange={e => setFormData({...formData, name: e.target.value})} 
                   required 
                   placeholder="Введіть назву..."
                   className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-2xl px-5 py-3.5 text-sm font-bold outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all text-surface-900 dark:text-white placeholder:text-surface-300" 
                 />
               </div>
               <div className="space-y-1.5">
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-400 ml-1">Локація (Місто)</label>
                 <input 
                   value={formData.location} 
                   onChange={e => setFormData({...formData, location: e.target.value})} 
                   required 
                   placeholder="Наприклад: Прага"
                   className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-2xl px-5 py-3.5 text-sm font-bold outline-none focus:ring-4 focus:ring-brand-500/10 focus:border-brand-500 transition-all text-surface-900 dark:text-white placeholder:text-surface-300" 
                 />
               </div>
             </div>
           </div>

           {/* Positions & Rates */}
           <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-[2rem] p-6 sm:p-8 shadow-sm">
             <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
               <div className="flex items-center gap-3 text-surface-900 dark:text-white">
                 <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
                   <IconUsers />
                 </div>
                 <div>
                   <label className="text-sm font-black uppercase tracking-widest block">Позиції та Ставки (CZK)</label>
                   <span className="text-[10px] font-bold text-surface-400 uppercase tracking-widest">Налаштування ставок для розрахунків</span>
                 </div>
               </div>
               <button 
                 type="button" 
                 onClick={() => {
                   setFormData(prev => ({
                     ...prev,
                     positionsList: [...(prev.positionsList || []), { id: `pos_${Date.now()}`, name: '', factoryRate: 0, agencyRate: 0 }]
                   }));
                 }} 
                 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-brand-600 bg-brand-50 dark:bg-brand-500/10 px-5 py-2.5 rounded-xl hover:bg-brand-600 hover:text-white transition-all shadow-sm active:scale-95 border border-brand-100 dark:border-brand-800/30"
               >
                 <span>+ Додати позицію</span>
               </button>
             </div>
             
             <div className="space-y-3">
               {formData.positionsList?.map((p) => (
                 <div key={p.id} className="flex flex-col sm:flex-row gap-4 items-start sm:items-end bg-surface-50 dark:bg-surface-950 p-5 rounded-2xl border border-surface-100 dark:border-surface-800 transition-all hover:border-surface-300 dark:hover:border-surface-700">
                    <div className="flex-1 w-full space-y-1.5">
                      <span className="text-[9px] font-bold text-surface-400 uppercase ml-1">Позиція</span>
                      <input 
                        placeholder="Назва..." 
                        value={p.name} 
                        onChange={e => {
                          setFormData(prev => ({
                            ...prev,
                            positionsList: prev.positionsList?.map(pos => pos.id === p.id ? { ...pos, name: e.target.value } : pos)
                          }));
                        }} 
                        required 
                        className="w-full bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white transition-all shadow-sm" 
                      />
                    </div>
                    <div className="flex gap-4 w-full sm:w-auto">
                      <div className="flex flex-col flex-1 sm:w-32 space-y-1.5">
                        <span className="text-[9px] font-bold text-brand-500 uppercase text-center">Завод</span>
                        <div className="relative">
                          <input 
                            type="number" 
                            placeholder="0" 
                            value={p.factoryRate || ''} 
                            onChange={e => {
                              setFormData(prev => ({
                                ...prev,
                                positionsList: prev.positionsList?.map(pos => pos.id === p.id ? { ...pos, factoryRate: Number(e.target.value) } : pos)
                              }));
                            }} 
                            required 
                            className="w-full bg-brand-50/50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-800 rounded-xl px-3 py-3 text-sm font-black text-brand-600 dark:text-brand-400 outline-none focus:border-brand-500 text-center transition-all shadow-sm" 
                          />
                        </div>
                      </div>
                      <div className="flex flex-col flex-1 sm:w-32 space-y-1.5">
                        <span className="text-[9px] font-bold text-emerald-500 uppercase text-center">Агентура</span>
                        <div className="relative">
                          <input 
                            type="number" 
                            placeholder="0" 
                            value={p.agencyRate || ''} 
                            onChange={e => {
                              setFormData(prev => ({
                                ...prev,
                                positionsList: prev.positionsList?.map(pos => pos.id === p.id ? { ...pos, agencyRate: Number(e.target.value) } : pos)
                              }));
                            }} 
                            required 
                            className="w-full bg-emerald-50/50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-xl px-3 py-3 text-sm font-black text-emerald-600 dark:text-emerald-400 outline-none focus:border-emerald-500 text-center transition-all shadow-sm" 
                          />
                        </div>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            positionsList: prev.positionsList?.filter(pos => pos.id !== p.id)
                          }));
                        }} 
                        className="w-12 h-12 flex items-center justify-center text-surface-400 hover:text-red-500 bg-white dark:bg-surface-900 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all border border-surface-200 dark:border-surface-800 hover:border-red-200 dark:hover:border-red-900/30 shadow-sm"
                        title="Видалити позицію"
                      >
                        <IconX />
                      </button>
                    </div>
                 </div>
               ))}
               {(!formData.positionsList || formData.positionsList.length === 0) && (
                 <div className="text-center py-12 border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl bg-surface-50/50 dark:bg-surface-950/50">
                   <p className="text-sm font-bold text-surface-400 uppercase tracking-widest">Не додано жодної позиції</p>
                 </div>
               )}
             </div>
           </div>

           {/* Model Configs */}
           <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
             {/* Factory Model */}
             <div className="space-y-6 bg-white dark:bg-surface-900 p-6 sm:p-8 rounded-[2rem] border border-surface-200 dark:border-surface-800 shadow-sm relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
               <div className="flex items-center gap-3 mb-2 relative z-10">
                 <div className="w-8 h-8 rounded-xl bg-brand-100 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400 text-xs font-black">F</div>
                 <div>
                   <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white">Модель "Завод"</h3>
                   <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest">Налаштування для клієнта</p>
                 </div>
               </div>
               <div className="space-y-5 relative z-10">
                 <div className="space-y-1.5">
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Умови розрахунку</label>
                   <textarea 
                     value={formData.factoryModelConfig?.conditions || ''}
                     onChange={e => setFormData(prev => ({ ...prev, factoryModelConfig: { ...prev.factoryModelConfig!, conditions: e.target.value } }))}
                     className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-2xl px-5 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 min-h-[100px] transition-all placeholder:text-surface-300"
                     placeholder="Опишіть умови..."
                   />
                 </div>
                 <div className="space-y-1.5">
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Логіка розрахунку</label>
                   <textarea 
                     value={formData.factoryModelConfig?.logic || ''}
                     onChange={e => setFormData(prev => ({ ...prev, factoryModelConfig: { ...prev.factoryModelConfig!, logic: e.target.value } }))}
                     className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-2xl px-5 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 min-h-[100px] transition-all placeholder:text-surface-300"
                     placeholder="Опишіть логіку..."
                   />
                 </div>
                 <div className="space-y-1.5">
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Промт / Шаблон імпорту</label>
                   <textarea 
                     value={formData.factoryModelConfig?.importTemplate || ''}
                     onChange={e => setFormData(prev => ({ ...prev, factoryModelConfig: { ...prev.factoryModelConfig!, importTemplate: e.target.value } }))}
                     className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-2xl px-5 py-4 text-xs outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 min-h-[100px] font-mono transition-all placeholder:text-surface-300"
                     placeholder="Шаблон для парсингу..."
                   />
                 </div>
               </div>
             </div>

             {/* Agency Model */}
             <div className="space-y-6 bg-white dark:bg-surface-900 p-6 sm:p-8 rounded-[2rem] border border-surface-200 dark:border-surface-800 shadow-sm relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
               <div className="flex items-center gap-3 mb-2 relative z-10">
                 <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-xs font-black">A</div>
                 <div>
                   <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white">Модель "Агентура"</h3>
                   <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest">Внутрішні налаштування</p>
                 </div>
               </div>
               <div className="space-y-5 relative z-10">
                 <div className="space-y-1.5">
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Умови розрахунку</label>
                   <textarea 
                     value={formData.agencyModelConfig?.conditions || ''}
                     onChange={e => setFormData(prev => ({ ...prev, agencyModelConfig: { ...prev.agencyModelConfig!, conditions: e.target.value } }))}
                     className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-2xl px-5 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 min-h-[100px] transition-all placeholder:text-surface-300"
                     placeholder="Опишіть умови..."
                   />
                 </div>
                 <div className="space-y-1.5">
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Логіка розрахунку</label>
                   <textarea 
                     value={formData.agencyModelConfig?.logic || ''}
                     onChange={e => setFormData(prev => ({ ...prev, agencyModelConfig: { ...prev.agencyModelConfig!, logic: e.target.value } }))}
                     className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-2xl px-5 py-4 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 min-h-[100px] transition-all placeholder:text-surface-300"
                     placeholder="Опишіть логіку..."
                   />
                 </div>
                 <div className="space-y-1.5">
                   <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Промт / Шаблон імпорту</label>
                   <textarea 
                     value={formData.agencyModelConfig?.importTemplate || ''}
                     onChange={e => setFormData(prev => ({ ...prev, agencyModelConfig: { ...prev.agencyModelConfig!, importTemplate: e.target.value } }))}
                     className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-2xl px-5 py-4 text-xs outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 min-h-[100px] font-mono transition-all placeholder:text-surface-300"
                     placeholder="Шаблон для парсингу..."
                   />
                 </div>
               </div>
             </div>
           </div>

           {/* Coordinators */}
           <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-[2rem] p-6 sm:p-8 shadow-sm">
             <div className="flex items-center gap-3 text-surface-900 dark:text-white mb-6">
               <div className="w-10 h-10 rounded-xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center text-surface-500">
                 <IconUsers />
               </div>
               <div>
                 <label className="text-sm font-black uppercase tracking-widest block">Координатори об'єкта</label>
                 <span className="text-[10px] font-bold text-surface-400 uppercase tracking-widest">Призначення відповідальних осіб</span>
               </div>
             </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
               {allCoordinators.map(c => {
                 const isSelected = formData.coordinatorIds?.includes(c.id);
                 return (
                   <label key={c.id} className={`flex items-center gap-4 p-5 rounded-2xl border-2 cursor-pointer transition-all duration-300 ${isSelected ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10 shadow-md' : 'border-surface-200 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-950/50 hover:border-brand-300 dark:hover:border-brand-700'}`}>
                     <input 
                       type="checkbox" 
                       className="hidden" 
                       checked={isSelected}
                       onChange={() => toggleCoordinator(c.id)}
                     />
                     <div className={`w-8 h-8 rounded-xl flex items-center justify-center border-2 shrink-0 transition-all duration-300 ${isSelected ? 'bg-brand-500 border-brand-500 text-white rotate-0' : 'bg-white dark:bg-surface-900 border-surface-300 dark:border-surface-700 text-transparent -rotate-45'}`}>
                       <IconCheck />
                     </div>
                     <div className="overflow-hidden">
                       <div className="text-sm font-black text-surface-900 dark:text-white truncate">{c.name}</div>
                       <div className="text-[10px] font-bold text-surface-400 truncate tracking-widest uppercase mt-0.5">{c.phone}</div>
                     </div>
                   </label>
                 );
               })}
               {allCoordinators.length === 0 && (
                 <div className="col-span-full text-center py-8 border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl bg-surface-50/50 dark:bg-surface-950/50">
                   <p className="text-sm font-bold text-surface-400 uppercase tracking-widest">Немає доступних координаторів</p>
                 </div>
               )}
             </div>
           </div>
           </div>

        <div className="mt-2 hidden md:block">{renderActionFooter()}</div>
      </form>
      {mounted &&
        createPortal(
          <div className="md:hidden pointer-events-none fixed inset-x-0 bottom-0 z-[55] flex justify-center px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] pt-2">
            <div className="pointer-events-auto w-full max-w-5xl">{renderActionFooter()}</div>
          </div>,
          document.body
        )}
    </div>
  );
};


const FactoriesPage: React.FC<{ user: User }> = ({ user }) => {
  const { factories: allFactories, users, housing, updateFactory, deleteFactory, addDraftFactory } = useStore();
  
  const factories = React.useMemo(() => {
    if (user.role === 'COORDINATOR') {
        return allFactories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
    }
    return allFactories;
  }, [allFactories, user]);

  // Modal States
  const [modalFactory, setModalFactory] = useState<Partial<Factory> | null>(null);
  const [assigningHousingFor, setAssigningHousingFor] = useState<Factory | null>(null);
  const [viewingWorker, setViewingWorker] = useState<User | null>(null);
  const [factoryToDelete, setFactoryToDelete] = useState<string | null>(null);

  // Edit/Add Handlers
  const handleSaveFactory = async (data: Partial<Factory>) => {
    try {
      if (data.id) {
        await updateFactory(data.id, data);
        toast.success('Завод оновлено');
        setModalFactory(null);
        return;
      }
      const base = {
        ...data,
        name: data.name || 'Новий Завод',
        location: data.location || 'Не вказано',
        status: 'ACTIVE' as const,
      };
      let payload = { ...base } as Omit<Factory, 'id'>;
      if (user.role === 'COORDINATOR') {
        const cids = new Set([...(data.coordinatorIds || []), user.id]);
        payload = {
          ...base,
          coordinatorId: data.coordinatorId || user.id,
          coordinatorIds: Array.from(cids),
        } as Omit<Factory, 'id'>;
      }
      const result = await addDraftFactory(payload);
      if (!result.ok) {
        toast.error(result.error || 'Не вдалося зберегти завод у базі');
        return;
      }
      toast.success('Завод додано');
      setModalFactory(null);
    } catch (error) {
      toast.error('Помилка при збереженні');
    }
  };

  const handleDeleteFactory = (id: string) => {
    setFactoryToDelete(id);
  };

  const confirmDelete = async () => {
    if (factoryToDelete) {
      try {
        await deleteFactory(factoryToDelete);
        toast.success('Завод видалено');
        setModalFactory(null);
      } catch (error) {
        toast.error('Помилка при видаленні');
      }
      setFactoryToDelete(null);
    }
  };

  const handleToggleHousing = (hId: string) => {
    if (!assigningHousingFor) return;
    const current = assigningHousingFor.assignedHousingIds || [];
    const updated = current.includes(hId) ? current.filter(id => id !== hId) : [...current, hId];
    updateFactory(assigningHousingFor.id, { assignedHousingIds: updated });
    // Update local modal state
    setAssigningHousingFor({ ...assigningHousingFor, assignedHousingIds: updated });
  };

  const handleUnassignHousing = (f: Factory, hId: string) => {
    try {
      const updated = (f.assignedHousingIds || []).filter(id => id !== hId);
      updateFactory(f.id, { assignedHousingIds: updated });
      toast.success('Житло відкріплено');
    } catch (error) {
      toast.error('Помилка при відкріпленні житла');
    }
  };

  return (
    <>
      {modalFactory ? (
        <div className="w-full min-w-0">
          <FactoryFormView 
            factory={modalFactory}
            users={users}
            onClose={() => setModalFactory(null)}
            onSave={handleSaveFactory}
            onDelete={handleDeleteFactory}
          />
        </div>
      ) : (
        <div className="space-y-8 animate-fade-in-up pb-12">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
            <div>
              <h1 className="text-4xl font-black text-surface-900 dark:text-white uppercase tracking-tight">{t(user.language, 'factories')}</h1>
              <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Управління об'єктами та комерційними умовами</p>
            </div>
            <button 
              onClick={() => setModalFactory({ name: '', location: '', rates: [], coordinatorIds: [], positions: [], status: 'ACTIVE' })}
              className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl text-sm font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 whitespace-nowrap"
            >
              + Додати завод
            </button>
          </div>

          {/* Grid of 3D Flip Cards */}
          <div className="grid gap-8 items-start [grid-template-columns:repeat(auto-fit,minmax(360px,1fr))]">
            {factories.map(f => (
              <FactoryFlipCard 
                key={f.id} 
                factory={f} 
                users={users} 
                housing={housing} 
                onEdit={setModalFactory}
                onDelete={deleteFactory}
                onAssignHousing={setAssigningHousingFor}
                onUnassignHousing={handleUnassignHousing}
                onViewWorker={setViewingWorker}
              />
            ))}
            {factories.length === 0 && (
              <div className="col-span-full p-12 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem]">
                <p className="text-surface-500 dark:text-surface-400 font-bold text-lg">Немає жодного заводу.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}

      {/* MODAL: Assign Housing */}
      {assigningHousingFor && (
        <div className="fixed inset-0 bg-surface-900/60 backdrop-blur-md z-[70] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-950 shadow-2xl w-full max-w-lg flex flex-col overflow-hidden animate-fade-in-up rounded-[2.5rem] border border-surface-200 dark:border-surface-800 max-h-[80vh]">
            <div className="px-8 py-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50/50 dark:bg-surface-900/50 shrink-0">
              <div>
                <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Призначення житла</h2>
                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest mt-1">Завод: <span className="text-brand-600 dark:text-brand-400">{assigningHousingFor.name}</span></p>
              </div>
              <button type="button" onClick={() => setAssigningHousingFor(null)} className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-100 dark:bg-surface-800 text-surface-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all">
                <IconX />
              </button>
            </div>
            <div className="p-8 overflow-y-auto space-y-4 custom-scrollbar overscroll-contain flex-1">
              {housing.map(h => {
                const isSelected = assigningHousingFor.assignedHousingIds?.includes(h.id);
                const freeSpots = h.capacity - h.occupied;
                return (
                  <div 
                    key={h.id} 
                    onClick={() => handleToggleHousing(h.id)} 
                    className={`p-5 rounded-3xl border-2 cursor-pointer transition-all duration-300 flex items-center justify-between group ${isSelected ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10 shadow-lg scale-[1.02]' : 'border-surface-100 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-900/50 hover:border-brand-200 dark:hover:border-brand-800 hover:shadow-md'}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${isSelected ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30' : 'bg-white dark:bg-surface-800 text-surface-400 group-hover:text-brand-500 shadow-sm'}`}>
                        <IconHome />
                      </div>
                      <div>
                        <div className="font-black text-sm text-surface-900 dark:text-white leading-tight">{h.address}</div>
                        <div className="flex items-center gap-2 mt-1.5">
                          <div className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest ${freeSpots > 0 ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400'}`}>
                            {freeSpots > 0 ? `Вільних місць: ${freeSpots}` : 'Місць немає'}
                          </div>
                          <div className="text-[9px] font-bold text-surface-400 uppercase tracking-widest">Всього: {h.capacity}</div>
                        </div>
                      </div>
                    </div>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center border-2 transition-all duration-300 ${isSelected ? 'bg-brand-500 border-brand-500 text-white rotate-0' : 'bg-white dark:bg-surface-900 border-surface-200 dark:border-surface-700 text-transparent -rotate-45'}`}>
                      <IconCheck />
                    </div>
                  </div>
                );
              })}
              {housing.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-3xl">
                  <p className="text-xs font-bold text-surface-400 uppercase tracking-widest">Житло не знайдено</p>
                </div>
              )}
            </div>
            <div className="px-8 py-6 border-t border-surface-100 dark:border-surface-800 bg-surface-50/80 dark:bg-surface-900/80 backdrop-blur-xl shrink-0 flex justify-end">
              <button 
                type="button" 
                onClick={() => setAssigningHousingFor(null)} 
                className="bg-brand-600 text-white text-xs font-black uppercase tracking-widest px-10 py-3.5 rounded-2xl shadow-xl shadow-brand-500/20 hover:bg-brand-700 hover:shadow-brand-500/40 active:scale-95 transition-all"
              >
                Готово
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER: Worker Profile Read-Only */}
      {viewingWorker && (
        <div className="fixed inset-0 bg-surface-900/60 backdrop-blur-md z-[70] flex justify-end">
          <div className="w-full max-w-md bg-white dark:bg-surface-950 h-full shadow-2xl flex flex-col animate-fade-in-right border-l border-surface-200 dark:border-surface-800">
             <div className="flex justify-between items-center px-8 py-6 bg-surface-50/50 dark:bg-surface-900/50 border-b border-surface-100 dark:border-surface-800 shrink-0">
                <div>
                  <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Digital Passport</h2>
                  <p className="text-[10px] font-bold text-surface-400 uppercase tracking-widest mt-1">Перегляд профілю працівника</p>
                </div>
                <button type="button" onClick={() => setViewingWorker(null)} className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-100 dark:bg-surface-800 text-surface-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all">
                  <IconX />
                </button>
             </div>
             
             <div className="p-8 overflow-y-auto custom-scrollbar space-y-8 flex-1">
               {/* ID Card Style Profile */}
               <div className="bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group">
                 <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -mr-24 -mt-24 transition-transform duration-700 group-hover:scale-150"></div>
                 <div className="absolute bottom-0 left-0 w-32 h-32 bg-brand-400/20 rounded-full blur-2xl -ml-16 -mb-16"></div>
                 
                 <div className="flex flex-col items-center text-center mb-8 relative z-10">
                   <div className="w-24 h-24 bg-white/20 rounded-[2rem] flex items-center justify-center font-black text-4xl border-2 border-white/30 backdrop-blur-md shadow-2xl mb-4 transform transition-transform duration-500 group-hover:rotate-3 group-hover:scale-105">
                     {viewingWorker.name.charAt(0)}
                   </div>
                   <div>
                     <div className="font-black text-2xl leading-tight drop-shadow-lg tracking-tight">{viewingWorker.name}</div>
                     <div className="inline-block px-4 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-widest text-brand-100 mt-3 border border-white/10">
                       {viewingWorker.position || 'Worker'}
                     </div>
                   </div>
                 </div>

                 <div className="space-y-4 relative z-10">
                   <div className="grid grid-cols-2 gap-4">
                     <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/5">
                       <span className="text-brand-200 text-[9px] font-black uppercase tracking-widest block mb-1">Дата народження</span>
                       <span className="font-black text-sm">{viewingWorker.dob || '1990-01-01'}</span>
                     </div>
                     <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/5">
                       <span className="text-brand-200 text-[9px] font-black uppercase tracking-widest block mb-1">Статус</span>
                       <div className="flex items-center gap-2">
                         <div className={`w-2 h-2 rounded-full ${viewingWorker.status === 'ACTIVE' ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`}></div>
                         <span className="font-black text-sm uppercase">{viewingWorker.status}</span>
                       </div>
                     </div>
                   </div>
                   <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/5">
                     <span className="text-brand-200 text-[9px] font-black uppercase tracking-widest block mb-1">Контактний номер</span>
                     <span className="font-black text-base tracking-wider">{viewingWorker.phone}</span>
                   </div>
                 </div>

                 <div className="mt-8 pt-6 border-t border-white/10 flex justify-between items-center relative z-10">
                   <div className="text-[8px] font-black uppercase tracking-[0.2em] text-white/40">Digital ID System v2.0</div>
                   <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-md border border-white/10">
                     <IconCheck className="w-5 h-5 text-white/60" />
                   </div>
                 </div>
               </div>

               {/* Additional Info Sections */}
               <div className="space-y-6">
                 {viewingWorker.isLeaving && (
                   <div className="bg-red-50 dark:bg-red-500/10 border-2 border-red-100 dark:border-red-900/30 rounded-[2rem] p-6 relative overflow-hidden">
                     <div className="absolute top-0 right-0 p-4 opacity-10">
                       <IconX className="w-12 h-12 text-red-500" />
                     </div>
                     <div className="text-[10px] font-black uppercase tracking-widest text-red-600 dark:text-red-400 mb-2">Заплановане звільнення</div>
                     <div className="flex items-end gap-2">
                       <div className="text-3xl font-black text-red-700 dark:text-red-300 tracking-tighter">{viewingWorker.leaveDate}</div>
                       <div className="text-[10px] font-bold text-red-500 uppercase mb-1">Останній робочий день</div>
                     </div>
                   </div>
                 )}

                 <div className="space-y-4">
                   <h3 className="text-[10px] font-black uppercase tracking-widest text-surface-400 ml-1">Деталі контракту</h3>
                   <div className="grid grid-cols-1 gap-3">
                     <div className="bg-surface-50 dark:bg-surface-900/50 p-5 rounded-2xl border border-surface-100 dark:border-surface-800 flex items-center justify-between">
                       <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-xl bg-white dark:bg-surface-800 flex items-center justify-center text-surface-400 shadow-sm">
                           <IconCalendar />
                         </div>
                         <span className="text-xs font-black uppercase tracking-widest text-surface-500">Початок роботи</span>
                       </div>
                       <span className="text-sm font-black text-surface-900 dark:text-white">12.05.2024</span>
                     </div>
                     <div className="bg-surface-50 dark:bg-surface-900/50 p-5 rounded-2xl border border-surface-100 dark:border-surface-800 flex items-center justify-between">
                       <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-xl bg-white dark:bg-surface-800 flex items-center justify-center text-surface-400 shadow-sm">
                           <IconUsers />
                         </div>
                         <span className="text-xs font-black uppercase tracking-widest text-surface-500">Тип візи</span>
                       </div>
                       <span className="text-sm font-black text-surface-900 dark:text-white">Робоча карта</span>
                     </div>
                   </div>
                 </div>
               </div>
             </div>

             <div className="p-8 border-t border-surface-100 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-900/50 shrink-0">
               <button 
                 type="button" 
                 onClick={() => setViewingWorker(null)} 
                 className="w-full bg-surface-900 dark:bg-white text-white dark:text-surface-900 text-xs font-black uppercase tracking-widest py-4 rounded-2xl shadow-xl hover:opacity-90 active:scale-95 transition-all"
               >
                 Закрити профіль
               </button>
             </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={!!factoryToDelete}
        onClose={() => setFactoryToDelete(null)}
        onConfirm={confirmDelete}
        title="Видалити завод?"
        message="Всі пов'язані налаштування будуть втрачені. Цю дію неможливо скасувати."
        confirmText="Видалити"
        cancelText="Скасувати"
        type="danger"
      />
    </>
  );
};

export default FactoriesPage;
