import React from 'react';
import type { User, Factory, Housing } from '../../../types';

export interface SettingsCoordinatorAccessPanelProps {
  users: User[];
  factories: Factory[];
  housing: Housing[];
  onOpenAssign: (coord: User) => void;
  toggleWorkerAccess: (userId: string) => void;
  onRequestDeleteCoord: (coordId: string) => void;
}

export function SettingsCoordinatorAccessPanel({
  users, factories, housing, onOpenAssign, toggleWorkerAccess, onRequestDeleteCoord,
}: SettingsCoordinatorAccessPanelProps) {
  return (
    <div className="premium-card overflow-hidden w-full min-w-0 max-w-full">
      <div className="md:hidden p-4 space-y-3 pb-24">
        {users
          .filter(u => u.role === 'COORDINATOR')
          .map(coord => {
            const isBlocked = coord.accessStatus === 'BLOCKED';
            const assignedFactories = factories.filter(f => f.coordinatorId === coord.id || f.coordinatorIds?.includes(coord.id));
            const assignedHousing = housing.filter(h => h.coordinatorId === coord.id);
            return (
              <div
                key={coord.id}
                className="bg-white/70 dark:bg-surface-900/40 border border-surface-200 dark:border-surface-800 rounded-2xl p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3 min-w-0">
                  <div className="min-w-0">
                    <div className="font-black text-surface-900 dark:text-white text-sm break-words">{coord.name}</div>
                    <div className="text-[10px] font-bold text-surface-500 mt-1 break-all">{coord.email}</div>
                    <div className="text-[10px] font-bold text-surface-500 mt-0.5">{coord.phone || '—'}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${
                      isBlocked
                        ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                    }`}
                  >
                    {isBlocked ? 'Заблокований' : 'Активний'}
                  </span>
                </div>
                <div className="mt-3 text-xs font-bold text-surface-600 dark:text-surface-300">
                  Заводів: {assignedFactories.length} · Житла: {assignedHousing.length}
                </div>
                <div className="mt-4 grid grid-cols-1 gap-2">
                  <button
                    onClick={() => setAssignModalCoord(coord)}
                    className="w-full px-4 py-3 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 text-[10px] font-black uppercase tracking-widest rounded-xl shadow-sm border border-brand-100 dark:border-brand-500/30"
                  >
                    Призначення
                  </button>
                  <button
                    onClick={() => toggleWorkerAccess(coord.id)}
                    className={`w-full px-4 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl shadow-sm border ${
                      isBlocked
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                    }`}
                  >
                    {isBlocked ? 'Розблокувати' : 'Заблокувати'}
                  </button>
                  <button
                    onClick={() => setCoordToDelete(coord.id)}
                    className="w-full px-4 py-3 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-700"
                  >
                    Видалити
                  </button>
                </div>
              </div>
            );
          })}
        {users.filter(u => u.role === 'COORDINATOR').length === 0 && (
          <div className="p-8 text-center text-surface-500 font-bold uppercase tracking-widest text-xs">
            Немає координаторів
          </div>
        )}
      </div>
      <div className="hidden md:block overflow-x-auto custom-scrollbar">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-800">
            <tr>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Координатор</th>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Контакти</th>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Статус</th>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Призначення</th>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px] text-right">Дії</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
            {users.filter(u => u.role === 'COORDINATOR').map(coord => {
              const isBlocked = coord.accessStatus === 'BLOCKED';
              const assignedFactories = factories.filter(f => f.coordinatorId === coord.id || f.coordinatorIds?.includes(coord.id));
              const assignedHousing = housing.filter(h => h.coordinatorId === coord.id);

              return (
                <tr key={coord.id} className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-bold text-surface-900 dark:text-white">{coord.name}</div>
                    <div className="text-[10px] font-bold text-surface-500 mt-0.5">Реєстр: {coord.joinedAt}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-surface-700 dark:text-surface-300">{coord.email}</div>
                    <div className="text-[10px] font-bold text-surface-500 mt-0.5">{coord.phone || '---'}</div>
                  </td>
                  <td className="px-6 py-4">
                     {isBlocked ? (
                       <span className="bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-red-200 dark:border-red-500/30">Заблокований</span>
                     ) : (
                       <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-emerald-200 dark:border-emerald-500/30">Активний</span>
                     )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs font-bold text-surface-700 dark:text-surface-300">Заводів: {assignedFactories.length}</div>
                    <div className="text-xs font-bold text-surface-700 dark:text-surface-300">Житла: {assignedHousing.length}</div>
                  </td>
                  <td className="px-6 py-4 flex justify-end gap-2">
                    <button onClick={() => setAssignModalCoord(coord)} className="px-3 py-1.5 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 text-[10px] font-black uppercase tracking-widest rounded-md hover:bg-brand-100 dark:hover:bg-brand-900/40 transition-colors shadow-sm">
                      Призначення
                    </button>
                    <button onClick={() => toggleWorkerAccess(coord.id)} className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-md shadow-sm transition-colors border ${isBlocked ? 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100' : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'}`}>
                      {isBlocked ? 'Розблокувати' : 'Заблокувати'}
                    </button>
                    <button onClick={() => setCoordToDelete(coord.id)} className="px-3 py-1.5 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-md hover:bg-red-700 transition-colors shadow-sm">
                      Видалити
                    </button>
                  </td>
                </tr>
              );
            })}
            {users.filter(u => u.role === 'COORDINATOR').length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-surface-500 font-bold uppercase tracking-widest">
                  Немає координаторів
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
