import React from 'react';
import { User, Factory } from '../types';
import { getColleagueUsers } from '../utils/chatContacts';

interface ChatContactsModalProps {
  user: User;
  users: User[];
  factories: Factory[];
  onClose: () => void;
  onSelectContact: (userId: string) => void;
}

export const ChatContactsModal: React.FC<ChatContactsModalProps> = ({
  user,
  users,
  factories,
  onClose,
  onSelectContact,
}) => {
  const colleagues = React.useMemo(
    () => getColleagueUsers(user, users, factories).sort((a, b) => a.name.localeCompare(b.name)),
    [user, users, factories]
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white dark:bg-surface-900 rounded-2xl shadow-2xl max-w-md w-full max-h-[70vh] flex flex-col border border-surface-200 dark:border-surface-700"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-4 border-b border-surface-200 dark:border-surface-800 flex justify-between items-center">
          <h3 className="text-lg font-bold text-surface-900 dark:text-white">Контакти (колеги по заводу)</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-surface-500 hover:text-surface-800 dark:hover:text-white p-2 rounded-lg"
            aria-label="Закрити"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {colleagues.length === 0 ? (
            <p className="text-center text-surface-500 text-sm py-8 px-4">
              Немає колег на вашому заводі або вкажіть завод у профілі.
            </p>
          ) : (
            colleagues.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  onSelectContact(c.id);
                  onClose();
                }}
                className="w-full flex items-center gap-3 p-3 rounded-xl text-left hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors"
              >
                {c.avatar ? (
                  <img src={c.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 font-bold flex items-center justify-center">
                    {c.name.charAt(0)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-surface-900 dark:text-white truncate">{c.name}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                    {c.role}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
