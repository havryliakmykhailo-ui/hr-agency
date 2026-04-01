import type { PayrollLine } from '../../../types';

export type PayrollImportDraftState = {
  factoryId: string;
  month: string;
  fileName: string;
  factoryName: string;
  lines: Omit<PayrollLine, 'id' | 'batchId'>[];
  parsedMatches: Array<{
    parsedName: string;
    parsedPersonalNumber?: string | null;
    workerName?: string;
    confidence?: number;
  }>;
};
