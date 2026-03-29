import React, { useState } from 'react';
import { useStore } from '../contexts/StoreContext';
import { IconDocument, IconDownload, IconEye, IconMail, IconX } from './Icons';
import { GenerateDocumentModal } from './WorkerDocumentsTab';
import { WorkerDocumentType, WorkerGeneratedDocument } from '../types';
import { FileViewerModal } from './FileViewerModal';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { generateDocumentHtml } from '../utils/documentGenerators';
import { generatePotvrzeniPrijmyPdf } from '../utils/documentTemplates/potvrzeniPrijmy';
import { withTimeout } from '../utils/timeout';

export const WorkerDocumentsModal: React.FC<{
  workerId: string;
  onClose: () => void;
}> = ({ workerId, onClose }) => {
  const { 
    users,
    workerGeneratedDocuments, 
    addWorkerGeneratedDocument, 
    updateWorkerGeneratedDocument,
    currentUser,
    payrolls
  } = useStore();

  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateType, setGenerateType] = useState<WorkerDocumentType | undefined>(undefined);
  const [previewDoc, setPreviewDoc] = useState<WorkerGeneratedDocument | null>(null);
  const [showHtmlPreview, setShowHtmlPreview] = useState(false);

  const worker = users.find(u => u.id === workerId);
  if (!worker) return null;

  const myGeneratedDocs = workerGeneratedDocuments
    .filter(d => d.workerId === workerId)
    .sort((a,b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());

  const isTerminated = worker.status === 'INACTIVE' || worker.status === 'TERMINATED' || (worker.leaveDate && new Date(worker.leaveDate) < new Date());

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
      a.download = `${doc.type}_${worker.name?.replace(/\s+/g, '_') || 'worker'}.pdf`;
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
        
        const fileName = `${doc.type}_${worker.name?.replace(/\s+/g, '_') || 'worker'}.pdf`;
        const pdfUrl = pdf.output('datauristring');
        
        updateWorkerGeneratedDocument(doc.id, { 
          pdfUrl, 
          fileName,
          storagePath: `documents/${worker.id}/${fileName}`,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-900/40 dark:bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="premium-card w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-surface-200 dark:border-surface-800 flex justify-between items-center shrink-0 bg-surface-50 dark:bg-surface-950/50">
          <div>
            <h3 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest">Документи працівника</h3>
            <p className="text-xs font-bold text-surface-500 mt-1">{worker.name}</p>
          </div>
          <button onClick={onClose} className="p-2 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors">
            <IconX />
          </button>
        </div>
        
        <div className="p-5 overflow-y-auto custom-scrollbar space-y-8">
          {/* Available Templates Section */}
          <div>
            <h4 className="text-sm font-bold text-surface-900 dark:text-white mb-4 flex items-center gap-2">
              <IconDocument className="w-5 h-5 text-brand-500" />
              Доступні шаблони
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { type: 'VYPLATNI_PASKA', label: 'Výplatní páska' },
                { type: 'POTVRZENI_PRIJEM', label: 'Potvrzení o výši příjmu' },
                { type: 'POTVRZENI_ZDANITELNE_PRIJMY', label: 'Potvrzení o zdanitelných příjmech' },
                { type: 'ELDP_NAHLED', label: 'ELDP – náhled' },
                { type: 'ELDP_ROCNI', label: 'ELDP roční' },
                ...(isTerminated ? [
                  { type: 'ELDP_VYSTUPNI', label: 'ELDP výstupní' },
                  { type: 'POTVRZENI_ZAMESTNANI', label: 'Zápočtový list' }
                ] : [])
              ].map(template => (
                <button
                  key={template.type}
                  onClick={() => {
                    setGenerateType(template.type as WorkerDocumentType);
                    setShowGenerateModal(true);
                  }}
                  className="flex items-center justify-between p-4 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-2xl hover:border-brand-500 hover:shadow-md transition-all text-left group"
                >
                  <span className="text-sm font-bold text-surface-700 dark:text-surface-200 group-hover:text-brand-600 dark:group-hover:text-brand-400">
                    {template.label}
                  </span>
                  <span className="text-xs font-black uppercase tracking-widest text-brand-600 bg-brand-50 dark:bg-brand-500/10 px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                    Створити
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Generated Documents Section */}
          <div>
            <h4 className="text-sm font-bold text-surface-900 dark:text-white mb-4 flex items-center gap-2">
              <IconDocument className="w-5 h-5 text-surface-500" />
              Згенеровані документи
            </h4>
            {myGeneratedDocs.length === 0 ? (
              <div className="text-center text-surface-500 py-8 font-bold border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl">
                Немає згенерованих документів
              </div>
            ) : (
              <div className="space-y-4">
                {myGeneratedDocs.map(doc => {
                const generator = users.find(u => u.id === doc.generatedBy);
                return (
                  <div key={doc.id} className="bg-surface-50 dark:bg-surface-800/50 rounded-2xl p-5 shadow-sm border border-surface-200 dark:border-surface-800 flex flex-col gap-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-widest text-brand-600 dark:text-brand-400 mb-1">
                          {doc.type === 'VYPLATNI_PASKA' ? 'Výplatní páska' :
                           doc.type === 'POTVRZENI_PRIJEM' ? 'Potvrzení o výši příjmu' :
                           doc.type === 'POTVRZENI_ZDANITELNE_PRIJMY' ? 'Potvrzení o zdanitelných příjmech' :
                           doc.type === 'ELDP_NAHLED' ? 'ELDP – náhled' :
                           doc.type === 'ELDP_ROCNI' ? 'ELDP roční' :
                           doc.type === 'ELDP_VYSTUPNI' ? 'ELDP výstupní' :
                           doc.type === 'POTVRZENI_ZAMESTNANI' ? 'Zápočtový list' : doc.type}
                        </div>
                        <div className="font-bold text-surface-900 dark:text-white text-lg">{doc.title}</div>
                        <div className="text-xs font-medium text-surface-500 mt-1">
                          {doc.periodMonth && `Місяць: ${doc.periodMonth} `}
                          {doc.periodYear && `Рік: ${doc.periodYear} `}
                          {doc.periodFrom && doc.periodTo && `Період: ${doc.periodFrom} - ${doc.periodTo}`}
                        </div>
                        <div className="text-[10px] text-surface-400 mt-2 flex items-center gap-2">
                          <span>Згенерував: {generator?.name || 'Система'}</span>
                          <span>•</span>
                          <span>{new Date(doc.generatedAt).toLocaleString()}</span>
                        </div>
                      </div>
                      <span className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-widest ${
                        doc.status === 'READY' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                        doc.status === 'DRAFT' ? 'bg-surface-100 text-surface-700 dark:bg-surface-800 dark:text-surface-300' :
                        'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
                      }`}>
                        {doc.status}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2 pt-4 border-t border-surface-200 dark:border-surface-700">
                      <button 
                        onClick={() => handlePreview(doc)}
                        className="flex-1 py-2.5 bg-white dark:bg-surface-900 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-700 dark:text-surface-300 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-colors border border-surface-200 dark:border-surface-700 shadow-sm"
                      >
                        <IconEye className="w-4 h-4" /> Перегляд
                      </button>
                      <button 
                        onClick={() => handleDownload(doc)}
                        className="flex-1 py-2.5 bg-white dark:bg-surface-900 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-700 dark:text-surface-300 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-colors border border-surface-200 dark:border-surface-700 shadow-sm"
                      >
                        <IconDownload className="w-4 h-4" /> PDF
                      </button>
                      <button 
                        onClick={() => {
                          updateWorkerGeneratedDocument(doc.id, { status: 'SENT' });
                          alert('Документ надіслано працівнику на email');
                        }}
                        className="w-11 h-11 bg-white dark:bg-surface-900 hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-700 dark:text-surface-300 rounded-xl flex items-center justify-center transition-colors shrink-0 border border-surface-200 dark:border-surface-700 shadow-sm" 
                        title="Надіслати на email"
                      >
                        <IconMail className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </div>
      </div>

      {showGenerateModal && (
        <GenerateDocumentModal 
          initialType={generateType}
          onClose={() => {
            setShowGenerateModal(false);
            setGenerateType(undefined);
          }}
          onGenerate={async (data) => {
            try {
              console.log('Generating document with payload:', {
                employeeId: worker.id,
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
              const fileName = `${data.type}_${worker.name?.replace(/\s+/g, '_') || 'worker'}.pdf`;

              if (data.type === 'POTVRZENI_ZDANITELNE_PRIJMY') {
                const year = data.periodYear || (data.periodMonth ? data.periodMonth.split('-')[0] : new Date().getFullYear().toString());
                const yearPayrolls = payrolls.filter(p => p.workerId === worker.id && p.month.startsWith(year));
                const totalGross = yearPayrolls.reduce((sum, p) => sum + (p.grossPay || 0), 0);
                const totalTax = yearPayrolls.reduce((sum, p) => sum + (p.tax || 0), 0);
                const totalHealth = yearPayrolls.reduce((sum, p) => sum + (p.healthInsurance || 0), 0);
                const totalSocial = yearPayrolls.reduce((sum, p) => sum + (p.socialInsurance || 0), 0);

                const pdfData = {
                  year,
                  employer_name: 'Agency ERP s.r.o.',
                  employer_ico: '12345678',
                  employer_address: 'Václavské náměstí 1, 110 00 Praha 1',
                  employee_full_name: worker.name,
                  employee_birth_number_or_date: worker.birthNumber || worker.dateOfBirth || '---',
                  employee_address: worker.address || '---',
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
                  prepared_by: currentUser?.name || 'Systém',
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
                  worker, 
                  payrolls, 
                  { month: data.periodMonth, year: data.periodYear, from: data.periodFrom, to: data.periodTo },
                  currentUser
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
                workerId: worker.id,
                type: data.type,
                title: data.title,
                periodMonth: data.periodMonth,
                periodYear: data.periodYear,
                periodFrom: data.periodFrom,
                periodTo: data.periodTo,
                generatedBy: currentUser?.id || 'system',
                status: 'READY',
                htmlContent: finalHtml,
                templateData: finalTemplateData,
                pdfUrl: finalPdfUrl,
                fileName,
                storagePath: `documents/${worker.id}/${fileName}`
              });
              console.log('Saved document:', newDoc);
              setShowGenerateModal(false);
              setGenerateType(undefined);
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
          isTerminated={isTerminated}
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
          <div className="premium-card w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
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
