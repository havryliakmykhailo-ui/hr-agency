import type { WorkerGeneratedDocument } from '../types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function uuidOrNull(v: unknown): string | null {
  if (typeof v !== 'string' || !UUID_RE.test(v)) return null;
  return v;
}

/** Рядок з Supabase (camelCase колонки) → модель UI. pdfUrl з БД не піднімаємо — PDF лише на клієнті. */
export function mapWorkerGeneratedDocumentRow(row: Record<string, unknown>): WorkerGeneratedDocument {
  const str = (v: unknown) => (v == null || v === '' ? undefined : String(v));
  const dateStr = (v: unknown) => {
    if (v == null || v === '') return undefined;
    const s = String(v);
    return s.length >= 10 ? s.slice(0, 10) : s;
  };
  return {
    id: String(row.id),
    workerId: String(row.workerId),
    type: row.type as WorkerGeneratedDocument['type'],
    title: String(row.title ?? ''),
    periodMonth: str(row.periodMonth),
    periodYear: str(row.periodYear),
    periodFrom: dateStr(row.periodFrom),
    periodTo: dateStr(row.periodTo),
    generatedAt: String(row.generatedAt ?? new Date().toISOString()),
    generatedBy: String(row.generatedBy ?? ''),
    status: (row.status as WorkerGeneratedDocument['status']) || 'READY',
    fileUrl: str(row.fileUrl),
    pdfData: row.pdfData,
    previewUrl: str(row.previewUrl),
    htmlContent: str(row.htmlContent),
    templateData: row.templateData,
    fileName: str(row.fileName),
    storagePath: str(row.storagePath),
  };
}

/** Поля для INSERT: без pdfUrl (файл не зберігаємо в БД). */
export function toWorkerGeneratedDocumentInsert(
  doc: Omit<WorkerGeneratedDocument, 'id' | 'generatedAt'>
): Record<string, unknown> {
  return {
    workerId: doc.workerId,
    type: doc.type,
    title: doc.title,
    periodMonth: doc.periodMonth ?? null,
    periodYear: doc.periodYear ?? null,
    periodFrom: doc.periodFrom || null,
    periodTo: doc.periodTo || null,
    generatedBy: uuidOrNull(doc.generatedBy),
    status: doc.status ?? 'READY',
    templateData: doc.templateData ?? null,
    htmlContent: doc.htmlContent ?? null,
    fileName: doc.fileName ?? null,
    storagePath: doc.storagePath ?? null,
    fileUrl: doc.fileUrl ?? null,
    previewUrl: doc.previewUrl ?? null,
    pdfData: doc.pdfData ?? null,
  };
}

/** PATCH у БД: лише дозволені поля, без pdfUrl. */
export function toWorkerGeneratedDocumentUpdatePatch(
  data: Partial<WorkerGeneratedDocument>
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  const keys = [
    'title',
    'status',
    'fileUrl',
    'fileName',
    'storagePath',
    'htmlContent',
    'templateData',
    'periodMonth',
    'periodYear',
    'periodFrom',
    'periodTo',
    'previewUrl',
    'pdfData',
  ] as const;
  for (const k of keys) {
    if (k in data && (data as any)[k] !== undefined) {
      const v = (data as any)[k];
      patch[k] = v ?? null;
    }
  }
  return patch;
}
