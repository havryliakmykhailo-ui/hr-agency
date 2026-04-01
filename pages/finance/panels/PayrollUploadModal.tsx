import React from 'react';
import type { User, Factory } from '../../../types';
import { IconX } from '../../../components/Icons';

export const PayrollUploadModal: React.FC<{
  user: User;
  open: boolean;
  isUploading: boolean;
  uploadFactory: string;
  uploadMonth: string;
  factoriesForUpload: Factory[];
  onClose: () => void;
  onFactoryChange: (v: string) => void;
  onMonthChange: (v: string) => void;
  onFileChange: (f: File | null) => void;
  onSubmit: (e: React.FormEvent) => void;
}> = ({
  user,
  open,
  isUploading,
  uploadFactory,
  uploadMonth,
  factoriesForUpload,
  onClose,
  onFactoryChange,
  onMonthChange,
  onFileChange,
  onSubmit,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/60 backdrop-blur-sm p-4"
      onClick={() => !isUploading && onClose()}
    >
      <div className="premium-card w-full max-w-lg shadow-2xl flex flex-col overflow-hidden animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50 shrink-0">
          <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Завантаження відомості</h3>
          {!isUploading && (
            <button type="button" onClick={onClose} className="p-2 text-surface-400 hover:text-red-500 rounded-xl transition-colors">
              <IconX />
            </button>
          )}
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-5 overflow-y-auto custom-scrollbar max-h-[75vh]">
          {isUploading ? (
            <div className="py-12 flex flex-col items-center justify-center">
              <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mb-4"></div>
              <p className="font-bold text-surface-700 dark:text-surface-300 text-center px-2">
                Парсинг PDF і ШІ за промптом заводу… далі відкриється підтвердження (БД — лише після вашого ОК)
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Завод *</label>
                <select
                  required
                  value={uploadFactory}
                  onChange={(e) => onFactoryChange(e.target.value)}
                  className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                >
                  <option value="" disabled>
                    Оберіть завод...
                  </option>
                  {factoriesForUpload.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                {user.role === 'COORDINATOR' && factoriesForUpload.length === 0 && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 font-semibold">
                    Немає заводів, де ви призначені координатором — імпорт недоступний.
                  </p>
                )}
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Місяць *</label>
                <input
                  type="month"
                  required
                  value={uploadMonth}
                  onChange={(e) => onMonthChange(e.target.value)}
                  className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-1 block">Файл (PDF, XLS, CSV, IMG) *</label>
                <input
                  type="file"
                  required
                  accept=".pdf,.xls,.xlsx,.csv,.jpg,.jpeg,.png"
                  onChange={(e) => onFileChange(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-surface-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:tracking-widest file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer border border-surface-200 dark:border-surface-700 rounded-xl p-1 bg-surface-50 dark:bg-surface-800"
                />
              </div>
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={user.role === 'COORDINATOR' && factoriesForUpload.length === 0}
                  className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:pointer-events-none text-white font-black py-3.5 rounded-xl shadow-lg active:scale-95 transition-all text-sm uppercase tracking-widest"
                >
                  Завантажити та розібрати
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
