import type { jsPDF } from 'jspdf';

const VFS_NAME = 'NotoSans-Regular.ttf';

/** jsPDF font family name after `applyPdfUtf8Fonts` (use for doc.setFont / autoTable). */
export const PDF_UTF8_FONT_FAMILY = 'NotoSans';
const FAMILY = PDF_UTF8_FONT_FAMILY;

let cachedBase64: string | null = null;
let loadPromise: Promise<string> | null = null;

function fontUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return `${prefix}fonts/${VFS_NAME}`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunk = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    const sub = bytes.subarray(i, Math.min(i + chunk, bytes.length));
    binary += String.fromCharCode.apply(null, sub as unknown as number[]);
  }
  return btoa(binary);
}

/**
 * Embeds Noto Sans (Latin Extended + Cyrillic) so Czech/Ukrainian text renders correctly in jsPDF.
 * Call once per document before doc.text / autoTable.
 */
export async function applyPdfUtf8Fonts(doc: jsPDF): Promise<void> {
  if ((doc as unknown as { __utf8FontsApplied?: boolean }).__utf8FontsApplied) {
    doc.setFont(FAMILY, 'normal');
    return;
  }

  if (!loadPromise) {
    loadPromise = (async () => {
      if (cachedBase64) return cachedBase64;
      const res = await fetch(fontUrl());
      if (!res.ok) throw new Error(`Не вдалося завантажити шрифт PDF: ${fontUrl()}`);
      const buf = await res.arrayBuffer();
      cachedBase64 = arrayBufferToBase64(buf);
      return cachedBase64;
    })();
  }

  const base64 = await loadPromise;
  doc.addFileToVFS(VFS_NAME, base64);
  doc.addFont(VFS_NAME, FAMILY, 'normal');
  doc.addFont(VFS_NAME, FAMILY, 'bold');
  (doc as unknown as { __utf8FontsApplied?: boolean }).__utf8FontsApplied = true;
  doc.setFont(FAMILY, 'normal');
}

/** Default styles for jspdf-autotable (body + header). */
export const pdfUtf8TableStyles = {
  font: FAMILY,
  fontStyle: 'normal' as const,
  fontSize: 9,
};

export const pdfUtf8HeadStyles = {
  font: FAMILY,
  fontStyle: 'bold' as const,
  fontSize: 10,
};
