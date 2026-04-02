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
  parseDebug?: {
    /** true якщо deterministic parse не дав тексту і ми йшли через OCR */
    usedOcr?: boolean;
    /** Примітки від детермінованого парсера */
    notes?: string[];
    /** Сніпет витягнутого OCR transcript (щоб швидко дебажити промпти) */
    transcriptSnippet?: string;
    /** Сніпет тексту з deterministic parse (якщо був) */
    parsedTextSnippet?: string;
    meta?: Record<string, any>;
  };
};
