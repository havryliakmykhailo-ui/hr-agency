import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { withTimeout } from '../timeout';

export const POTVRZENI_PRIJMY_CONFIG = {
  templateUrl: '/templates/potvrzeni_prijmy.pdf',
  fontUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/fonts/Roboto/Roboto-Regular.ttf', // Roboto Regular
  fontBoldUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/fonts/Roboto/Roboto-Medium.ttf', // Roboto Bold
  fields: {
    year: { page: 0, x: 420, y: 710, size: 12, bold: true, maxWidth: 50 },
    employer_name: { page: 0, x: 180, y: 685, size: 10, maxWidth: 250 },
    employer_ico: { page: 0, x: 450, y: 685, size: 10, maxWidth: 100 },
    employer_address: { page: 0, x: 180, y: 665, size: 10, maxWidth: 350 },
    employee_full_name: { page: 0, x: 180, y: 645, size: 10, maxWidth: 250 },
    employee_birth_number_or_date: { page: 0, x: 450, y: 645, size: 10, maxWidth: 100 },
    employee_address: { page: 0, x: 180, y: 625, size: 10, maxWidth: 350 },
    
    // Rows 1-14 (y coordinates are approximate and need adjustment)
    row_1: { page: 0, x: 450, y: 580, size: 10, align: 'right', maxWidth: 100 },
    row_2: { page: 0, x: 450, y: 560, size: 10, align: 'right', maxWidth: 100 },
    row_3: { page: 0, x: 450, y: 540, size: 10, align: 'right', maxWidth: 100 },
    row_4: { page: 0, x: 450, y: 520, size: 10, align: 'right', maxWidth: 100 },
    row_5: { page: 0, x: 450, y: 500, size: 10, align: 'right', maxWidth: 100 },
    row_6: { page: 0, x: 450, y: 480, size: 10, align: 'right', maxWidth: 100 },
    row_7: { page: 0, x: 450, y: 460, size: 10, align: 'right', maxWidth: 100 },
    row_8: { page: 0, x: 450, y: 440, size: 10, align: 'right', maxWidth: 100 },
    row_9: { page: 0, x: 450, y: 420, size: 10, align: 'right', maxWidth: 100 },
    row_10: { page: 0, x: 450, y: 400, size: 10, align: 'right', maxWidth: 100 },
    row_11: { page: 0, x: 450, y: 380, size: 10, align: 'right', maxWidth: 100 },
    row_12: { page: 0, x: 450, y: 360, size: 10, align: 'right', maxWidth: 100 },
    row_13: { page: 0, x: 450, y: 340, size: 10, align: 'right', maxWidth: 100 },
    row_14: { page: 0, x: 450, y: 320, size: 10, align: 'right', maxWidth: 100 },
    
    prepared_by: { page: 0, x: 400, y: 150, size: 10, maxWidth: 150 },
    phone: { page: 0, x: 400, y: 130, size: 10, maxWidth: 150 },
    issue_date: { page: 0, x: 400, y: 110, size: 10, maxWidth: 150 },
  }
};

export const formatCurrency = (value: number) => {
  return value.toFixed(2);
};

export async function generatePotvrzeniPrijmyPdf(data: any): Promise<Blob> {
  try {
    console.log('Fetching template from:', POTVRZENI_PRIJMY_CONFIG.templateUrl);
    // Fetch template
    const templateBytes = await withTimeout(fetch(POTVRZENI_PRIJMY_CONFIG.templateUrl).then(res => {
      if (!res.ok) throw new Error(`Template not found: ${res.status} ${res.statusText}`);
      const contentType = res.headers.get('content-type');
      if (contentType && !contentType.includes('pdf')) {
        throw new Error(`Template is not a PDF. Content-Type: ${contentType}`);
      }
      return res.arrayBuffer();
    }), 10000, 'Template fetch timed out');
    console.log('Template fetched, size:', templateBytes.byteLength);
    
    let pdfDoc;
    try {
      pdfDoc = await withTimeout(PDFDocument.load(templateBytes), 10000, 'PDF load timed out');
    } catch (err: any) {
      console.error('Failed to load PDF template:', err);
      throw new Error(`Failed to parse PDF template. The file might be corrupted or unsupported. Try saving it as a standard PDF (e.g., Print to PDF) and upload again. Technical details: ${err.message}`);
    }
    
    // Handle fontkit import which might be an object with a default property in some bundlers
    const resolvedFontkit = (fontkit as any).default || fontkit;
    if (typeof resolvedFontkit.create !== 'function') {
      throw new Error('fontkit.create is not a function. Fontkit import might be broken.');
    }
    pdfDoc.registerFontkit(resolvedFontkit);

    console.log('Fetching fonts...');
    // Fetch fonts
    const fontBytes = await withTimeout(fetch(POTVRZENI_PRIJMY_CONFIG.fontUrl).then(res => {
      if (!res.ok) throw new Error(`Font not found: ${res.status} ${res.statusText}`);
      return res.arrayBuffer();
    }), 10000, 'Font fetch timed out');
    const fontBoldBytes = await withTimeout(fetch(POTVRZENI_PRIJMY_CONFIG.fontBoldUrl).then(res => {
      if (!res.ok) throw new Error(`Bold font not found: ${res.status} ${res.statusText}`);
      return res.arrayBuffer();
    }), 10000, 'Bold font fetch timed out');
    console.log('Fonts fetched, embedding...');
    
    const customFont = await withTimeout(pdfDoc.embedFont(fontBytes), 10000, 'Font embed timed out') as any;
    const customFontBold = await withTimeout(pdfDoc.embedFont(fontBoldBytes), 10000, 'Bold font embed timed out') as any;
    console.log('Fonts embedded successfully');

    let pages;
    try {
      pages = pdfDoc.getPages();
      if (!pages || pages.length === 0) {
        throw new Error('PDF has no pages');
      }
    } catch (err: any) {
      console.error('Failed to get PDF pages:', err);
      if (err.message && err.message.includes('Pages')) {
        throw new Error('The PDF template is corrupted or missing its Pages tree. Please try saving it as a standard PDF (e.g., Print to PDF) and upload again.');
      }
      throw err;
    }

    // Helper to draw text
    const drawField = (fieldKey: keyof typeof POTVRZENI_PRIJMY_CONFIG.fields, text: string) => {
      if (!text) return;
      const field = POTVRZENI_PRIJMY_CONFIG.fields[fieldKey] as any;
      if (!field) return;
      
      const page = pages[field.page];
      const font = field.bold ? customFontBold : customFont;
      
      let displayText = text.toString();
      if (field.maxWidth) {
        let textWidth = font.widthOfTextAtSize(displayText, field.size);
        if (textWidth > field.maxWidth) {
          // Truncate text
          while (textWidth > field.maxWidth && displayText.length > 0) {
            displayText = displayText.slice(0, -1);
            textWidth = font.widthOfTextAtSize(displayText + '...', field.size);
          }
          displayText += '...';
        }
      }

      let x = field.x;
      if (field.align === 'right') {
        const textWidth = font.widthOfTextAtSize(displayText, field.size);
        x = field.x - textWidth;
      }

      page.drawText(displayText, {
        x,
        y: field.y,
        size: field.size,
        font: font,
        color: rgb(0, 0, 0),
      });
    };

    // Fill data
    drawField('year', data.year);
    drawField('employer_name', data.employer_name);
    drawField('employer_ico', data.employer_ico);
    drawField('employer_address', data.employer_address);
    drawField('employee_full_name', data.employee_full_name);
    drawField('employee_birth_number_or_date', data.employee_birth_number_or_date);
    drawField('employee_address', data.employee_address);
    
    if (data.row_1 !== undefined) drawField('row_1', formatCurrency(data.row_1));
    if (data.row_2 !== undefined) drawField('row_2', formatCurrency(data.row_2));
    if (data.row_3 !== undefined) drawField('row_3', data.row_3.toString()); // Months 1-12
    if (data.row_4 !== undefined) drawField('row_4', formatCurrency(data.row_4));
    if (data.row_5 !== undefined) drawField('row_5', formatCurrency(data.row_5));
    if (data.row_6 !== undefined) drawField('row_6', formatCurrency(data.row_6));
    if (data.row_7 !== undefined) drawField('row_7', formatCurrency(data.row_7));
    if (data.row_8 !== undefined) drawField('row_8', formatCurrency(data.row_8));
    if (data.row_9 !== undefined) drawField('row_9', formatCurrency(data.row_9));
    if (data.row_10 !== undefined) drawField('row_10', formatCurrency(data.row_10));
    if (data.row_11 !== undefined) drawField('row_11', formatCurrency(data.row_11));
    if (data.row_12 !== undefined) drawField('row_12', formatCurrency(data.row_12));
    if (data.row_13 !== undefined) drawField('row_13', formatCurrency(data.row_13));
    if (data.row_14 !== undefined) drawField('row_14', formatCurrency(data.row_14));

    drawField('prepared_by', data.prepared_by);
    drawField('phone', data.phone);
    drawField('issue_date', data.issue_date);

    const pdfBytes = await pdfDoc.save();
    return new Blob([pdfBytes], { type: 'application/pdf' });
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
}
