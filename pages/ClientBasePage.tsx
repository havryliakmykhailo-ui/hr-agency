import React, { useState, useMemo } from 'react';
import { User } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconSearch, IconX, IconPhone, IconCalendar, IconFactory, IconEye, IconDocument } from '../components/Icons';

type CRMStatus = 'ACTIVE' | 'INACTIVE' | 'BLACKLIST';

interface CRMRecord {
  id: string;
  name: string;
  phone: string;
  dob: string;
  avatar: string | undefined;
  status: CRMStatus;
  lastFactory: string;
  joinDate: string;
  leaveDate: string;
  reason: string;
  docs: any[];
  payrolls: any[];
  advances: any[];
}

const getStatusStyles = (status: CRMStatus) => {
  switch(status) {
    case 'ACTIVE': return 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-900/50';
    case 'INACTIVE': return 'bg-surface-100 text-surface-500 border-surface-200 dark:bg-surface-800 dark:border-surface-700 dark:text-surface-400';
    case 'BLACKLIST': return 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:border-red-900/50';
  }
};

const getStatusLabel = (status: CRMStatus) => {
  switch(status) {
    case 'ACTIVE': return 'Працює';
    case 'INACTIVE': return 'Звільнений';
    case 'BLACKLIST': return 'Чорний список';
  }
};

const CRMFlipCard: React.FC<{ record: CRMRecord }> = ({ record }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [touchStartPos, setTouchStartPos] = useState<{x: number, y: number} | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartPos({ x: e.targetTouches[0].clientX, y: e.targetTouches[0].clientY });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartPos) return;
    const diffX = touchStartPos.x - e.changedTouches[0].clientX;
    const diffY = touchStartPos.y - e.changedTouches[0].clientY;
    if (Math.abs(diffY) > Math.abs(diffX) || Math.abs(diffY) > 30) return;
    if (diffX > 50 && !isFlipped) setIsFlipped(true); 
    if (diffX < -50 && isFlipped) setIsFlipped(false); 
    setTouchStartPos(null);
  };

  const flipToBack = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a, .no-flip')) return;
    setIsFlipped(true);
  };

  return (
    <div 
      style={{ perspective: '1500px' }} 
      className="w-full h-[520px] relative z-10 group"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div 
        style={{ 
          transformStyle: 'preserve-3d', 
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)', 
          transition: 'transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1)' 
        }} 
        className="w-full h-full relative"
      >
        {/* ======================= FRONT SIDE ======================= */}
        <div 
          style={{ 
            backfaceVisibility: 'hidden',
            zIndex: isFlipped ? 1 : 2, 
            pointerEvents: isFlipped ? 'none' : 'auto' 
          }} 
          className="absolute inset-0 w-full h-full premium-card flex flex-col overflow-hidden cursor-pointer hover:shadow-xl transition-shadow"
          onClick={flipToBack}
        >
          {/* Header */}
          <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-start bg-surface-50/50 dark:bg-surface-800/50 shrink-0">
             <div className="flex items-center gap-4">
                {record.avatar ? (
                  <img src={record.avatar} alt="avatar" className="w-14 h-14 rounded-2xl object-cover shadow-sm ring-1 ring-surface-200 dark:ring-surface-700" />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-surface-200 dark:bg-surface-800 text-surface-500 font-black flex items-center justify-center text-xl shadow-inner">
                    {record.name.charAt(0)}
                  </div>
                )}
                <div className="overflow-hidden pr-2">
                   <div className="font-extrabold text-lg text-surface-900 dark:text-white leading-tight truncate">{record.name}</div>
                   <div className="text-xs font-bold text-surface-500 dark:text-surface-400 mt-1 truncate">{record.phone || 'Немає телефону'}</div>
                </div>
             </div>
             <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider border shadow-sm shrink-0 ${getStatusStyles(record.status)}`}>
               {getStatusLabel(record.status)}
             </span>
          </div>

          {/* Body */}
          <div className="flex-1 p-6 flex flex-col space-y-4 overflow-y-auto custom-scrollbar overscroll-contain">
             <div className="flex gap-4 shrink-0 items-center">
               <div className="w-10 h-10 rounded-xl bg-surface-100 dark:bg-surface-800 text-surface-500 flex items-center justify-center shrink-0">
                 <IconCalendar />
               </div>
               <div>
                 <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-0.5">Дата народження</div>
                 <div className="text-sm font-bold text-surface-900 dark:text-white">{record.dob || '---'}</div>
               </div>
             </div>

             <div className="flex gap-4 shrink-0 items-center">
               <div className="w-10 h-10 rounded-xl bg-surface-100 dark:bg-surface-800 text-surface-500 flex items-center justify-center shrink-0">
                 <IconFactory />
               </div>
               <div className="overflow-hidden">
                 <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-0.5">Останній завод</div>
                 <div className="text-sm font-bold text-surface-900 dark:text-white truncate">{record.lastFactory}</div>
               </div>
             </div>

             <div className="flex gap-4 shrink-0 items-center">
               <div className="w-10 h-10 rounded-xl bg-surface-100 dark:bg-surface-800 text-surface-500 flex items-center justify-center shrink-0">
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
               </div>
               <div>
                 <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-0.5">Дата останньої роботи</div>
                 <div className="text-sm font-bold text-surface-900 dark:text-white">{record.leaveDate || '---'}</div>
               </div>
             </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-surface-100 dark:border-surface-800 flex gap-3 shrink-0 no-flip bg-surface-50 dark:bg-surface-900/50">
             <button onClick={(e) => { e.stopPropagation(); setIsFlipped(true); }} className="flex-1 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-sm hover:border-brand-400 transition-colors">
               Переглянути
             </button>
             <button onClick={(e) => { e.stopPropagation(); setIsFlipped(true); }} className="flex-1 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 py-3 rounded-xl font-black text-xs uppercase tracking-widest shadow-sm border border-brand-200 dark:border-brand-500/30 hover:bg-brand-100 dark:hover:bg-brand-500/20 transition-colors">
               Історія
             </button>
          </div>
          
          <div className="absolute bottom-2 left-1/2 -transurface-x-1/2 text-[8px] font-black uppercase tracking-widest text-surface-300 dark:text-surface-600 flex items-center gap-1 pointer-events-none">
            <svg className="w-3 h-3 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
            Деталі на звороті
          </div>
        </div>

        {/* ======================= BACK SIDE ======================= */}
        <div 
          style={{ 
            backfaceVisibility: 'hidden', 
            transform: 'rotateY(180deg)',
            zIndex: isFlipped ? 2 : 1, 
            pointerEvents: isFlipped ? 'auto' : 'none' 
          }} 
          className="absolute inset-0 w-full h-full bg-surface-50 dark:bg-surface-950 rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.1)] border border-surface-300 dark:border-surface-700 flex flex-col overflow-hidden"
        >
          {/* Back Header */}
          <div className="p-4 border-b border-surface-200/50 dark:border-surface-800/50 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl flex justify-between items-center shrink-0 relative z-10">
             <div className="flex items-center gap-3">
               <button 
                 type="button"
                 onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsFlipped(false); }} 
                 className="p-2 bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 rounded-xl hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors"
               >
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
               </button>
               <div>
                 <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-xs truncate max-w-[150px]">Деталі Клієнта</h3>
                 <p className="text-[10px] font-bold text-surface-500 mt-0.5 truncate max-w-[150px]">{record.name}</p>
               </div>
             </div>
             <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider border shadow-sm shrink-0 ${getStatusStyles(record.status)}`}>
               {getStatusLabel(record.status)}
             </span>
          </div>

          {/* Details Scroll Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar overscroll-contain">
             
             {/* Section 1: Basic Info */}
             <div className="space-y-3">
               <h4 className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-2">Основна інформація</h4>
               <div className="premium-card p-4 grid grid-cols-2 gap-y-4 gap-x-2">
                 <div>
                   <div className="text-[9px] font-bold text-surface-400 uppercase tracking-widest mb-1">ПІБ</div>
                   <div className="text-xs font-black text-surface-800 dark:text-surface-200 leading-tight">{record.name}</div>
                 </div>
                 <div>
                   <div className="text-[9px] font-bold text-surface-400 uppercase tracking-widest mb-1">Телефон</div>
                   <div className="text-xs font-black text-surface-800 dark:text-surface-200">{record.phone || '---'}</div>
                 </div>
                 <div>
                   <div className="text-[9px] font-bold text-surface-400 uppercase tracking-widest mb-1">Дата народження</div>
                   <div className="text-xs font-black text-surface-800 dark:text-surface-200">{record.dob || '---'}</div>
                 </div>
                 <div>
                   <div className="text-[9px] font-bold text-surface-400 uppercase tracking-widest mb-1">Початок роботи</div>
                   <div className="text-xs font-black text-surface-800 dark:text-surface-200">{record.joinDate || '---'}</div>
                 </div>
               </div>
               {record.reason && (
                 <div className="bg-red-50 dark:bg-red-500/10 p-4 rounded-2xl shadow-sm border border-red-200 dark:border-red-900/50 mt-2">
                    <div className="text-[9px] font-bold text-red-500 uppercase tracking-widest mb-1">Причина (ЧС / Звільнення)</div>
                    <div className="text-xs font-black text-red-700 dark:text-red-400">{record.reason}</div>
                 </div>
               )}
             </div>

             {/* Section 2: Docs */}
             <div className="space-y-3 border-t border-surface-200 dark:border-surface-800 pt-5">
               <h4 className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-2 flex items-center gap-1.5"><IconDocument /> Документи</h4>
               <div className="flex flex-col gap-2">
                 {record.docs.map((d, i) => (
                   <div key={i} className="bg-surface-100 dark:bg-surface-800 px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 flex justify-between items-center">
                     <span className="text-[10px] font-bold uppercase tracking-widest text-surface-500">{d.type}</span>
                     <span className="text-xs font-black text-surface-700 dark:text-surface-300 font-mono">{d.number || '---'}</span>
                   </div>
                 ))}
                 {record.docs.length === 0 && <div className="text-[10px] text-surface-400 italic font-bold">Документи відсутні</div>}
               </div>
             </div>

             {/* Section 3: Factory History */}
             <div className="space-y-3 border-t border-surface-200 dark:border-surface-800 pt-5">
               <h4 className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-2 flex items-center gap-1.5"><IconFactory /> Історія Заводів</h4>
               <div className="bg-white dark:bg-surface-900 p-4 rounded-xl border border-surface-200 dark:border-surface-800 shadow-sm border-l-4 border-l-brand-500">
                 <div className="font-bold text-sm text-surface-900 dark:text-white">{record.lastFactory}</div>
                 <div className="text-[10px] font-bold text-surface-500 mt-1 uppercase tracking-widest">
                   {record.joinDate} — {record.leaveDate}
                 </div>
               </div>
             </div>

             {/* Section 4: Payrolls */}
             <div className="space-y-3 border-t border-surface-200 dark:border-surface-800 pt-5">
               <h4 className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-2">Історія Зарплат</h4>
               <div className="space-y-2">
                 {record.payrolls.map((p, i) => (
                   <div key={i} className="bg-white dark:bg-surface-900 px-4 py-3 rounded-xl border border-surface-200 dark:border-surface-800 flex justify-between items-center shadow-sm">
                     <span className="font-bold text-xs text-surface-700 dark:text-surface-300 uppercase tracking-widest">{p.month}</span>
                     <span className="font-black text-emerald-600 dark:text-emerald-400">{p.netPay} CZK</span>
                   </div>
                 ))}
                 {record.payrolls.length === 0 && <div className="text-[10px] text-surface-400 italic font-bold">Немає записів про зарплату</div>}
               </div>
             </div>

             {/* Section 5: Advances */}
             <div className="space-y-3 border-t border-surface-200 dark:border-surface-800 pt-5 pb-4">
               <h4 className="text-[10px] font-black text-surface-400 uppercase tracking-widest mb-2">Історія Авансів</h4>
               <div className="space-y-2">
                 {record.advances.map((a, i) => (
                   <div key={i} className="bg-white dark:bg-surface-900 px-4 py-3 rounded-xl border border-surface-200 dark:border-surface-800 flex justify-between items-center shadow-sm">
                     <span className="font-bold text-xs text-surface-700 dark:text-surface-300">{a.date}</span>
                     <span className="font-black text-amber-600 dark:text-amber-500">{a.amount} CZK</span>
                   </div>
                 ))}
                 {record.advances.length === 0 && <div className="text-[10px] text-surface-400 italic font-bold">Немає записів про аванси</div>}
               </div>
             </div>

          </div>
        </div>
      </div>
    </div>
  );
};

const ClientBasePage: React.FC<{ user: User }> = ({ user }) => {
  const { users, blacklist, factories, documents, payrolls, advances } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'BLACKLIST'>('ALL');

  const crmData = useMemo(() => {
    const records: CRMRecord[] = [];
    const processedNames = new Set<string>();

    // 1. Process all workers
    users.filter(u => u.role === 'WORKER').forEach(w => {
        const blEntry = blacklist.find(b => b.name?.toLowerCase() === w.name?.toLowerCase());
        const status: CRMStatus = blEntry ? 'BLACKLIST' : (w.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE');
        const factory = factories.find(f => f.id === w.factoryId);
        
        records.push({
            id: w.id,
            name: w.name,
            phone: w.phone || blEntry?.phone || '',
            dob: w.dob || blEntry?.dob || '',
            avatar: w.avatar,
            status,
            lastFactory: factory?.name || blEntry?.lastFactory || 'Невідомо',
            joinDate: w.joinedAt || '---',
            leaveDate: w.leaveDate || blEntry?.date || (status === 'ACTIVE' ? 'Теперішній час' : '---'),
            reason: blEntry?.reason || w.leaveReason || '',
            docs: documents.filter(d => d.workerId === w.id),
            payrolls: payrolls.filter(p => p.workerId === w.id && p.status === 'PAID'),
            advances: advances.filter(a => a.workerId === w.id && (a.status === 'PAID' || a.status === 'APPROVED'))
        });
        if (w.name) processedNames.add(w.name.toLowerCase());
    });

    // 2. Process blacklist entries not in users
    blacklist.forEach(b => {
        if (!b.name || !processedNames.has(b.name.toLowerCase())) {
            records.push({
                id: b.id,
                name: b.name,
                phone: b.phone || '',
                dob: b.dob || '',
                avatar: undefined,
                status: 'BLACKLIST',
                lastFactory: b.lastFactory || 'Невідомо',
                joinDate: '---',
                leaveDate: b.date || '---',
                reason: b.reason,
                docs: b.docNumber ? [{type: 'Документ', number: b.docNumber}] : [],
                payrolls: [],
                advances: []
            });
        }
    });

    return records.sort((a, b) => a.name.localeCompare(b.name));
  }, [users, blacklist, factories, documents, payrolls, advances]);

  const filteredCRM = crmData.filter(r => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchName = r.name?.toLowerCase().includes(term);
      const matchPhone = r.phone?.toLowerCase().includes(term);
      const matchDoc = r.docs.some(d => d.number && d.number.toLowerCase().includes(term));
      if (!matchName && !matchPhone && !matchDoc) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in-up pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase">База клієнтів</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">Глобальний реєстр усіх працівників</p>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col xl:flex-row gap-4">
         <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full xl:w-80 shadow-sm focus-within:ring-2 focus-within:ring-brand-500 transition-all shrink-0">
           <span className="text-surface-400"><IconSearch /></span>
           <input
             type="text"
             placeholder="Ім'я, Телефон або Документ..."
             className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200 placeholder-surface-400"
             value={searchTerm}
             onChange={e => setSearchTerm(e.target.value)}
           />
         </div>
         
         <div className="flex bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl p-1 shadow-sm w-full xl:w-auto overflow-x-auto">
            <button onClick={() => setStatusFilter('ALL')} className={`flex-1 xl:flex-none px-4 py-2.5 text-xs font-black uppercase tracking-widest rounded-lg transition-colors whitespace-nowrap ${statusFilter === 'ALL' ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}>Всі</button>
            <button onClick={() => setStatusFilter('ACTIVE')} className={`flex-1 xl:flex-none px-4 py-2.5 text-xs font-black uppercase tracking-widest rounded-lg transition-colors whitespace-nowrap ${statusFilter === 'ACTIVE' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}>Працюють</button>
            <button onClick={() => setStatusFilter('INACTIVE')} className={`flex-1 xl:flex-none px-4 py-2.5 text-xs font-black uppercase tracking-widest rounded-lg transition-colors whitespace-nowrap ${statusFilter === 'INACTIVE' ? 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 shadow-sm' : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}>Звільнені</button>
            <button onClick={() => setStatusFilter('BLACKLIST')} className={`flex-1 xl:flex-none px-4 py-2.5 text-xs font-black uppercase tracking-widest rounded-lg transition-colors whitespace-nowrap ${statusFilter === 'BLACKLIST' ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 shadow-sm' : 'text-surface-500 hover:bg-surface-50 dark:hover:bg-surface-800'}`}>Чорний список</button>
         </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCRM.map(record => (
           <CRMFlipCard key={record.id} record={record} />
        ))}
        {filteredCRM.length === 0 && (
           <div className="col-span-full p-16 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem] bg-white/50 dark:bg-surface-900/50 mt-4">
              <p className="text-surface-500 dark:text-surface-400 font-bold text-lg uppercase tracking-widest">Клієнтів не знайдено</p>
           </div>
        )}
      </div>

    </div>
  );
};

export default ClientBasePage;
