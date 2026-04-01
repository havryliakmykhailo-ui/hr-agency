import React, { useCallback, MutableRefObject } from 'react';
import { toast } from 'sonner';
import { StoreState } from './types';
import { 
  Advance, AdvanceSettings, PayrollBatch, PayrollLine, Payroll, PayrollFile, 
  PayrollHistory, PayrollCoefficient, PayrollTemplate, User, AppNotification 
} from '../../types';
import { supabase } from '../../src/lib/supabase';
import {
  newPayrollMetaId,
  payrollCoefficientToRow,
  payrollTemplateToRow,
} from '../../utils/payrollMetaDb';

export const usePayrollActions = (
  setState: React.Dispatch<React.SetStateAction<StoreState>>,
  stateRef: MutableRefObject<StoreState>,
  addAuditLog: (action: string, entity: string, details: string) => void,
  addNotification: (notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void,
  currentUser: User | null
) => {
  const recalculateForecasts = useCallback(() => {
    setState(prev => {
      const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 7);
      
      const newPayrolls = [...prev.payrolls.filter(p => p.status !== 'FORECAST')];
      const activeWorkers = prev.users.filter(u => u.role === 'WORKER' && u.status === 'ACTIVE' && (!u.isLeaving || u.leaveStatus === 'PENDING'));

      activeWorkers.forEach(worker => {
        const factory = prev.factories.find(f => f.id === worker.factoryId);
        const hoursToUse = worker.avgHours || factory?.avgHours || 160; 
        const baseSalary = hoursToUse * (worker.hourlyRate || 150);

        const projectedAdvances = prev.advances
          .filter(a => a.workerId === worker.id && a.status === 'APPROVED' && a.date.startsWith(nextMonth))
          .reduce((sum, a) => sum + a.amount, 0);
        
        const hType = worker.housingType || 'DEDUCTED';
        const hAmt = worker.housingAmount || 0;
        const housingDeductions = hType === 'DEDUCTED' && worker.housingId ? hAmt : 0;
        const housingCompensation = hType === 'COMPENSATED' ? hAmt : 0;

        newPayrolls.push({
          id: `f-${worker.id}-${nextMonth}`,
          workerId: worker.id,
          factoryId: worker.factoryId,
          month: nextMonth,
          workedHours: hoursToUse,
          hourlyRate: worker.hourlyRate || 150,
          baseSalary,
          advanceDeductions: projectedAdvances,
          housingType: hType,
          housingDeductions,
          housingCompensation,
          netPay: baseSalary - projectedAdvances - housingDeductions + housingCompensation,
          status: 'FORECAST'
        });
      });

      return { ...prev, payrolls: newPayrolls };
    });
  }, [setState]);

  const approveAdvance = useCallback((id: string) => {
    const current = stateRef.current;
    const advance = current.advances.find(a => a.id === id);
    const worker = current.users.find(u => u.id === advance?.workerId);
    
    if (advance) {
      addAuditLog('PAYMENT', 'Аванси', `Аванс видано\n${worker?.name || 'Невідомо'}\n${advance.amount} CZK`);
      
      addNotification({
        userId: 'all',
        title: 'Аванс видано',
        message: `Видано аванс працівнику ${worker?.name || 'Невідомо'} на суму ${advance.amount} CZK`,
        type: 'SUCCESS',
        linkTo: 'FINANCE'
      });
      
      if (worker) {
        addNotification({
          userId: worker.id,
          title: 'Аванс схвалено',
          message: `Ваш запит на аванс (${advance.amount} CZK) схвалено.`,
          type: 'SUCCESS',
          linkTo: 'FINANCE'
        });
      }
    }

    setState(prev => {
      const adv = prev.advances.find(a => a.id === id);
      if (!adv) return prev;
      
      const wrk = prev.users.find(u => u.id === adv.workerId);
      const fct = prev.factories.find(f => f.id === wrk?.factoryId);
      
      const workerName = wrk?.name || 'Unknown';
      const factoryName = fct?.name || 'Factory';
      const dateParts = adv.date.split('-');
      const formattedDate = dateParts.length === 3 ? `${dateParts[2]}.${dateParts[1]}.${dateParts[0]}` : adv.date;
      
      const msg = `Avans ${factoryName} ${formattedDate} ${workerName}`;
      const amountStr = adv.amount.toFixed(2);
      const validMockIban = 'CZ6508000000192000145399'; 
      
      const spaydString = `SPD*1.0*ACC:${validMockIban}*RN:${workerName}*AM:${amountStr}*CC:${adv.currency}*MSG:${msg}`;
      
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&margin=4&data=${encodeURIComponent(spaydString)}`;
 
      const updatedAdvances = prev.advances.map(a => a.id === id ? { 
        ...a, 
        status: 'APPROVED' as const, 
        qrCodeUrl: qrUrl
      } : a);

      return { ...prev, advances: updatedAdvances };
    });
    recalculateForecasts(); 
  }, [setState, stateRef, addAuditLog, addNotification, recalculateForecasts]);

  const rejectAdvance = useCallback((id: string) => {
    const current = stateRef.current;
    const advance = current.advances.find(a => a.id === id);
    const worker = current.users.find(u => u.id === advance?.workerId);
    addAuditLog('STATUS CHANGE', 'Аванси', `Відхилено аванс\n${worker?.name || 'Невідомо'}\n${advance?.amount || 0} CZK`);
    
    setState(prev => ({
      ...prev,
      advances: prev.advances.map(a => a.id === id ? { ...a, status: 'REJECTED' } : a)
    }));

    if (advance?.workerId) {
      addNotification({
        userId: advance.workerId,
        title: 'Аванс відхилено',
        message: `Ваш запит на аванс (${advance.amount} CZK) відхилено.`,
        type: 'ERROR',
        linkTo: 'FINANCE'
      });
    }
  }, [setState, stateRef, addAuditLog, addNotification]);

  const requestAdvance = useCallback((workerId: string, amount: number) => {
    const current = stateRef.current;
    const worker = current.users.find(u => u.id === workerId);
    if (!worker) return;

    // #region agent log
    fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'e03451'},body:JSON.stringify({sessionId:'e03451',runId:'pre-fix',hypothesisId:'H2',location:'contexts/store/usePayrollActions.ts:requestAdvance:entry',message:'requestAdvance called',data:{workerId,workerName:worker.name,amount,calledByUserId:currentUser?.id||null},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    addAuditLog('CREATE', 'Аванси', `Запит авансу\n${worker?.name || 'Невідомо'}\n${amount} CZK`);

    const newAdvance: Advance = {
      id: `a${Date.now()}`,
      workerId,
      amount,
      currency: 'CZK',
      status: 'PENDING',
      date: new Date().toISOString().split('T')[0],
      givenByUserId: currentUser?.id
    };

    if (worker.coordinatorId) {
      addNotification({
        userId: worker.coordinatorId,
        title: 'Запит авансу',
        message: `${worker.name} просить ${amount} CZK`,
        type: 'INFO',
        linkTo: 'FINANCE'
      });
    }

    setState(prev => ({ ...prev, advances: [newAdvance, ...prev.advances] }));
  }, [setState, stateRef, addAuditLog, addNotification, currentUser]);

  const updateAdvanceSettings = useCallback((settings: AdvanceSettings) => {
    addAuditLog('EDIT', 'Аванси', `Змінено налаштування видачі\n${settings.amount} CZK / ${settings.days}`);
    setState(prev => ({ ...prev, advanceSettings: settings }));
  }, [setState, addAuditLog]);

  const addPayrollBatch = useCallback(async (
    batch: Omit<PayrollBatch, 'id' | 'createdAt' | 'status'>,
    lines: Omit<PayrollLine, 'id' | 'batchId'>[]
  ): Promise<string> => {
    const roleUploaded = currentUser?.role || undefined;
    const lineExtrasByWorkerId: Record<string, Record<string, unknown>> = {};
    (lines || []).forEach((l) => {
      lineExtrasByWorkerId[l.workerId] = {
        prumerVydalek: (l as any).prumerVydalek,
        vacationHours: (l as any).vacationHours,
        sickLeaveHours: (l as any).sickLeaveHours,
        premium: (l as any).premium,
        bonuses: (l as any).bonuses,
        housingCompensation: (l as any).housingCompensation,
        otherBonuses: (l as any).otherBonuses,
        restBreakHours: (l as any).restBreakHours,
        nepetrzityProvozBonusCzk: (l as any).nepetrzityProvozBonusCzk,
      };
    });

    const toInsertBatch = {
      month: batch.month,
      factoryId: batch.factoryId ?? null,
      fileUrl: batch.fileUrl,
      uploadedBy: batch.uploadedBy ?? currentUser?.id ?? null,
      roleUploaded: roleUploaded ?? null,
      parsedJson: {
        ...((batch as any).parsedJson && typeof (batch as any).parsedJson === 'object' ? (batch as any).parsedJson : {}),
        lineExtrasByWorkerId,
      },
      status: 'DRAFT',
    };

    const { data: insertedBatch, error: bErr } = await supabase
      .from('payroll_batches')
      .insert(toInsertBatch)
      .select('*')
      .single();
    if (bErr || !insertedBatch) {
      const m = bErr?.message || 'Не вдалося зберегти відомість у Supabase';
      if (/row-level security|RLS|42501|permission denied/i.test(m)) {
        throw new Error(
          `${m}\n\nДоступ: імпорт відомості дозволений лише власнику або координатору з правами на цей завод.`
        );
      }
      throw new Error(m);
    }

    const batchId = (insertedBatch as any).id as string;
    const rowsToInsert = (lines || []).map((l) => {
      const raw = l as any;
      let missingFields: string[] | null = null;
      if (Array.isArray(raw.missingFields)) {
        const mf = raw.missingFields.map((x: unknown) => String(x)).filter(Boolean);
        missingFields = mf.length ? mf : null;
      }
      let obstaclesJson: unknown = raw.obstaclesJson ?? null;
      if (obstaclesJson != null && typeof obstaclesJson !== 'object') obstaclesJson = null;

      let vyrobniPremieEligible: boolean | null = null;
      const pe = raw.vyrobniPremieEligible;
      if (typeof pe === 'boolean') vyrobniPremieEligible = pe;
      else if (pe === 'true' || pe === true) vyrobniPremieEligible = true;
      else if (pe === 'false' || pe === false) vyrobniPremieEligible = false;

      return {
        batchId,
        workerId: l.workerId,
        workerName: l.workerName ?? null,
        personalNumber: raw.personalNumber != null && String(raw.personalNumber).trim()
          ? String(raw.personalNumber).trim()
          : null,
        gross: l.gross ?? null,
        net: l.net,
        hours: l.hours ?? null,
        rate: l.rate ?? null,
        bonuses: l.bonuses ?? null,
        deductions: l.deductions ?? null,
        detectedAdvancesTotal: l.detectedAdvancesTotal ?? null,
        matchedConfidence: l.matchedConfidence ?? null,
        status: l.status ?? 'UNMATCHED',
        notes: l.notes ?? null,
        baseHours: raw.baseHours ?? null,
        odpoledniHours_14_22: raw.odpoledniHours_14_22 ?? null,
        nightHours: raw.nightHours ?? null,
        weekendHours: raw.weekendHours ?? null,
        holidayHours: raw.holidayHours ?? null,
        overtimeHours: raw.overtimeHours ?? null,
        overtimeWeekendHours: raw.overtimeWeekendHours ?? null,
        safetyBreakHours: raw.safetyBreakHours ?? null,
        restBreakHours: raw.restBreakHours ?? null,
        obstaclesJson,
        vyrobniPremie: raw.vyrobniPremie ?? null,
        vyrobniPremieEligible,
        missingFields,
        prumerVydalek: raw.prumerVydalek ?? null,
        vacationHours: raw.vacationHours ?? null,
        sickLeaveHours: raw.sickLeaveHours ?? null,
        premium: raw.premium ?? null,
        housingCompensation: raw.housingCompensation ?? null,
        otherBonuses: raw.otherBonuses ?? null,
      };
    });

    const { data: insertedLines, error: lErr } = await supabase
      .from('payroll_lines')
      .insert(rowsToInsert)
      .select('*');
    if (lErr) {
      const m = lErr.message || 'Не вдалося зберегти рядки відомості у Supabase';
      if (/row-level security|RLS|42501|permission denied/i.test(m)) {
        throw new Error(`${m}\n\nПеревірте доступ до заводу та працівників (RLS).`);
      }
      throw new Error(m);
    }

    const srcByWorker = new Map((lines || []).map((l) => [l.workerId, l]));
    const mergedLines = ((insertedLines as any) || []).map((row: any) => {
      const src = srcByWorker.get(row.workerId);
      if (!src) return row;
      return {
        ...row,
        personalNumber: (src as any).personalNumber ?? row.personalNumber,
        prumerVydalek: (src as any).prumerVydalek,
        vacationHours: (src as any).vacationHours,
        sickLeaveHours: (src as any).sickLeaveHours,
        premium: (src as any).premium,
        bonuses: (src as any).bonuses,
        housingCompensation: (src as any).housingCompensation,
        otherBonuses: (src as any).otherBonuses,
        restBreakHours: (src as any).restBreakHours,
        nepetrzityProvozBonusCzk: (src as any).nepetrzityProvozBonusCzk,
      };
    });

    addAuditLog('CREATE', 'Зарплати', `Завантажено відомість\nМісяць: ${batch.month}`);
    setState(prev => ({
      ...prev,
      payrollBatches: [insertedBatch as any, ...prev.payrollBatches],
      payrollLines: [...prev.payrollLines, ...mergedLines]
    }));
    return batchId;
  }, [setState, addAuditLog, currentUser]);

  const updatePayrollBatch = useCallback((id: string, data: Partial<PayrollBatch>) => {
    setState(prev => ({
      ...prev,
      payrollBatches: prev.payrollBatches.map(b => b.id === id ? { ...b, ...data } : b)
    }));
  }, [setState]);

  const applyPayrollBatch = useCallback(async (batchId: string) => {
    const current = stateRef.current;
    const batch = current.payrollBatches.find(b => b.id === batchId);
    if (!batch) return;

    const lines = current.payrollLines.filter(l => l.batchId === batchId);
    // #region agent log
    fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'e03451'},body:JSON.stringify({sessionId:'e03451',runId:'pre-fix',hypothesisId:'H4',location:'contexts/store/usePayrollActions.ts:applyPayrollBatch:entry',message:'applyPayrollBatch called',data:{batchId,batchMonth:batch.month,factoryId:batch.factoryId,linesCount:lines.length,detectedAdvancesSum:lines.reduce((s,l)=>s+(l.detectedAdvancesTotal||0),0)},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    
    addAuditLog('APPLY', 'Зарплати', `Застосовано відомість\nМісяць: ${batch.month}`);
    
    addNotification({
      userId: 'all',
      title: 'Зарплату нараховано',
      message: `Застосовано відомість за ${batch.month}`,
      type: 'SUCCESS',
      linkTo: 'FINANCE'
    });

    // Persist: mark batch applied + upsert payrolls
    const appliedAt = new Date().toISOString();
    const { error: upBatchErr } = await supabase
      .from('payroll_batches')
      .update({ status: 'APPLIED', appliedAt })
      .eq('id', batchId);
    if (upBatchErr) {
      throw new Error(upBatchErr.message || 'Не вдалося оновити статус відомості');
    }

    const parsedBreakdownFromLine = (line: PayrollLine) => ({
      baseHours: (line as any).baseHours ?? null,
      odpoledniHours_14_22: (line as any).odpoledniHours_14_22 ?? null,
      nightHours: (line as any).nightHours ?? null,
      weekendHours: (line as any).weekendHours ?? null,
      holidayHours: (line as any).holidayHours ?? null,
      overtimeHours: (line as any).overtimeHours ?? null,
      overtimeWeekendHours: (line as any).overtimeWeekendHours ?? null,
      safetyBreakHours: (line as any).safetyBreakHours ?? null,
      restBreakHours: (line as any).restBreakHours ?? null,
      nepetrzityProvozBonusCzk: (line as any).nepetrzityProvozBonusCzk ?? null,
      obstacles: (line as any).obstaclesJson ?? null,
      vyrobniPremie: (line as any).vyrobniPremie ?? null,
      vyrobniPremieEligible: (line as any).vyrobniPremieEligible ?? null,
      missingFields: (line as any).missingFields ?? null,
      prumerVydalek: (line as any).prumerVydalek ?? null,
      vacationHours: (line as any).vacationHours ?? null,
      sickLeaveHours: (line as any).sickLeaveHours ?? null,
      premium: (line as any).premium ?? null,
      bonus: (line as any).bonuses ?? null,
      housingCompensation: (line as any).housingCompensation ?? null,
      otherBonuses: (line as any).otherBonuses ?? null,
    });

    for (const line of lines) {
      const parsedBreakdown = parsedBreakdownFromLine(line);
      const otherBonusesSum =
        ((line as any).otherBonuses ?? 0) + ((line as any).nepetrzityProvozBonusCzk ?? 0);
      const payrollRow = {
        workerId: line.workerId,
        factoryId: batch.factoryId ?? null,
        month: batch.month,
        workedHours: line.hours ?? null,
        hourlyRate: line.rate ?? null,
        baseSalary: (line.hours || 0) * (line.rate || 0),
        advanceDeductions: line.detectedAdvancesTotal || 0,
        netPay: line.net,
        nightHours: (line as any).nightHours ?? null,
        weekendHours: (line as any).weekendHours ?? null,
        holidayHours: (line as any).holidayHours ?? null,
        overtimeHours: (line as any).overtimeHours ?? null,
        vacationHours: (line as any).vacationHours ?? null,
        sickLeaveHours: (line as any).sickLeaveHours ?? null,
        prumerVydalek: (line as any).prumerVydalek ?? null,
        premium: (line as any).premium ?? null,
        bonus: (line as any).bonuses ?? null,
        housingCompensation: (line as any).housingCompensation ?? null,
        otherBonuses: otherBonusesSum,
        parsedBreakdown,
        status: 'PAID',
        importedFrom: 'batch',
      };
      const { error: pErr } = await supabase
        .from('payrolls')
        .upsert(payrollRow, { onConflict: 'workerId,month' });
      if (pErr) {
        throw new Error(pErr.message || 'Не вдалося зберегти зарплату у Supabase');
      }
    }

    setState(prev => {
      const newPayrolls = [...prev.payrolls];
      const newAdvances = [...prev.advances];

      lines.forEach(line => {
        // #region agent log
        fetch('http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'e03451'},body:JSON.stringify({sessionId:'e03451',runId:'pre-fix',hypothesisId:'H4',location:'contexts/store/usePayrollActions.ts:applyPayrollBatch:line',message:'Applying payroll line',data:{batchId,batchMonth:batch.month,workerId:line.workerId,hours:line.hours,rate:line.rate,net:line.net,detectedAdvancesTotal:line.detectedAdvancesTotal||0},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
        const existingIdx = newPayrolls.findIndex(p => p.workerId === line.workerId && p.month === batch.month);
        const pb = parsedBreakdownFromLine(line);
        const otherBonusesMerged =
          ((line as any).otherBonuses ?? 0) + ((line as any).nepetrzityProvozBonusCzk ?? 0);
        const payrollData: Payroll = {
          id: existingIdx > -1 ? newPayrolls[existingIdx].id : `p_${batch.month}_${line.workerId}`,
          workerId: line.workerId,
          factoryId: batch.factoryId,
          month: batch.month,
          workedHours: line.hours,
          hourlyRate: line.rate,
          baseSalary: (line.hours || 0) * (line.rate || 0),
          advanceDeductions: line.detectedAdvancesTotal || 0,
          housingType: 'DEDUCTED',
          housingDeductions: 0,
          netPay: line.net,
          status: 'PAID',
          nightHours: (line as any).nightHours,
          weekendHours: (line as any).weekendHours,
          holidayHours: (line as any).holidayHours,
          overtimeHours: (line as any).overtimeHours,
          vacationHours: (line as any).vacationHours,
          sickLeaveHours: (line as any).sickLeaveHours,
          prumerVydalek: (line as any).prumerVydalek,
          premium: (line as any).premium,
          bonus: (line as any).bonuses,
          housingCompensation: (line as any).housingCompensation,
          otherBonuses: otherBonusesMerged,
          parsedBreakdown: pb,
          importedFrom: 'batch',
        };

        if (existingIdx > -1) {
          newPayrolls[existingIdx] = { ...newPayrolls[existingIdx], ...payrollData };
        } else {
          newPayrolls.push(payrollData);
        }

        addNotification({
          userId: line.workerId,
          title: 'Зарплата нарахована',
          message: `Ваша зарплата за ${batch.month} у розмірі ${line.net} CZK була нарахована.`,
          type: 'SUCCESS',
          linkTo: 'FINANCE'
        });

        const advancesToDeduct = newAdvances.filter(a => 
          a.workerId === line.workerId && 
          (a.status === 'APPROVED' || a.status === 'PAID') &&
          a.date.startsWith(batch.month) &&
          !a.deductedFromSalary
        );

        advancesToDeduct.forEach(adv => {
           const idx = newAdvances.findIndex(a => a.id === adv.id);
           if (idx > -1) {
             newAdvances[idx] = {
               ...newAdvances[idx],
               deductedFromSalary: true,
               deductedMonth: batch.month,
               deductedPayrollBatchId: batch.id,
               deductedAt: new Date().toISOString(),
               deductedBy: currentUser?.id || 'system'
             };
             
             addNotification({
                userId: adv.workerId,
                title: 'Аванс вирахувано',
                message: `Аванс ${adv.amount} CZK вирахувано із зарплати за ${batch.month}`,
                type: 'INFO',
                linkTo: 'FINANCE'
             });
           }
        });
      });

      return {
        ...prev,
        payrollBatches: prev.payrollBatches.map(b => b.id === batchId ? { ...b, status: 'APPLIED' as any, appliedAt } : b),
        payrolls: newPayrolls,
        advances: newAdvances
      };
    });
  }, [setState, stateRef, addAuditLog, currentUser, addNotification]);

  const confirmPayroll = useCallback((id: string) => {
    const current = stateRef.current;
    const payroll = current.payrolls.find(p => p.id === id);
    const workerName = current.users.find(u => u.id === payroll?.workerId)?.name || 'Невідомо';

    if (payroll) {
      addAuditLog('PAYMENT', 'Зарплати', `Виплачено зарплату\n${workerName}\n${payroll.netPay} CZK`);
      
      if (payroll.workerId) {
        addNotification({
          userId: payroll.workerId,
          title: 'Зарплата виплачена',
          message: `Ваша зарплата за ${payroll.month} у розмірі ${payroll.netPay} CZK була виплачена.`,
          type: 'SUCCESS',
          linkTo: 'FINANCE'
        });
      }
    }

    setState(prev => {
      const p = prev.payrolls.find(px => px.id === id);
      if (!p) return prev;

      const advIds = p.advanceIds || [];
      const updatedAdvances = prev.advances.map(a => 
        advIds.includes(a.id) ? { ...a, status: 'PAID' as const, payrollId: p.id } : a
      );

      const now = new Date().toISOString();
      const updatedPayrolls = prev.payrolls.map(px => 
        px.id === id ? { 
          ...px, 
          status: 'PAID' as const,
          paymentDate: now,
          statusUpdatedAt: now,
          statusChangedBy: currentUser?.id || 'system'
        } : px
      );

      return { ...prev, advances: updatedAdvances, payrolls: updatedPayrolls };
    });
  }, [setState, stateRef, addAuditLog, currentUser, addNotification]);

  const updatePayroll = useCallback((id: string, data: Partial<Payroll>) => {
    const current = stateRef.current;
    const oldP = current.payrolls.find(p => p.id === id);
    const workerName = current.users.find(u => u.id === oldP?.workerId)?.name || 'Невідомо';

    if (oldP && data.netPay !== undefined && oldP.netPay !== data.netPay) {
      addAuditLog('EDIT', 'Зарплати', `Зарплата змінена\n${workerName}\n${oldP.netPay} -> ${data.netPay}`);
    } else {
      addAuditLog('EDIT', 'Зарплати', `Оновлено деталі ЗП\n${workerName}`);
    }

    setState(prev => ({
      ...prev,
      payrolls: prev.payrolls.map(p => p.id === id ? { ...p, ...data } : p)
    }));

    if (oldP?.workerId) {
      addNotification({
        userId: oldP.workerId,
        title: 'Оновлення зарплати',
        message: `Ваша зарплата за ${oldP.month} була оновлена.`,
        type: 'INFO',
        linkTo: 'FINANCE'
      });
    }
  }, [setState, stateRef, addAuditLog, addNotification]);

  const addPayrollFile = useCallback((file: Omit<PayrollFile, 'id' | 'uploadedAt'>) => {
    const newFile: PayrollFile = {
      ...file,
      id: `pf_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      uploadedAt: new Date().toISOString()
    };
    setState(prev => ({ ...prev, payrollFiles: [newFile, ...prev.payrollFiles] }));
    addAuditLog('ADD_FILE', 'Зарплати', `Завантажено файл ${file.name}`);
  }, [setState, addAuditLog]);

  const deletePayrollFile = useCallback((id: string) => {
    setState(prev => ({ ...prev, payrollFiles: prev.payrollFiles.filter(f => f.id !== id) }));
    addAuditLog('DELETE_FILE', 'Зарплати', `Видалено файл`);
  }, [setState, addAuditLog]);

  const addPayrollHistory = useCallback((history: Omit<PayrollHistory, 'id' | 'changedAt'>) => {
    const newHistory: PayrollHistory = {
      ...history,
      id: `ph_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      changedAt: new Date().toISOString()
    };
    setState(prev => ({ ...prev, payrollHistory: [newHistory, ...prev.payrollHistory] }));
  }, [setState]);

  const coeffPatchForDb = (data: Partial<PayrollCoefficient>): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    (['factoryId', 'workerId'] as const).forEach((k) => {
      if (data[k] !== undefined) out[k] = data[k] ?? null;
    });
    (
      [
        'base',
        'weekend',
        'holiday',
        'overtime',
        'night',
        'vacation',
        'sick',
        'bonus',
        'premium',
        'housingCompensation',
        'otherAdditions',
      ] as const
    ).forEach((k) => {
      if (data[k] !== undefined) out[k] = data[k];
    });
    return out;
  };

  const addPayrollCoefficient = useCallback(
    (coeff: Omit<PayrollCoefficient, 'id'>) => {
      const id = newPayrollMetaId('pc');
      const newCoeff: PayrollCoefficient = { ...coeff, id };
      setState((prev) => ({ ...prev, payrollCoefficients: [...prev.payrollCoefficients, newCoeff] }));
      void (async () => {
        const { error } = await supabase
          .from('payroll_coefficients')
          .insert(payrollCoefficientToRow(newCoeff));
        if (error) {
          setState((prev) => ({
            ...prev,
            payrollCoefficients: prev.payrollCoefficients.filter((c) => c.id !== id),
          }));
          toast.error(error.message || 'Не вдалося зберегти коефіцієнти в Supabase');
          return;
        }
        addAuditLog('ADD_COEFFICIENT', 'Зарплати', `Додано коефіцієнт зарплати`);
      })();
    },
    [setState, addAuditLog]
  );

  const updatePayrollCoefficient = useCallback(
    (id: string, data: Partial<PayrollCoefficient>) => {
      const prevRow = stateRef.current.payrollCoefficients.find((c) => c.id === id);
      setState((prev) => ({
        ...prev,
        payrollCoefficients: prev.payrollCoefficients.map((c) => (c.id === id ? { ...c, ...data } : c)),
      }));
      void (async () => {
        const patch = coeffPatchForDb(data);
        if (Object.keys(patch).length === 0) return;
        const { error } = await supabase.from('payroll_coefficients').update(patch).eq('id', id);
        if (error) {
          if (prevRow) {
            setState((prev) => ({
              ...prev,
              payrollCoefficients: prev.payrollCoefficients.map((c) => (c.id === id ? prevRow : c)),
            }));
          }
          toast.error(error.message || 'Не вдалося оновити коефіцієнти в Supabase');
          return;
        }
        addAuditLog('UPDATE_COEFFICIENT', 'Зарплати', `Оновлено коефіцієнт зарплати`);
      })();
    },
    [setState, addAuditLog, stateRef]
  );

  const deletePayrollCoefficient = useCallback(
    (id: string) => {
      const prevRow = stateRef.current.payrollCoefficients.find((c) => c.id === id);
      setState((prev) => ({
        ...prev,
        payrollCoefficients: prev.payrollCoefficients.filter((c) => c.id !== id),
      }));
      void (async () => {
        const { error } = await supabase.from('payroll_coefficients').delete().eq('id', id);
        if (error) {
          if (prevRow) {
            setState((prev) => ({
              ...prev,
              payrollCoefficients: [...prev.payrollCoefficients, prevRow],
            }));
          }
          toast.error(error.message || 'Не вдалося видалити коефіцієнти в Supabase');
          return;
        }
        addAuditLog('DELETE_COEFFICIENT', 'Зарплати', `Видалено коефіцієнт зарплати`);
      })();
    },
    [setState, addAuditLog, stateRef]
  );

  const addPayrollTemplate = useCallback(
    (template: Omit<PayrollTemplate, 'id'>) => {
      const id = newPayrollMetaId('pt');
      const newTemplate: PayrollTemplate = { ...template, id };
      setState((prev) => ({ ...prev, payrollTemplates: [...prev.payrollTemplates, newTemplate] }));
      void (async () => {
        const { error } = await supabase.from('payroll_templates').insert(payrollTemplateToRow(newTemplate));
        if (error) {
          setState((prev) => ({
            ...prev,
            payrollTemplates: prev.payrollTemplates.filter((t) => t.id !== id),
          }));
          toast.error(error.message || 'Не вдалося зберегти шаблон у Supabase');
          return;
        }
        addAuditLog('ADD_TEMPLATE', 'Зарплати', `Додано шаблон ${template.name}`);
      })();
    },
    [setState, addAuditLog]
  );

  const updatePayrollTemplate = useCallback(
    (id: string, data: Partial<PayrollTemplate>) => {
      const prevRow = stateRef.current.payrollTemplates.find((t) => t.id === id);
      setState((prev) => ({
        ...prev,
        payrollTemplates: prev.payrollTemplates.map((t) => (t.id === id ? { ...t, ...data } : t)),
      }));
      void (async () => {
        const patch: Record<string, unknown> = {};
        if (data.factoryId !== undefined) patch.factoryId = data.factoryId;
        if (data.name !== undefined) patch.name = data.name;
        if (data.prompt !== undefined) patch.prompt = data.prompt;
        if (data.isDefault !== undefined) patch.isDefault = data.isDefault;
        if (Object.keys(patch).length === 0) return;
        const { error } = await supabase.from('payroll_templates').update(patch).eq('id', id);
        if (error) {
          if (prevRow) {
            setState((prev) => ({
              ...prev,
              payrollTemplates: prev.payrollTemplates.map((t) => (t.id === id ? prevRow : t)),
            }));
          }
          toast.error(error.message || 'Не вдалося оновити шаблон у Supabase');
          return;
        }
        addAuditLog('UPDATE_TEMPLATE', 'Зарплати', `Оновлено шаблон`);
      })();
    },
    [setState, addAuditLog, stateRef]
  );

  const deletePayrollTemplate = useCallback(
    (id: string) => {
      const prevRow = stateRef.current.payrollTemplates.find((t) => t.id === id);
      setState((prev) => ({
        ...prev,
        payrollTemplates: prev.payrollTemplates.filter((t) => t.id !== id),
      }));
      void (async () => {
        const { error } = await supabase.from('payroll_templates').delete().eq('id', id);
        if (error) {
          if (prevRow) {
            setState((prev) => ({
              ...prev,
              payrollTemplates: [...prev.payrollTemplates, prevRow],
            }));
          }
          toast.error(error.message || 'Не вдалося видалити шаблон у Supabase');
          return;
        }
        addAuditLog('DELETE_TEMPLATE', 'Зарплати', `Видалено шаблон`);
      })();
    },
    [setState, addAuditLog, stateRef]
  );

  const importTimesheet = useCallback(() => {
    addAuditLog('SYSTEM', 'Зарплати', 'Імпорт годин та формування DRAFT відомостей');
    setTimeout(() => {
      setState(prev => {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const activeWorkers = prev.users.filter(u => u.role === 'WORKER');
        
        const newShifts = [...prev.shifts];
        activeWorkers.forEach(w => {
           if(w.factoryId) {
             newShifts.push({
               id: `s_import_${Date.now()}_${w.id}`,
               workerId: w.id,
               factoryId: w.factoryId,
               date: new Date().toISOString().split('T')[0],
               hours: 12,
               status: 'COMPLETED'
             });
           }
        });
        
        const newPayrolls = [...prev.payrolls];
        activeWorkers.forEach(w => {
          const wShifts = newShifts.filter(s => s.workerId === w.id && s.status === 'COMPLETED' && s.date.startsWith(currentMonth));
          const totalHours = wShifts.reduce((acc, s) => acc + s.hours, 0);
          if (totalHours > 0) {
            const baseSalary = totalHours * (w.hourlyRate || 150);
            
            const applicableAdvances = prev.advances.filter(a => 
              a.workerId === w.id && 
              a.status === 'APPROVED' && 
              a.date.startsWith(currentMonth)
            );
            const advanceDeductions = applicableAdvances.reduce((s,a)=>s+a.amount, 0);
            const advanceIds = applicableAdvances.map(a => a.id);

            const hType = w.housingType || 'DEDUCTED';
            const hAmt = w.housingAmount || 0;
            const housingDeductions = hType === 'DEDUCTED' && w.housingId ? hAmt : 0;
            const housingCompensation = hType === 'COMPENSATED' ? hAmt : 0;
            
            const netPay = baseSalary - advanceDeductions - housingDeductions + housingCompensation;

            const existingIdx = newPayrolls.findIndex(p => p.workerId === w.id && p.month === currentMonth && p.status === 'DRAFT');
            const payrollData: Payroll = {
                id: `p_draft_${w.id}_${currentMonth}`,
                workerId: w.id,
                factoryId: w.factoryId,
                month: currentMonth,
                workedHours: totalHours,
                hourlyRate: w.hourlyRate || 150,
                baseSalary,
                advanceDeductions,
                advanceIds,
                housingType: hType,
                housingDeductions,
                housingCompensation,
                netPay,
                status: 'DRAFT'
            };
            if (existingIdx > -1) newPayrolls[existingIdx] = payrollData;
            else newPayrolls.push(payrollData);
          }
        });

        return { ...prev, shifts: newShifts, payrolls: newPayrolls };
      });
    }, 1500);
  }, [setState, addAuditLog]);

  return {
    recalculateForecasts,
    approveAdvance,
    rejectAdvance,
    requestAdvance,
    updateAdvanceSettings,
    addPayrollBatch,
    updatePayrollBatch,
    applyPayrollBatch,
    confirmPayroll,
    updatePayroll,
    addPayrollFile,
    deletePayrollFile,
    addPayrollHistory,
    addPayrollCoefficient,
    updatePayrollCoefficient,
    deletePayrollCoefficient,
    addPayrollTemplate,
    updatePayrollTemplate,
    deletePayrollTemplate,
    importTimesheet
  };
};
