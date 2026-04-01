import React from 'react';
import type { Factory, PayrollBatch, PayrollLine } from '../../../types';
import { IconEye } from '../../../components/Icons';

export const PayrollBatchesGrid: React.FC<{
  batches: PayrollBatch[];
  payrollLines: PayrollLine[];
  factories: Factory[];
  onSelectBatch: (id: string) => void;
}> = ({ batches, payrollLines, factories, onSelectBatch }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
    {batches.map((batch) => {
      const factory = factories.find((f) => f.id === batch.factoryId);
      const linesCount = payrollLines.filter((l) => l.batchId === batch.id).length;
      const totalAmount = payrollLines.filter((l) => l.batchId === batch.id).reduce((sum, l) => sum + l.net, 0);

      return (
        <div
          key={batch.id}
          role="button"
          tabIndex={0}
          onClick={() => onSelectBatch(batch.id)}
          onKeyDown={(e) => e.key === 'Enter' && onSelectBatch(batch.id)}
          className="premium-card p-6 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="text-xs font-bold text-surface-400 uppercase tracking-wider mb-1">{batch.month}</div>
              <div className="font-black text-lg text-surface-900 dark:text-white">{factory?.name || 'Unknown Factory'}</div>
            </div>
            <span
              className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${batch.status === 'APPLIED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}
            >
              {batch.status}
            </span>
          </div>
          <div className="flex justify-between items-end">
            <div>
              <div className="text-sm font-bold text-surface-500">{linesCount} працівників</div>
              <div className="text-xl font-black text-surface-900 dark:text-white mt-1">{totalAmount.toLocaleString()} CZK</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center text-surface-400 group-hover:bg-brand-50 group-hover:text-brand-600 transition-colors">
              <IconEye />
            </div>
          </div>
        </div>
      );
    })}
    {batches.length === 0 && (
      <div className="col-span-full text-center py-12 text-surface-400 font-bold border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl">
        Немає завантажених відомостей
      </div>
    )}
  </div>
);
