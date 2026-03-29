import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../contexts/StoreContext';
import { IconBell, IconCheck, IconX, IconDocument, IconMessage, IconUser, IconRequests, IconAdvance, IconPayroll } from './Icons';

export const NotificationCenter: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { notifications, markNotificationsRead, markNotificationRead, currentUser } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const userNotifications = notifications.filter(n => n.userId === currentUser?.id || n.userId === 'all').sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const unreadCount = userNotifications.filter(n => !n.isRead).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (id: string, linkTo?: string) => {
    markNotificationRead(id);
    if (linkTo) {
      if (linkTo.startsWith('#worker-')) {
        onNavigate('WORKERS');
        // We might need a way to select the specific worker, but for now just go to the workers page
      } else {
        onNavigate(linkTo);
      }
      setIsOpen(false);
    }
  };

  const getIcon = (type: string, title: string) => {
    const t = title.toLowerCase();
    if (t.includes('працівник') || t.includes('звільнення')) return <IconUser />;
    if (t.includes('документ')) return <IconDocument />;
    if (t.includes('чат') || t.includes('повідомлення')) return <IconMessage />;
    if (t.includes('заявка') || t.includes('житло')) return <IconRequests />;
    if (t.includes('аванс')) return <IconAdvance />;
    if (t.includes('зарплат')) return <IconPayroll />;
    
    switch (type) {
      case 'SUCCESS': return <IconCheck />;
      case 'ERROR': return <IconX />;
      case 'WARNING': return <IconBell />;
      default: return <IconBell />;
    }
  };

  const getColor = (type: string) => {
    switch (type) {
      case 'SUCCESS': return 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10';
      case 'ERROR': return 'text-red-500 bg-red-50 dark:bg-red-500/10';
      case 'WARNING': return 'text-amber-500 bg-amber-50 dark:bg-amber-500/10';
      default: return 'text-brand-500 bg-brand-50 dark:bg-brand-500/10';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative text-surface-500 dark:text-surface-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors p-2 hover:bg-surface-100 dark:bg-surface-800 rounded-full"
      >
        <IconBell />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-surface-900">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-surface-800 rounded-2xl shadow-xl border border-surface-100 dark:border-surface-700 z-50 overflow-hidden flex flex-col max-h-[80vh]">
          <div className="p-4 border-b border-surface-100 dark:border-surface-700 flex items-center justify-between bg-surface-50/50 dark:bg-surface-800/50">
            <h3 className="font-bold text-surface-900 dark:text-white">Сповіщення</h3>
            {unreadCount > 0 && (
              <button 
                onClick={() => currentUser && markNotificationsRead(currentUser.id)}
                className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300"
              >
                Позначити всі як прочитані
              </button>
            )}
          </div>

          <div className="overflow-y-auto custom-scrollbar flex-1">
            {userNotifications.length === 0 ? (
              <div className="p-8 text-center text-surface-500 dark:text-surface-400">
                <div className="w-12 h-12 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center mx-auto mb-3 text-surface-400">
                  <IconBell />
                </div>
                <p className="font-medium">Немає нових сповіщень</p>
              </div>
            ) : (
              <div className="divide-y divide-surface-100 dark:divide-surface-700/50">
                {userNotifications.map(notif => (
                  <div 
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif.id, notif.linkTo)}
                    className={`p-4 hover:bg-surface-50 dark:hover:bg-surface-700/50 transition-colors cursor-pointer flex gap-3 ${!notif.isRead ? 'bg-brand-50/30 dark:bg-brand-900/10' : ''}`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${getColor(notif.type)}`}>
                      {getIcon(notif.type, notif.title)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className={`text-sm truncate pr-2 ${!notif.isRead ? 'font-bold text-surface-900 dark:text-white' : 'font-semibold text-surface-700 dark:text-surface-300'}`}>
                          {notif.title}
                        </h4>
                        <span className="text-[10px] font-medium text-surface-400 shrink-0 whitespace-nowrap">
                          {new Date(notif.createdAt).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className={`text-xs line-clamp-2 ${!notif.isRead ? 'text-surface-600 dark:text-surface-300' : 'text-surface-500 dark:text-surface-400'}`}>
                        {notif.message}
                      </p>
                      <span className="text-[9px] font-bold text-surface-400 mt-1 block">
                        {new Date(notif.createdAt).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                    {!notif.isRead && (
                      <div className="w-2 h-2 rounded-full bg-brand-500 shrink-0 mt-1.5"></div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
