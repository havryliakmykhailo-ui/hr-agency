import React, { useState, useMemo, useRef, useEffect } from 'react';
import { User, Note, WorkerRequest, WorkerNote, ChatMessage, AppNotification } from '../types';
import { useStore } from '../contexts/StoreContext';
import WorkerScreen from './WorkerScreen';
import { 
  IconPhone, IconCheck, IconX, IconDocument, IconHousing, IconAdvance, 
  IconCalendar, IconEye, IconMore, IconInbox, IconPin, IconArchive, 
  IconMessage, IconSearch, IconUsers, IconFactory, IconPayroll, IconRequests 
} from '../components/Icons';
import { MoneyStack } from '../components/MoneyStack';
import { GlobalSearch } from '../components/GlobalSearch';
import { WorkerQuickActions } from '../components/WorkerQuickActions';
import { NotesBlock } from '../components/NotesBlock';

type DrillDownType = 'LEAVES_PENDING' | 'LEAVES_APPROVED' | 'LEAVES_FIRED' | 'ADVANCES' | 'DOCS' | 'IBAN' | 'HOUSING' | 'SHIFTS' | 'PAYROLL' | 'VERIFICATION' | null;

interface DashboardProps {
  user: User;
  onNavigate?: (view: string) => void;
}

const FIELD_LABELS: Record<string, string> = {
  'name_phone': 'ПІБ / Телефон',
  'factoryId': 'Завод',
  'hourlyRate': 'Ставка',
  'joinedAt': 'Дата початку',
  'housingId': 'Житло',
  'documents': 'Документи',
};

// --- Inline Icons for Worker Social Profile ---
const IconCamera = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const IconVacation = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>;
const IconSick = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>;
const IconTranslate = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" /></svg>;
const IconRelocate = () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>;
const IconSend = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>;
const IconPaperclip = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>;


const Dashboard: React.FC<DashboardProps> = ({ user, onNavigate }) => {
  const { 
    users, advances, documents, housing, payrolls, factories, shifts, notes, chatGroups,
    approveLeave, rejectLeave, approveAdvance, updateNote, deleteNote, addNote, 
    approveVerification, rejectVerification, submitFixes, updateUser,
    workerNotes, workerRequests, chatMessages, notifications,
    addWorkerNote, updateWorkerNote, deleteWorkerNote, addWorkerRequest, addChatMessage, requestAdvance
  } = useStore();
  
  // Base Dashboard State
  const [activeDrill, setActiveDrill] = useState<DrillDownType>(null);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [notesFilter, setNotesFilter] = useState<'ALL' | 'MY' | 'COORD'>('ALL');
  const [notesSearch, setNotesSearch] = useState('');
  
  // Verification Local State
  const [fixWorkerId, setFixWorkerId] = useState<string | null>(null);
  const [fixFields, setFixFields] = useState<string[]>([]);
  const [fixComment, setFixComment] = useState('');
  const [showFixModal, setShowFixModal] = useState(false);

  // --- WORKER SOCIAL PROFILE STATE ---
  const [workerTab, setWorkerTab] = useState<'FEED' | 'REQUESTS' | 'NOTES' | 'CHAT'>('FEED');
  const [requestModalType, setRequestModalType] = useState<string | null>(null);
  const [translateModal, setTranslateModal] = useState(false);
  const [translateText, setTranslateText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Computed Metrics (Global - for Owner)
  const workers = users.filter(u => u.role === 'WORKER');
  const activeWorkersCount = workers.filter(w => w.status === 'ACTIVE').length;
  const inactiveWorkersCount = workers.filter(w => w.status === 'INACTIVE').length;
  const pendingVerification = workers.filter(w => w.verificationStatus === 'PENDING');
  const pendingLeaves = workers.filter(w => w.leaveStatus === 'PENDING');
  const leaves7Days = workers.filter(w => w.isLeaving && w.leaveDate && new Date(w.leaveDate).getTime() - Date.now() <= 7*86400000 && w.leaveStatus === 'APPROVED');
  const leaves14Days = workers.filter(w => w.isLeaving && w.leaveDate && new Date(w.leaveDate).getTime() - Date.now() <= 14*86400000 && new Date(w.leaveDate).getTime() - Date.now() > 7*86400000 && w.leaveStatus === 'APPROVED');
  const leaves30Days = workers.filter(w => w.isLeaving && w.leaveDate && new Date(w.leaveDate).getTime() - Date.now() <= 30*86400000 && new Date(w.leaveDate).getTime() - Date.now() > 14*86400000 && w.leaveStatus === 'APPROVED');
  const leftThisMonth = workers.filter(w => w.status === 'INACTIVE' && w.leaveDate && new Date(w.leaveDate).getMonth() === new Date().getMonth());
  const pendingAdvances = advances.filter(a => a.status === 'PENDING');
  const advancesToday = advances.filter(a => a.status === 'APPROVED' && a.date === new Date().toISOString().split('T')[0]);
  const advancesTomorrow = advances.filter(a => a.status === 'APPROVED' && a.date === new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const expiringDocs30 = documents.filter(d => d.status === 'EXPIRING' && new Date(d.expiryDate).getTime() - Date.now() <= 30*86400000 && new Date(d.expiryDate).getTime() - Date.now() > 14*86400000);
  const expiringDocs14 = documents.filter(d => d.status === 'EXPIRING' && new Date(d.expiryDate).getTime() - Date.now() <= 14*86400000);
  const expiredDocs = documents.filter(d => d.status === 'EXPIRED');
  const REQUIRED_DOC_TYPES: Array<'PASSPORT' | 'VISA' | 'INSURANCE' | 'EU_PASS'> = ['PASSPORT', 'VISA', 'INSURANCE', 'EU_PASS'];
  const DOC_LABELS: Record<string, string> = { 'PASSPORT': 'паспорт', 'VISA': 'візу', 'INSURANCE': 'zdravotka', 'EU_PASS': 'EU PASS' };
  const missingDocsList = workers.filter(w => w.status === 'ACTIVE').map(w => {
      const wDocs = documents.filter(d => d.workerId === w.id);
      const wTypes = wDocs.map(d => d.type);
      const missing = REQUIRED_DOC_TYPES.filter(req => !wTypes.includes(req));
      return { worker: w, missing };
  }).filter(item => item.missing.length > 0);
  const missingIban = workers.filter(w => !w.iban && w.status === 'ACTIVE');
  const totalCapacity = housing.reduce((sum, h) => sum + h.capacity, 0);
  const totalOccupied = housing.reduce((sum, h) => sum + h.occupied, 0);
  const housingOccupancy = totalCapacity ? Math.round((totalOccupied / totalCapacity) * 100) : 0;
  const criticalHousing = housing.filter(h => (h.occupied / h.capacity) >= 0.9);
  const missingShifts = workers.filter(w => w.status === 'ACTIVE' && !w.shiftCode);
  const lastMonthPayrolls = payrolls.filter(p => p.status === 'PAID');
  const forecastPayrolls = payrolls.filter(p => p.status === 'FORECAST');
  const totalPaid = lastMonthPayrolls.reduce((sum, p) => sum + p.netPay, 0);
  const totalForecast = forecastPayrolls.reduce((sum, p) => sum + p.netPay, 0);
  const diff = totalForecast - totalPaid;

  const sortedNotes = useMemo(() => {
    let filtered = notes.filter(n => !n.isArchived);
    if (notesFilter === 'MY') filtered = filtered.filter(n => n.type === 'OWNER_SELF');
    if (notesFilter === 'COORD') filtered = filtered.filter(n => n.type === 'COORDINATOR');
    if (notesSearch) filtered = filtered.filter(n => n.content?.toLowerCase().includes(notesSearch.toLowerCase()) || n.title?.toLowerCase().includes(notesSearch.toLowerCase()));
    return filtered.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      const pMap = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      if (pMap[a.priority] !== pMap[b.priority]) return pMap[b.priority] - pMap[a.priority];
      if (a.deadline && !b.deadline) return -1;
      if (!a.deadline && b.deadline) return 1;
      if (a.deadline && b.deadline) return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [notes, notesFilter, notesSearch]);
  const topNotes = sortedNotes.slice(0, 3);

  // --- WORKER COMPUTED DATA ---
  const currentMonth = new Date().toISOString().slice(0, 7);
  const todayStr = new Date().toISOString().split('T')[0];
  const myFactory = factories.find(f => f.id === user.factoryId);
  const myHousing = housing.find(h => h.id === user.housingId);
  const myShifts = shifts.filter(s => s.workerId === user.id && s.date.startsWith(currentMonth));
  const myHoursThisMonth = myShifts.reduce((acc, s) => acc + s.hours, 0);
  const nextShift = shifts.filter(s => s.workerId === user.id && s.date >= todayStr).sort((a,b) => a.date.localeCompare(b.date))[0];
  const myPayroll = payrolls.find(p => p.workerId === user.id && p.month === currentMonth && p.status !== 'FORECAST');
  const myAdvances = advances.filter(a => a.workerId === user.id && a.date.startsWith(currentMonth));
  const myDocs = documents.filter(d => d.workerId === user.id);
  const expiringDocs = myDocs.filter(d => d.status !== 'VALID');
  const myRequests = workerRequests.filter(r => r.workerId === user.id).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const myNotes = workerNotes.filter(n => n.workerId === user.id).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const myChat = chatMessages.filter(m => m.senderId === user.id || m.receiverId === user.id).sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  
  const workerFeed = useMemo(() => {
    const feed: any[] = [];
    notifications.filter(n => n.userId === user.id).forEach(n => feed.push({ ...n, feedType: 'NOTIF', date: n.createdAt }));
    myRequests.forEach(r => feed.push({ ...r, feedType: 'REQ', date: r.createdAt }));
    return feed.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [notifications, myRequests, user.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [myChat, workerTab]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateUser(user.id, { avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleWorkerRequestSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const reqType = requestModalType as any;
    
    if (reqType === 'ADVANCE') {
      requestAdvance(user.id, Number(fd.get('amount')));
      alert('Заявка на аванс відправлена!');
    } else {
      addWorkerRequest({
        workerId: user.id,
        type: reqType,
        dateFrom: fd.get('dateFrom') as string || undefined,
        dateTo: fd.get('dateTo') as string || undefined,
        reason: fd.get('reason') as string || undefined,
        preferredHousing: fd.get('preferredHousing') as string || undefined,
        desiredPosition: fd.get('desiredPosition') as string || undefined,
      });
      alert('Заявка успішно створена та передана координатору.');
    }
    setRequestModalType(null);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    addChatMessage({
      senderId: user.id,
      receiverId: myFactory?.coordinatorIds?.[0] || 'system', // route to first coord
      text: chatInput.trim()
    });
    setChatInput('');
  };

  const renderNotesDrawer = () => {
    if (!isNotesOpen) return null;
    return (
      <div className="fixed inset-0 z-[100] flex justify-end bg-surface-900/50 backdrop-blur-sm" onClick={() => setIsNotesOpen(false)}>
        <div className="w-full max-w-sm bg-white dark:bg-surface-900 h-full shadow-2xl flex flex-col animate-fade-in-up sm:animate-fade-in-right" onClick={e => e.stopPropagation()}>
          <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center shrink-0">
            <h2 className="text-xl font-black uppercase tracking-widest text-surface-900 dark:text-white">Нотатки</h2>
            <button onClick={() => setIsNotesOpen(false)} className="text-surface-400 hover:text-red-500"><IconX /></button>
          </div>
          <div className="p-4 flex gap-2 shrink-0">
             <button onClick={() => setNotesFilter('ALL')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${notesFilter === 'ALL' ? 'bg-brand-100 text-brand-700' : 'bg-surface-100 text-surface-600'}`}>Всі</button>
             <button onClick={() => setNotesFilter('MY')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${notesFilter === 'MY' ? 'bg-brand-100 text-brand-700' : 'bg-surface-100 text-surface-600'}`}>Мої</button>
             <button onClick={() => setNotesFilter('COORD')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${notesFilter === 'COORD' ? 'bg-brand-100 text-brand-700' : 'bg-surface-100 text-surface-600'}`}>Від Коорд.</button>
          </div>
          <div className="px-4 pb-4 shrink-0 border-b border-surface-100 dark:border-surface-800">
            <div className="flex items-center bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2">
              <span className="text-surface-400"><IconSearch /></span>
              <input type="text" placeholder="Пошук..." value={notesSearch} onChange={e => setNotesSearch(e.target.value)} className="bg-transparent border-none outline-none text-sm ml-2 w-full text-surface-900 dark:text-white" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {sortedNotes.map(n => (
              <div key={n.id} className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 p-4 rounded-2xl shadow-sm">
                <div className="flex justify-between mb-2">
                   <span className="text-[10px] font-bold text-amber-800 dark:text-amber-500">{new Date(n.createdAt).toLocaleDateString('uk-UA')}</span>
                   <button onClick={() => deleteNote(n.id)} className="text-amber-400 hover:text-red-500"><IconX /></button>
                </div>
                <p className={`text-sm font-semibold ${n.isDone ? 'line-through text-amber-900/40 dark:text-amber-200/40' : 'text-amber-900 dark:text-amber-100'}`}>{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderDrillDown = () => {
    if (!activeDrill) return null;
    return (
      <div className="fixed inset-0 z-[100] bg-surface-900/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setActiveDrill(null)}>
        <div className="premium-card w-full max-w-3xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh] animate-fade-in-up" onClick={e => e.stopPropagation()}>
          <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center shrink-0">
            <h2 className="text-xl font-black uppercase tracking-widest text-surface-900 dark:text-white">Деталі: {activeDrill.replace('_', ' ')}</h2>
            <button onClick={() => setActiveDrill(null)} className="text-surface-400 hover:text-red-500"><IconX /></button>
          </div>
          <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
            <div className="text-center text-surface-500 font-bold p-8 border-2 border-dashed border-surface-200 dark:border-surface-700 rounded-2xl">
              Деталізований список для {activeDrill}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ----- RENDER WORKER SOCIAL DASHBOARD -----
  if (user.role === 'WORKER') {
    return <WorkerScreen user={user} onNavigate={onNavigate} />;
  }

  // ----- RENDER COORDINATOR DASHBOARD -----
  if (user.role === 'COORDINATOR') {
    // Coordinator Specific Data
    const myFactories = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
    const myFactoryIds = myFactories.map(f => f.id);
    const myWorkers = users.filter(u => u.role === 'WORKER' && u.factoryId && myFactoryIds.includes(u.factoryId));
    const myWorkerIds = myWorkers.map(u => u.id);
    
    // Housing linked to factories or all? Let's show all for now as coords often manage housing independently.
    const myHousingIds = myFactories.flatMap(f => f.assignedHousingIds || []);
    const myHousing = housing.filter(h => myHousingIds.includes(h.id));

    const myIssues = workerRequests.filter(r => myWorkerIds.includes(r.workerId) && r.status === 'PENDING');
    const myNewDocs = documents.filter(d => myWorkerIds.includes(d.workerId) && d.status === 'VALID' && new Date(d.uploadDate || '').getTime() > Date.now() - 3*86400000); // Last 3 days
    const myUnreadMessages = chatMessages.filter(m => {
      const chat = chatGroups.find(c => c.id === m.chatId);
      return chat?.participantIds.includes(user.id) && m.senderId !== user.id && !m.readBy?.includes(user.id);
    });
    
    const myAdvancesToday = advances.filter(a => myWorkerIds.includes(a.workerId) && a.date === new Date().toISOString().split('T')[0]);
    const myAdvancesMonth = advances.filter(a => myWorkerIds.includes(a.workerId) && new Date(a.date).getMonth() === new Date().getMonth());
    const myAdvancesMonthSum = myAdvancesMonth.reduce((sum, a) => sum + a.amount, 0);
    const myAdvancesTodaySum = myAdvancesToday.reduce((sum, a) => sum + a.amount, 0);

    // Coordinator Feed
    const coordinatorFeed = [
        ...myIssues.map(r => ({ ...r, feedType: 'REQ', date: r.createdAt })),
        ...myNewDocs.map(d => ({ ...d, feedType: 'DOC', date: d.uploadDate || '' })),
        ...myUnreadMessages.map(m => ({ ...m, feedType: 'MSG', date: m.createdAt })),
        ...myWorkers.filter(w => new Date(w.joinedAt || '').getTime() > Date.now() - 7*86400000).map(w => ({ ...w, feedType: 'NEW_WORKER', date: w.joinedAt || '' })),
        ...myAdvancesToday.map(a => ({ ...a, feedType: 'ADVANCE', date: a.date }))
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 20);

    return (
      <>
        <div className="space-y-8 pb-12 animate-fade-in-up">
        {/* Header */}
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Кабінет Координатора</h1>
            <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Операційне управління</p>
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-xs font-black uppercase tracking-widest text-surface-400">Сьогодні</div>
            <div className="text-xl font-black text-surface-900 dark:text-white">{new Date().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}</div>
          </div>
        </div>

        <GlobalSearch onNavigate={onNavigate!} />

        {/* 1. STATS GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
           {/* Workers */}
           <div onClick={() => onNavigate?.('WORKERS')} className="premium-card premium-card-hover p-4 sm:p-5 cursor-pointer hover:border-brand-500 transition-all group">
             <div className="flex justify-between items-start mb-2">
               <div className="p-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform"><IconUsers /></div>
               <span className="text-xl sm:text-2xl font-black text-surface-900 dark:text-white">{myWorkers.length}</span>
             </div>
             <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-surface-500">Працівники</div>
           </div>
           
           {/* Factories */}
           <div onClick={() => onNavigate?.('FACTORIES')} className="bg-white dark:bg-surface-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 cursor-pointer hover:border-emerald-500 transition-all group">
             <div className="flex justify-between items-start mb-2">
               <div className="p-2 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl group-hover:scale-110 transition-transform"><IconFactory /></div>
               <span className="text-xl sm:text-2xl font-black text-surface-900 dark:text-white">{myFactories.length}</span>
             </div>
             <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-surface-500">Заводи</div>
           </div>

           {/* Housing */}
           <div onClick={() => onNavigate?.('HOUSING')} className="bg-white dark:bg-surface-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 cursor-pointer hover:border-blue-500 transition-all group">
             <div className="flex justify-between items-start mb-2">
               <div className="p-2 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl group-hover:scale-110 transition-transform"><IconHousing /></div>
               <span className="text-xl sm:text-2xl font-black text-surface-900 dark:text-white">{myHousing.length}</span>
             </div>
             <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-surface-500">Житло</div>
           </div>

           {/* Issues */}
           <div onClick={() => onNavigate?.('REQUESTS')} className="bg-white dark:bg-surface-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 cursor-pointer hover:border-amber-500 transition-all group relative overflow-hidden">
             {myIssues.length > 0 && <div className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full m-2 animate-pulse"></div>}
             <div className="flex justify-between items-start mb-2">
               <div className="p-2 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl group-hover:scale-110 transition-transform"><IconRequests /></div>
               <span className="text-xl sm:text-2xl font-black text-surface-900 dark:text-white">{myIssues.length}</span>
             </div>
             <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-surface-500">Запити</div>
           </div>

           {/* New Docs */}
           <div onClick={() => onNavigate?.('DOCUMENTS')} className="bg-white dark:bg-surface-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 cursor-pointer hover:border-purple-500 transition-all group">
             <div className="flex justify-between items-start mb-2">
               <div className="p-2 bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-xl group-hover:scale-110 transition-transform"><IconDocument /></div>
               <span className="text-xl sm:text-2xl font-black text-surface-900 dark:text-white">{myNewDocs.length}</span>
             </div>
             <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-surface-500">Нові документи</div>
           </div>

           {/* Messages */}
           <div onClick={() => onNavigate?.('CHATS')} className="bg-white dark:bg-surface-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 cursor-pointer hover:border-pink-500 transition-all group">
             <div className="flex justify-between items-start mb-2">
               <div className="p-2 bg-pink-50 dark:bg-pink-500/10 text-pink-600 dark:text-pink-400 rounded-xl group-hover:scale-110 transition-transform"><IconMessage /></div>
               <span className="text-xl sm:text-2xl font-black text-surface-900 dark:text-white">{myUnreadMessages.length}</span>
             </div>
             <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-surface-500">Повідомлення</div>
           </div>

           {/* Advances Today */}
           <div onClick={() => onNavigate?.('ADVANCES')} className="bg-white dark:bg-surface-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 cursor-pointer hover:border-emerald-500 transition-all group">
             <div className="flex justify-between items-start mb-2">
               <div className="p-2 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl group-hover:scale-110 transition-transform"><IconAdvance /></div>
               <span className="text-lg sm:text-xl font-black text-surface-900 dark:text-white">{myAdvancesTodaySum}</span>
             </div>
             <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-surface-500">Аванси (Сьогодні)</div>
           </div>

           {/* Advances Month */}
           <div onClick={() => onNavigate?.('ADVANCES')} className="bg-white dark:bg-surface-900 p-4 sm:p-5 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 cursor-pointer hover:border-emerald-500 transition-all group">
             <div className="flex justify-between items-start mb-2">
               <div className="p-2 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl group-hover:scale-110 transition-transform"><IconPayroll /></div>
               <span className="text-lg sm:text-xl font-black text-surface-900 dark:text-white">{myAdvancesMonthSum}</span>
             </div>
             <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-surface-500">Аванси (Місяць)</div>
           </div>
        </div>

        {/* 2. RECENT EVENTS & CHATS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Events */}
          <div className="lg:col-span-2 premium-card p-4 sm:p-6 flex flex-col h-[400px]">
             <h2 className="text-lg sm:text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest mb-4">Останні події</h2>
             <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
               {coordinatorFeed.map((item: any, i) => (
                 <div key={i} className="p-3 bg-surface-50 dark:bg-surface-800/50 rounded-xl border border-surface-100 dark:border-surface-700 flex items-center gap-3">
                   <div className={`p-2 rounded-lg shrink-0 ${item.feedType === 'REQ' ? 'bg-amber-100 text-amber-600' : item.feedType === 'DOC' ? 'bg-purple-100 text-purple-600' : item.feedType === 'MSG' ? 'bg-pink-100 text-pink-600' : 'bg-emerald-100 text-emerald-600'}`}>
                     {item.feedType === 'REQ' ? <IconX /> : item.feedType === 'DOC' ? <IconDocument /> : item.feedType === 'MSG' ? <IconMessage /> : <IconUsers />}
                   </div>
                   <div className="min-w-0 flex-1">
                     <div className="text-sm font-bold text-surface-900 dark:text-white truncate">
                       {item.feedType === 'REQ' ? `Заявка: ${item.type}` : 
                        item.feedType === 'DOC' ? `Документ: ${item.type}` : 
                        item.feedType === 'MSG' ? 'Нове повідомлення' : 
                        item.feedType === 'NEW_WORKER' ? `Новий працівник: ${item.name}` : 'Подія'}
                     </div>
                     <div className="text-xs text-surface-500">{new Date(item.date).toLocaleString('uk-UA')}</div>
                   </div>
                 </div>
               ))}
               {coordinatorFeed.length === 0 && <div className="text-center text-surface-400 font-bold p-4">Немає нових подій</div>}
             </div>
          </div>

          {/* Chat Center Preview */}
          <div className="bg-gradient-to-br from-brand-600 to-purple-700 rounded-3xl p-4 sm:p-6 shadow-lg text-white flex flex-col justify-between relative overflow-hidden group h-[200px] lg:h-[400px]">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl pointer-events-none group-hover:scale-110 transition-transform"></div>
            <div>
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-widest mb-2 relative z-10">Центр Чатів</h2>
              <p className="text-brand-100 text-xs font-bold relative z-10">Швидкий зв'язок з власником та працівниками</p>
            </div>
            
            <div className="space-y-2 relative z-10 mt-4">
              <button onClick={() => onNavigate?.('CHATS')} className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-md p-3 rounded-xl flex items-center gap-3 transition-colors text-left">
                <div className="bg-white text-brand-600 p-1.5 rounded-lg shrink-0"><IconMessage /></div>
                <span className="font-bold text-sm truncate">Всі чати</span>
              </button>
              <button onClick={() => onNavigate?.('CHATS')} className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-md p-3 rounded-xl flex items-center gap-3 transition-colors text-left">
                <div className="bg-amber-400 text-amber-900 p-1.5 rounded-lg shrink-0"><IconUsers /></div>
                <span className="font-bold text-sm truncate">Власник</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. WORKERS & ISSUES */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
           {/* Workers List */}
           <div className="premium-card p-4 sm:p-6 flex flex-col h-[400px]">
             <div className="flex justify-between items-center mb-4">
               <h2 className="text-lg sm:text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest">Мої Працівники</h2>
               <button onClick={() => onNavigate?.('WORKERS')} className="text-brand-600 dark:text-brand-400 text-xs font-black uppercase tracking-widest hover:underline shrink-0 ml-2">Всі &rarr;</button>
             </div>
             <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
               {myWorkers.slice(0, 10).map(w => (
                 <div key={w.id} className="flex items-center justify-between p-3 bg-surface-50 dark:bg-surface-800/50 rounded-xl border border-surface-100 dark:border-surface-700">
                   <div className="flex items-center gap-3 min-w-0">
                     <div className="w-10 h-10 rounded-full bg-surface-200 dark:bg-surface-700 overflow-hidden shrink-0">
                       {w.avatar ? <img src={w.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-black text-surface-400">{w.name[0]}</div>}
                     </div>
                     <div className="min-w-0">
                       <div className="text-sm font-bold text-surface-900 dark:text-white truncate">{w.name}</div>
                       <div className="text-[10px] text-surface-500 truncate">{w.phone || 'Без телефону'}</div>
                     </div>
                   </div>
                   <div className="flex gap-2 shrink-0 ml-2">
                     <WorkerQuickActions worker={w} onNavigate={onNavigate} />
                   </div>
                 </div>
               ))}
             </div>
           </div>

           {/* Issues / Tasks */}
           <div className="premium-card p-4 sm:p-6 flex flex-col h-[400px]">
             <h2 className="text-lg sm:text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest mb-4">Проблеми / Задачі</h2>
             <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
               {myIssues.map(r => (
                 <div key={r.id} className="p-4 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-xl">
                   <div className="flex justify-between items-start mb-2">
                     <span className="text-xs font-black uppercase tracking-widest text-red-600">{r.type}</span>
                     <span className="text-[10px] font-bold text-surface-400">{new Date(r.createdAt).toLocaleDateString('uk-UA')}</span>
                   </div>
                   <p className="text-sm font-bold text-surface-800 dark:text-surface-200 mb-3">{r.reason || 'Без опису'}</p>
                   <div className="flex gap-2">
                     <button className="flex-1 bg-white dark:bg-surface-800 py-2 rounded-lg text-xs font-black uppercase tracking-widest text-surface-600 shadow-sm border border-surface-200 dark:border-surface-700 hover:bg-surface-50">Профіль</button>
                     <button className="flex-1 bg-red-600 text-white py-2 rounded-lg text-xs font-black uppercase tracking-widest shadow-sm hover:bg-red-700">Вирішити</button>
                   </div>
                 </div>
               ))}
               {myIssues.length === 0 && <div className="text-center text-surface-400 font-bold p-4">Немає активних проблем</div>}
             </div>
           </div>
        </div>

        {/* 3.5 NOTES */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <NotesBlock user={user} />
        </div>

        {/* ADVANCES & PAYROLL FOR COORDINATOR */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* ADVANCES PREMIUM BLOCK */}
          <div className="bg-white/90 dark:bg-surface-900/90 backdrop-blur-xl rounded-3xl shadow-[0_8px_30px_-4px_rgba(0,0,0,0.05)] border border-surface-200/60 dark:border-surface-700/50 p-8 flex flex-col relative overflow-hidden group">
            <div className="absolute right-0 top-0 w-64 h-64 bg-brand-500/5 rounded-bl-full pointer-events-none group-hover:scale-110 transition-transform"></div>
            <div className="flex items-center justify-between mb-8 relative z-10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 rounded-xl shadow-inner"><IconAdvance /></div>
                <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest">Аванси</h2>
              </div>
              <button onClick={() => { setActiveDrill('ADVANCES'); }} className="text-xs font-black text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-4 py-2 rounded-xl border border-brand-100 dark:border-brand-900/50 hover:bg-brand-100 dark:hover:bg-brand-500/20 transition-colors uppercase tracking-widest shadow-sm">Обробка ({pendingAdvances.length}) &rarr;</button>
            </div>
            
            <div className="grid grid-cols-2 gap-4 h-full relative z-10 mb-6">
              <div onClick={() => setActiveDrill('ADVANCES')} className="col-span-2 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/10 rounded-2xl p-6 border border-amber-200 dark:border-amber-900/50 flex items-center justify-between cursor-pointer hover:shadow-md transition-all">
                 <div>
                   <div className="text-[10px] font-black text-amber-800 dark:text-amber-400 uppercase tracking-widest mb-1">Очікують (Pending)</div>
                   <div className="text-5xl font-black text-amber-600 dark:text-amber-500 drop-shadow-sm">{pendingAdvances.length}</div>
                 </div>
                 <div className="w-16 h-16 bg-amber-200/50 dark:bg-amber-800/50 rounded-full flex items-center justify-center text-amber-600 dark:text-amber-400"><IconMore /></div>
              </div>
              <div onClick={() => { onNavigate?.('ADVANCES'); }} className="bg-surface-50 dark:bg-surface-800/50 rounded-2xl p-5 border border-surface-200 dark:border-surface-700 flex flex-col justify-center cursor-pointer hover:shadow-md transition-all">
                 <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400 drop-shadow-sm mb-1">{advancesToday.length}</div>
                 <div className="text-[10px] font-black text-surface-500 uppercase tracking-widest">Видача Сьогодні</div>
              </div>
              <div onClick={() => { onNavigate?.('ADVANCES'); }} className="bg-surface-50 dark:bg-surface-800/50 rounded-2xl p-5 border border-surface-200 dark:border-surface-700 flex flex-col justify-center cursor-pointer hover:shadow-md transition-all">
                 <div className="text-3xl font-black text-surface-700 dark:text-surface-300 drop-shadow-sm mb-1">{advancesTomorrow.length}</div>
                 <div className="text-[10px] font-black text-surface-500 uppercase tracking-widest">Видача Завтра</div>
              </div>
            </div>
            
            {/* Compact List */}
            {pendingAdvances.length > 0 && (
              <div className="pt-4 border-t border-surface-100 dark:border-surface-800 relative z-10 flex flex-col gap-2">
                {pendingAdvances.slice(0,2).map(a => {
                  const w = workers.find(wo => wo.id === a.workerId);
                  return (
                    <div key={a.id} className="flex justify-between items-center text-sm font-bold bg-white dark:bg-surface-800 px-4 py-3 rounded-xl border border-surface-100 dark:border-surface-700 shadow-sm">
                      <span className="text-surface-700 dark:text-surface-300">{w?.name}</span>
                      <span className="text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-2 py-1 rounded">{a.amount} CZK</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* PAYROLL PREMIUM BLOCK */}
          <div className="bg-[conic-gradient(at_bottom_left,_var(--tw-gradient-stops))] from-surface-900 via-brand-950 to-surface-900 rounded-[2rem] shadow-2xl p-8 text-white relative overflow-hidden border border-brand-500/30 flex flex-col">
             <div className="absolute top-0 left-0 w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] opacity-50"></div>
             <div className="absolute -right-32 -bottom-32 opacity-20 pointer-events-none blur-xl mix-blend-screen">
                <div className="w-96 h-96 bg-brand-500 rounded-full"></div>
             </div>
             
             <div className="flex flex-col sm:flex-row sm:items-center justify-between relative z-10 mb-8 gap-4">
               <div>
                 <h2 className="text-2xl font-black uppercase tracking-widest drop-shadow-md">Зарплата</h2>
                 <p className="text-xs text-brand-300 font-bold uppercase tracking-widest mt-1">Фонд Оплати Праці</p>
               </div>
               <button onClick={() => onNavigate?.('PAYROLL')} className="bg-white/10 hover:bg-white/20 border border-white/20 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest backdrop-blur-md transition-all shadow-lg hover:shadow-white/10 w-fit">Відкрити модуль ЗП</button>
             </div>

             <div className="flex-1 flex flex-col gap-6 relative z-10">
                <div className="bg-black/20 p-6 rounded-3xl border border-white/5 backdrop-blur-sm">
                  <div className="text-[10px] font-black uppercase tracking-widest text-brand-200 mb-2 flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-brand-400"></div> Минулий місяць (Факт)</div>
                  <div className="text-4xl font-black tracking-tight drop-shadow-lg">{totalPaid.toLocaleString()}</div>
                </div>
                
                <div className="bg-brand-900/40 p-6 rounded-3xl border border-brand-500/30 backdrop-blur-md relative overflow-hidden shadow-2xl flex-1 flex flex-col justify-center">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/20 blur-3xl rounded-full"></div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-emerald-300 mb-2 flex items-center gap-3 relative z-10">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]"></div>
                    Прогноз на наступний
                  </div>
                  <div className="text-4xl font-black tracking-tight text-emerald-400 drop-shadow-lg relative z-10">{totalForecast.toLocaleString()}</div>
                  
                  <div className="mt-4 bg-black/30 border border-white/10 rounded-2xl p-4 relative z-10">
                    <div className={`text-sm font-black uppercase tracking-widest flex items-center gap-2 mb-1 ${diff >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {diff >= 0 ? '+' : ''}{diff.toLocaleString()} CZK
                    </div>
                    <div className="text-[10px] font-semibold text-brand-200 leading-relaxed opacity-80">
                      Базується на: {workers.filter(w=>w.status==='ACTIVE').length} активних робітників, сер. години, утримання.
                    </div>
                  </div>
                </div>
             </div>
          </div>
        </div>

        {/* 4. QUICK ACTIONS */}
        <div>
          <h2 className="text-lg sm:text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest mb-4">Швидкі дії</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <button onClick={() => onNavigate?.('WORKERS')} className="premium-card premium-card-hover p-3 sm:p-4 flex items-center gap-2 sm:gap-3 hover:border-brand-500 transition-colors text-left group">
              <div className="p-1.5 sm:p-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform shrink-0"><IconUsers /></div>
              <span className="font-bold text-xs sm:text-sm text-surface-700 dark:text-surface-200 leading-tight">Додати працівника</span>
            </button>
            <button onClick={() => onNavigate?.('HOUSING')} className="bg-white dark:bg-surface-900 p-3 sm:p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 flex items-center gap-2 sm:gap-3 hover:border-brand-500 transition-colors text-left group">
              <div className="p-1.5 sm:p-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform shrink-0"><IconHousing /></div>
              <span className="font-bold text-xs sm:text-sm text-surface-700 dark:text-surface-200 leading-tight">Додати житло</span>
            </button>
            <button onClick={() => onNavigate?.('FACTORIES')} className="bg-white dark:bg-surface-900 p-3 sm:p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 flex items-center gap-2 sm:gap-3 hover:border-brand-500 transition-colors text-left group">
              <div className="p-1.5 sm:p-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform shrink-0"><IconFactory /></div>
              <span className="font-bold text-xs sm:text-sm text-surface-700 dark:text-surface-200 leading-tight">Додати завод</span>
            </button>
            <button onClick={() => onNavigate?.('ADVANCES')} className="bg-white dark:bg-surface-900 p-3 sm:p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 flex items-center gap-2 sm:gap-3 hover:border-brand-500 transition-colors text-left group">
              <div className="p-1.5 sm:p-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform shrink-0"><IconAdvance /></div>
              <span className="font-bold text-xs sm:text-sm text-surface-700 dark:text-surface-200 leading-tight">Видати аванс</span>
            </button>
            <button onClick={() => onNavigate?.('PAYROLL')} className="bg-white dark:bg-surface-900 p-3 sm:p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 flex items-center gap-2 sm:gap-3 hover:border-brand-500 transition-colors text-left group">
              <div className="p-1.5 sm:p-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform shrink-0"><IconPayroll /></div>
              <span className="font-bold text-xs sm:text-sm text-surface-700 dark:text-surface-200 leading-tight">Порахувати ЗП</span>
            </button>
            <button onClick={() => onNavigate?.('CHATS')} className="bg-white dark:bg-surface-900 p-3 sm:p-4 rounded-2xl shadow-sm border border-surface-200 dark:border-surface-800 flex items-center gap-2 sm:gap-3 hover:border-brand-500 transition-colors text-left group">
              <div className="p-1.5 sm:p-2 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform shrink-0"><IconMessage /></div>
              <span className="font-bold text-sm text-surface-700 dark:text-surface-200">Відкрити чати</span>
            </button>
          </div>
        </div>
        </div>
      </>
    );
  }

  // --- RENDER OWNER/COORD DASHBOARD (ORIGINAL LOGIC KEPT INTACT) ---
  return (
    <>
      <div className="space-y-8 pb-12">
      <div className="mb-8">
        <h1 className="text-4xl font-black text-surface-900 dark:text-white uppercase tracking-tight">Оперативний Дашборд</h1>
        <p className="text-sm font-bold text-surface-500 dark:text-surface-400 mt-1 uppercase tracking-widest">Головний центр контролю</p>
      </div>

      <GlobalSearch onNavigate={onNavigate!} />

      {/* ROW 0: ШВИДКІ СТАТИСТИКИ (KPI) */}
      {user.role === 'OWNER' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <div onClick={() => onNavigate?.('WORKERS')} className="premium-card bg-gradient-to-br from-brand-600 to-brand-800 rounded-2xl sm:rounded-[2rem] p-6 sm:p-8 shadow-elevated text-white relative overflow-hidden group transition-all cursor-pointer border border-brand-500/30">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl pointer-events-none group-hover:scale-110 transition-transform duration-500"></div>
            <div className="flex flex-col relative z-10 h-full justify-between">
              <div className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-brand-100 mb-3 drop-shadow-sm">Активні працівники</div>
              <div className="text-5xl sm:text-6xl font-black tracking-tight drop-shadow-md">{activeWorkersCount}</div>
            </div>
          </div>

          <div onClick={() => onNavigate?.('WORKERS')} className="premium-card rounded-2xl sm:rounded-[2rem] p-6 sm:p-8 relative overflow-hidden group cursor-pointer">
            <div className="flex flex-col relative z-10 h-full justify-between">
              <div className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-surface-500 dark:text-surface-400 mb-3">Звільнені працівники</div>
              <div className="text-5xl sm:text-6xl font-black tracking-tight text-surface-900 dark:text-white drop-shadow-sm">{inactiveWorkersCount}</div>
            </div>
          </div>

          <div onClick={() => onNavigate?.('FACTORIES')} className="premium-card rounded-2xl sm:rounded-[2rem] p-6 sm:p-8 relative overflow-hidden group cursor-pointer">
            <div className="flex flex-col relative z-10 h-full justify-between">
              <div className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-surface-500 dark:text-surface-400 mb-3">На заводах</div>
              <div className="text-5xl sm:text-6xl font-black tracking-tight text-surface-900 dark:text-white drop-shadow-sm">{workers.filter(w => w.factoryId && w.status === 'ACTIVE').length}</div>
            </div>
          </div>

          <div onClick={() => setActiveDrill('LEAVES_PENDING')} className="premium-card bg-amber-50/50 dark:bg-amber-500/5 rounded-2xl sm:rounded-[2rem] p-6 sm:p-8 border border-amber-200/50 dark:border-amber-500/20 relative overflow-hidden group cursor-pointer">
            <div className="flex flex-col relative z-10 h-full justify-between">
              <div className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-3">Очікують звільнення</div>
              <div className="text-5xl sm:text-6xl font-black tracking-tight text-amber-700 dark:text-amber-300 drop-shadow-sm">{pendingLeaves.length}</div>
            </div>
          </div>
        </div>
      )}

      {/* ШВИДКІ ДІЇ */}
      {user.role === 'OWNER' && (
        <div className="mb-10">
          <h2 className="text-sm font-bold text-surface-500 dark:text-surface-400 uppercase tracking-widest mb-4">Швидкі дії</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button onClick={() => onNavigate?.('WORKERS')} className="premium-card premium-card-hover p-4 sm:p-5 flex items-center gap-3 sm:gap-4 group text-left">
              <div className="p-2 sm:p-2.5 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform"><IconUsers /></div>
              <span className="font-semibold text-sm text-surface-800 dark:text-surface-200 leading-tight">Додати працівника</span>
            </button>
            <button onClick={() => onNavigate?.('HOUSING')} className="premium-card p-4 sm:p-5 flex items-center gap-3 sm:gap-4 group text-left">
              <div className="p-2 sm:p-2.5 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform"><IconHousing /></div>
              <span className="font-semibold text-sm text-surface-800 dark:text-surface-200 leading-tight">Додати житло</span>
            </button>
            <button onClick={() => onNavigate?.('FACTORIES')} className="premium-card p-4 sm:p-5 flex items-center gap-3 sm:gap-4 group text-left">
              <div className="p-2 sm:p-2.5 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform"><IconFactory /></div>
              <span className="font-semibold text-sm text-surface-800 dark:text-surface-200 leading-tight">Додати завод</span>
            </button>
            <button onClick={() => onNavigate?.('CHATS')} className="premium-card p-4 sm:p-5 flex items-center gap-3 sm:gap-4 group text-left">
              <div className="p-2 sm:p-2.5 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:scale-110 transition-transform"><IconMessage /></div>
              <span className="font-semibold text-sm text-surface-800 dark:text-surface-200 leading-tight">Відкрити чати</span>
            </button>
          </div>
        </div>
      )}

      {/* ОСТАННІ ПОДІЇ ТА НОТАТКИ */}
      {user.role === 'OWNER' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          {/* ОСТАННІ ПОДІЇ */}
          <div className="premium-card p-6 sm:p-8 flex flex-col h-[500px]">
            <h2 className="text-sm font-bold text-surface-500 dark:text-surface-400 uppercase tracking-widest mb-6">Останні події</h2>
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
              {workers.slice(-3).reverse().map(w => (
                <div key={`w-${w.id}`} className="p-4 bg-surface-50/50 dark:bg-surface-800/30 rounded-2xl border border-surface-100 dark:border-surface-700/50 flex items-center gap-4 hover:border-surface-200 dark:hover:border-surface-600 transition-colors">
                  <div className="p-2.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl"><IconUsers /></div>
                  <div>
                    <div className="text-[15px] font-semibold text-surface-900 dark:text-white">Новий працівник: {w.name}</div>
                    <div className="text-xs text-surface-500 mt-0.5">{w.joinedAt || 'Нещодавно'}</div>
                  </div>
                </div>
              ))}
              {workerRequests.slice(-3).reverse().map(r => (
                <div key={`r-${r.id}`} className="p-4 bg-surface-50/50 dark:bg-surface-800/30 rounded-2xl border border-surface-100 dark:border-surface-700/50 flex items-center gap-4 hover:border-surface-200 dark:hover:border-surface-600 transition-colors">
                  <div className="p-2.5 bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl"><IconDocument /></div>
                  <div>
                    <div className="text-[15px] font-semibold text-surface-900 dark:text-white">Нова заявка: {r.type}</div>
                    <div className="text-xs text-surface-500 mt-0.5">{new Date(r.createdAt).toLocaleDateString('uk-UA')}</div>
                  </div>
                </div>
              ))}
              {documents.slice(-3).reverse().map(d => (
                <div key={`d-${d.id}`} className="p-4 bg-surface-50/50 dark:bg-surface-800/30 rounded-2xl border border-surface-100 dark:border-surface-700/50 flex items-center gap-4 hover:border-surface-200 dark:hover:border-surface-600 transition-colors">
                  <div className="p-2.5 bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 rounded-xl"><IconDocument /></div>
                  <div>
                    <div className="text-[15px] font-semibold text-surface-900 dark:text-white">Новий документ: {d.type}</div>
                    <div className="text-xs text-surface-500 mt-0.5">{new Date(d.uploadedAt).toLocaleDateString('uk-UA')}</div>
                  </div>
                </div>
              ))}
              {chatMessages.slice(-3).reverse().map(m => (
                <div key={`m-${m.id}`} className="p-4 bg-surface-50/50 dark:bg-surface-800/30 rounded-2xl border border-surface-100 dark:border-surface-700/50 flex items-center gap-4 hover:border-surface-200 dark:hover:border-surface-600 transition-colors">
                  <div className="p-2.5 bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-xl"><IconMessage /></div>
                  <div>
                    <div className="text-[15px] font-semibold text-surface-900 dark:text-white">Нове повідомлення</div>
                    <div className="text-xs text-surface-500 mt-0.5">{new Date(m.createdAt).toLocaleDateString('uk-UA')}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* НОТАТКИ */}
          <NotesBlock user={user} />
        </div>
      )}

      {/* ROW 2: ЗВІЛЬНЕННЯ / ВІДТОКИ (CRITICAL HIGHEST PRIORITY) */}
      <div className="premium-card border-red-200/50 dark:border-red-900/30 p-6 sm:p-10 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-red-500 to-amber-500"></div>
        <div className="flex items-center justify-between mb-8 pl-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl sm:text-2xl font-black text-surface-900 dark:text-white tracking-tight">Звільнення / Відтоки</h2>
            <span className="bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-[11px] font-bold px-2.5 py-1 rounded-md shadow-sm border border-red-100 dark:border-red-900/30">КРИТИЧНО</span>
          </div>
          <button onClick={() => setActiveDrill('LEAVES_PENDING')} className="text-xs font-bold uppercase tracking-widest text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-5 py-2.5 rounded-xl border border-red-100 dark:border-red-900/30 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors shadow-sm">Деталі &rarr;</button>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 sm:gap-6 pl-4">
          <div onClick={() => setActiveDrill('LEAVES_PENDING')} className="bg-red-50/50 dark:bg-red-500/5 border border-red-100 dark:border-red-900/30 rounded-2xl p-5 sm:p-6 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all group relative overflow-hidden">
            {pendingLeaves.length > 0 && <div className="absolute top-0 right-0 w-16 h-16 bg-red-500 blur-3xl opacity-20 group-hover:opacity-40 transition-opacity"></div>}
            <div className="text-4xl sm:text-5xl font-black text-red-600 dark:text-red-400 drop-shadow-sm">{pendingLeaves.length}</div>
            <div className="text-[11px] font-bold text-red-800 dark:text-red-300 uppercase tracking-widest mt-3">Заявки (Pending)</div>
          </div>
          <div onClick={() => setActiveDrill('LEAVES_APPROVED')} className="bg-amber-50/50 dark:bg-amber-500/5 border border-amber-100 dark:border-amber-900/30 rounded-2xl p-5 sm:p-6 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all group">
            <div className="text-3xl sm:text-4xl font-black text-amber-600 dark:text-amber-400 drop-shadow-sm">{leaves7Days.length}</div>
            <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-widest mt-3">План (7 днів)</div>
          </div>
          <div onClick={() => setActiveDrill('LEAVES_APPROVED')} className="bg-surface-50/50 dark:bg-surface-800/30 border border-surface-200/50 dark:border-surface-700/50 rounded-2xl p-5 sm:p-6 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all group">
            <div className="text-3xl sm:text-4xl font-black text-surface-700 dark:text-surface-300 drop-shadow-sm">{leaves14Days.length}</div>
            <div className="text-[11px] font-bold text-surface-500 dark:text-surface-400 uppercase tracking-widest mt-3">План (14 днів)</div>
          </div>
          <div onClick={() => setActiveDrill('LEAVES_APPROVED')} className="bg-surface-50/50 dark:bg-surface-800/30 border border-surface-200/50 dark:border-surface-700/50 rounded-2xl p-5 sm:p-6 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all group">
            <div className="text-3xl sm:text-4xl font-black text-surface-700 dark:text-surface-300 drop-shadow-sm">{leaves30Days.length}</div>
            <div className="text-[11px] font-bold text-surface-500 dark:text-surface-400 uppercase tracking-widest mt-3">План (30 днів)</div>
          </div>
          <div className="bg-surface-100/50 dark:bg-surface-800/50 border border-surface-200/50 dark:border-surface-700/50 rounded-2xl p-5 sm:p-6">
            <div className="text-3xl sm:text-4xl font-black text-surface-400 dark:text-surface-500 drop-shadow-sm">{leftThisMonth.length}</div>
            <div className="text-[11px] font-bold text-surface-500 dark:text-surface-400 uppercase tracking-widest mt-3">Фактично (Міс)</div>
          </div>
        </div>

        {/* Compact List for Leaves */}
        {pendingLeaves.length > 0 && (
          <div className="mt-8 pt-6 border-t border-surface-100 dark:border-surface-800 pl-4">
            <h4 className="text-[11px] font-bold text-surface-400 uppercase tracking-widest mb-4">Останні заявки:</h4>
            <div className="flex flex-col sm:flex-row gap-4">
              {pendingLeaves.slice(0,3).map(w => (
                 <div key={w.id} className="flex-1 bg-surface-50 dark:bg-surface-800 border border-surface-200/50 dark:border-surface-700 rounded-xl p-4 flex justify-between items-center shadow-sm hover:border-surface-300 dark:hover:border-surface-600 transition-colors">
                   <div>
                     <div className="font-semibold text-[15px] text-surface-900 dark:text-white">{w.name}</div>
                     <div className="text-[11px] font-bold text-red-500 uppercase mt-1">{w.leaveDate}</div>
                   </div>
                   <button onClick={() => setActiveDrill('LEAVES_PENDING')} className="text-surface-400 hover:text-brand-600 p-2 hover:bg-surface-100 dark:hover:bg-surface-700 rounded-lg transition-colors"><IconMore /></button>
                 </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ROW 3: АВАНСИ & ДОКУМЕНТИ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* ADVANCES PREMIUM BLOCK */}
        <div className="premium-card p-8 sm:p-10 flex flex-col relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-64 h-64 bg-brand-500/5 rounded-bl-full pointer-events-none group-hover:scale-110 transition-transform"></div>
          <div className="flex items-center justify-between mb-8 relative z-10">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl shadow-sm"><IconAdvance /></div>
              <h2 className="text-xl sm:text-2xl font-black text-surface-900 dark:text-white tracking-tight">Аванси</h2>
            </div>
            <button onClick={() => { setActiveDrill('ADVANCES'); }} className="text-xs font-bold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-5 py-2.5 rounded-xl border border-brand-100 dark:border-brand-900/50 hover:bg-brand-100 dark:hover:bg-brand-500/20 transition-colors uppercase tracking-widest shadow-sm">Обробка ({pendingAdvances.length}) &rarr;</button>
          </div>
          
          <div className="grid grid-cols-2 gap-4 h-full relative z-10 mb-6">
            <div onClick={() => setActiveDrill('ADVANCES')} className="col-span-2 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/10 rounded-2xl p-6 border border-amber-200/50 dark:border-amber-900/30 flex items-center justify-between cursor-pointer hover:shadow-md transition-all">
               <div>
                 <div className="text-[11px] font-bold text-amber-800 dark:text-amber-400 uppercase tracking-widest mb-2">Очікують (Pending)</div>
                 <div className="text-5xl font-black text-amber-600 dark:text-amber-500 drop-shadow-sm">{pendingAdvances.length}</div>
               </div>
               <div className="w-16 h-16 bg-amber-200/50 dark:bg-amber-800/50 rounded-full flex items-center justify-center text-amber-600 dark:text-amber-400"><IconMore /></div>
            </div>
            <div onClick={() => { onNavigate?.('ADVANCES'); }} className="bg-surface-50 dark:bg-surface-800/50 rounded-2xl p-6 border border-surface-200/50 dark:border-surface-700 flex flex-col justify-center cursor-pointer hover:shadow-md transition-all">
               <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400 drop-shadow-sm mb-2">{advancesToday.length}</div>
               <div className="text-[11px] font-bold text-surface-500 uppercase tracking-widest">Видача Сьогодні</div>
            </div>
            <div onClick={() => { onNavigate?.('ADVANCES'); }} className="bg-surface-50 dark:bg-surface-800/50 rounded-2xl p-6 border border-surface-200/50 dark:border-surface-700 flex flex-col justify-center cursor-pointer hover:shadow-md transition-all">
               <div className="text-4xl font-black text-surface-700 dark:text-surface-300 drop-shadow-sm mb-2">{advancesTomorrow.length}</div>
               <div className="text-[11px] font-bold text-surface-500 uppercase tracking-widest">Видача Завтра</div>
            </div>
          </div>
          
          {/* Compact List */}
          {pendingAdvances.length > 0 && (
            <div className="pt-6 border-t border-surface-100 dark:border-surface-800 relative z-10 flex flex-col gap-3">
              {pendingAdvances.slice(0,2).map(a => {
                const w = workers.find(wo => wo.id === a.workerId);
                return (
                  <div key={a.id} className="flex justify-between items-center text-[15px] font-semibold bg-surface-50 dark:bg-surface-800 px-5 py-3.5 rounded-xl border border-surface-200/50 dark:border-surface-700 shadow-sm">
                    <span className="text-surface-800 dark:text-surface-200">{w?.name}</span>
                    <span className="text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-3 py-1.5 rounded-lg text-sm">{a.amount} CZK</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* DOCUMENTS PREMIUM BLOCK */}
        <div className="premium-card p-8 sm:p-10 flex flex-col relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-64 h-64 bg-amber-500/5 rounded-bl-full pointer-events-none group-hover:scale-110 transition-transform"></div>
          <div className="flex items-center justify-between mb-8 relative z-10">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 rounded-xl shadow-sm"><IconDocument /></div>
              <h2 className="text-xl sm:text-2xl font-black text-surface-900 dark:text-white tracking-tight">Документи</h2>
            </div>
            <button onClick={() => setActiveDrill('DOCS')} className="text-xs font-bold text-surface-600 dark:text-surface-400 bg-surface-50 dark:bg-surface-800 px-5 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors uppercase tracking-widest shadow-sm">Перегляд &rarr;</button>
          </div>

          <div className="grid grid-cols-2 gap-4 h-full relative z-10 mb-6">
             <div onClick={() => setActiveDrill('DOCS')} className="col-span-2 bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/10 rounded-2xl p-6 border border-red-200/50 dark:border-red-900/30 flex items-center justify-between cursor-pointer hover:shadow-md transition-all">
               <div>
                 <div className="text-[11px] font-bold text-red-800 dark:text-red-400 uppercase tracking-widest mb-2">Прострочені (УВАГА!)</div>
                 <div className="text-5xl font-black text-red-600 dark:text-red-500 drop-shadow-sm">{expiredDocs.length}</div>
               </div>
               <div className="w-16 h-16 bg-red-200/50 dark:bg-red-800/50 rounded-full flex items-center justify-center text-red-600 dark:text-red-400"><IconMore /></div>
             </div>
             <div onClick={() => setActiveDrill('DOCS')} className="bg-surface-50 dark:bg-surface-800/50 rounded-2xl p-6 border border-surface-200/50 dark:border-surface-700 flex flex-col justify-center cursor-pointer hover:shadow-md transition-all">
               <div className="text-4xl font-black text-amber-600 dark:text-amber-500 drop-shadow-sm mb-2">{expiringDocs14.length}</div>
               <div className="text-[11px] font-bold text-surface-500 uppercase tracking-widest">&lt; 14 Днів</div>
             </div>
             <div onClick={() => setActiveDrill('DOCS')} className="bg-surface-50 dark:bg-surface-800/50 rounded-2xl p-6 border border-surface-200/50 dark:border-surface-700 flex flex-col justify-center cursor-pointer hover:shadow-md transition-all">
               <div className="text-4xl font-black text-surface-700 dark:text-surface-300 drop-shadow-sm mb-2">{expiringDocs30.length}</div>
               <div className="text-[11px] font-bold text-surface-500 uppercase tracking-widest">&lt; 30 Днів</div>
             </div>
          </div>

          {/* Compact List for Expired Docs */}
          {expiredDocs.length > 0 && (
            <div className="pt-6 border-t border-surface-100 dark:border-surface-800 relative z-10 flex flex-col gap-3">
              {expiredDocs.slice(0,2).map(d => {
                const w = workers.find(wo => wo.id === d.workerId);
                return (
                  <div key={d.id} className="flex justify-between items-center text-[15px] font-semibold bg-surface-50 dark:bg-surface-800 px-5 py-3.5 rounded-xl border border-red-100/50 dark:border-red-900/30 shadow-sm">
                    <span className="text-surface-800 dark:text-surface-200">{w?.name}</span>
                    <span className="text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-widest">{d.type}</span>
                  </div>
                )
              })}
            </div>
          )}

          {/* MISSING DOCS LIST */}
          {missingDocsList.length > 0 && (
            <div className="pt-6 border-t border-surface-100 dark:border-surface-800 relative z-10 flex flex-col gap-3 mt-3">
              <h4 className="text-[11px] font-bold text-red-500 dark:text-red-400 uppercase tracking-widest mb-2">Відсутні документи (Активні працівники):</h4>
              {missingDocsList.slice(0,3).map((item, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[15px] font-semibold bg-surface-50 dark:bg-surface-800 px-5 py-3.5 rounded-xl border border-red-100/50 dark:border-red-900/30 shadow-sm">
                  <span className="text-surface-800 dark:text-surface-200">{item.worker.name}</span>
                  <span className="text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-widest sm:text-right">
                    не надіслав {item.missing.map(m => DOC_LABELS[m]).join(', ')}
                  </span>
                </div>
              ))}
              {missingDocsList.length > 3 && (
                <div className="text-[11px] font-bold text-center text-surface-400 uppercase tracking-widest mt-2">
                  + ще {missingDocsList.length - 3} працівників
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ROW 4: ОПЕРАЦІЙНА ДІЯЛЬНІСТЬ (Ops - High Contrast Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         {/* HOUSING */}
         <div onClick={() => onNavigate?.('HOUSING')} className="premium-card p-8 flex flex-col justify-between cursor-pointer hover:-translate-y-1 hover:shadow-lg transition-all group">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-[11px] font-bold text-surface-400 uppercase tracking-widest">Житло (Заповнено)</h3>
              <div className="p-3 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl group-hover:bg-brand-100 transition-colors"><IconHousing /></div>
            </div>
            <div>
              <div className="text-5xl font-black text-surface-900 dark:text-white drop-shadow-sm mb-4">{housingOccupancy}%</div>
              <div className="w-full bg-surface-100 dark:bg-surface-800 rounded-full h-3 overflow-hidden shadow-inner">
                <div className={`h-full rounded-full ${housingOccupancy >= 90 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${housingOccupancy}%` }}></div>
              </div>
              <div className={`text-[10px] font-black uppercase tracking-widest mt-5 p-3 rounded-xl border ${criticalHousing.length > 0 ? 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:border-red-900/50' : 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-900/50'}`}>
                {criticalHousing.length} об'єктів в критичній зоні (&gt;90%)
              </div>
            </div>
         </div>

         {/* BANK ACCOUNTS */}
         <div onClick={() => setActiveDrill('IBAN')} className="premium-card p-8 flex flex-col justify-between cursor-pointer hover:-translate-y-1 hover:shadow-lg transition-all group relative overflow-hidden">
            {missingIban.length > 0 && <div className="absolute top-0 right-0 w-2 h-full bg-red-500"></div>}
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-[11px] font-bold text-surface-400 uppercase tracking-widest leading-tight">Без банківських<br/>реквізитів (IBAN)</h3>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-6xl font-black text-surface-900 dark:text-white drop-shadow-sm">{missingIban.length}</span>
              <span className="text-xs font-bold text-surface-500 uppercase tracking-widest mt-1">Осіб</span>
            </div>
            {missingIban.length > 0 && (
              <div className="mt-5 text-[10px] font-black text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-900/50 px-3 py-2 rounded-xl uppercase tracking-widest shadow-sm">Блокує виплату ЗП!</div>
            )}
         </div>

         {/* SHIFTS */}
         <div onClick={() => onNavigate?.('SHIFTS')} className="premium-card p-8 flex flex-col justify-between cursor-pointer hover:-translate-y-1 hover:shadow-lg transition-all group relative overflow-hidden">
            {missingShifts.length > 0 && <div className="absolute top-0 right-0 w-2 h-full bg-amber-400"></div>}
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-[11px] font-bold text-surface-400 uppercase tracking-widest leading-tight">Без графіка<br/>змін</h3>
              <div className="p-3 bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 rounded-xl group-hover:bg-surface-200 transition-colors"><IconCalendar /></div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-6xl font-black text-surface-900 dark:text-white drop-shadow-sm">{missingShifts.length}</span>
              <span className="text-xs font-bold text-surface-500 uppercase tracking-widest mt-1">Осіб</span>
            </div>
            <div className="mt-5 text-[10px] font-black text-amber-700 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-900/50 px-3 py-2 rounded-xl uppercase tracking-widest shadow-sm">Потребує планування</div>
         </div>
      </div>

      {/* ROW 5: ЗАРПЛАТА & ФОНД (Full width PREMIUM visual block) */}
      <div className="bg-[conic-gradient(at_bottom_left,_var(--tw-gradient-stops))] from-surface-900 via-brand-950 to-surface-900 rounded-[2rem] shadow-2xl p-8 sm:p-12 text-white relative overflow-hidden border border-brand-500/30">
         <div className="absolute top-0 left-0 w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] opacity-50"></div>
         <div className="absolute -right-32 -bottom-32 opacity-20 pointer-events-none blur-xl mix-blend-screen">
            <div className="w-96 h-96 bg-brand-500 rounded-full"></div>
         </div>
         
         <div className="flex flex-col sm:flex-row sm:items-center justify-between relative z-10 mb-12 gap-6">
           <div>
             <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-widest drop-shadow-md">Фонд Оплати Праці</h2>
             <p className="text-sm text-brand-300 font-bold uppercase tracking-widest mt-3">CZK • Автоматичний розрахунок</p>
           </div>
           <button onClick={() => onNavigate?.('PAYROLL')} className="bg-white/10 hover:bg-white/20 border border-white/20 px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest backdrop-blur-md transition-all shadow-lg hover:shadow-white/10 w-fit">Відкрити модуль ЗП</button>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 relative z-10">
            <div className="bg-black/20 p-8 sm:p-10 rounded-3xl border border-white/5 backdrop-blur-sm">
              <div className="text-xs font-black uppercase tracking-widest text-brand-200 mb-6 flex items-center gap-3"><div className="w-2 h-2 rounded-full bg-brand-400"></div> Минулий місяць (Факт)</div>
              <div className="text-5xl sm:text-7xl font-black tracking-tight drop-shadow-lg">{totalPaid.toLocaleString()}</div>
            </div>
            
            <div className="bg-brand-900/40 p-8 sm:p-10 rounded-3xl border border-brand-500/30 backdrop-blur-md relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/20 blur-3xl rounded-full"></div>
              <div className="text-xs font-black uppercase tracking-widest text-emerald-300 mb-6 flex items-center gap-3 relative z-10">
                <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]"></div>
                Прогноз на наступний
                <span className="bg-emerald-500/20 border border-emerald-500/50 text-emerald-200 text-[9px] px-2 py-1 rounded-md tracking-widest shadow-inner">AI MODEL</span>
              </div>
              <div className="text-5xl sm:text-7xl font-black tracking-tight text-emerald-400 drop-shadow-lg relative z-10">{totalForecast.toLocaleString()}</div>
              
              <div className="mt-8 bg-black/30 border border-white/10 rounded-2xl p-6 relative z-10">
                <div className={`text-lg sm:text-xl font-black uppercase tracking-widest flex items-center gap-2 mb-3 ${diff >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {diff >= 0 ? '+' : ''}{diff.toLocaleString()} CZK
                </div>
                <div className="text-sm font-semibold text-brand-200 leading-relaxed opacity-80">
                  Базується на: {workers.filter(w=>w.status==='ACTIVE').length} активних робітників, сер. години, утримання (аванси: {pendingAdvances.reduce((s,a)=>s+a.amount,0)}, житло: {workers.filter(w=>w.housingId).length * 5000}). Враховано {leaves7Days.length + leaves14Days.length + leaves30Days.length} зв.
                </div>
              </div>
            </div>
         </div>
      </div>
      </div>

      {renderNotesDrawer()}
      {renderDrillDown()}
    </>
  );
};

export default Dashboard;