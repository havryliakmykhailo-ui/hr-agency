import type { IncomingMessage, ServerResponse } from 'http';
import pdfParse from 'pdf-parse';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';

type Json = Record<string, any>;

function jsonResponse(res: ServerResponse, status: number, payload: Json) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJson(req: IncomingMessage): Promise<any> {
  return await new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => (raw += String(chunk)));
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function safeString(x: any, maxLen: number) {
  const s = typeof x === 'string' ? x : x == null ? '' : String(x);
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function extractDataUrlParts(dataUrl: string): { mimeType: string; base64: string } | null {
  if (typeof dataUrl !== 'string') return null;
  const m = /^data:([^;]+);base64,(.*)$/s.exec(dataUrl);
  if (!m) return null;
  return { mimeType: m[1], base64: m[2] };
}

function bufferToUtf8(buf: Buffer) {
  // UTF-8 with BOM strip
  let s = buf.toString('utf8');
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  return s;
}

function normalizeText(s: string) {
  return (s || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function guessExt(fileName?: string, mimeType?: string) {
  const lower = (fileName || '').toLowerCase();
  const fromName = lower.includes('.') ? lower.split('.').pop() : '';
  if (fromName) return fromName;
  if (!mimeType) return '';
  if (mimeType.includes('pdf')) return 'pdf';
  if (mimeType.includes('word')) return 'docx';
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'xlsx';
  if (mimeType.includes('csv')) return 'csv';
  return '';
}

function asTablesFromWorkbook(wb: XLSX.WorkBook) {
  const tables: { name: string; csv: string }[] = [];
  for (const sheetName of wb.SheetNames || []) {
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const csv = XLSX.utils.sheet_to_csv(ws, { FS: ',', RS: '\n', blankrows: false });
    const trimmed = csv.trim();
    if (trimmed) tables.push({ name: sheetName, csv: safeString(trimmed, 200_000) });
  }
  return tables;
}

export default async function handler(req: IncomingMessage & { method?: string }, res: ServerResponse) {
  try {
    if (req.method !== 'POST') return jsonResponse(res, 405, { ok: false, error: 'Method Not Allowed' });

    const body = await readJson(req);
    const dataUrl = body?.dataUrl;
    const fileName = body?.fileName;
    const parts = extractDataUrlParts(dataUrl);
    if (!parts) return jsonResponse(res, 400, { ok: false, error: 'Invalid dataUrl' });

    const buf = Buffer.from(parts.base64, 'base64');
    const mimeType = parts.mimeType || 'application/octet-stream';
    const ext = guessExt(fileName, mimeType);

    const MAX_OUT_TEXT = 300_000;
    const result: {
      ok: true;
      meta: { mimeType: string; fileName?: string; ext: string; bytes: number };
      text: string;
      tables: { name: string; csv: string }[];
      needsOcr?: boolean;
      notes?: string[];
    } = {
      ok: true,
      meta: { mimeType, fileName, ext, bytes: buf.length },
      text: '',
      tables: [],
      notes: [],
    };

    if (ext === 'pdf' || mimeType === 'application/pdf') {
      const parsed = await pdfParse(buf);
      const txt = normalizeText(parsed?.text || '');
      result.text = safeString(txt, MAX_OUT_TEXT);
      if (!result.text) {
        result.needsOcr = true;
        result.notes?.push('PDF has no extractable text; OCR likely required (scanned PDF).');
      }
      return jsonResponse(res, 200, result);
    }

    if (ext === 'xlsx' || ext === 'xls' || mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
      const wb = XLSX.read(buf, { type: 'buffer' });
      result.tables = asTablesFromWorkbook(wb);
      // Also include a lightweight text view
      const joined = result.tables.map(t => `--- SHEET: ${t.name} ---\n${t.csv}`).join('\n\n');
      result.text = safeString(normalizeText(joined), MAX_OUT_TEXT);
      return jsonResponse(res, 200, result);
    }

    if (ext === 'csv' || mimeType.includes('csv') || mimeType === 'text/plain') {
      const csv = normalizeText(bufferToUtf8(buf));
      result.tables = csv ? [{ name: 'CSV', csv: safeString(csv, 200_000) }] : [];
      result.text = safeString(csv, MAX_OUT_TEXT);
      return jsonResponse(res, 200, result);
    }

    if (ext === 'docx' || mimeType.includes('word') || mimeType.includes('officedocument.wordprocessingml')) {
      const extracted = await mammoth.extractRawText({ buffer: buf });
      result.text = safeString(normalizeText(extracted?.value || ''), MAX_OUT_TEXT);
      if (!result.text) {
        result.notes?.push('DOCX extracted text is empty; document may be mostly images.');
        result.needsOcr = true;
      }
      return jsonResponse(res, 200, result);
    }

    // Fallback: best-effort text decode
    result.text = safeString(normalizeText(bufferToUtf8(buf)), MAX_OUT_TEXT);
    if (!result.text) result.notes?.push('Unsupported format for parsing; OCR/AI fallback recommended.');
    return jsonResponse(res, 200, result);
  } catch (e: any) {
    return jsonResponse(res, 500, { ok: false, error: safeString(e?.message || String(e), 2000) });
  }
}

