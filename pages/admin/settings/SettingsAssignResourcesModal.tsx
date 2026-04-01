import React from 'react';
import type { User, Factory, Housing } from '../../../types';
import { IconX, IconCheck } from '../../../components/Icons';

export interface SettingsAssignResourcesModalProps {
  assignModalCoord: User | null;
  onClose: () => void;
  factories: Factory[];
  housing: Housing[];
  updateFactory: (id: string, data: Partial<Factory>) => void;
  updateHousing: (id: string, data: Partial<Housing>) => void;
}

export function SettingsAssignResourcesModal({
  assignModalCoord, onClose, factories, housing, updateFactory, updateHousing,
}: SettingsAssignResourcesModalProps) {
  if (!assignModalCoord) return null;
  return (
    <div className="fixed inset-0 bg-surface-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="premium-card shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in-up">
        <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center shrink-0">
          <div>
            <h3 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Призначення ресурсів</h3>
            <p className="text-xs font-bold text-surface-500 mt-1">Координатор: {assignModalCoord.name}</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 transition-colors">
            <IconX />
          </button>
        </div>
        <div className="p-6 space-y-6 flex-1 overflow-y-auto custom-scrollbar">
          <div>
            <h4 className="text-sm font-black text-surface-900 dark:text-white uppercase tracking-widest mb-3">Заводи</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {factories.map(f => {
                const isAssigned = f.coordinatorId === assignModalCoord.id || f.coordinatorIds?.includes(assignModalCoord.id);
                return (
                  <label key={f.id} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${isAssigned ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10 shadow-sm' : 'border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 hover:border-brand-300'}`}>
                    <input 
                      type="checkbox" 
                      className="hidden" 
                      checked={isAssigned}
                      onChange={() => {
                        const newIds = isAssigned 
                          ? (f.coordinatorIds || []).filter(id => id !== assignModalCoord.id)
                          : [...(f.coordinatorIds || []), assignModalCoord.id];
                        updateFactory(f.id, { coordinatorIds: newIds, coordinatorId: newIds[0] || undefined });
                      }}
                    />
                    <div className={`w-5 h-5 rounded flex items-center justify-center border-2 shrink-0 transition-colors ${isAssigned ? 'bg-brand-500 border-brand-500 text-white' : 'bg-white dark:bg-surface-900 border-surface-300 dark:border-surface-600 text-transparent'}`}>
                      <IconCheck />
                    </div>
                    <div className="overflow-hidden">
                      <div className="text-sm font-bold text-surface-900 dark:text-white truncate">{f.name}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <h4 className="text-sm font-black text-surface-900 dark:text-white uppercase tracking-widest mb-3">Житло</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {housing.map(h => {
                const isAssigned = h.coordinatorId === assignModalCoord.id;
                return (
                  <label key={h.id} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${isAssigned ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10 shadow-sm' : 'border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 hover:border-brand-300'}`}>
                    <input 
                      type="checkbox" 
                      className="hidden" 
                      checked={isAssigned}
                      onChange={() => {
                        updateHousing(h.id, { coordinatorId: isAssigned ? undefined : assignModalCoord.id });
                      }}
                    />
                    <div className={`w-5 h-5 rounded flex items-center justify-center border-2 shrink-0 transition-colors ${isAssigned ? 'bg-brand-500 border-brand-500 text-white' : 'bg-white dark:bg-surface-900 border-surface-300 dark:border-surface-600 text-transparent'}`}>
                      <IconCheck />
                    </div>
                    <div className="overflow-hidden">
                      <div className="text-sm font-bold text-surface-900 dark:text-white truncate">{h.address.split(',')[0]}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
        <div className="p-6 border-t border-surface-100 dark:border-surface-800 flex justify-end shrink-0 sticky bottom-0 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl z-10 py-2">
          <button type="button" onClick={onClose} className="bg-brand-600 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-brand-700 transition-colors">
            Готово
          </button>
        </div>
      </div>
    </div>
  );
}
