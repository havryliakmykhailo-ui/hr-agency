import React from 'react';
import type { User, Factory, PayrollBatch, PayrollLine } from '../../../types';
import { IconCheck, IconX } from '../../../components/Icons';
import { PAYROLL_BATCH_PREVIEW_COLS } from '../../../components/finance/payrollBatchPreview';

export const PayrollBatchDetailPanel: React.FC<{
  batchId: string;
  payrollBatches: PayrollBatch[];
  payrollLines: PayrollLine[];
  users: User[];
  factories: Factory[];
  onBack: () => void;
  onRequestApply: (batchId: string) => void;
}> = ({ batchId, payrollBatches, payrollLines, users, factories, onBack, onRequestApply }) => {
  const batch = payrollBatches.find((b) => b.id === batchId);
  const lines = payrollLines.filter((l) => l.batchId === batchId);
  const factory = factories.find((f) => f.id === batch?.factoryId);

  if (!batch) return null;

  const sortedLines = [...lines].sort((a, b) => {
    const na = users.find((u) => u.id === a.workerId)?.name || a.workerName || '';
    const nb = users.find((u) => u.id === b.workerId)?.name || b.workerName || '';
    return na.localeCompare(nb, 'uk');
  });
  const lineWorkerIds = new Set(lines.map((l) => l.workerId));
  const workersMissingFromFile =
    batch.factoryId != null
      ? users.filter(
          (u) =>
            u.role === 'WORKER' &&
            u.factoryId === batch.factoryId &&
            u.status !== 'TERMINATED' &&
            u.status !== 'BLOCKED' &&
            !lineWorkerIds.has(u.id)
        )
      : [];

  return (
    <div className="premium-card overflow-hidden">
      <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center bg-surface-50/50 dark:bg-surface-950/50">
        <div className="flex items-center gap-4 min-w-0">
          <button type="button" onClick={onBack} className="p-2 hover:bg-surface-200 dark:hover:bg-surface-800 rounded-xl transition-colors shrink-0">
            <IconX className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest truncate">
              {factory?.name} - {batch.month}
            </h3>
            <p className="text-xs font-bold text-surface-500">Усі спаршені поля по кожному рядку • {lines.length} записів</p>
          </div>
        </div>
        {batch.status === 'DRAFT' && (
          <button
            type="button"
            onClick={() => onRequestApply(batch.id)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-xl font-black uppercase tracking-widest text-xs shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 shrink-0"
          >
            <IconCheck /> Застосувати (Apply)
          </button>
        )}
      </div>
      {workersMissingFromFile.length > 0 && (
        <div className="px-6 py-3 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200/80 dark:border-amber-900/50 text-sm font-semibold text-amber-900 dark:text-amber-200/95">
          <span className="font-black uppercase tracking-wide text-xs text-amber-800 dark:text-amber-300 mr-2">Немає рядка у файлі:</span>
          {workersMissingFromFile.map((w) => w.name).join(', ')}
        </div>
      )}
      <div className="overflow-x-auto max-h-[min(70vh,1200px)] overflow-y-auto">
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
            {sortedLines.map((line) => {
              const worker = users.find((u) => u.id === line.workerId);
              return (
                <tr key={line.id} className="group hover:bg-surface-50 dark:hover:bg-surface-800/30 transition-colors">
                  <td className="p-2 pl-3 font-bold text-surface-900 dark:text-white sticky left-0 z-10 bg-white dark:bg-surface-900 group-hover:bg-surface-50 dark:group-hover:bg-surface-800/30 border-r border-surface-100 dark:border-surface-800 min-w-[140px] max-w-[200px] align-top">
                    <span className="break-words">{worker?.name || line.workerName || '—'}</span>
                  </td>
                  {PAYROLL_BATCH_PREVIEW_COLS.map((col) => (
                    <td
                      key={col.label}
                      className="p-2 text-right font-mono text-[11px] text-surface-600 dark:text-surface-300 align-top break-words whitespace-normal max-w-[min(160px,22vw)]"
                      title={col.get(line)}
                    >
                      {col.get(line)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
