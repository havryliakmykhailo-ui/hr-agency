import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { IconDocument, IconFactory, IconHousing, IconHome, IconAdvance, IconMessage, IconRequests, IconPayroll, IconUser, IconMegaphone } from '../Icons';
import { WorkerDocumentsTab } from '../WorkerDocumentsTab';
import { InitialForm } from './InitialForm';
import { WorkerRequestForm, WorkerAdvanceForm } from './WorkerForms';
import ChatsPage from '../../pages/ChatsPage';

/** Для відображення дат з БД (DATE / ISO) у форматі ДД.ММ.РРРР */
function formatDateForProfile(d?: string | null): string {
  if (!d) return 'Не вказано';
  const s = String(d).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, day] = s.slice(0, 10).split('-');
    if (y && m && day) return `${day}.${m}.${y}`;
  }
  return s;
}

export const WorkerMobileApp: React.FC<{ user: User, onLogout?: () => void }> = ({ user: initialUser, onLogout }) => {
  const { updateUser, factories, housing, users, advances, payrolls, workerRequests, addWorkerRequest, requestAdvance, shiftSchedules, workerShiftAccesses, selectWorkerShift, chatMessages, chatGroups } = useStore();
  const user = users.find(u => u.id === initialUser.id) || initialUser;
  const [activeTab, setActiveTab] = useState('HOME');
  const [lastNonChatTab, setLastNonChatTab] = useState('HOME');
  const [financeSubTab, setFinanceSubTab] = useState<'SALARY' | 'ADVANCES'>('SALARY');
  const [showInitialForm, setShowInitialForm] = useState(!user.phone || user.phone === '');
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [showAdvanceForm, setShowAdvanceForm] = useState(false);

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#chat-')) {
        setActiveTab('CHATS');
      } else if (hash.startsWith('#documents-')) {
        setActiveTab('DOCUMENTS');
      }
    };
    
    window.addEventListener('hashchange', handleHash);
    handleHash();
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const unreadChatsCount = React.useMemo(() => {
    return chatMessages.filter(m => {
      if (m.senderId === user.id) return false;
      if (m.readBy?.includes(user.id)) return false;
      
      if (m.groupId) {
        const group = chatGroups.find(g => g.id === m.groupId);
        return group?.participantIds.includes(user.id);
      } else {
        return m.receiverId === user.id;
      }
    }).length;
  }, [chatMessages, chatGroups, user.id]);

  if (showInitialForm) {
    return <InitialForm 
      user={user} 
      onComplete={async (data) => {
        const ok = await updateUser(user.id, data);
        if (ok) setShowInitialForm(false);
      }} 
      onCancel={user.phone ? () => setShowInitialForm(false) : undefined}
    />;
  }

  const factory = factories.find(f => f.id === user.factoryId);
  const coord = users.find(u => u.id === factory?.coordinatorId || u.id === user.coordinatorId);
  const userHousing = housing.find(h => h.id === user.housingId);
  const userAdvances = advances.filter(a => a.workerId === user.id);
  const userPayrolls = payrolls.filter(p => p.workerId === user.id);
  const userRequests = workerRequests.filter(r => r.workerId === user.id);

  const shiftAccess = workerShiftAccesses.find(a => a.workerId === user.id && a.factoryId === user.factoryId);
  const allowedShifts = shiftSchedules.filter(s => shiftAccess?.allowedShiftIds.includes(s.id) && s.status === 'ACTIVE');
  const selectedShift = shiftSchedules.find(s => s.id === shiftAccess?.selectedShiftId);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'HOME':
        return (
          <div className="p-4 space-y-6 animate-fade-in-up pb-24">
            {/* Header Card */}
            <div className="premium-card p-6 flex items-center gap-5">
              <div className="w-20 h-20 rounded-full bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center text-3xl font-black shrink-0 border-4 border-white dark:border-surface-800 shadow-md">
                {user.name.charAt(0)}
              </div>
              <div>
                <h1 className="text-2xl font-black text-surface-900 dark:text-white tracking-tight">{user.name}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">Активний</span>
                </div>
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="premium-card p-4">
                <div className="flex items-center gap-2 text-surface-500 dark:text-surface-400 mb-2">
                  <IconFactory />
                  <span className="text-xs font-bold uppercase tracking-wider">Завод</span>
                </div>
                <div className="font-bold text-surface-900 dark:text-white truncate">{factory?.name || 'Не призначено'}</div>
              </div>
              <div className="premium-card p-4">
                <div className="flex items-center gap-2 text-surface-500 dark:text-surface-400 mb-2">
                  <IconHousing />
                  <span className="text-xs font-bold uppercase tracking-wider">Житло</span>
                </div>
                <div className="font-bold text-surface-900 dark:text-white truncate">{userHousing?.address || 'Немає'}</div>
              </div>
              <div className="premium-card p-4">
                <div className="flex items-center gap-2 text-surface-500 dark:text-surface-400 mb-2">
                  <IconUser />
                  <span className="text-xs font-bold uppercase tracking-wider">Координатор</span>
                </div>
                <div className="font-bold text-surface-900 dark:text-white truncate">{coord?.name || 'Не призначено'}</div>
              </div>
              <div className="premium-card p-4">
                <div className="flex items-center gap-2 text-surface-500 dark:text-surface-400 mb-2">
                  <IconPayroll />
                  <span className="text-xs font-bold uppercase tracking-wider">Ставка</span>
                </div>
                <div className="font-bold text-surface-900 dark:text-white">{user.hourlyRate || 0} CZK/год</div>
              </div>
            </div>

            {/* Shift Selection */}
            {factory && (
              <div className="premium-card p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-black text-surface-900 dark:text-white flex items-center gap-2">
                    <svg className="w-5 h-5 text-brand-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    Мій графік
                  </h3>
                  {shiftAccess?.selectionStatus && (
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg ${
                      shiftAccess.selectionStatus === 'APPROVED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                      shiftAccess.selectionStatus === 'PENDING' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400' :
                      'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                    }`}>
                      {shiftAccess.selectionStatus === 'APPROVED' ? 'Підтверджено' : shiftAccess.selectionStatus === 'PENDING' ? 'Очікує' : 'Відхилено'}
                    </span>
                  )}
                </div>

                {allowedShifts.length > 0 ? (
                  <div className="space-y-3">
                    {allowedShifts.map(shift => (
                      <div 
                        key={shift.id}
                        onClick={() => selectWorkerShift(user.id, shift.id)}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                          selectedShift?.id === shift.id 
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' 
                            : 'border-surface-100 dark:border-surface-800 hover:border-brand-200 dark:hover:border-brand-800 bg-surface-50 dark:bg-surface-950'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="font-bold text-surface-900 dark:text-white">{shift.name}</div>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            selectedShift?.id === shift.id ? 'border-brand-500' : 'border-surface-300 dark:border-surface-600'
                          }`}>
                            {selectedShift?.id === shift.id && <div className="w-2.5 h-2.5 rounded-full bg-brand-500" />}
                          </div>
                        </div>
                        <div className="text-sm text-surface-600 dark:text-surface-400 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          {shift.startTime} - {shift.endTime}
                        </div>
                        {shift.description && (
                          <div className="text-xs text-surface-500 mt-2">{shift.description}</div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-4 bg-surface-50 dark:bg-surface-950 rounded-2xl border border-surface-100 dark:border-surface-800">
                    <div className="text-surface-500 dark:text-surface-400 text-sm font-medium">Немає доступних графіків для вибору</div>
                  </div>
                )}
              </div>
            )}

            {/* Financial Summary */}
            <div className="bg-gradient-to-br from-brand-600 to-brand-800 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
              <div className="relative z-10 flex justify-between items-end">
                <div>
                  <div className="text-brand-200 text-sm font-medium mb-1">Очікувана виплата</div>
                  <div className="text-3xl font-black">{userPayrolls.find(p => p.status === 'FORECAST')?.netPay || 0} <span className="text-xl font-bold text-brand-300">CZK</span></div>
                </div>
                <div className="text-right">
                  <div className="text-brand-200 text-xs font-medium mb-1">Аванси (місяць)</div>
                  <div className="text-xl font-bold">{userAdvances.filter(a => a.status === 'APPROVED').reduce((s, a) => s + a.amount, 0)} CZK</div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div>
              <h3 className="text-lg font-black text-surface-900 dark:text-white mb-4">Швидкі дії</h3>
              <div className="grid grid-cols-4 gap-3">
                <button onClick={() => setShowRequestForm(true)} className="flex flex-col items-center gap-2">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-sm border border-blue-100 dark:border-blue-500/20 transition-transform active:scale-95">
                    <IconRequests />
                  </div>
                  <span className="text-xs font-bold text-surface-600 dark:text-surface-400 text-center">Запит</span>
                </button>
                <button onClick={() => setShowAdvanceForm(true)} className="flex flex-col items-center gap-2">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-sm border border-emerald-100 dark:border-emerald-500/20 transition-transform active:scale-95">
                    <IconAdvance />
                  </div>
                  <span className="text-xs font-bold text-surface-600 dark:text-surface-400 text-center">Аванс</span>
                </button>
                <button onClick={() => setActiveTab('CHATS')} className="flex flex-col items-center gap-2">
                  <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-sm border border-purple-100 dark:border-purple-500/20 transition-transform active:scale-95">
                    <IconMessage />
                  </div>
                  <span className="text-xs font-bold text-surface-600 dark:text-surface-400 text-center">Чат</span>
                </button>
                <button onClick={() => setActiveTab('DOCUMENTS')} className="flex flex-col items-center gap-2">
                  <div className="w-14 h-14 rounded-2xl bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shadow-sm border border-orange-100 dark:border-orange-500/20 transition-transform active:scale-95">
                    <IconDocument />
                  </div>
                  <span className="text-xs font-bold text-surface-600 dark:text-surface-400 text-center">Документ</span>
                </button>
              </div>
            </div>

            {/* System Messages */}
            <div className="premium-card p-5">
              <h3 className="font-black text-surface-900 dark:text-white mb-3 flex items-center gap-2"><IconMegaphone /> Повідомлення</h3>
              <div className="p-4 bg-brand-50 dark:bg-brand-500/10 rounded-2xl border border-brand-100 dark:border-brand-500/20 text-sm font-medium text-brand-900 dark:text-brand-200">
                Нагадування: Здайте табелі до 5-го числа поточного місяця.
              </div>
            </div>
          </div>
        );
      case 'FINANCE':
        return (
          <div className="p-4 space-y-6 animate-fade-in-up pb-24">
            <h2 className="text-2xl font-black text-surface-900 dark:text-white">Фінанси</h2>
            
            {/* Sub-tabs */}
            <div className="flex p-1 bg-surface-200 dark:bg-surface-800 rounded-2xl">
              <button 
                onClick={() => setFinanceSubTab('SALARY')}
                className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${financeSubTab === 'SALARY' ? 'bg-white dark:bg-surface-700 text-surface-900 dark:text-white shadow-sm' : 'text-surface-500 dark:text-surface-400'}`}
              >
                Зарплата
              </button>
              <button 
                onClick={() => setFinanceSubTab('ADVANCES')}
                className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${financeSubTab === 'ADVANCES' ? 'bg-white dark:bg-surface-700 text-surface-900 dark:text-white shadow-sm' : 'text-surface-500 dark:text-surface-400'}`}
              >
                Аванси
              </button>
            </div>

            {financeSubTab === 'SALARY' ? (
              <div className="space-y-4">
                {userPayrolls.length === 0 && <div className="text-center text-surface-500 py-8 font-medium">Немає записів про зарплату</div>}
                {userPayrolls.map(p => (
                  <div key={p.id} className="premium-card p-5">
                    <div className="flex justify-between items-center mb-4">
                      <div className="font-black text-lg text-surface-900 dark:text-white">Зарплата за {p.month}</div>
                      <span className={`text-xs font-bold px-3 py-1.5 rounded-lg ${p.status === 'PAID' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400'}`}>
                        {p.status === 'PAID' ? 'Виплачено' : 'Очікується'}
                      </span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-surface-500 dark:text-surface-400 font-medium">Відпрацьовано:</span>
                        <span className="font-bold text-surface-900 dark:text-white">{p.totalHours} год</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-surface-500 dark:text-surface-400 font-medium">Ставка:</span>
                        <span className="font-bold text-surface-900 dark:text-white">{user.hourlyRate} CZK/год</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-surface-500 dark:text-surface-400 font-medium">Аванси:</span>
                        <span className="font-bold text-red-500">-{p.advanceDeductions} CZK</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-surface-500 dark:text-surface-400 font-medium">Житло:</span>
                        <span className="font-bold text-red-500">-{p.housingDeductions} CZK</span>
                      </div>
                      <div className="pt-3 mt-3 border-t border-surface-100 dark:border-surface-800 flex justify-between items-center">
                        <span className="text-surface-900 dark:text-white font-black">До виплати:</span>
                        <span className="font-black text-xl text-emerald-600 dark:text-emerald-400">{p.netPay} CZK</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <button 
                  onClick={() => setShowAdvanceForm(true)}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 transition-transform active:scale-95"
                >
                  <IconAdvance /> Запросити аванс
                </button>
                <div className="space-y-3">
                  {userAdvances.length === 0 && <div className="text-center text-surface-500 py-8 font-medium">Немає авансів</div>}
                  {userAdvances.map(adv => (
                    <div key={adv.id} className="premium-card p-5 flex justify-between items-center">
                      <div>
                        <div className="font-black text-lg text-surface-900 dark:text-white">{adv.amount} CZK</div>
                        <div className="text-xs font-medium text-surface-500 dark:text-surface-400 mt-1">{adv.date} {adv.deductedFromSalary ? `• Вирахувано (${adv.deductedMonth})` : ''}</div>
                      </div>
                      <span className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
                        adv.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400' : 
                        adv.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 
                        adv.status === 'PAID' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400' : 
                        'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                      }`}>
                        {adv.status === 'PENDING' ? 'На розгляді' : adv.status === 'APPROVED' ? 'Погоджено' : adv.status === 'PAID' ? 'Видано' : 'Відхилено'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      case 'CHATS':
        // Use the same chat UI as Owner/Coordinator, but inside worker mobile shell.
        // Render as full-screen overlay so the bottom nav doesn't overlap the input.
        return (
          <div className="fixed inset-0 z-[60] bg-white dark:bg-surface-900">
            <ChatsPage
              user={user}
              onExit={() => setActiveTab(lastNonChatTab || 'HOME')}
            />
          </div>
        );
      case 'DOCUMENTS':
        return <WorkerDocumentsTab />;
      case 'PROFILE':
        return (
          <div className="p-4 space-y-6 animate-fade-in-up pb-24">
            <h2 className="text-2xl font-black text-surface-900 dark:text-white">Профіль</h2>
            
            <div className="premium-card p-6 text-center relative">
              <button 
                onClick={() => setShowInitialForm(true)}
                className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center text-surface-400 hover:text-brand-600 dark:hover:text-brand-400 bg-surface-50 dark:bg-surface-800 rounded-full transition-colors"
                title="Редагувати профіль"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
              </button>
              <div className="w-24 h-24 mx-auto rounded-full bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center text-4xl font-black mb-4 border-4 border-white dark:border-surface-800 shadow-md">
                {user.name.charAt(0)}
              </div>
              <h3 className="text-xl font-black text-surface-900 dark:text-white">{user.name}</h3>
              <p className="text-surface-500 dark:text-surface-400 font-medium mt-1">{user.email}</p>
            </div>

            <div className="premium-card p-5 space-y-4">
              <h4 className="font-black text-surface-900 dark:text-white mb-2">Особисті дані</h4>
              <div className="flex justify-between items-center py-2 border-b border-surface-100 dark:border-surface-800">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Телефон</span>
                <span className="font-bold text-surface-900 dark:text-white">{user.phone || 'Не вказано'}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-surface-100 dark:border-surface-800">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Viber</span>
                <span className="font-bold text-surface-900 dark:text-white">{user.viber || 'Не вказано'}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-surface-100 dark:border-surface-800">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Telegram</span>
                <span className="font-bold text-surface-900 dark:text-white">{user.telegram || 'Не вказано'}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-surface-100 dark:border-surface-800">
                <span className="text-surface-500 dark:text-surface-400 font-medium">WhatsApp</span>
                <span className="font-bold text-surface-900 dark:text-white">{user.whatsapp || 'Не вказано'}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-surface-100 dark:border-surface-800">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Адреса (Україна)</span>
                <span className="font-bold text-surface-900 dark:text-white text-right max-w-[60%]">{user.addressUA || 'Не вказано'}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-surface-100 dark:border-surface-800">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Адреса (Чехія)</span>
                <span className="font-bold text-surface-900 dark:text-white text-right max-w-[60%]">{user.addressCZ || 'Не вказано'}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-surface-100 dark:border-surface-800">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Дата наступу на роботу</span>
                <span className="font-bold text-surface-900 dark:text-white">{formatDateForProfile(user.joinedAt)}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Дата виходу (завершення)</span>
                <span className="font-bold text-surface-900 dark:text-white">
                  {formatDateForProfile(user.terminationDate || user.leaveDate)}
                </span>
              </div>
            </div>

            <div className="premium-card p-5 space-y-4">
              <h4 className="font-black text-surface-900 dark:text-white mb-2">Контакти</h4>
              <div className="flex justify-between items-center py-2 border-b border-surface-100 dark:border-surface-800">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Координатор</span>
                <div className="text-right">
                  <div className="font-bold text-surface-900 dark:text-white">{coord?.name || 'Не призначено'}</div>
                  <a href={`tel:${coord?.phone}`} className="text-sm text-brand-600 dark:text-brand-400 font-bold">{coord?.phone}</a>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-surface-100 dark:border-surface-800">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Швидка допомога</span>
                <a href="tel:155" className="font-bold text-brand-600 dark:text-brand-400">155</a>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-surface-500 dark:text-surface-400 font-medium">Поліція</span>
                <a href="tel:158" className="font-bold text-brand-600 dark:text-brand-400">158</a>
              </div>
            </div>

            <button 
              onClick={onLogout}
              className="w-full py-4 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 text-red-600 dark:text-red-400 rounded-2xl font-black transition-colors"
            >
              Вийти з акаунту
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-screen bg-surface-50 dark:bg-surface-950 text-surface-900 dark:text-white font-sans sm:max-w-md sm:mx-auto sm:border-x sm:border-surface-200 dark:sm:border-surface-800 relative transition-colors duration-300 overflow-hidden">
      {/* Mobile Glass Background Blobs */}
      <div className="md:hidden fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-brand-400/20 dark:bg-brand-600/20 blur-[60px] mix-blend-multiply dark:mix-blend-screen opacity-70"></div>
        <div className="absolute top-[40%] right-[-20%] w-[60vw] h-[60vw] rounded-full bg-blue-400/20 dark:bg-blue-600/20 blur-[60px] mix-blend-multiply dark:mix-blend-screen opacity-60"></div>
        <div className="absolute bottom-[-10%] left-[10%] w-[70vw] h-[70vw] rounded-full bg-purple-400/20 dark:bg-purple-600/20 blur-[60px] mix-blend-multiply dark:mix-blend-screen opacity-60"></div>
      </div>
      
      <header className="h-16 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl flex items-center justify-center px-4 shrink-0 border-b border-surface-200/50 dark:border-surface-800/50 shadow-sm z-10 relative">
         <div className="font-black text-lg tracking-tight">Agency App</div>
      </header>
      <main className="flex-1 overflow-y-auto custom-scrollbar pb-24 relative z-10">
         {renderTabContent()}
      </main>
      <nav className="absolute bottom-3 left-4 right-4 z-20 pb-safe">
        <div className="glass-bottom-bar flex justify-around items-center px-2 py-2 relative">
          {[
            { id: 'HOME', icon: <IconHome /> },
            { id: 'FINANCE', icon: <IconPayroll /> },
            { id: 'CHATS', icon: <IconMessage /> },
            { id: 'DOCUMENTS', icon: <IconDocument /> },
            { id: 'PROFILE', icon: <IconUser /> }
          ].map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button 
                key={tab.id} 
                onClick={() => {
                  if (tab.id === 'CHATS') {
                    setLastNonChatTab(activeTab);
                  }
                  setActiveTab(tab.id as any);
                }} 
                className={`relative flex flex-col items-center justify-center w-12 h-12 transition-all duration-300 ease-out z-10 group ${isActive ? 'glass-nav-active' : ''}`}
              >
                <div className={`relative transition-all duration-300 ease-out flex items-center justify-center ${isActive ? 'text-surface-900 dark:text-white scale-110' : 'text-surface-400 dark:text-surface-500 group-hover:text-surface-600 dark:group-hover:text-surface-300 scale-100'}`}>
                  {tab.icon}
                  {tab.id === 'CHATS' && unreadChatsCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full border-2 border-white dark:border-[#1c1c1e] shadow-sm px-1">
                      {unreadChatsCount > 99 ? '99+' : unreadChatsCount}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </nav>
      {showRequestForm && (
        <WorkerRequestForm 
          user={user} 
          onClose={() => setShowRequestForm(false)} 
          onSubmit={(data) => {
            addWorkerRequest({ ...data, workerId: user.id });
            setShowRequestForm(false);
          }} 
        />
      )}
      {showAdvanceForm && (
        <WorkerAdvanceForm 
          user={user} 
          onClose={() => setShowAdvanceForm(false)} 
          onSubmit={(amount) => {
            requestAdvance(user.id, amount);
            setShowAdvanceForm(false);
          }} 
        />
      )}
    </div>
  );
};
