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

export default async function handler(req: IncomingMessage & { method?: string }, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: 'Method Not Allowed' }));
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: 'Missing GEMINI_API_KEY' }));
    return;
  }

  let body: any;
  try {
    body = await readJson(req);
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: 'Invalid JSON' }));
    return;
  }

  const mode = (body?.mode as OcrMode) || 'timesheet';
  const runId = safeString(body?.runId || 'run');

  const dataUrl = safeString(body?.dataUrl);
  const parts = extractDataUrlParts(dataUrl);
  if (!parts) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: 'dataUrl must be base64 data URL' }));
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

    let lastErr: any = null;
    let usedModel: string | null = null;
    let text: string | null = null;

    for (const modelName of modelCandidates) {
      try {
        const model = genai.getGenerativeModel({
          model: modelName,
          generationConfig: { responseMimeType: 'application/json', temperature: 0 },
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

        text = result.response.text();
        usedModel = modelName;
        break;
      } catch (e: any) {
        lastErr = e;
        // If the model is not found, try the next candidate.
        const msg = String(e?.message || '');
        if (msg.includes('404') || msg.includes('models/') || msg.includes('not found')) {
          continue;
        }
        // For other errors (quota, permissions, etc.) fail fast.
        throw e;
      }
    }

    if (!text || !usedModel) {
      throw lastErr || new Error('No compatible Gemini model found');
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        ok: true,
        runId,
        mode,
        model: usedModel,
        result: JSON.parse(text),
      })
    );
  } catch (e: any) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        ok: false,
        runId,
        error: e?.message || 'Gemini OCR failed',
      })
    );
  }
}

