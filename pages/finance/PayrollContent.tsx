import React, { useState, useEffect } from 'react';
import { User, PayrollLine } from '../../types';
import { useStore } from '../../contexts/StoreContext';
import { PayrollDetailsModal } from '../../components/PayrollDetailsModal';
import { toast } from 'sonner';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { WorkerDocumentsModal } from '../../components/WorkerDocumentsModal';
import { hoursFieldToFloat } from '../../utils/payrollUtils';
import { geminiOcr, geminiStructure } from '../../utils/ocrClient';
import { parseFileClient, pdfToPageJpegs } from '../../utils/fileParsingClient';
import { parseBremboTimesheetText, resolveVacationHoursString, sliceWorkerTimesheetChunk } from '../../utils/bremboTimesheetParser';
import { assignParsedRecordsToWorkers } from '../../utils/nameMatching';
import { extractCsvHeaderAndSamples, parseTimesheetTableToEmployees } from '../../utils/tableTimesheetParser';
import {
  vacationHoursFromRecord,
  restBreakHoursFromRecord,
  odpoledniHoursFromRecord,
  safetyBreakHoursFromRecord,
  nightHoursFromRecord,
} from '../../utils/payrollImportNormalize';
import { formatPayrollImportError } from '../../components/finance/payrollBatchPreview';
import type { PayrollImportDraftState } from './panels/payrollImportTypes';
import { PayrollToolbar } from './panels/PayrollToolbar';
import { PayrollBatchesGrid } from './panels/PayrollBatchesGrid';
import { PayrollBatchDetailPanel } from './panels/PayrollBatchDetailPanel';
import { PayrollsGridPanel } from './panels/PayrollsGridPanel';
import { PayrollTotalFooter } from './panels/PayrollTotalFooter';
import { PayrollQrPayModal } from './panels/PayrollQrPayModal';
import { PayrollImportConfirmPanel } from './panels/PayrollImportConfirmPanel';
import { PayrollUploadModal } from './panels/PayrollUploadModal';
import { devIngest } from '../../utils/devIngest';

export const PayrollContent: React.FC<{ user: User }> = ({ user }) => {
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
  const [pendingImportDraft, setPendingImportDraft] = useState<PayrollImportDraftState | null>(null);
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
            parseDebug: pendingImportDraft.parseDebug
              ? {
                  usedOcr: Boolean(pendingImportDraft.parseDebug.usedOcr),
                  notes: pendingImportDraft.parseDebug.notes || null,
                  transcriptSnippet: pendingImportDraft.parseDebug.transcriptSnippet || null,
                  parsedTextSnippet: pendingImportDraft.parseDebug.parsedTextSnippet || null,
                  meta: pendingImportDraft.parseDebug.meta || null,
                }
              : null,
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
    devIngest({
      sessionId: 'e03451',
      runId: 'pre-fix',
      hypothesisId: 'H1',
      location: 'pages/finance/PayrollContent.tsx:handleUploadSubmit:entry',
      message: 'Payroll upload submit (before parse)',
      data: {
        uploadMonth,
        uploadFactory,
        uploadFileName: uploadFile.name,
        uploadFileType: uploadFile.type,
        uploadFileSize: uploadFile.size,
      },
      timestamp: Date.now(),
    });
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
        const pageCount = Number((parsedFile as any)?.meta?.pageCount || 0);
        const ext = String((parsedFile as any)?.meta?.ext || '').toLowerCase();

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

        // FAST PATH for tables (XLSX/CSV): deterministic parse in browser, NO serverless AI.
        // This avoids FUNCTION_INVOCATION_TIMEOUT for simple table imports.
        if (!structured && (ext === 'xlsx' || ext === 'xls' || ext === 'csv') && (parsedFile.tables?.length || 0) > 0) {
          let best: any[] = [];
          let bestCsv = '';
          for (const t of (parsedFile.tables || [])) {
            const csv = String(t?.csv || '');
            const employees = parseTimesheetTableToEmployees({ csv, factoryPrompt });
            if (employees.length > best.length) {
              best = employees;
              bestCsv = csv;
            }
          }
          if (best.length > 0) {
            // Hybrid: deterministic parse first, then ask AI to validate/normalize using ONLY header + a few sample rows.
            // This keeps payload tiny and avoids timeouts while still using the factory prompt to reduce mistakes.
            try {
              const samples = extractCsvHeaderAndSamples({ csv: bestCsv, maxSampleRows: 10 });
              const ai = await geminiStructure<{ employees?: any[]; missingGlobal?: string[] }>({
                mode: 'timesheet',
                runId: `${runId}_table_ai`,
                prompt: [
                  factoryPrompt,
                  '',
                  'IMPORTANT: The source is a table export. You will receive only header + sample rows.',
                  'Infer the correct mapping from column names and sample values.',
                  'Return employees[] with ONE object per sample row ONLY, in the same order as sampleRows.',
                  'Do NOT invent fields for rows not in sampleRows.',
                ].filter(Boolean).join('\n'),
                sourceText: JSON.stringify(
                  {
                    kind: 'table_header_and_samples',
                    headerRowIndex: samples.headerRowIndex,
                    header: samples.header,
                    sampleRows: samples.sampleRows,
                  },
                  null,
                  0
                ),
                tables: [],
              });
              const aiEmployees = Array.isArray(ai?.employees) ? ai.employees : [];
              if (aiEmployees.length) {
                // Merge by personalNumber when possible; otherwise by normalized fullName.
                const normName = (s: string) =>
                  (s || '')
                    .toLowerCase()
                    .normalize('NFKD')
                    .replace(/[\u0300-\u036f]+/g, '')
                    .replace(/\s+/g, ' ')
                    .trim();
                const byPn = new Map<string, any>();
                const byName = new Map<string, any>();
                for (const r of aiEmployees) {
                  const pn = r?.personalNumber != null ? String(r.personalNumber).trim() : '';
                  if (pn) byPn.set(pn, r);
                  const nm = normName(String(r?.fullName || ''));
                  if (nm) byName.set(nm, r);
                }
                const merged = best.map((det) => {
                  const detPn = det?.personalNumber != null ? String(det.personalNumber).trim() : '';
                  const detName = normName(String(det?.fullName || ''));
                  const aiRec = (detPn && byPn.get(detPn)) || (detName && byName.get(detName)) || null;
                  if (!aiRec) return det;
                  // Keep deterministic identity + hour fields as source-of-truth; let AI fill missing numeric money fields.
                  const keep = new Set([
                    'fullName',
                    'personalNumber',
                    'totalWorkedHours',
                    'baseHours',
                    'overtimeHours',
                    'nightHours',
                    'weekendHoursTotal',
                    'saturdayHours',
                    'sundayHours',
                    'holidayHours',
                  ]);
                  const out: Record<string, unknown> = { ...aiRec };
                  for (const [k, v] of Object.entries(det || {})) {
                    if (keep.has(k) && v !== undefined && v !== null && v !== '') out[k] = v;
                  }
                  return out;
                });
                structured = { employees: merged, missingGlobal: ai?.missingGlobal };
              } else {
                structured = { employees: best };
              }
            } catch {
              structured = { employees: best };
            }
          }
        }

        const parsedTextSnippet =
          typeof parsedFile.text === 'string' && parsedFile.text.trim()
            ? parsedFile.text.trim().slice(0, 12_000)
            : '';
        const usedOcr = !(parsedFile.text && parsedFile.text.trim().length >= 50);
        let transcriptSnippet = '';

        if (!structured) {
          structured = (parsedFile.text && parsedFile.text.trim().length >= 50)
            ? await geminiStructure<{ employees?: any[]; missingGlobal?: string[] }>({
                mode: 'timesheet',
                runId,
                prompt,
                sourceText: parsedFile.text.slice(0, 180_000), // cap to keep structuring fast
                tables: parsedFile.tables,
              })
            : await (async () => {
                // Automatic multi-page OCR for scanned PDFs to avoid Vercel timeouts.
                if (pageCount > 8) {
                  const { pages, pageCount: total } = await pdfToPageJpegs({ file: uploadFile, maxPages: 40 });
                  const aggEmployees: any[] = [];
                  const missingGlobal: string[] = [];
                  let dbg = '';
                  for (let i = 0; i < pages.length; i++) {
                    const pageFile = pages[i];
                    // give UI a chance to update spinner text
                    await new Promise((r) => setTimeout(r, 50));
                    const ocr = await geminiOcr<any>({
                      mode: 'timesheet',
                      file: pageFile,
                      runId: `${runId}_p${i + 1}of${pages.length}`,
                      prompt,
                      includeTranscript: i === 0, // only keep first snippet to reduce noise
                    });
                    if (i === 0) dbg = String(ocr?.transcriptSnippet || '');
                    const res = ocr?.result || ocr;
                    const emps = Array.isArray(res?.employees) ? res.employees : [];
                    for (const e of emps) aggEmployees.push(e);
                    const mg = Array.isArray(res?.missingGlobal) ? res.missingGlobal : [];
                    for (const x of mg) missingGlobal.push(String(x));
                  }
                  transcriptSnippet = dbg;
                  return { employees: aggEmployees, missingGlobal: Array.from(new Set(missingGlobal)) };
                }

                const ocr = await geminiOcr<any>({
                  mode: 'timesheet',
                  file: uploadFile,
                  runId,
                  prompt,
                  includeTranscript: true,
                });
                transcriptSnippet = String(ocr?.transcriptSnippet || '');
                return ocr?.result as { employees?: any[]; missingGlobal?: string[] };
              })();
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
          parseDebug: {
            usedOcr,
            notes: parsedFile.notes,
            transcriptSnippet: transcriptSnippet || undefined,
            parsedTextSnippet: parsedTextSnippet || undefined,
            meta: parsedFile.meta,
          },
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
      <PayrollToolbar
        user={user}
        viewMode={viewMode}
        onViewModeAll={() => { setViewMode('ALL'); setSelectedBatchId(null); }}
        onViewModeBatches={() => setViewMode('BATCHES')}
        factoryFilter={factoryFilter}
        onFactoryFilter={setFactoryFilter}
        factories={factories}
        pendingImportDraft={pendingImportDraft}
        onOpenUpload={() => setShowUploadModal(true)}
      />

      {viewMode === 'BATCHES' && !selectedBatchId && (
        <PayrollBatchesGrid
          batches={filteredBatches}
          payrollLines={payrollLines}
          factories={factories}
          onSelectBatch={setSelectedBatchId}
        />
      )}

      {viewMode === 'BATCHES' && selectedBatchId && (
        <PayrollBatchDetailPanel
          batchId={selectedBatchId}
          payrollBatches={payrollBatches}
          payrollLines={payrollLines}
          users={users}
          factories={factories}
          onBack={() => setSelectedBatchId(null)}
          onRequestApply={handleApplyBatch}
        />
      )}

      {viewMode === 'ALL' && (
        <PayrollsGridPanel
          user={user}
          payrolls={filteredPayrolls}
          users={users}
          advances={advances}
          onOpenDetails={setSelectedPayrollId}
          onShowQR={setQrPayrollId}
          onShowDocuments={setShowWorkerDocumentsId}
          onUpdatePayroll={updatePayroll}
        />
      )}

      {viewMode === 'ALL' && filteredPayrolls.length > 0 && user.role !== 'WORKER' && (
        <PayrollTotalFooter count={filteredPayrolls.length} totalNetPay={totalNetPay} />
      )}

      {selectedPayrollId && (
        <PayrollDetailsModal payrollId={selectedPayrollId} onClose={() => setSelectedPayrollId(null)} />
      )}

      {qrPayrollId && (
        <PayrollQrPayModal
          payrollId={qrPayrollId}
          payrolls={payrolls}
          users={users}
          factories={factories}
          confirmPayId={confirmPayId}
          onClose={() => setQrPayrollId(null)}
          onRequestConfirmPay={setConfirmPayId}
          onCancelConfirmPay={() => setConfirmPayId(null)}
          onConfirmPaid={(id) => confirmPayroll(id)}
          addAuditLog={addAuditLog}
        />
      )}

      {pendingImportDraft && (
        <PayrollImportConfirmPanel
          draft={pendingImportDraft}
          users={users}
          isConfirmingImport={isConfirmingImport}
          onBackdropClick={handleCancelPendingImport}
          onCancel={handleCancelPendingImport}
          onConfirmSave={handleConfirmPendingImport}
        />
      )}

      <PayrollUploadModal
        user={user}
        open={showUploadModal}
        isUploading={isUploading}
        uploadFactory={uploadFactory}
        uploadMonth={uploadMonth}
        factoriesForUpload={factoriesForUpload}
        onClose={() => setShowUploadModal(false)}
        onFactoryChange={setUploadFactory}
        onMonthChange={setUploadMonth}
        onFileChange={setUploadFile}
        onSubmit={handleUploadSubmit}
      />

      {showWorkerDocumentsId && (
        <WorkerDocumentsModal workerId={showWorkerDocumentsId} onClose={() => setShowWorkerDocumentsId(null)} />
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
