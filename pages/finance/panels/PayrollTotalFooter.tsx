import React from 'react';
import { IconCheck } from '../../../components/Icons';

export const PayrollTotalFooter: React.FC<{ count: number; totalNetPay: number }> = ({ count, totalNetPay }) => (
  <div className="mt-8 premium-card p-6 flex flex-col sm:flex-row justify-between items-center gap-4">
    <div className="flex items-center gap-3 text-surface-500 dark:text-surface-400">
      <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center">
        <IconCheck />
      </div>
      <span className="font-black uppercase tracking-widest text-sm">Загальна сума до виплати ({count} відом.)</span>
    </div>
    <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400 drop-shadow-sm">
      {totalNetPay.toLocaleString()} <span className="text-base font-bold text-emerald-500">CZK</span>
    </div>
  </div>
);
