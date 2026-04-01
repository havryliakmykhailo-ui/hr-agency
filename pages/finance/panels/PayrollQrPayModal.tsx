import React from 'react';
import type { User, Factory, Payroll } from '../../../types';
import { IconCheck, IconX } from '../../../components/Icons';
import { QRImage } from '../../../components/finance/QRImage';

export const PayrollQrPayModal: React.FC<{
  payrollId: string;
  payrolls: Payroll[];
  users: User[];
  factories: Factory[];
  confirmPayId: string | null;
  onClose: () => void;
  onRequestConfirmPay: (payrollId: string) => void;
  onCancelConfirmPay: () => void;
  onConfirmPaid: (payrollId: string) => void;
  addAuditLog: (action: string, entity: string, details: string) => void;
}> = ({
  payrollId,
  payrolls,
  users,
  factories,
  confirmPayId,
  onClose,
  onRequestConfirmPay,
  onCancelConfirmPay,
  onConfirmPaid,
  addAuditLog,
}) => {
  const qrPayroll = payrolls.find((p) => p.id === payrollId);
  if (!qrPayroll) return null;
  const qrWorker = users.find((u) => u.id === qrPayroll.workerId);
  const qrFactory = factories.find((f) => f.id === qrPayroll.factoryId);
  const msg = `ZP ${qrPayroll.month} - ${qrWorker?.name || 'Працівник'} - ${qrFactory?.name || 'Без заводу'}`;
  const amountStr = qrPayroll.netPay.toFixed(2);
  const spaydString = `SPD*1.0*ACC:${qrWorker?.iban || ''}*RN:${qrWorker?.name || 'Worker'}*AM:${amountStr}*CC:CZK*MSG:${msg}`;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="premium-card w-full max-w-sm shadow-2xl flex flex-col overflow-hidden animate-fade-in-up relative" onClick={(e) => e.stopPropagation()}>
        <div className="p-5 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
          <div>
            <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Виплата (SPD)</h3>
            <p className="text-[10px] font-bold text-surface-500 mt-0.5 truncate max-w-[200px]">{qrWorker?.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white dark:bg-surface-800 text-surface-400 hover:text-red-500 rounded-xl shadow-sm border border-surface-200 dark:border-surface-700 transition-colors"
          >
            <IconX />
          </button>
        </div>

        <div className="p-8 flex flex-col items-center bg-surface-100 dark:bg-surface-900/50">
          {!qrWorker?.iban ? (
            <div className="w-full p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm font-bold rounded-xl border border-red-200 dark:border-red-800/50 text-center">
              Неможливо згенерувати QR-код. У працівника відсутній IBAN. Будь ласка, заповніть IBAN у профілі працівника.
            </div>
          ) : (
            <div className="bg-white p-4 rounded-[24px] shadow-md border border-surface-200 inline-block">
              <QRImage text={spaydString} className="w-64 h-64 sm:w-72 sm:h-72 object-contain" />
            </div>
          )}
        </div>

        <div className="p-6 bg-white dark:bg-surface-900 border-t border-surface-100 dark:border-surface-800 space-y-4">
          <div className="text-center">
            <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400">
              {qrPayroll.netPay.toLocaleString()} <span className="text-base text-surface-500">CZK</span>
            </div>
          </div>
          <div className="text-sm font-semibold text-surface-700 dark:text-surface-300 bg-surface-50 dark:bg-surface-800 p-4 rounded-xl border border-surface-100 dark:border-surface-700 flex flex-col items-center text-center">
            <span className="text-[10px] uppercase tracking-widest text-surface-500 mb-1">Призначення платежу:</span>
            <span className="font-bold text-surface-900 dark:text-white">{msg}</span>
          </div>

          {qrPayroll.status !== 'PAID' ? (
            <button
              type="button"
              onClick={() => onRequestConfirmPay(qrPayroll.id)}
              className="w-full mt-4 bg-emerald-500 hover:bg-emerald-600 text-white font-black py-4 rounded-xl shadow-lg transition-all text-sm uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <IconCheck /> Виплачено
            </button>
          ) : (
            <div className="w-full mt-4 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 font-black py-4 rounded-xl text-center text-sm uppercase tracking-widest flex items-center justify-center gap-2">
              <IconCheck /> Зарплату Виплачено
            </div>
          )}
        </div>

        {confirmPayId === qrPayroll.id && (
          <div
            className="absolute inset-0 z-[130] flex items-center justify-center bg-surface-900/80 backdrop-blur-sm p-4"
            onClick={(e) => {
              e.stopPropagation();
              onCancelConfirmPay();
            }}
          >
            <div className="premium-card p-6 w-full max-w-sm shadow-2xl text-center animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
              <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-200 dark:border-amber-800">
                <span className="text-3xl font-black">?</span>
              </div>
              <h3 className="font-black text-xl text-surface-900 dark:text-white mb-2 uppercase tracking-widest">Підтвердити виплату?</h3>
              <p className="text-sm font-semibold text-surface-500 dark:text-surface-400 mb-6">
                Ви підтверджуєте виплату зарплати працівнику <br />
                <strong className="text-surface-800 dark:text-surface-200 text-base">{qrWorker?.name}</strong>?
              </p>
              <div className="flex gap-3">
                <button type="button" onClick={onCancelConfirmPay} className="flex-1 bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-300 font-black uppercase tracking-widest py-3 rounded-xl transition-colors text-xs">
                  Скасувати
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onConfirmPaid(confirmPayId);
                    addAuditLog('ВИПЛАТА_ЗП', 'Зарплати', `Виплачено зарплату працівнику ${qrWorker?.name || 'Невідомий'} за ${qrPayroll.month}`);
                    onCancelConfirmPay();
                  }}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-black uppercase tracking-widest py-3 rounded-xl transition-colors shadow-lg text-xs"
                >
                  Підтвердити
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
