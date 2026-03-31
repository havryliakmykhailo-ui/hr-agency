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
}): Promise<T> {
  const dataUrl = await fileToDataUrl(args.file);
  const res = await fetch('/api/gemini-ocr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: args.mode,
      dataUrl,
      prompt: args.prompt,
      runId: args.runId,
    }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `OCR failed (${res.status})`);
  }
  return json.result as T;
}

