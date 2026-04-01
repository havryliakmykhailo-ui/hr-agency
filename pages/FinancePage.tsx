import React, { useState, useEffect } from 'react';
import { User, Advance, Factory, Payroll, PayrollBatch, PayrollLine, PayrollManualCoefficients } from '../types';
import { useStore } from '../contexts/StoreContext';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MoneyStack } from '../components/MoneyStack';
import { CoefficientsContent } from '../components/CoefficientsContent';
import { PayrollDetailsModal } from '../components/PayrollDetailsModal';
import QRCode from 'qrcode';
import { IconCheck, IconX, IconSettings, IconSearch, IconAdvance, IconPayroll, IconDocument, IconEdit, IconEye, IconUpload, IconTrash } from '../components/Icons';
import { toast } from 'sonner';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { WorkerQuickActions } from '../components/WorkerQuickActions';
import { WorkerDocumentsModal } from '../components/WorkerDocumentsModal';
import { calculatePayroll as calculatePayrollUtil, hoursFieldToFloat } from '../utils/payrollUtils';
import { generatePayrollPDF } from '../utils/pdfUtils';
import { geminiOcr, geminiStructure } from '../utils/ocrClient';
import { parseFileClient } from '../utils/fileParsingClient';
import { parseBremboTimesheetText, resolveVacationHoursString, sliceWorkerTimesheetChunk } from '../utils/bremboTimesheetParser';
import { assignParsedRecordsToWorkers } from '../utils/nameMatching';
import {
  vacationHoursFromRecord,
  restBreakHoursFromRecord,
  odpoledniHoursFromRecord,
  safetyBreakHoursFromRecord,
  nightHoursFromRecord,
} from '../utils/payrollImportNormalize';

const getStatusLabel = (status: string) => {
  switch (status) {
    case 'PENDING': return 'Очікує';
    case 'APPROVED': return 'Підтверджено';
    case 'REJECTED': return 'Скасовано';
    case 'PAID': return 'Виплачено';
    default: return status;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'PENDING': return 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30';
    case 'APPROVED': return 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30';
    case 'REJECTED': return 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/30';
    default: return 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-300 border-surface-200 dark:border-surface-700';
  }
};

const getHousingTypeLabel = (type?: string) => {
  if (type === 'FREE') return 'Безкоштовно';
  if (type === 'COMPENSATED') return 'Компенсація';
  return 'Утримання';
};

interface AdvanceFlipCardProps {
  advance: Advance;
  worker: User | undefined;
  factory: Factory | undefined;
  workerHistory: Advance[];
  currentUser: User;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onShowQR: (id: string) => void;
}

const AdvanceFlipCard: React.FC<AdvanceFlipCardProps> = ({ 
  advance, worker, factory, workerHistory, currentUser, onApprove, onReject, onShowQR 
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [touchStartPos, setTouchStartPos] = useState<{x: number, y: number} | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartPos({ x: e.targetTouches[0].clientX, y: e.targetTouches[0].clientY });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartPos) return;
    const diffX = touchStartPos.x - e.changedTouches[0].clientX;
    const diffY = touchStartPos.y - e.changedTouches[0].clientY;
    if (Math.abs(diffY) > Math.abs(diffX) || Math.abs(diffY) > 30) return;
    if (diffX > 50 && !isFlipped) setIsFlipped(true); 
    if (diffX < -50 && isFlipped) setIsFlipped(false); 
    setTouchStartPos(null);
  };

  const flipToBack = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a, .no-flip')) return;
    setIsFlipped(true);
  };

  const isDeducted = advance.deductedFromSalary;

  return (
    <div 
      style={{ perspective: '1500px' }} 
      className="w-full h-[520px] relative z-10 group"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div 
        style={{ 
          transformStyle: 'preserve-3d', 
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)', 
          transition: 'transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1)' 
        }} 
        className="w-full h-full relative"
      >
        {/* ======================= FRONT SIDE ======================= */}
        <div 
          style={{ 
            backfaceVisibility: 'hidden',
            zIndex: isFlipped ? 1 : 2, 
            pointerEvents: isFlipped ? 'none' : 'auto' 
          }} 
          className="absolute inset-0 w-full h-full premium-card hover:shadow-xl transition-all p-6 flex flex-col overflow-hidden cursor-pointer"
          onClick={flipToBack}
        >
          {/* Decorator line based on status */}
          <div className={`absolute top-0 left-0 w-full h-1.5 ${isDeducted ? 'bg-purple-500' : advance.status === 'PENDING' ? 'bg-amber-400' : advance.status === 'APPROVED' ? 'bg-emerald-500' : advance.status === 'REJECTED' ? 'bg-red-500' : 'bg-surface-400'}`}></div>
          
          {/* Header: Status & Date */}
          <div className="flex justify-between items-start mb-4 shrink-0">
            <span className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${isDeducted ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300' : getStatusColor(advance.status)}`}>
              {isDeducted ? 'УТРИМАНО ІЗ ЗП' : getStatusLabel(advance.status)}
            </span>
            <span className="text-xs font-bold text-surface-400 bg-surface-50 dark:bg-surface-800 px-3 py-1.5 rounded-lg border border-surface-100 dark:border-surface-700">
              {advance.date}
            </span>
          </div>

          {/* Body: Worker & Factory */}
          <div className="flex items-center gap-4 mb-4 shrink-0">
            {worker?.avatar ? (
              <img src={worker.avatar} alt="avatar" className="w-12 h-12 rounded-2xl object-cover shadow-sm ring-1 ring-surface-200 dark:ring-surface-700 shrink-0" />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-surface-100 dark:bg-surface-800 text-surface-500 font-black flex items-center justify-center text-xl shadow-inner shrink-0">
                {worker?.name.charAt(0) || '?'}
              </div>
            )}
            <div className="overflow-hidden flex-1">
              <div className="font-extrabold text-lg text-surface-900 dark:text-white leading-tight truncate">{currentUser.role === 'WORKER' ? 'Моя заявка' : (worker?.name || 'Невідомий')}</div>
              <div className="text-[10px] font-black uppercase tracking-widest text-brand-500 dark:text-brand-400 mt-1 truncate">
                {factory?.name || 'Без заводу'}
              </div>
            </div>
            {currentUser.role !== 'WORKER' && worker && (
              <div className="shrink-0">
                <WorkerQuickActions worker={worker} />
              </div>
            )}
          </div>

          {/* Clean Amount Block */}
          <div className="mb-4 bg-surface-50 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-100 dark:border-surface-700 flex flex-col gap-3 flex-1 overflow-y-auto custom-scrollbar overscroll-contain">
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-surface-400 mb-1">Сума заявки</div>
              <div className="text-3xl font-black text-surface-900 dark:text-white leading-none tracking-tight">
                {advance.amount} <span className="text-sm font-bold text-surface-500 ml-1">{advance.currency}</span>
              </div>
            </div>
            <div className="flex w-full">
              <MoneyStack amount={advance.amount} status={advance.status as any} inlineBreakdown />
            </div>
            {isDeducted && (
                <div className="mt-2 pt-2 border-t border-surface-200 dark:border-surface-700">
                    <div className="text-[9px] font-black uppercase tracking-widest text-purple-500 mb-1">Інформація про списання</div>
                    <div className="text-xs font-bold text-surface-700 dark:text-surface-300">
                        Списано із ЗП за {advance.deductedMonth}
                    </div>
                </div>
            )}
          </div>

          {/* Actions Area */}
          <div className="mt-auto pt-2 shrink-0 no-flip">
            {advance.status === 'PENDING' && currentUser.role !== 'WORKER' && (
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={(e) => { e.stopPropagation(); onApprove(advance.id); }} 
                  className="bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-xl font-black flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all text-xs uppercase tracking-widest active:scale-95"
                >
                  <IconCheck /> Підтвердити
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); onReject(advance.id); }} 
                  className="bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-500/10 dark:hover:bg-red-500/20 py-3 rounded-xl font-black flex items-center justify-center gap-2 border border-red-200 dark:border-red-900/50 transition-colors text-xs uppercase tracking-widest"
                >
                  <IconX /> Скасувати
                </button>
              </div>
            )}

            {advance.status === 'APPROVED' && advance.qrCodeUrl && currentUser.role !== 'WORKER' && !isDeducted && (
              <button 
                onClick={(e) => { e.stopPropagation(); onShowQR(advance.id); }}
                className="w-full bg-brand-50 dark:bg-brand-500/10 hover:bg-brand-100 dark:hover:bg-brand-500/20 text-brand-600 dark:text-brand-400 font-black py-3 rounded-xl border border-brand-200 dark:border-brand-500/30 transition-colors text-xs uppercase tracking-widest border-dashed"
              >
                Показати QR Код (SPD)
              </button>
            )}
            
            {advance.status === 'REJECTED' && (
              <div className="w-full text-center py-2.5 rounded-xl border-2 border-dashed border-surface-200 dark:border-surface-700 text-surface-400 text-xs font-bold uppercase tracking-widest">
                Заявку скасовано
              </div>
            )}
            
            {currentUser.role === 'WORKER' && advance.status === 'PENDING' && (
              <div className="w-full text-center py-2.5 rounded-xl border-2 border-dashed border-amber-200 dark:border-amber-900/50 text-amber-500 text-xs font-bold uppercase tracking-widest">
                Заявка в обробці
              </div>
            )}

            {currentUser.role === 'WORKER' && advance.status === 'APPROVED' && !isDeducted && (
              <div className="w-full text-center py-2.5 rounded-xl border-2 border-dashed border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-500 text-xs font-bold uppercase tracking-widest bg-emerald-50 dark:bg-emerald-500/10">
                Затверджено. Очікуйте виплату.
              </div>
            )}
            
            {currentUser.role === 'WORKER' && (advance.status === 'PAID' || isDeducted) && (
              <div className={`w-full text-center py-2.5 rounded-xl border-2 border-dashed text-xs font-bold uppercase tracking-widest ${isDeducted ? 'border-purple-200 dark:border-purple-900/50 text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20' : 'border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'}`}>
                {isDeducted ? 'Списано із Зарплати' : 'Виплачено'}
              </div>
            )}
          </div>
          
          {/* Flip indicator */}
          <div className="absolute bottom-2 left-1/2 -transurface-x-1/2 text-[8px] font-black uppercase tracking-widest text-surface-300 dark:text-surface-600 flex items-center gap-1 pointer-events-none">
            <svg className="w-3 h-3 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
            Історія
          </div>
        </div>

        {/* ======================= BACK SIDE (HISTORY) ======================= */}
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
                 <h3 className="font-black text-surface-900 dark:text-white uppercase tracking-widest text-sm truncate max-w-[180px]">Історія авансів</h3>
                 <p className="text-[10px] font-bold text-surface-500 mt-0.5 truncate max-w-[180px]">{currentUser.role === 'WORKER' ? 'Моя історія' : worker?.name}</p>
               </div>
             </div>
          </div>

          {/* History List */}
          <div 
            className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar overscroll-contain bg-surface-50 dark:bg-surface-950/50"
            style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
          >
            {workerHistory.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(h => (
               <div key={h.id} className="premium-card p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-surface-400 mb-1">{h.date.split('-').reverse().join('.')}</div>
                    <div className="text-lg font-black text-surface-900 dark:text-white leading-none">{h.amount} <span className="text-[10px] font-bold text-surface-500">CZK</span></div>
                    {h.deductedFromSalary && (
                        <div className="text-[9px] font-black uppercase tracking-widest text-purple-500 mt-1">Списано {h.deductedMonth}</div>
                    )}
                  </div>
                  <div className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${h.deductedFromSalary ? 'bg-purple-100 text-purple-700' : getStatusColor(h.status)}`}>
                     {h.deductedFromSalary ? 'DEDUCTED' : getStatusLabel(h.status)}
                  </div>
               </div>
            ))}
            {workerHistory.length === 0 && (
              <div className="text-center p-8 text-surface-400 font-bold border-2 border-dashed border-surface-200 dark:border-surface-700 rounded-2xl">
                Історія порожня.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// PAYROLL CARD
// ==========================================
const PayrollCard: React.FC<{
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
        ['Робота у вихідні', `${edited.weekendHours || 0} h`],
        ['Sváteční hodiny', `${edited.holidayHours || 0} h`],
        ['Přesčas hodiny', `${edited.overtimeHours || 0} h`],
        ['Dovolená hodiny', `${edited.vacationHours || 0} h`],
        ['Nemocenské / absence', `${edited.sickLeaveHours || 0} h`]
      ],
      theme: 'grid',
      headStyles: { fillColor: [71, 85, 105] }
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
        ...(c.weekendPay > 0 ? [['Робота у вихідні', c.weekendPay.toFixed(2)]] : []),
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
      headStyles: { fillColor: [16, 185, 129] }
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
      headStyles: { fillColor: [245, 158, 11] }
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
      headStyles: { fillColor: [15, 23, 42] },
      styles: { fontStyle: 'bold' }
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
        headStyles: { fillColor: [100, 116, 139] }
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

function formatPayrollImportError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (/violates row-level security|row-level security|RLS|42501|permission denied|policy/i.test(raw)) {
    return `${raw}\n\nЯкщо ви координатор: імпорт у БД дозволений лише для заводів, де ви призначені координатором. Оберіть потрібний завод у списку (не всі заводи в системі).`;
  }
  return raw;
}

function payrollLineStatusUa(s?: string): string {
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
const PAYROLL_BATCH_PREVIEW_COLS: { label: string; get: (l: PayrollLine) => string }[] = [
  { label: 'Ім’я у файлі', get: (l) => l.workerName?.trim() || '—' },
  { label: 'Osobní č.', get: (l) => l.personalNumber?.trim() || '—' },
  { label: 'Статус звірки', get: (l) => payrollLineStatusUa(l.status) },
  { label: 'Звірка %', get: (l) => fmtPreviewConfidence(l.matchedConfidence) },
  { label: 'Год. загал', get: (l) => fmtPreviewHours(l.hours) },
  { label: 'Базові год.', get: (l) => fmtPreviewHours(l.baseHours) },
  { label: 'Доволенá', get: (l) => fmtPreviewHours(l.vacationHours) },
  { label: 'Nemoc', get: (l) => fmtPreviewHours(l.sickLeaveHours) },
  { label: 'Odpolední 14–22', get: (l) => fmtPreviewHours(l.odpoledniHours_14_22) },
  { label: 'Нічні', get: (l) => fmtPreviewHours(l.nightHours) },
  { label: 'Вихідні', get: (l) => fmtPreviewHours(l.weekendHours) },
  { label: 'Свята', get: (l) => fmtPreviewHours(l.holidayHours) },
  { label: 'Понадчас', get: (l) => fmtPreviewHours(l.overtimeHours) },
  { label: 'Понадчас вих.', get: (l) => fmtPreviewHours(l.overtimeWeekendHours) },
  { label: 'Безп. перерва', get: (l) => fmtPreviewHours(l.safetyBreakHours) },
  { label: 'Відпочинок', get: (l) => fmtPreviewHours(l.restBreakHours) },
  { label: 'Ставка', get: (l) => fmtPreviewMoney(l.rate) },
  { label: 'Prům. výdělek', get: (l) => fmtPreviewMoney(l.prumerVydalek) },
  { label: 'Брутто', get: (l) => fmtPreviewMoney(l.gross) },
  { label: 'Prem. výrobní', get: (l) => fmtPreviewMoney(l.vyrobniPremie) },
  { label: 'Výrobní prem. OK', get: (l) => fmtPreviewBool(l.vyrobniPremieEligible) },
  { label: 'Premie', get: (l) => fmtPreviewMoney(l.premium) },
  { label: 'Jiné příplatky', get: (l) => fmtPreviewMoney(l.otherBonuses) },
  { label: 'Nepřetrž. provoz', get: (l) => fmtPreviewMoney(l.nepetrzityProvozBonusCzk) },
  { label: 'Компенс. житла', get: (l) => fmtPreviewMoney(l.housingCompensation) },
  { label: 'Бонуси', get: (l) => fmtPreviewMoney(l.bonuses) },
  { label: 'Утримання', get: (l) => fmtPreviewMoney(l.deductions) },
  { label: 'Аванси (файл)', get: (l) => fmtPreviewMoney(l.detectedAdvancesTotal) },
  { label: 'До виплати (net)', get: (l) => fmtPreviewMoney(l.net) },
  { label: 'Примітки', get: (l) => (l.notes?.trim() ? l.notes.slice(0, 200) + (l.notes.length > 200 ? '…' : '') : '—') },
  {
    label: 'Не знайдено',
    get: (l) => (l.missingFields?.length ? l.missingFields.join(', ') : '—'),
  },
  { label: 'Перешкоди (JSON)', get: (l) => fmtPreviewObstacles(l.obstaclesJson) },
];

const QRImage: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  const [url, setUrl] = useState<string>('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: 500, margin: 2 }).then(setUrl).catch(console.error);
  }, [text]);
  return url ? <img src={url} alt="QR Code" className={className} /> : <div className={`animate-pulse bg-surface-200 dark:bg-surface-800 ${className}`}></div>;
};

const PayrollContent: React.FC<{ user: User }> = ({ user }) => {
  const { payrolls, payrollBatches, payrollLines, users, advances, factories, addPayrollBatch, applyPayrollBatch, updatePayroll, confirmPayroll, addAuditLog } = useStore();
  
  const [viewMode, setViewMode] = useState<'ALL' | 'BATCHES'>('ALL');
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);

  const [factoryFilter, setFactoryFilter] = useState<string>('ALL');
  const [qrPayrollId, setQrPayrollId] = useState<string | null>(null);
  const [confirmPayId, setConfirmPayId] = useState<string | null>(null);
  const [selectedPayrollId, setSelectedPayrollId] = useState<string | null>(null);
  const [showWorkerDocumentsId, setShowWorkerDocumentsId] = useState<string | null>(null);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadFactory, setUploadFactory] = useState('');
  const [uploadMonth, setUploadMonth] = useState(new Date().toISOString().slice(0, 7));
  const [isUploading, setIsUploading] = useState(false);
  const [batchToApply, setBatchToApply] = useState<string | null>(null);
  /** Після парсингу — прев’ю без запису в БД; запис після кнопки «Зберегти в БД». */
  const [pendingImportDraft, setPendingImportDraft] = useState<{
    factoryId: string;
    month: string;
    fileName: string;
    factoryName: string;
    lines: Omit<PayrollLine, 'id' | 'batchId'>[];
    parsedMatches: Array<{ parsedName: string; parsedPersonalNumber?: string | null; workerName?: string; confidence?: number }>;
  } | null>(null);
  const [isConfirmingImport, setIsConfirmingImport] = useState(false);

  // Filter Logic for Payrolls
  const visiblePayrolls = payrolls.filter(p => p.status !== 'FORECAST');
  const basePayrolls = React.useMemo(() => {
    if (user.role === 'WORKER') {
        return visiblePayrolls.filter(p => p.workerId === user.id);
    }
    if (user.role === 'COORDINATOR') {
        const myFactories = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
        const myFactoryIds = myFactories.map(f => f.id);
        return visiblePayrolls.filter(p => myFactoryIds.includes(p.factoryId));
    }
    return visiblePayrolls;
  }, [visiblePayrolls, user, factories]);

  const filteredPayrolls = factoryFilter === 'ALL' || user.role === 'WORKER'
    ? basePayrolls 
    : basePayrolls.filter(p => p.factoryId === factoryFilter);

  const totalNetPay = filteredPayrolls.reduce((sum, p) => sum + p.netPay, 0);

  // Filter Logic for Batches
  const filteredBatches = React.useMemo(() => {
    if (user.role === 'WORKER') return [];
    let list = payrollBatches;
    if (user.role === 'COORDINATOR') {
        const myFactories = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
        const myFactoryIds = myFactories.map(f => f.id);
        list = list.filter(b => myFactoryIds.includes(b.factoryId));
    }
    if (factoryFilter !== 'ALL') {
        list = list.filter(b => b.factoryId === factoryFilter);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [payrollBatches, user, factories, factoryFilter]);

  const factoriesForUpload = React.useMemo(() => {
    if (user.role === 'OWNER') return factories;
    if (user.role === 'COORDINATOR') {
      return factories.filter(
        (f) => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id)
      );
    }
    return [];
  }, [factories, user]);

  useEffect(() => {
    if (!showUploadModal) return;
    if (uploadFactory && !factoriesForUpload.some((f) => f.id === uploadFactory)) {
      setUploadFactory('');
    }
  }, [showUploadModal, uploadFactory, factoriesForUpload]);

  const handleCancelPendingImport = () => {
    if (isConfirmingImport) return;
    setPendingImportDraft(null);
  };

  const handleConfirmPendingImport = async () => {
    if (!pendingImportDraft) return;
    setIsConfirmingImport(true);
    try {
      const now = new Date();
      const batchId = await addPayrollBatch(
        {
          factoryId: pendingImportDraft.factoryId,
          month: pendingImportDraft.month,
          fileUrl: '#',
          uploadedBy: user.id,
          parsedJson: {
            importFlow: 'parse-confirm-save',
            importConfirmedAt: now.toISOString(),
            importDateLocal: now.toISOString().slice(0, 10),
            sourceFileName: pendingImportDraft.fileName,
          },
        },
        pendingImportDraft.lines
      );
      setPendingImportDraft(null);
      setViewMode('BATCHES');
      setSelectedBatchId(batchId);
      toast.success('Відомість збережена в БД (дата запису — сьогодні)');
    } catch (err) {
      console.error('Payroll import save failed:', err);
      const msg = formatPayrollImportError(err);
      alert(`Не вдалося зберегти відомість у БД.\n\n${msg}`);
    } finally {
      setIsConfirmingImport(false);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !uploadFactory) return;
    if (user.role === 'COORDINATOR' && !factoriesForUpload.some((f) => f.id === uploadFactory)) {
      alert('Оберіть завод, доступний для вашого профілю координатора.');
      return;
    }

    setIsUploading(true);
    // #region agent log
    fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'e03451'},body:JSON.stringify({sessionId:'e03451',runId:'pre-fix',hypothesisId:'H1',location:'pages/FinancePage.tsx:handleUploadSubmit:entry',message:'Payroll upload submit (before parse)',data:{uploadMonth,uploadFactory,uploadFileName:uploadFile.name,uploadFileType:uploadFile.type,uploadFileSize:uploadFile.size},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    (async () => {
      try {
        const runId = `ts_${uploadFactory}_${uploadMonth}_${Date.now()}`;
        const factory = factories.find(f => f.id === uploadFactory) || null;
        // Промпт завжди з обраного заводу (`uploadFactory` → `factories.factoryModelConfig.importTemplate`).
        // У кожного заводу свій текст; інші заводи на імпорт не впливають.
        // Back-compat: якщо importTemplate порожній — старі conditions/logic.
        const factoryPrompt =
          (factory?.factoryModelConfig?.importTemplate || '').trim() ||
          [
            factory?.factoryModelConfig?.conditions ? `Умови розрахунку:\n${factory.factoryModelConfig.conditions}` : '',
            factory?.factoryModelConfig?.logic ? `Логіка розрахунку:\n${factory.factoryModelConfig.logic}` : '',
          ]
            .filter(Boolean)
            .join('\n\n')
            .trim();

        const prompt = [
          factoryPrompt,
          '',
          `Target month: ${uploadMonth}.`,
        ].filter(Boolean).join('\n');

        // Stage 1: parse file deterministically in the browser (PDF/XLSX/DOCX/CSV)
        // This avoids sending a large base64 file payload to Vercel and prevents timeouts for text-based PDFs.
        const parsedFile = await parseFileClient(uploadFile);

        // Stage 2:
        // - For Brembo format we parse deterministically, then additionally run Gemini for enrichment
        //   (factory prompt rules, obstacles, premium eligibility, etc.) and merge.
        // - For other formats, send extracted text/tables to Gemini for structuring.
        // - If parsing produced no text (e.g. scanned PDF), fall back to multimodal OCR endpoint.
        let structured: { employees?: any[]; missingGlobal?: string[] } | null = null;
        const normForDetect = (s: string) =>
          (s || '')
            .toLowerCase()
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]+/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        const tDetect = typeof parsedFile.text === 'string' ? normForDetect(parsedFile.text) : '';
        // Some PDF extractors (esp. mobile Safari) drop Czech diacritics; detect both variants.
        const isBremboTimesheet =
          !!tDetect &&
          /pracovni list zamestnance/i.test(tDetect) &&
          /celkova odpracovana doba/i.test(tDetect) &&
          (/priplatek (odpoledni|noc)/i.test(tDetect) ||
            /cerp.*dovolen|dovolen.*cerp/i.test(tDetect) ||
            (/\b210\b/.test(tDetect) && /hodinova mzda/i.test(tDetect)));

        if (isBremboTimesheet) {
          const local = parseBremboTimesheetText(parsedFile.text);
          if (local.parsedCount > 0) {
            structured = { employees: local.employees };
            // Enrich deterministic parse with plant prompt extraction (do not lose stable local hour fields).
            if (parsedFile.text && parsedFile.text.trim().length >= 50) {
              try {
                const ai = await geminiStructure<{ employees?: any[]; missingGlobal?: string[] }>({
                  mode: 'timesheet',
                  runId: `${runId}_enrich`,
                  prompt,
                  sourceText: parsedFile.text.slice(0, 180_000),
                  tables: parsedFile.tables,
                });
                const aiEmployees = Array.isArray(ai?.employees) ? ai.employees : [];
                if (aiEmployees.length > 0) {
                  const linked = assignParsedRecordsToWorkers(
                    local.employees.map((e, idx) => ({
                      id: String(idx),
                      name: String((e as any)?.fullName || ''),
                      personalNumber: (e as any)?.personalNumber ?? null,
                    })),
                    aiEmployees
                  );

                  const keepLocalKeys = [
                    'fullName',
                    'personalNumber',
                    'totalWorkedHours',
                    'baseHours',
                    'odpoledniHours_14_22',
                    'nightHours',
                    'saturdayHours',
                    'sundayHours',
                    'weekendHoursTotal',
                    'holidayHours',
                    'overtimeHours',
                    'overtimeWeekendHours',
                    'safetyBreakHours',
                    'restBreakHours',
                    'vacationHours',
                  ] as const;

                  const merged = local.employees.map((base, idx) => {
                    const aiRec = (linked.get(String(idx))?.rec || null) as Record<string, unknown> | null;
                    if (!aiRec) return base;

                    const out: Record<string, unknown> = { ...aiRec };
                    for (const k of keepLocalKeys) {
                      const v = (base as any)?.[k];
                      if (v !== null && v !== undefined && v !== '') out[k] = v;
                    }

                    const aiMissing = Array.isArray(aiRec.missingFields) ? aiRec.missingFields.map(String) : [];
                    const baseMissing = Array.isArray((base as any)?.missingFields) ? (base as any).missingFields.map(String) : [];
                    out.missingFields = Array.from(new Set([...aiMissing, ...baseMissing]));
                    return out;
                  });

                  structured = { employees: merged, missingGlobal: ai?.missingGlobal };
                }
              } catch (enrichErr) {
                console.warn('Gemini enrichment failed for Brembo, using deterministic parse only:', enrichErr);
              }
            }
          }
        }

        if (!structured) {
          structured = (parsedFile.text && parsedFile.text.trim().length >= 50)
            ? await geminiStructure<{ employees?: any[]; missingGlobal?: string[] }>({
                mode: 'timesheet',
                runId,
                prompt,
                sourceText: parsedFile.text.slice(0, 180_000), // cap to keep structuring fast
                tables: parsedFile.tables,
              })
            : await geminiOcr<{ employees?: any[]; missingGlobal?: string[] }>({
                mode: 'timesheet',
                file: uploadFile,
                runId,
                prompt,
              });
        }

        // Hard fallback: if AI returned no employees, still try deterministic Brembo parse from full text.
        if ((!Array.isArray(structured?.employees) || structured?.employees.length === 0) && parsedFile.text) {
          const localFallback = parseBremboTimesheetText(parsedFile.text);
          if (localFallback.parsedCount > 0) {
            structured = {
              ...(structured || {}),
              employees: localFallback.employees,
            };
          }
        }

        const factoryWorkers = users.filter(u => u.factoryId === uploadFactory && u.role === 'WORKER');
        const employees = Array.isArray(structured?.employees) ? structured.employees : [];

        let assignment: Map<string, { rec: any | null; matchedConfidence: number | undefined }>;
        try {
          assignment = assignParsedRecordsToWorkers(
            factoryWorkers.map((w) => ({
              id: w.id,
              name: w.name,
              personalNumber: w.employeeNumber ?? null,
            })),
            employees
          );
        } catch (e) {
          // Browser compatibility fallback: keep import alive with exact-name matching only.
          console.error('assignParsedRecordsToWorkers failed, fallback to exact matching', e);
          const normalize = (s: string) =>
            (s || '')
              .toLowerCase()
              .normalize('NFKD')
              .replace(/[\u0300-\u036f]+/g, '')
              .replace(/\s+/g, ' ')
              .replace(/[^0-9A-Za-z\u00C0-\u024F\u0400-\u04FF\s-]+/g, '')
              .trim();
          const used = new Set<number>();
          const m = new Map<string, { rec: any | null; matchedConfidence: number | undefined }>();
          for (const w of factoryWorkers) {
            const key = normalize(w.name);
            let matchedIdx = -1;
            for (let i = 0; i < employees.length; i++) {
              if (used.has(i)) continue;
              if (normalize(String((employees[i] as any)?.fullName || '')) === key) {
                matchedIdx = i;
                break;
              }
            }
            if (matchedIdx >= 0) {
              used.add(matchedIdx);
              m.set(w.id, { rec: employees[matchedIdx], matchedConfidence: 1 });
            } else {
              m.set(w.id, { rec: null, matchedConfidence: undefined });
            }
          }
          assignment = m;
        }

        const toNum = (v: unknown): number | undefined => {
          if (v == null) return undefined;
          if (typeof v === 'number' && Number.isFinite(v)) return v;
          if (typeof v === 'string') {
            const n = parseFloat(v.replace(/\s/g, '').replace(',', '.'));
            return Number.isFinite(n) ? n : undefined;
          }
          return undefined;
        };

        const weekendHoursFromRec = (r: Record<string, unknown> | null) => {
          if (!r) return 0;
          const fromTotal = hoursFieldToFloat(r.weekendHoursTotal);
          if (fromTotal > 0) return fromTotal;
          const sat = hoursFieldToFloat(r.saturdayHours);
          const sun = hoursFieldToFloat(r.sundayHours);
          if (sat > 0 || sun > 0) return sat + sun;
          return sat;
        };

        const newLines: Omit<PayrollLine, 'id' | 'batchId'>[] = factoryWorkers.map((w) => {
          const { rec: recRaw, matchedConfidence: matchedConfidenceInitial } = assignment.get(w.id) || {
            rec: null,
            matchedConfidence: undefined,
          };
          let rec: any | null = recRaw;
          let matchedConfidence = matchedConfidenceInitial;

          // Per-worker fallback: parse this employee chunk directly when assignment failed.
          if (!rec && typeof parsedFile.text === 'string' && parsedFile.text.length > 0) {
            const workerChunk = sliceWorkerTimesheetChunk(parsedFile.text, w.name);
            if (workerChunk) {
              const localOne = parseBremboTimesheetText(workerChunk);
              if (localOne.parsedCount > 0) {
                rec = localOne.employees[0] as any;
                // Name-based chunk match is usually reliable enough for "MATCHED"
                matchedConfidence = 0.92;
              }
            }
          }

          const recObj = (rec || {}) as Record<string, unknown>;
          const hours =
            hoursFieldToFloat(rec?.totalWorkedHours) || hoursFieldToFloat(rec?.baseHours) || 0;
          const baseHours = hoursFieldToFloat(rec?.baseHours) || 0;
          const odpoledniHours_14_22 = odpoledniHoursFromRecord(recObj);
          const nightHours = nightHoursFromRecord(recObj);
          const weekendHours = weekendHoursFromRec(rec as Record<string, unknown> | null);
          const holidayHours = hoursFieldToFloat(rec?.holidayHours) || 0;
          const overtimeHours = hoursFieldToFloat(rec?.overtimeHours) || 0;
          const overtimeWeekendHours = hoursFieldToFloat(rec?.overtimeWeekendHours) || 0;
          const safetyBreakHours = safetyBreakHoursFromRecord(recObj);
          const restBreakHours = restBreakHoursFromRecord(recObj);
          let vacationHours = vacationHoursFromRecord(recObj);
          if ((!vacationHours || vacationHours === 0) && typeof parsedFile.text === 'string' && parsedFile.text.length > 0) {
            const workerChunk = sliceWorkerTimesheetChunk(parsedFile.text, w.name);
            if (workerChunk) {
              const vs = resolveVacationHoursString(workerChunk);
              if (vs) vacationHours = hoursFieldToFloat(vs);
            }
          }
          const sickLeaveHours = hoursFieldToFloat(rec?.sickLeaveHours) || 0;
          const prumerVydalek = toNum(rec?.prumerVydalek);
          const premium = toNum(rec?.premium);
          const bonusImport = toNum(rec?.bonus);
          const housingCompensation = toNum(rec?.housingCompensation);
          const otherBonuses = toNum(rec?.otherBonuses);
          const nepetrzityProvozBonusCzk = toNum(rec?.nepetrzityProvozBonusCzk);
          const pnRaw = rec?.personalNumber;
          const personalNumber =
            pnRaw != null && String(pnRaw).trim() ? String(pnRaw).trim() : undefined;
          const rate = w.hourlyRate || 150;
          const net = hours * rate; // detailed calc remains in PayrollCard/Modal; batch stores core inputs

          // IMPORTANT: do not create advances here; only pass detected total if file explicitly contains it
          const detectedAdvancesTotal = 0;

          const status = matchedConfidence == null
            ? 'UNMATCHED'
            : matchedConfidence >= 0.9
              ? 'MATCHED'
              : 'UNMATCHED';

          const notes =
            matchedConfidence != null && matchedConfidence < 0.9
              ? `Потрібна перевірка зіставлення (confidence=${matchedConfidence.toFixed(2)}).`
              : undefined;

          return {
            workerId: w.id,
            workerName: typeof rec?.fullName === 'string' && rec.fullName.trim() ? rec.fullName.trim() : undefined,
            personalNumber,
            net,
            hours,
            rate,
            detectedAdvancesTotal,
            matchedConfidence,
            status,
            notes,
            baseHours,
            odpoledniHours_14_22,
            nightHours,
            weekendHours,
            holidayHours,
            overtimeHours,
            overtimeWeekendHours,
            safetyBreakHours,
            restBreakHours,
            nepetrzityProvozBonusCzk,
            obstaclesJson: rec?.obstacles ?? null,
            vyrobniPremie: typeof rec?.vyrobniPremie === 'number' ? rec.vyrobniPremie : null,
            vyrobniPremieEligible: typeof rec?.vyrobniPremieEligible === 'boolean' ? rec.vyrobniPremieEligible : null,
            missingFields: Array.isArray(rec?.missingFields) ? rec.missingFields : undefined,
            prumerVydalek,
            vacationHours,
            sickLeaveHours,
            premium,
            bonuses: bonusImport,
            housingCompensation,
            otherBonuses,
          };
        });

        const matchedByParsedIndex = new Map<number, { workerName: string; confidence?: number }>();
        for (const w of factoryWorkers) {
          const a = assignment.get(w.id);
          if (!a?.rec) continue;
          const idx = employees.indexOf(a.rec);
          if (idx < 0) continue;
          matchedByParsedIndex.set(idx, {
            workerName: w.name,
            confidence: a.matchedConfidence,
          });
        }
        const parsedMatches = employees.map((e, idx) => ({
          parsedName: String((e as any)?.fullName || '').trim() || `Рядок #${idx + 1}`,
          parsedPersonalNumber: (e as any)?.personalNumber ?? null,
          workerName: matchedByParsedIndex.get(idx)?.workerName,
          confidence: matchedByParsedIndex.get(idx)?.confidence,
        }));

        const factoryName = factories.find((f) => f.id === uploadFactory)?.name || '';
        setPendingImportDraft({
          factoryId: uploadFactory,
          month: uploadMonth,
          fileName: uploadFile.name,
          factoryName,
          lines: newLines,
          parsedMatches,
        });

        setIsUploading(false);
        setShowUploadModal(false);
        setUploadFile(null);
        setUploadFactory('');
      } catch (err) {
        console.error('Payroll import parse failed:', err);
        setIsUploading(false);
        const msg = formatPayrollImportError(err);
        alert(`Не вдалося обробити файл імпорту.\n\n${msg}`);
      }
    })();
  };

  const handleApplyBatch = (batchId: string) => {
    setBatchToApply(batchId);
  };

  const confirmApplyBatch = async () => {
    if (!batchToApply) return;
    try {
      await applyPayrollBatch(batchToApply);
      toast.success('Відомість успішно застосована');
    } catch (error) {
      toast.error('Помилка при застосуванні відомості');
    } finally {
      setBatchToApply(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
          <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
            <IconPayroll /> Зарплати
          </h2>
          {user.role !== 'WORKER' && (
            <div className="flex gap-2 bg-surface-100 dark:bg-surface-800 p-1 rounded-xl">
                <button 
                    onClick={() => { setViewMode('ALL'); setSelectedBatchId(null); }}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'ALL' ? 'bg-white dark:bg-surface-700 shadow-sm text-brand-600 dark:text-brand-400' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}
                >
                    Всі
                </button>
                <button 
                    onClick={() => setViewMode('BATCHES')}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'BATCHES' ? 'bg-white dark:bg-surface-700 shadow-sm text-brand-600 dark:text-brand-400' : 'text-surface-500 hover:text-surface-700 dark:hover:text-surface-300'}`}
                >
                    Відомості
                </button>
            </div>
          )}
        </div>

        <div className="flex gap-3 w-full sm:w-auto">
            {user.role !== 'WORKER' && (
                <select
                value={factoryFilter}
                onChange={e => setFactoryFilter(e.target.value)}
                className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-brand-500 text-surface-700 dark:text-surface-200 shadow-sm w-full sm:w-auto cursor-pointer transition-colors"
                >
                <option value="ALL">Всі заводи</option>
                {factories.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                ))}
                </select>
            )}
            {user.role !== 'WORKER' && (
            <button 
                type="button"
                disabled={!!pendingImportDraft}
                title={pendingImportDraft ? 'Спочатку підтвердіть або скасуйте поточний імпорт' : undefined}
                onClick={() => setShowUploadModal(true)} 
                className="bg-brand-600 hover:bg-brand-700 disabled:opacity-45 disabled:pointer-events-none text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all active:scale-95 shadow-lg flex items-center gap-2 w-full sm:w-auto justify-center whitespace-nowrap"
            >
                <IconUpload /> Завантажити
            </button>
            )}
        </div>
      </div>

      {/* BATCHES VIEW */}
      {viewMode === 'BATCHES' && !selectedBatchId && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredBatches.map(batch => {
                  const factory = factories.find(f => f.id === batch.factoryId);
                  const linesCount = payrollLines.filter(l => l.batchId === batch.id).length;
                  const totalAmount = payrollLines.filter(l => l.batchId === batch.id).reduce((sum, l) => sum + l.net, 0);
                  
                  return (
                      <div key={batch.id} onClick={() => setSelectedBatchId(batch.id)} className="premium-card p-6 hover:shadow-md transition-all cursor-pointer group">
                          <div className="flex justify-between items-start mb-4">
                              <div>
                                  <div className="text-xs font-bold text-surface-400 uppercase tracking-wider mb-1">{batch.month}</div>
                                  <div className="font-black text-lg text-surface-900 dark:text-white">{factory?.name || 'Unknown Factory'}</div>
                              </div>
                              <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${batch.status === 'APPLIED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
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
              {filteredBatches.length === 0 && (
                  <div className="col-span-full text-center py-12 text-surface-400 font-bold border-2 border-dashed border-surface-200 dark:border-surface-800 rounded-2xl">
                      Немає завантажених відомостей
                  </div>
              )}
          </div>
      )}

      {/* BATCH DETAIL VIEW */}
      {viewMode === 'BATCHES' && selectedBatchId && (() => {
          const batch = payrollBatches.find(b => b.id === selectedBatchId);
          const lines = payrollLines.filter(l => l.batchId === selectedBatchId);
          const factory = factories.find(f => f.id === batch?.factoryId);

          if (!batch) return null;

          const sortedLines = [...lines].sort((a, b) => {
            const na = users.find(u => u.id === a.workerId)?.name || a.workerName || '';
            const nb = users.find(u => u.id === b.workerId)?.name || b.workerName || '';
            return na.localeCompare(nb, 'uk');
          });
          const lineWorkerIds = new Set(lines.map(l => l.workerId));
          const workersMissingFromFile =
            batch.factoryId != null
              ? users.filter(
                  u =>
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
                          <button onClick={() => setSelectedBatchId(null)} className="p-2 hover:bg-surface-200 dark:hover:bg-surface-800 rounded-xl transition-colors shrink-0">
                              <IconX className="w-5 h-5" />
                          </button>
                          <div className="min-w-0">
                              <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest truncate">{factory?.name} - {batch.month}</h3>
                              <p className="text-xs font-bold text-surface-500">Усі спаршені поля по кожному рядку • {lines.length} записів</p>
                          </div>
                      </div>
                      {batch.status === 'DRAFT' && (
                          <button 
                              onClick={() => handleApplyBatch(batch.id)}
                              className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-xl font-black uppercase tracking-widest text-xs shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 shrink-0"
                          >
                              <IconCheck /> Застосувати (Apply)
                          </button>
                      )}
                  </div>
                  {workersMissingFromFile.length > 0 && (
                    <div className="px-6 py-3 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200/80 dark:border-amber-900/50 text-sm font-semibold text-amber-900 dark:text-amber-200/95">
                      <span className="font-black uppercase tracking-wide text-xs text-amber-800 dark:text-amber-300 mr-2">Немає рядка у файлі:</span>
                      {workersMissingFromFile.map(w => w.name).join(', ')}
                    </div>
                  )}
                  <div className="overflow-x-auto max-h-[min(70vh,1200px)] overflow-y-auto">
                      <table className="w-full text-left border-collapse min-w-[1400px]">
                          <thead className="sticky top-0 z-20">
                              <tr className="bg-surface-100 dark:bg-surface-800/90 text-[10px] uppercase tracking-wider text-surface-600 dark:text-surface-400 border-b border-surface-200 dark:border-surface-800 shadow-sm">
                                  <th className="p-2 pl-3 font-black sticky left-0 z-30 bg-surface-100 dark:bg-surface-800/95 border-r border-surface-200 dark:border-surface-700 min-w-[140px] max-w-[200px]">Працівник</th>
                                  {PAYROLL_BATCH_PREVIEW_COLS.map((col) => (
                                    <th
                                      key={col.label}
                                      className="p-2 font-black text-right whitespace-nowrap max-w-[120px]"
                                      title={col.label}
                                    >
                                      {col.label}
                                    </th>
                                  ))}
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-surface-100 dark:divide-surface-800 text-xs">
                              {sortedLines.map(line => {
                                  const worker = users.find(u => u.id === line.workerId);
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
      })()}

      {/* ALL PAYROLLS GRID (Existing View) */}
      {viewMode === 'ALL' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredPayrolls.map(p => (
            <PayrollCard 
                key={p.id} 
                payroll={p} 
                users={users} 
                advances={advances}
                currentUser={user}
                onOpenDetails={(id) => {
                  setSelectedPayrollId(id);
                }}
                onShowQR={setQrPayrollId}
                onShowDocuments={setShowWorkerDocumentsId}
                onUpdatePayroll={updatePayroll}
            />
            ))}
            {filteredPayrolls.length === 0 && (
            <div className="col-span-full p-16 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem] bg-white/50 dark:bg-surface-900/50">
                <div className="w-20 h-20 bg-surface-100 dark:bg-surface-800 rounded-full flex items-center justify-center mx-auto mb-4 text-surface-400">
                <IconPayroll />
                </div>
                <p className="text-surface-500 dark:text-surface-400 font-bold text-lg uppercase tracking-widest">Немає відомостей</p>
            </div>
            )}
        </div>
      )}

      {/* Total Footer */}
      {viewMode === 'ALL' && filteredPayrolls.length > 0 && user.role !== 'WORKER' && (
        <div className="mt-8 premium-card p-6 flex flex-col sm:flex-row justify-between items-center gap-4">
           <div className="flex items-center gap-3 text-surface-500 dark:text-surface-400">
             <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center">
               <IconCheck />
             </div>
             <span className="font-black uppercase tracking-widest text-sm">Загальна сума до виплати ({filteredPayrolls.length} відом.)</span>
           </div>
           <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400 drop-shadow-sm">
             {totalNetPay.toLocaleString()} <span className="text-base font-bold text-emerald-500">CZK</span>
           </div>
        </div>
      )}

      {/* Payroll Details Modal */}
      {selectedPayrollId && (
        <PayrollDetailsModal 
          payrollId={selectedPayrollId} 
          onClose={() => setSelectedPayrollId(null)} 
        />
      )}

      {/* QR Modal (Same as before) */}
      {qrPayrollId && (() => {
        const qrPayroll = payrolls.find(p => p.id === qrPayrollId);
        if (!qrPayroll) return null;
        const qrWorker = users.find(u => u.id === qrPayroll.workerId);
        const qrFactory = factories.find(f => f.id === qrPayroll.factoryId);
        const msg = `ZP ${qrPayroll.month} - ${qrWorker?.name || 'Працівник'} - ${qrFactory?.name || 'Без заводу'}`;
        const amountStr = qrPayroll.netPay.toFixed(2);
        
        const spaydString = `SPD*1.0*ACC:${qrWorker?.iban || ''}*RN:${qrWorker?.name || 'Worker'}*AM:${amountStr}*CC:CZK*MSG:${msg}`;

        return (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/80 backdrop-blur-sm p-4" onClick={() => setQrPayrollId(null)}>
             <div className="premium-card w-full max-w-sm shadow-2xl flex flex-col overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
               <div className="p-5 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
                 <div>
                   <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Виплата (SPD)</h3>
                   <p className="text-[10px] font-bold text-surface-500 mt-0.5 truncate max-w-[200px]">{qrWorker?.name}</p>
                 </div>
                 <button onClick={() => setQrPayrollId(null)} className="p-2 bg-white dark:bg-surface-800 text-surface-400 hover:text-red-500 rounded-xl shadow-sm border border-surface-200 dark:border-surface-700 transition-colors"><IconX /></button>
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
                   <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400">{qrPayroll.netPay.toLocaleString()} <span className="text-base text-surface-500">CZK</span></div>
                 </div>
                 <div className="text-sm font-semibold text-surface-700 dark:text-surface-300 bg-surface-50 dark:bg-surface-800 p-4 rounded-xl border border-surface-100 dark:border-surface-700 flex flex-col items-center text-center">
                   <span className="text-[10px] uppercase tracking-widest text-surface-500 mb-1">Призначення платежу:</span>
                   <span className="font-bold text-surface-900 dark:text-white">{msg}</span>
                 </div>
                 
                 {qrPayroll.status !== 'PAID' ? (
                   <button onClick={() => setConfirmPayId(qrPayroll.id)} className="w-full mt-4 bg-emerald-500 hover:bg-emerald-600 text-white font-black py-4 rounded-xl shadow-lg transition-all text-sm uppercase tracking-widest flex items-center justify-center gap-2">
                     <IconCheck /> Виплачено
                   </button>
                 ) : (
                   <div className="w-full mt-4 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 font-black py-4 rounded-xl text-center text-sm uppercase tracking-widest flex items-center justify-center gap-2">
                     <IconCheck /> Зарплату Виплачено
                   </div>
                 )}
               </div>

               {confirmPayId === qrPayroll.id && (
                 <div className="absolute inset-0 z-[130] flex items-center justify-center bg-surface-900/80 backdrop-blur-sm p-4" onClick={(e) => { e.stopPropagation(); setConfirmPayId(null); }}>
                    <div className="premium-card p-6 w-full max-w-sm shadow-2xl text-center animate-fade-in-up" onClick={e => e.stopPropagation()}>
                       <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-200 dark:border-amber-800">
                         <span className="text-3xl font-black">?</span>
                       </div>
                       <h3 className="font-black text-xl text-surface-900 dark:text-white mb-2 uppercase tracking-widest">Підтвердити виплату?</h3>
                       <p className="text-sm font-semibold text-surface-500 dark:text-surface-400 mb-6">Ви підтверджуєте виплату зарплати працівнику <br/><strong className="text-surface-800 dark:text-surface-200 text-base">{qrWorker?.name}</strong>?</p>
                       <div className="flex gap-3">
                         <button onClick={() => setConfirmPayId(null)} className="flex-1 bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-300 font-black uppercase tracking-widest py-3 rounded-xl transition-colors text-xs">Скасувати</button>
                         <button onClick={() => { confirmPayroll(confirmPayId); addAuditLog('ВИПЛАТА_ЗП', 'Зарплати', `Виплачено зарплату працівнику ${qrWorker?.name || 'Невідомий'} за ${qrPayroll.month}`); setConfirmPayId(null); }} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-black uppercase tracking-widest py-3 rounded-xl transition-colors shadow-lg text-xs">Підтвердити</button>
                       </div>
                    </div>
                 </div>
               )}
             </div>
          </div>
        )
      })()}

      {/* Підтвердження після парсингу — запис у БД лише тут (дата = сьогодні) */}
      {pendingImportDraft && (() => {
        const pd = pendingImportDraft;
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
        return (
          <div
            className="fixed inset-0 z-[125] flex items-center justify-center bg-surface-900/70 backdrop-blur-sm p-3 sm:p-4"
            onClick={() => !isConfirmingImport && handleCancelPendingImport()}
          >
            <div
              className="premium-card w-full max-w-[min(96vw,1800px)] max-h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-fade-in-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 sm:p-6 border-b border-surface-100 dark:border-surface-800 flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-start bg-surface-50/50 dark:bg-surface-950/50 shrink-0">
                <div className="min-w-0">
                  <h3 className="font-black text-base sm:text-lg text-surface-900 dark:text-white uppercase tracking-widest">
                    Підтвердження імпорту
                  </h3>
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
                    onClick={handleCancelPendingImport}
                    className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest bg-surface-200 dark:bg-surface-800 text-surface-700 dark:text-surface-200 hover:opacity-90 disabled:opacity-50"
                  >
                    Скасувати
                  </button>
                  <button
                    type="button"
                    disabled={isConfirmingImport}
                    onClick={handleConfirmPendingImport}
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
                  <span className="font-black uppercase tracking-wide text-[10px] text-amber-800 dark:text-amber-300 mr-2">
                    Немає рядка у файлі:
                  </span>
                  {workersMissingFromFile.map((w) => w.name).join(', ')}
                </div>
              )}
              {(pd.parsedMatches?.length || 0) > 0 && (
                <div className="px-4 sm:px-6 py-3 border-b border-surface-100 dark:border-surface-800 bg-surface-50/60 dark:bg-surface-950/40">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-black uppercase tracking-widest text-surface-700 dark:text-surface-300">
                      Працівники з файлу для співставлення:
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-surface-200 dark:bg-surface-800 font-bold text-surface-700 dark:text-surface-300">
                      У файлі: {pd.parsedMatches.length}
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
                        {m.parsedPersonalNumber ? (
                          <span className="text-surface-500">#{m.parsedPersonalNumber}</span>
                        ) : null}
                        {m.workerName ? (
                          <span className="text-emerald-700 dark:text-emerald-300">→ {m.workerName}{m.confidence != null ? ` (${Math.round((m.confidence <= 1 ? m.confidence * 100 : m.confidence))}%)` : ''}</span>
                        ) : (
                          <span className="text-amber-700 dark:text-amber-300">→ не співставлено</span>
                        )}
                      </div>
                    ))}
                  </div>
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
                        <th
                          key={col.label}
                          className="p-2 font-black text-right whitespace-nowrap max-w-[120px]"
                          title={col.label}
                        >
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
      })()}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/60 backdrop-blur-sm p-4" onClick={() => !isUploading && setShowUploadModal(false)}>
           <div className="premium-card w-full max-w-lg shadow-2xl flex flex-col overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
             <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50 shrink-0">
               <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Завантаження відомості</h3>
               {!isUploading && <button onClick={() => setShowUploadModal(false)} className="p-2 text-surface-400 hover:text-red-500 rounded-xl transition-colors"><IconX /></button>}
             </div>

             <form onSubmit={handleUploadSubmit} className="p-6 space-y-5 overflow-y-auto custom-scrollbar max-h-[75vh]">
               {isUploading ? (
                  <div className="py-12 flex flex-col items-center justify-center">
                    <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mb-4"></div>
                    <p className="font-bold text-surface-700 dark:text-surface-300 text-center px-2">
                      Парсинг PDF і ШІ за промптом заводу… далі відкриється підтвердження (БД — лише після вашого ОК)
                    </p>
                  </div>
               ) : (
                 <>
                   <div>
                     <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Завод *</label>
                     <select required value={uploadFactory} onChange={e => setUploadFactory(e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white">
                       <option value="" disabled>Оберіть завод...</option>
                       {factoriesForUpload.map((f) => (
                         <option key={f.id} value={f.id}>
                           {f.name}
                         </option>
                       ))}
                     </select>
                     {user.role === 'COORDINATOR' && factoriesForUpload.length === 0 && (
                       <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 font-semibold">
                         Немає заводів, де ви призначені координатором — імпорт недоступний.
                       </p>
                     )}
                   </div>
                   <div>
                     <label className="text-[10px] font-black uppercase tracking-widest text-surface-500">Місяць *</label>
                     <input type="month" required value={uploadMonth} onChange={e => setUploadMonth(e.target.value)} className="w-full mt-1 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-brand-500 text-surface-900 dark:text-white" />
                   </div>
                   <div>
                     <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-1 block">Файл (PDF, XLS, CSV, IMG) *</label>
                     <input type="file" required accept=".pdf,.xls,.xlsx,.csv,.jpg,.jpeg,.png" onChange={e => setUploadFile(e.target.files?.[0] || null)} className="block w-full text-sm text-surface-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:tracking-widest file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer border border-surface-200 dark:border-surface-700 rounded-xl p-1 bg-surface-50 dark:bg-surface-800" />
                   </div>
                   <div className="pt-2">
                     <button
                       type="submit"
                       disabled={user.role === 'COORDINATOR' && factoriesForUpload.length === 0}
                       className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:pointer-events-none text-white font-black py-3.5 rounded-xl shadow-lg active:scale-95 transition-all text-sm uppercase tracking-widest"
                     >
                       Завантажити та розібрати
                     </button>
                   </div>
                 </>
               )}
             </form>
           </div>
        </div>
      )}

      {showWorkerDocumentsId && (
        <WorkerDocumentsModal 
          workerId={showWorkerDocumentsId} 
          onClose={() => setShowWorkerDocumentsId(null)} 
        />
      )}

      <ConfirmationModal
        isOpen={!!batchToApply}
        onClose={() => setBatchToApply(null)}
        onConfirm={confirmApplyBatch}
        title="Застосувати відомість"
        message="Ви впевнені? Це воно оновлює зарплати та спише аванси."
        confirmText="Застосувати"
        cancelText="Скасувати"
        type="warning"
      />
    </div>
  );
};

const AdvancesContent: React.FC<{ user: User }> = ({ user }) => {
  const { advances, advanceSettings, users, factories, approveAdvance, rejectAdvance, requestAdvance } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [qrAdvanceId, setQrAdvanceId] = useState<string | null>(null);

  const [showReqModal, setShowReqModal] = useState(false);
  const [reqAmount, setReqAmount] = useState(advanceSettings.amount);

  const baseAdvances = React.useMemo(() => {
    if (user.role === 'WORKER') {
        return advances.filter(a => a.workerId === user.id);
    }
    if (user.role === 'COORDINATOR') {
        const myFactories = factories.filter(f => f.coordinatorId === user.id || f.coordinatorIds?.includes(user.id));
        const myFactoryIds = myFactories.map(f => f.id);
        const myWorkerIds = users.filter(u => u.role === 'WORKER' && myFactoryIds.includes(u.factoryId || '')).map(u => u.id);
        return advances.filter(a => myWorkerIds.includes(a.workerId));
    }
    return advances;
  }, [advances, user, factories, users]);

  const filteredAdvances = baseAdvances.filter(a => {
    const w = users.find(u => u.id === a.workerId);
    return w?.name?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    requestAdvance(user.id, Number(reqAmount));
    setShowReqModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <h2 className="text-xl font-black text-surface-900 dark:text-white uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
          <IconAdvance /> Аванси
        </h2>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          {user.role !== 'WORKER' && (
            <div className="flex items-center bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl px-4 py-2 w-full sm:w-64 shadow-sm focus-within:border-brand-500 transition-colors">
              <span className="text-surface-400"><IconSearch /></span>
              <input 
                type="text" 
                placeholder="Пошук працівника..."
                className="bg-transparent border-none outline-none text-sm font-bold ml-2 w-full text-surface-700 dark:text-surface-200 placeholder-surface-400"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          )}
          {user.role === 'WORKER' && (
            <button onClick={() => setShowReqModal(true)} className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl text-sm font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 w-full sm:w-auto">
              + Заявка на аванс
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAdvances.map(a => {
          const w = users.find(u => u.id === a.workerId);
          const f = factories.find(f => f.id === w?.factoryId);
          const history = advances.filter(adv => adv.workerId === a.workerId && adv.id !== a.id);
          return (
            <AdvanceFlipCard 
              key={a.id} 
              advance={a} 
              worker={w} 
              factory={f} 
              workerHistory={history} 
              currentUser={user} 
              onApprove={approveAdvance} 
              onReject={rejectAdvance} 
              onShowQR={setQrAdvanceId} 
            />
          );
        })}
        {filteredAdvances.length === 0 && (
          <div className="col-span-full p-12 text-center border-2 border-dashed border-surface-300 dark:border-surface-700 rounded-[2rem]">
            <p className="text-surface-500 dark:text-surface-400 font-bold text-lg">Немає авансів за обраним критерієм.</p>
          </div>
        )}
      </div>

      {/* QR Modal */}
      {qrAdvanceId && (() => {
        const adv = advances.find(a => a.id === qrAdvanceId);
        if (!adv || !adv.qrCodeUrl) return null;
        return (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/80 backdrop-blur-sm p-4" onClick={() => setQrAdvanceId(null)}>
             <div className="premium-card w-full max-w-sm shadow-2xl flex flex-col overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
               <div className="p-5 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
                 <div>
                   <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">QR Код (SPD)</h3>
                 </div>
                 <button onClick={() => setQrAdvanceId(null)} className="p-2 bg-white dark:bg-surface-800 text-surface-400 hover:text-red-500 rounded-xl shadow-sm border border-surface-200 dark:border-surface-700 transition-colors"><IconX /></button>
               </div>
               
               <div className="p-8 flex flex-col items-center bg-surface-100 dark:bg-surface-900/50">
                 <div className="bg-white p-4 rounded-[24px] shadow-md border border-surface-200 inline-block">
                   <img 
                      src={adv.qrCodeUrl} 
                      alt="Payment QR" 
                      className="w-64 h-64 sm:w-72 sm:h-72 object-contain" 
                   />
                 </div>
               </div>
             </div>
          </div>
        )
      })()}

      {/* Request Advance Modal (Worker only) */}
      {showReqModal && user.role === 'WORKER' && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-surface-900/80 backdrop-blur-sm p-4" onClick={() => setShowReqModal(false)}>
          <div className="premium-card w-full max-w-sm shadow-2xl flex flex-col overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
             <div className="p-6 border-b border-surface-100 dark:border-surface-800 flex justify-between items-center bg-surface-50 dark:bg-surface-950/50">
               <h3 className="font-black text-lg text-surface-900 dark:text-white uppercase tracking-widest">Запит на аванс</h3>
               <button onClick={() => setShowReqModal(false)} className="p-2 text-surface-400 hover:text-red-500 rounded-xl transition-colors"><IconX /></button>
             </div>
             <form onSubmit={handleRequestSubmit} className="p-6 space-y-5">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-surface-500 mb-1 block">Сума авансу (CZK)</label>
                  <input 
                    type="number" 
                    required 
                    min="100"
                    max="5000"
                    step="100"
                    value={reqAmount}
                    onChange={e => setReqAmount(Number(e.target.value))}
                    className="w-full bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl px-4 py-3 text-lg font-black outline-none focus:border-brand-500 text-surface-900 dark:text-white text-center"
                  />
                </div>
                <div className="bg-brand-50 dark:bg-brand-500/10 p-4 rounded-xl border border-brand-100 dark:border-brand-500/20 text-xs font-bold text-brand-700 dark:text-brand-300">
                  <p>Дні видачі авансів: <strong>{advanceSettings.days}</strong></p>
                  <p className="mt-1 text-[10px]">Ваша заявка буде передана координатору на погодження.</p>
                </div>
                <button type="submit" className="w-full bg-brand-600 hover:bg-brand-700 text-white font-black py-4 rounded-xl shadow-lg active:scale-95 transition-all text-sm uppercase tracking-widest">
                  Відправити заявку
                </button>
             </form>
          </div>
        </div>
      )}
    </div>
  );
};

const FinancePage: React.FC<{ user: User; initialTab?: string }> = ({ user, initialTab }) => {
  const { advanceSettings, updateAdvanceSettings } = useStore();
  const [tab, setTab] = useState<'ADVANCES' | 'PAYROLL' | 'COEFFICIENTS'>((initialTab as any) || 'ADVANCES');
  
  const [localDays, setLocalDays] = useState(advanceSettings.days);
  const [localAmount, setLocalAmount] = useState(advanceSettings.amount);

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab as any);
    }
  }, [initialTab]);

  const handleSaveSettings = () => {
    updateAdvanceSettings({ days: localDays, amount: localAmount });
  };

  return (
    <div className="space-y-6 animate-fade-in-up pb-12 relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div>
          <h1 className="text-4xl font-extrabold text-surface-900 dark:text-white tracking-tight uppercase">Фінанси</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 font-semibold">{user.role === 'WORKER' ? 'Ваші аванси та зарплата' : 'Управління авансами та зарплатами'}</p>
        </div>
      </div>

      {user.role === 'OWNER' && tab === 'ADVANCES' && (
        <div className="bg-[conic-gradient(at_bottom_left,_var(--tw-gradient-stops))] from-surface-900 via-brand-950 to-surface-900 rounded-[2rem] p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden border border-brand-500/30 mt-6 mb-6">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/20 blur-[80px] rounded-full pointer-events-none"></div>
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-widest flex items-center gap-3 drop-shadow-md">
                <IconSettings /> Налаштування видачі
              </h2>
              <p className="text-brand-200 text-sm font-semibold mt-2">Глобальні правила для формування авансів (відображаються працівникам)</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 items-end sm:items-center">
              <div className="bg-black/20 border border-white/10 rounded-2xl p-4 backdrop-blur-md w-full sm:w-auto">
                <label className="text-[10px] font-black uppercase tracking-widest text-brand-300 block mb-1.5">Дні видачі авансів</label>
                <input 
                  type="text" 
                  value={localDays} 
                  onChange={e => setLocalDays(e.target.value)} 
                  className="bg-transparent border-b border-brand-500/50 text-white font-bold outline-none w-full pb-1 focus:border-brand-300 transition-colors" 
                />
              </div>
              <div className="bg-black/20 border border-white/10 rounded-2xl p-4 backdrop-blur-md w-full sm:w-auto">
                <label className="text-[10px] font-black uppercase tracking-widest text-brand-300 block mb-1.5">Стандартна сума (CZK)</label>
                <input 
                  type="number" 
                  value={localAmount} 
                  onChange={e => setLocalAmount(Number(e.target.value))} 
                  className="bg-transparent border-b border-brand-500/50 text-white font-bold outline-none w-full pb-1 focus:border-brand-300 transition-colors" 
                />
              </div>
              <button 
                onClick={handleSaveSettings}
                className="bg-brand-600 hover:bg-brand-500 text-white px-6 py-4 rounded-xl font-black uppercase tracking-widest shadow-lg transition-colors border border-brand-400/50 whitespace-nowrap h-full"
              >
                Зберегти
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex space-x-2 border-b border-surface-200 dark:border-surface-800">
        <button 
          className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors ${tab === 'ADVANCES' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('ADVANCES')}
        >
          Аванси
        </button>
        <button 
          className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors ${tab === 'PAYROLL' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
          onClick={() => setTab('PAYROLL')}
        >
          Зарплати
        </button>
        {user.role === 'OWNER' && (
          <button 
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors ${tab === 'COEFFICIENTS' ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400' : 'border-transparent text-surface-500 dark:text-surface-400 hover:text-surface-800 dark:hover:text-surface-200'}`}
            onClick={() => setTab('COEFFICIENTS')}
          >
            Коефіцієнти
          </button>
        )}
      </div>

      {tab === 'ADVANCES' && <AdvancesContent user={user} />}
      {tab === 'PAYROLL' && <PayrollContent user={user} />}
      {tab === 'COEFFICIENTS' && user.role === 'OWNER' && <CoefficientsContent />}
    </div>
  );
};

export default FinancePage;