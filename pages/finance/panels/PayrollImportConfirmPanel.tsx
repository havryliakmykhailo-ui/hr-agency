import React, { useMemo, useState } from 'react';
import type { User, PayrollLine } from '../../../types';
import { IconCheck } from '../../../components/Icons';
import { PAYROLL_BATCH_PREVIEW_COLS } from '../../../components/finance/payrollBatchPreview';
import type { PayrollImportDraftState } from './payrollImportTypes';

export const PayrollImportConfirmPanel: React.FC<{
  draft: PayrollImportDraftState;
  users: User[];
  isConfirmingImport: boolean;
  onBackdropClick: () => void;
  onCancel: () => void;
  onConfirmSave: () => void;
}> = ({ draft: pd, users, isConfirmingImport, onBackdropClick, onCancel, onConfirmSave }) => {
  const [showDebug, setShowDebug] = useState(false);
  const sortedPreview = [...pd.lines].sort((a, b) => {
    const na = users.find((u) => u.id === a.workerId)?.name || '';
    const nb = users.find((u) => u.id === b.workerId)?.name || '';
    return na.localeCompare(nb, 'uk');
  });
  const lineWorkerIds = new Set(pd.lines.map((l) => l.workerId));
  const workersMissingFromFile =
    pd.factoryId != null
      ? users.filter(
          (u) =>
            u.role === 'WORKER' &&
            u.factoryId === pd.factoryId &&
            u.status !== 'TERMINATED' &&
            u.status !== 'BLOCKED' &&
            !lineWorkerIds.has(u.id)
        )
      : [];
  const parsedUnmatched = (pd.parsedMatches || []).filter((x) => !x.workerName);
  const parsedMatched = (pd.parsedMatches || []).filter((x) => !!x.workerName);
  const todayLabel = new Date().toLocaleDateString('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const debugText = useMemo(() => {
    const d = pd.parseDebug;
    if (!d) return '';
    const parts: string[] = [];
    parts.push(`usedOcr: ${d.usedOcr ? 'true' : 'false'}`);
    if (d.notes?.length) parts.push(`notes:\n- ${d.notes.join('\n- ')}`);
    if (d.transcriptSnippet) parts.push(`\nOCR transcript snippet:\n${d.transcriptSnippet}`);
    if (d.parsedTextSnippet) parts.push(`\nParsed text snippet:\n${d.parsedTextSnippet}`);
    if (d.meta) parts.push(`\nmeta:\n${JSON.stringify(d.meta, null, 2)}`);
    return parts.join('\n');
  }, [pd.parseDebug]);

  return (
    <div
      className="fixed inset-0 z-[125] flex items-center justify-center bg-surface-900/70 backdrop-blur-sm p-3 sm:p-4"
      onClick={() => !isConfirmingImport && onBackdropClick()}
    >
      <div
        className="premium-card w-full max-w-[min(96vw,1800px)] max-h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-6 border-b border-surface-100 dark:border-surface-800 flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-start bg-surface-50/50 dark:bg-surface-950/50 shrink-0">
          <div className="min-w-0">
            <h3 className="font-black text-base sm:text-lg text-surface-900 dark:text-white uppercase tracking-widest">Підтвердження імпорту</h3>
            <p className="text-xs font-bold text-surface-500 mt-1">
              {pd.factoryName} · місяць {pd.month} · файл: {pd.fileName}
            </p>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-2">
              Дата збереження в БД: <span className="font-black">{todayLabel}</span> (кожен рядок — окремо за працівником)
            </p>
            <p className="text-xs text-surface-500 mt-2 leading-relaxed max-w-3xl">
              Спочатку PDF розібрано за промптом заводу (що витягувати і де шукати). Перевірте таблицю нижче. Поки ви не натиснете «Зберегти в БД», дані в базу не потрапляють.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              disabled={isConfirmingImport}
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest bg-surface-200 dark:bg-surface-800 text-surface-700 dark:text-surface-200 hover:opacity-90 disabled:opacity-50"
            >
              Скасувати
            </button>
            <button
              type="button"
              disabled={isConfirmingImport}
              onClick={onConfirmSave}
              className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg disabled:opacity-50 flex items-center gap-2"
            >
              {isConfirmingImport ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Збереження…
                </>
              ) : (
                <>
                  <IconCheck /> Зберегти в БД
                </>
              )}
            </button>
          </div>
        </div>
        {workersMissingFromFile.length > 0 && (
          <div className="px-4 sm:px-6 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200/80 dark:border-amber-900/50 text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200/95">
            <span className="font-black uppercase tracking-wide text-[10px] text-amber-800 dark:text-amber-300 mr-2">Немає рядка у файлі:</span>
            {workersMissingFromFile.map((w) => w.name).join(', ')}
          </div>
        )}
        {(pd.parsedMatches?.length || 0) > 0 && (
          <div className="px-4 sm:px-6 py-3 border-b border-surface-100 dark:border-surface-800 bg-surface-50/60 dark:bg-surface-950/40">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-black uppercase tracking-widest text-surface-700 dark:text-surface-300">Працівники з файлу для співставлення:</span>
              <span className="px-2 py-1 rounded-lg bg-surface-200 dark:bg-surface-800 font-bold text-surface-700 dark:text-surface-300">
                У файлі: {pd.parsedMatches!.length}
              </span>
              <span className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 font-bold text-emerald-700 dark:text-emerald-300">
                Співставлено: {parsedMatched.length}
              </span>
              <span className="px-2 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/30 font-bold text-amber-700 dark:text-amber-300">
                Не співставлено: {parsedUnmatched.length}
              </span>
            </div>
            <div className="mt-2 max-h-24 overflow-y-auto custom-scrollbar text-xs">
              {(pd.parsedMatches || []).map((m, idx) => (
                <div key={`${m.parsedName}-${idx}`} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-0.5">
                  <span className="font-semibold text-surface-900 dark:text-surface-100">{m.parsedName}</span>
                  {m.parsedPersonalNumber ? <span className="text-surface-500">#{m.parsedPersonalNumber}</span> : null}
                  {m.workerName ? (
                    <span className="text-emerald-700 dark:text-emerald-300">
                      → {m.workerName}
                      {m.confidence != null ? ` (${Math.round(m.confidence <= 1 ? m.confidence * 100 : m.confidence)}%)` : ''}
                    </span>
                  ) : (
                    <span className="text-amber-700 dark:text-amber-300">→ не співставлено</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {pd.parseDebug && (
          <div className="px-4 sm:px-6 py-3 border-b border-surface-100 dark:border-surface-800 bg-surface-50/60 dark:bg-surface-950/40">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-bold text-surface-700 dark:text-surface-300">
                Діагностика парсингу: {pd.parseDebug.usedOcr ? 'OCR' : 'Текст з PDF'} {pd.parseDebug.notes?.length ? `• нотаток: ${pd.parseDebug.notes.length}` : ''}
              </div>
              <button
                type="button"
                onClick={() => setShowDebug((v) => !v)}
                className="text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-xl border border-surface-200 dark:border-surface-700 bg-white/70 dark:bg-surface-900/40 text-surface-700 dark:text-surface-200 hover:opacity-90 w-full sm:w-auto"
              >
                {showDebug ? 'Сховати' : 'Показати'} текст
              </button>
            </div>
            {showDebug && (
              <textarea
                readOnly
                value={debugText}
                className="mt-3 w-full min-h-[160px] max-h-[340px] resize-y bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-2xl p-3 font-mono text-[11px] text-surface-700 dark:text-surface-200"
              />
            )}
          </div>
        )}
        <div className="overflow-x-auto overflow-y-auto max-h-[min(65vh,900px)] flex-1">
          <table className="w-full text-left border-collapse min-w-[1400px]">
            <thead className="sticky top-0 z-20">
              <tr className="bg-surface-100 dark:bg-surface-800/90 text-[10px] uppercase tracking-wider text-surface-600 dark:text-surface-400 border-b border-surface-200 dark:border-surface-800 shadow-sm">
                <th className="p-2 pl-3 font-black sticky left-0 z-30 bg-surface-100 dark:bg-surface-800/95 border-r border-surface-200 dark:border-surface-700 min-w-[140px] max-w-[200px]">
                  Працівник
                </th>
                {PAYROLL_BATCH_PREVIEW_COLS.map((col) => (
                  <th key={col.label} className="p-2 font-black text-right whitespace-nowrap max-w-[120px]" title={col.label}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100 dark:divide-surface-800 text-xs">
              {sortedPreview.map((line) => {
                const worker = users.find((u) => u.id === line.workerId);
                const row = { ...line, id: 'preview', batchId: 'preview' } as PayrollLine;
                return (
                  <tr key={line.workerId} className="group hover:bg-surface-50 dark:hover:bg-surface-800/30 transition-colors">
                    <td className="p-2 pl-3 font-bold text-surface-900 dark:text-white sticky left-0 z-10 bg-white dark:bg-surface-900 group-hover:bg-surface-50 dark:group-hover:bg-surface-800/30 border-r border-surface-100 dark:border-surface-800 min-w-[140px] max-w-[200px] align-top">
                      <span className="break-words">{worker?.name || '—'}</span>
                    </td>
                    {PAYROLL_BATCH_PREVIEW_COLS.map((col) => (
                      <td
                        key={col.label}
                        className="p-2 text-right font-mono text-[11px] text-surface-600 dark:text-surface-300 align-top break-words whitespace-normal max-w-[min(160px,22vw)]"
                        title={col.get(row)}
                      >
                        {col.get(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
