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

/** Рядок містить dovolená/čerpání — беремо перший HH:MM (pdf.js інколи ламає структуру рядка). */
function pickVacationLoose(chunk: string): string | null {
  for (const line of chunk.split(/\n/)) {
    if (!/(dovolen|čerp|cerp|dovolena)/i.test(line)) continue;
    const m = line.match(/(\d{1,3}:\d{2})/);
    if (m) return m[1];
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

export function parseBremboTimesheetText(sourceText: string): { employees: BremboEmployee[]; parsedCount: number } {
  const text = String(sourceText || '');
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
    const vacation =
      pickTimeLine(chunk, /\d+\s*(Čerpání|Cerpani)\s+dovolen[ée]?\s*(\d+:\d{2})/i) ||
      pickTimeLine(chunk, /(Čerpání|Cerpani)\s+dovolen[ée]?\s*(\d+:\d{2})/i) ||
      pickTimeLine(chunk, /dovolen[áa]\s+hodiny\s*(\d+:\d{2})/i) ||
      pickTimeLine(chunk, /(?:čerpání|cerpani)\s+dovolen[^0-9]*(\d+:\d{2})/i) ||
      pickVacationLoose(chunk);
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

