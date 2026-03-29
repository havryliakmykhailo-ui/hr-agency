import React, { useState, useMemo } from 'react';
import { User, Broadcast, UserStatus } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconSearch, IconX, IconCheck, IconMegaphone, IconFactory, IconDocument } from '../components/Icons';

const IconMail = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const IconPhone = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
  </svg>
);

const IconPaperclip = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
  </svg>
);

type ChannelType = 'EMAIL' | 'SMS' | 'EMAIL_SMS';
type SegmentType = 'ALL' | 'FACTORY' | 'MANUAL';

const BroadcastsPage: React.FC<{ user: User }> = ({ user }) => {
  const { users, blacklist, factories, broadcasts, addBroadcast } = useStore();

  // Settings State
  const [channel, setChannel] = useState<ChannelType>('EMAIL');
  const [segment, setSegment] = useState<SegmentType>('ALL');
  
  // Selection State
  const [selectedFactoryId, setSelectedFactoryId] = useState<string>('');
  const [manualSearch, setManualSearch] = useState('');
  const [manualIds, setManualIds] = useState<string[]>([]);
  
  // Message Content State
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [smsBody, setSmsBody] = useState('');
  const [hasAttachment, setHasAttachment] = useState(false);

  // UI State
  const [showConfirm, setShowConfirm] = useState(false);

  const availableFactories = React.useMemo(() => {
    if (user.role === 'COORDINATOR') {
        return factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
    }
    return factories;
  }, [factories, user]);

  // 1. Prepare Base CRM (Workers + Blacklist)
  const crmWorkers = React.useMemo(() => {
    let filteredUsers = users.filter(u => u.role === 'WORKER');
    
    if (user.role === 'COORDINATOR') {
        const myFactoryIds = availableFactories.map(f => f.id);
        filteredUsers = filteredUsers.filter(u => myFactoryIds.includes(u.factoryId || ''));
    }

    const list = filteredUsers.map(w => ({
        id: w.id, name: w.name, phone: w.phone, email: w.email, factoryId: w.factoryId, status: w.status as UserStatus | 'BLACKLIST'
    }));
    
    const existingNames = new Set(list.map(w => w.name?.toLowerCase()).filter(Boolean));
    
    // Only Owner sees full blacklist in broadcasts for now, or if we had factoryId in blacklist we could filter
    if (user.role === 'OWNER') {
        blacklist.forEach(b => {
            if (!b.name || !existingNames.has(b.name.toLowerCase())) {
                list.push({ 
                  id: b.id, 
                  name: b.name, 
                  phone: b.phone, 
                  email: undefined, 
                  factoryId: undefined, 
                  status: 'BLACKLIST'
                });
            }
        });
    }
    return list;
  }, [users, blacklist, user, availableFactories]);

  // 2. Filter based on Segment
  const targetList = useMemo(() => {
    if (segment === 'ALL') {
      return crmWorkers;
    }
    if (segment === 'FACTORY') {
      return crmWorkers.filter(w => w.factoryId === selectedFactoryId && w.status === 'ACTIVE');
    }
    if (segment === 'MANUAL') {
      return crmWorkers.filter(w => manualIds.includes(w.id));
    }
    return [];
  }, [crmWorkers, segment, selectedFactoryId, manualIds]);

  // 3. Extract Valid Recipients based on Channel
  const emailRecipients = useMemo(() => {
    if (channel === 'SMS') return [];
    return targetList.filter(w => w.email && w.email.includes('@'));
  }, [targetList, channel]);

  const smsRecipients = useMemo(() => {
    if (channel === 'EMAIL') return [];
    return targetList.filter(w => w.phone && w.phone.length > 5);
  }, [targetList, channel]);

  // Manual Selection Logic
  const filteredManualList = useMemo(() => {
    if (!manualSearch) return crmWorkers;
    const term = manualSearch.toLowerCase();
    return crmWorkers.filter(w => 
      w.name?.toLowerCase().includes(term) || 
      (w.phone && w.phone.toLowerCase().includes(term)) ||
      (w.email && w.email.toLowerCase().includes(term))
    );
  }, [crmWorkers, manualSearch]);

  const toggleManualSelection = (id: string) => {
    setManualIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const selectAllFiltered = () => {
    const newIds = new Set([...manualIds, ...filteredManualList.map(w => w.id)]);
    setManualIds(Array.from(newIds));
  };

  const deselectAllFiltered = () => {
    const filteredIds = new Set(filteredManualList.map(w => w.id));
    setManualIds(manualIds.filter(id => !filteredIds.has(id)));
  };

  // Send Logic
  const handleSend = () => {
    let combinedMessage = '';
    if (channel === 'EMAIL' || channel === 'EMAIL_SMS') {
      combinedMessage += `[EMAIL]\nТема: ${emailSubject}\nТекст: ${emailBody}\nВкладення: ${hasAttachment ? 'Так' : 'Ні'}\n`;
    }
    if (channel === 'SMS' || channel === 'EMAIL_SMS') {
      combinedMessage += `\n[SMS]\nТекст: ${smsBody}`;
    }

    let segmentLabel = '';
    if (segment === 'ALL') segmentLabel = 'Всім';
    else if (segment === 'FACTORY') segmentLabel = `Завод: ${factories.find(f => f.id === selectedFactoryId)?.name || 'Невідомо'}`;
    else segmentLabel = 'Вручну вибрані';

    addBroadcast({
      segment: segmentLabel,
      channel: channel,
      message: combinedMessage.trim(),
      subject: emailSubject,
      emailCount: emailRecipients.length,
      smsCount: smsRecipients.length
    });

    setShowConfirm(false);
    
    // Reset forms
    setEmailSubject('');
    setEmailBody('');
    setSmsBody('');
    setHasAttachment(false);
    setManualIds([]);
  };

  const canSend = (channel === 'EMAIL' || channel === 'EMAIL_SMS' ? (emailSubject && emailBody) : true) &&
                  (channel === 'SMS' || channel === 'EMAIL_SMS' ? smsBody : true) &&
                  (emailRecipients.length > 0 || smsRecipients.length > 0) &&
                  (segment !== 'FACTORY' || selectedFactoryId);

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div>
          <h1 className="text-4xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase">Розсилки</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">Масова комунікація з працівниками</p>
        </div>
      </div>

      {/* Top Bar Status */}
      <div className="bg-gradient-to-r from-brand-600 to-purple-700 rounded-3xl p-6 shadow-lg text-white flex flex-col md:flex-row justify-between md:items-center gap-6 relative overflow-hidden">
         <div className="absolute right-0 top-0 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none -transurface-y-1/2 transurface-x-1/3"></div>
         <div className="relative z-10">
           <h2 className="text-sm font-bold text-brand-200 uppercase tracking-widest mb-1">Поточне охоплення</h2>
           <div className="text-3xl font-black drop-shadow-md">Отримувачі: <span className="text-emerald-300">{Math.max(emailRecipients.length, smsRecipients.length)}</span> людей</div>
         </div>
         <div className="flex gap-4 relative z-10">
           <div className={`px-4 py-3 rounded-2xl flex flex-col items-center justify-center min-w-[100px] border backdrop-blur-sm ${channel === 'EMAIL' || channel === 'EMAIL_SMS' ? 'bg-white/20 border-white/40' : 'bg-black/20 border-white/5 opacity-50'}`}>
             <IconMail />
             <span className="text-xl font-black mt-1">{emailRecipients.length}</span>
             <span className="text-[10px] font-bold uppercase tracking-widest">Email</span>
           </div>
           <div className={`px-4 py-3 rounded-2xl flex flex-col items-center justify-center min-w-[100px] border backdrop-blur-sm ${channel === 'SMS' || channel === 'EMAIL_SMS' ? 'bg-white/20 border-white/40' : 'bg-black/20 border-white/5 opacity-50'}`}>
             <IconPhone />
             <span className="text-xl font-black mt-1">{smsRecipients.length}</span>
             <span className="text-[10px] font-bold uppercase tracking-widest">SMS</span>
           </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT COLUMN: Settings & Form */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Section 1: Channels */}
          <div className="premium-card p-6">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-4">1. Канал відправки</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button 
                onClick={() => setChannel('EMAIL')}
                className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${channel === 'EMAIL' ? 'border-brand-600 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 shadow-sm' : 'border-surface-200 dark:border-surface-700 text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}
              >
                <IconMail />
                <span className="font-bold text-sm">Email</span>
              </button>
              <button 
                onClick={() => setChannel('SMS')}
                className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${channel === 'SMS' ? 'border-brand-600 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 shadow-sm' : 'border-surface-200 dark:border-surface-700 text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}
              >
                <IconPhone />
                <span className="font-bold text-sm">SMS / Телефон</span>
              </button>
              <button 
                onClick={() => setChannel('EMAIL_SMS')}
                className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${channel === 'EMAIL_SMS' ? 'border-brand-600 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 shadow-sm' : 'border-surface-200 dark:border-surface-700 text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}
              >
                <div className="flex gap-1"><IconMail /><IconPhone /></div>
                <span className="font-bold text-sm">Email + SMS</span>
              </button>
            </div>
          </div>

          {/* Section 2: Segments */}
          <div className="premium-card p-6">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-4">2. Отримувачі</h3>
            
            <div className="flex bg-surface-100 dark:bg-surface-800 p-1 rounded-xl mb-4">
              <button onClick={() => setSegment('ALL')} className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-colors ${segment === 'ALL' ? 'bg-white dark:bg-surface-700 shadow-sm text-brand-600 dark:text-brand-400' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}>Всім (Вся База)</button>
              <button onClick={() => setSegment('FACTORY')} className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-colors ${segment === 'FACTORY' ? 'bg-white dark:bg-surface-700 shadow-sm text-brand-600 dark:text-brand-400' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}>По Заводам</button>
              <button onClick={() => setSegment('MANUAL')} className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-colors ${segment === 'MANUAL' ? 'bg-white dark:bg-surface-700 shadow-sm text-brand-600 dark:text-brand-400' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}>Вручну</button>
            </div>

            {segment === 'FACTORY' && (
              <div className="animate-fade-in-up">
                <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Оберіть завод</label>
                <select 
                  value={selectedFactoryId}
                  onChange={e => setSelectedFactoryId(e.target.value)}
                  className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                >
                  <option value="" disabled>--- Оберіть завод ---</option>
                  {availableFactories.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
                <p className="text-xs text-surface-500 mt-2 font-medium">Система підтягне тільки тих людей, які <strong className="text-emerald-500">активно</strong> працюють на цьому заводі.</p>
              </div>
            )}
            {segment === 'ALL' && (
               <p className="text-xs text-surface-500 font-medium">Система відправить повідомлення всім людям з Бази клієнтів (включаючи звільнених та чорний список), якщо у них є відповідний контакт.</p>
            )}
            {segment === 'MANUAL' && (
               <p className="text-xs text-surface-500 font-medium">Виберіть отримувачів зі списку праворуч.</p>
            )}
          </div>

          {/* Section 3: Messages */}
          <div className="premium-card p-6 space-y-6">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-2">3. Повідомлення</h3>

            {(channel === 'EMAIL' || channel === 'EMAIL_SMS') && (
              <div className="space-y-4 animate-fade-in-up border border-brand-100 dark:border-brand-900/50 p-5 rounded-2xl bg-brand-50/30 dark:bg-brand-900/10">
                <div className="flex items-center gap-2 mb-2">
                  <IconMail /><span className="font-bold text-sm text-brand-800 dark:text-brand-300 uppercase tracking-widest">Email</span>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Тема листа *</label>
                  <input 
                    type="text" 
                    value={emailSubject}
                    onChange={e => setEmailSubject(e.target.value)}
                    placeholder="Напр: Важлива інформація щодо графіка..."
                    className="w-full mt-1 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Текст повідомлення *</label>
                  <textarea 
                    value={emailBody}
                    onChange={e => setEmailBody(e.target.value)}
                    rows={4}
                    placeholder="Доброго дня, інформуємо вас про..."
                    className="w-full mt-1 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl p-4 text-sm font-medium outline-none focus:border-brand-500 text-surface-900 dark:text-white resize-none custom-scrollbar" 
                  />
                </div>
                <div>
                  <label className="flex items-center gap-3 cursor-pointer group w-fit">
                    <input 
                      type="checkbox" 
                      checked={hasAttachment}
                      onChange={e => setHasAttachment(e.target.checked)}
                      className="w-5 h-5 rounded text-brand-600 border-surface-300 dark:border-surface-600 focus:ring-brand-500 cursor-pointer"
                    />
                    <span className="text-sm font-bold text-surface-700 dark:text-surface-300 group-hover:text-brand-600 flex items-center gap-1 transition-colors"><IconPaperclip /> Прикріпити файл (PDF/Зображення)</span>
                  </label>
                  {hasAttachment && (
                    <input type="file" className="block w-full text-sm text-surface-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:tracking-widest file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer border border-surface-200 dark:border-surface-700 rounded-xl p-1 bg-surface-50 dark:bg-surface-800 mt-3" />
                  )}
                </div>
              </div>
            )}

            {(channel === 'SMS' || channel === 'EMAIL_SMS') && (
              <div className="space-y-4 animate-fade-in-up border border-emerald-100 dark:border-emerald-900/50 p-5 rounded-2xl bg-emerald-50/30 dark:bg-emerald-900/10">
                <div className="flex items-center gap-2 mb-2">
                  <IconPhone /><span className="font-bold text-sm text-emerald-800 dark:text-emerald-300 uppercase tracking-widest">SMS</span>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Текст SMS *</label>
                    <span className={`text-[10px] font-black ${smsBody.length > 160 ? 'text-red-500' : 'text-surface-400'}`}>{smsBody.length} / 160</span>
                  </div>
                  <textarea 
                    value={smsBody}
                    onChange={e => setSmsBody(e.target.value)}
                    rows={3}
                    placeholder="Коротке повідомлення..."
                    className="w-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl p-4 text-sm font-medium outline-none focus:border-emerald-500 text-surface-900 dark:text-white resize-none custom-scrollbar" 
                  />
                </div>
              </div>
            )}
            
            {/* Submit Button Area */}
            <div className="pt-4 flex justify-end">
              <button 
                disabled={!canSend}
                onClick={() => setShowConfirm(true)}
                className={`flex items-center gap-2 px-8 py-4 rounded-xl font-black uppercase tracking-widest transition-all shadow-lg text-sm ${canSend ? 'bg-emerald-500 hover:bg-emerald-600 text-white active:scale-95' : 'bg-surface-200 dark:bg-surface-800 text-surface-400 cursor-not-allowed shadow-none'}`}
              >
                <IconMegaphone /> Підготувати Відправку
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Manual Selection OR Log */}
        <div className="lg:col-span-5 space-y-6">
          
          {segment === 'MANUAL' ? (
            <div className="premium-card p-6 h-[800px] flex flex-col">
               <div className="flex justify-between items-center mb-4">
                 <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white">Вибір Отримувачів</h3>
                 <span className="bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300 px-2 py-1 rounded text-[10px] font-black">Вибрано: {manualIds.length}</span>
               </div>
               
               <div className="flex items-center bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 focus-within:border-brand-500 transition-colors mb-4 shrink-0">
                 <span className="text-surface-400"><IconSearch /></span>
                 <input 
                   type="text" 
                   placeholder="Ім'я, телефон, email..."
                   className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200"
                   value={manualSearch}
                   onChange={e => setManualSearch(e.target.value)}
                 />
               </div>

               <div className="flex justify-between mb-2 shrink-0">
                 <button onClick={selectAllFiltered} className="text-[10px] font-black uppercase tracking-widest text-brand-600 hover:text-brand-800 dark:text-brand-400 transition-colors">Вибрати всі (фільтр)</button>
                 <button onClick={deselectAllFiltered} className="text-[10px] font-black uppercase tracking-widest text-surface-500 hover:text-surface-700 dark:text-surface-400 transition-colors">Зняти всі (фільтр)</button>
               </div>

               <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 border border-surface-100 dark:border-surface-800 rounded-xl p-2 bg-surface-50/50 dark:bg-surface-950/50">
                 {filteredManualList.map(w => {
                   const isSelected = manualIds.includes(w.id);
                   return (
                     <label key={w.id} className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${isSelected ? 'bg-brand-50 border-brand-200 dark:bg-brand-500/10 dark:border-brand-500/30' : 'bg-white border-surface-200 dark:bg-surface-900 dark:border-surface-700 hover:border-brand-300'}`}>
                       <div className="flex items-center gap-3 overflow-hidden pr-2">
                         <input 
                           type="checkbox"
                           checked={isSelected}
                           onChange={() => toggleManualSelection(w.id)}
                           className="w-4 h-4 text-brand-600 rounded border-surface-300 focus:ring-brand-500 cursor-pointer shrink-0"
                         />
                         <div className="overflow-hidden">
                           <div className="font-bold text-sm text-surface-900 dark:text-white truncate flex items-center gap-2">
                             {w.name}
                             {w.status === 'BLACKLIST' && <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" title="В Чорному Списку"></span>}
                           </div>
                           <div className="text-[10px] text-surface-500 truncate mt-0.5">{w.phone || 'Немає тел'} • {w.email || 'Немає email'}</div>
                         </div>
                       </div>
                     </label>
                   )
                 })}
                 {filteredManualList.length === 0 && <p className="text-center text-surface-400 font-bold p-4 text-xs">Не знайдено</p>}
               </div>
            </div>
          ) : (
            <div className="premium-card p-6 h-[800px] flex flex-col">
               <h3 className="text-sm font-black uppercase tracking-widest text-surface-900 dark:text-white mb-6 shrink-0 flex items-center gap-2"><IconDocument /> Лог Розсилок</h3>
               <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2">
                  {broadcasts.map(b => (
                    <div key={b.id} className="p-4 rounded-2xl border border-surface-100 dark:border-surface-800 bg-surface-50 dark:bg-surface-800/50 shadow-sm relative">
                       <div className="flex justify-between items-start mb-2">
                         <div>
                           <span className="text-[9px] font-black uppercase tracking-widest text-surface-400">{new Date(b.sentAt).toLocaleString('uk-UA', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' })}</span>
                           <div className="font-bold text-sm text-surface-900 dark:text-white leading-tight mt-0.5 flex items-center gap-1.5">
                             {b.channel === 'EMAIL' || b.channel === 'EMAIL_SMS' ? <span className="text-brand-500"><IconMail /></span> : null}
                             {b.channel === 'SMS' || b.channel === 'EMAIL_SMS' ? <span className="text-emerald-500"><IconPhone /></span> : null}
                             {b.segment}
                           </div>
                         </div>
                         <div className="text-right">
                           <span className="text-[10px] font-black uppercase tracking-widest text-surface-500">Отримувачі</span>
                           <div className="text-sm font-black text-brand-600 dark:text-brand-400">
                             {b.emailCount ? `${b.emailCount} ✉️ ` : ''} 
                             {b.smsCount ? `${b.smsCount} 📱` : ''}
                           </div>
                         </div>
                       </div>
                       <p className="text-xs text-surface-600 dark:text-surface-400 font-medium bg-white dark:bg-surface-900 p-3 rounded-xl border border-surface-100 dark:border-surface-700 whitespace-pre-wrap mt-3 line-clamp-3">
                         {b.message}
                       </p>
                       <div className="text-[9px] font-black text-surface-400 mt-2 text-right">
                         Відправив: {b.sentBy}
                       </div>
                    </div>
                  ))}
                  {broadcasts.length === 0 && <p className="text-center text-surface-400 font-bold p-8">Історія порожня.</p>}
               </div>
            </div>
          )}

        </div>
      </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/60 backdrop-blur-sm p-4">
          <div className="premium-card w-full max-w-sm shadow-2xl animate-fade-in-up overflow-hidden">
            <div className="p-6 border-b border-surface-100 dark:border-surface-800 bg-surface-50 dark:bg-surface-950/50 flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center shrink-0"><IconMegaphone /></div>
              <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest leading-tight">Підтвердження відправки</h3>
            </div>
            <div className="p-6 text-center space-y-4">
               <p className="text-sm font-bold text-surface-600 dark:text-surface-400">Ви відправляєте повідомлення:</p>
               
               <div className="flex justify-center gap-4">
                 {(channel === 'EMAIL' || channel === 'EMAIL_SMS') && (
                   <div className="bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-900/50 px-4 py-3 rounded-2xl">
                     <div className="text-3xl font-black text-brand-600 dark:text-brand-400">{emailRecipients.length}</div>
                     <div className="text-[10px] font-black uppercase tracking-widest text-brand-800 dark:text-brand-300">людей email</div>
                   </div>
                 )}
                 {(channel === 'SMS' || channel === 'EMAIL_SMS') && (
                   <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-900/50 px-4 py-3 rounded-2xl">
                     <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{smsRecipients.length}</div>
                     <div className="text-[10px] font-black uppercase tracking-widest text-emerald-800 dark:text-emerald-300">людей SMS</div>
                   </div>
                 )}
               </div>
               
               <p className="text-xs text-red-500 font-bold mt-4">* Увага: Система пропустить тих, у кого не вказані відповідні контакти.</p>
            </div>
            <div className="p-4 bg-surface-50 dark:bg-surface-950/50 border-t border-surface-100 dark:border-surface-800 flex gap-3">
               <button onClick={() => setShowConfirm(false)} className="flex-1 py-3 text-surface-500 font-black uppercase tracking-widest hover:bg-surface-200 dark:hover:bg-surface-800 rounded-xl transition-colors text-xs">Скасувати</button>
               <button onClick={handleSend} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-black uppercase tracking-widest py-3 rounded-xl transition-colors shadow-lg active:scale-95 text-xs flex items-center justify-center gap-2">Надіслати <IconCheck /></button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BroadcastsPage;