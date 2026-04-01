export type BremboEmployee = {
  fullName: string;
  personalNumber: string | null;
  totalWorkedHours: string | null;
  baseHours: string | null;
  odpoledniHours_14_22: string | null;
  nightHours: string | null;
  saturdayHours: string | null;
  sundayHours: string | null;
  holidayHours: string | null;
  overtimeHours: string | null;
  overtimeWeekendHours: string | null;
  safetyBreakHours: string | null;
  vacationHours: string | null;
  restBreakHours: string | null;
  obstacles: { kind: 'porucha' | 'zivelne' | 'ine' | null; hoursOrDays: string | number | null; percent: number | null }[];
  vyrobniPremie: number | null;
  vyrobniPremieEligible: boolean | null;
  missingFields: string[];
};

function pickTimeLine(block: string, re: RegExp): string | null {
  const m = re.exec(block);
  if (!m) return null;
  // Some regexes include helper capturing groups; pick the last captured group that looks like HH:MM.
  for (let i = m.length - 1; i >= 1; i--) {
    const v = String(m[i] || '').trim();
    if (/^\d+:\d{2}$/.test(v)) return v;
  }
  return null;
}

/**
 * Таблиця «Učet / Mzdové složky / Hod / Směny»: рядок 210 «Čerpání dovolené» → час у Hod/Měna (15:00).
 * pdf.js часто рве колонки: час опиняється на наступному рядку або після мітки.
 */
function pickVacationFromMzdoveTable(chunk: string): string | null {
  const rawLines = chunk.split(/\n/);
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (!line) continue;

    const isVacationRow =
      /(?:čerp|cerp)[a-záéěíóúůý]*\s+dovolen/i.test(line) ||
      (/\b210\b/.test(line) && /(?:čerp|cerp|dovolen)/i.test(line));

    if (!isVacationRow) continue;

    const labelIdx = line.search(/(?:čerp|cerp)[a-záéěíóúůý]*\s+dovolen/i);
    if (labelIdx >= 0) {
      const tail = line.slice(labelIdx);
      const afterLabel = tail.match(/(\d{1,3}:\d{2})/);
      if (afterLabel) return afterLabel[1];
    }

    const timesOnLine = line.match(/(\d{1,3}:\d{2})/g);
    if (timesOnLine?.length && /\b210\b/.test(line)) {
      return timesOnLine[0];
    }

    for (let j = 1; j <= 5 && i + j < rawLines.length; j++) {
      const next = rawLines[i + j].trim();
      if (/^\d{1,3}:\d{2}$/.test(next)) return next;
      const m = next.match(/(\d{1,3}:\d{2})/);
      if (m) return m[1];
    }
  }
  return null;
}

/** Рядок містить dovolená/čerpání — беремо перший HH:MM (pdf.js інколи ламає структуру рядка). */
function pickVacationLoose(chunk: string): string | null {
  const lines = chunk.split(/\n/);
  const tryLine = (line: string, allowNext: boolean, idx: number): string | null => {
    const m = line.match(/(\d{1,3}:\d{2})/);
    if (m) return m[1];
    if (!allowNext) return null;
    for (let j = 1; j <= 3 && idx + j < lines.length; j++) {
      const next = lines[idx + j].trim();
      if (/^\d{1,3}:\d{2}$/.test(next)) return next;
      const m2 = next.match(/^(\d{1,3}:\d{2})\b/);
      if (m2) return m2[1];
    }
    return null;
  };
  // Спочатку рядки, де явно «čerpání» + «dovolen», щоб не взяти випадковий час з іншого рядка
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!/(?:čerp|cerp)[a-záéěíóúůý]*\s+dovolen/i.test(line)) continue;
    const got = tryLine(line, true, i);
    if (got) return got;
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!/(dovolen|čerp|cerp|dovolena)/i.test(line)) continue;
    const got = tryLine(line, true, i);
    if (got) return got;
  }
  return null;
}

function pickTextLine(block: string, re: RegExp): string | null {
  const m = re.exec(block);
  if (!m) return null;
  // Prefer the last non-empty captured group (support regexes with helper groups).
  for (let i = m.length - 1; i >= 1; i--) {
    const v = String(m[i] || '').trim();
    if (v) return v;
  }
  return null;
}

/** Усі regex для «Čerpání dovolené» / účet 210 — для повторного застосування до фрагмента одного працівника. */
export function resolveVacationHoursString(chunk: string): string | null {
  const c = String(chunk || '');
  return (
    pickTimeLine(c, /\b210\b[^\n]{0,200}?(?:Čerpání|Cerpani)\s+dovolen[éeaá]?\s*(\d{1,3}:\d{2})/i) ||
    pickTimeLine(c, /\d+\s*(Čerpání|Cerpani)\s+dovolen[éeaá]?\s*(\d{1,3}:\d{2})/i) ||
    pickTimeLine(c, /(Čerpání|Cerpani)\s+dovolen[éeaá]?\s*(\d{1,3}:\d{2})/i) ||
    pickVacationFromMzdoveTable(c) ||
    pickTimeLine(c, /dovolen[áa]\s+hodiny\s*(\d{1,3}:\d{2})/i) ||
    pickTimeLine(c, /(?:čerpání|cerpani)\s+dovolen[^0-9:]*(\d{1,3}:\d{2})/i) ||
    pickVacationLoose(c)
  );
}

const normWorkerKey = (s: string) =>
  (s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Текст між «Zaměstnanec:» і наступним таким же заголовком, де в початку фрагмента є ім’я працівника.
 * Якщо AI не поклав vacationHours у JSON, можна ще раз витягнути čerpání з сирого тексту.
 */
export function sliceWorkerTimesheetChunk(fullText: string, workerName: string): string | null {
  const text = String(fullText || '');
  const parts = normWorkerKey(workerName)
    .split(/\s+/)
    .filter((p) => p.length >= 2);
  if (!parts.length) return null;

  const reStart = /(Zaměstnanec|Zamestnanec):/gi;
  const starts: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = reStart.exec(text)) !== null) {
    starts.push(m.index);
  }
  if (!starts.length) return null;

  for (let i = 0; i < starts.length; i++) {
    const chunk = text.slice(starts[i], starts[i + 1] ?? text.length);
    const head = normWorkerKey(chunk.slice(0, 520));
    if (parts.every((p) => head.includes(p))) return chunk;
  }
  return null;
}

export function parseBremboTimesheetText(sourceText: string): { employees: BremboEmployee[]; parsedCount: number } {
  const text = String(sourceText || '');
  // Одна «сторінка» працівника = блок від Zaměstnanec: до наступного; у блоці — усі mzdové řádkи для цієї людини.
  // pdf.js extraction often removes the repeated header; "Zaměstnanec:" is the most stable record delimiter.
  const employeeStarts: number[] = [];
  const reStart = /(Zaměstnanec|Zamestnanec):/gi;
  for (;;) {
    const m = reStart.exec(text);
    if (!m) break;
    employeeStarts.push(m.index);
  }
  const chunks = employeeStarts.length
    ? employeeStarts.map((start, idx) => text.slice(start, employeeStarts[idx + 1] ?? text.length).trim()).filter(Boolean)
    : text.split(/(Pracovní list zaměstnance|Pracovni list zamestnance)/i).map(s => s.trim()).filter(Boolean);

  const employees: BremboEmployee[] = [];

  for (const chunk of chunks) {
    // Some extractors collapse whitespace so the name and "Osobní číslo" may appear on the same line without tabs/spaces.
    const name =
      pickTextLine(chunk, /(Zaměstnanec|Zamestnanec):\s*(.*?)\s*(Osobní číslo|Osobni cislo):/i) ||
      pickTextLine(chunk, /(Zaměstnanec|Zamestnanec):\s*([^\n\r]+?)\s+(?:Osobní|Osobni|Období|Obdobi):/i);
    if (!name) continue;
    const personalNumber = pickTextLine(chunk, /(Osobní číslo|Osobni cislo):\s*([0-9]+)/i);

    // Allow both normal whitespace and collapsed text (no spaces between label and value).
    const totalWorkedHours = pickTimeLine(chunk, /(Celková odpracovaná doba|Celkova odpracovana doba)\s*(\d+:\d{2})/i);
    const baseHours = pickTimeLine(chunk, /10010\s*Hodinová mzda\s*(\d+:\d{2})/i);
    const odpoledni = pickTimeLine(chunk, /1319\s*(Příplatek odpolední|Priplatek odpoledni)\s*(\d+:\d{2})/i);
    const night = pickTimeLine(chunk, /11100\s*(Příplatek noc|Priplatek noc)\s*(\d+:\d{2})/i);
    const safety = pickTimeLine(chunk, /11145\s*bezp\.\s*(přest\.|prest\.)\s*v pauze\s*(\d+:\d{2})/i);
    const overtime25 = pickTimeLine(chunk, /11171\s*(Přesčas|Prescas)\s*25%\s*bez tarifu\s*(\d+:\d{2})/i);
    const overtimeWeekend50 = pickTimeLine(chunk, /11174\s*(Přesčas|Prescas)\s*50%\s*SO\+NE\s*(\d+:\d{2})/i);
    const weekendTotal = pickTimeLine(chunk, /11510\s*(Příplatek za práci|Priplatek za praci)\s*SO,\s*NE\s*(\d+:\d{2})/i);
    /** Čerpání dovolené (účet 210) → vacationHours / «доволенá» у застосунку */
    const vacation = resolveVacationHoursString(chunk);
    const restBreak =
      pickTimeLine(
        chunk,
        /(?:Přestávka|Prestavka)\s+na\s+(?:odpočinek|odpocinek)\s*(\d+:\d{2})/i
      ) || pickTimeLine(chunk, /prestavka\s+na\s+odpocinek\s*(\d+:\d{2})/i);

    // This format gives weekend total (SO+NE) but doesn't separate Saturday vs Sunday.
    const missingFields: string[] = [];
    if (!totalWorkedHours) missingFields.push('totalWorkedHours');
    if (!baseHours) missingFields.push('baseHours');
    if (!odpoledni) missingFields.push('odpoledniHours_14_22');
    if (!night) missingFields.push('nightHours');
    if (!safety) missingFields.push('safetyBreakHours');
    if (!overtime25) missingFields.push('overtimeHours');
    // saturday/sunday split not available deterministically
    // We only know SO+NE total; store it in saturdayHours as "weekendTotal" carrier and keep sundayHours null.
    // This prevents losing the weekend hours completely while still being explicit that the split is missing.
    if (!weekendTotal) missingFields.push('saturdayHours');
    missingFields.push('sundayHours'); // split is missing even if total exists
    missingFields.push('holidayHours');
    missingFields.push('obstacles');
    missingFields.push('vyrobniPremie');
    if (!vacation) missingFields.push('vacationHours');
    if (!restBreak) missingFields.push('restBreakHours');

    employees.push({
      fullName: name,
      personalNumber: personalNumber || null,
      totalWorkedHours,
      baseHours,
      odpoledniHours_14_22: odpoledni,
      nightHours: night,
      // Weekend total (SO+NE) is stored here as a carrier value; sundayHours remains null.
      saturdayHours: weekendTotal,
      sundayHours: null,
      holidayHours: null,
      overtimeHours: overtime25,
      overtimeWeekendHours: overtimeWeekend50,
      safetyBreakHours: safety,
      vacationHours: vacation,
      restBreakHours: restBreak,
      obstacles: [],
      vyrobniPremie: null,
      vyrobniPremieEligible: null,
      missingFields,
    });

    // Note: weekendTotal is stored in saturdayHours; do not add extra fields.
  }

  return { employees, parsedCount: employees.length };
}

