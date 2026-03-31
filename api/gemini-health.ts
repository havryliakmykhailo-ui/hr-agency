import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenerativeAI } from '@google/generative-ai';

function json(res: ServerResponse, status: number, payload: any) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: IncomingMessage & { method?: string }, res: ServerResponse) {
  if (req.method !== 'GET') {
    json(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    json(res, 500, { ok: false, error: 'Missing GEMINI_API_KEY' });
    return;
  }

  const candidates = [
    process.env.GEMINI_MODEL,
    'gemini-flash-latest',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.5-pro',
  ].filter(Boolean);

  const genai = new GoogleGenerativeAI(apiKey);

  const results: Array<{ model: string; ok: boolean; error?: string }> = [];
  for (const name of candidates as string[]) {
    try {
      const model = genai.getGenerativeModel({ model: name });
      const r = await model.generateContent([{ text: 'ping' }]);
      const t = r.response.text();
      results.push({ model: name, ok: !!t });
    } catch (e: any) {
      results.push({ model: name, ok: false, error: String(e?.message || e) });
    }
  }

  json(res, 200, {
    ok: true,
    hasKey: true,
    modelCandidates: candidates,
    probes: results,
  });
}

