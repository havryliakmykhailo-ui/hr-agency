import React, { useState } from 'react';
import { User } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { IconSearch } from '../../components/Icons';

export const AuditModule: React.FC<{ user: User }> = ({ user }) => {
  const { auditLogs, users, factories } = useStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [userFilter, setUserFilter] = useState('ALL');

  const coordinatorFactories = factories.filter(f => f.coordinatorIds?.includes(user.id) || f.coordinatorId === user.id);
  const coordinatorWorkerIds = users.filter(u => u.role === 'WORKER' && coordinatorFactories.some(f => f.id === u.factoryId)).map(u => u.id);
  
  const visibleLogs = user.role === 'OWNER' ? auditLogs : auditLogs.filter(log => 
    log.userId === user.id || coordinatorWorkerIds.includes(log.userId)
  );

  // Extract unique values for filters
  const uniqueUsers = Array.from(new Set(visibleLogs.map(l => l.userEmail)));
  const uniqueModules = ['ALL', 'Працівники', 'Заводи', 'Житло', 'Аванси', 'Зарплати', 'Чорний список', 'База клієнтів', 'Розсилки', 'Шаблони AI', 'Нотатки', 'Система', 'Документи', 'Доступи'];
  const actionTypes = ['ALL', 'CREATE', 'EDIT', 'DELETE', 'STATUS CHANGE', 'PAYMENT', 'SYSTEM'];

  const filteredLogs = visibleLogs.filter(log => {
    const matchSearch = log.details?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        log.userEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        log.entity?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchAction = actionFilter === 'ALL' || log.action === actionFilter;
    const matchModule = moduleFilter === 'ALL' || log.entity === moduleFilter;
    const matchUser = userFilter === 'ALL' || log.userEmail === userFilter;

    return matchSearch && matchAction && matchModule && matchUser;
  });

  const sortedLogs = [...filteredLogs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const getActionStyles = (action: string) => {
    switch(action) {
      case 'CREATE': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30';
      case 'EDIT': return 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400 border-blue-200 dark:border-blue-500/30';
      case 'DELETE': return 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-200 dark:border-red-500/30';
      case 'STATUS CHANGE': return 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border-amber-200 dark:border-amber-500/30';
      case 'PAYMENT': return 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400 border-purple-200 dark:border-purple-500/30';
      default: return 'bg-surface-100 text-surface-700 dark:bg-surface-800 dark:text-surface-300 border-surface-200 dark:border-surface-700';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-12">
      <div>
        <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Audit Log</h1>
        <p className="text-sm font-bold text-surface-500 dark:text-surface-400 uppercase tracking-widest mt-1">Журнал усіх дій у системі (Тільки перегляд)</p>
      </div>

      {/* Filters Area */}
      <div className="flex flex-col xl:flex-row gap-4">
         <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full xl:w-96 shadow-sm focus-within:ring-2 focus-within:ring-brand-500 transition-all shrink-0">
           <span className="text-surface-400"><IconSearch /></span>
           <input
             type="text"
             placeholder="Пошук (ім'я, email, деталі)..."
             className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200 placeholder-surface-400"
             value={searchTerm}
             onChange={e => setSearchTerm(e.target.value)}
           />
         </div>
         
         <div className="flex gap-4 w-full overflow-x-auto custom-scrollbar pb-2 xl:pb-0">
            <select value={actionFilter} onChange={e=>setActionFilter(e.target.value)} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2.5 text-sm font-bold outline-none cursor-pointer min-w-[150px]">
               {actionTypes.map(a => <option key={a} value={a}>{a === 'ALL' ? 'Всі типи дій' : a}</option>)}
            </select>
            <select value={moduleFilter} onChange={e=>setModuleFilter(e.target.value)} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2.5 text-sm font-bold outline-none cursor-pointer min-w-[150px]">
               {uniqueModules.map(m => <option key={m} value={m}>{m === 'ALL' ? 'Всі модулі' : m}</option>)}
            </select>
            <select value={userFilter} onChange={e=>setUserFilter(e.target.value)} className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2.5 text-sm font-bold outline-none cursor-pointer min-w-[200px]">
               <option value="ALL">Всі користувачі</option>
               {uniqueUsers.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
         </div>
      </div>

      {/* Table */}
      <div className="premium-card overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar min-h-[500px]">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-800">
              <tr>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Timestamp</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">User</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Action Type</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Module</th>
                <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px] w-1/2">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
              {sortedLogs.map(log => (
                <tr key={log.id} className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                  <td className="px-6 py-4">
                     <div className="text-xs font-mono font-bold text-surface-600 dark:text-surface-400">{new Date(log.timestamp).toLocaleDateString('uk-UA')}</div>
                     <div className="text-[10px] font-mono font-bold text-surface-400 mt-0.5">{new Date(log.timestamp).toLocaleTimeString('uk-UA')}</div>
                  </td>
                  <td className="px-6 py-4 font-bold text-surface-800 dark:text-surface-200">{log.userEmail}</td>
                  <td className="px-6 py-4">
                     <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider border shadow-sm ${getActionStyles(log.action)}`}>
                        {log.action}
                     </span>
                  </td>
                  <td className="px-6 py-4 font-bold text-surface-600 dark:text-surface-400 uppercase tracking-widest text-[10px]">{log.entity}</td>
                  <td className="px-6 py-4">
                     <div className="text-xs font-semibold text-surface-700 dark:text-surface-300 whitespace-pre-wrap leading-relaxed max-w-2xl bg-surface-50/50 dark:bg-surface-800/30 p-3 rounded-xl border border-surface-100 dark:border-surface-700/50">
                       {log.details}
                     </div>
                  </td>
                </tr>
              ))}
              {sortedLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center text-surface-400 font-bold uppercase tracking-widest">
                    Не знайдено жодного запису
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
