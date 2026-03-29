import React, { useState } from 'react';
import { User } from '../../types';

export const WorkerRequestForm: React.FC<{ user: User, onClose: () => void, onSubmit: (data: any) => void }> = ({ user, onClose, onSubmit }) => {
  const [type, setType] = useState('VACATION');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!title.trim() || !body.trim()) {
      setError('Заповніть всі поля');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      // Simulate network delay for UX
      await new Promise(resolve => setTimeout(resolve, 500));
      onSubmit({ type, title: title.trim(), body: body.trim(), priority: 'MEDIUM' });
    } catch (e) {
      setError('Помилка при відправці');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#0f0f0f] flex flex-col animate-fade-in-up">
      <div className="h-16 bg-[#1c1c1d]/80 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-4 shrink-0 shadow-sm relative z-10">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} className="p-2 -ml-2 text-surface-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h2 className="text-lg font-black text-white uppercase tracking-widest">
            Новий запит
          </h2>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col p-4 sm:p-6 space-y-6">
        <div className="bg-[#1c1c1d] rounded-2xl p-5 sm:p-6 max-w-3xl mx-auto w-full space-y-4">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-surface-500 mb-2">Категорія</label>
            <select value={type} onChange={e => setType(e.target.value)} className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl p-3 text-sm font-bold text-white outline-none focus:border-blue-500/50">
              <option value="VACATION">Відпустка</option>
              <option value="SICK_LEAVE">Лікарняний / Відгул</option>
              <option value="SHIFT_ISSUE">Проблема зі зміною</option>
              <option value="HOUSING_ISSUE">Проблема з житлом</option>
              <option value="SALARY_ISSUE">Питання по зарплаті</option>
              <option value="DOCUMENT_ISSUE">Документи</option>
              <option value="OTHER">Інше</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-surface-500 mb-2">Тема</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-[#0f0f0f] border border-white/5 rounded-xl p-3 text-sm font-bold text-white outline-none focus:border-blue-500/50" placeholder="Коротко про суть..." />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-surface-500 mb-2">Опис</label>
            <textarea value={body} onChange={e => setBody(e.target.value)} className="w-full h-32 bg-[#0f0f0f] border border-white/5 rounded-xl p-3 text-sm font-bold text-white outline-none focus:border-blue-500/50 resize-none" placeholder="Детально опишіть ваш запит..."></textarea>
          </div>
          {error && <div className="text-red-500 text-xs font-bold">{error}</div>}
        </div>
      </div>
      <div className="sticky bottom-0 bg-[#1c1c1d]/80 backdrop-blur-xl border-t border-white/5 p-4 shrink-0 z-20">
        <div className="max-w-3xl mx-auto flex gap-3">
          <button type="button" onClick={onClose} disabled={isSubmitting} className="flex-1 bg-white/5 text-surface-300 font-black py-3.5 rounded-xl hover:bg-white/10 disabled:opacity-50 transition-colors uppercase tracking-widest text-sm">
            Скасувати
          </button>
          <button 
            onClick={handleSubmit}
            disabled={isSubmitting || !title.trim() || !body.trim()}
            className="flex-1 bg-blue-600 text-white font-black py-3.5 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-lg shadow-blue-500/30 uppercase tracking-widest text-sm flex justify-center items-center"
          >
            {isSubmitting ? <span className="animate-pulse">Відправка...</span> : 'Відправити'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const WorkerAdvanceForm: React.FC<{ user: User, onClose: () => void, onSubmit: (amount: number) => void }> = ({ user, onClose, onSubmit }) => {
  const [amount, setAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    const val = parseInt(amount);
    if (isNaN(val) || val <= 0) {
      setError('Введіть коректну суму (більше 0)');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      onSubmit(val);
    } catch (e) {
      setError('Помилка при відправці');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#0f0f0f] flex flex-col animate-fade-in-up">
      <div className="h-16 bg-[#1c1c1d]/80 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-4 shrink-0 shadow-sm relative z-10">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} className="p-2 -ml-2 text-surface-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h2 className="text-lg font-black text-white uppercase tracking-widest">
            Запит на аванс
          </h2>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col p-4 sm:p-6 space-y-6">
        <div className="bg-[#1c1c1d] rounded-2xl p-5 sm:p-6 max-w-3xl mx-auto w-full space-y-4">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-surface-500 mb-2">Сума (CZK)</label>
            <input 
              type="number" 
              value={amount} 
              onChange={e => {
                setAmount(e.target.value);
                setError('');
              }} 
              className={`w-full bg-[#0f0f0f] border ${error ? 'border-red-500' : 'border-white/5'} rounded-xl p-3 text-sm font-bold text-white outline-none focus:border-emerald-500/50`} 
              placeholder="Наприклад: 1000" 
            />
            {error && <div className="text-red-500 text-xs font-bold mt-1">{error}</div>}
          </div>
          <div className="text-xs text-surface-500">
            Аванс буде вирахувано з вашої наступної зарплати.
          </div>
        </div>
      </div>
      <div className="sticky bottom-0 bg-[#1c1c1d]/80 backdrop-blur-xl border-t border-white/5 p-4 shrink-0 z-20">
        <div className="max-w-3xl mx-auto flex gap-3">
          <button type="button" onClick={onClose} disabled={isSubmitting} className="flex-1 bg-white/5 text-surface-300 font-black py-3.5 rounded-xl hover:bg-white/10 disabled:opacity-50 transition-colors uppercase tracking-widest text-sm">
            Скасувати
          </button>
          <button 
            onClick={handleSubmit}
            disabled={isSubmitting || !amount}
            className="flex-1 bg-emerald-600 text-white font-black py-3.5 rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-lg shadow-emerald-500/30 uppercase tracking-widest text-sm flex justify-center items-center"
          >
            {isSubmitting ? <span className="animate-pulse">Відправка...</span> : 'Запросити'}
          </button>
        </div>
      </div>
    </div>
  );
};
