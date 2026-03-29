import React, { useState, useMemo } from 'react';
import { useStore } from '../contexts/StoreContext';
import { IconDocument, IconDownload, IconEye, IconMail, IconX } from './Icons';
import { WorkerDocumentType, WorkerGeneratedDocument } from '../types';
import { FileViewerModal } from './FileViewerModal';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { generateDocumentHtml } from '../utils/documentGenerators';
import { generatePotvrzeniPrijmyPdf } from '../utils/documentTemplates/potvrzeniPrijmy';
import { withTimeout } from '../utils/timeout';

export const WorkerDocumentsTab: React.FC = () => {
  const { 
    currentUser: user, 
    documents, 
    addDocument, 
    workerGeneratedDocuments, 
    addWorkerGeneratedDocument, 
    updateWorkerGeneratedDocument, 
    deleteWorkerGeneratedDocument,
    payrolls
  } = useStore();

  const [activeSubTab, setActiveSubTab] = useState<'UPLOADED' | 'GENERATED'>('GENERATED');
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<WorkerGeneratedDocument | null>(null);
  const [showHtmlPreview, setShowHtmlPreview] = useState(false);

  if (!user) return null;

  const myDocs = documents.filter(d => d.workerId === user.id).sort((a,b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
  const myGeneratedDocs = workerGeneratedDocuments.filter(d => d.workerId === user.id).sort((a,b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());

  const handleGenerateDocument = () => {
    setShowGenerateModal(true);
  };

  const handlePreview = (doc: WorkerGeneratedDocument) => {
    if (doc.previewUrl) {
      window.open(doc.previewUrl, '_blank');
    } else if (doc.htmlContent || doc.templateData) {
      setPreviewDoc(doc);
      setShowHtmlPreview(true);
    } else if (doc.pdfUrl) {
      setPreviewDoc(doc);
      setShowHtmlPreview(false);
    } else {
      alert('Документ ще не готовий до перегляду');
    }
  };

  const handleDownload = async (doc: WorkerGeneratedDocument) => {
    if (doc.pdfUrl) {
      const a = document.createElement('a');
      a.href = doc.pdfUrl;
      a.download = `${doc.type}_${user.name?.replace(/\s+/g, '_') || 'worker'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else if (doc.htmlContent) {
      try {
        // Create a temporary container for the HTML content
        const container = document.createElement('div');
        container.innerHTML = doc.htmlContent;
        container.style.position = 'absolute';
        container.style.left = '0';
        container.style.top = '0';
        container.style.zIndex = '-9999';
        container.style.opacity = '0.01';
        container.style.pointerEvents = 'none';
        container.style.width = '800px'; // Fixed width for A4 proportion
        container.style.backgroundColor = 'white';
        container.style.padding = '40px';
        document.body.appendChild(container);

        // Render to canvas
        const canvas = await withTimeout(html2canvas(container, { scale: 2 }), 15000, 'html2canvas timed out');
        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        
        // Create PDF
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        
        // Cleanup
        document.body.removeChild(container);
        
        const fileName = `${doc.type}_${user.name?.replace(/\s+/g, '_') || 'worker'}.pdf`;
        const pdfUrl = pdf.output('datauristring');
        
        updateWorkerGeneratedDocument(doc.id, { 
          pdfUrl, 
          fileName,
          storagePath: `documents/${user.id}/${fileName}`,
          status: 'DOWNLOADED' 
        });
        
        pdf.save(fileName);
        alert('PDF успішно згенеровано та завантажено');
      } catch (err) {
        console.error('Error generating PDF:', err);
        alert('Помилка при генерації PDF');
      }
    } else {
      alert('Документ ще не готовий для завантаження');
    }
  };

  return (
    <div className="p-4 space-y-6 animate-fade-in-up pb-24">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black text-surface-900 dark:text-white">Документи</h2>
      </div>

      {/* Sub-tabs */}
      <div className="flex bg-surface-100 dark:bg-surface-800 p-1 rounded-2xl">
        <button 
          onClick={() => setActiveSubTab('GENERATED')}
          className={`flex-1 py-2 text-sm font-bold rounded-xl transition-all ${activeSubTab === 'GENERATED' ? 'bg-white dark:bg-surface-900 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}
        >
          Згенеровані
        </button>
        <button 
          onClick={() => setActiveSubTab('UPLOADED')}
          className={`flex-1 py-2 text-sm font-bold rounded-xl transition-all ${activeSubTab === 'UPLOADED' ? 'bg-white dark:bg-surface-900 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}
        >
          Мої завантаження
        </button>
      </div>

      {activeSubTab === 'UPLOADED' && (
        <div className="space-y-4">
          <button 
            onClick={() => {
              const type = prompt('Введіть тип документа (PASSPORT, VISA, INSURANCE, EU_PASS, CONTRACT, OTHER):', 'PASSPORT');
              if (type && ['PASSPORT', 'VISA', 'INSURANCE', 'EU_PASS', 'CONTRACT', 'OTHER'].includes(type)) {
                addDocument({
                  workerId: user.id,
                  type: type as any,
                  imageUrl: 'https://picsum.photos/seed/doc/400/300'
                });
              } else if (type) {
                alert('Невірний тип документа');
              }
            }}
            className="w-full py-4 bg-white dark:bg-surface-900 hover:bg-surface-50 dark:hover:bg-surface-800 border border-surface-200 dark:border-surface-700 text-surface-900 dark:text-white rounded-2xl font-black flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-95"
          >
            <IconDocument /> Завантажити документ
          </button>
          
          {myDocs.length === 0 ? (
            <div className="text-center text-surface-500 py-8">Немає завантажених документів</div>
          ) : (
            myDocs.map(doc => (
              <div key={doc.id} className={`rounded-3xl p-6 relative overflow-hidden text-white shadow-lg ${
                doc.status === 'APPROVED' || doc.status === 'VALID' ? 'bg-gradient-to-br from-emerald-600 to-emerald-800' :
                doc.status === 'REJECTED' || doc.status === 'EXPIRED' ? 'bg-gradient-to-br from-red-600 to-red-800' :
                doc.status === 'NEEDS_FIX' ? 'bg-gradient-to-br from-orange-500 to-orange-700' :
                'bg-gradient-to-br from-blue-600 to-blue-800'
              }`}>
                <div className="absolute top-0 right-0 p-4 opacity-20"><IconDocument /></div>
                <div className="text-xs font-bold uppercase tracking-wider opacity-80 mb-2">{doc.type}</div>
                <div className="text-2xl font-black tracking-widest mb-4">{doc.number || '---'}</div>
                <div className="flex justify-between items-end">
                  <div className="text-xs font-medium opacity-80">Дійсний до: {doc.expiryDate || '---'}</div>
                  <span className="px-2 py-1 bg-white/20 rounded-md text-[10px] font-bold">
                    {doc.status === 'UPLOADED' ? 'Завантажено' : 
                     doc.status === 'OCR_DONE' ? 'Обробляється' : 
                     doc.status === 'NEEDS_FIX' ? 'Потребує виправлень' : 
                     doc.status === 'APPROVED' ? 'Схвалено' : 
                     doc.status === 'VALID' ? 'Дійсний' : 
                     doc.status === 'EXPIRING' ? 'Закінчується' : 
                     doc.status === 'EXPIRED' ? 'Протерміновано' : 'Відхилено'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeSubTab === 'GENERATED' && (
        <div className="space-y-4">
          <button 
            onClick={handleGenerateDocument}
            className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white rounded-2xl font-black flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-95"
          >
            <IconDocument /> Згенерувати документ
          </button>

          {myGeneratedDocs.length === 0 ? (
            <div className="text-center text-surface-500 py-8">Немає згенерованих документів</div>
          ) : (
            myGeneratedDocs.map(doc => (
              <div key={doc.id} className="bg-white dark:bg-surface-900 rounded-3xl p-5 shadow-sm border border-surface-200 dark:border-surface-800 flex flex-col gap-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 mb-1">
                      {doc.type === 'VYPLATNI_PASKA' ? 'Výplatní páska' :
                       doc.type === 'POTVRZENI_PRIJEM' ? 'Potvrzení o výši příjmu' :
                       doc.type === 'POTVRZENI_ZDANITELNE_PRIJMY' ? 'Potvrzení o zdanitelných příjmech' :
                       doc.type === 'ELDP_NAHLED' ? 'ELDP – náhled' :
                       doc.type === 'ELDP_ROCNI' ? 'ELDP roční' :
                       doc.type === 'ELDP_VYSTUPNI' ? 'ELDP výstupní' :
                       doc.type === 'POTVRZENI_ZAMESTNANI' ? 'Zápočtový list' : doc.type}
                    </div>
                    <div className="font-bold text-surface-900 dark:text-white text-lg">{doc.title}</div>
                    <div className="text-xs text-surface-500 mt-1">
                      {doc.periodMonth && `Місяць: ${doc.periodMonth} `}
                      {doc.periodYear && `Рік: ${doc.periodYear} `}
                      {doc.periodFrom && doc.periodTo && `Період: ${doc.periodFrom} - ${doc.periodTo}`}
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                    doc.status === 'READY' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                    doc.status === 'DRAFT' ? 'bg-surface-100 text-surface-700 dark:bg-surface-800 dark:text-surface-300' :
                    'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
                  }`}>
                    {doc.status}
                  </span>
                </div>
                
                <div className="flex items-center gap-2 pt-4 border-t border-surface-100 dark:border-surface-800">
                  <button 
                    onClick={() => handlePreview(doc)}
                    className="flex-1 py-2 bg-surface-50 dark:bg-surface-800 hover:bg-surface-100 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-300 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <IconEye /> Перегляд
                  </button>
                  <button 
                    onClick={() => handleDownload(doc)}
                    className="flex-1 py-2 bg-surface-50 dark:bg-surface-800 hover:bg-surface-100 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-300 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <IconDownload /> PDF
                  </button>
                  <button 
                    onClick={() => alert('Документ надіслано на email')}
                    className="w-10 h-10 bg-surface-50 dark:bg-surface-800 hover:bg-surface-100 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-300 rounded-xl flex items-center justify-center transition-colors shrink-0"
                  >
                    <IconMail />
                  </button>
                </div>
                <div className="text-[10px] text-surface-400 text-right">
                  Згенеровано: {new Date(doc.generatedAt).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showGenerateModal && (
        <GenerateDocumentModal 
          onClose={() => setShowGenerateModal(false)}
          onGenerate={async (data) => {
            try {
              console.log('Generating document with payload:', {
                employeeId: user.id,
                documentType: data.type,
                periodMode: data.periodType,
                monthKey: data.periodMonth,
                year: data.periodYear,
                dateFrom: data.periodFrom,
                dateTo: data.periodTo
              });

              let finalHtml = '';
              let finalPdfUrl = '';
              let finalTemplateData = {};
              const fileName = `${data.type}_${user.name?.replace(/\s+/g, '_') || 'worker'}.pdf`;

              if (data.type === 'POTVRZENI_ZDANITELNE_PRIJMY') {
                const year = data.periodYear || (data.periodMonth ? data.periodMonth.split('-')[0] : new Date().getFullYear().toString());
                const yearPayrolls = payrolls.filter(p => p.workerId === user.id && p.month.startsWith(year));
                const totalGross = yearPayrolls.reduce((sum, p) => sum + (p.grossPay || 0), 0);
                const totalTax = yearPayrolls.reduce((sum, p) => sum + (p.tax || 0), 0);
                const totalHealth = yearPayrolls.reduce((sum, p) => sum + (p.healthInsurance || 0), 0);
                const totalSocial = yearPayrolls.reduce((sum, p) => sum + (p.socialInsurance || 0), 0);

                const pdfData = {
                  year,
                  employer_name: 'Agency ERP s.r.o.',
                  employer_ico: '12345678',
                  employer_address: 'Václavské náměstí 1, 110 00 Praha 1',
                  employee_full_name: user.name,
                  employee_birth_number_or_date: user.birthNumber || user.dateOfBirth || '---',
                  employee_address: user.address || '---',
                  row_1: totalGross,
                  row_2: totalGross,
                  row_3: '1-12',
                  row_4: 0,
                  row_5: totalGross,
                  row_6: totalTax,
                  row_7: 0,
                  row_8: totalTax,
                  row_9: 0,
                  row_10: 0,
                  row_14: totalHealth + totalSocial,
                  prepared_by: user.name || 'Systém',
                  phone: '+420 123 456 789',
                  issue_date: new Date().toLocaleDateString('cs-CZ')
                };

                const pdfBlob = await generatePotvrzeniPrijmyPdf(pdfData);
                
                // Convert Blob to Data URI for preview
                finalPdfUrl = await withTimeout(new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onloadend = () => resolve(reader.result as string);
                  reader.onerror = reject;
                  reader.readAsDataURL(pdfBlob);
                }), 5000, 'FileReader timed out');
                
                finalTemplateData = pdfData;
              } else {
                const { html, data: templateData } = generateDocumentHtml(
                  data.type, 
                  user, 
                  payrolls, 
                  { month: data.periodMonth, year: data.periodYear, from: data.periodFrom, to: data.periodTo },
                  user
                );
                
                finalHtml = html;
                finalTemplateData = templateData;

                // Generate PDF immediately
                const container = document.createElement('div');
                container.innerHTML = html;
                container.style.position = 'absolute';
                container.style.left = '0';
                container.style.top = '0';
                container.style.zIndex = '-9999';
                container.style.opacity = '0.01';
                container.style.pointerEvents = 'none';
                container.style.width = '800px';
                container.style.backgroundColor = 'white';
                container.style.padding = '40px';
                document.body.appendChild(container);

                const canvas = await withTimeout(html2canvas(container, { scale: 2 }), 15000, 'html2canvas timed out');
                const imgData = canvas.toDataURL('image/jpeg', 1.0);
                
                const pdf = new jsPDF('p', 'mm', 'a4');
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                
                pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
                document.body.removeChild(container);
                
                finalPdfUrl = pdf.output('datauristring');
              }

              const newDoc = addWorkerGeneratedDocument({
                workerId: user.id,
                type: data.type,
                title: data.title,
                periodMonth: data.periodMonth,
                periodYear: data.periodYear,
                periodFrom: data.periodFrom,
                periodTo: data.periodTo,
                generatedBy: user.id,
                status: 'READY',
                htmlContent: finalHtml,
                templateData: finalTemplateData,
                pdfUrl: finalPdfUrl,
                fileName,
                storagePath: `documents/${user.id}/${fileName}`
              });
              console.log('Saved document:', newDoc);
              setShowGenerateModal(false);
              if (finalHtml) {
                setShowHtmlPreview(true);
              } else {
                setShowHtmlPreview(false);
              }
              setPreviewDoc(newDoc);
            } catch (err) {
              console.error('Error generating document:', err);
              throw err;
            }
          }}
          isTerminated={user.status === 'INACTIVE' || user.status === 'TERMINATED' || (user.leaveDate && new Date(user.leaveDate) < new Date())}
        />
      )}

      {previewDoc && !showHtmlPreview && previewDoc.pdfUrl && (
        <FileViewerModal
          file={{ url: previewDoc.pdfUrl, type: 'pdf', name: previewDoc.title }}
          onClose={() => setPreviewDoc(null)}
        />
      )}

      {previewDoc && showHtmlPreview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-surface-900/40 dark:bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-900 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-surface-200 dark:border-surface-800 flex justify-between items-center shrink-0 bg-surface-50 dark:bg-surface-950/50">
              <h3 className="text-lg font-black text-surface-900 dark:text-white">{previewDoc.title}</h3>
              <button onClick={() => { setPreviewDoc(null); setShowHtmlPreview(false); }} className="p-2 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors">
                <IconX />
              </button>
            </div>
            <div className="p-8 overflow-y-auto custom-scrollbar bg-white text-black">
              {previewDoc.htmlContent ? (
                <div dangerouslySetInnerHTML={{ __html: previewDoc.htmlContent }} />
              ) : (
                <div className="text-center py-12 text-surface-500">
                  <p>Попередній перегляд на основі шаблону</p>
                  <pre className="mt-4 text-left bg-surface-50 p-4 rounded-xl overflow-auto text-xs">
                    {JSON.stringify(previewDoc.templateData, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const GenerateDocumentModal: React.FC<{
  onClose: () => void;
  onGenerate: (data: any) => void;
  isTerminated: boolean | undefined;
  initialType?: WorkerDocumentType;
}> = ({ onClose, onGenerate, isTerminated, initialType }) => {
  const [type, setType] = useState<WorkerDocumentType>(initialType || 'VYPLATNI_PASKA');
  const [periodType, setPeriodType] = useState<'MONTH' | 'QUARTER' | 'YEAR' | 'FULL' | 'CUSTOM'>('MONTH');
  
  const [month, setMonth] = useState('');
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [quarter, setQuarter] = useState('1');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerate = async () => {
    console.log('Generate clicked');
    console.log('Form values:', { type, periodType, month, year, quarter, dateFrom, dateTo });
    setErrorMsg(null);

    let title = '';
    let pMonth, pYear, pFrom, pTo;

    if (periodType === 'MONTH' && !month) {
      setErrorMsg('Будь ласка, виберіть місяць');
      return;
    }
    if (periodType === 'YEAR' && !year) {
      setErrorMsg('Будь ласка, введіть рік');
      return;
    }
    if (periodType === 'QUARTER' && (!quarter || !year)) {
      setErrorMsg('Будь ласка, виберіть квартал та рік');
      return;
    }
    if (periodType === 'CUSTOM' && (!dateFrom || !dateTo)) {
      setErrorMsg('Будь ласка, виберіть початкову та кінцеву дати');
      return;
    }

    switch (type) {
      case 'VYPLATNI_PASKA': title = 'Výplatní páska'; break;
      case 'POTVRZENI_PRIJEM': title = 'Potvrzení o výši příjmu'; break;
      case 'POTVRZENI_ZDANITELNE_PRIJMY': title = 'Potvrzení o zdanitelných příjmech'; break;
      case 'ELDP_NAHLED': title = 'ELDP – náhled'; break;
      case 'ELDP_ROCNI': title = 'ELDP roční'; break;
      case 'ELDP_VYSTUPNI': title = 'ELDP výstupní'; break;
      case 'POTVRZENI_ZAMESTNANI': title = 'Potvrzení o zaměstnání (zápočtový list)'; break;
    }

    // Normalize month if it's not YYYY-MM
    let normalizedMonth = month;
    if (periodType === 'MONTH' && month && !/^\d{4}-\d{2}$/.test(month)) {
      console.warn('Month is not in YYYY-MM format, attempting to normalize:', month);
      // Try to parse it or just use current month as fallback
      const d = new Date(month);
      if (!isNaN(d.getTime())) {
        normalizedMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      } else {
        const now = new Date();
        normalizedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      }
    }

    if (periodType === 'MONTH') {
      pMonth = normalizedMonth;
      title += ` za ${normalizedMonth}`;
    } else if (periodType === 'YEAR') {
      pYear = year;
      title += ` za rok ${year}`;
    } else if (periodType === 'QUARTER') {
      pYear = year;
      title += ` za Q${quarter} ${year}`;
    } else if (periodType === 'CUSTOM') {
      pFrom = dateFrom;
      pTo = dateTo;
      title += ` (${dateFrom} - ${dateTo})`;
    } else if (periodType === 'FULL') {
      title += ` (Повний період)`;
    }

    console.log('Normalized month:', normalizedMonth);
    const payload = {
      type,
      title,
      periodMonth: pMonth,
      periodYear: pYear,
      periodFrom: pFrom,
      periodTo: pTo,
      periodType
    };
    console.log('Generating PDF with data:', payload);

    setIsGenerating(true);
    try {
      await onGenerate(payload);
      console.log('PDF generated successfully');
    } catch (error: any) {
      console.error('Document generation failed:', error);
      setErrorMsg(error?.message || 'Помилка при генерації документа. Перевірте консоль.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-900/40 dark:bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-surface-900 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-surface-200 dark:border-surface-800 flex justify-between items-center shrink-0">
          <h3 className="text-lg font-black text-surface-900 dark:text-white">Генерація документа</h3>
          <button onClick={onClose} className="p-2 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors">
            <IconX />
          </button>
        </div>
        
        <div className="p-4 overflow-y-auto custom-scrollbar space-y-4">
          <div>
            <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-1.5">Тип документа</label>
            <select 
              value={type} 
              onChange={(e) => setType(e.target.value as WorkerDocumentType)}
              className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-3 text-sm font-medium text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none transition-all"
            >
              <option value="VYPLATNI_PASKA">Výplatní páska</option>
              <option value="POTVRZENI_PRIJEM">Potvrzení o výši příjmu</option>
              <option value="POTVRZENI_ZDANITELNE_PRIJMY">Potvrzení o zdanitelných příjmech</option>
              <option value="ELDP_NAHLED">ELDP – náhled za období</option>
              <option value="ELDP_ROCNI">ELDP roční výstup</option>
              {isTerminated && <option value="ELDP_VYSTUPNI">ELDP výstupní</option>}
              {isTerminated && <option value="POTVRZENI_ZAMESTNANI">Potvrzení o zaměstnání (zápočtový list)</option>}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-1.5">Період</label>
            <select 
              value={periodType} 
              onChange={(e) => setPeriodType(e.target.value as any)}
              className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-3 text-sm font-medium text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none transition-all"
            >
              <option value="MONTH">Конкретний місяць</option>
              <option value="QUARTER">Квартал</option>
              <option value="YEAR">Рік</option>
              <option value="FULL">Повний період роботи</option>
              <option value="CUSTOM">Власний період (від-до)</option>
            </select>
          </div>

          {periodType === 'MONTH' && (
            <div>
              <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-1.5">Місяць (YYYY-MM)</label>
              <input 
                type="month" 
                value={month} 
                onChange={(e) => setMonth(e.target.value)}
                className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-3 text-sm font-medium text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none transition-all"
              />
            </div>
          )}

          {periodType === 'YEAR' && (
            <div>
              <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-1.5">Рік</label>
              <input 
                type="number" 
                value={year} 
                onChange={(e) => setYear(e.target.value)}
                className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-3 text-sm font-medium text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none transition-all"
              />
            </div>
          )}

          {periodType === 'QUARTER' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-1.5">Квартал</label>
                <select 
                  value={quarter} 
                  onChange={(e) => setQuarter(e.target.value)}
                  className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-3 text-sm font-medium text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none transition-all"
                >
                  <option value="1">Q1</option>
                  <option value="2">Q2</option>
                  <option value="3">Q3</option>
                  <option value="4">Q4</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-1.5">Рік</label>
                <input 
                  type="number" 
                  value={year} 
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-3 text-sm font-medium text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none transition-all"
                />
              </div>
            </div>
          )}

          {periodType === 'CUSTOM' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-1.5">Від</label>
                <input 
                  type="date" 
                  value={dateFrom} 
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-3 text-sm font-medium text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-surface-500 dark:text-surface-400 uppercase tracking-wider mb-1.5">До</label>
                <input 
                  type="date" 
                  value={dateTo} 
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-3 text-sm font-medium text-surface-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none transition-all"
                />
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="px-4 py-3 mx-4 mb-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-xl border border-red-200 dark:border-red-800/30">
            {errorMsg}
          </div>
        )}

        <div className="p-4 border-t border-surface-200 dark:border-surface-800 shrink-0">
          <button 
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? 'Генерується...' : 'Згенерувати'}
          </button>
        </div>
      </div>
    </div>
  );
};
