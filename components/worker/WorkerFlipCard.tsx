import React, { useState } from 'react';
import { User, Factory, Housing, WorkerDocument } from '../../types';
import { IconDocument, IconFactory, IconShield, IconCalendar, IconEdit, IconHousing, IconUser } from '../Icons';
import { WorkerQuickActions } from '../WorkerQuickActions';

export interface WorkerCardProps {
  worker: User;
  factories: Factory[];
  housingList: Housing[];
  documents: WorkerDocument[];
  onEdit: (w: User) => void;
  onBlacklist: (w: User) => void;
  onNavigate?: (view: string) => void;
}

export const getHousingStatusText = (type?: 'FREE' | 'DEDUCTED' | 'COMPENSATED', amount?: number) => {
  const amtStr = amount ? ` (${amount} CZK)` : '';
  if (type === 'FREE') return 'Безкоштовне';
  if (type === 'COMPENSATED') return `Компенсація${amtStr}`;
  return `Утримання із ЗП${amtStr}`; // Default logic
};

export const WorkerFlipCard: React.FC<WorkerCardProps> = ({ worker, factories, housingList, documents, onEdit, onBlacklist, onNavigate }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [touchStartPos, setTouchStartPos] = useState<{x: number, y: number} | null>(null);

  const factory = factories.find(f => f.id === worker.factoryId);
  const housing = housingList.find(h => h.id === worker.housingId);
  
  const workerDocs = documents.filter(d => d.workerId === worker.id);
  const passport = workerDocs.find(d => d.type === 'PASSPORT');
  const visa = workerDocs.find(d => d.type === 'VISA');
  const insurance = workerDocs.find(d => d.type === 'INSURANCE');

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
    
    if (Math.abs(diffY) > Math.abs(diffX) || Math.abs(diffY) > 30) {
      setTouchStartPos(null);
      return;
    }

    if (diffX > 50 && !isFlipped) setIsFlipped(true); 
    if (diffX < -50 && isFlipped) setIsFlipped(false);
    
    setTouchStartPos(null);
  };

  const flipToBack = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a, .no-flip')) return;
    setIsFlipped(true);
  };

  return (
    <div 
      style={{ perspective: '1500px' }} 
      className="w-full h-[600px] relative z-10 group"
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
            zIndex: isFlipped ? 1 : 2, 
            pointerEvents: isFlipped ? 'none' : 'auto' 
          }} 
          className="absolute inset-0 w-full h-full premium-card flex flex-col overflow-hidden cursor-pointer"
          onClick={flipToBack}
        >
          {/* Header Area */}
          <div className="p-5 sm:p-6 pb-4 bg-surface-50/50 dark:bg-surface-800/50 border-b border-surface-100 dark:border-surface-800 relative flex justify-between items-start gap-4 shrink-0">
             <div className="flex items-center gap-4 min-w-0">
                {worker.avatar ? (
                  <img src={worker.avatar} alt="avatar" className="w-16 h-16 rounded-2xl object-cover shadow-sm ring-1 ring-surface-200 dark:ring-surface-700 shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-500 to-purple-600 text-white font-black flex items-center justify-center text-2xl shadow-md shrink-0">{worker.name.charAt(0)}</div>
                )}
                <div className="min-w-0">
                  <h3 className="text-xl font-extrabold text-surface-900 dark:text-white leading-tight truncate">{worker.name}</h3>
                  <div className="text-xs font-bold text-surface-500 dark:text-surface-400 mt-1 truncate">{worker.position || 'Без позиції'}</div>
                </div>
             </div>
             
             <div className="flex flex-col items-end gap-3 no-flip shrink-0">
               <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider border ${worker.status === 'ACTIVE' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20' : worker.status === 'ON_LEAVE' ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/20' : 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/20'}`}>
                 {worker.status.replace('_', ' ')}
               </span>
               <div className="flex items-center gap-1.5 flex-wrap justify-end">
                 <WorkerQuickActions worker={worker} onNavigate={onNavigate} />
                 <button 
                   type="button"
                   onClick={(e) => { 
                     e.preventDefault(); 
                     e.stopPropagation(); 
                     onEdit(worker); 
                   }} 
                   className="w-9 h-9 shrink-0 flex items-center justify-center bg-surface-100 dark:bg-surface-800 text-surface-500 hover:text-brand-500 rounded-full transition-colors"
                 >
                   <IconEdit />
                 </button>
               </div>
             </div>
          </div>

          {/* Details Body */}
          <div className="p-6 flex-1 flex flex-col space-y-4 overflow-y-auto custom-scrollbar overscroll-contain">
             
             {/* Contacts & Basic Info */}
             <div className="space-y-2 shrink-0">
               {worker.phone && (
                 <div className="flex justify-between items-center py-1 border-b border-surface-100 dark:border-surface-800/50">
                   <span className="text-[10px] font-black uppercase tracking-widest text-surface-400">Телефон</span>
                   <a href={`tel:${worker.phone}`} className="text-sm font-bold text-brand-600 dark:text-brand-400 no-flip">{worker.phone}</a>
                 </div>
               )}
               {worker.email && (
                 <div className="flex justify-between items-center py-1 border-b border-surface-100 dark:border-surface-800/50">
                   <span className="text-[10px] font-black uppercase tracking-widest text-surface-400">Email</span>
                   <a href={`mailto:${worker.email}`} className="text-sm font-bold text-brand-600 dark:text-brand-400 no-flip truncate max-w-[60%] text-right">{worker.email}</a>
                 </div>
               )}
               {worker.addressUA && (
                 <div className="flex justify-between items-center py-1 border-b border-surface-100 dark:border-surface-800/50">
                   <span className="text-[10px] font-black uppercase tracking-widest text-surface-400">Адреса (УКР)</span>
                   <span className="text-sm font-bold text-surface-900 dark:text-white truncate max-w-[60%] text-right" title={worker.addressUA}>{worker.addressUA}</span>
                 </div>
               )}
               {worker.addressCZ && (
                 <div className="flex justify-between items-center py-1 border-b border-surface-100 dark:border-surface-800/50">
                   <span className="text-[10px] font-black uppercase tracking-widest text-surface-400">Адреса (ЧЕХ)</span>
                   <span className="text-sm font-bold text-surface-900 dark:text-white truncate max-w-[60%] text-right" title={worker.addressCZ}>{worker.addressCZ}</span>
                 </div>
               )}
             </div>

             {/* Rate & Avg Hours Block */}
             <div className="grid grid-cols-2 gap-3 shrink-0">
               <div className="flex flex-col justify-center bg-brand-50/50 dark:bg-brand-500/5 p-3.5 rounded-2xl border border-brand-100 dark:border-brand-500/20">
                 <span className="text-[10px] font-black uppercase tracking-widest text-brand-800 dark:text-brand-300 mb-1">Ставка</span>
                 <span className="text-xl font-black text-brand-600 dark:text-brand-400">{worker.hourlyRate || 0} <span className="text-xs font-bold text-brand-400 dark:text-brand-500">CZK/год</span></span>
               </div>
               <div className="flex flex-col justify-center bg-emerald-50/50 dark:bg-emerald-500/5 p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-500/20">
                 <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800 dark:text-emerald-300 mb-1">Середні години</span>
                 <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">{worker.avgHours || 0} <span className="text-xs font-bold text-emerald-400 dark:text-emerald-500">год/міс</span></span>
               </div>
             </div>

             {/* Job & Factory */}
             <div className="flex gap-4 shrink-0">
               <div className="w-10 h-10 rounded-xl bg-surface-100 dark:bg-surface-800 text-surface-500 flex items-center justify-center shrink-0">
                 <IconFactory />
               </div>
               <div className="flex-1">
                 <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-0.5">Завод • {worker.paymentModel === 'FACTORY' ? 'Завод' : worker.paymentModel === 'AGENCY' ? 'Агентура' : 'Не вказано'}</div>
                 <div className="text-sm font-bold text-surface-900 dark:text-white">{factory?.name || <span className="text-red-500 italic">Не призначено</span>}</div>
               </div>
             </div>

             {/* Start Date */}
             <div className="flex gap-4 shrink-0">
               <div className="w-10 h-10 rounded-xl bg-surface-100 dark:bg-surface-800 text-surface-500 flex items-center justify-center shrink-0">
                 <IconCalendar />
               </div>
               <div>
                 <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-0.5">Дата початку роботи</div>
                 <div className="text-sm font-bold text-surface-900 dark:text-white">{worker.joinedAt || '---'}</div>
               </div>
             </div>

             {/* Housing logic */}
             <div className="flex gap-4 shrink-0">
               <div className="w-10 h-10 rounded-xl bg-surface-100 dark:bg-surface-800 text-surface-500 flex items-center justify-center shrink-0">
                 <IconHousing />
               </div>
               <div>
                 <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-0.5">Житло • {getHousingStatusText(worker.housingType, worker.housingAmount)}</div>
                 <div className="text-sm font-bold text-surface-900 dark:text-white leading-snug">{housing?.address || <span className="text-amber-500 italic">Своє житло / Не призначено</span>}</div>
               </div>
             </div>

             {/* Leave Request Date (if exists) */}
             {worker.leaveRequestDate && (
               <div className="flex gap-4 shrink-0 mt-2 p-3 bg-red-50 dark:bg-red-500/10 rounded-xl border border-red-100 dark:border-red-900/50">
                 <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-500/20 text-red-500 flex items-center justify-center shrink-0">
                   <IconCalendar />
                 </div>
                 <div>
                   <div className="text-[10px] font-black uppercase tracking-widest text-red-800 dark:text-red-400 mb-0.5">Дата подачі заявки на звільнення</div>
                   <div className="text-sm font-bold text-red-600 dark:text-red-400">{worker.leaveRequestDate}</div>
                 </div>
               </div>
             )}

          </div>
          
          <div className="p-3 text-center text-[9px] font-black uppercase tracking-widest text-surface-400 bg-surface-50 dark:bg-surface-800/50 border-t border-surface-100 dark:border-surface-800 pointer-events-none flex justify-center items-center gap-1.5 shrink-0">
            <svg className="w-3.5 h-3.5 animate-pulse text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
            Детальний профіль на звороті
          </div>
        </div>

        {/* ======================= BACK SIDE ======================= */}
        <div 
          style={{ 
            backfaceVisibility: 'hidden', 
            transform: 'rotateY(180deg)',
            zIndex: isFlipped ? 2 : 1, 
            pointerEvents: isFlipped ? 'auto' : 'none' 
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
                 className="w-9 h-9 flex items-center justify-center bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 rounded-full hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors"
               >
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
               </button>
               <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-sm">Детальний профіль</h3>
             </div>
             {worker.status === 'BLOCKED' ? (
               <span className="text-[10px] font-black bg-surface-100 dark:bg-surface-800 text-surface-500 px-3 py-1.5 rounded-lg shadow-sm border border-surface-200 dark:border-surface-700">
                 У ЧОРНОМУ СПИСКУ
               </span>
             ) : (
               <button onClick={(e) => { e.stopPropagation(); onBlacklist(worker); }} className="text-[10px] font-black bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-3 py-1.5 rounded-lg shadow-sm border border-red-200 dark:border-red-800/50 hover:bg-red-200 transition-colors">
                 В ЧС
               </button>
             )}
          </div>

          <div 
            className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar overscroll-contain"
            style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
          >
            {/* Personal Info */}
            <div className="premium-card p-4">
               <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 mb-3">
                 <IconUser /> Особисті дані
               </div>
               <div className="space-y-2">
                 <div className="flex justify-between py-1 border-b border-surface-50 dark:border-surface-800/50">
                   <span className="text-[10px] font-semibold text-surface-400">ПІБ</span>
                   <span className="text-sm font-bold text-surface-900 dark:text-white">{worker.name}</span>
                 </div>
                 <div className="flex justify-between py-1 border-b border-surface-50 dark:border-surface-800/50">
                   <span className="text-[10px] font-semibold text-surface-400">Дата народження</span>
                   <span className="text-sm font-bold text-surface-900 dark:text-white">{worker.dob || '---'}</span>
                 </div>
                 <div className="flex justify-between py-1 border-b border-surface-50 dark:border-surface-800/50">
                   <span className="text-[10px] font-semibold text-surface-400">Сімейний стан</span>
                   <span className="text-sm font-bold text-surface-900 dark:text-white">{worker.maritalStatus ? 'Одружений/Заміжня' : 'Неодружений/Не заміжня'}</span>
                 </div>
                 <div className="flex justify-between py-1 border-b border-surface-50 dark:border-surface-800/50">
                   <span className="text-[10px] font-semibold text-surface-400">К-сть дітей</span>
                   <span className="text-sm font-bold text-surface-900 dark:text-white">{worker.childrenCount || 0}</span>
                 </div>
                 {worker.childrenCount && worker.childrenCount > 0 && worker.childrenAges && worker.childrenAges.length > 0 ? (
                   <div className="flex justify-between py-1 border-b border-surface-50 dark:border-surface-800/50">
                     <span className="text-[10px] font-semibold text-surface-400">Вік дітей</span>
                     <span className="text-sm font-bold text-surface-900 dark:text-white">{worker.childrenAges.join(', ')}</span>
                   </div>
                 ) : null}
               </div>
            </div>

            {/* Passport */}
            <div className="bg-white dark:bg-surface-900 p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800">
               <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 mb-3">
                 <IconDocument /> Паспорт
               </div>
               <div className="space-y-3">
                 <div>
                   <div className="text-[10px] font-semibold text-surface-400">Номер</div>
                   <div className="text-sm font-bold text-surface-900 dark:text-white font-mono">{passport?.number || '---'}</div>
                 </div>
                 <div className="grid grid-cols-2 gap-3">
                   <div>
                     <div className="text-[10px] font-semibold text-surface-400">Місце нар.</div>
                     <div className="text-sm font-bold text-surface-900 dark:text-white">{worker.birthPlace || 'Не вказано'}</div>
                   </div>
                   <div>
                     <div className="text-[10px] font-semibold text-surface-400">Дійсний до</div>
                     <div className={`text-sm font-bold ${passport?.status === 'EXPIRED' ? 'text-red-500' : 'text-surface-900 dark:text-white'}`}>{passport?.expiryDate || '---'}</div>
                   </div>
                 </div>
               </div>
            </div>

            {/* Visa */}
            <div className="bg-white dark:bg-surface-900 p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800">
               <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 mb-3">
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                 Віза / ВНЖ
               </div>
               <div className="grid grid-cols-2 gap-3">
                 <div>
                   <div className="text-[10px] font-semibold text-surface-400">Номер</div>
                   <div className="text-sm font-bold text-surface-900 dark:text-white font-mono">{visa?.number || '---'}</div>
                 </div>
                 <div>
                   <div className="text-[10px] font-semibold text-surface-400">Дійсна до</div>
                   <div className={`text-sm font-bold ${visa?.status === 'EXPIRED' ? 'text-red-500' : 'text-surface-900 dark:text-white'}`}>{visa?.expiryDate || '---'}</div>
                 </div>
               </div>
            </div>

            {/* Insurance */}
            <div className="bg-white dark:bg-surface-900 p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 mb-4">
               <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 mb-3">
                 <IconShield /> Медичне страхування
               </div>
               <div className="space-y-3">
                 <div>
                   <div className="text-[10px] font-semibold text-surface-400">Назва компанії (Zdravotní pojišťovna)</div>
                   <div className="text-sm font-bold text-surface-900 dark:text-white">{worker.insuranceName || 'VZP (За замовчуванням)'}</div>
                 </div>
                 <div>
                   <div className="text-[10px] font-semibold text-surface-400">Номер полісу</div>
                   <div className="text-sm font-bold text-surface-900 dark:text-white font-mono">{insurance?.number || '---'}</div>
                 </div>
               </div>
            </div>

            {/* Bank Account */}
            <div className="bg-white dark:bg-surface-900 p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 mb-4">
               <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 mb-3">
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                 Учет / Банківський рахунок
               </div>
               <div className="space-y-3">
                 <div>
                   <div className="text-sm font-bold text-surface-900 dark:text-white font-mono">{worker.iban || 'Не вказано'}</div>
                 </div>
               </div>
            </div>

            {/* Messengers */}
            <div className="bg-white dark:bg-surface-900 p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 mb-4">
               <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-surface-500 dark:text-surface-400 mb-3">
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                 Месенджери
               </div>
               <div className="grid grid-cols-3 gap-3">
                 <div>
                   <div className="text-[10px] font-semibold text-surface-400">Viber</div>
                   <div className="text-sm font-bold text-surface-900 dark:text-white font-mono truncate">{worker.viber || '---'}</div>
                 </div>
                 <div>
                   <div className="text-[10px] font-semibold text-surface-400">Telegram</div>
                   <div className="text-sm font-bold text-surface-900 dark:text-white font-mono truncate">{worker.telegram || '---'}</div>
                 </div>
                 <div>
                   <div className="text-[10px] font-semibold text-surface-400">WhatsApp</div>
                   <div className="text-sm font-bold text-surface-900 dark:text-white font-mono truncate">{worker.whatsapp || '---'}</div>
                 </div>
               </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
