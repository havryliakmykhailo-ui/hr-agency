import { supabase } from '../../src/lib/supabase';
import type {
  Advance,
  AILog,
  AuditLog,
  BlacklistEntry,
  Broadcast,
  Note,
  PayrollCoefficient,
  PayrollTemplate,
  Shift,
  ShiftSchedule,
  SystemRequest,
  Task,
  WorkerDocument,
  WorkerGeneratedDocument,
  WorkerRequest,
  WorkerShiftAccess,
  QnA,
  AppNotification,
} from '../../types';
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

export const fetchWorkerNotes = async (): Promise<any[]> => {
  const res = await safeSelect<any>('worker_notes');
  return (res.data || []) as any[];
};

export const fetchWorkerDocuments = async (): Promise<WorkerDocument[]> => {
  const res = await safeSelect<any>('worker_documents');
  const rows = (res.data || []) as any[];
  const bucket = 'worker-documents';

  const mapped = await Promise.all(
    rows.map(async (d) => {
      const imageUrl = typeof d?.imageUrl === 'string' ? d.imageUrl : '';
      if (!imageUrl.startsWith(`storage://${bucket}/`)) return d;
      const path = imageUrl.replace(`storage://${bucket}/`, '');
      const signed = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24);
      if (signed.error || !signed.data?.signedUrl) return d;
      return { ...d, imageUrl: signed.data.signedUrl };
    })
  );

  return mapped as WorkerDocument[];
};

export const fetchTasks = async (): Promise<Task[]> => {
  const res = await safeSelect<any>('tasks');
  return (res.data || []) as Task[];
};

export const fetchNotes = async (): Promise<Note[]> => {
  const res = await safeSelect<any>('notes');
  return (res.data || []) as Note[];
};

export const fetchBroadcasts = async (): Promise<Broadcast[]> => {
  const res = await safeSelect<any>('broadcasts');
  return (res.data || []) as Broadcast[];
};

export const fetchSystemRequests = async (): Promise<SystemRequest[]> => {
  const res = await safeSelect<any>('system_requests');
  return (res.data || []) as SystemRequest[];
};

export const fetchBlacklist = async (): Promise<BlacklistEntry[]> => {
  const res = await safeSelect<any>('blacklist');
  return (res.data || []) as BlacklistEntry[];
};

export const fetchQnA = async (): Promise<QnA[]> => {
  const res = await safeSelect<any>('qna');
  return (res.data || []) as QnA[];
};

export const fetchAiLogs = async (): Promise<AILog[]> => {
  const res = await safeSelect<any>('ai_logs');
  return (res.data || []) as AILog[];
};

export const fetchAuditLogs = async (): Promise<AuditLog[]> => {
  const res = await safeSelect<any>('audit_logs');
  return (res.data || []) as AuditLog[];
};

export const fetchAppNotifications = async (): Promise<AppNotification[]> => {
  const res = await safeSelect<any>('app_notifications');
  return (res.data || []) as AppNotification[];
};

export const fetchShiftSchedules = async (): Promise<ShiftSchedule[]> => {
  const res = await safeSelect<any>('shift_schedules');
  return (res.data || []) as ShiftSchedule[];
};

export const fetchWorkerShiftAccesses = async (): Promise<WorkerShiftAccess[]> => {
  const res = await safeSelect<any>('worker_shift_access');
  return (res.data || []) as WorkerShiftAccess[];
};

export const fetchShifts = async (): Promise<Shift[]> => {
  const res = await safeSelect<any>('shifts');
  return (res.data || []) as Shift[];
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
