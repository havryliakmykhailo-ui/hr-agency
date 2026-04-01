import { Factory } from '../../types';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Після повторного fetch з БД не губимо локальні «чернетки» з id не-UUID (legacy fallback). */
export function mergeFactories(prev: Factory[], fetched: Factory[]): Factory[] {
  const fetchedIds = new Set(fetched.map(f => f.id));
  const localOnly = prev.filter(f => !UUID_RE.test(f.id) && !fetchedIds.has(f.id));
  return [...fetched, ...localOnly];
}

/** Додаткові поля імпорту зберігаються в `payroll_batches.parsedJson.lineExtrasByWorkerId`. */
export function mergePayrollLinesWithBatchExtras(lines: any[], batches: any[]): any[] {
  if (!lines?.length) return lines || [];
  const batchMap = new Map<string, any>((batches || []).map((b) => [b.id, b]));
  return lines.map((line) => {
    const batch = batchMap.get(line.batchId);
    const extras = batch?.parsedJson?.lineExtrasByWorkerId?.[line.workerId];
    if (!extras || typeof extras !== 'object') return line;
    return { ...line, ...extras };
  });
}

/** Після перезавантаження: дублюємо ключові поля з `parsedBreakdown` у корінь payroll для UI. */
export function hydratePayrollFromParsedBreakdown(payrolls: any[]): any[] {
  if (!payrolls?.length) return payrolls || [];
  return payrolls.map((p) => {
    const b = p?.parsedBreakdown;
    if (!b || typeof b !== 'object') return p;
    return {
      ...p,
      prumerVydalek: p.prumerVydalek ?? b.prumerVydalek,
      vacationHours: p.vacationHours ?? b.vacationHours,
      sickLeaveHours: p.sickLeaveHours ?? b.sickLeaveHours,
      premium: p.premium ?? b.premium,
      bonus: p.bonus ?? b.bonus,
      housingCompensation: p.housingCompensation ?? b.housingCompensation,
      otherBonuses: p.otherBonuses ?? b.otherBonuses,
    };
  });
}
