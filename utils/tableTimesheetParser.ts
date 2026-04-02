type ParsedEmployee = {
  fullName: string;
  personalNumber?: string | null;
  totalWorkedHours?: string | number | null;
  baseHours?: string | number | null;
  hourlyRate?: number | null;
  net?: number | null;
  gross?: number | null;
  weekendHoursTotal?: string | number | null;
  nightHours?: string | number | null;
  holidayHours?: string | number | null;
  overtimeHours?: string | number | null;
  vacationHours?: string | number | null;
  sickLeaveHours?: string | number | null;
  premium?: number | null;
  bonus?: number | null;
  otherBonuses?: number | null;
  housingCompensation?: number | null;
  missingFields?: string[];
};

function norm(s: string) {
  return (s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseNum(v: string | null | undefined): number | null {
  if (v == null) return null;
  const t = String(v).trim();
  if (!t) return null;
  const n = parseFloat(t.replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function pickCol(headers: string[], patterns: RegExp[]): number {
  const h = headers.map((x) => norm(x));
  for (const re of patterns) {
    const idx = h.findIndex((x) => re.test(x));
    if (idx >= 0) return idx;
  }
  return -1;
}

// Very small CSV parser: handles quoted fields with commas.
function parseCsvRows(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    const next = csv[i + 1];
    if (inQ) {
      if (ch === '"' && next === '"') {
        cur += '"';
        i++;
        continue;
      }
      if (ch === '"') {
        inQ = false;
        continue;
      }
      cur += ch;
      continue;
    }
    if (ch === '"') {
      inQ = true;
      continue;
    }
    if (ch === ',') {
      row.push(cur);
      cur = '';
      continue;
    }
    if (ch === '\n') {
      row.push(cur);
      cur = '';
      // skip empty trailing row
      if (row.some((c) => String(c || '').trim() !== '')) rows.push(row);
      row = [];
      continue;
    }
    if (ch === '\r') continue;
    cur += ch;
  }
  row.push(cur);
  if (row.some((c) => String(c || '').trim() !== '')) rows.push(row);
  return rows;
}

export function parseTimesheetTableToEmployees(args: { csv: string; factoryPrompt?: string }): ParsedEmployee[] {
  const rows = parseCsvRows(args.csv || '');
  if (rows.length < 2) return [];
  const header = rows[0].map((x) => String(x || '').trim());

  const colName = pickCol(header, [/zamestnanec|employee|jmeno|name|pracovnik/, /prijmeni/, /full name/]);
  const colPersonal = pickCol(header, [/osobni\s*cislo|osobni|personal\s*number|employee\s*no|id/]);
  const colHours = pickCol(header, [/celkova.*odprac|total.*hours|odpracovane.*hod|hours\s*total/]);
  const colBaseHours = pickCol(header, [/zakladn.*hod|base\s*hours|regular\s*hours/]);
  const colRate = pickCol(header, [/hodinov.*mzda|hourly\s*rate|rate/]);
  const colNet = pickCol(header, [/net\b|cisteho|k\s*vyplate|do\s*vyplaty/]);
  const colGross = pickCol(header, [/gross|brutto|hrubeho/]);

  const out: ParsedEmployee[] = [];
  for (const r of rows.slice(1)) {
    const fullName = colName >= 0 ? String(r[colName] || '').trim() : '';
    const personalNumber = colPersonal >= 0 ? String(r[colPersonal] || '').trim() : '';
    // Skip empty rows
    if (!fullName && !personalNumber) continue;

    out.push({
      fullName: fullName || personalNumber || '—',
      personalNumber: personalNumber || null,
      totalWorkedHours: colHours >= 0 ? (String(r[colHours] || '').trim() || null) : null,
      baseHours: colBaseHours >= 0 ? (String(r[colBaseHours] || '').trim() || null) : null,
      hourlyRate: colRate >= 0 ? parseNum(r[colRate]) : null,
      net: colNet >= 0 ? parseNum(r[colNet]) : null,
      gross: colGross >= 0 ? parseNum(r[colGross]) : null,
      missingFields: [],
    });
  }
  return out;
}

