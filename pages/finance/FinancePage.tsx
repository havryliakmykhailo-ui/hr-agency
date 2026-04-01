import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { CoefficientsContent } from '../../components/CoefficientsContent';
import { IconSettings } from '../../components/Icons';
import { AdvancesContent } from './AdvancesContent';
import { PayrollContent } from './PayrollContent';

const FinancePage: React.FC<{ user: User; initialTab?: string }> = ({ user, initialTab }) => {
  const { advanceSettings, updateAdvanceSettings } = useStore();
  const [tab, setTab] = useState<'ADVANCES' | 'PAYROLL' | 'COEFFICIENTS'>((initialTab as any) || 'ADVANCES');
  
  const [localDays, setLocalDays] = useState(advanceSettings.days);
  const [localAmount, setLocalAmount] = useState(advanceSettings.amount);

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab as any);
    }
  }, [initialTab]);

  const handleSaveSettings = () => {
    updateAdvanceSettings({ days: localDays, amount: localAmount });
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-12 relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div>
          <h1 className="text-4xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase">Фінанси</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">{user.role === 'WORKER' ? 'Ваші аванси та зарплата' : 'Управління авансами та зарплатами'}</p>
        </div>
      </div>

      {user.role === 'OWNER' && tab === 'ADVANCES' && (
        <div className="bg-[conic-gradient(at_bottom_left,_var(--tw-gradient-stops))] from-surface-900 via-brand-950 to-surface-900 rounded-[2rem] p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden border border-brand-500/30 mt-6 mb-6">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/20 blur-[80px] rounded-full pointer-events-none"></div>
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-widest flex items-center gap-3 drop-shadow-md">
                <IconSettings /> Налаштування видачі
              </h2>
              <p className="text-brand-200 text-sm font-semibold mt-2">Глобальні правила для формування авансів (відображаються працівникам)</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 items-end sm:items-center">
              <div className="bg-black/20 border border-white/10 rounded-2xl p-4 backdrop-blur-md w-full sm:w-auto">
                <label className="text-[10px] font-black uppercase tracking-widest text-brand-300 block mb-1.5">Дні видачі авансів</label>
                <input 
                  type="text" 
                  value={localDays} 
                  onChange={e => setLocalDays(e.target.value)} 
                  className="bg-transparent border-b border-brand-500/50 text-white font-bold outline-none w-full pb-1 focus:border-brand-300 transition-colors" 
                />
              </div>
              <div className="bg-black/20 border border-white/10 rounded-2xl p-4 backdrop-blur-md w-full sm:w-auto">
                <label className="text-[10px] font-black uppercase tracking-widest text-brand-300 block mb-1.5">Стандартна сума (CZK)</label>
                <input 
                  type="number" 
                  value={localAmount} 
                  onChange={e => setLocalAmount(Number(e.target.value))} 
                  className="bg-transparent border-b border-brand-500/50 text-white font-bold outline-none w-full pb-1 focus:border-brand-300 transition-colors" 
                />
              </div>
              <button 
                onClick={handleSaveSettings}
                className="bg-brand-600 hover:bg-brand-500 text-white px-6 py-4 rounded-xl font-black uppercase tracking-widest shadow-lg transition-colors border border-brand-400/50 whitespace-nowrap h-full"
              >
                Зберегти
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex space-x-2 border-b border-surface-200 dark:border-surface-800">
        <button 
          className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors ${tab === 'ADVANCES' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('ADVANCES')}
        >
          Аванси
        </button>
        <button 
          className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors ${tab === 'PAYROLL' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('PAYROLL')}
        >
          Зарплати
        </button>
        {user.role === 'OWNER' && (
          <button 
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors ${tab === 'COEFFICIENTS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
            onClick={() => setTab('COEFFICIENTS')}
          >
            Коефіцієнти
          </button>
        )}
      </div>

      {tab === 'ADVANCES' && <AdvancesContent user={user} />}
      {tab === 'PAYROLL' && <PayrollContent user={user} />}
      {tab === 'COEFFICIENTS' && user.role === 'OWNER' && <CoefficientsContent />}
    </div>
  );
};


export default FinancePage;
