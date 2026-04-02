import React, { useState } from 'react';
import { User, Advance, Payroll, PayrollManualCoefficients } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { applyPdfUtf8Fonts, PDF_UTF8_FONT_FAMILY, pdfUtf8HeadStyles, pdfUtf8TableStyles } from '../../utils/jspdfUtf8Font';
import { IconEye, IconDocument } from '../Icons';
import { WorkerQuickActions } from '../WorkerQuickActions';

export const PayrollCard: React.FC<{
  payroll: Payroll;
  users: User[];
  advances: Advance[];
  currentUser: User;
  onOpenDetails: (id: string) => void;
  onShowQR: (id: string) => void;
  onShowDocuments: (workerId: string) => void;
  onUpdatePayroll?: (id: string, data: Partial<Payroll>) => void;
}> = ({ payroll, users, advances, currentUser, onOpenDetails, onShowQR, onShowDocuments, onUpdatePayroll }) => {
  const { payrollCoefficients } = useStore();
  const [isFlipped, setIsFlipped] = useState(false);
  const [edited, setEdited] = useState<Payroll>({
    ...payroll,
    monthlyTaxRelief: payroll.monthlyTaxRelief ?? 2570,
    signedTaxDeclaration: payroll.signedTaxDeclaration !== false,
  });
  const worker = users.find(u => u.id === payroll.workerId);
  const isPaid = payroll.status === 'PAID';

  const statusColors = {
    DRAFT: {
      line: 'bg-surface-400',
      badge: 'bg-surface-100 text-surface-700 dark:bg-surface-800 dark:text-surface-300',
      footer: 'bg-surface-50/50 dark:bg-surface-900 border-surface-100 dark:border-surface-800',
      footerText: 'text-surface-400',
      actions: 'bg-surface-50 dark:bg-surface-900/50 border-surface-100 dark:border-surface-800',
      text: 'text-surface-600 dark:text-surface-400'
    },
    CALCULATED: {
      line: 'bg-blue-500',
      badge: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400',
      footer: 'bg-blue-50/50 dark:bg-blue-900/40 border-blue-100 dark:border-blue-800/50',
      footerText: 'text-blue-700 dark:text-blue-400',
      actions: 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800/50',
      text: 'text-blue-600 dark:text-blue-400'
    },
    READY: {
      line: 'bg-amber-400',
      badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400',
      footer: 'bg-amber-50/50 dark:bg-amber-900/40 border-amber-100 dark:border-amber-800/50',
      footerText: 'text-amber-700 dark:text-amber-400',
      actions: 'bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800/50',
      text: 'text-amber-600 dark:text-amber-400'
    },
    PAID: {
      line: 'bg-emerald-500',
      badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400',
      footer: 'bg-emerald-100/50 dark:bg-emerald-900/40 border-emerald-200 dark:border-emerald-800/50',
      footerText: 'text-emerald-700 dark:text-emerald-400',
      actions: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50',
      text: 'text-emerald-600 dark:text-emerald-400'
    },
    CANCELLED: {
      line: 'bg-red-500',
      badge: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400',
      footer: 'bg-red-50/50 dark:bg-red-900/40 border-red-100 dark:border-red-800/50',
      footerText: 'text-red-700 dark:text-red-400',
      actions: 'bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800/50',
      text: 'text-red-600 dark:text-red-400'
    }
  };

  const getStatusLabel = (status: Payroll['status']) => {
    switch (status) {
      case 'DRAFT': return 'Чернетка';
      case 'CALCULATED': return 'Пораховано';
      case 'READY': return 'Готово до виплати';
      case 'PAID': return 'Виплачено';
      case 'CANCELLED': return 'Скасовано';
      default: return status;
    }
  };

  const colors = statusColors[payroll.status] || statusColors.DRAFT;

  const getCoefficients = () => {
    // Priority: Worker -> Factory -> Global
    let baseCoeff = {
      base: 1,
      weekend: 1.25,
      holiday: 2.0,
      overtime: 1.25,
      night: 1.20,
      vacation: 1.0,
      sick: 0.6,
      bonus: 1.0,
      premium: 1.0,
      housingCompensation: 1.0,
      otherAdditions: 1.0
    };

    const workerCoeff = payrollCoefficients.find(c => c.workerId === payroll.workerId);
    if (workerCoeff) baseCoeff = { ...baseCoeff, ...workerCoeff };
    else {
      const factoryCoeff = payrollCoefficients.find(c => c.factoryId === payroll.factoryId && !c.workerId);
      if (factoryCoeff) baseCoeff = { ...baseCoeff, ...factoryCoeff };
      else {
        const globalCoeff = payrollCoefficients.find(c => !c.factoryId && !c.workerId);
        if (globalCoeff) baseCoeff = { ...baseCoeff, ...globalCoeff };
      }
    }

    // Apply manual overrides for this specific payroll
    if (edited.manualCoefficients) {
      if (edited.manualCoefficients.overtime !== undefined) baseCoeff.overtime = edited.manualCoefficients.overtime;
      if (edited.manualCoefficients.night !== undefined) baseCoeff.night = edited.manualCoefficients.night;
      if (edited.manualCoefficients.weekend !== undefined) baseCoeff.weekend = edited.manualCoefficients.weekend;
      if (edited.manualCoefficients.holiday !== undefined) baseCoeff.holiday = edited.manualCoefficients.holiday;
      if (edited.manualCoefficients.vacation !== undefined) baseCoeff.vacation = edited.manualCoefficients.vacation;
      if (edited.manualCoefficients.housingCompensation !== undefined) baseCoeff.housingCompensation = edited.manualCoefficients.housingCompensation;
      if (edited.manualCoefficients.otherAdditions !== undefined) baseCoeff.otherAdditions = edited.manualCoefficients.otherAdditions;
    }

    return baseCoeff;
  };

  const calculatePayroll = (data: Payroll) => {
    const isAgency = worker?.paymentModel === 'AGENCY';
    const hourlyRate = data.hourlyRate || 0;
    const avgHourlyRate = data.prumerVydalek || hourlyRate;
    const workedHours = data.workedHours || 0;
    const coeff = getCoefficients();
    
    const baseGross = workedHours * hourlyRate * coeff.base;
    const nightPay = (data.nightHours || 0) * avgHourlyRate * (coeff.night - 1);
    const weekendPay = (data.weekendHours || 0) * avgHourlyRate * (coeff.weekend - 1);
    const overtimePay = (data.overtimeHours || 0) * avgHourlyRate * (coeff.overtime - 1);
    const holidayPay = (data.holidayHours || 0) * avgHourlyRate * (coeff.holiday - 1);
    const vacationPay = (data.vacationHours || 0) * avgHourlyRate * coeff.vacation;
    const sickPay = (data.sickLeaveHours || 0) * avgHourlyRate * coeff.sick;
    
    const grossWage = baseGross 
      + nightPay 
      + weekendPay 
      + overtimePay 
      + holidayPay 
      + vacationPay 
      + sickPay
      + (data.bonus || 0) * coeff.bonus
      + (data.premium || 0) * coeff.premium
      + (data.otherBonuses || 0) * coeff.otherAdditions
      + (data.housingCompensation || 0) * coeff.housingCompensation;
      
    const socialInsuranceWorkerPct = data.manualCoefficients?.socialInsuranceWorkerPct ?? 0.071;
    const healthInsuranceWorkerPct = data.manualCoefficients?.healthInsuranceWorkerPct ?? 0.045;
    const taxAdvancePct = data.manualCoefficients?.taxAdvancePct ?? 0.15;
    const socialInsuranceEmployerPct = data.manualCoefficients?.socialInsuranceEmployerPct ?? 0.248;
    const healthInsuranceEmployerPct = data.manualCoefficients?.healthInsuranceEmployerPct ?? 0.09;

    let socialInsurance = 0;
    let healthInsurance = 0;
    let taxAdvanceAfterReliefs = 0;
    let employerSocial = 0;
    let employerHealth = 0;

    if (!isAgency) {
      socialInsurance = Math.round(grossWage * socialInsuranceWorkerPct);
      healthInsurance = Math.round(grossWage * healthInsuranceWorkerPct);
      
      const taxableBase = Math.ceil(grossWage / 100) * 100;
      const taxAdvanceRaw = taxableBase * taxAdvancePct;
      
      const isSigned = data.signedTaxDeclaration !== false; // Default true
      const taxRelief = data.monthlyTaxRelief ?? 2570;
      const childBonus = data.childBonus || 0;
      const extraReliefs = data.extraTaxReliefs || 0;
      
      taxAdvanceAfterReliefs = taxAdvanceRaw;
      if (isSigned) {
        taxAdvanceAfterReliefs = Math.max(0, taxAdvanceRaw - taxRelief - childBonus - extraReliefs);
      }

      employerSocial = Math.round(grossWage * socialInsuranceEmployerPct);
      employerHealth = Math.round(grossWage * healthInsuranceEmployerPct);
    }
    
    const netWage = grossWage - socialInsurance - healthInsurance - taxAdvanceAfterReliefs;

    const deductions = (data.advanceDeductions || 0) 
      + (data.penalty || 0) 
      + (data.otherDeductions || 0)
      + (data.housingDeductions || 0);
      
    const doVyplaty = netWage - deductions;
    
    const totalEmployerCost = grossWage + employerSocial + employerHealth;

    return {
      baseGross,
      nightPay,
      weekendPay,
      overtimePay,
      holidayPay,
      vacationPay,
      sickPay,
      grossWage,
      socialInsurance,
      healthInsurance,
      taxAdvanceAfterReliefs,
      netWage,
      deductions,
      doVyplaty,
      employerSocial,
      employerHealth,
      totalEmployerCost
    };
  };

  const calc = calculatePayroll(edited);

  // Live recalculation
  const handleUpdate = (field: keyof Payroll, value: any) => {
    setEdited(prev => {
      const updated = { ...prev, [field]: value };
      const newCalc = calculatePayroll(updated);
      
      const final = {
        ...updated,
        baseSalary: newCalc.baseGross,
        grossPay: newCalc.grossWage,
        netPay: newCalc.doVyplaty
      };

      if (onUpdatePayroll) {
        onUpdatePayroll(payroll.id, final);
      }
      return final;
    });
  };

  const generatePDF = async () => {
    const doc = new jsPDF();
    await applyPdfUtf8Fonts(doc);
    const c = calculatePayroll(edited);
    const isAgency = worker?.paymentModel === 'AGENCY';
    
    doc.setFontSize(18);
    doc.text('Výplatní páska', 14, 20);
    
    doc.setFontSize(12);
    doc.text(`Zaměstnanec: ${worker?.name || 'Neznámý'}`, 14, 30);
    doc.text(`Období: ${payroll.month}`, 14, 38);
    
    autoTable(doc, {
      startY: 45,
      head: [['A. Vstupní data', 'Hodnota']],
      body: isAgency ? [
        ['Odpracované hodiny', `${edited.workedHours || 0} h`],
        ['Fixní sazba', `${edited.hourlyRate || 0} CZK/h`],
        ['Základní výdělek', `${c.baseGross.toFixed(2)} CZK`]
      ] : [
        ['Odpracované hodiny', `${edited.workedHours || 0} h`],
        ['Základní sazba', `${edited.hourlyRate || 0} CZK/h`],
        ['Průměrný výdělek', `${edited.prumerVydalek || edited.hourlyRate || 0} CZK/h`],
        ['Noční hodiny', `${edited.nightHours || 0} h`],
        ['Víkendové hodiny', `${edited.weekendHours || 0} h`],
        ['Sváteční hodiny', `${edited.holidayHours || 0} h`],
        ['Přesčas hodiny', `${edited.overtimeHours || 0} h`],
        ['Dovolená hodiny', `${edited.vacationHours || 0} h`],
        ['Nemocenské / absence', `${edited.sickLeaveHours || 0} h`]
      ],
      theme: 'grid',
      styles: { ...pdfUtf8TableStyles },
      headStyles: { ...pdfUtf8HeadStyles, fillColor: [71, 85, 105] }
    });
    
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 10,
      head: [['B. Nárokové složky mzdy', 'Částka (CZK)']],
      body: isAgency ? [
        ...(edited.premium ? [['Prémie', edited.premium.toFixed(2)]] : []),
        ...(edited.bonus ? [['Bonusy', edited.bonus.toFixed(2)]] : []),
        ...(edited.housingCompensation ? [['Kompenzace bydlení', edited.housingCompensation.toFixed(2)]] : [])
      ] : [
        ['Základní mzda', c.baseGross.toFixed(2)],
        ...(c.nightPay > 0 ? [['Noční příplatek', c.nightPay.toFixed(2)]] : []),
        ...(c.weekendPay > 0 ? [['Víkendový příplatek', c.weekendPay.toFixed(2)]] : []),
        ...(c.overtimePay > 0 ? [['Přesčas příplatek', c.overtimePay.toFixed(2)]] : []),
        ...(c.holidayPay > 0 ? [['Svátek', c.holidayPay.toFixed(2)]] : []),
        ...(c.vacationPay > 0 ? [['Dovolená', c.vacationPay.toFixed(2)]] : []),
        ...(c.sickPay > 0 ? [['Nemocenské / absence', c.sickPay.toFixed(2)]] : []),
        ...(edited.bonus ? [['Bonusy', edited.bonus.toFixed(2)]] : []),
        ...(edited.premium ? [['Prémie', edited.premium.toFixed(2)]] : []),
        ...(edited.otherBonuses ? [['Jiné příplatky', edited.otherBonuses.toFixed(2)]] : []),
        ...(edited.housingCompensation ? [['Kompenzace bydlení', edited.housingCompensation.toFixed(2)]] : [])
      ],
      theme: 'grid',
      styles: { ...pdfUtf8TableStyles },
      headStyles: { ...pdfUtf8HeadStyles, fillColor: [16, 185, 129] }
    });
    
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 10,
      head: [['C. Srážky', 'Částka (CZK)']],
      body: isAgency ? [
        ...(edited.advanceDeductions ? [['Zálohy', `-${edited.advanceDeductions.toFixed(2)}`]] : []),
        ...(edited.penalty ? [['Pokuty', `-${edited.penalty.toFixed(2)}`]] : []),
        ...(edited.housingDeductions ? [['Srážka za ubytování', `-${edited.housingDeductions.toFixed(2)}`]] : [])
      ] : [
        ['Sociální pojištění (zaměstnanec)', `-${c.socialInsurance.toFixed(2)}`],
        ['Zdravotní pojištění (zaměstnanec)', `-${c.healthInsurance.toFixed(2)}`],
        ['Záloha na daň (po slevách)', `-${c.taxAdvanceAfterReliefs.toFixed(2)}`],
        ...(edited.advanceDeductions ? [['Zálohy', `-${edited.advanceDeductions.toFixed(2)}`]] : []),
        ...(edited.penalty ? [['Pokuty', `-${edited.penalty.toFixed(2)}`]] : []),
        ...(edited.housingDeductions ? [['Srážka za ubytování', `-${edited.housingDeductions.toFixed(2)}`]] : []),
        ...(edited.otherDeductions ? [['Jiné srážky', `-${edited.otherDeductions.toFixed(2)}`]] : [])
      ],
      theme: 'grid',
      styles: { ...pdfUtf8TableStyles },
      headStyles: { ...pdfUtf8HeadStyles, fillColor: [245, 158, 11] }
    });
    
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 10,
      head: [['D. Souhrn', 'Částka (CZK)']],
      body: isAgency ? [
        ['Čistá částka k výplatě', c.doVyplaty.toFixed(2)]
      ] : [
        ['Hrubá mzda', c.grossWage.toFixed(2)],
        ['Čistá mzda', c.netWage.toFixed(2)],
        ['Do výplaty', c.doVyplaty.toFixed(2)]
      ],
      theme: 'grid',
      styles: { ...pdfUtf8TableStyles, fontStyle: 'bold' },
      headStyles: { ...pdfUtf8HeadStyles, fillColor: [15, 23, 42] }
    });
    
    if (!isAgency) {
      autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 10,
        head: [['Náklady zaměstnavatele', 'Částka (CZK)']],
        body: [
          ['Sociální pojištění (24.8%)', c.employerSocial.toFixed(2)],
          ['Zdravotní pojištění (9%)', c.employerHealth.toFixed(2)],
          ['Celkové náklady', c.totalEmployerCost.toFixed(2)]
        ],
        theme: 'grid',
        styles: { ...pdfUtf8TableStyles },
        headStyles: { ...pdfUtf8HeadStyles, fillColor: [100, 116, 139] }
      });
    }
    
    let currentY = (doc as any).lastAutoTable.finalY + 10;

    if (worker?.iban) {
      const msg = `ZP ${payroll.month} - ${worker?.name || 'Працівник'}`;
      const amountStr = c.doVyplaty.toFixed(2);
      const spaydString = `SPD*1.0*ACC:${worker.iban}*RN:${worker?.name || 'Worker'}*AM:${amountStr}*CC:CZK*MSG:${msg}`;
      try {
        const url = await QRCode.toDataURL(spaydString, { width: 100, margin: 1 });
        // Add QR code to the right side if there is space, or below
        if (currentY + 40 > 280) {
          doc.addPage();
          currentY = 20;
        }
        doc.addImage(url, 'PNG', 14, currentY, 40, 40);
        doc.setFontSize(10);
        doc.setFont(PDF_UTF8_FONT_FAMILY, 'normal');
        doc.text('QR Platba', 14, currentY + 45);
      } catch (err) {
        console.error("QR generation failed for PDF", err);
      }
    }

    doc.save(`vyplatni_paska_${worker?.name?.replace(/\s+/g, '_') || 'neznamy'}_${payroll.month}.pdf`);
  };

  const InputRow = ({ label, field, type = "number" }: { label: string, field: keyof Payroll, type?: string }) => (
    <div className="flex justify-between items-center py-2 border-b border-surface-200 dark:border-surface-800 last:border-0">
      <span className="text-xs font-bold text-surface-500 uppercase tracking-wider">{label}</span>
      <input 
        type={type}
        value={edited[field] ?? ''}
        onChange={(e) => handleUpdate(field, type === 'number' ? Number(e.target.value) : e.target.value)}
        className="w-24 text-right text-sm font-black bg-transparent border-b-2 border-transparent focus:border-brand-500 outline-none transition-colors dark:text-white"
        placeholder="0"
      />
    </div>
  );

  const ManualCoeffRow = ({ label, field, placeholder }: { label: string, field: keyof PayrollManualCoefficients, placeholder: string }) => (
    <div className="flex justify-between items-center py-2 border-b border-surface-200 dark:border-surface-800 last:border-0">
      <span className="text-xs font-bold text-surface-500 uppercase tracking-wider">{label}</span>
      <input 
        type="number"
        step="0.001"
        value={edited.manualCoefficients?.[field] ?? ''}
        onChange={(e) => {
          const val = e.target.value === '' ? undefined : Number(e.target.value);
          handleUpdate('manualCoefficients', {
            ...(edited.manualCoefficients || {}),
            [field]: val
          });
        }}
        className="w-24 text-right text-sm font-black bg-transparent border-b-2 border-transparent focus:border-brand-500 outline-none transition-colors dark:text-white"
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <div className="w-full relative z-10 group" style={{ perspective: '2000px' }}>
      <div 
        className="w-full relative transition-transform duration-[600ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
        style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
      >
          
          {/* ======================= FRONT SIDE ======================= */}
          <div 
            style={{ 
              backfaceVisibility: 'hidden', 
              zIndex: isFlipped ? 1 : 2, 
              pointerEvents: isFlipped ? 'none' : 'auto' 
            }} 
            className="w-full min-h-[450px] premium-card hover:shadow-xl transition-all flex flex-col overflow-hidden"
          >
            <div className="p-6 flex-1 flex flex-col cursor-pointer" onClick={() => setIsFlipped(true)}>
              <div className="flex justify-between items-start mb-4 shrink-0">
                <span className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${colors.badge}`}>
                  {getStatusLabel(payroll.status)}
                </span>
                <span className="text-xs font-bold text-surface-400 uppercase tracking-widest bg-surface-50 dark:bg-surface-800 px-2 py-1 rounded-md">{payroll.month}</span>
              </div>

              <div className="mb-6 shrink-0 flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-black text-surface-900 dark:text-white leading-tight mb-1">{currentUser.role === 'WORKER' ? 'Зарплата' : worker?.name}</h3>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-surface-500">{currentUser.role === 'WORKER' ? payroll.month : 'Працівник'}</p>
                    {worker?.paymentModel && (
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${worker.paymentModel === 'FACTORY' ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-400' : 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400'}`}>
                        {worker.paymentModel === 'FACTORY' ? 'Kmenový' : 'Agentura'}
                      </span>
                    )}
                  </div>
                  {payroll.status === 'PAID' && payroll.paymentDate && (
                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-2">
                      Виплачено: {new Date(payroll.paymentDate).toLocaleDateString('uk-UA')}
                    </p>
                  )}
                  {payroll.statusUpdatedAt && payroll.statusChangedBy && (
                    <p className="text-[9px] font-bold text-surface-400 mt-1">
                      Змінено: {new Date(payroll.statusUpdatedAt).toLocaleDateString('uk-UA')} ({users.find(u => u.id === payroll.statusChangedBy)?.name || 'Система'})
                    </p>
                  )}
                </div>
                {currentUser.role !== 'WORKER' && worker && (
                  <div className="shrink-0 ml-2">
                    <WorkerQuickActions worker={worker} />
                  </div>
                )}
              </div>

              <div className="flex-1 flex flex-col justify-center space-y-3 shrink-0">
                <div className="flex justify-between items-center p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50 border border-surface-100 dark:border-surface-800">
                  <span className="text-[10px] font-black uppercase tracking-widest text-surface-500">Години</span>
                  <span className="font-bold text-surface-900 dark:text-white">{payroll.workedHours || 0} г.</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50 border border-surface-100 dark:border-surface-800">
                  <span className="text-[10px] font-black uppercase tracking-widest text-surface-500">Ставка</span>
                  <span className="font-bold text-surface-900 dark:text-white">{payroll.hourlyRate || 0} CZK</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50 border border-surface-100 dark:border-surface-800">
                  <span className="text-[10px] font-black uppercase tracking-widest text-surface-500">Аванси</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">-{payroll.advanceDeductions} CZK</span>
                </div>
              </div>
            </div>

            <div className={`p-5 pt-3 text-center shrink-0 border-t ${colors.footer}`}>
               <div className={`text-[10px] font-black uppercase tracking-widest mb-1 ${colors.footerText}`}>До виплати</div>
               <div className={`text-4xl font-black leading-none drop-shadow-sm ${colors.text}`}>
                 {payroll.netPay} <span className={`text-sm font-bold opacity-80`}>CZK</span>
               </div>
            </div>

            <div className={`p-4 border-t flex gap-2 shrink-0 no-flip ${colors.actions}`}>
               <button 
                 onClick={(e) => { e.stopPropagation(); setIsFlipped(true); }}
                 className="flex-1 h-11 border rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all shadow-sm flex items-center justify-center gap-1.5 bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:border-brand-400"
               >
                 <IconEye className="w-4 h-4" /> Деталі
               </button>
               {worker?.paymentModel === 'FACTORY' ? (
                 <button 
                   onClick={(e) => { e.stopPropagation(); onShowDocuments(payroll.workerId); }}
                   className="flex-1 h-11 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all shadow-sm border flex items-center justify-center gap-1.5 bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700 border-surface-200 dark:border-surface-700"
                 >
                   <IconDocument className="w-4 h-4" /> Документи
                 </button>
               ) : (
                 <button 
                   onClick={(e) => { e.stopPropagation(); onShowQR(payroll.id); }}
                   className="flex-1 h-11 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all shadow-sm border flex items-center justify-center gap-1.5 bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700 border-surface-200 dark:border-surface-700"
                 >
                   QR-КОД
                 </button>
               )}
               <button 
                 onClick={(e) => { e.stopPropagation(); generatePDF(); }}
                 className="flex-1 h-11 rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all shadow-sm border flex items-center justify-center gap-1.5 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400 hover:bg-brand-100 dark:hover:bg-brand-500/20 border-brand-200 dark:border-brand-500/30"
               >
                 PDF
               </button>
            </div>
          </div>

          {/* ======================= BACK SIDE ======================= */}
          <div 
            style={{ 
              backfaceVisibility: 'hidden', 
              transform: 'rotateY(180deg)',
              zIndex: isFlipped ? 2 : 1, 
              pointerEvents: isFlipped ? 'auto' : 'none' 
            }} 
            className="absolute inset-0 w-full h-full bg-surface-50 dark:bg-surface-950 rounded-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.1)] border border-surface-300 dark:border-surface-700 flex flex-col overflow-hidden"
          >
            {/* Back Header */}
            <div className="p-5 border-b border-surface-200/50 dark:border-surface-800/50 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl flex justify-between items-center shrink-0 relative z-10">
               <div className="flex items-center gap-3">
                 <button 
                   type="button"
                   onClick={(e) => { 
                     e.preventDefault(); 
                     e.stopPropagation(); 
                     setIsFlipped(false); 
                   }} 
                   className="p-2 bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 rounded-xl hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors"
                   title="Повернутись назад"
                 >
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                 </button>
                 <div>
                   <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-sm truncate max-w-[180px]">Výplatní páska</h3>
                   <p className="text-[10px] font-bold text-surface-500 mt-0.5 truncate max-w-[180px]">{worker?.name} • {payroll.month}</p>
                 </div>
               </div>
            </div>

            {/* Back Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
              
              {/* A. VSTUPNÍ DATA / ZÁKLAD */}
              <div>
                <h4 className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-3">
                  {worker?.paymentModel === 'AGENCY' ? 'A. ZÁKLAD' : 'A. Vstupní data'}
                </h4>
                <div className="premium-card p-4">
                  <InputRow label="Odpracované hodiny" field="workedHours" />
                  <InputRow label={worker?.paymentModel === 'AGENCY' ? "Fixní sazba (CZK)" : "Základní sazba (CZK)"} field="hourlyRate" />
                  
                  {worker?.paymentModel !== 'AGENCY' && (
                    <>
                      <InputRow label="Průměrný výdělek (CZK)" field="prumerVydalek" />
                      <InputRow label="Noční hodiny" field="nightHours" />
                      <InputRow label="Робота у вихідні" field="weekendHours" />
                      <InputRow label="Sváteční hodiny" field="holidayHours" />
                      <InputRow label="Přesčas hodiny" field="overtimeHours" />
                      <InputRow label="Dovolená hodiny" field="vacationHours" />
                      <InputRow label="Nemocenské / absence" field="sickLeaveHours" />
                      
                      <div className="pt-2 mt-2 border-t border-surface-100 dark:border-surface-800">
                        <div className="flex justify-between items-center py-2 border-b border-surface-200 dark:border-surface-800 last:border-0">
                          <span className="text-xs font-bold text-surface-500 uppercase tracking-wider">Podepsané prohlášení k dani</span>
                          <input 
                            type="checkbox"
                            checked={edited.signedTaxDeclaration !== false}
                            onChange={(e) => handleUpdate('signedTaxDeclaration', e.target.checked)}
                            className="w-5 h-5 rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                          />
                        </div>
                        <InputRow label="Sleva na poplatníka (CZK)" field="monthlyTaxRelief" />
                        <InputRow label="Daňové zvýhodnění na děti" field="childBonus" />
                      </div>
                    </>
                  )}
                  {worker?.paymentModel === 'AGENCY' && (
                    <div className="pt-2 mt-2 border-t border-surface-100 dark:border-surface-800 flex justify-between items-center py-2">
                      <span className="text-xs font-bold text-surface-500 uppercase tracking-wider">Základní výdělek</span>
                      <span className="text-sm font-black text-surface-900 dark:text-white">{calc.baseGross.toFixed(2)} CZK</span>
                    </div>
                  )}
                </div>
              </div>

              {/* B. NÁROKOVÉ SLOŽKY MZDY / BONUSY A DOPLATKY */}
              <div>
                <h4 className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-3">
                  {worker?.paymentModel === 'AGENCY' ? 'B. BONUSY A DOPLATKY' : 'B. Nárokové složky mzdy'}
                </h4>
                <div className="premium-card p-4 space-y-2">
                  {worker?.paymentModel !== 'AGENCY' && (
                    <>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-xs font-bold text-surface-500">Základní mzda</span>
                        <span className="text-sm font-black text-surface-900 dark:text-white">{calc.baseGross.toFixed(2)} CZK</span>
                      </div>
                      {calc.nightPay > 0 && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-xs font-bold text-surface-500">Noční příplatek</span>
                          <span className="text-sm font-black text-surface-900 dark:text-white">{calc.nightPay.toFixed(2)} CZK</span>
                        </div>
                      )}
                      {calc.weekendPay > 0 && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-xs font-bold text-surface-500">Робота у вихідні</span>
                          <span className="text-sm font-black text-surface-900 dark:text-white">{calc.weekendPay.toFixed(2)} CZK</span>
                        </div>
                      )}
                      {calc.overtimePay > 0 && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-xs font-bold text-surface-500">Přesčas příplatek</span>
                          <span className="text-sm font-black text-surface-900 dark:text-white">{calc.overtimePay.toFixed(2)} CZK</span>
                        </div>
                      )}
                      {calc.holidayPay > 0 && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-xs font-bold text-surface-500">Svátek</span>
                          <span className="text-sm font-black text-surface-900 dark:text-white">{calc.holidayPay.toFixed(2)} CZK</span>
                        </div>
                      )}
                      {calc.vacationPay > 0 && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-xs font-bold text-surface-500">Dovolená</span>
                          <span className="text-sm font-black text-surface-900 dark:text-white">{calc.vacationPay.toFixed(2)} CZK</span>
                        </div>
                      )}
                      {calc.sickPay > 0 && (
                        <div className="flex justify-between items-center py-1">
                          <span className="text-xs font-bold text-surface-500">Nemocenské / absence</span>
                          <span className="text-sm font-black text-surface-900 dark:text-white">{calc.sickPay.toFixed(2)} CZK</span>
                        </div>
                      )}
                    </>
                  )}
                  
                  <div className={worker?.paymentModel !== 'AGENCY' ? "pt-2 mt-2 border-t border-surface-100 dark:border-surface-800" : ""}>
                    <InputRow label="Prémie" field="premium" />
                    <InputRow label="Bonusy" field="bonus" />
                    <InputRow label="Kompenzace bydlení" field="housingCompensation" />
                    {worker?.paymentModel !== 'AGENCY' && (
                      <InputRow label="Jiné příplatky" field="otherBonuses" />
                    )}
                  </div>
                </div>
              </div>

              {/* C. SRÁŽKY / ODEČTY */}
              <div>
                <h4 className="text-[10px] font-black uppercase tracking-widest text-amber-500 mb-3">
                  {worker?.paymentModel === 'AGENCY' ? 'C. ODEČTY' : 'C. Srážky'}
                </h4>
                <div className="premium-card p-4 space-y-2">
                  {worker?.paymentModel !== 'AGENCY' && (
                    <>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-xs font-bold text-surface-500">Sociální pojištění (zaměstnanec)</span>
                        <span className="text-sm font-black text-amber-600 dark:text-amber-400">-{calc.socialInsurance.toFixed(2)} CZK</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-xs font-bold text-surface-500">Zdravotní pojištění (zaměstnanec)</span>
                        <span className="text-sm font-black text-amber-600 dark:text-amber-400">-{calc.healthInsurance.toFixed(2)} CZK</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-xs font-bold text-surface-500">Záloha na daň (po slevách)</span>
                        <span className="text-sm font-black text-amber-600 dark:text-amber-400">-{calc.taxAdvanceAfterReliefs.toFixed(2)} CZK</span>
                      </div>
                    </>
                  )}
                  
                  <div className={worker?.paymentModel !== 'AGENCY' ? "pt-2 mt-2 border-t border-surface-100 dark:border-surface-800" : ""}>
                    <InputRow label="Zálohy" field="advanceDeductions" />
                    <InputRow label="Pokuty" field="penalty" />
                    <InputRow label="Srážka za ubytování" field="housingDeductions" />
                    {worker?.paymentModel !== 'AGENCY' && (
                      <InputRow label="Jiné srážky" field="otherDeductions" />
                    )}
                  </div>
                </div>
              </div>

              {/* D. SOUHRN / VÝSLEDEK */}
              <div className="bg-surface-900 dark:bg-black rounded-2xl p-5 shadow-lg text-white">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-4">
                  {worker?.paymentModel === 'AGENCY' ? 'D. VÝSLEDEK' : 'D. Souhrn'}
                </h4>
                
                <div className="space-y-3">
                  {worker?.paymentModel !== 'AGENCY' && (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-bold text-surface-300">Hrubá mzda</span>
                        <span className="text-lg font-black">{calc.grossWage.toFixed(2)} CZK</span>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-bold text-surface-300">Čistá mzda</span>
                        <span className="text-lg font-black">{calc.netWage.toFixed(2)} CZK</span>
                      </div>
                    </>
                  )}
                  
                  <div className={worker?.paymentModel !== 'AGENCY' ? "pt-3 border-t border-surface-700 flex justify-between items-center" : "flex justify-between items-center"}>
                    <span className="text-sm font-black text-emerald-400 uppercase tracking-widest">Čistá částka k výplatě</span>
                    <span className="text-2xl font-black text-emerald-400">{calc.doVyplaty.toFixed(2)} CZK</span>
                  </div>
                </div>
              </div>

              {/* NÁKLADY ZAMĚSTNAVATELE */}
              {worker?.paymentModel !== 'AGENCY' && (
                <div className="bg-surface-100 dark:bg-surface-800/50 rounded-2xl p-5 border border-surface-200 dark:border-surface-700">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-4">Náklady zaměstnavatele</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-surface-500">Sociální pojištění (24.8%)</span>
                      <span className="text-sm font-black text-surface-700 dark:text-surface-300">{calc.employerSocial.toFixed(2)} CZK</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-surface-500">Zdravotní pojištění (9%)</span>
                      <span className="text-sm font-black text-surface-700 dark:text-surface-300">{calc.employerHealth.toFixed(2)} CZK</span>
                    </div>
                    <div className="pt-2 mt-2 border-t border-surface-200 dark:border-surface-700 flex justify-between items-center">
                      <span className="text-xs font-black text-surface-600 dark:text-surface-400 uppercase tracking-widest">Celkové náklady</span>
                      <span className="text-base font-black text-surface-800 dark:text-surface-200">{calc.totalEmployerCost.toFixed(2)} CZK</span>
                    </div>
                  </div>
                </div>
              )}

              {/* E. MANUÁLNÍ KOEFICIENTY A PROCENTA */}
              {currentUser.role === 'OWNER' && worker?.paymentModel !== 'AGENCY' && (
                <div className="premium-card p-5">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-4">E. Manuální koeficienty a procenta</h4>
                  <div className="space-y-1">
                    <ManualCoeffRow label="Soc. pojištění zaměstnanec (0.071)" field="socialInsuranceWorkerPct" placeholder="0.071" />
                    <ManualCoeffRow label="Zdr. pojištění zaměstnanec (0.045)" field="healthInsuranceWorkerPct" placeholder="0.045" />
                    <ManualCoeffRow label="Záloha na daň (0.15)" field="taxAdvancePct" placeholder="0.15" />
                    <ManualCoeffRow label="Soc. pojištění zaměstnavatel (0.248)" field="socialInsuranceEmployerPct" placeholder="0.248" />
                    <ManualCoeffRow label="Zdr. pojištění zaměstnavatel (0.09)" field="healthInsuranceEmployerPct" placeholder="0.09" />
                    <ManualCoeffRow label="Příplatek přesčas (koef.)" field="overtime" placeholder="1.25" />
                    <ManualCoeffRow label="Příplatek noc (koef.)" field="night" placeholder="1.2" />
                    <ManualCoeffRow label="Příplatek víkend (koef.)" field="weekend" placeholder="1.25" />
                    <ManualCoeffRow label="Příplatek svátek (koef.)" field="holiday" placeholder="2.0" />
                    <ManualCoeffRow label="Náhrada dovolená (koef.)" field="vacation" placeholder="1.0" />
                  </div>
                </div>
              )}

            </div>
            
            {/* Back Footer */}
            <div className="p-4 border-t border-surface-200/50 dark:border-surface-800/50 bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl flex gap-3 shrink-0 relative z-10">
               <button 
                 onClick={() => setIsFlipped(false)}
                 className="flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-sm border bg-surface-100 dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700"
               >
                 Назад
               </button>
               <button 
                 onClick={generatePDF}
                 className="flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-sm border flex items-center justify-center gap-1.5 bg-brand-600 text-white hover:bg-brand-700 border-brand-700"
               >
                 PDF
               </button>
            </div>
          </div>
      </div>
    </div>
  );
};
