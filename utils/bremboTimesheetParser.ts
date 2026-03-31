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
  obstacles: { kind: 'porucha' | 'zivelne' | 'ine' | null; hoursOrDays: string | number | null; percent: number | null }[];
  vyrobniPremie: number | null;
  vyrobniPremieEligible: boolean | null;
  missingFields: string[];
};

function pickTimeLine(block: string, re: RegExp): string | null {
  const m = re.exec(block);
  if (!m) return null;
  const v = (m[1] || '').trim();
  return /^\d+:\d{2}$/.test(v) ? v : null;
}

function pickTextLine(block: string, re: RegExp): string | null {
  const m = re.exec(block);
  return m ? String(m[1] || '').trim() : null;
}

export function parseBremboTimesheetText(sourceText: string): { employees: BremboEmployee[]; parsedCount: number } {
  const text = String(sourceText || '');
  const chunks = text.split(/Pracovní list zaměstnance/i).map(s => s.trim()).filter(Boolean);

  const employees: BremboEmployee[] = [];

  for (const chunk of chunks) {
    // Some extractors collapse whitespace so the name and "Osobní číslo" may appear on the same line without tabs/spaces.
    const name = pickTextLine(chunk, /Zaměstnanec:\s*(.*?)\s*Osobní číslo:/i) || pickTextLine(chunk, /Zaměstnanec:\s*([^\n\r]+?)\s+(?:Osobní|Období):/i);
    if (!name) continue;
    const personalNumber = pickTextLine(chunk, /Osobní číslo:\s*([0-9]+)/i);

    // Allow both normal whitespace and collapsed text (no spaces between label and value).
    const totalWorkedHours = pickTimeLine(chunk, /Celková odpracovaná doba\s*(\d+:\d{2})/i);
    const baseHours = pickTimeLine(chunk, /10010\s*Hodinová mzda\s*(\d+:\d{2})/i);
    const odpoledni = pickTimeLine(chunk, /1319\s*Příplatek odpolední\s*(\d+:\d{2})/i);
    const night = pickTimeLine(chunk, /11100\s*Příplatek noc\s*(\d+:\d{2})/i);
    const safety = pickTimeLine(chunk, /11145\s*bezp\.\s*přest\.\s*v pauze\s*(\d+:\d{2})/i);
    const overtime25 = pickTimeLine(chunk, /11171\s*Přesčas 25%\s*bez tarifu\s*(\d+:\d{2})/i);
    const overtimeWeekend50 = pickTimeLine(chunk, /11174\s*Přesčas 50%\s*SO\+NE\s*(\d+:\d{2})/i);
    const weekendTotal = pickTimeLine(chunk, /11510\s*Příplatek za práci SO,\s*NE\s*(\d+:\d{2})/i);

    // This format gives weekend total (SO+NE) but doesn't separate Saturday vs Sunday.
    const missingFields: string[] = [];
    if (!totalWorkedHours) missingFields.push('totalWorkedHours');
    if (!baseHours) missingFields.push('baseHours');
    if (!odpoledni) missingFields.push('odpoledniHours_14_22');
    if (!night) missingFields.push('nightHours');
    if (!safety) missingFields.push('safetyBreakHours');
    if (!overtime25) missingFields.push('overtimeHours');
    // saturday/sunday split not available deterministically
    if (!weekendTotal) {
      missingFields.push('saturdayHours');
      missingFields.push('sundayHours');
    } else {
      missingFields.push('saturdayHours'); // split is missing even if total exists
      missingFields.push('sundayHours');   // split is missing even if total exists
    }
    missingFields.push('holidayHours');
    missingFields.push('obstacles');
    missingFields.push('vyrobniPremie');

    employees.push({
      fullName: name,
      personalNumber: personalNumber || null,
      totalWorkedHours,
      baseHours,
      odpoledniHours_14_22: odpoledni,
      nightHours: night,
      // We only know SO+NE total; keep split null and let UI/model handle if needed
      saturdayHours: null,
      sundayHours: null,
      holidayHours: null,
      overtimeHours: overtime25,
      overtimeWeekendHours: overtimeWeekend50,
      safetyBreakHours: safety,
      obstacles: [],
      vyrobniPremie: null,
      vyrobniPremieEligible: null,
      missingFields,
    });

    // Add weekend total as a soft hint in missingFields if present
    if (weekendTotal) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (employees[employees.length - 1] as any).weekendHoursTotal = weekendTotal;
    }
  }

  return { employees, parsedCount: employees.length };
}

