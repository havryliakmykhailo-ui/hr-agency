import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
// pdfjs-dist exports differ across builds; legacy build is the most bundler-friendly in Vite.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

export type ParsedClientFile = {
  text: string;
  tables: { name: string; csv: string }[];
  needsOcr?: boolean;
  notes?: string[];
  meta?: Record<string, any>;
};

const MAX_TEXT_CHARS = 300_000;
// Keep XLSX/CSV payloads small enough for serverless + model latency.
const MAX_TABLE_CHARS = 50_000;
const MAX_TABLE_LINES = 700;

function safeString(s: string, max: number) {
  return s.length > max ? s.slice(0, max) : s;
}

function trimLines(s: string, maxLines: number): string {
  if (!s) return '';
  const lines = s.split('\n');
  if (lines.length <= maxLines) return s;
  return lines.slice(0, maxLines).join('\n');
}

async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  const anyFile = file as any;
  if (typeof anyFile?.arrayBuffer === 'function') {
    return await anyFile.arrayBuffer();
  }
  // Safari fallback (older iOS): File/Blob.arrayBuffer() may be missing.
  return await new Promise<ArrayBuffer>((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(r.error || new Error('Не вдалося прочитати файл'));
    r.onload = () => resolve(r.result as ArrayBuffer);
    r.readAsArrayBuffer(file);
  });
}

function normalizeText(s: string) {
  return (s || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function guessExt(file: File) {
  const n = (file.name || '').toLowerCase();
  return n.includes('.') ? (n.split('.').pop() || '') : '';
}

function ensurePdfWorker() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g = pdfjs as any;
  if (!g?.GlobalWorkerOptions) return;
  if (!g.GlobalWorkerOptions.workerSrc) {
    g.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  }
}

async function parsePdfToText(file: File): Promise<{ text: string; pageCount: number }> {
  ensurePdfWorker();
  const buf = await readFileAsArrayBuffer(file);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const loadingTask = (pdfjs as any).getDocument({ data: buf });
  const doc = await loadingTask.promise;
  const pageCount = Number(doc?.numPages || 0);

  const parts: string[] = [];
  for (let p = 1; p <= pageCount; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const strings = (content.items || []).map((it: any) => (typeof it?.str === 'string' ? it.str : '')).filter(Boolean);
    const pageText = normalizeText(strings.join(' '));
    if (pageText) parts.push(pageText);
    if (parts.join('\n\n').length >= MAX_TEXT_CHARS) break;
  }
  return { text: safeString(normalizeText(parts.join('\n\n')), MAX_TEXT_CHARS), pageCount };
}

export async function pdfToPageJpegs(args: {
  file: File;
  maxPages?: number;
  scale?: number;
  jpegQuality?: number;
}): Promise<{ pages: File[]; pageCount: number }> {
  const { file, maxPages = 30, scale = 1.4, jpegQuality = 0.82 } = args;
  ensurePdfWorker();
  const buf = await readFileAsArrayBuffer(file);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const loadingTask = (pdfjs as any).getDocument({ data: buf });
  const doc = await loadingTask.promise;
  const pageCount = Number(doc?.numPages || 0);
  const take = Math.min(pageCount, maxPages);
  const pages: File[] = [];

  for (let p = 1; p <= take; p++) {
    const page = await doc.getPage(p);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: ctx as any, viewport }).promise;
    const blob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode JPEG'))),
        'image/jpeg',
        jpegQuality
      );
    });
    pages.push(new File([blob], `${file.name.replace(/\.pdf$/i, '')}_p${p}.jpg`, { type: 'image/jpeg' }));
  }

  return { pages, pageCount };
}

async function parseXlsxToTables(file: File): Promise<{ text: string; tables: { name: string; csv: string }[] }> {
  const buf = await readFileAsArrayBuffer(file);
  const wb = XLSX.read(buf, { type: 'array' });
  const tables: { name: string; csv: string }[] = [];
  for (const sheetName of wb.SheetNames || []) {
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const csvRaw = XLSX.utils.sheet_to_csv(ws, { FS: ',', RS: '\n', blankrows: false }).trim();
    const csv = safeString(trimLines(csvRaw, MAX_TABLE_LINES), MAX_TABLE_CHARS);
    if (!csv) continue;
    tables.push({ name: sheetName, csv });
  }
  const joined = tables.map(t => `--- SHEET: ${t.name} ---\n${t.csv}`).join('\n\n');
  return { tables, text: safeString(normalizeText(joined), MAX_TEXT_CHARS) };
}

async function parseDocxToText(file: File): Promise<string> {
  const buf = await readFileAsArrayBuffer(file);
  const r = await mammoth.extractRawText({ arrayBuffer: buf });
  return safeString(normalizeText(r?.value || ''), MAX_TEXT_CHARS);
}

async function parseCsvToText(file: File): Promise<{ text: string; tables: { name: string; csv: string }[] }> {
  const text = safeString(normalizeText(await file.text()), MAX_TEXT_CHARS);
  return { text, tables: text ? [{ name: 'CSV', csv: safeString(text, MAX_TABLE_CHARS) }] : [] };
}

export async function parseFileClient(file: File): Promise<ParsedClientFile> {
  const ext = guessExt(file);
  const type = file.type || '';

  const isPdf = ext === 'pdf' || type === 'application/pdf';
  const isXlsx = ['xlsx', 'xls'].includes(ext) || /spreadsheet|excel/i.test(type);
  const isDocx = ext === 'docx' || /word|officedocument\.wordprocessingml/i.test(type);
  const isCsv = ext === 'csv' || /csv/i.test(type) || type === 'text/csv';

  if (isPdf) {
    const { text, pageCount } = await parsePdfToText(file);
    return {
      text,
      tables: [],
      needsOcr: !text,
      notes: !text ? ['PDF не містить витягуваного тексту (ймовірно скан). Потрібен OCR.'] : undefined,
      meta: { ext: 'pdf', pageCount, bytes: file.size, mimeType: type },
    };
  }

  if (isXlsx) {
    const r = await parseXlsxToTables(file);
    return { ...r, meta: { ext: ext || 'xlsx', bytes: file.size, mimeType: type } };
  }

  if (isDocx) {
    const text = await parseDocxToText(file);
    return {
      text,
      tables: [],
      needsOcr: !text,
      notes: !text ? ['DOCX не дав текст (можливо документ складається з зображень). Потрібен OCR.'] : undefined,
      meta: { ext: 'docx', bytes: file.size, mimeType: type },
    };
  }

  if (isCsv || type === 'text/plain') {
    const r = await parseCsvToText(file);
    return { ...r, meta: { ext: ext || 'csv', bytes: file.size, mimeType: type } };
  }

  const fallback = safeString(normalizeText(await file.text().catch(() => '')), MAX_TEXT_CHARS);
  return {
    text: fallback,
    tables: [],
    needsOcr: !fallback,
    notes: !fallback ? ['Формат не підтримується для парсингу. Спробуйте OCR (якщо це скан/картинка).'] : undefined,
    meta: { ext: ext || 'unknown', bytes: file.size, mimeType: type },
  };
}

