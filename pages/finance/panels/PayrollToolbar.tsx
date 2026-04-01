import React from 'react';
import type { User, Factory } from '../../../types';
import { IconPayroll, IconUpload } from '../../../components/Icons';

type ViewMode = 'ALL' | 'BATCHES';

export const PayrollToolbar: React.FC<{
  user: User;
  viewMode: ViewMode;
  onViewModeAll: () => void;
  onViewModeBatches: () => void;
  factoryFilter: string;
  onFactoryFilter: (v: string) => void;
  factories: Factory[];
  pendingImportDraft: unknown | null;
  onOpenUpload: () => void;
}> = ({
  user,
  viewMode,
  onViewModeAll,
  onViewModeBatches,
  factoryFilter,
  onFactoryFilter,
  factories,
  pendingImportDraft,
  onOpenUpload,
}) => (
  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
      <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
        <IconPayroll /> Зарплати
      </h2>
      {user.role !== 'WORKER' && (
        <div className="flex gap-2 bg-surface-100 dark:bg-surface-800 p-1 rounded-xl">
          <button
            type="button"
            onClick={onViewModeAll}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'ALL' ? 'bg-white dark:bg-surface-700 shadow-sm text-brand-600 dark:text-brand-400' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}
          >
            Всі
          </button>
          <button
            type="button"
            onClick={onViewModeBatches}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'BATCHES' ? 'bg-white dark:bg-surface-700 shadow-sm text-brand-600 dark:text-brand-400' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}
          >
            Відомості
          </button>
        </div>
      )}
    </div>

    <div className="flex gap-3 w-full sm:w-auto">
      {user.role !== 'WORKER' && (
        <select
          value={factoryFilter}
          onChange={(e) => onFactoryFilter(e.target.value)}
          className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-700 dark:text-surface-200 shadow-sm w-full sm:w-auto cursor-pointer transition-colors"
        >
          <option value="ALL">Всі заводи</option>
          {factories.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      )}
      {user.role !== 'WORKER' && (
        <button
          type="button"
          disabled={!!pendingImportDraft}
          title={pendingImportDraft ? 'Спочатку підтвердіть або скасуйте поточний імпорт' : undefined}
          onClick={onOpenUpload}
          className="bg-brand-600 hover:bg-brand-700 disabled:opacity-45 disabled:pointer-events-none text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all active:scale-95 shadow-lg flex items-center gap-2 w-full sm:w-auto justify-center whitespace-nowrap"
        >
          <IconUpload /> Завантажити
        </button>
      )}
    </div>
  </div>
);
