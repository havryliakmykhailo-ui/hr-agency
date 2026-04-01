import { hoursFieldToFloat } from './payrollUtils';

/**
 * Gemini/ручні експорти часто дають різні імена полів. Зводимо до ключів, які читає PayrollContent (фінанси).
 */
export function coalesceHoursField(rec: Record<string, unknown> | null | undefined, keys: string[]): unknown {
  if (!rec) return undefined;
  for (const k of keys) {
    const v = rec[k];
    if (v == null) continue;
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim()) return v;
  }
  return undefined;
}

/** Години dovolená / čerpání — усі поширені варіанти ключів з відповіді моделі. */
export function vacationHoursFromRecord(rec: Record<string, unknown> | null | undefined): number {
  if (!rec) return 0;
  let v = coalesceHoursField(rec, [
    'vacationHours',
    'dovolenaHodiny',
    'dovolenáHodiny',
    'dovolena_hodiny',
    'cerpaniDovolena',
    'cerpaniDovolene',
    'cerpaniDovoleneHodiny',
    'čerpáníDovolené',
    'čerpáníDovolenéHodiny',
    'cerpani_dovolena',
    'cerpani_dovolene',
    'hodMenaCerpaniDovolene',
    'dovolena',
  ]);
  if (v === undefined) {
    for (const k of Object.keys(rec)) {
      const lk = k.toLowerCase();
      if (!lk.includes('dovolen') && !lk.includes('čerp') && !lk.includes('cerp') && !lk.includes('vacation'))
        continue;
      const val = rec[k];
      if (typeof val === 'number' && Number.isFinite(val)) {
        v = val;
        break;
      }
      if (typeof val === 'string' && val.trim()) {
        v = val;
        break;
      }
    }
  }
  return hoursFieldToFloat(v);
}

export function restBreakHoursFromRecord(rec: Record<string, unknown> | null | undefined): number {
  const v = coalesceHoursField(rec, ['restBreakHours', 'prestavkaNaOdpocinek', 'prestávkaNaOdpočinek']);
  return hoursFieldToFloat(v);
}

export function odpoledniHoursFromRecord(rec: Record<string, unknown> | null | undefined): number {
  const v = coalesceHoursField(rec, [
    'odpoledniHours_14_22',
    'odpoledniSměna',
    'odpoledniSmena',
    'priplatekOdpoledni',
    'příplatekOdpolední',
  ]);
  return hoursFieldToFloat(v);
}

export function safetyBreakHoursFromRecord(rec: Record<string, unknown> | null | undefined): number {
  const v = coalesceHoursField(rec, ['safetyBreakHours', 'bezpecnostniPrestávka', 'bezpecnostniPrestavka', 'bezPrestVPauze']);
  return hoursFieldToFloat(v);
}

export function nightHoursFromRecord(rec: Record<string, unknown> | null | undefined): number {
  const v = coalesceHoursField(rec, [
    'nightHours',
    'nocniHodiny',
    'nocni_hodiny',
    'priplatekNoc',
    'příplatekNoc',
  ]);
  return hoursFieldToFloat(v);
}
