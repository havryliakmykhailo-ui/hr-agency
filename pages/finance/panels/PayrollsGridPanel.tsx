import React from 'react';
import type { User, Advance, Payroll } from '../../../types';
import { IconPayroll } from '../../../components/Icons';
import { PayrollCard } from '../../../components/finance/PayrollCard';

export const PayrollsGridPanel: React.FC<{
  user: User;
  payrolls: Payroll[];
  users: User[];
  advances: Advance[];
  onOpenDetails: (id: string) => void;
  onShowQR: (id: string) => void;
  onShowDocuments: (workerId: string) => void;
  onUpdatePayroll: (id: string, data: Partial<Payroll>) => void;
}> = ({ user, payrolls, users, advances, onOpenDetails, onShowQR, onShowDocuments, onUpdatePayroll }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
    {payrolls.map((p) => (
      <PayrollCard
        key={p.id}
        payroll={p}
        users={users}
        advances={advances}
        currentUser={user}
        onOpenDetails={onOpenDetails}
        onShowQR={onShowQR}
        onShowDocuments={onShowDocuments}
        onUpdatePayroll={onUpdatePayroll}
      />
    ))}
    {payrolls.length === 0 && (
      <div className="col-span-full p-16 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem] bg-white/50 dark:bg-surface-900/50">
        <div className="w-20 h-20 bg-surface-100 dark:bg-surface-800 rounded-full flex items-center justify-center mx-auto mb-4 text-surface-400">
          <IconPayroll />
        </div>
        <p className="text-surface-500 dark:text-surface-400 font-bold text-lg uppercase tracking-widest">Немає відомостей</p>
      </div>
    )}
  </div>
);
