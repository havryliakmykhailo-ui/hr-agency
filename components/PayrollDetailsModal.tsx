import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../contexts/StoreContext';
import { Payroll, PayrollFile, PayrollHistory } from '../types';
import { IconX, IconCheck, IconDownload, IconTrash, IconEye, IconUpload, IconFileText, IconHistory, IconCalculator } from './Icons';

export const PayrollDetailsModal: React.FC<{
  payrollId: string;
  onClose: () => void;
}> = ({ payrollId, onClose }) => {
  const { 
    payrolls, users, factories, advances, 
    payrollFiles, payrollHistory,
    updatePayroll, addPayrollFile, deletePayrollFile, addPayrollHistory,
    currentUser
  } = useStore();

  const payroll = payrolls.find(p => p.id === payrollId);
  const worker = users.find(u => u.id === payroll?.workerId);
  const factory = factories.find(f => f.id === payroll?.factoryId);
  const coordinator = users.find(u => u.id === factory?.coordinatorId);

  const [editData, setEditData] = useState<Partial<Payroll>>(payroll || {});
  const [activeTab, setActiveTab] = useState<'DATA' | 'FILES' | 'CONDITIONS' | 'HISTORY'>('DATA');

  useEffect(() => {
    if (payroll) {
      setEditData(payroll);
    }
  }, [payroll]);

  if (!payroll || !worker) return null;

  const isPaid = payroll.status === 'PAID';
  const canEdit = currentUser.role !== 'WORKER' && !isPaid;

  const handleEditChange = (field: keyof Payroll, value: any) => {
    if (!canEdit) return;
    setEditData(prev => ({ ...prev, [field]: value }));
  };

  // Auto-calculation
  const calculatedPayroll = useMemo(() => {
    const hr = editData.hourlyRate || 0;
    
    // Additions
    const baseSalary = (editData.workedHours || 0) * hr;
    const vacationPay = (editData.vacationHours || 0) * hr;
    
    const overtimeAmount = (editData.overtimeHours || 0) * hr * (editData.overtimeMultiplier || 1.25);
    const holidayAmount = (editData.holidayHours || 0) * hr * (editData.holidayMultiplier || 2.0);
    const nightAmount = (editData.nightHours || 0) * hr * (editData.nightMultiplier || 1.1);
    const weekendAmount = (editData.weekendHours || 0) * hr * (editData.weekendMultiplier || 1.1);
    
    const overtimeBonus = overtimeAmount - ((editData.overtimeHours || 0) * hr);
    const holidayBonus = holidayAmount - ((editData.holidayHours || 0) * hr);
    const nightBonus = nightAmount - ((editData.nightHours || 0) * hr);
    const weekendBonus = weekendAmount - ((editData.weekendHours || 0) * hr);

    const bonus = editData.bonus || 0;
    const premium = editData.premium || 0;
    const otherBonuses = editData.otherBonuses || 0;
    const housingCompensation = editData.housingType === 'COMPENSATED' ? (editData.housingCompensation || 0) : 0;

    const totalAdditions = baseSalary + vacationPay + overtimeAmount + holidayAmount + nightAmount + weekendAmount + bonus + premium + otherBonuses + housingCompensation;

    // Deductions
    const penalty = editData.penalty || 0;
    const otherDeductions = editData.otherDeductions || 0;
    const advanceDeductions = editData.advanceDeductions || 0;
    const housingDeductions = editData.housingType === 'DEDUCTED' ? (editData.housingDeductions || 0) : 0;
    const socialInsurance = editData.socialInsurance || 0;
    const healthInsurance = editData.healthInsurance || 0;
    const tax = editData.tax || 0;

    const totalDeductions = penalty + otherDeductions + advanceDeductions + housingDeductions + socialInsurance + healthInsurance + tax;
    
    const grossPay = totalAdditions;
    const netPay = totalAdditions - totalDeductions + (editData.adjustments || 0);

    return {
      baseSalary,
      vacationPay,
      overtimeBonus,
      holidayBonus,
      nightBonus,
      weekendBonus,
      bonus,
      premium,
      otherBonuses,
      housingCompensation,
      grossPay,
      penalty,
      otherDeductions,
      advanceDeductions,
      housingDeductions,
      socialInsurance,
      healthInsurance,
      tax,
      netPay
    };
  }, [editData]);

  const { netPay } = calculatedPayroll;

  const handleSave = () => {
    if (!canEdit) return;
    
    const finalData: Partial<Payroll> = {
      ...editData,
      baseSalary: calculatedPayroll.baseSalary,
      netPay: netPay
    };

    // Add history record
    const historyRecord: Omit<PayrollHistory, 'id' | 'changedAt'> = {
      payrollId: payroll.id,
      changedBy: currentUser.id,
      changes: 'Оновлено дані зарплати',
      oldNetPay: payroll.netPay,
      newNetPay: netPay,
      version: (payrollHistory.filter(h => h.payrollId === payroll.id).length || 0) + 1
    };
    addPayrollHistory(historyRecord);

    updatePayroll(payroll.id, finalData);
  };

  const handleGeneratePaska = () => {
    // Mock PDF generation
    alert('PDF Výplatní páska згенерована (демонстрація)');
    const historyRecord: Omit<PayrollHistory, 'id' | 'changedAt'> = {
      payrollId: payroll.id,
      changedBy: currentUser.id,
      changes: 'Згенеровано Výplatní pásku (PDF)',
      oldNetPay: payroll.netPay,
      newNetPay: payroll.netPay,
      version: (payrollHistory.filter(h => h.payrollId === payroll.id).length || 0) + 1
    };
    addPayrollHistory(historyRecord);
  };

  const myFiles = payrollFiles.filter(f => f.payrollId === payroll.id);
  const myHistory = payrollHistory.filter(h => h.payrollId === payroll.id).sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime());

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-surface-900/60 backdrop-blur-sm">
      <div className="premium-card w-full max-w-6xl h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-scale-in">
        
        {/* HEADER */}
        <div className="p-6 border-b border-surface-100 dark:border-surface-800 bg-surface-50/50 dark:bg-surface-950/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center font-black text-xl shadow-inner">
              {worker.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-2xl font-black text-surface-900 dark:text-white uppercase tracking-tight">{worker.name}</h2>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs font-bold text-surface-500">
                <span className="bg-surface-200 dark:bg-surface-800 px-2 py-0.5 rounded-md text-surface-700 dark:text-surface-300">{payroll.month}</span>
                <span>•</span>
                <span>{factory?.name || 'Без заводу'}</span>
                <span>•</span>
                <span>Коорд: {coordinator?.name || 'Немає'}</span>
                <span>•</span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] uppercase tracking-widest ${isPaid ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                  {isPaid ? 'Виплачено' : 'Очікує'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleGeneratePaska} className="px-4 py-2 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 font-black text-xs uppercase tracking-widest rounded-xl hover:bg-brand-100 dark:hover:bg-brand-500/20 transition-colors flex items-center gap-2">
              <IconFileText /> Výplatní páska
            </button>
            <button onClick={onClose} className="p-2 bg-surface-100 dark:bg-surface-800 text-surface-500 hover:bg-surface-200 dark:hover:bg-surface-700 rounded-xl transition-colors">
              <IconX />
            </button>
          </div>
        </div>

        {/* TABS */}
        <div className="flex border-b border-surface-100 dark:border-surface-800 px-6 shrink-0 overflow-x-auto custom-scrollbar">
          {[
            { id: 'DATA', label: 'Дані та Розрахунок', icon: <IconCalculator /> },
            { id: 'FILES', label: 'Файли', icon: <IconUpload /> },
            { id: 'CONDITIONS', label: 'Kmenové podmínky', icon: <IconFileText /> },
            { id: 'HISTORY', label: 'Історія', icon: <IconHistory /> }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-4 text-xs font-black uppercase tracking-widest border-b-2 transition-colors whitespace-nowrap ${activeTab === t.id ? 'border-brand-500 text-brand-600 dark:text-brand-400' : 'border-transparent text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-surface-50/30 dark:bg-surface-900/30 p-6">
          
          {activeTab === 'DATA' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* BLOCK 1: INPUT DATA */}
              <div className="lg:col-span-2 space-y-6">
                <div className="premium-card p-6">
                  <h3 className="text-sm font-black uppercase tracking-widest text-surface-800 dark:text-surface-200 mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-brand-500"></span> Вхідні дані
                  </h3>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Відпрацьовані год.</label>
                      <input type="number" disabled={!canEdit} value={editData.workedHours ?? ''} onChange={e=>handleEditChange('workedHours', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Ставка (CZK)</label>
                      <input type="number" disabled={!canEdit} value={editData.hourlyRate ?? ''} onChange={e=>handleEditChange('hourlyRate', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Нічні год.</label>
                      <input type="number" disabled={!canEdit} value={editData.nightHours ?? ''} onChange={e=>handleEditChange('nightHours', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Робота у вихідні год.</label>
                      <input type="number" disabled={!canEdit} value={editData.weekendHours ?? ''} onChange={e=>handleEditChange('weekendHours', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Святкові год.</label>
                      <input type="number" disabled={!canEdit} value={editData.holidayHours ?? ''} onChange={e=>handleEditChange('holidayHours', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Přesčas год.</label>
                      <input type="number" disabled={!canEdit} value={editData.overtimeHours ?? ''} onChange={e=>handleEditChange('overtimeHours', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Dovolená год.</label>
                      <input type="number" disabled={!canEdit} value={editData.vacationHours ?? ''} onChange={e=>handleEditChange('vacationHours', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Лікарняні год.</label>
                      <input type="number" disabled={!canEdit} value={editData.sickLeaveHours ?? ''} onChange={e=>handleEditChange('sickLeaveHours', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4 pt-4 border-t border-surface-100 dark:border-surface-800">
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Бонуси (CZK)</label>
                      <input type="number" disabled={!canEdit} value={editData.bonus ?? ''} onChange={e=>handleEditChange('bonus', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Премія (CZK)</label>
                      <input type="number" disabled={!canEdit} value={editData.premium ?? ''} onChange={e=>handleEditChange('premium', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Інші доплати</label>
                      <input type="number" disabled={!canEdit} value={editData.otherBonuses ?? ''} onChange={e=>handleEditChange('otherBonuses', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-brand-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Штрафи (CZK)</label>
                      <input type="number" disabled={!canEdit} value={editData.penalty ?? ''} onChange={e=>handleEditChange('penalty', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-red-200 dark:border-red-900/30 text-red-600 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-red-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Інші утримання</label>
                      <input type="number" disabled={!canEdit} value={editData.otherDeductions ?? ''} onChange={e=>handleEditChange('otherDeductions', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-red-200 dark:border-red-900/30 text-red-600 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-red-500 disabled:opacity-60" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-surface-500 uppercase">Аванси (CZK)</label>
                      <input type="number" disabled={!canEdit} value={editData.advanceDeductions ?? ''} onChange={e=>handleEditChange('advanceDeductions', +e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-amber-200 dark:border-amber-900/30 text-amber-600 rounded-xl px-3 py-2 text-sm font-bold outline-none focus:border-amber-500 disabled:opacity-60" />
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-surface-100 dark:border-surface-800">
                    <label className="text-[10px] font-bold text-surface-500 uppercase">Примітка</label>
                    <textarea disabled={!canEdit} value={editData.note ?? ''} onChange={e=>handleEditChange('note', e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-medium outline-none focus:border-brand-500 disabled:opacity-60 min-h-[80px] custom-scrollbar" placeholder="Додаткова інформація..."></textarea>
                  </div>
                </div>

                {canEdit && (
                  <div className="flex justify-end gap-3">
                    <button onClick={handleSave} className="bg-brand-600 hover:bg-brand-700 text-white px-8 py-3 rounded-xl font-black uppercase tracking-widest text-xs shadow-lg transition-all active:scale-95 flex items-center gap-2">
                      <IconCheck /> Зберегти зміни
                    </button>
                  </div>
                )}
              </div>

              {/* BLOCK 2: AUTO-CALCULATION */}
              <div className="space-y-6">
                <div className="bg-surface-900 dark:bg-surface-950 p-6 rounded-2xl shadow-lg text-white border border-surface-800">
                  <h3 className="text-sm font-black uppercase tracking-widest text-surface-400 mb-4 flex items-center gap-2">
                    <IconCalculator /> Авторозрахунок
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center text-surface-300">
                      <span>Базова зарплата</span>
                      <span className="font-mono">{calculatedPayroll.baseSalary.toFixed(2)}</span>
                    </div>
                    {calculatedPayroll.nightBonus > 0 && (
                      <div className="flex justify-between items-center text-emerald-400">
                        <span>+ Нічні</span>
                        <span className="font-mono">+{calculatedPayroll.nightBonus.toFixed(2)}</span>
                      </div>
                    )}
                    {calculatedPayroll.weekendBonus > 0 && (
                      <div className="flex justify-between items-center text-emerald-400">
                        <span>+ Вихідні</span>
                        <span className="font-mono">+{calculatedPayroll.weekendBonus.toFixed(2)}</span>
                      </div>
                    )}
                    {calculatedPayroll.holidayBonus > 0 && (
                      <div className="flex justify-between items-center text-emerald-400">
                        <span>+ Святкові</span>
                        <span className="font-mono">+{calculatedPayroll.holidayBonus.toFixed(2)}</span>
                      </div>
                    )}
                    {calculatedPayroll.overtimeBonus > 0 && (
                      <div className="flex justify-between items-center text-emerald-400">
                        <span>+ Přesčas</span>
                        <span className="font-mono">+{calculatedPayroll.overtimeBonus.toFixed(2)}</span>
                      </div>
                    )}
                    {calculatedPayroll.vacationPay > 0 && (
                      <div className="flex justify-between items-center text-emerald-400">
                        <span>+ Dovolená</span>
                        <span className="font-mono">+{calculatedPayroll.vacationPay.toFixed(2)}</span>
                      </div>
                    )}
                    {((calculatedPayroll.bonus || 0) + (calculatedPayroll.premium || 0) + (calculatedPayroll.otherBonuses || 0)) > 0 && (
                      <div className="flex justify-between items-center text-emerald-400">
                        <span>+ Бонуси/Премії</span>
                        <span className="font-mono">+{((calculatedPayroll.bonus || 0) + (calculatedPayroll.premium || 0) + (calculatedPayroll.otherBonuses || 0)).toFixed(2)}</span>
                      </div>
                    )}
                    
                    <div className="my-3 border-t border-surface-700"></div>
                    
                    <div className="flex justify-between items-center font-bold text-white">
                      <span>Hrubá mzda (Брутто)</span>
                      <span className="font-mono">{calculatedPayroll.grossPay.toFixed(2)}</span>
                    </div>

                    <div className="my-3 border-t border-surface-700"></div>

                    {(calculatedPayroll.socialInsurance || 0) > 0 && (
                      <div className="flex justify-between items-center text-red-400">
                        <span>- Соц. страхування</span>
                        <span className="font-mono">-{(calculatedPayroll.socialInsurance || 0).toFixed(2)}</span>
                      </div>
                    )}
                    {(calculatedPayroll.healthInsurance || 0) > 0 && (
                      <div className="flex justify-between items-center text-red-400">
                        <span>- Мед. страхування</span>
                        <span className="font-mono">-{(calculatedPayroll.healthInsurance || 0).toFixed(2)}</span>
                      </div>
                    )}
                    {(calculatedPayroll.tax || 0) > 0 && (
                      <div className="flex justify-between items-center text-red-400">
                        <span>- Податок</span>
                        <span className="font-mono">-{(calculatedPayroll.tax || 0).toFixed(2)}</span>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center font-bold text-white mt-2">
                      <span>Čistá mzda (Нетто)</span>
                      <span className="font-mono">{(calculatedPayroll.grossPay - (calculatedPayroll.socialInsurance || 0) - (calculatedPayroll.healthInsurance || 0) - (calculatedPayroll.tax || 0)).toFixed(2)}</span>
                    </div>

                    <div className="my-3 border-t border-surface-700"></div>

                    {(calculatedPayroll.advanceDeductions || 0) > 0 && (
                      <div className="flex justify-between items-center text-amber-400">
                        <span>- Аванси</span>
                        <span className="font-mono">-{(calculatedPayroll.advanceDeductions || 0).toFixed(2)}</span>
                      </div>
                    )}
                    {(calculatedPayroll.housingDeductions || 0) > 0 && (
                      <div className="flex justify-between items-center text-red-400">
                        <span>- Житло</span>
                        <span className="font-mono">-{(calculatedPayroll.housingDeductions || 0).toFixed(2)}</span>
                      </div>
                    )}
                    {((calculatedPayroll.penalty || 0) + (calculatedPayroll.otherDeductions || 0)) > 0 && (
                      <div className="flex justify-between items-center text-red-400">
                        <span>- Штрафи/Інше</span>
                        <span className="font-mono">-{((calculatedPayroll.penalty || 0) + (calculatedPayroll.otherDeductions || 0)).toFixed(2)}</span>
                      </div>
                    )}

                    <div className="my-4 border-t-2 border-surface-700"></div>

                    <div className="flex justify-between items-end">
                      <span className="text-xs font-black uppercase tracking-widest text-emerald-400">До виплати</span>
                      <div className="text-3xl font-black text-emerald-400 leading-none">
                        {netPay.toFixed(2)} <span className="text-sm">CZK</span>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'FILES' && (
            <div className="premium-card p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-sm font-black uppercase tracking-widest text-surface-800 dark:text-surface-200">Файли до зарплати</h3>
                <button className="bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-brand-100 dark:hover:bg-brand-500/20 transition-colors flex items-center gap-2">
                  <IconUpload /> Завантажити
                </button>
              </div>

              {myFiles.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl">
                  <div className="w-16 h-16 bg-surface-50 dark:bg-surface-800 rounded-full flex items-center justify-center mx-auto mb-4 text-surface-400">
                    <IconFileText />
                  </div>
                  <p className="text-sm font-bold text-surface-500">Немає завантажених файлів</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myFiles.map(f => (
                    <div key={f.id} className="flex items-center justify-between p-4 rounded-xl border border-surface-100 dark:border-surface-800 bg-surface-50 dark:bg-surface-800/50">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-white dark:bg-surface-700 rounded-lg flex items-center justify-center text-surface-400 shadow-sm">
                          <IconFileText />
                        </div>
                        <div>
                          <p className="font-bold text-sm text-surface-900 dark:text-white">{f.name}</p>
                          <p className="text-[10px] font-semibold text-surface-500">{new Date(f.uploadedAt).toLocaleString()} • {f.type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="p-2 text-surface-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-lg transition-colors"><IconEye /></button>
                        <button className="p-2 text-surface-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-lg transition-colors"><IconDownload /></button>
                        <button onClick={() => deletePayrollFile(f.id)} className="p-2 text-surface-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"><IconTrash /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'CONDITIONS' && (
            <div className="bg-white dark:bg-surface-900 p-6 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-sm">
              <h3 className="text-sm font-black uppercase tracking-widest text-surface-800 dark:text-surface-200 mb-6">Kmenové podmínky заводу</h3>
              <div className="p-6 bg-surface-50 dark:bg-surface-800/50 rounded-xl border border-surface-100 dark:border-surface-800">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-brand-100 dark:bg-brand-900/50 text-brand-600 dark:text-brand-400 rounded-xl flex items-center justify-center">
                    <IconFileText />
                  </div>
                  <div>
                    <h4 className="font-black text-surface-900 dark:text-white">Умови заводу {factory?.name}</h4>
                    <p className="text-xs font-bold text-surface-500">Актуальна версія від 01.01.2026</p>
                  </div>
                </div>
                <button className="w-full py-3 bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 rounded-xl text-xs font-black uppercase tracking-widest text-surface-700 dark:text-surface-300 hover:border-brand-400 transition-colors">
                  Відкрити документ
                </button>
              </div>
            </div>
          )}

          {activeTab === 'HISTORY' && (
            <div className="bg-white dark:bg-surface-900 p-6 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-sm">
              <h3 className="text-sm font-black uppercase tracking-widest text-surface-800 dark:text-surface-200 mb-6">Історія змін</h3>
              
              {myHistory.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl">
                  <p className="text-sm font-bold text-surface-500">Історія порожня</p>
                </div>
              ) : (
                <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-transurface-x-px md:before:mx-auto md:before:transurface-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-surface-200 dark:before:via-surface-800 before:to-transparent">
                  {myHistory.map((h, i) => {
                    const author = users.find(u => u.id === h.changedBy);
                    return (
                      <div key={h.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white dark:border-surface-900 bg-surface-100 dark:bg-surface-800 text-surface-500 shadow shrink-0 md:order-1 md:group-odd:-transurface-x-1/2 md:group-even:transurface-x-1/2">
                          <IconHistory />
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white dark:bg-surface-800 p-4 rounded-2xl border border-surface-100 dark:border-surface-700 shadow-sm">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-black text-sm text-surface-900 dark:text-white">{author?.name || 'Система'}</span>
                            <span className="text-[10px] font-bold text-surface-400">{new Date(h.changedAt).toLocaleString()}</span>
                          </div>
                          <p className="text-xs font-medium text-surface-600 dark:text-surface-300 mb-2">{h.changes}</p>
                          <div className="flex items-center gap-2 text-[10px] font-mono bg-surface-50 dark:bg-surface-900 p-2 rounded-lg">
                            <span className="text-surface-500">{h.oldNetPay} CZK</span>
                            <span className="text-surface-400">→</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">{h.newNetPay} CZK</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
