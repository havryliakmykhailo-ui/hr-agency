export type GeminiOcrMode = 'timesheet' | 'document';

export async function fileToDataUrl(file: File): Promise<string> {
  return await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(new Error('FileReader failed'));
    r.readAsDataURL(file);
  });
}

export async function geminiOcr<T = any>(args: {
  mode: GeminiOcrMode;
  file: File;
  prompt: string;
  runId: string;
  includeTranscript?: boolean;
}): Promise<T> {
  // Guard against very large payloads (Vercel timeouts). Prefer parse+structure for text-based files.
  const MAX_BYTES_FOR_OCR = 7_000_000; // ~7MB raw file; base64 is larger
  if (args.file.size > MAX_BYTES_FOR_OCR) {
    throw new Error(`Файл завеликий для OCR (${Math.round(args.file.size / 1024 / 1024)}MB). Спробуйте PDF з текстом або зменште файл/кількість сторінок.`);
  }

  const dataUrl = await fileToDataUrl(args.file);
  const res = await fetch('/api/gemini-ocr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: args.mode,
      dataUrl,
      prompt: args.prompt,
      runId: args.runId,
      includeTranscript: Boolean(args.includeTranscript),
    }),
  });
  const raw = await res.text();
  const json = (() => {
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  if (!res.ok || !json?.ok) {
    const serverMsg =
      json?.error ||
      json?.message ||
      (typeof raw === 'string' && raw.trim() ? raw.slice(0, 400) : null);
    throw new Error(serverMsg || `OCR failed (${res.status})`);
  }

  return json as T;
}

export async function parseFile(args: { file: File }): Promise<{
  text: string;
  tables: { name: string; csv: string }[];
  needsOcr?: boolean;
  notes?: string[];
  meta?: any;
}> {
  const dataUrl = await fileToDataUrl(args.file);
  const res = await fetch('/api/parse-file', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dataUrl,
      fileName: args.file.name,
    }),
  });

  const raw = await res.text();
  const json = (() => {
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  if (!res.ok || !json?.ok) {
    const serverMsg =
      json?.error ||
      json?.message ||
      (typeof raw === 'string' && raw.trim() ? raw.slice(0, 400) : null);
    throw new Error(serverMsg || `Parse failed (${res.status})`);
  }

  return {
    text: String(json.text || ''),
    tables: Array.isArray(json.tables) ? json.tables : [],
    needsOcr: Boolean(json.needsOcr),
    notes: Array.isArray(json.notes) ? json.notes : undefined,
    meta: json.meta,
  };
}

export async function geminiStructure<T = any>(args: {
  mode: GeminiOcrMode;
  sourceText: string;
  tables?: { name: string; csv: string }[];
  prompt: string;
  runId: string;
}): Promise<T> {
  const res = await fetch('/api/gemini-structure', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: args.mode,
      runId: args.runId,
      prompt: args.prompt,
      sourceText: args.sourceText,
      tables: args.tables || [],
    }),
  });

  const raw = await res.text();
  const json = (() => {
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  if (!res.ok || !json?.ok) {
    const serverMsg =
      json?.error ||
      json?.message ||
      (typeof raw === 'string' && raw.trim() ? raw.slice(0, 400) : null);
    throw new Error(serverMsg || `Structuring failed (${res.status})`);
  }

  return json.result as T;
}

