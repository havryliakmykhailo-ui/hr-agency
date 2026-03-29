import React, { useState } from 'react';
import { User, Factory, WorkerDocument } from '../../types';

interface WorkerBlacklistModalProps {
  worker: User | null;
  factories: Factory[];
  documents: WorkerDocument[];
  onClose: () => void;
  onConfirm: (data: {
    name: string;
    reason: string;
    phone?: string;
    dob?: string;
    passportNumber?: string;
    lastFactory?: string;
    comment: string;
  }) => Promise<void>;
  isSubmitting: boolean;
}

export const WorkerBlacklistModal: React.FC<WorkerBlacklistModalProps> = ({
  worker,
  factories,
  documents,
  onClose,
  onConfirm,
  isSubmitting
}) => {
  const [blacklistReason, setBlacklistReason] = useState('');
  const [blacklistComment, setBlacklistComment] = useState('');

  if (!worker) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (worker && blacklistReason) {
      const passport = documents.find(d => d.workerId === worker.id && d.type === 'PASSPORT');
      const factory = factories.find(f => f.id === worker.factoryId);
      
      await onConfirm({
        name: worker.name,
        reason: blacklistReason,
        phone: worker.phone,
        dob: worker.dob,
        passportNumber: passport?.number,
        lastFactory: factory?.name,
        comment: blacklistComment
      });
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-surface-50 dark:bg-surface-950 flex flex-col animate-fade-in-up">
      <div className="h-16 bg-red-50/80 dark:bg-red-950/80 backdrop-blur-xl border-b border-red-200/50 dark:border-red-900/50 flex items-center justify-between px-4 shrink-0 shadow-sm relative z-10">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} className="p-2 -ml-2 text-red-500 hover:text-red-700 dark:hover:text-red-300 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h2 className="text-lg font-black text-red-600 dark:text-red-400 uppercase tracking-widest">
            Додавання в ЧС
          </h2>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
        <div className="p-4 sm:p-6 space-y-6 max-w-3xl mx-auto w-full flex-1">
          <div className="premium-card p-5 sm:p-6">
            <label className="block text-[10px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest mb-2">Працівник</label>
            <div className="text-sm font-bold text-surface-900 dark:text-white bg-surface-50 dark:bg-surface-800/50 p-4 rounded-xl border border-surface-200 dark:border-surface-700">
              {worker.name}
            </div>
          </div>
          <div className="premium-card p-5 sm:p-6">
            <label className="block text-[10px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest mb-2">Причина (обов'язково)</label>
            <textarea 
              required
              value={blacklistReason}
              onChange={e => setBlacklistReason(e.target.value)}
              className="w-full px-4 py-3 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl focus:ring-4 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all text-sm font-bold text-surface-900 dark:text-white placeholder-surface-400"
              placeholder="Вкажіть причину..."
              rows={3}
            />
          </div>
          <div className="premium-card p-5 sm:p-6">
            <label className="block text-[10px] font-black text-surface-500 dark:text-surface-400 uppercase tracking-widest mb-2">Коментар (необов'язково)</label>
            <textarea 
              value={blacklistComment}
              onChange={e => setBlacklistComment(e.target.value)}
              className="w-full px-4 py-3 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-sm font-bold text-surface-900 dark:text-white placeholder-surface-400"
              placeholder="Додаткова інформація..."
              rows={2}
            />
          </div>
        </div>
        <div className="sticky bottom-0 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-t border-surface-200/50 dark:border-surface-800/50 p-4 shrink-0 z-20">
          <div className="max-w-3xl mx-auto flex gap-3">
            <button type="button" onClick={onClose} disabled={isSubmitting} className="flex-1 bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 font-black py-3.5 rounded-xl hover:bg-surface-200 dark:hover:bg-surface-700 disabled:opacity-50 transition-colors uppercase tracking-widest text-sm">
              Скасувати
            </button>
            <button type="submit" disabled={isSubmitting} className="flex-1 bg-red-600 text-white font-black py-3.5 rounded-xl hover:bg-red-700 disabled:opacity-50 transition-colors shadow-lg shadow-red-500/30 uppercase tracking-widest text-sm flex justify-center items-center">
              {isSubmitting ? <span className="animate-pulse">Додавання...</span> : 'Додати в ЧС'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
