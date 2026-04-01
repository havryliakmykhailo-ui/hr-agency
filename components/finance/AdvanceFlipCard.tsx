import React, { useState } from 'react';
import { Advance, Factory, User } from '../../types';
import { MoneyStack } from '../MoneyStack';
import { IconCheck, IconX } from '../Icons';
import { WorkerQuickActions } from '../WorkerQuickActions';
import { getAdvanceStatusColor, getAdvanceStatusLabel } from './financeAdvanceStatus';

interface AdvanceFlipCardProps {
  advance: Advance;
  worker: User | undefined;
  factory: Factory | undefined;
  workerHistory: Advance[];
  currentUser: User;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onShowQR: (id: string) => void;
}

export const AdvanceFlipCard: React.FC<AdvanceFlipCardProps> = ({
  advance,
  worker,
  factory,
  workerHistory,
  currentUser,
  onApprove,
  onReject,
  onShowQR,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [touchStartPos, setTouchStartPos] = useState<{ x: number; y: number } | null>(null);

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

  const isDeducted = advance.deductedFromSalary;

  return (
    <div
      style={{ perspective: '1500px' }}
      className="w-full h-[520px] relative z-10 group"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transition: 'transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1)',
        }}
        className="w-full h-full relative"
      >
        <div
          style={{
            backfaceVisibility: 'hidden',
            zIndex: isFlipped ? 1 : 2,
            pointerEvents: isFlipped ? 'none' : 'auto',
          }}
          className="absolute inset-0 w-full h-full premium-card hover:shadow-xl transition-all p-6 flex flex-col overflow-hidden cursor-pointer"
          onClick={flipToBack}
        >
          <div
            className={`absolute top-0 left-0 w-full h-1.5 ${isDeducted ? 'bg-purple-500' : advance.status === 'PENDING' ? 'bg-amber-400' : advance.status === 'APPROVED' ? 'bg-emerald-500' : advance.status === 'REJECTED' ? 'bg-red-500' : 'bg-surface-400'}`}
          ></div>

          <div className="flex justify-between items-start mb-4 shrink-0">
            <span
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${isDeducted ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300' : getAdvanceStatusColor(advance.status)}`}
            >
              {isDeducted ? 'УТРИМАНО ІЗ ЗП' : getAdvanceStatusLabel(advance.status)}
            </span>
            <span className="text-xs font-bold text-surface-400 bg-surface-50 dark:bg-surface-800 px-3 py-1.5 rounded-lg border border-surface-100 dark:border-surface-700">
              {advance.date}
            </span>
          </div>

          <div className="flex items-center gap-4 mb-4 shrink-0">
            {worker?.avatar ? (
              <img
                src={worker.avatar}
                alt="avatar"
                className="w-12 h-12 rounded-2xl object-cover shadow-sm ring-1 ring-surface-200 dark:ring-surface-700 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-surface-100 dark:bg-surface-800 text-surface-500 font-black flex items-center justify-center text-xl shadow-inner shrink-0">
                {worker?.name.charAt(0) || '?'}
              </div>
            )}
            <div className="overflow-hidden flex-1">
              <div className="font-extrabold text-lg text-surface-900 dark:text-white leading-tight truncate">
                {currentUser.role === 'WORKER' ? 'Моя заявка' : worker?.name || 'Невідомий'}
              </div>
              <div className="text-[10px] font-black uppercase tracking-widest text-brand-500 dark:text-brand-400 mt-1 truncate">
                {factory?.name || 'Без заводу'}
              </div>
            </div>
            {currentUser.role !== 'WORKER' && worker && (
              <div className="shrink-0">
                <WorkerQuickActions worker={worker} />
              </div>
            )}
          </div>

          <div className="mb-4 bg-surface-50 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-100 dark:border-surface-700 flex flex-col gap-3 flex-1 overflow-y-auto custom-scrollbar overscroll-contain">
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-1">Сума заявки</div>
              <div className="text-3xl font-black text-surface-900 dark:text-white leading-none tracking-tight">
                {advance.amount} <span className="text-sm font-bold text-surface-500 ml-1">{advance.currency}</span>
              </div>
            </div>
            <div className="flex w-full">
              <MoneyStack amount={advance.amount} status={advance.status as any} inlineBreakdown />
            </div>
            {isDeducted && (
              <div className="mt-2 pt-2 border-t border-surface-200 dark:border-surface-700">
                <div className="text-[9px] font-black uppercase tracking-widest text-purple-500 mb-1">
                  Інформація про списання
                </div>
                <div className="text-xs font-bold text-surface-700 dark:text-surface-300">Списано із ЗП за {advance.deductedMonth}</div>
              </div>
            )}
          </div>

          <div className="mt-auto pt-2 shrink-0 no-flip">
            {advance.status === 'PENDING' && currentUser.role !== 'WORKER' && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onApprove(advance.id);
                  }}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-xl font-black flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all text-xs uppercase tracking-widest active:scale-95"
                >
                  <IconCheck /> Підтвердити
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onReject(advance.id);
                  }}
                  className="bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-500/10 dark:hover:bg-red-500/20 py-3 rounded-xl font-black flex items-center justify-center gap-2 border border-red-200 dark:border-red-900/50 transition-colors text-xs uppercase tracking-widest"
                >
                  <IconX /> Скасувати
                </button>
              </div>
            )}

            {advance.status === 'APPROVED' && advance.qrCodeUrl && currentUser.role !== 'WORKER' && !isDeducted && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onShowQR(advance.id);
                }}
                className="w-full bg-brand-50 dark:bg-brand-500/10 hover:bg-brand-100 dark:hover:bg-brand-500/20 text-brand-600 dark:text-brand-400 font-black py-3 rounded-xl border border-brand-200 dark:border-brand-500/30 transition-colors text-xs uppercase tracking-widest border-dashed"
              >
                Показати QR Код (SPD)
              </button>
            )}

            {advance.status === 'REJECTED' && (
              <div className="w-full text-center py-2.5 rounded-xl border-2 border-dashed border-surface-200 dark:border-surface-700 text-surface-400 text-xs font-bold uppercase tracking-widest">
                Заявку скасовано
              </div>
            )}

            {currentUser.role === 'WORKER' && advance.status === 'PENDING' && (
              <div className="w-full text-center py-2.5 rounded-xl border-2 border-dashed border-amber-200 dark:border-amber-900/50 text-amber-500 text-xs font-bold uppercase tracking-widest">
                Заявка в обробці
              </div>
            )}

            {currentUser.role === 'WORKER' && advance.status === 'APPROVED' && !isDeducted && (
              <div className="w-full text-center py-2.5 rounded-xl border-2 border-dashed border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-500 text-xs font-bold uppercase tracking-widest bg-emerald-50 dark:bg-emerald-500/10">
                Затверджено. Очікуйте виплату.
              </div>
            )}

            {currentUser.role === 'WORKER' && (advance.status === 'PAID' || isDeducted) && (
              <div
                className={`w-full text-center py-2.5 rounded-xl border-2 border-dashed text-xs font-bold uppercase tracking-widest ${isDeducted ? 'border-purple-200 dark:border-purple-900/50 text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20' : 'border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'}`}
              >
                {isDeducted ? 'Списано із Зарплати' : 'Виплачено'}
              </div>
            )}
          </div>

          <div className="absolute bottom-2 left-1/2 -transurface-x-1/2 text-[8px] font-black uppercase tracking-widest text-surface-300 dark:text-surface-600 flex items-center gap-1 pointer-events-none">
            <svg className="w-3 h-3 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"
              />
            </svg>
            Історія
          </div>
        </div>

        <div
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            zIndex: isFlipped ? 2 : 1,
            pointerEvents: isFlipped ? 'auto' : 'none',
          }}
          className="absolute inset-0 w-full h-full bg-surface-50 dark:bg-surface-950 rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.1)] border border-surface-300 dark:border-surface-700 flex flex-col overflow-hidden"
        >
          <div className="p-5 border-b border-surface-200/50 dark:border-surface-800/50 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl flex justify-between items-center shrink-0 relative z-10">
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
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div>
                <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-sm truncate max-w-[180px]">
                  Історія авансів
                </h3>
                <p className="text-[10px] font-bold text-surface-500 mt-0.5 truncate max-w-[180px]">
                  {currentUser.role === 'WORKER' ? 'Моя історія' : worker?.name}
                </p>
              </div>
            </div>
          </div>

          <div
            className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar overscroll-contain bg-surface-50 dark:bg-surface-950/50"
            style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
          >
            {workerHistory
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map((h) => (
                <div key={h.id} className="premium-card p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-surface-400 mb-1">{h.date.split('-').reverse().join('.')}</div>
                    <div className="text-lg font-black text-surface-900 dark:text-white leading-none">
                      {h.amount} <span className="text-[10px] font-bold text-surface-500">CZK</span>
                    </div>
                    {h.deductedFromSalary && (
                      <div className="text-[9px] font-black uppercase tracking-widest text-purple-500 mt-1">
                        Списано {h.deductedMonth}
                      </div>
                    )}
                  </div>
                  <div
                    className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${h.deductedFromSalary ? 'bg-purple-100 text-purple-700' : getAdvanceStatusColor(h.status)}`}
                  >
                    {h.deductedFromSalary ? 'DEDUCTED' : getAdvanceStatusLabel(h.status)}
                  </div>
                </div>
              ))}
            {workerHistory.length === 0 && (
              <div className="text-center p-8 text-surface-400 font-bold border-2 border-dashed border-surface-200 dark:border-surface-700 rounded-2xl">
                Історія порожня.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
