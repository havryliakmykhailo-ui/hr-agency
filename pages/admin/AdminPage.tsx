import React, { useState } from 'react';
import { User } from '../../types';
import { AuditModule } from './AuditModule';
import { BlacklistModule } from './BlacklistModule';
import { AITemplatesModule } from './AITemplatesModule';
import { SettingsModule } from './SettingsModule';

const AdminPage: React.FC<{ user: User; initialTab?: string }> = ({ user, initialTab }) => {
  const [tab, setTab] = useState<'AUDIT' | 'BLACKLIST' | 'KB' | 'SETTINGS'>((initialTab as any) || 'AUDIT');

  if (user.role !== 'OWNER' && user.role !== 'COORDINATOR') {
    return <div className="p-6 text-red-500 font-bold bg-red-50 dark:bg-red-500/10 rounded-xl m-6 border border-red-200 dark:border-red-500/20 text-center uppercase tracking-widest">Access Denied.</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in-up pb-12 relative w-full min-w-0 max-w-full overflow-x-hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase leading-tight break-words">Контроль та Налаштування</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">Управління системою, аудит та безпека</p>
        </div>
      </div>

      <div className="flex space-x-2 border-b border-surface-200 dark:border-surface-800 overflow-x-auto custom-scrollbar pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 snap-x snap-mandatory">
        <button 
          className={`py-3 px-3 sm:px-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 snap-start ${tab === 'AUDIT' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('AUDIT')}
        >
          Аудит
        </button>
        {user.role === 'OWNER' && (
          <button 
            className={`py-3 px-3 sm:px-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 snap-start ${tab === 'BLACKLIST' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
            onClick={() => setTab('BLACKLIST')}
          >
            Чорний список
          </button>
        )}
        <button 
          className={`py-3 px-3 sm:px-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 snap-start ${tab === 'KB' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('KB')}
        >
          Шаблони AI
        </button>
        <button 
          className={`py-3 px-3 sm:px-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 snap-start ${tab === 'SETTINGS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('SETTINGS')}
        >
          Налаштування
        </button>
      </div>

      {tab === 'AUDIT' && <AuditModule user={user} />}
      {tab === 'BLACKLIST' && user.role === 'OWNER' && <BlacklistModule />}
      {tab === 'KB' && <AITemplatesModule user={user} />}
      {tab === 'SETTINGS' && <SettingsModule user={user} />}
    </div>
  );
};

export default AdminPage;
