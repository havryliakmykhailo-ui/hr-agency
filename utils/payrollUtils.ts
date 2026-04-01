import { Payroll, PayrollCoefficient, User } from '../types';

/** Години з AI/JSON: "12:30", десяткові години, або число — для імпорту відомостей. */
export function hoursFieldToFloat(v: unknown): number {
  if (v == null) return 0;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    let t = v.trim();
    if (!t) return 0;
    // Рядок на кшталт "Čerpání dovolené 8:00" — беремо перший HH:MM
    if (!/^\d{1,3}:\d{2}$/.test(t)) {
      const embedded = t.match(/(\d{1,3}:\d{2})/);
      if (embedded) t = embedded[1];
    }
    // "8 h", "8 hod.", "8hod"
    t = t.replace(/\s*(h|hod\.?)\s*$/i, '').trim();
    const m = /^(\d+)\s*:\s*(\d{2})$/.exec(t);
    if (m) return Number(m[1]) + Number(m[2]) / 60;
    const n = parseFloat(t.replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export const calculatePayroll = (
  data: Partial<Payroll>,
  coefficients: PayrollCoefficient[],
  worker: User | undefined
) => {
  const workedHours = data.workedHours || 0;
  const hourlyRate = data.hourlyRate || 0;
  const nightHours = data.nightHours || 0;
  const weekendHours = data.weekendHours || 0;
  const holidayHours = data.holidayHours || 0;
  const overtimeHours = data.overtimeHours || 0;
  const vacationHours = data.vacationHours || 0;

  // Find applicable coefficients
  let coeff = coefficients.find(c => c.workerId === worker?.id) || 
              coefficients.find(c => c.factoryId === worker?.factoryId) || 
              coefficients.find(c => !c.workerId && !c.factoryId) || 
              { base: 1, weekend: 1.25, holiday: 2, overtime: 1.25, night: 1.1, vacation: 1, sick: 0.6, bonus: 1, premium: 1, housingCompensation: 1, otherAdditions: 1 };

  // Apply manual overrides for this specific payroll
  if (data.manualCoefficients) {
    coeff = { ...coeff }; // Clone to avoid mutating the original
    if (data.manualCoefficients.overtime !== undefined) coeff.overtime = data.manualCoefficients.overtime;
    if (data.manualCoefficients.night !== undefined) coeff.night = data.manualCoefficients.night;
    if (data.manualCoefficients.weekend !== undefined) coeff.weekend = data.manualCoefficients.weekend;
    if (data.manualCoefficients.holiday !== undefined) coeff.holiday = data.manualCoefficients.holiday;
    if (data.manualCoefficients.vacation !== undefined) coeff.vacation = data.manualCoefficients.vacation;
  }

  const baseSalary = workedHours * hourlyRate;
  const nightBonus = nightHours * hourlyRate * (coeff.night - 1);
  const weekendBonus = weekendHours * hourlyRate * (coeff.weekend - 1);
  const holidayBonus = holidayHours * hourlyRate * (coeff.holiday - 1);
  const overtimeBonus = overtimeHours * hourlyRate * (coeff.overtime - 1);
  const vacationPay = vacationHours * (data.prumerVydalek || hourlyRate);
  const sickPay = (data.sickLeaveHours || 0) * (data.prumerVydalek || hourlyRate) * (coeff.sick || 0.6);

  const bonuses = (data.bonus || 0) + (data.premium || 0) + (data.otherBonuses || 0);
  const housingCompensation = data.housingCompensation || 0;

  const grossPay = baseSalary + nightBonus + weekendBonus + holidayBonus + overtimeBonus + vacationPay + sickPay + bonuses + housingCompensation;

  // Insurance & Tax (Simplified Czech model)
  const socialWorker = Math.round(grossPay * 0.065);
  const healthWorker = Math.round(grossPay * 0.045);
  
  const taxBase = Math.ceil(grossPay / 100) * 100;
  const taxBeforeRelief = Math.round(taxBase * 0.15);
  const taxRelief = data.signedTaxDeclaration ? (data.monthlyTaxRelief || 2570) : 0;
  const childBonus = data.childBonus || 0;
  const finalTax = Math.max(0, taxBeforeRelief - taxRelief - (data.extraTaxReliefs || 0)) - childBonus;

  const deductions = (data.advanceDeductions || 0) + (data.housingDeductions || 0) + (data.penalty || 0) + (data.otherDeductions || 0);
  
  const netWage = grossPay - socialWorker - healthWorker - finalTax;
  const netPay = netWage - deductions + (data.adjustments || 0);

  const socialEmployer = Math.round(grossPay * 0.248);
  const healthEmployer = Math.round(grossPay * 0.09);
  const employerCost = grossPay + socialEmployer + healthEmployer;

  return {
    ...data,
    baseSalary,
    baseGross: baseSalary,
    nightBonus,
    nightPay: nightBonus,
    weekendBonus,
    weekendPay: weekendBonus,
    holidayBonus,
    holidayPay: holidayBonus,
    overtimeBonus,
    overtimePay: overtimeBonus,
    vacationPay,
    sickPay,
    grossPay,
    grossWage: grossPay,
    socialInsurance: socialWorker,
    healthInsurance: healthWorker,
    tax: finalTax,
    taxAdvanceAfterReliefs: finalTax,
    netWage,
    netPay,
    doVyplaty: netPay,
    socialEmployer,
    employerSocial: socialEmployer,
    healthEmployer,
    employerHealth: healthEmployer,
    employerCost,
    totalEmployerCost: employerCost,
  } as any;
};
