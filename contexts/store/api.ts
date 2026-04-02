import { supabase } from '../../src/lib/supabase';
import type { Advance, PayrollCoefficient, PayrollTemplate, WorkerGeneratedDocument, WorkerRequest } from '../../types';
import { mapPayrollCoefficientRow, mapPayrollTemplateRow } from '../../utils/payrollMetaDb';
import { mapWorkerGeneratedDocumentRow } from '../../utils/workerGeneratedDocumentDb';

async function safeSelect<T>(table: string, columns = '*') {
  const { data, error } = await supabase.from(table).select(columns);
  if (error) {
    console.warn(`[supabase] select ${table} failed:`, error.message);
    return { data: [] as T[], ok: false as const, error };
  }
  return { data: (data as T[]) || ([] as T[]), ok: true as const, error: null };
}

export const fetchUsers = async () => {
  const res = await safeSelect<any>('users');
  return res.data || [];
};

export const fetchFactories = async () => {
  const res = await safeSelect<any>('factories');
  return res.data || [];
};

export const fetchHousing = async () => {
  const res = await safeSelect<any>('housing');
  return res.data || [];
};

export const fetchRegistrationLinks = async () => {
  const res = await safeSelect<any>('registration_links');
  return res.data || [];
};

export const fetchRooms = async () => {
  const res = await safeSelect<any>('rooms');
  return res.data || [];
};

export const fetchBeds = async () => {
  const res = await safeSelect<any>('beds');
  return res.data || [];
};

export const fetchChatMessages = async () => {
  const res = await safeSelect<any>('chat_messages');
  return res.data || [];
};

export const fetchChatGroups = async () => {
  const res = await safeSelect<any>('chat_groups');
  return res.data || [];
};

export const fetchPayrollBatches = async () => {
  const res = await safeSelect<any>('payroll_batches');
  return res.data || [];
};

export const fetchPayrollLines = async () => {
  const res = await safeSelect<any>('payroll_lines');
  return res.data || [];
};

export const fetchPayrolls = async () => {
  const res = await safeSelect<any>('payrolls');
  return res.data || [];
};

export const fetchAdvances = async (): Promise<Advance[]> => {
  const res = await safeSelect<any>('advances');
  return (res.data || []) as Advance[];
};

export const fetchWorkerRequests = async (): Promise<WorkerRequest[]> => {
  const res = await safeSelect<any>('worker_requests');
  return (res.data || []) as WorkerRequest[];
};

export const fetchPayrollCoefficients = async (): Promise<PayrollCoefficient[]> => {
  const res = await safeSelect<Record<string, unknown>>('payroll_coefficients');
  const rows = res.data || [];
  return rows.filter((r) => r?.id != null).map((r) => mapPayrollCoefficientRow(r as Record<string, unknown>));
};

export const fetchPayrollTemplates = async (): Promise<PayrollTemplate[]> => {
  const res = await safeSelect<Record<string, unknown>>('payroll_templates');
  const rows = res.data || [];
  return rows.filter((r) => r?.id != null).map((r) => mapPayrollTemplateRow(r as Record<string, unknown>));
};

export const fetchWorkerGeneratedDocuments = async (): Promise<WorkerGeneratedDocument[]> => {
  const res = await safeSelect<Record<string, unknown>>('worker_generated_documents');
  const rows = res.data || [];
  return rows.map((row) => mapWorkerGeneratedDocumentRow(row as Record<string, unknown>));
};

export const fetchAppState = async () => {
  const { data, error } = await supabase.from('app_state').select('state').eq('id', 'current').maybeSingle();
  if (error) {
    console.warn('[supabase] select app_state failed:', error.message);
    return {};
  }
  return (data as any)?.state || {};
};
