import type { User } from '../../types';

export type DrillDownType =
  | 'LEAVES_PENDING'
  | 'LEAVES_APPROVED'
  | 'LEAVES_FIRED'
  | 'ADVANCES'
  | 'DOCS'
  | 'IBAN'
  | 'HOUSING'
  | 'SHIFTS'
  | 'PAYROLL'
  | 'VERIFICATION'
  | null;

export interface DashboardProps {
  user: User;
  onNavigate?: (view: string) => void;
}

/** Підписи полів для drill-down (зарезервовано для майбутніх колонок). */
export const FIELD_LABELS: Record<string, string> = {
  name_phone: 'ПІБ / Телефон',
  factoryId: 'Завод',
  hourlyRate: 'Ставка',
  joinedAt: 'Дата початку',
  housingId: 'Житло',
  documents: 'Документи',
};
