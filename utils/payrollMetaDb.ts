import type { PayrollCoefficient, PayrollTemplate } from '../types';

function num(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const n = parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : fallback;
}

export function mapPayrollCoefficientRow(row: Record<string, unknown>): PayrollCoefficient {
  return {
    id: String(row.id ?? ''),
    factoryId: row.factoryId != null && row.factoryId !== '' ? String(row.factoryId) : undefined,
    workerId: row.workerId != null && row.workerId !== '' ? String(row.workerId) : undefined,
    base: num(row.base, 1),
    weekend: num(row.weekend, 1),
    holiday: num(row.holiday, 1),
    overtime: num(row.overtime, 1),
    night: num(row.night, 1),
    vacation: num(row.vacation, 1),
    sick: num(row.sick, 1),
    bonus: num(row.bonus, 1),
    premium: num(row.premium, 1),
    housingCompensation: num(row.housingCompensation, 1),
    otherAdditions: num(row.otherAdditions, 1),
  };
}

export function mapPayrollTemplateRow(row: Record<string, unknown>): PayrollTemplate {
  return {
    id: String(row.id ?? ''),
    factoryId: String(row.factoryId ?? ''),
    name: String(row.name ?? ''),
    prompt: String(row.prompt ?? ''),
    isDefault: Boolean(row.isDefault),
  };
}

export function payrollCoefficientToRow(c: PayrollCoefficient): Record<string, unknown> {
  return {
    id: c.id,
    factoryId: c.factoryId ?? null,
    workerId: c.workerId ?? null,
    base: c.base,
    weekend: c.weekend,
    holiday: c.holiday,
    overtime: c.overtime,
    night: c.night,
    vacation: c.vacation,
    sick: c.sick,
    bonus: c.bonus,
    premium: c.premium,
    housingCompensation: c.housingCompensation,
    otherAdditions: c.otherAdditions,
  };
}

export function payrollTemplateToRow(t: PayrollTemplate): Record<string, unknown> {
  return {
    id: t.id,
    factoryId: t.factoryId,
    name: t.name,
    prompt: t.prompt,
    isDefault: t.isDefault,
  };
}

export function newPayrollMetaId(prefix: 'pc' | 'pt'): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}
