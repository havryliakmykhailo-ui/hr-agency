import React, { useState, useMemo } from 'react';
import { Note, User } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconDocument, IconX, IconCheck } from './Icons';

interface NotesBlockProps {
  user: User;
}

export const NotesBlock: React.FC<NotesBlockProps> = ({ user }) => {
  const { notes, addNote, updateNote, deleteNote } = useStore();
  const [notesFilter, setNotesFilter] = useState<'ALL' | 'MY' | 'COORD' | 'COMPLETED' | 'ACTIVE'>('ACTIVE');

  const sortedNotes = useMemo(() => {
    let filtered = [...notes];
    
    // Role-based visibility
    if (user.role === 'OWNER') {
      filtered = filtered.filter(n => n.visibleToOwner);
    } else if (user.role === 'COORDINATOR') {
      filtered = filtered.filter(n => n.visibleToCoordinator && (n.createdBy === user.id || n.assignedToOwner));
    }

    // Filters
    if (notesFilter === 'MY') {
      filtered = filtered.filter(n => n.createdBy === user.id);
    } else if (notesFilter === 'COORD') {
      filtered = filtered.filter(n => n.creatorRole === 'COORDINATOR');
    } else if (notesFilter === 'COMPLETED') {
      filtered = filtered.filter(n => n.status === 'completed');
    } else if (notesFilter === 'ACTIVE') {
      filtered = filtered.filter(n => n.status === 'active');
    }

    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [notes, notesFilter, user]);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget as HTMLFormElement);
    const content = fd.get('content') as string;
    const shareWithOwner = fd.get('shareWithOwner') === 'on';
    
    addNote({
      type: user.role === 'OWNER' ? 'OWNER_SELF' : 'COORDINATOR',
      content,
      priority: 'MEDIUM',
      createdBy: user.id,
      creatorRole: user.role as 'OWNER' | 'COORDINATOR',
      visibleToOwner: user.role === 'OWNER' ? true : shareWithOwner,
      visibleToCoordinator: user.role === 'COORDINATOR',
      assignedToOwner: user.role === 'COORDINATOR' ? shareWithOwner : false,
    });
    (e.currentTarget as HTMLFormElement).reset();
  };

  const handleToggleStatus = (note: Note) => {
    const isCompleted = note.status === 'completed';
    updateNote(note.id, {
      status: isCompleted ? 'active' : 'completed',
      isDone: !isCompleted,
      completedAt: isCompleted ? undefined : new Date().toISOString(),
      completedBy: isCompleted ? undefined : user.id,
    });
  };

  const activeCoordNotesCount = notes.filter(n => n.creatorRole === 'COORDINATOR' && n.status === 'active' && n.visibleToOwner).length;

  return (
    <div className="premium-card bg-white dark:bg-surface-900 rounded-2xl sm:rounded-[2rem] p-6 shadow-sm border border-surface-200 dark:border-surface-800 flex flex-col h-[500px]">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-white uppercase tracking-widest">Нотатки</h2>
          {user.role === 'OWNER' && activeCoordNotesCount > 0 && (
            <span className="bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-[10px] font-bold px-2 py-1 rounded-md shadow-sm border border-red-100 dark:border-red-900/30 animate-pulse">
              {activeCoordNotesCount} НОВИХ
            </span>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setNotesFilter('ALL')} className={`text-[10px] sm:text-xs font-bold px-3 py-1.5 rounded-xl transition-colors ${notesFilter === 'ALL' ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 border border-brand-100 dark:border-brand-900/30' : 'bg-surface-50 text-surface-600 dark:bg-surface-800/50 dark:text-surface-400 border border-transparent hover:bg-surface-100 dark:hover:bg-surface-800'}`}>Всі</button>
          <button onClick={() => setNotesFilter('MY')} className={`text-[10px] sm:text-xs font-bold px-3 py-1.5 rounded-xl transition-colors ${notesFilter === 'MY' ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 border border-brand-100 dark:border-brand-900/30' : 'bg-surface-50 text-surface-600 dark:bg-surface-800/50 dark:text-surface-400 border border-transparent hover:bg-surface-100 dark:hover:bg-surface-800'}`}>Мої</button>
          {user.role === 'OWNER' && (
            <button onClick={() => setNotesFilter('COORD')} className={`text-[10px] sm:text-xs font-bold px-3 py-1.5 rounded-xl transition-colors ${notesFilter === 'COORD' ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 border border-brand-100 dark:border-brand-900/30' : 'bg-surface-50 text-surface-600 dark:bg-surface-800/50 dark:text-surface-400 border border-transparent hover:bg-surface-100 dark:hover:bg-surface-800'}`}>Від Коорд.</button>
          )}
          <button onClick={() => setNotesFilter('ACTIVE')} className={`text-[10px] sm:text-xs font-bold px-3 py-1.5 rounded-xl transition-colors ${notesFilter === 'ACTIVE' ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 border border-brand-100 dark:border-brand-900/30' : 'bg-surface-50 text-surface-600 dark:bg-surface-800/50 dark:text-surface-400 border border-transparent hover:bg-surface-100 dark:hover:bg-surface-800'}`}>Активні</button>
          <button onClick={() => setNotesFilter('COMPLETED')} className={`text-[10px] sm:text-xs font-bold px-3 py-1.5 rounded-xl transition-colors ${notesFilter === 'COMPLETED' ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 border border-brand-100 dark:border-brand-900/30' : 'bg-surface-50 text-surface-600 dark:bg-surface-800/50 dark:text-surface-400 border border-transparent hover:bg-surface-100 dark:hover:bg-surface-800'}`}>Виконані</button>
        </div>
      </div>
      
      <form onSubmit={handleAddNote} className="mb-6 flex flex-col gap-3">
        <div className="flex gap-2">
          <input name="content" required placeholder="Додати нотатку..." className="flex-1 bg-surface-50/50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-brand-500 dark:focus:border-brand-400 transition-colors placeholder:text-surface-400" />
          <button type="submit" className="bg-brand-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-brand-700 transition-colors shadow-sm">Додати</button>
        </div>
        {user.role === 'COORDINATOR' && (
          <label className="flex items-center gap-2 text-xs font-medium text-surface-500 dark:text-surface-400 cursor-pointer pl-1">
            <input type="checkbox" name="shareWithOwner" defaultChecked className="rounded border-surface-300 text-brand-600 focus:ring-brand-500" />
            Відправити Власнику (спільний потік)
          </label>
        )}
      </form>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
        {sortedNotes.map(n => (
          <div key={n.id} className={`p-4 rounded-xl border relative group transition-all ${n.status === 'completed' ? 'bg-surface-50/30 dark:bg-surface-800/20 border-surface-100 dark:border-surface-800/50 opacity-60' : n.creatorRole === 'COORDINATOR' && user.role === 'OWNER' ? 'bg-amber-50/50 dark:bg-amber-500/5 border-amber-100 dark:border-amber-900/30' : 'bg-surface-50/50 dark:bg-surface-800/30 border-surface-200/50 dark:border-surface-700/50 hover:border-surface-300 dark:hover:border-surface-600'}`}>
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-surface-400">
                  {new Date(n.createdAt).toLocaleDateString('uk-UA')} • {n.creatorRole === 'OWNER' ? 'Власник' : `Координатор`}
                </span>
                {n.creatorRole === 'COORDINATOR' && n.status === 'active' && user.role === 'OWNER' && (
                  <span className="text-[8px] font-bold uppercase tracking-widest bg-amber-50 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-900/30 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded-md">Потребує уваги</span>
                )}
                {n.creatorRole === 'COORDINATOR' && n.assignedToOwner && user.role === 'COORDINATOR' && (
                  <span className="text-[8px] font-bold uppercase tracking-widest bg-brand-50 dark:bg-brand-500/10 border border-brand-100 dark:border-brand-900/30 text-brand-600 dark:text-brand-400 px-1.5 py-0.5 rounded-md">Спільна</span>
                )}
                {n.status === 'completed' && (
                  <span className="text-[8px] font-bold uppercase tracking-widest bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-900/30 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-md">Виконано</span>
                )}
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {(user.role === 'OWNER' || n.createdBy === user.id) && (
                  <button onClick={() => handleToggleStatus(n)} className={`hover:scale-110 transition-transform ${n.status === 'completed' ? 'text-surface-400 hover:text-surface-600' : 'text-emerald-500 hover:text-emerald-600'}`} title={n.status === 'completed' ? 'Повернути в активні' : 'Позначити як виконано'}>
                    <IconCheck />
                  </button>
                )}
                {n.createdBy === user.id && (
                  <>
                    <button onClick={() => {
                      const newContent = prompt('Редагувати нотатку:', n.content);
                      if (newContent) updateNote(n.id, { content: newContent });
                    }} className="text-surface-400 hover:text-brand-600 transition-colors"><IconDocument /></button>
                    <button onClick={() => deleteNote(n.id)} className="text-surface-400 hover:text-red-500 transition-colors"><IconX /></button>
                  </>
                )}
              </div>
            </div>
            <p className={`text-sm font-medium leading-relaxed ${n.status === 'completed' ? 'line-through text-surface-400 dark:text-surface-500' : 'text-surface-800 dark:text-surface-200'}`}>{n.content}</p>
          </div>
        ))}
        {sortedNotes.length === 0 && (
          <div className="text-center text-surface-400 font-bold p-8 border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl">Немає нотаток</div>
        )}
      </div>
    </div>
  );
};
