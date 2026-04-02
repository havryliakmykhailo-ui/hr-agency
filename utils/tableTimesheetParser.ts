type ParsedEmployee = {
  fullName: string;
  personalNumber?: string | null;
  totalWorkedHours?: string | number | null;
  baseHours?: string | number | null;
  odpoledniHours_14_22?: string | number | null;
  hourlyRate?: number | null;
  net?: number | null;
  gross?: number | null;
  weekendHoursTotal?: string | number | null;
  nightHours?: string | number | null;
  saturdayHours?: string | number | null;
  sundayHours?: string | number | null;
  holidayHours?: string | number | null;
  overtimeHours?: string | number | null;
  overtimeWeekendHours?: string | number | null;
  safetyBreakHours?: string | number | null;
  restBreakHours?: string | number | null;
  vacationHours?: string | number | null;
  sickLeaveHours?: string | number | null;
  prumerVydalek?: number | null;
  premium?: number | null;
  bonus?: number | null;
  nepetrzityProvozBonusCzk?: number | null;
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

function sumNums(...vals: Array<string | null>): number | null {
  let sum = 0;
  let any = false;
  for (const v of vals) {
    const n = parseNum(v ?? null);
    if (n == null) continue;
    sum += n;
    any = true;
  }
  return any ? sum : null;
}

function pickCol(headers: string[], patterns: RegExp[]): number {
  const h = headers.map((x) => norm(x));
  for (const re of patterns) {
    const idx = h.findIndex((x) => re.test(x));
    if (idx >= 0) return idx;
  }
  return -1;
}

function scoreHeaderRow(row: string[]): number {
  const header = row.map((x) => String(x || '').trim());
  const hits = [
    pickCol(header, [/zamestnanec|employee|jmeno|name|pracovnik|прац/i]) >= 0,
    pickCol(header, [/osobni\s*cislo|personal\s*number|employee\s*no|табел|osobn/i]) >= 0,
    pickCol(header, [/celkova.*odprac|total.*hours|odpracovane.*hod|год\.\s*загал|god\.\s*zagal|hours\s*total/i]) >= 0,
    pickCol(header, [/odpoledn|14\s*[-–]\s*22|14\s*22|післяобід/i]) >= 0,
    pickCol(header, [/nocn|no[cč]n|night|нiчн|нічн/i]) >= 0,
    pickCol(header, [/vikend|v[ií]kend|weekend|so\+ne|вихідн|вихидн/i]) >= 0,
    pickCol(header, [/svat|sv[aá]tky|holiday|свят/i]) >= 0,
    pickCol(header, [/prescas|přesčas|overtime|понадчас|надгод/i]) >= 0,
    pickCol(header, [/dovolen|vacation|доволен|відпуст/i]) >= 0,
    pickCol(header, [/nemoc|sick|лікар|хвор/i]) >= 0,
  ].filter(Boolean).length;
  const nonEmpty = row.filter((c) => String(c || '').trim() !== '').length;
  return hits * 10 + Math.min(nonEmpty, 10);
}

function findHeader(rows: string[][]): { header: string[]; dataStartIdx: number } {
  let bestIdx = 0;
  let bestScore = -1;
  const limit = Math.min(rows.length, 30);
  for (let i = 0; i < limit; i++) {
    const score = scoreHeaderRow(rows[i] || []);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return {
    header: (rows[bestIdx] || []).map((x) => String(x || '').trim()),
    dataStartIdx: bestIdx + 1,
  };
}

function pickCell(row: string[], idx: number): string | null {
  if (idx < 0) return null;
  const v = row[idx];
  const t = String(v ?? '').trim();
  return t ? t : null;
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

export function extractCsvHeaderAndSamples(args: { csv: string; maxSampleRows?: number }): {
  header: string[];
  headerRowIndex: number;
  sampleRows: string[][];
} {
  const rows = parseCsvRows(args.csv || '');
  if (!rows.length) return { header: [], headerRowIndex: 0, sampleRows: [] };
  const { header, dataStartIdx } = findHeader(rows);
  const headerRowIndex = Math.max(0, dataStartIdx - 1);
  const max = Math.max(0, Math.min(40, args.maxSampleRows ?? 8));
  const sampleRows = rows.slice(dataStartIdx, dataStartIdx + max);
  return { header, headerRowIndex, sampleRows };
}

export type TableColumnMappingV1 = {
  version: 1;
  headerRowIndex: number;
  columnMapping: {
    personalNumber?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    fullName?: string | null;
    workplace?: string | null;

    baseHours?: string | null;
    totalWorkedHours?: string | null;
    nightHours?: string | null;
    weekendHoursTotal?: string | null;
    saturdayHours?: string | null;
    sundayHours?: string | null;
    holidayHours?: string | null;
    overtimeHours?: string | null;
    overtimeWeekendHours?: string | null;
    vacationHours?: string | null;
    sickLeaveHours?: string | null;
    safetyBreakHours?: string | null;
    restBreakHours?: string | null;

    hourlyRate?: string | null;
    gross?: string | null;
    net?: string | null;
    prumerVydalek?: string | null;
    premium?: string | null;
    bonus?: string | null;
    housingCompensation?: string | null;
    nepetrzityProvozBonusCzk?: string | null;

    otherBonuses?: string[];
    deductions?: string[];
    rawKeep?: string[];
  };
  notes?: string[];
  missingGlobal?: string[];
};

function idxByHeader(header: string[], colName: string | null | undefined): number {
  if (!colName) return -1;
  const target = norm(colName);
  if (!target) return -1;
  const idx = header.map(norm).findIndex((h) => h === target);
  return idx;
}

function sumMapped(row: string[], header: string[], cols: string[] | null | undefined): number | null {
  if (!cols?.length) return null;
  let sum = 0;
  let any = false;
  for (const c of cols) {
    const idx = idxByHeader(header, c);
    if (idx < 0) continue;
    const n = parseNum(pickCell(row, idx));
    if (n == null) continue;
    sum += n;
    any = true;
  }
  return any ? sum : null;
}

export function parseTimesheetTableToEmployeesByMapping(args: {
  csv: string;
  mapping: TableColumnMappingV1;
}): ParsedEmployee[] {
  const rows = parseCsvRows(args.csv || '');
  if (rows.length < 2) return [];
  const headerRowIndex = Math.max(0, Number(args.mapping?.headerRowIndex || 0));
  const header = (rows[headerRowIndex] || []).map((x) => String(x || '').trim());
  const dataStartIdx = headerRowIndex + 1;
  const m = args.mapping?.columnMapping || ({} as any);

  const out: ParsedEmployee[] = [];
  for (const r of rows.slice(dataStartIdx)) {
    const firstName = pickCell(r, idxByHeader(header, m.firstName));
    const lastName = pickCell(r, idxByHeader(header, m.lastName));
    const fullNameDirect = pickCell(r, idxByHeader(header, m.fullName));
    const fullName =
      fullNameDirect ||
      ((lastName || firstName) ? `${lastName || ''} ${firstName || ''}`.trim() : '') ||
      '';
    const personalNumber = pickCell(r, idxByHeader(header, m.personalNumber)) || '';
    if (!fullName && !personalNumber) continue;

    const baseHours = pickCell(r, idxByHeader(header, m.baseHours));
    const totalWorkedHours = pickCell(r, idxByHeader(header, m.totalWorkedHours));
    const overtimeHours = pickCell(r, idxByHeader(header, m.overtimeHours));
    const computedOvertimeHours = (() => {
      if (overtimeHours) return null;
      const total = parseNum(totalWorkedHours);
      const base = parseNum(baseHours);
      if (total == null || base == null) return null;
      const diff = total - base;
      if (!Number.isFinite(diff) || diff <= 0) return null;
      return diff;
    })();

    const otherBonuses = sumMapped(r, header, m.otherBonuses) ?? null;
    const premium = parseNum(pickCell(r, idxByHeader(header, m.premium)));
    const bonus = parseNum(pickCell(r, idxByHeader(header, m.bonus)));
    const housingCompensation = parseNum(pickCell(r, idxByHeader(header, m.housingCompensation)));
    const nepetrzityProvozBonusCzk = parseNum(pickCell(r, idxByHeader(header, m.nepetrzityProvozBonusCzk)));

    out.push({
      fullName: fullName || personalNumber || '—',
      personalNumber: personalNumber || null,
      totalWorkedHours: totalWorkedHours || null,
      baseHours: baseHours || null,
      overtimeHours: overtimeHours || computedOvertimeHours,
      nightHours: pickCell(r, idxByHeader(header, m.nightHours)),
      weekendHoursTotal: pickCell(r, idxByHeader(header, m.weekendHoursTotal)),
      saturdayHours: pickCell(r, idxByHeader(header, m.saturdayHours)),
      sundayHours: pickCell(r, idxByHeader(header, m.sundayHours)),
      holidayHours: pickCell(r, idxByHeader(header, m.holidayHours)),
      overtimeWeekendHours: pickCell(r, idxByHeader(header, m.overtimeWeekendHours)),
      vacationHours: pickCell(r, idxByHeader(header, m.vacationHours)),
      sickLeaveHours: pickCell(r, idxByHeader(header, m.sickLeaveHours)),
      safetyBreakHours: pickCell(r, idxByHeader(header, m.safetyBreakHours)),
      restBreakHours: pickCell(r, idxByHeader(header, m.restBreakHours)),

      hourlyRate: parseNum(pickCell(r, idxByHeader(header, m.hourlyRate))),
      gross: parseNum(pickCell(r, idxByHeader(header, m.gross))),
      net: parseNum(pickCell(r, idxByHeader(header, m.net))),
      prumerVydalek: parseNum(pickCell(r, idxByHeader(header, m.prumerVydalek))),

      premium: premium ?? null,
      bonus: bonus ?? null,
      housingCompensation: housingCompensation ?? null,
      otherBonuses: otherBonuses ?? null,
      nepetrzityProvozBonusCzk: nepetrzityProvozBonusCzk ?? null,
      missingFields: [],
    });
  }
  return out;
}

export function parseTimesheetTableToEmployees(args: { csv: string; factoryPrompt?: string }): ParsedEmployee[] {
  const rows = parseCsvRows(args.csv || '');
  if (rows.length < 2) return [];
  const { header, dataStartIdx } = findHeader(rows);

  const colName = pickCol(header, [
    /zamestnanec|employee|jmeno|name|pracovnik|працiвник|працівник|пiб|піб|фiо|фіо/i,
    /prijmeni|příjmení|surname/i,
    /full name/i,
  ]);
  const colFirstName = pickCol(header, [/\bjmeno\b|jméno|first\s*name|given\s*name/i]);
  const colLastName = pickCol(header, [/prijmeni|příjmení|last\s*name|surname/i]);
  const colPersonal = pickCol(header, [/osobni\s*cislo|osobni|personal\s*number|employee\s*no|табел|id/i]);
  const colOsCislo = pickCol(header, [/\bos\.?\s*cislo\b|os\.?\s*č[ií]slo/i]);
  const colHours = pickCol(header, [/celkova.*odprac|total.*hours|odpracovane.*hod|год\.\s*загал|hours\s*total|hod\.\s*zagal/i]);
  const colBaseHours = pickCol(header, [/zakladn.*hod|base\s*hours|regular\s*hours|базов/i]);
  const colOdpoledni = pickCol(header, [/odpoledn.*14.*22|odpoledn|14\s*[-–]\s*22|14\s*22|післяобід/i]);
  const colNight = pickCol(header, [/nocn|no[cč]n|night|нiчн|нічн/i]);
  const colWeekendTotal = pickCol(header, [/vikend|v[ií]kend|weekend|so\+ne|вихідн|вихидн/i]);
  const colSat = pickCol(header, [/\bso\b|sobota|субот/i]);
  const colSun = pickCol(header, [/\bne\b|nedele|ned[eě]le|неділ/i]);
  const colHoliday = pickCol(header, [/svat|sv[aá]tky|holiday|свят/i]);
  const colHolidayPay = pickCol(header, [/nahrada\s*za\s*svatek|náhrada\s*za\s*sv[aá]tek/i]);
  const colHoliday28Oct = pickCol(header, [/28\.?\s*10|28\/10|50%\s*priplatek|50%\s*příplatek/i]);
  const colHoliday150 = pickCol(header, [/150%.*svatek|150%.*sv[aá]tek|sv[aá]tek.*po.*pa/i]);
  const colHoliday110 = pickCol(header, [/110%.*svatek|110%.*sv[aá]tek|sv[aá]tek.*so.*ne/i]);
  const colOvertimeWeekend = pickCol(header, [/prescas.*(so\+ne|vikend)|přesčas.*(so\+ne|v[ií]kend)|overtime.*weekend|понадчас.*вих/i]);
  const colOvertime = pickCol(header, [/prescas|přesčas|overtime|понадчас|надгод/i]);
  // Cromadora: overtime premiums are columns literally named "0.25" and "0.4" (money amounts)
  const colOvt025 = pickCol(header, [/^0\.25$/i, /\b0\.25\b/i]);
  const colOvt04 = pickCol(header, [/^0\.4$/i, /\b0\.4\b/i]);
  const colSafetyBreak = pickCol(header, [/bezp|bezpecn|bezpe[cč]n|безпечн/i]);
  const colRestBreak = pickCol(header, [/prestavk|přest[aá]vk|break|перерв/i]);
  const colVacation = pickCol(header, [/dovolen|vacation|доволен|відпуст/i]);
  const colSick = pickCol(header, [/nemoc|sick|лікар|хвор/i]);
  const colRate = pickCol(header, [/hodinov.*mzda|hourly\s*rate|rate|ставк/i]);
  const colNet = pickCol(header, [/net\b|cisteho|k\s*vyplate|do\s*vyplaty|netto|до\s*виплат/i]);
  const colGross = pickCol(header, [/gross|brutto|hrubeho|брутто|валов/i]);
  const colPrumer = pickCol(header, [/prumer|průměr|середн/i]);
  const colPremium = pickCol(header, [/premie|pr[eé]mie|premium|прем/i]);
  const colBonus = pickCol(header, [/bonus|бонус/i]);
  const colNepetrzity = pickCol(header, [/nepetrz|nepřetrž|nepretrz|безперерв/i]);
  const colHousing = pickCol(header, [/ubyt|housing|житл/i]);
  const colOtherBonuses = pickCol(header, [/odmen|odm[eě]n|other.*bonus|ostatn|інші\s*надбав|інші\s*бонус/i]);
  // Cromadora: a lot of additions are separate columns (money). We aggregate them into otherBonuses.
  const colKolotoc = pickCol(header, [/kolotoc|koloto[cč]ovn/i]);
  const colZaskol = pickCol(header, [/za[šs]kol|zaskol/i]);
  const colAktivity = pickCol(header, [/aktivit/i]);
  const colDopravne = pickCol(header, [/doprav/i]);
  const colMesicni = pickCol(header, [/m[eě]s[ií][cč]n[ií]\s*bonus|mesicni\s*bonus/i]);
  const colNaborovy = pickCol(header, [/n[aá]borov/i]);
  const colRocni = pickCol(header, [/ro[cč]n[ií]\s*bonus|rocni\s*bonus/i]);
  const colFondVed = pickCol(header, [/fond\s*vedouc/i]);

  const out: ParsedEmployee[] = [];
  for (const r of rows.slice(dataStartIdx)) {
    const firstName = pickCell(r, colFirstName) || '';
    const lastName = pickCell(r, colLastName) || '';
    const fullNameFromSplit =
      (lastName || firstName) ? `${lastName} ${firstName}`.trim() : '';
    const fullName = fullNameFromSplit || (pickCell(r, colName) || '');
    const personalNumber = pickCell(r, colOsCislo) || pickCell(r, colPersonal) || '';
    // Skip empty rows
    if (!fullName && !personalNumber) continue;

    const sat = pickCell(r, colSat);
    const sun = pickCell(r, colSun);
    const weekendTotal = pickCell(r, colWeekendTotal);
    const ovtHoursProxy = pickCell(r, colOvertime);
    const ovtWeekendProxy = pickCell(r, colOvertimeWeekend);
    const holidayHoursProxy = pickCell(r, colHoliday);

    const moneyOvertime025 = pickCell(r, colOvt025);
    const moneyOvertime04 = pickCell(r, colOvt04);
    const moneyHoliday =
      sumNums(pickCell(r, colHolidayPay), pickCell(r, colHoliday28Oct), pickCell(r, colHoliday150), pickCell(r, colHoliday110));
    const moneyBonusesAgg = sumNums(
      pickCell(r, colKolotoc),
      pickCell(r, colZaskol),
      pickCell(r, colAktivity),
      pickCell(r, colDopravne),
      pickCell(r, colMesicni),
      pickCell(r, colNaborovy),
      pickCell(r, colRocni),
      pickCell(r, colFondVed),
      moneyOvertime025,
      moneyOvertime04,
      moneyHoliday != null ? String(moneyHoliday) : null
    );

    // If overtime hours column is missing, compute from total - base when possible.
    const computedOvertimeHours = (() => {
      if (ovtHoursProxy) return null;
      const total = parseNum(pickCell(r, colHours));
      const base = parseNum(pickCell(r, colBaseHours));
      if (total == null || base == null) return null;
      const diff = total - base;
      if (!Number.isFinite(diff) || diff <= 0) return null;
      // keep numeric hours; PayrollContent accepts string|number and later normalizes
      return diff;
    })();

    out.push({
      fullName: fullName || personalNumber || '—',
      personalNumber: personalNumber || null,
      totalWorkedHours: pickCell(r, colHours),
      baseHours: pickCell(r, colBaseHours),
      odpoledniHours_14_22: pickCell(r, colOdpoledni),
      nightHours: pickCell(r, colNight),
      weekendHoursTotal: weekendTotal || null,
      saturdayHours: sat,
      sundayHours: sun,
      // If Cromadora stores holiday/overtime as money columns, do NOT force them into hour fields.
      holidayHours: holidayHoursProxy,
      overtimeHours: ovtHoursProxy || computedOvertimeHours,
      overtimeWeekendHours: ovtWeekendProxy,
      safetyBreakHours: pickCell(r, colSafetyBreak),
      restBreakHours: pickCell(r, colRestBreak),
      vacationHours: pickCell(r, colVacation),
      sickLeaveHours: pickCell(r, colSick),
      hourlyRate: colRate >= 0 ? parseNum(r[colRate]) : null,
      net: colNet >= 0 ? parseNum(r[colNet]) : null,
      gross: colGross >= 0 ? parseNum(r[colGross]) : null,
      prumerVydalek: colPrumer >= 0 ? parseNum(r[colPrumer]) : null,
      premium: colPremium >= 0 ? parseNum(r[colPremium]) : null,
      bonus: colBonus >= 0 ? parseNum(r[colBonus]) : null,
      nepetrzityProvozBonusCzk: colNepetrzity >= 0 ? parseNum(r[colNepetrzity]) : null,
      housingCompensation: colHousing >= 0 ? parseNum(r[colHousing]) : null,
      otherBonuses: sumNums(
        colOtherBonuses >= 0 ? pickCell(r, colOtherBonuses) : null,
        moneyBonusesAgg != null ? String(moneyBonusesAgg) : null
      ),
      missingFields: [],
    });
  }
  return out;
}

