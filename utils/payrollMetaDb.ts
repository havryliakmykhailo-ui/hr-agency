import type { PayrollCoefficient, PayrollTemplate } from '../types';

function num(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const n = parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : fallback;
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : String(v ?? '');
}

export function mapPayrollCoefficientRow(row: Record<string, unknown>): PayrollCoefficient {
  return {
    id: str(row.id),
    factoryId: row.factoryId != null ? str(row.factoryId) : undefined,
    workerId: row.workerId != null ? str(row.workerId) : undefined,
    base: num(row.base, 1),
    weekend: num(row.weekend, 1.25),
    holiday: num(row.holiday, 2),
    overtime: num(row.overtime, 1.25),
    night: num(row.night, 1.2),
    vacation: num(row.vacation, 1),
    sick: num(row.sick, 0.6),
    bonus: num(row.bonus, 1),
    premium: num(row.premium, 1),
    housingCompensation: num(row.housingCompensation, 1),
    otherAdditions: num(row.otherAdditions, 1),
  };
}

export function mapPayrollTemplateRow(row: Record<string, unknown>): PayrollTemplate {
  return {
    id: str(row.id),
    factoryId: str(row.factoryId),
    name: str(row.name),
    prompt: str(row.prompt),
    isDefault: Boolean(row.isDefault),
  };
}

export function newPayrollMetaId(prefix: 'pc' | 'pt'): string {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  } catch {
    // ignore
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function payrollCoefficientToRow(c: PayrollCoefficient): Record<string, unknown> {
  return {
    id: c.id,
    factoryId: c.factoryId ?? null,
    workerId: c.workerId ?? null,
    // DB columns are NOT NULL and may have no defaults in production.
    base: num(c.base, 1),
    weekend: num(c.weekend, 1.25),
    holiday: num(c.holiday, 2),
    overtime: num(c.overtime, 1.25),
    night: num(c.night, 1.2),
    vacation: num(c.vacation, 1),
    sick: num(c.sick, 0.6),
    bonus: num(c.bonus, 1),
    premium: num(c.premium, 1),
    housingCompensation: num(c.housingCompensation, 1),
    otherAdditions: num(c.otherAdditions, 1),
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

