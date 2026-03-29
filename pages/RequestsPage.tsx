import React, { useState } from 'react';
import { User, WorkerRequest } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconSearch, IconCheck, IconX, IconMessage, IconCalendar, IconUser } from '../components/Icons';
import { WorkerQuickActions } from '../components/WorkerQuickActions';

const requestTypeLabels: Record<string, string> = {
  'LEAVE': 'Відпустка / Звільнення',
  'TRANSFER': 'Переведення',
  'GENERAL': 'Загальний запит',
  'DOCUMENT': 'Запит документу'
};

const statusColors: Record<string, string> = {
  'PENDING': 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400',
  'APPROVED': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400',
  'REJECTED': 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400',
  'IGNORED': 'bg-surface-100 text-surface-700 dark:bg-surface-800 dark:text-surface-200',
  'IN_PROGRESS': 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
};

const RequestsPage: React.FC<{ user: User }> = ({ user }) => {
  const { workerRequests, users, factories, addWorkerRequest, updateWorkerRequest } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewRequest, setShowNewRequest] = useState(false);

  // Filter requests based on role
  const filteredRequests = React.useMemo(() => {
    let base = workerRequests;
    if (user.role === 'WORKER') {
      base = workerRequests.filter(r => r.workerId === user.id);
    } else if (user.role === 'COORDINATOR') {
      const myFactories = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
      const myFactoryIds = myFactories.map(f => f.id);
      const myWorkerIds = users.filter(u => u.role === 'WORKER' && myFactoryIds.includes(u.factoryId || '')).map(u => u.id);
      base = workerRequests.filter(r => myWorkerIds.includes(r.workerId));
    }
    
    return base.filter(r => {
      const worker = users.find(u => u.id === r.workerId);
      const searchStr = `${worker?.name} ${r.type} ${r.text}`.toLowerCase();
      return searchStr.includes(searchTerm.toLowerCase());
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [workerRequests, user, factories, users, searchTerm]);

  const handleCreateRequest = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const type = formData.get('type') as any;
    const text = formData.get('text') as string;
    const date = formData.get('date') as string;

    addWorkerRequest({
      workerId: user.id,
      type,
      text: `${text} ${date ? `(Дата: ${date})` : ''}`,
      status: 'PENDING'
    });
    setShowNewRequest(false);
  };

  const handleStatusUpdate = (id: string, status: 'APPROVED' | 'REJECTED' | 'IGNORED') => {
    updateWorkerRequest(id, { status });
  };

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12 max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase">Запити</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">
            {user.role === 'WORKER' ? 'Ваші звернення до координатора' : 'Запити від працівників'}
          </p>
        </div>
        
        <div className="flex gap-3 w-full sm:w-auto">
          {user.role !== 'WORKER' && (
            <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full sm:w-64 shadow-sm focus-within:border-brand-500 transition-colors">
              <span className="text-surface-400"><IconSearch /></span>
              <input 
                type="text" 
                placeholder="Пошук..."
                className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200 placeholder-surface-400"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          )}
          
          {user.role === 'WORKER' && (
            <button 
              onClick={() => setShowNewRequest(true)}
              className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 w-full sm:w-auto"
            >
              + Новий запит
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4">
        {filteredRequests.map(req => {
          const worker = users.find(u => u.id === req.workerId);
          return (
            <div key={req.id} className="premium-card p-6 flex flex-col sm:flex-row gap-6">
              <div className="flex-1">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${statusColors[req.status]}`}>
                      {req.status}
                    </span>
                    <span className="text-xs font-bold text-surface-400">{new Date(req.createdAt).toLocaleDateString()}</span>
                  </div>
                  {user.role !== 'WORKER' && req.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleStatusUpdate(req.id, 'APPROVED')}
                        className="p-2 bg-emerald-100 text-emerald-600 rounded-lg hover:bg-emerald-200 transition-colors"
                        title="Схвалити"
                      >
                        <IconCheck />
                      </button>
                      <button 
                        onClick={() => handleStatusUpdate(req.id, 'REJECTED')}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                        title="Відхилити"
                      >
                        <IconX />
                      </button>
                      <button
                        onClick={() => handleStatusUpdate(req.id, 'IGNORED')}
                        className="p-2 bg-surface-100 text-surface-700 rounded-lg hover:bg-surface-200 transition-colors dark:bg-surface-800 dark:text-surface-200 dark:hover:bg-surface-700"
                        title="Ігнорувати"
                      >
                        <IconX />
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="text-lg font-black text-surface-900 dark:text-white mb-1">
                  {requestTypeLabels[req.type] || req.type}
                </h3>
                
                <p className="text-surface-600 dark:text-surface-300 text-sm font-medium leading-relaxed bg-surface-50 dark:bg-surface-800/50 p-3 rounded-xl border border-surface-100 dark:border-surface-800">
                  {req.text}
                </p>

                {user.role !== 'WORKER' && (
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-surface-500">
                      <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center">
                        <IconUser />
                      </div>
                      {worker?.name} ({worker?.position || 'Працівник'})
                    </div>
                    {worker && <WorkerQuickActions worker={worker} />}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {filteredRequests.length === 0 && (
          <div className="text-center py-12 border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-3xl">
            <p className="text-surface-500 dark:text-surface-400 font-bold">Запитів не знайдено</p>
          </div>
        )}
      </div>
      </div>
      {/* New Request Modal */}
      {showNewRequest && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-surface-900/60 backdrop-blur-sm p-4">
          <div className="premium-card w-full max-w-md shadow-2xl flex flex-col overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
              <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Створити запит</h3>
              <button onClick={() => setShowNewRequest(false)} className="text-surface-400 hover:text-red-500 transition-colors"><IconX /></button>
            </div>

            <form onSubmit={handleCreateRequest} className="p-6 space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-1">Тип запиту</label>
                <select name="type" required className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white">
                  <option value="GENERAL">Загальне питання</option>
                  <option value="LEAVE">Відпустка / Вихідний</option>
                  <option value="TRANSFER">Зміна заводу / житла</option>
                  <option value="DOCUMENT">Довідка / Документ</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-1">Бажана дата (якщо є)</label>
                <input type="date" name="date" className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-1">Деталі запиту</label>
                <textarea name="text" required rows={4} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white resize-none" placeholder="Опишіть ваше питання..." />
              </div>

              <div className="pt-2">
                <button type="submit" className="w-full bg-brand-600 hover:bg-brand-700 text-white font-black py-3.5 rounded-xl shadow-lg active:scale-95 transition-all text-sm uppercase tracking-widest">
                  Відправити
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default RequestsPage;
