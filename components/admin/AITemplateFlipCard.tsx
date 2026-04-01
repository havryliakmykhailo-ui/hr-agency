import React, { useState } from 'react';
import { QnA } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { IconBot, IconEdit, IconX, IconFactory, IconCheck } from '../Icons';

export const AITemplateFlipCard: React.FC<{ template: QnA, onEdit: () => void, onDelete: () => void }> = ({ template, onEdit, onDelete }) => {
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
