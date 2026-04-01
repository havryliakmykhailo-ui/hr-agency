import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconSearch, IconPlus } from '../components/Icons';
import { WorkerFlipCard } from '../components/worker/WorkerFlipCard';
import { WorkerMobileApp } from '../components/worker/WorkerMobileApp';
import { WorkerEditModal } from '../components/worker/WorkerEditModal';
import { WorkerBlacklistModal } from '../components/worker/WorkerBlacklistModal';
import { ConfirmationModal } from '../components/ConfirmationModal';

// --- Worker Screen Redesign ---

// --- End Worker Screen Redesign ---

export const WorkerScreen: React.FC<{ user: User, onLogout?: () => void, onNavigate?: (view: string) => void }> = ({ user: initialUser, onLogout, onNavigate }) => {
  const { users, factories, documents, housing, addBlacklist, updateUser, addUser, deleteUser } = useStore();
  const user = users.find(u => u.id === initialUser.id) || initialUser;
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#search-')) {
        const term = decodeURIComponent(hash.replace('#search-', ''));
        setSearchTerm(term);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } else if (hash.startsWith('#worker-')) {
        const id = hash.replace('#worker-', '');
        const worker = users.find(u => u.id === id);
        if (worker) {
          setSearchTerm(worker.name);
        }
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };
    
    window.addEventListener('hashchange', handleHash);
    handleHash();
    return () => window.removeEventListener('hashchange', handleHash);
  }, [users]);
  
  // Blacklist Modal Logic
  const [blacklistWorker, setBlacklistWorker] = useState<User | null>(null);
  const [toastMessage, setToastMessage] = useState('');

  // Unified Add/Edit Modal Logic
  const [modalWorker, setModalWorker] = useState<Partial<User> | null>(null);
  const [workerToDelete, setWorkerToDelete] = useState<User | null>(null);

  const availableFactories = React.useMemo(() => {
    if (user.role === 'COORDINATOR') {
       return factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
    }
    return factories;
  }, [factories, user]);

  if (user.role === 'WORKER') {
     return <WorkerMobileApp user={user} onLogout={onLogout} />;
  }

  const workers = users.filter(u => {
    if (u.role !== 'WORKER') return false;
    if (user.role === 'COORDINATOR') {
       const myFactoryIds = availableFactories.map(f => f.id);
       return u.factoryId && myFactoryIds.includes(u.factoryId);
    }
    return true;
  });
  const filteredWorkers = workers.filter(w => w.name?.toLowerCase().includes(searchTerm.toLowerCase()));

  const handleBlacklist = (w: User) => {
    setBlacklistWorker(w);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const confirmBlacklist = async (data: {
    name: string;
    reason: string;
    phone?: string;
    dob?: string;
    passportNumber?: string;
    lastFactory?: string;
    comment: string;
  }) => {
    if (isSubmitting || !blacklistWorker) return;
    setIsSubmitting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      addBlacklist(data);
      updateUser(blacklistWorker.id, { status: 'BLOCKED' });
      setBlacklistWorker(null);
      
      setToastMessage(`Працівника ${blacklistWorker.name} додано в чорний список`);
      setTimeout(() => setToastMessage(''), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveWorker = async (workerId: string | undefined, dataToSave: Partial<User>) => {
    if (!modalWorker || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));

      if (workerId) {
        updateUser(workerId, dataToSave);
      } else {
        addUser(dataToSave as Omit<User, 'id'>);
      }
      setModalWorker(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDeleteWorker = async () => {
    if (!workerToDelete) return;
    try {
      await deleteUser(workerToDelete.id);
    } finally {
      setWorkerToDelete(null);
      setModalWorker(null);
    }
  };

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase">Працівники</h1>
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">Цифрові профілі та документи персоналу</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
             <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2.5 w-full sm:w-64 shadow-sm focus-within:border-brand-500 transition-all">
              <span className="text-surface-400"><IconSearch /></span>
              <input 
                type="text" 
                placeholder="Пошук працівника..."
                className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full placeholder-surface-400 dark:placeholder-surface-500 text-surface-700 dark:text-surface-200"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            <button 
              onClick={() => setModalWorker({ role: 'WORKER', status: 'ACTIVE', housingType: 'DEDUCTED' })}
              className="bg-surface-900 dark:bg-brand-600 hover:bg-brand-600 dark:hover:bg-brand-500 text-white px-6 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider transition-all shadow-md active:scale-95 whitespace-nowrap flex items-center justify-center gap-2"
            >
              <IconPlus /> Додати працівника
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
           {filteredWorkers.map(w => (
             <WorkerFlipCard 
               key={w.id} 
               worker={w} 
               factories={factories} 
               housingList={housing} 
               documents={documents}
               onEdit={setModalWorker}
               onBlacklist={handleBlacklist}
               onNavigate={onNavigate}
             />
           ))}
           {filteredWorkers.length === 0 && (
             <div className="col-span-full p-12 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem]">
               <p className="text-surface-500 dark:text-surface-400 font-bold text-lg">Немає працівників, що відповідають пошуку.</p>
             </div>
           )}
        </div>
      </div>

      {/* Blacklist View */}
      {blacklistWorker && (
        <WorkerBlacklistModal
          worker={blacklistWorker}
          factories={factories}
          documents={documents}
          onClose={() => setBlacklistWorker(null)}
          onConfirm={confirmBlacklist}
          isSubmitting={isSubmitting}
        />
      )}

      {/* Toast Message */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[100] animate-fade-in-up">
          <div className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800/50 text-emerald-600 dark:text-emerald-400 px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3">
            <svg className="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
            <span className="font-bold text-sm">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Unified Create / Edit View */}
      {modalWorker && (
        <WorkerEditModal
          worker={modalWorker}
          factories={availableFactories}
          housing={housing}
          onClose={() => setModalWorker(null)}
          onSave={handleSaveWorker}
          isSubmitting={isSubmitting}
          canDelete={user.role === 'OWNER' && !!modalWorker.id}
          onDelete={async (id) => {
            const w = users.find(u => u.id === id) || null;
            if (w) setWorkerToDelete(w);
          }}
        />
      )}

      {workerToDelete && (
        <ConfirmationModal
          isOpen={true}
          onClose={() => setWorkerToDelete(null)}
          onConfirm={confirmDeleteWorker}
          title="Видалити працівника?"
          message="Цю дію неможливо скасувати. Профіль працівника буде видалено з додатку."
          confirmText="Видалити"
          cancelText="Скасувати"
          variant="danger"
        />
      )}
    </>
  );
};

export default WorkerScreen;



