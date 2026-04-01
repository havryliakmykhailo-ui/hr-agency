import React, { useState } from 'react';
import { User } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { IconAdvance, IconSearch, IconX } from '../../components/Icons';
import { AdvanceFlipCard } from '../../components/finance/AdvanceFlipCard';

export const AdvancesContent: React.FC<{ user: User }> = ({ user }) => {
  const { advances, advanceSettings, users, factories, approveAdvance, rejectAdvance, requestAdvance } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [qrAdvanceId, setQrAdvanceId] = useState<string | null>(null);

  const [showReqModal, setShowReqModal] = useState(false);
  const [reqAmount, setReqAmount] = useState(advanceSettings.amount);

  const baseAdvances = React.useMemo(() => {
    if (user.role === 'WORKER') {
        return advances.filter(a => a.workerId === user.id);
    }
    if (user.role === 'COORDINATOR') {
        const myFactories = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
        const myFactoryIds = myFactories.map(f => f.id);
        const myWorkerIds = users.filter(u => u.role === 'WORKER' && myFactoryIds.includes(u.factoryId || '')).map(u => u.id);
        return advances.filter(a => myWorkerIds.includes(a.workerId));
    }
    return advances;
  }, [advances, user, factories, users]);

  const filteredAdvances = baseAdvances.filter(a => {
    const w = users.find(u => u.id === a.workerId);
    return w?.name?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    requestAdvance(user.id, Number(reqAmount));
    setShowReqModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
          <IconAdvance /> Аванси
        </h2>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          {user.role !== 'WORKER' && (
            <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full sm:w-64 shadow-sm focus-within:border-brand-500 transition-colors">
              <span className="text-surface-400"><IconSearch /></span>
              <input 
                type="text" 
                placeholder="Пошук працівника..."
                className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200 placeholder-surface-400"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          )}
          {user.role === 'WORKER' && (
            <button onClick={() => setShowReqModal(true)} className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl text-sm font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 w-full sm:w-auto">
              + Заявка на аванс
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAdvances.map(a => {
          const w = users.find(u => u.id === a.workerId);
          const f = factories.find(f => f.id === w?.factoryId);
          const history = advances.filter(adv => adv.workerId === a.workerId && adv.id !== a.id);
          return (
            <AdvanceFlipCard 
              key={a.id} 
              advance={a} 
              worker={w} 
              factory={f} 
              workerHistory={history} 
              currentUser={user} 
              onApprove={approveAdvance} 
              onReject={rejectAdvance} 
              onShowQR={setQrAdvanceId} 
            />
          );
        })}
        {filteredAdvances.length === 0 && (
          <div className="col-span-full p-12 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem]">
            <p className="text-surface-500 dark:text-surface-400 font-bold text-lg">Немає авансів за обраним критерієм.</p>
          </div>
        )}
      </div>

      {/* QR Modal */}
      {qrAdvanceId && (() => {
        const adv = advances.find(a => a.id === qrAdvanceId);
        if (!adv || !adv.qrCodeUrl) return null;
        return (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/80 backdrop-blur-sm p-4" onClick={() => setQrAdvanceId(null)}>
             <div className="premium-card w-full max-w-sm shadow-2xl flex flex-col overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
               <div className="p-5 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
                 <div>
                   <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">QR Код (SPD)</h3>
                 </div>
                 <button onClick={() => setQrAdvanceId(null)} className="p-2 bg-white dark:bg-surface-800 text-surface-400 hover:text-red-500 rounded-xl shadow-sm border border-surface-200 dark:border-surface-700 transition-colors"><IconX /></button>
               </div>
               
               <div className="p-8 flex flex-col items-center bg-surface-100 dark:bg-surface-900/50">
                 <div className="bg-white p-4 rounded-[24px] shadow-md border border-surface-200 inline-block">
                   <img 
                      src={adv.qrCodeUrl} 
                      alt="Payment QR" 
                      className="w-64 h-64 sm:w-72 sm:h-72 object-contain" 
                   />
                 </div>
               </div>
             </div>
          </div>
        )
      })()}

      {/* Request Advance Modal (Worker only) */}
      {showReqModal && user.role === 'WORKER' && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/80 backdrop-blur-sm p-4" onClick={() => setShowReqModal(false)}>
          <div className="premium-card w-full max-w-sm shadow-2xl flex flex-col overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
             <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
               <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Запит на аванс</h3>
               <button onClick={() => setShowReqModal(false)} className="p-2 text-surface-400 hover:text-red-500 rounded-xl transition-colors"><IconX /></button>
             </div>
             <form onSubmit={handleRequestSubmit} className="p-6 space-y-5">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-1 block">Сума авансу (CZK)</label>
                  <input 
                    type="number" 
                    required 
                    min="100"
                    max="5000"
                    step="100"
                    value={reqAmount}
                    onChange={e => setReqAmount(Number(e.target.value))}
                    className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-lg font-black outline-none focus:border-brand-500 text-surface-900 dark:text-white text-center"
                  />
                </div>
                <div className="bg-brand-50 dark:bg-brand-500/10 p-4 rounded-xl border border-brand-100 dark:border-brand-500/20 text-xs font-bold text-brand-700 dark:text-brand-300">
                  <p>Дні видачі авансів: <strong>{advanceSettings.days}</strong></p>
                  <p className="mt-1 text-[10px]">Ваша заявка буде передана координатору на погодження.</p>
                </div>
                <button type="submit" className="w-full bg-brand-600 hover:bg-brand-700 text-white font-black py-4 rounded-xl shadow-lg active:scale-95 transition-all text-sm uppercase tracking-widest">
                  Відправити заявку
                </button>
             </form>
          </div>
        </div>
      )}
    </div>
  );
};
