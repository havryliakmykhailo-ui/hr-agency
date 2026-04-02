import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenerativeAI } from '@google/generative-ai';

type OcrMode = 'timesheet' | 'document';

function readJson(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function safeString(x: unknown, max = 4_000_000): string {
  const s = typeof x === 'string' ? x : '';
  return s.length > max ? s.slice(0, max) : s;
}

function extractDataUrlParts(dataUrl: string): { mimeType: string; base64: string } | null {
  const m = /^data:([^;]+);base64,(.+)$/i.exec(dataUrl);
  if (!m) return null;
  return { mimeType: m[1], base64: m[2] };
}

function jsonResponse(res: ServerResponse, statusCode: number, payload: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function extractJsonFromText(text: string): any | null {
  const s = (text || '').trim();
  if (!s) return null;

  // Fast path
  try {
    return JSON.parse(s);
  } catch {
    // continue
  }

  // Try to extract the first JSON object/array substring.
  const firstObj = s.indexOf('{');
  const firstArr = s.indexOf('[');
  let start = -1;
  if (firstObj === -1) start = firstArr;
  else if (firstArr === -1) start = firstObj;
  else start = Math.min(firstObj, firstArr);
  if (start === -1) return null;

  const open = s[start];
  const close = open === '{' ? '}' : ']';

  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        const candidate = s.slice(start, i + 1);
        try {
          return JSON.parse(candidate);
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}

async function generateWithModel(genai: GoogleGenerativeAI, modelName: string, parts: { mimeType: string; base64: string }, prompt: string, responseMimeType?: string) {
  const model = genai.getGenerativeModel({
    model: modelName,
    generationConfig: responseMimeType
      ? { responseMimeType, temperature: 0 }
      : { temperature: 0 },
  });

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType: parts.mimeType,
        data: parts.base64,
      },
    },
    { text: prompt },
  ]);

  return result.response.text();
}

async function pickModelAndRun(
  genai: GoogleGenerativeAI,
  modelCandidates: string[],
  runner: (modelName: string) => Promise<string>
): Promise<{ usedModel: string; text: string }> {
  let lastErr: any = null;
  for (const modelName of modelCandidates) {
    try {
      const text = await runner(modelName);
      return { usedModel: modelName, text };
    } catch (e: any) {
      lastErr = e;
      const msg = String(e?.message || '');
      if (msg.includes('404') || msg.includes('models/') || msg.includes('not found')) continue;
      throw e;
    }
  }
  throw lastErr || new Error('No compatible Gemini model found');
}

export default async function handler(req: IncomingMessage & { method?: string }, res: ServerResponse) {
  if (req.method !== 'POST') {
    jsonResponse(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    jsonResponse(res, 500, { ok: false, error: 'Missing GEMINI_API_KEY' });
    return;
  }

  let body: any;
  try {
    body = await readJson(req);
  } catch {
    jsonResponse(res, 400, { ok: false, error: 'Invalid JSON' });
    return;
  }

  const mode = (body?.mode as OcrMode) || 'timesheet';
  const runId = safeString(body?.runId || 'run');
  const includeTranscript = Boolean(body?.includeTranscript);

  const dataUrl = safeString(body?.dataUrl);
  const parts = extractDataUrlParts(dataUrl);
  if (!parts) {
    jsonResponse(res, 400, { ok: false, runId, error: 'dataUrl must be base64 data URL' });
    return;
  }

  // Guard: very large payloads often time out on serverless.
  // Approx bytes = base64Len * 3/4.
  const approxBytes = Math.floor(parts.base64.length * 0.75);
  const maxBytes = Number(process.env.OCR_MAX_BYTES || 7_000_000); // ~7MB default
  if (approxBytes > maxBytes) {
    jsonResponse(res, 413, {
      ok: false,
      runId,
      mode,
      error: `File too large for OCR in one request (~${approxBytes} bytes). Please upload a smaller PDF or an image (PNG/JPG), or split the PDF.`,
    });
    return;
  }

  const userPrompt = safeString(body?.prompt, 50_000);

  const sys = [
    'You are an OCR+information-extraction engine.',
    'Return ONLY valid JSON.',
    'Do not include markdown fences or commentary.',
    'Never invent missing values: use null and list them in missingFields array.',
  ].join(' ');

  const baseSchema =
    mode === 'timesheet'
      ? {
          employees: [
            {
              fullName: 'string',
              personalNumber: 'string|null',
              month: 'YYYY-MM|null',
              model: 'string|null',
              totalWorkedHours: 'H:MM|null',
              baseHours: 'H:MM|null',
              odpoledniHours_14_22: 'H:MM|null',
              nightHours: 'H:MM|null',
              saturdayHours: 'H:MM|null',
              sundayHours: 'H:MM|null',
              holidayHours: 'H:MM|null',
              overtimeHours: 'H:MM|null',
              overtimeWeekendHours: 'H:MM|null',
              safetyBreakHours: 'H:MM|null',
              obstacles: {
                kind: 'porucha|zivelne|jine|null',
                hoursOrDays: 'H:MM|days|null',
                percent: '80|60|100|null',
              },
              vyrobniPremie: 'number|null',
              vyrobniPremieEligible: 'boolean|null',
              missingFields: ['string'],
              rawSignals: {
                lines: ['string'],
              },
            },
          ],
          missingGlobal: ['string'],
        }
      : {
          docType: 'PASSPORT|VISA|INSURANCE|EU_PASS|OTHER|null',
          number: 'string|null',
          expiryDate: 'YYYY-MM-DD|null',
          birthDate: 'YYYY-MM-DD|null',
          fullName: 'string|null',
          missingFields: ['string'],
          rawSignals: { lines: ['string'] },
        };

  const prompt = [
    sys,
    'JSON schema example (keys required, values may be null):',
    JSON.stringify(baseSchema),
    'User extraction rules:',
    userPrompt || '(no extra rules)',
  ].join('\n');

  try {
    const genai = new GoogleGenerativeAI(apiKey);
    const modelCandidates = [
      safeString(process.env.GEMINI_MODEL || ''),
      'gemini-flash-latest',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.5-pro',
    ].filter(Boolean);

    // Two-stage flow for TIMESHEET:
    // 1) OCR/Transcribe to plain text (more stable than forcing JSON with multimodal output)
    // 2) Summarize/structure into strict JSON from the transcript (text-only reasoning)
    if (mode === 'timesheet') {
      const stage1Prompt = [
        'You are extracting text from a timesheet / employee working sheet document.',
        'Return ONLY plain text. No JSON, no markdown.',
        'Focus on lines that include:',
        '- Zaměstnanec, Osobní číslo, Období, Model, Středisko',
        '- Celková odpracovaná doba, Hodinová mzda, Příplatek odpolední, Příplatek noc, Přesčas, Příplatek za práci SO, NE, bezp. přest.',
        '- Any lines about překážky / prostoje and výrobní prémie if present.',
        'Keep original Czech labels and the numeric values (H:MM).',
      ].join('\n');

      // Prefer the fastest model for stage 1 to reduce timeouts.
      const stage1Candidates = ['gemini-2.5-flash-lite', 'gemini-flash-latest', ...modelCandidates].filter(Boolean);
      const { usedModel: usedStage1Model, text: transcriptRaw } = await pickModelAndRun(genai, stage1Candidates, async (modelName) => {
        return await generateWithModel(genai, modelName, parts, stage1Prompt, 'text/plain');
      });

      // Keep transcript bounded for stage 2 latency.
      const transcript = safeString(transcriptRaw, 120_000);
      const transcriptSnippet = safeString(transcript, 12_000);

      const stage2Sys = [
        'You are an information-extraction engine.',
        'Return ONLY valid JSON.',
        'Never invent missing values: use null and list them in missingFields arrays.',
      ].join(' ');

      const stage2Prompt = [
        stage2Sys,
        'Each employee page or distinct "Pracovní list" block in the transcript → exactly one object in employees[] with ALL fields for that person only; never copy the same wage row to two employees.',
        'JSON schema example (keys required, values may be null):',
        JSON.stringify(baseSchema),
        'Use ONLY this transcript as source-of-truth:',
        transcript,
        'User extraction rules:',
        userPrompt || '(no extra rules)',
      ].join('\n');

      const modelForStage2 = genai.getGenerativeModel({
        model: usedStage1Model,
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      });

      const r2 = await modelForStage2.generateContent([{ text: stage2Prompt }]);
      const t2 = r2.response.text();
      const parsed = extractJsonFromText(t2);

      if (!parsed) {
        jsonResponse(res, 502, {
          ok: false,
          runId,
          mode,
          model: usedStage1Model,
          error: 'Model returned non-JSON output',
          rawSnippet: safeString(t2, 2000),
          transcriptSnippet: safeString(transcript, 2000),
        });
        return;
      }

      jsonResponse(res, 200, {
        ok: true,
        runId,
        mode,
        model: usedStage1Model,
        result: parsed,
        transcriptSnippet: includeTranscript ? transcriptSnippet : undefined,
      });
      return;
    }

    // Single-stage flow for DOCUMENT (still ok with JSON extraction fallback).
    const { usedModel, text } = await pickModelAndRun(genai, modelCandidates, async (modelName) => {
      return await generateWithModel(genai, modelName, parts, prompt, 'application/json');
    });

    const parsed = extractJsonFromText(text);
    if (!parsed) {
      jsonResponse(res, 502, {
        ok: false,
        runId,
        mode,
        model: usedModel,
        error: 'Model returned non-JSON output',
        rawSnippet: safeString(text, 2000),
      });
      return;
    }

    jsonResponse(res, 200, { ok: true, runId, mode, model: usedModel, result: parsed });
  } catch (e: any) {
    jsonResponse(res, 500, { ok: false, runId, mode, error: e?.message || 'Gemini OCR failed' });
  }
}

