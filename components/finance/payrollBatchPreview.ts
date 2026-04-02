import type { PayrollLine } from '../../types';

export function formatPayrollImportError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (/violates row-level security|row-level security|RLS|42501|permission denied|policy/i.test(raw)) {
    return `${raw}\n\nЯкщо ви координатор: імпорт у БД дозволений лише для заводів, де ви призначені координатором. Оберіть потрібний завод у списку (не всі заводи в системі).`;
  }
  if (/failed to fetch/i.test(raw)) {
    return (
      `${raw}\n\n` +
      `Це зазвичай означає, що запит до /api/* на Vercel обірвався (таймаут або ліміт розміру запиту).\n` +
      `Для скан-PDF найчастіше допомагає: розбити PDF на менші частини (5–8 стор.) і імпортувати по черзі.\n` +
      `Також перевірте логи Vercel Functions для /api/gemini-ocr.`
    );
  }
  return raw;
}

export function payrollLineStatusUa(s?: string): string {
  if (s === 'MATCHED') return 'Звірено';
  if (s === 'UNMATCHED') return 'Не звірено';
  if (s === 'CONFIRMED') return 'Підтв.';
  return s || '—';
}

function fmtPreviewHours(v: number | undefined | null): string {
  if (v == null || Number.isNaN(v)) return '—';
  return Number(v.toFixed(2)).toLocaleString('uk-UA', { maximumFractionDigits: 2 });
}

function fmtPreviewMoney(v: number | undefined | null): string {
  if (v == null || Number.isNaN(v)) return '—';
  return Math.round(v).toLocaleString('uk-UA');
}

function fmtPreviewConfidence(v: number | undefined | null): string {
  if (v == null || Number.isNaN(v)) return '—';
  if (v > 0 && v <= 1) return `${Math.round(v * 100)}%`;
  return `${Math.round(v)}%`;
}

function fmtPreviewBool(v: boolean | undefined | null): string {
  if (v === true) return 'так';
  if (v === false) return 'ні';
  return '—';
}

function fmtPreviewObstacles(o: unknown): string {
  if (o == null) return '—';
  try {
    const s = typeof o === 'string' ? o : JSON.stringify(o);
    return s.length > 120 ? `${s.slice(0, 117)}…` : s;
  } catch {
    return '—';
  }
}

/** Колонки попереднього перегляду чернетки відомості — усі спаршені поля по рядку */
export const PAYROLL_BATCH_PREVIEW_COLS: { label: string; get: (l: PayrollLine) => string }[] = [
  { label: 'Ім’я у файлі', get: (l) => l.workerName?.trim() || '—' },
  { label: 'Особистий №', get: (l) => l.personalNumber?.trim() || '—' },
  { label: 'Статус звірки', get: (l) => payrollLineStatusUa(l.status) },
  { label: 'Звірка %', get: (l) => fmtPreviewConfidence(l.matchedConfidence) },
  { label: 'Год. загал', get: (l) => fmtPreviewHours(l.hours) },
  { label: 'Базові год.', get: (l) => fmtPreviewHours(l.baseHours) },
  { label: 'Відпустка', get: (l) => fmtPreviewHours(l.vacationHours) },
  { label: 'Лікарняні', get: (l) => fmtPreviewHours(l.sickLeaveHours) },
  { label: 'Післяобідні 14–22', get: (l) => fmtPreviewHours(l.odpoledniHours_14_22) },
  { label: 'Нічні', get: (l) => fmtPreviewHours(l.nightHours) },
  { label: 'Вихідні', get: (l) => fmtPreviewHours(l.weekendHours) },
  { label: 'Свята', get: (l) => fmtPreviewHours(l.holidayHours) },
  { label: 'Понадчас', get: (l) => fmtPreviewHours(l.overtimeHours) },
  { label: 'Понадчас вих.', get: (l) => fmtPreviewHours(l.overtimeWeekendHours) },
  { label: 'Безп. перерва', get: (l) => fmtPreviewHours(l.safetyBreakHours) },
  { label: 'Відпочинок', get: (l) => fmtPreviewHours(l.restBreakHours) },
  { label: 'Ставка', get: (l) => fmtPreviewMoney(l.rate) },
  { label: 'Середн. заробіток', get: (l) => fmtPreviewMoney(l.prumerVydalek) },
  { label: 'Брутто', get: (l) => fmtPreviewMoney(l.gross) },
  { label: 'Виробн. премія', get: (l) => fmtPreviewMoney(l.vyrobniPremie) },
  { label: 'Виробн. премія (право)', get: (l) => fmtPreviewBool(l.vyrobniPremieEligible) },
  { label: 'Premie', get: (l) => fmtPreviewMoney(l.premium) },
  { label: 'Інші доплати', get: (l) => fmtPreviewMoney(l.otherBonuses) },
  { label: 'Безперервний бонус', get: (l) => fmtPreviewMoney(l.nepetrzityProvozBonusCzk) },
  { label: 'Компенс. житла', get: (l) => fmtPreviewMoney(l.housingCompensation) },
  { label: 'Бонуси', get: (l) => fmtPreviewMoney(l.bonuses) },
  { label: 'Утримання', get: (l) => fmtPreviewMoney(l.deductions) },
  { label: 'Аванси (файл)', get: (l) => fmtPreviewMoney(l.detectedAdvancesTotal) },
  { label: 'До виплати (net)', get: (l) => fmtPreviewMoney(l.net) },
  {
    label: 'Примітки',
    get: (l) => (l.notes?.trim() ? l.notes.slice(0, 200) + (l.notes.length > 200 ? '…' : '') : '—'),
  },
  {
    label: 'Не знайдено',
    get: (l) => (l.missingFields?.length ? l.missingFields.join(', ') : '—'),
  },
  { label: 'Перешкоди (JSON)', get: (l) => fmtPreviewObstacles(l.obstaclesJson) },
];
