/** Підписи та стилі статусів авансу (не плутати зі статусами Payroll у PayrollCard). */
export const getAdvanceStatusLabel = (status: string) => {
  switch (status) {
    case 'PENDING':
      return 'Очікує';
    case 'APPROVED':
      return 'Підтверджено';
    case 'REJECTED':
      return 'Скасовано';
    case 'PAID':
      return 'Виплачено';
    default:
      return status;
  }
};

export const getAdvanceStatusColor = (status: string) => {
  switch (status) {
    case 'PENDING':
      return 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30';
    case 'APPROVED':
      return 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30';
    case 'REJECTED':
      return 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/30';
    default:
      return 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border-surface-200 dark:border-surface-700';
  }
};
