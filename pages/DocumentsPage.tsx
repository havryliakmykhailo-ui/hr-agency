import React, { useState, useEffect } from 'react';
import { User, WorkerDocument } from '../types';
import { useStore } from '../contexts/StoreContext';
import { IconSearch, IconDocument, IconEye, IconX, IconCreditCard } from '../components/Icons';
import { geminiOcr } from '../utils/ocrClient';
import { ConfirmationModal } from '../components/ConfirmationModal';

const docTypeLabels: Record<string, string> = {
  'PASSPORT': 'Паспорт',
  'VISA': 'Віза / ВНЖ',
  'INSURANCE': 'Zdravotka',
  'EU_PASS': 'EU PASS'
};

const DigitalDocCard: React.FC<{ doc: WorkerDocument, user: User }> = ({ doc, user }) => {
  const getGradient = (type: string) => {
    switch (type) {
      case 'PASSPORT': return 'from-blue-600 to-brand-800';
      case 'VISA': return 'from-emerald-500 to-teal-700';
      case 'INSURANCE': return 'from-pink-500 to-rose-700';
      case 'EU_PASS': return 'from-amber-500 to-orange-600';
      default: return 'from-surface-600 to-surface-800';
    }
  };

  const getStatusColor = (status: string) => {
    if (status === 'VALID') return 'bg-emerald-500 text-white';
    if (status === 'EXPIRING') return 'bg-amber-400 text-amber-950';
    return 'bg-red-500 text-white';
  };

  return (
    <div className={`relative w-full h-[220px] rounded-3xl shadow-2xl p-6 text-white overflow-hidden bg-gradient-to-br ${getGradient(doc.type)} border border-white/20 hover:scale-[1.02] transition-transform`}>
      <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl -mr-12 -mt-12 pointer-events-none"></div>
      
      {/* Type BG Watermark */}
      <div className="absolute right-[-20px] bottom-[-20px] text-white/5 font-black text-8xl pointer-events-none uppercase">
        {doc.type.slice(0,4)}
      </div>

      <div className="relative z-10 flex flex-col h-full justify-between">
        <div className="flex justify-between items-start">
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-white/70 mb-0.5">Документ</div>
            <div className="text-xl font-black drop-shadow-md">{docTypeLabels[doc.type] || doc.type}</div>
          </div>
          <div className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-widest shadow-sm ${getStatusColor(doc.status)}`}>
            {doc.status === 'VALID' ? 'Дійсний' : doc.status === 'EXPIRING' ? 'Закінчується' : 'Прострочено'}
          </div>
        </div>

        <div>
          <div className="font-mono text-2xl tracking-widest mb-1 drop-shadow-md">{doc.number || '------------'}</div>
          <div className="text-[10px] font-black uppercase tracking-widest text-white/70">{user.name}</div>
        </div>

        <div className="flex justify-between items-end border-t border-white/20 pt-3 mt-2">
          <div>
            <div className="text-[8px] font-black uppercase tracking-widest text-white/60 mb-0.5">Дата нар.</div>
            <div className="text-xs font-bold">{user.dob || '---'}</div>
          </div>
          <div className="text-right">
            <div className="text-[8px] font-black uppercase tracking-widest text-white/60 mb-0.5">Дійсний до</div>
            <div className={`text-sm font-black ${doc.status === 'EXPIRED' ? 'text-red-300' : ''}`}>{doc.expiryDate}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DocumentsPage: React.FC<{ user: User }> = ({ user }) => {
  const { documents, users, factories, addDocument, updateDocument, deleteDocument } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'PHOTO' | 'DIGITAL'>('DIGITAL');
  const [factoryFilterId, setFactoryFilterId] = useState<string>('ALL');
  
  // Image Viewer State
  const [viewingDoc, setViewingDoc] = useState<WorkerDocument | null>(null);
  const [zoom, setZoom] = useState(1);
  const [docToDelete, setDocToDelete] = useState<WorkerDocument | null>(null);

  // Worker Upload State
  const [showUpload, setShowUpload] = useState(false);
  const [uploadType, setUploadType] = useState('PASSPORT');
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const baseDocs = React.useMemo(() => {
    if (user.role === 'WORKER') {
        return documents.filter(d => d.workerId === user.id);
    }
    if (user.role === 'COORDINATOR') {
        const myFactories = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
        const myFactoryIds = myFactories.map(f => f.id);
        const myWorkerIds = users.filter(u => u.role === 'WORKER' && myFactoryIds.includes(u.factoryId || '')).map(u => u.id);
        const scoped = documents.filter(d => myWorkerIds.includes(d.workerId));
        if (factoryFilterId === 'ALL') return scoped;
        const allowedWorkerIds = users.filter(u => u.role === 'WORKER' && u.factoryId === factoryFilterId).map(u => u.id);
        return scoped.filter(d => allowedWorkerIds.includes(d.workerId));
    }
    // OWNER: optional factory scope
    if (factoryFilterId === 'ALL') return documents;
    const workerIds = users.filter(u => u.role === 'WORKER' && u.factoryId === factoryFilterId).map(u => u.id);
    return documents.filter(d => workerIds.includes(d.workerId));
  }, [documents, user, factories, users, factoryFilterId]);

  const mappedDocs = baseDocs.map(d => ({
    ...d,
    workerName: users.find(u => u.id === d.workerId)?.name || 'Unknown'
  })).filter(d => d.workerName?.toLowerCase().includes(searchTerm.toLowerCase()));

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#documents-')) {
        const id = hash.replace('#documents-', '');
        const worker = users.find(u => u.id === id);
        if (worker) {
          setSearchTerm(worker.name);
        }
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };
    
    window.addEventListener('hashchange', handleHash);
    handleHash();
    return () => window.removeEventListener('hashchange', handleHash);
  }, [users]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (viewingDoc || showUpload) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [viewingDoc, showUpload]);

  const handleOpenDoc = (doc: WorkerDocument) => {
    setViewingDoc(doc);
    setZoom(1);
  };

  const handleZoomIn = () => setZoom(z => Math.min(z + 0.5, 3));
  const handleZoomOut = () => setZoom(z => Math.max(z - 0.5, 0.5));
  const handleClose = () => {
    setViewingDoc(null);
    setZoom(1);
  };

  const confirmDelete = async () => {
    if (!docToDelete) return;
    try {
      await deleteDocument(docToDelete.id);
      if (viewingDoc?.id === docToDelete.id) {
        setViewingDoc(null);
        setZoom(1);
      }
    } finally {
      setDocToDelete(null);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;
    
    (async () => {
      try {
        const runId = `doc_${user.id}_${Date.now()}`;

        const parsed = await geminiOcr<{
          docType?: string | null;
          number?: string | null;
          expiryDate?: string | null;
          birthDate?: string | null;
          fullName?: string | null;
          missingFields?: string[];
        }>({
          mode: 'document',
          file: uploadFile,
          runId,
          prompt:
            `Document type is ${uploadType}. Extract: number, expiryDate, birthDate, fullName. Return JSON only; no invented values.`,
        });

        await addDocument({
          workerId: user.id,
          type: uploadType as any,
          imageFile: uploadFile,
          number: parsed?.number || undefined,
          expiryDate: parsed?.expiryDate || undefined,
          extractedFieldsJson: JSON.stringify(parsed || {}),
        } as any);

        setShowUpload(false);
        setUploadFile(null);
        alert(
          parsed?.missingFields?.length
            ? `Документ завантажено. OCR частково неповний: ${parsed.missingFields.join(', ')}`
            : 'Документ успішно завантажено і розпізнано (OCR).'
        );
      } catch (err: any) {
        console.error('OCR upload failed:', err);
        // Fallback: keep upload but without extracted fields
        await addDocument({
          workerId: user.id,
          type: uploadType as any,
          imageFile: uploadFile,
        } as any);
        setShowUpload(false);
        setUploadFile(null);
        const msg = err instanceof Error ? err.message : String(err || 'Unknown error');
        alert(`Документ завантажено, але OCR не спрацював.\n\n${msg}`);
      }
    })();
  };

  const handleStatusChange = (status: 'APPROVED' | 'REJECTED' | 'NEEDS_FIX') => {
    if (!viewingDoc) return;
    updateDocument(viewingDoc.id, { status });
    setViewingDoc(prev => prev ? { ...prev, status } : null);
  };

  const handleDownload = async () => {
    if (!viewingDoc || !viewingDoc.imageUrl) return;

    const worker = users.find(u => u.id === viewingDoc.workerId);
    const workerName = worker?.name.replace(/\s+/g, '_') || 'Unknown';
    const docTypeClean = (docTypeLabels[viewingDoc.type] || viewingDoc.type).replace(/[\s()]+/g, '_').replace(/_+$/, '');
    const date = viewingDoc.uploadDate || viewingDoc.expiryDate || 'NoDate';

    try {
      const response = await fetch(viewingDoc.imageUrl);
      const blob = await response.blob();
      
      let ext = 'jpg';
      if (blob.type === 'image/png') ext = 'png';
      else if (blob.type === 'application/pdf') ext = 'pdf';
      else if (blob.type === 'image/jpeg') ext = 'jpg';

      const filename = `${workerName}_${docTypeClean}_${date}.${ext}`;
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download failed, falling back to direct link', err);
      const a = document.createElement('a');
      a.href = viewingDoc.imageUrl;
      a.download = `${workerName}_${docTypeClean}_${date}`;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <>
      <div className="space-y-6 animate-fade-in-up pb-12 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase">Документи</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">{user.role === 'WORKER' ? 'Ваші цифрові документи та скани' : 'Перегляд документів, надісланих працівниками'}</p>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
          {user.role === 'WORKER' && (
             <div className="flex bg-surface-100 dark:bg-surface-800 p-1 rounded-xl w-full sm:w-auto">
               <button onClick={() => setViewMode('DIGITAL')} className={`flex-1 sm:flex-none px-4 py-2 text-xs font-black uppercase tracking-widest rounded-lg transition-colors flex items-center justify-center gap-2 ${viewMode === 'DIGITAL' ? 'bg-white dark:bg-surface-700 shadow-sm text-brand-600 dark:text-brand-400' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}>
                 <IconCreditCard /> Картки
               </button>
               <button onClick={() => setViewMode('PHOTO')} className={`flex-1 sm:flex-none px-4 py-2 text-xs font-black uppercase tracking-widest rounded-lg transition-colors flex items-center justify-center gap-2 ${viewMode === 'PHOTO' ? 'bg-white dark:bg-surface-700 shadow-sm text-brand-600 dark:text-brand-400' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}>
                 <IconDocument /> Скани
               </button>
             </div>
          )}

          {user.role !== 'WORKER' && (
            <>
              <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full sm:w-64 shadow-sm focus-within:border-brand-500 transition-colors">
                <span className="text-surface-400"><IconSearch /></span>
                <input 
                  type="text" 
                  placeholder="Пошук за працівником..."
                  className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200 placeholder-surface-400"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <select
                value={factoryFilterId}
                onChange={(e) => setFactoryFilterId(e.target.value)}
                className="w-full sm:w-56 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white"
                title="Фільтр по заводу"
              >
                <option value="ALL">Всі заводи</option>
                {factories.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </>
          )}
          {user.role === 'WORKER' && (
            <button onClick={() => setShowUpload(true)} className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-2.5 rounded-xl text-sm font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 w-full sm:w-auto">
              + Завантажити
            </button>
          )}
        </div>
      </div>

      {user.role === 'WORKER' && viewMode === 'DIGITAL' ? (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           {mappedDocs.map(doc => (
              <DigitalDocCard key={doc.id} doc={doc} user={user} />
           ))}
           {mappedDocs.length === 0 && (
             <div className="col-span-full p-12 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem]">
               <p className="text-surface-500 dark:text-surface-400 font-bold text-lg">Немає завантажених документів.</p>
             </div>
           )}
         </div>
      ) : (
        <div className="premium-card overflow-hidden">
           <div className="overflow-x-auto custom-scrollbar">
             <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-surface-50/80 dark:bg-surface-800/80 border-b border-surface-200 dark:border-surface-800">
                  <tr>
                    <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Прев'ю</th>
                    {user.role !== 'WORKER' && <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Працівник</th>}
                    <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Тип документу</th>
                    <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Завантажено / Дійсний до</th>
                    <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px]">Статус</th>
                    <th className="px-6 py-5 font-black text-surface-400 uppercase tracking-wider text-[10px] text-right">Дія</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 dark:divide-surface-800">
                  {mappedDocs.map((doc, i) => (
                    <tr key={i} className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors group">
                      <td className="px-6 py-4">
                         <div 
                           onClick={() => handleOpenDoc(doc)}
                           className="w-16 h-12 rounded-lg bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 overflow-hidden cursor-pointer hover:border-brand-400 hover:shadow-md transition-all relative flex items-center justify-center"
                         >
                           {doc.imageUrl ? (
                             <img src={doc.imageUrl} alt="preview" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                           ) : (
                             <IconDocument />
                           )}
                           <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                              <span className="text-white opacity-0 group-hover:opacity-100 drop-shadow-md"><IconEye /></span>
                           </div>
                         </div>
                      </td>
                      {user.role !== 'WORKER' && (
                        <td className="px-6 py-4 font-bold text-surface-900 dark:text-white">
                          {doc.workerName}
                        </td>
                      )}
                      <td className="px-6 py-4 text-surface-700 dark:text-surface-300 font-bold">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-md"><IconDocument /></div>
                          {docTypeLabels[doc.type] || doc.type}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                         <div className="text-sm font-semibold text-surface-700 dark:text-surface-300">
                           {doc.uploadDate || '---'}
                         </div>
                         <div className="text-[10px] font-bold text-surface-400 mt-0.5">
                           Дійсний до: <span className={doc.status === 'EXPIRED' ? 'text-red-500' : ''}>{doc.expiryDate}</span>
                         </div>
                      </td>
                      <td className="px-6 py-4">
                         <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${doc.status === 'VALID' || doc.status === 'APPROVED' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' : doc.status === 'EXPIRING' ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400' : doc.status === 'NEEDS_FIX' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400'}`}>
                          {doc.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                         <button 
                           onClick={() => handleOpenDoc(doc)}
                           className="inline-flex items-center gap-2 px-4 py-2 bg-surface-100 dark:bg-surface-800 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/20 dark:hover:text-brand-400 text-surface-600 dark:text-surface-300 text-xs font-bold rounded-xl transition-colors"
                         >
                           <IconEye /> Відкрити
                         </button>
                      </td>
                    </tr>
                  ))}
                  {mappedDocs.length === 0 && (
                    <tr>
                      <td colSpan={user.role !== 'WORKER' ? 6 : 5} className="px-6 py-12 text-center text-surface-500 dark:text-surface-400 font-bold border-2 border-dashed border-transparent">
                        Документів не знайдено.
                      </td>
                    </tr>
                  )}
                </tbody>
             </table>
           </div>
        </div>
      )}
      </div>

      {/* Image Viewer Modal */}
      {viewingDoc && (
        <div className="fixed inset-0 z-[100] bg-surface-900/95 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in-up">
          
          {/* Top Bar */}
          <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent z-10">
             <div className="text-white">
               <h3 className="font-black text-lg drop-shadow-md">{docTypeLabels[viewingDoc.type] || viewingDoc.type}</h3>
               {user.role !== 'WORKER' && <p className="text-xs text-surface-300 font-bold">{users.find(u => u.id === viewingDoc.workerId)?.name}</p>}
             </div>
             <div className="flex gap-2 items-center flex-wrap justify-end">
                <button 
                  onClick={handleZoomIn} 
                  className="w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-xl flex items-center justify-center backdrop-blur-md transition-colors font-bold text-xl"
                  title="Збільшити"
                >
                  +
                </button>
                <button 
                  onClick={handleZoomOut} 
                  className="w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-xl flex items-center justify-center backdrop-blur-md transition-colors font-bold text-2xl"
                  title="Зменшити"
                >
                  -
                </button>
                <button 
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 h-10 bg-brand-600 hover:bg-brand-500 text-white rounded-xl backdrop-blur-md transition-colors shadow-lg font-bold text-xs uppercase tracking-wider mx-2 border border-brand-400/50"
                  title="Скачати оригінал"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  Скачати
                </button>
                {user.role === 'OWNER' && (
                  <button
                    onClick={() => setDocToDelete(viewingDoc)}
                    className="flex items-center gap-2 px-4 h-10 bg-red-600 hover:bg-red-500 text-white rounded-xl backdrop-blur-md transition-colors shadow-lg font-bold text-xs uppercase tracking-wider border border-red-400/50"
                    title="Видалити документ"
                  >
                    <IconX className="w-4 h-4" />
                    Видалити
                  </button>
                )}
                <button 
                  onClick={handleClose}
                  className="w-10 h-10 bg-red-500/80 hover:bg-red-500 text-white rounded-xl flex items-center justify-center backdrop-blur-md transition-colors"
                  title="Закрити"
                >
                  <IconX />
                </button>
             </div>
          </div>
          
          <div className="flex-1 w-full flex items-center justify-center p-4 mt-16 overflow-hidden">
             <img 
               src={viewingDoc.imageUrl} 
               alt="Document full" 
               className="max-w-full max-h-full object-contain rounded-lg shadow-2xl transition-transform duration-200" 
               style={{ transform: `scale(${zoom})` }}
             />
          </div>

          {/* Coordinator Actions */}
          {user.role !== 'WORKER' && (
            <div className="absolute bottom-6 left-1/2 -transurface-x-1/2 flex gap-4 z-20">
               <button 
                 onClick={() => handleStatusChange('APPROVED')}
                 className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3 rounded-xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all text-sm flex items-center gap-2"
               >
                 <IconEye className="w-4 h-4" /> Схвалити
               </button>
               <button 
                 onClick={() => handleStatusChange('NEEDS_FIX')}
                 className="bg-amber-500 hover:bg-amber-600 text-white px-8 py-3 rounded-xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all text-sm flex items-center gap-2"
               >
                 <IconDocument className="w-4 h-4" /> Перезняти
               </button>
               <button 
                 onClick={() => handleStatusChange('REJECTED')}
                 className="bg-red-500 hover:bg-red-600 text-white px-8 py-3 rounded-xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all text-sm flex items-center gap-2"
               >
                 <IconX className="w-4 h-4" /> Відхилити
               </button>
            </div>
          )}
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/60 backdrop-blur-sm p-4">
          <div className="premium-card w-full max-w-md shadow-2xl flex flex-col overflow-hidden animate-fade-in-up">
             <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
               <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Завантажити документ</h3>
               <button onClick={() => setShowUpload(false)} className="text-surface-400 hover:text-red-500 transition-colors"><IconX /></button>
             </div>

             <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
               <div>
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-1">Тип документу *</label>
                 <select required value={uploadType} onChange={e => setUploadType(e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white">
                   <option value="PASSPORT">Паспорт / ID Картка</option>
                   <option value="VISA">Віза / ВНЖ</option>
                   <option value="INSURANCE">Медичне страхування</option>
                   <option value="EU_PASS">EU Pass</option>
                 </select>
               </div>
               
               <div>
                 <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 block mb-1">Файл (Фото або PDF) *</label>
                 <input 
                   type="file" 
                   required 
                   accept="image/*,.pdf" 
                   onChange={e => setUploadFile(e.target.files?.[0] || null)}
                   className="block w-full text-sm text-surface-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:tracking-widest file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer border border-surface-200 dark:border-surface-700 rounded-xl p-1 bg-surface-50 dark:bg-surface-800"
                 />
               </div>

               <div className="bg-brand-50 dark:bg-brand-500/10 p-4 rounded-xl border border-brand-100 dark:border-brand-500/20 text-xs font-bold text-brand-700 dark:text-brand-300">
                 Система автоматично розпізнає номер документу та термін дії за допомогою AI.
               </div>

               <div className="pt-2">
                 <button type="submit" className="w-full bg-brand-600 hover:bg-brand-700 text-white font-black py-3.5 rounded-xl shadow-lg active:scale-95 transition-all text-sm uppercase tracking-widest">
                   Відправити на перевірку
                 </button>
               </div>
             </form>
          </div>
        </div>
      )}

      {docToDelete && (
        <ConfirmationModal
          isOpen={true}
          onClose={() => setDocToDelete(null)}
          onConfirm={confirmDelete}
          title="Видалити документ?"
          message="Цю дію неможливо скасувати. Документ буде видалено з додатку."
          confirmText="Видалити"
          cancelText="Скасувати"
          variant="danger"
        />
      )}
    </>
  );
};

export default DocumentsPage;