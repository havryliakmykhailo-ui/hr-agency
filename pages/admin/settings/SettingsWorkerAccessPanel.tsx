import React from 'react';
import type { User, RegistrationLink } from '../../../types';
import { IconCheck, IconX } from '../../../components/Icons';

export interface SettingsWorkerAccessPanelProps {
  accessWorkers: User[];
  globalLink: RegistrationLink | undefined;
  toggleWorkerAccess: (userId: string) => void;
  onResetPassword: (w: User) => void;
}

export function SettingsWorkerAccessPanel({
  accessWorkers, globalLink, toggleWorkerAccess, onResetPassword,
}: SettingsWorkerAccessPanelProps) {
  return (
    <div className="premium-card overflow-hidden">
      {/* Mobile: cards */}
      <div className="md:hidden p-4 space-y-3 pb-24">
        {accessWorkers.map(w => {
          const isBlocked = w.accessStatus === 'BLOCKED';
          const isGlobalLink = w.registeredViaLinkId === globalLink?.id;

          return (
            <div
              key={w.id}
              className="bg-white/70 dark:bg-surface-900/40 border border-surface-200 dark:border-surface-800 rounded-2xl p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-black text-surface-900 dark:text-white text-sm break-all">
                    {w.email}
                  </div>
                  <div className="text-[10px] font-bold text-surface-500 mt-1">
                    {w.name} {w.joinedAt ? `• Реєстр: ${w.joinedAt}` : ''}
                  </div>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-2">
                  <span
                    className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${
                      isBlocked
                        ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                    }`}
                  >
                    {isBlocked ? 'Blocked' : 'Active'}
                  </span>
                  <span
                    className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md border ${
                      isGlobalLink
                        ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 border-brand-100 dark:border-brand-500/20'
                        : 'text-surface-500 bg-surface-100 dark:bg-surface-800 border-surface-200 dark:border-surface-700'
                    }`}
                  >
                    {isGlobalLink ? 'Global link' : 'Вручну / інше'}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="text-xs font-bold">
                  {w.hasPassword ? (
                    <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <IconCheck /> Встановлено
                    </span>
                  ) : (
                    <span className="text-amber-500 flex items-center gap-1">
                      <IconX /> Потрібно скинути
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2">
                <button
                  onClick={() => toggleWorkerAccess(w.id)}
                  className={`w-full px-4 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl shadow-sm transition-colors border ${
                    isBlocked
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-700/50 dark:text-emerald-300'
                      : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:border-red-800/50 dark:text-red-300'
                  }`}
                >
                  {isBlocked ? 'Розблокувати' : 'Заблокувати'}
                </button>
                <button
                  onClick={() => handleResetPassword(w)}
                  className="w-full px-4 py-3 bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-200 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors shadow-sm border border-surface-200 dark:border-surface-700"
                >
                  Скинути пароль
                </button>
              </div>
            </div>
          );
        })}

        {accessWorkers.length === 0 && (
          <div className="p-8 text-center text-surface-500 font-bold uppercase tracking-widest text-xs">
            Немає працівників
          </div>
        )}
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block overflow-x-auto custom-scrollbar">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-800">
            <tr>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Email / ПІБ</th>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Джерело</th>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Статус Доступу</th>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Пароль</th>
              <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px] text-right">Управління</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
            {accessWorkers.map(w => {
              const isBlocked = w.accessStatus === 'BLOCKED';
              const isGlobalLink = w.registeredViaLinkId === globalLink?.id;

              return (
                <tr key={w.id} className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-bold text-surface-900 dark:text-white">{w.email}</div>
                    <div className="text-[10px] font-bold text-surface-500 mt-0.5">{w.name} • Реєстр: {w.joinedAt}</div>
                  </td>
                  <td className="px-6 py-4">
                     {isGlobalLink ? (
                       <span className="text-[10px] font-black uppercase tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-2.5 py-1 rounded-md border border-brand-100 dark:border-brand-500/20">Global Link</span>
                     ) : (
                       <span className="text-[10px] font-black uppercase tracking-widest text-surface-500 bg-surface-100 dark:bg-surface-800 px-2.5 py-1 rounded-md border border-surface-200 dark:border-surface-700">Вручну / Інше</span>
                     )}
                  </td>
                  <td className="px-6 py-4">
                     {isBlocked ? (
                       <span className="bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-red-200 dark:border-red-500/30">Blocked</span>
                     ) : (
                       <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border border-emerald-200 dark:border-emerald-500/30">Active</span>
                     )}
                  </td>
                  <td className="px-6 py-4">
                     {w.hasPassword ? (
                       <span className="text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1"><IconCheck /> Встановлено</span>
                     ) : (
                       <span className="text-amber-500 text-xs font-bold flex items-center gap-1"><IconX /> Потрібно скинути</span>
                     )}
                  </td>
                  <td className="px-6 py-4 flex justify-end gap-2">
                    <button onClick={() => toggleWorkerAccess(w.id)} className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-md shadow-sm transition-colors border ${isBlocked ? 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100' : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'}`}>
                      {isBlocked ? 'Розблокувати' : 'Заблокувати'}
                    </button>
                    <button onClick={() => handleResetPassword(w)} className="px-3 py-1.5 bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 text-[10px] font-black uppercase tracking-widest rounded-md hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors shadow-sm">
                      Скинути Пароль
                    </button>
                  </td>
                </tr>
              );
            })}
            {accessWorkers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-surface-500 font-bold uppercase tracking-widest">
                  Немає працівників
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
