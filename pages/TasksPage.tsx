import React, { useState, useMemo } from 'react';
import { useStore } from '../contexts/StoreContext';
import { IconCheck, IconX, IconSearch, IconPlus, IconCalendar, IconTrash, IconClock } from '../components/Icons';
import { Task } from '../types';

export const TasksPage: React.FC = () => {
  const { tasks, addTask, updateTask, deleteTask, currentUser } = useStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'OPEN' | 'DONE'>('OPEN');
  const [filterTime, setFilterTime] = useState<'ALL' | 'TODAY' | 'WEEK'>('ALL');
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const filteredTasks = useMemo(() => {
    let list = tasks.filter(t => t.coordinatorId === currentUser?.id);

    if (filterStatus !== 'ALL') {
      list = list.filter(t => t.status === filterStatus);
    }

    if (searchTerm) {
      list = list.filter(t => t.title?.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    const today = new Date().toISOString().split('T')[0];
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

    if (filterTime === 'TODAY') {
      list = list.filter(t => t.dueDate === today || t.createdAt.startsWith(today));
    } else if (filterTime === 'WEEK') {
      list = list.filter(t => (t.dueDate && t.dueDate <= nextWeek && t.dueDate >= today) || (!t.dueDate && t.createdAt >= today));
    }

    return list.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'OPEN' ? -1 : 1;
        if (a.priority !== b.priority) {
            const pMap = { HIGH: 3, MEDIUM: 2, LOW: 1 };
            return pMap[b.priority] - pMap[a.priority];
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [tasks, currentUser, filterStatus, searchTerm, filterTime]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !currentUser) return;

    addTask({
      coordinatorId: currentUser.id,
      title: newTaskTitle,
      priority: 'MEDIUM',
      dueDate: new Date().toISOString().split('T')[0]
    });
    setNewTaskTitle('');
  };

  const toggleTaskStatus = (task: Task) => {
    updateTask(task.id, { status: task.status === 'OPEN' ? 'DONE' : 'OPEN' });
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Мої Задачі</h1>
          <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Особистий список справ</p>
        </div>
        
        <div className="flex gap-2 bg-white dark:bg-surface-900 p-1 rounded-xl border border-surface-200 dark:border-surface-800">
            {(['OPEN', 'DONE', 'ALL'] as const).map(status => (
                <button
                    key={status}
                    onClick={() => setFilterStatus(status)}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${filterStatus === status ? 'bg-brand-600 text-white shadow-md' : 'text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800'}`}
                >
                    {status === 'OPEN' ? 'Активні' : status === 'DONE' ? 'Виконані' : 'Всі'}
                </button>
            ))}
        </div>
      </div>

      {/* Quick Add & Filters */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 premium-card p-6">
            <form onSubmit={handleAddTask} className="flex gap-4">
                <input 
                    type="text" 
                    value={newTaskTitle}
                    onChange={e => setNewTaskTitle(e.target.value)}
                    placeholder="Додати нову задачу..." 
                    className="flex-1 bg-surface-50 dark:bg-surface-800 border-none rounded-xl px-4 py-3 font-bold text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none"
                />
                <button type="submit" className="bg-brand-600 hover:bg-brand-700 text-white px-6 rounded-xl font-black uppercase tracking-widest transition-colors">
                    <IconPlus />
                </button>
            </form>
        </div>

        <div className="premium-card p-6 flex items-center gap-4">
            <div className="flex-1 relative">
                <IconSearch className="absolute left-3 top-1/2 -transurface-y-1/2 text-surface-400" />
                <input 
                    type="text" 
                    value={searchTerm} 
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Пошук..." 
                    className="w-full pl-10 pr-4 py-2 bg-surface-50 dark:bg-surface-800 rounded-xl text-sm font-bold outline-none"
                />
            </div>
            <select 
                value={filterTime} 
                onChange={e => setFilterTime(e.target.value as any)}
                className="bg-surface-50 dark:bg-surface-800 rounded-xl px-4 py-2 text-sm font-bold outline-none cursor-pointer"
            >
                <option value="ALL">Весь час</option>
                <option value="TODAY">Сьогодні</option>
                <option value="WEEK">Цей тиждень</option>
            </select>
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.map(task => (
            <div 
                key={task.id} 
                className={`group flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                    task.status === 'DONE' 
                        ? 'bg-surface-50 dark:bg-surface-900/50 border-surface-200 dark:border-surface-800 opacity-60' 
                        : 'premium-card hover:shadow-md hover:border-brand-200 dark:hover:border-brand-900'
                }`}
            >
                <button 
                    onClick={() => toggleTaskStatus(task)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                        task.status === 'DONE'
                            ? 'bg-green-500 border-green-500 text-white'
                            : 'border-surface-300 dark:border-surface-600 hover:border-brand-500 text-transparent hover:text-brand-500'
                    }`}
                >
                    <IconCheck className="w-4 h-4" />
                </button>

                <div className="flex-1 min-w-0">
                    <div className={`font-bold text-lg truncate ${task.status === 'DONE' ? 'line-through text-surface-500' : 'text-surface-900 dark:text-white'}`}>
                        {task.title}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-xs font-bold text-surface-400 uppercase tracking-wider">
                        {task.dueDate && (
                            <span className={`flex items-center gap-1 ${task.status !== 'DONE' && task.dueDate < new Date().toISOString().split('T')[0] ? 'text-red-500' : ''}`}>
                                <IconCalendar className="w-3 h-3" /> {task.dueDate}
                            </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-md ${
                            task.priority === 'HIGH' ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' :
                            task.priority === 'MEDIUM' ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' :
                            'bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-400'
                        }`}>
                            {task.priority}
                        </span>
                    </div>
                </div>

                <button 
                    onClick={() => deleteTask(task.id)}
                    className="opacity-0 group-hover:opacity-100 p-2 text-surface-400 hover:text-red-500 transition-all"
                >
                    <IconTrash />
                </button>
            </div>
        ))}

        {filteredTasks.length === 0 && (
            <div className="text-center py-12">
                <div className="w-16 h-16 bg-surface-100 dark:bg-surface-800 rounded-full flex items-center justify-center mx-auto mb-4 text-surface-400">
                    <IconCheck className="w-8 h-8" />
                </div>
                <p className="text-surface-500 font-bold uppercase tracking-widest">Задач не знайдено</p>
            </div>
        )}
      </div>
    </div>
  );
};
