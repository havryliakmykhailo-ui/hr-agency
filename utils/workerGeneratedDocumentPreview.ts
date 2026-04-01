import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { Payroll, User, WorkerGeneratedDocument } from '../types';
import { generateDocumentHtml } from './documentGenerators';
import { generatePotvrzeniPrijmyPdf } from './documentTemplates/potvrzeniPrijmy';
import { withTimeout } from './timeout';

export type ResolvedPreview =
  | { kind: 'html'; doc: WorkerGeneratedDocument }
  | { kind: 'pdfDataUrl'; dataUrl: string; title: string }
  | { kind: 'newTab'; url: string };

export async function resolveWorkerDocumentPreview(
  doc: WorkerGeneratedDocument,
  ctx: { worker: User; payrolls: Payroll[]; generatedBy?: User | null }
): Promise<ResolvedPreview> {
  if (doc.previewUrl) {
    return { kind: 'newTab', url: doc.previewUrl };
  }
  if (doc.htmlContent?.trim()) {
    return { kind: 'html', doc };
  }
  if (doc.type === 'POTVRZENI_ZDANITELNE_PRIJMY' && doc.templateData && typeof doc.templateData === 'object') {
    const pdfBlob = await generatePotvrzeniPrijmyPdf(doc.templateData as any);
    const dataUrl = await withTimeout(
      new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('FileReader failed'));
        reader.readAsDataURL(pdfBlob);
      }),
      15000,
      'FileReader timed out'
    );
    return { kind: 'pdfDataUrl', dataUrl, title: doc.title };
  }
  const { html } = generateDocumentHtml(
    doc.type,
    ctx.worker,
    ctx.payrolls,
    { month: doc.periodMonth, year: doc.periodYear, from: doc.periodFrom, to: doc.periodTo },
    ctx.generatedBy ?? undefined
  );
  return { kind: 'html', doc: { ...doc, htmlContent: html } };
}

export async function buildPdfDataUriFromDocument(
  doc: WorkerGeneratedDocument,
  ctx: { worker: User; payrolls: Payroll[]; generatedBy?: User | null }
): Promise<string | null> {
  const resolved = await resolveWorkerDocumentPreview(doc, ctx);
  if (resolved.kind === 'newTab') return null;
  if (resolved.kind === 'pdfDataUrl') return resolved.dataUrl;
  const html = resolved.doc.htmlContent;
  if (!html?.trim()) return null;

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

  try {
    const canvas = await withTimeout(html2canvas(container, { scale: 2 }), 15000, 'html2canvas timed out');
    const imgData = canvas.toDataURL('image/jpeg', 1.0);
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    return pdf.output('datauristring');
  } finally {
    document.body.removeChild(container);
  }
}
