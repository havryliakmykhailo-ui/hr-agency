import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenerativeAI } from '@google/generative-ai';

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

function extractJsonFromText(text: string): any | null {
  if (!text || typeof text !== 'string') return null;
  const t = text.trim();
  // Fast path
  try {
    return JSON.parse(t);
  } catch {
    // ignore
  }

  // Scan for the first valid JSON object/array substring
  const starts: number[] = [];
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === '{' || ch === '[') starts.push(i);
  }
  for (const start of starts) {
    for (let end = t.length; end > start; end--) {
      const last = t[end - 1];
      if (last !== '}' && last !== ']') continue;
      const candidate = t.slice(start, end);
      try {
        return JSON.parse(candidate);
      } catch {
        // keep trying
      }
    }
  }
  return null;
}

async function pickModelAndRun(
  genai: GoogleGenerativeAI,
  modelCandidates: string[],
  runner: (modelName: string) => Promise<string>
): Promise<{ usedModel: string; text: string }> {
  let lastErr: any = null;
  for (const name of modelCandidates) {
    try {
      const text = await runner(name);
      return { usedModel: name, text };
    } catch (e: any) {
      lastErr = e;
      const msg = safeString(e?.message || String(e), 2000);
      // If model not found or not supported, try next
      if (/not found|is not supported|404/i.test(msg)) continue;
      // For transient/network errors, also try next
      if (/timeout|deadline|429|rate|temporarily|unavailable|5\d\d/i.test(msg)) continue;
      throw e;
    }
  }
  throw lastErr ?? new Error('All Gemini model candidates failed');
}

export default async function handler(req: IncomingMessage & { method?: string }, res: ServerResponse) {
  try {
    if (req.method !== 'POST') return jsonResponse(res, 405, { ok: false, error: 'Method Not Allowed' });

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) return jsonResponse(res, 500, { ok: false, error: 'Missing GEMINI_API_KEY/GOOGLE_API_KEY' });

    const body = await readJson(req);
    const mode = safeString(body?.mode, 50) || 'timesheet';
    const runId = safeString(body?.runId, 200) || `struct_${Date.now()}`;
    const userPrompt = safeString(body?.prompt, 80_000);
    const sourceText = safeString(body?.sourceText, 350_000);
    const tables = Array.isArray(body?.tables) ? body.tables : [];

    const modelCandidates = [
      safeString(process.env.GEMINI_MODEL, 200),
      'gemini-flash-latest',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash',
    ].filter(Boolean);

    const genai = new GoogleGenerativeAI(apiKey);

    const baseSchema =
      mode === 'timesheet'
        ? {
          employees: [
            {
              fullName: 'string',
              personalNumber: 'string|null',
              totalWorkedHours: 'H:MM or decimal hours|null',
              baseHours: 'H:MM or decimal|null',
              odpoledniHours_14_22: 'H:MM or decimal|null',
              nightHours: 'H:MM or decimal|null',
              saturdayHours: 'H:MM or decimal|null',
              sundayHours: 'H:MM or decimal|null',
              weekendHoursTotal: 'H:MM or decimal|null',
              holidayHours: 'H:MM or decimal|null',
              overtimeHours: 'H:MM or decimal|null',
              overtimeWeekendHours: 'H:MM or decimal|null',
              safetyBreakHours: 'H:MM or decimal|null',
              restBreakHours: 'H:MM or decimal|null',
              vacationHours: 'H:MM or decimal|null',
              sickLeaveHours: 'H:MM or decimal|null',
              prumerVydalek: 'number|null',
              obstacles: [{ kind: 'porucha|zivelne|ine|null', hoursOrDays: 'H:MM|number|null', percent: 'number|null' }],
              vyrobniPremie: 'number|null',
              vyrobniPremieEligible: 'boolean|null',
              premium: 'number|null',
              bonus: 'number|null',
              housingCompensation: 'number|null',
              otherBonuses: 'number|null',
              nepetrzityProvozBonusCzk: 'number|null',
              missingFields: ['string'],
            },
          ],
          missingGlobal: ['string'],
        }
        : mode === 'table_mapping'
          ? {
              version: '1',
              headerRowIndex: 'number',
              columnMapping: {
                // identity
                personalNumber: 'string|null',
                firstName: 'string|null',
                lastName: 'string|null',
                fullName: 'string|null',
                workplace: 'string|null',

                // hours
                baseHours: 'string|null',
                totalWorkedHours: 'string|null',
                nightHours: 'string|null',
                weekendHoursTotal: 'string|null',
                saturdayHours: 'string|null',
                sundayHours: 'string|null',
                holidayHours: 'string|null',
                overtimeHours: 'string|null',
                overtimeWeekendHours: 'string|null',
                vacationHours: 'string|null',
                sickLeaveHours: 'string|null',
                safetyBreakHours: 'string|null',
                restBreakHours: 'string|null',

                // money (numeric columns)
                hourlyRate: 'string|null',
                gross: 'string|null',
                net: 'string|null',
                prumerVydalek: 'string|null',
                premium: 'string|null',
                bonus: 'string|null',
                housingCompensation: 'string|null',
                nepetrzityProvozBonusCzk: 'string|null',

                // aggregates: list of column names
                otherBonuses: ['string'],
                deductions: ['string'],
                rawKeep: ['string'],
              },
              notes: ['string'],
              missingGlobal: ['string'],
            }
          : {
              extracted: 'object',
            };

    const prompt = [
      'You extract structured data from payroll/timesheet files.',
      'Return ONLY valid JSON. No markdown. No commentary.',
      'Never invent missing values; use null and list missingFields/missingGlobal.',
      'Timesheet layout: typically ONE employee page OR one "Pracovní list" / wage block per person — that block contains ALL wage rows and hours for THAT person only.',
      'Output: one object per employee in `employees[]`. Each object must include every field you can read from THAT person\'s page/block only — never copy the same numeric row to multiple employees.',
      'If the PDF has N distinct employee sections (different Zaměstnanec / name / Osobní číslo), `employees` MUST have length N with matching names and personalNumber per section.',
      'Hour fields may be "H:MM" strings OR decimal hours as numbers — both are valid.',
      'Czech label → JSON key (timesheet):',
      'Čerpání dovolené / dovolená hodiny / účet 210 in wage table (Hod/Měna column, e.g. 15:00) → vacationHours (always fill vacationHours; do not put the only copy under a Czech-only key).',
      'Přestávka na odpočinek (rest break, not safety) → restBreakHours.',
      'Příplatek odpolední / odpolední směna 14:00–22:00 → odpoledniHours_14_22.',
      'Příplatek noc / noční hodiny → nightHours.',
      'bezpečnostní přestávka v pauze / bez. přest. v pauze → safetyBreakHours.',
      'Příplatek za práci SO+NE / víkend (combined if only total given) → weekendHoursTotal OR saturdayHours + sundayHours.',
      'Bonus za nepřetržitý provoz (CZK amount if stated) → nepetrzityProvozBonusCzk.',
      'Follow the factory user prompt for calculation rules; your job here is extraction into this schema.',
      `Mode: ${mode}.`,
      '',
      '## Output JSON schema (shape example):',
      JSON.stringify(baseSchema),
      '',
      '## Factory rules / user prompt (must follow):',
      userPrompt || '(none)',
      '',
      '## Source text (parsed from file):',
      sourceText || '(empty)',
      '',
      tables?.length
        ? '## Source tables (CSV):\n' + tables
            .slice(0, 6)
            .map((t: any, idx: number) => `--- TABLE ${idx + 1}: ${safeString(t?.name, 120) || 'Sheet'} ---\n${safeString(t?.csv, 40_000)}`)
            .join('\n\n')
        : '',
    ].filter(Boolean).join('\n');

    const { usedModel, text } = await pickModelAndRun(genai, modelCandidates, async (modelName) => {
      const model = genai.getGenerativeModel({
        model: modelName,
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      });
      const r = await model.generateContent([{ text: prompt }]);
      return r.response.text();
    });

    const parsed = extractJsonFromText(text);
    if (!parsed) {
      return jsonResponse(res, 502, {
        ok: false,
        error: 'Model returned non-JSON output',
        runId,
        model: usedModel,
        rawSnippet: safeString(text, 4000),
      });
    }

    return jsonResponse(res, 200, { ok: true, runId, mode, model: usedModel, result: parsed });
  } catch (e: any) {
    return jsonResponse(res, 500, { ok: false, error: safeString(e?.message || String(e), 2000) });
  }
}

