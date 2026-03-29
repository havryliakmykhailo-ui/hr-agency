import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useStore } from '../contexts/StoreContext';
import { IconSearch, IconX, IconUsers, IconFactory, IconHousing, IconDocument, IconRequests, IconMessage, IconAdvance, IconPayroll, IconCalendar } from './Icons';

interface GlobalSearchProps {
  onNavigate: (view: string) => void;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ onNavigate }) => {
  const { users, factories, housing, documents, workerRequests, chatGroups, advances, payrolls, shifts } = useStore();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const results: any[] = [];

    // Workers
    users.filter(u => u.role === 'WORKER' && (u.name?.toLowerCase().includes(q) || u.phone?.includes(q) || u.email?.toLowerCase().includes(q))).forEach(w => {
      results.push({ id: w.id, type: 'ПРАЦІВНИК', title: w.name, subtitle: w.phone || w.email, icon: <IconUsers />, view: 'WORKERS' });
    });

    // Factories
    factories.filter(f => f.name?.toLowerCase().includes(q) || f.address?.toLowerCase().includes(q)).forEach(f => {
      results.push({ id: f.id, type: 'ЗАВОД', title: f.name, subtitle: f.address, icon: <IconFactory />, view: 'FACTORIES' });
    });

    // Housing
    housing.filter(h => h.name?.toLowerCase().includes(q) || h.address?.toLowerCase().includes(q)).forEach(h => {
      results.push({ id: h.id, type: 'ЖИТЛО', title: h.name, subtitle: h.address, icon: <IconHousing />, view: 'HOUSING' });
    });

    // Documents
    documents.filter(d => d.type?.toLowerCase().includes(q) || d.number?.toLowerCase().includes(q)).forEach(d => {
      const worker = users.find(u => u.id === d.workerId);
      results.push({ id: d.id, type: 'ДОКУМЕНТ', title: `${d.type} ${d.number ? `(${d.number})` : ''}`, subtitle: worker?.name || 'Невідомий', icon: <IconDocument />, view: 'DOCUMENTS' });
    });

    // Requests
    workerRequests.filter(r => r.type?.toLowerCase().includes(q) || r.description?.toLowerCase().includes(q)).forEach(r => {
      const worker = users.find(u => u.id === r.workerId);
      results.push({ id: r.id, type: 'ЗАЯВКА', title: `Заявка: ${r.type}`, subtitle: worker?.name || 'Невідомий', icon: <IconRequests />, view: 'REQUESTS' });
    });

    // Chats
    chatGroups.filter(c => c.name?.toLowerCase().includes(q)).forEach(c => {
      results.push({ id: c.id, type: 'ЧАТ', title: c.name, subtitle: 'Груповий чат', icon: <IconMessage />, view: 'CHATS' });
    });

    // Advances
    advances.filter(a => a.amount?.toString().includes(q) || a.date?.includes(q)).forEach(a => {
      const worker = users.find(u => u.id === a.workerId);
      results.push({ id: a.id, type: 'АВАНС', title: `Аванс: ${a.amount} CZK`, subtitle: `${worker?.name || 'Невідомий'} (${a.date})`, icon: <IconAdvance />, view: 'ADVANCES' });
    });

    // Payrolls
    payrolls.filter(p => p.period?.toLowerCase().includes(q) || p.totalAmount?.toString().includes(q)).forEach(p => {
      const worker = users.find(u => u.id === p.workerId);
      results.push({ id: p.id, type: 'ЗАРПЛАТА', title: `Зарплата: ${p.totalAmount} CZK`, subtitle: `${worker?.name || 'Невідомий'} (${p.period})`, icon: <IconPayroll />, view: 'PAYROLL' });
    });

    // Shifts
    shifts.filter(s => s.date.includes(q)).forEach(s => {
      const worker = users.find(u => u.id === s.workerId);
      const factory = factories.find(f => f.id === s.factoryId);
      results.push({ id: s.id, type: 'ЗМІНА', title: `Зміна: ${s.date}`, subtitle: `${worker?.name || 'Невідомий'} - ${factory?.name || 'Невідомий'}`, icon: <IconCalendar />, view: 'SHIFTS' });
    });

    return results.slice(0, 10); // Limit to 10 results
  }, [query, users, factories, housing, documents, workerRequests, chatGroups, advances, payrolls, shifts]);

  return (
    <div className="relative w-full max-w-3xl mx-auto mb-8 z-50" ref={wrapperRef}>
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-surface-400 group-focus-within:text-brand-500 transition-colors">
          <IconSearch />
        </div>
        <input
          type="text"
          className="w-full pl-12 pr-10 py-4 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border border-surface-200/60 dark:border-surface-700/50 rounded-[2rem] shadow-sm focus:ring-4 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-surface-900 dark:text-white font-bold placeholder-surface-400"
          placeholder="Глобальний пошук (працівники, заводи, аванси...)"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
        />
        {query && (
          <button 
            onClick={() => { setQuery(''); setIsOpen(false); }}
            className="absolute inset-y-0 right-0 pr-4 flex items-center text-surface-400 hover:text-surface-600 dark:hover:text-surface-200"
          >
            <IconX />
          </button>
        )}
      </div>

      {isOpen && query.trim() && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 dark:bg-surface-900/95 backdrop-blur-2xl rounded-[2rem] shadow-2xl border border-surface-200/60 dark:border-surface-700/50 overflow-hidden animate-fade-in-up">
          {searchResults.length > 0 ? (
            <div className="max-h-[60vh] overflow-y-auto custom-scrollbar p-2">
              {searchResults.map((result, idx) => (
                <div 
                  key={idx} 
                  onClick={() => {
                    if (result.view === 'WORKERS') {
                      window.location.hash = '#search-' + encodeURIComponent(result.title);
                    } else if (result.view === 'CHATS') {
                      window.location.hash = '#chat-' + result.id;
                    }
                    onNavigate(result.view);
                    setIsOpen(false);
                    setQuery('');
                  }}
                  className="flex items-center gap-4 p-4 hover:bg-surface-50 dark:hover:bg-surface-800/50 rounded-2xl cursor-pointer transition-colors"
                >
                  <div className="p-3 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl shrink-0">
                    {result.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-black text-surface-900 dark:text-white truncate">{result.title}</div>
                    <div className="text-xs font-bold text-surface-500 truncate mt-0.5">{result.subtitle}</div>
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 shrink-0 bg-surface-100 dark:bg-surface-800 px-2 py-1 rounded-md">
                    {result.type}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-surface-100 dark:bg-surface-800 rounded-full flex items-center justify-center mx-auto mb-4 text-surface-400">
                <IconSearch />
              </div>
              <div className="text-surface-500 font-bold">
                Нічого не знайдено за запитом "{query}"
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
