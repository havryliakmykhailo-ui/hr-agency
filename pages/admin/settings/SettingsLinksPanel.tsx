import React from 'react';
import type { User, Role, Factory, Housing, RegistrationLink } from '../../../types';
import { toast } from 'sonner';
import { IconUsers } from '../../../components/Icons';

export interface SettingsLinksPanelProps {
  user: User;
  factories: Factory[];
  housing: Housing[];
  globalLink: RegistrationLink | undefined;
  quickInviteRole: Role;
  setQuickInviteRole: React.Dispatch<React.SetStateAction<Role>>;
  setQuickInviteHousing: (v: string | undefined) => void;
  quickInviteFactory: string | undefined;
  setQuickInviteFactory: (v: string | undefined) => void;
  ownerQuickHousingOptions: Housing[];
  quickInviteHousing: string | undefined;
  generateInviteLink: (data: Omit<RegistrationLink, 'id' | 'token' | 'createdAt' | 'currentUses' | 'status'>) => Promise<boolean>;
  coordinatorFactories: Factory[];
  coordWorkerFactory: string | undefined;
  setCoordWorkerFactory: (v: string | undefined) => void;
  coordWorkerHousing: string | undefined;
  setCoordWorkerHousing: (v: string | undefined) => void;
  coordWorkerHousingOptions: Housing[];
  myWorkerLinks: RegistrationLink[];
  copyToClipboard: (token: string) => void;
  updateGlobalLinkBindings: (factoryId?: string, housingId?: string) => void;
  toggleGlobalLinkStatus: () => void;
  setShowRegenGlobalConfirm: (v: boolean) => void;
}

export function SettingsLinksPanel(props: SettingsLinksPanelProps) {
  const {
    user, factories, housing, globalLink, quickInviteRole, setQuickInviteRole, setQuickInviteHousing,
    quickInviteFactory, setQuickInviteFactory, ownerQuickHousingOptions, quickInviteHousing, generateInviteLink,
    coordinatorFactories, coordWorkerFactory, setCoordWorkerFactory, coordWorkerHousing, setCoordWorkerHousing,
    coordWorkerHousingOptions, myWorkerLinks, copyToClipboard, updateGlobalLinkBindings, toggleGlobalLinkStatus,
    setShowRegenGlobalConfirm,
  } = props;
  return (
    <div className="space-y-6">
      {/* Quick Invite Section */}
      {user.role === 'OWNER' && (
        <div className="premium-card p-4 sm:p-6 border-brand-200 dark:border-brand-500/30 bg-brand-50/30 dark:bg-brand-500/5">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/20">
              <IconUsers />
            </div>
            <div>
              <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Швидке запрошення</h2>
              <p className="text-xs font-bold text-surface-500 uppercase tracking-widest">Створіть посилання для миттєвого підключення</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Роль користувача</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <button 
                  type="button"
                  onClick={() => { setQuickInviteRole('WORKER'); setQuickInviteHousing(undefined); }}
                  className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all border w-full ${quickInviteRole === 'WORKER' ? 'bg-brand-600 text-white border-brand-600 shadow-md' : 'bg-white dark:bg-surface-800 text-surface-600 border-surface-200 dark:border-surface-700 hover:border-brand-300'}`}
                >
                  Працівник
                </button>
                <button 
                  type="button"
                  onClick={() => { setQuickInviteRole('COORDINATOR'); setQuickInviteHousing(undefined); }}
                  className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all border w-full ${quickInviteRole === 'COORDINATOR' ? 'bg-brand-600 text-white border-brand-600 shadow-md' : 'bg-white dark:bg-surface-800 text-surface-600 border-surface-200 dark:border-surface-700 hover:border-brand-300'}`}
                >
                  Координатор
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Завод (обов&apos;язково)</label>
              <select 
                className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                onChange={(e) => {
                  const v = e.target.value || undefined;
                  setQuickInviteFactory(v);
                  setQuickInviteHousing(undefined);
                }}
                value={quickInviteFactory || ''}
              >
                <option value="">— Оберіть завод —</option>
                {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
          </div>

          {quickInviteRole === 'WORKER' && (
            <div className="mt-4 space-y-2 w-full max-w-none">
              <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Житло (опціонально)</label>
              <select
                className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                disabled={!quickInviteFactory}
                value={quickInviteHousing || ''}
                onChange={(e) => setQuickInviteHousing(e.target.value || undefined)}
              >
                <option value="">— Без житла —</option>
                {ownerQuickHousingOptions.map(h => (
                  <option key={h.id} value={h.id}>{h.address.split(',')[0]}</option>
                ))}
              </select>
              <p className="text-[10px] font-semibold text-surface-400">Після реєстрації працівник отримає обраний завод і житло в профілі.</p>
            </div>
          )}

          <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center">
            <button 
              type="button"
              onClick={() => {
                if (!quickInviteFactory) {
                  toast.error('Оберіть завод для запрошення');
                  return;
                }
                generateInviteLink({
                  role: quickInviteRole,
                  createdBy: user.id,
                  factoryId: quickInviteFactory,
                  housingId: quickInviteRole === 'WORKER' ? quickInviteHousing : undefined,
                  maxUses: quickInviteRole === 'COORDINATOR' ? 1 : 100,
                  isGlobal: false
                }).then((ok) => {
                  if (ok) toast.success('Посилання згенеровано (див. список нижче)');
                });
              }}
              className="bg-surface-900 dark:bg-brand-600 text-white py-3.5 px-6 sm:px-8 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-surface-800 dark:hover:bg-brand-500 transition-all shadow-lg active:scale-95 w-full sm:w-auto"
            >
              Згенерувати посилання
            </button>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white">
                Мої посилання для працівників
              </h3>
              <span className="text-[10px] font-black uppercase tracking-widest text-surface-500">
                {myWorkerLinks.length}
              </span>
            </div>

            {myWorkerLinks.length === 0 ? (
              <div className="mt-3 text-xs font-bold text-surface-500 bg-white/60 dark:bg-surface-900/40 border border-surface-200 dark:border-surface-800 rounded-2xl p-4">
                Поки що немає згенерованих посилань. Після генерації посилання з’явиться тут одразу.
              </div>
            ) : (
              <div className="mt-3 grid gap-3">
                {myWorkerLinks.slice(0, 6).map(link => (
                  <div key={link.id} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl p-4 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-1">
                          Статус: <span className="text-surface-900 dark:text-white">{link.status}</span> • Використано:{' '}
                          <span className="text-surface-900 dark:text-white">{link.currentUses ?? 0}</span>
                        </div>
                        <code className="block text-brand-700 dark:text-brand-400 font-bold text-xs break-all select-all">
                          {window.location.origin}{window.location.pathname}?register={link.token}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(link.token)}
                        className="bg-white dark:bg-surface-800 hover:bg-brand-50 dark:hover:bg-brand-500/10 text-brand-700 dark:text-brand-400 border border-surface-200 dark:border-surface-700 hover:border-brand-300 dark:hover:border-brand-500 px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-sm shrink-0 w-full sm:w-auto"
                      >
                        Копіювати
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {user.role === 'COORDINATOR' && (
        <div className="premium-card p-6 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-500/5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <IconUsers />
            </div>
            <div>
              <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Запрошення працівників</h2>
              <p className="text-xs font-bold text-surface-500 uppercase tracking-widest">Оберіть завод і за потреби житло — дані потраплять у профіль після реєстрації</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Завод (обов&apos;язково)</label>
              <select
                className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-emerald-500 text-surface-900 dark:text-white"
                value={coordWorkerFactory || ''}
                onChange={(e) => {
                  setCoordWorkerFactory(e.target.value || undefined);
                  setCoordWorkerHousing(undefined);
                }}
              >
                <option value="">— Оберіть завод —</option>
                {coordinatorFactories.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 ml-1">Житло (опціонально)</label>
              <select
                className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-emerald-500 text-surface-900 dark:text-white disabled:opacity-50"
                disabled={!coordWorkerFactory}
                value={coordWorkerHousing || ''}
                onChange={(e) => setCoordWorkerHousing(e.target.value || undefined)}
              >
                <option value="">— Без житла —</option>
                {coordWorkerHousingOptions.map(h => (
                  <option key={h.id} value={h.id}>{h.address.split(',')[0]}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="button"
            className="mt-4 bg-emerald-700 hover:bg-emerald-800 text-white py-3 px-8 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-lg"
            onClick={async () => {
              if (!coordWorkerFactory) {
                toast.error('Оберіть завод для запрошення працівника');
                return;
              }
              const ok = await generateInviteLink({
                role: 'WORKER',
                createdBy: user.id,
                factoryId: coordWorkerFactory,
                housingId: coordWorkerHousing,
                maxUses: 100,
                isGlobal: false
              });
              if (ok) toast.success('Посилання згенеровано');
            }}
          >
            Згенерувати посилання для працівника
          </button>

          <div className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white">
                Мої посилання для працівників
              </h3>
              <span className="text-[10px] font-black uppercase tracking-widest text-surface-500">
                {myWorkerLinks.length}
              </span>
            </div>

            {myWorkerLinks.length === 0 ? (
              <div className="mt-3 text-xs font-bold text-surface-500 bg-white/60 dark:bg-surface-900/40 border border-surface-200 dark:border-surface-800 rounded-2xl p-4">
                Поки що немає згенерованих посилань. Згенеруйте перше — і воно з’явиться тут одразу.
              </div>
            ) : (
              <div className="mt-3 grid gap-3">
                {myWorkerLinks.slice(0, 6).map(link => (
                  <div key={link.id} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl p-4 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-1">
                          Статус: <span className="text-surface-900 dark:text-white">{link.status}</span> • Використано: <span className="text-surface-900 dark:text-white">{link.currentUses ?? 0}</span>
                        </div>
                        <code className="block text-emerald-700 dark:text-emerald-400 font-bold text-xs break-all select-all">
                          {window.location.origin}{window.location.pathname}?register={link.token}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(link.token)}
                        className="bg-white dark:bg-surface-800 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-surface-200 dark:border-surface-700 hover:border-emerald-300 dark:hover:border-emerald-500 px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-sm shrink-0 w-full sm:w-auto"
                      >
                        Копіювати
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {globalLink && (
        <div className="premium-card p-8 max-w-4xl relative overflow-hidden">
       
       <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-8 relative z-10">
          <div>
             <h2 className="text-2xl font-black text-surface-900 dark:text-white uppercase tracking-tight mb-2">Глобальне посилання Worker App</h2>
             <p className="text-sm font-semibold text-surface-500 dark:text-surface-400 max-w-md">
               Єдине постійне посилання. Створіть один раз та надсилайте всім новим працівникам для швидкої самореєстрації. Без лімітів.
             </p>
          </div>
          <span className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border shadow-sm shrink-0 ${globalLink.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30' : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30'}`}>
             {globalLink.status === 'ACTIVE' ? 'Активне' : 'Деактивовано'}
          </span>
       </div>

       <div className="bg-surface-50 dark:bg-surface-800/50 rounded-2xl p-5 border border-surface-200 dark:border-surface-700 flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 shadow-inner relative z-10">
          <code className="text-brand-600 dark:text-brand-400 font-bold text-sm sm:text-base break-all w-full text-center sm:text-left select-all">
            {window.location.origin}{window.location.pathname}?register={globalLink.token}
          </code>
          <button onClick={() => copyToClipboard(globalLink.token)} className="bg-white dark:bg-surface-800 hover:bg-brand-50 dark:hover:bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-surface-200 dark:border-surface-700 hover:border-brand-300 dark:hover:border-brand-500 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-sm shrink-0 w-full sm:w-auto">
            Копіювати
          </button>
       </div>

       <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8 relative z-10">
          <div className="premium-card p-5">
            <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-2">Дефолтний завод (Опціонально)</label>
            <select 
              value={globalLink.factoryId || ''} 
              onChange={e => updateGlobalLinkBindings(e.target.value || undefined, globalLink.housingId)} 
              className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 cursor-pointer text-surface-900 dark:text-white transition-colors"
            >
              <option value="">Без прив'язки</option>
              {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <p className="text-[10px] font-semibold text-surface-400 mt-2">Всі зареєстровані будуть автоматично закріплені за цим заводом.</p>
          </div>

          <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl p-5 shadow-sm">
            <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-2">Дефолтне житло (Опціонально)</label>
            <select 
              value={globalLink.housingId || ''} 
              onChange={e => updateGlobalLinkBindings(globalLink.factoryId, e.target.value || undefined)} 
              className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 cursor-pointer text-surface-900 dark:text-white transition-colors"
            >
              <option value="">Без прив'язки</option>
              {housing.map(h => <option key={h.id} value={h.id}>{h.address.split(',')[0]}</option>)}
            </select>
            <p className="text-[10px] font-semibold text-surface-400 mt-2">Всі зареєстровані будуть автоматично закріплені за цим житлом.</p>
          </div>
       </div>

       <div className="flex flex-col sm:flex-row justify-between items-center pt-6 border-t border-surface-100 dark:border-surface-800 gap-4 relative z-10">
          <div className="text-sm font-bold text-surface-500 flex items-center gap-2">
            <IconUsers />
            Зареєстровано: <span className="text-brand-600 dark:text-brand-400 font-black text-lg">{globalLink.currentUses}</span> людей
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
             <button onClick={toggleGlobalLinkStatus} className={`flex-1 sm:flex-none px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-sm border ${globalLink.status === 'ACTIVE' ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100 dark:bg-amber-900/20 dark:border-amber-700/50 dark:text-amber-400' : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-700/50 dark:text-emerald-400'}`}>
               {globalLink.status === 'ACTIVE' ? 'Деактивувати' : 'Активувати'}
             </button>
             <button onClick={() => setShowRegenGlobalConfirm(true)} className="flex-1 sm:flex-none bg-surface-900 dark:bg-brand-600 text-white hover:bg-surface-800 dark:hover:bg-brand-500 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-md active:scale-95">
               Перегенерувати
             </button>
          </div>
       </div>
    </div>
      )}
    </div>
  );
}
