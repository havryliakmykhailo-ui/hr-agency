import React, { useState } from 'react';
import { BlacklistEntry } from '../../types';
import { IconShield, IconX } from '../Icons';

export const BlacklistFlipCard: React.FC<{ entry: BlacklistEntry, onRemove: () => void }> = ({ entry, onRemove }) => {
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
