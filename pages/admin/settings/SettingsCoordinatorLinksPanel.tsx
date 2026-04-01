import React from 'react';
import type { User, Factory, RegistrationLink } from '../../../types';
import { toast } from 'sonner';

export interface SettingsCoordinatorLinksPanelProps {
  user: User;
  factories: Factory[];
  coordLinkFactoryId: string | undefined;
  setCoordLinkFactoryId: (v: string | undefined) => void;
  generateInviteLink: (data: Omit<RegistrationLink, 'id' | 'token' | 'createdAt' | 'currentUses' | 'status'>) => Promise<boolean>;
  coordLinks: RegistrationLink[];
  copyToClipboard: (token: string) => void;
  updateInviteLinkStatus: (id: string, status: RegistrationLink['status']) => void;
}

export function SettingsCoordinatorLinksPanel({
  user, factories, coordLinkFactoryId, setCoordLinkFactoryId, generateInviteLink, coordLinks, copyToClipboard, updateInviteLinkStatus,
}: SettingsCoordinatorLinksPanelProps) {
  return (
    <div className="premium-card p-4 sm:p-6 w-full min-w-0 max-w-full overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 min-w-0">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight leading-tight break-words">Посилання для координаторів</h2>
          <p className="text-xs font-bold text-surface-500 mt-1 break-words">Спочатку оберіть завод — новий координатор отримає його в профілі після реєстрації</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end w-full lg:w-auto min-w-0">
          <div className="space-y-1 w-full sm:min-w-[220px] min-w-0">
            <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Завод *</label>
            <select
              className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2.5 text-sm font-bold text-surface-900 dark:text-white"
              value={coordLinkFactoryId || ''}
              onChange={(e) => setCoordLinkFactoryId(e.target.value || undefined)}
            >
              <option value="">— Оберіть —</option>
              {factories.map(f => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>
          <button 
            type="button"
            onClick={() => {
              if (!coordLinkFactoryId) {
                toast.error('Оберіть завод для майбутнього координатора');
                return;
              }
              generateInviteLink({
                role: 'COORDINATOR',
                createdBy: user.id,
                factoryId: coordLinkFactoryId,
                maxUses: 1,
                isGlobal: false
              });
              toast.success('Посилання згенеровано');
            }}
            className="bg-brand-600 text-white px-4 py-3 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest hover:bg-brand-700 transition-colors w-full sm:w-auto min-w-0 leading-tight"
          >
            <span className="sm:hidden">+ Згенерувати</span>
            <span className="hidden sm:inline">+ Згенерувати посилання</span>
          </button>
        </div>
      </div>
      
      <div className="space-y-4">
        {coordLinks.map(link => (
          <div key={link.id} className="p-4 rounded-2xl border border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-800/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex-1 min-w-0 w-full">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border ${
                  link.status === 'PENDING' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                  link.status === 'REGISTERED' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                  'bg-surface-200 text-surface-600 border-surface-300'
                }`}>
                  {link.status}
                </span>
                <span className="text-xs font-bold text-surface-500">Створено: {new Date(link.createdAt).toLocaleDateString()}</span>
                {link.factoryId && (
                  <span className="text-[10px] font-black uppercase tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-2 py-0.5 rounded border border-brand-100 dark:border-brand-500/20">
                    Завод: {factories.find(f => f.id === link.factoryId)?.name || link.factoryId.slice(0, 8)}
                  </span>
                )}
              </div>
              <code className="text-brand-600 dark:text-brand-400 font-bold text-xs sm:text-sm block mt-2 break-all select-all">
                {window.location.origin}{window.location.pathname}?register={link.token}
              </code>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full sm:w-auto">
              <button 
                onClick={() => copyToClipboard(link.token)}
                className="px-4 py-2 bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 rounded-lg text-xs font-bold text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-600 transition-colors w-full sm:w-auto"
              >
                Копіювати
              </button>
              {link.status === 'PENDING' && (
                <button 
                  onClick={() => updateInviteLinkStatus(link.id, 'INACTIVE')}
                  className="px-4 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors w-full sm:w-auto"
                >
                  Деактивувати
                </button>
              )}
            </div>
          </div>
        ))}
        {coordLinks.length === 0 && (
          <div className="text-center py-8 text-surface-500 font-bold uppercase tracking-widest text-sm">
            Немає згенерованих посилань
          </div>
        )}
      </div>
    </div>
  );
}
