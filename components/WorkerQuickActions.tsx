import React, { useState, useRef, useEffect } from 'react';
import { User } from '../types';
import { IconPhone } from './Icons';
import { useStore } from '../contexts/StoreContext';

interface WorkerQuickActionsProps {
  worker: User;
  onNavigate?: (view: string) => void;
}

export const WorkerQuickActions: React.FC<WorkerQuickActionsProps> = ({ worker, onNavigate }) => {
  const { currentUser, factories } = useStore();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const canMessage = React.useMemo(() => {
    if (!currentUser) return false;
    if (currentUser.role === 'OWNER') return true;
    if (currentUser.role === 'COORDINATOR') {
      if (worker.role === 'OWNER' || worker.role === 'COORDINATOR') return true;
      const myFactoryIds = factories.filter(f => f.coordinatorId === currentUser.id || f.coordinatorIds?.includes(currentUser.id)).map(f => f.id);
      return worker.factoryId && myFactoryIds.includes(worker.factoryId) || worker.coordinatorId === currentUser.id;
    }
    if (currentUser.role === 'WORKER') {
      if (worker.role === 'OWNER') return true;
      if (worker.role === 'COORDINATOR') {
        const myFactory = factories.find(f => f.id === currentUser.factoryId);
        const myCoordinatorIds = [
          currentUser.coordinatorId,
          myFactory?.coordinatorId,
          ...(myFactory?.coordinatorIds || [])
        ].filter(Boolean);
        return myCoordinatorIds.includes(worker.id);
      }
      return false; // Workers can't message other workers
    }
    return false;
  }, [currentUser, worker, factories]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMessage = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.location.hash = `#chat-${worker.id}`;
    if (onNavigate) {
      onNavigate('CHATS');
    }
  };

  const handleCall = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu(!showMenu);
  };

  return (
    <div className="relative flex items-center gap-1.5" ref={menuRef}>
      <button 
        onClick={(e) => {
          e.stopPropagation();
          window.location.hash = `#worker-${worker.id}`;
          if (onNavigate) onNavigate('WORKERS');
        }}
        className="w-9 h-9 flex items-center justify-center bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400 rounded-full transition-colors"
        title="Профіль"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      </button>
      <button 
        onClick={(e) => {
          e.stopPropagation();
          window.location.hash = `#documents-${worker.id}`;
          if (onNavigate) onNavigate('DOCUMENTS');
        }}
        className="w-9 h-9 flex items-center justify-center bg-sky-50 text-sky-600 hover:bg-sky-100 dark:bg-sky-900/30 dark:text-sky-400 rounded-full transition-colors"
        title="Документи"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </button>
      <button 
        onClick={handleCall}
        className="w-9 h-9 flex items-center justify-center bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-full transition-colors"
        title="Зателефонувати"
      >
        <IconPhone />
      </button>
      {canMessage && (
        <button 
          onClick={handleMessage}
          className="w-9 h-9 flex items-center justify-center bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-400 rounded-full transition-colors"
          title="Написати"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </button>
      )}

      {showMenu && (
        <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-surface-800 rounded-xl shadow-xl border border-surface-200 dark:border-surface-700 z-50 py-2">
          {worker.phone && (
            <a href={`tel:${worker.phone}`} className="flex items-center gap-3 px-4 py-2 text-sm text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-700" onClick={(e) => e.stopPropagation()}>
              <IconPhone /> Звичайний дзвінок
            </a>
          )}
          {worker.viber && (
            <a href={`viber://chat?number=${worker.viber.replace(/[^0-9]/g, '')}`} className="flex items-center gap-3 px-4 py-2 text-sm text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20" onClick={(e) => e.stopPropagation()}>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M21.322 10.895c-.012-3.144-1.258-6.104-3.51-8.326C15.56 0.346 12.593-0.89 9.444-0.89c-3.148 0-6.115 1.236-8.368 3.458C-1.177 4.79-2.413 7.75-2.413 10.895c0 2.65 1.056 5.15 2.97 7.065l-1.35 4.14c-.11.34.02.71.32.89.13.08.28.12.43.12.19 0 .38-.07.52-.2l4.04-3.76c1.64.67 3.42 1.02 5.23 1.02 3.148 0 6.115-1.236 8.368-3.458 2.252-2.222 3.498-5.182 3.51-8.326zm-11.878 9.38c-1.63 0-3.26-.33-4.78-1.02l-.32-.15-3.15 2.93 1.05-3.23-.17-.28c-1.74-2.82-2.66-6.07-2.66-9.43 0-2.65 1.03-5.14 2.9-7.01 1.87-1.87 4.36-2.9 7.01-2.9 2.65 0 5.14 1.03 7.01 2.9 1.87 1.87 2.9 4.36 2.9 7.01 0 2.65-1.03 5.14-2.9 7.01-1.87 1.87-4.36 2.9-7.01 2.9zm6.65-8.59c-.19-.09-1.12-.55-1.29-.61-.17-.06-.3-.09-.43.11-.13.2-.49.61-.6.74-.11.13-.22.15-.41.06-.19-.09-.8-.3-1.52-.94-.56-.5-1.03-1.12-1.15-1.31-.12-.19-.01-.29.08-.38.08-.08.19-.22.28-.33.09-.11.12-.19.18-.31.06-.12.03-.23-.01-.33-.04-.09-.43-1.04-.59-1.42-.15-.37-.3-.32-.42-.32h-.36c-.13 0-.34.05-.52.24-.18.19-.69.67-.69 1.64 0 .97.71 1.91.81 2.04.1.13 1.39 2.12 3.37 2.98.47.2.84.32 1.13.41.47.15.9.13 1.24.08.38-.06 1.12-.46 1.28-.9.16-.44.16-.82.11-.9-.05-.08-.18-.13-.37-.22z"/></svg> Viber
            </a>
          )}
          {worker.telegram && (
            <a href={`tg://resolve?domain=${worker.telegram.replace('@', '')}`} className="flex items-center gap-3 px-4 py-2 text-sm text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20" onClick={(e) => e.stopPropagation()}>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg> Telegram
            </a>
          )}
          {worker.whatsapp && (
            <a href={`https://wa.me/${worker.whatsapp.replace(/[^0-9]/g, '')}`} className="flex items-center gap-3 px-4 py-2 text-sm text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20" onClick={(e) => e.stopPropagation()}>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M11.42 21.815a9.989 9.989 0 0 1-5.105-1.4l-.366-.217-3.795.995 1.01-3.7-.238-.38a9.964 9.964 0 0 1-1.53-5.305C1.396 6.25 5.895 1.75 11.42 1.75c5.524 0 10.024 4.5 10.024 10.024 0 5.525-4.5 10.041-10.024 10.041zM11.42 3.435c-4.594 0-8.339 3.745-8.339 8.34 0 1.468.384 2.902 1.114 4.167l.115.2-.596 2.185 2.235-.586.195.116a8.307 8.307 0 0 0 4.276 1.178c4.594 0 8.339-3.745 8.339-8.34 0-4.595-3.745-8.34-8.339-8.34zm4.58 11.405c-.25-.125-1.485-.734-1.715-.818-.23-.084-.398-.125-.566.125-.168.25-.648.818-.795.984-.147.167-.294.188-.544.063-.25-.125-1.06-.39-2.02-1.246-.747-.666-1.252-1.49-1.399-1.74-.147-.25-.016-.385.109-.51.113-.113.25-.292.375-.438.125-.146.167-.25.25-.417.083-.167.042-.313-.021-.438-.063-.125-.566-1.365-.775-1.87-.203-.49-.41-.424-.566-.432-.147-.008-.314-.008-.482-.008-.168 0-.44.063-.67.313-.23.25-.88.86-.88 2.095 0 1.235.9 2.43 1.026 2.597.126.167 1.77 2.7 4.287 3.787 2.517 1.087 2.517.724 2.978.682.46-.042 1.485-.607 1.695-1.192.21-.585.21-1.087.147-1.192-.063-.105-.23-.167-.48-.292z"/></svg> WhatsApp
            </a>
          )}
          {!worker.phone && !worker.viber && !worker.telegram && !worker.whatsapp && (
            <div className="px-4 py-2 text-sm text-surface-500">Немає контактів</div>
          )}
        </div>
      )}
    </div>
  );
};
