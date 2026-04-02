import jsPDF from 'jspdf';
import 'jspdf-autotable';
import QRCode from 'qrcode';
import { Payroll, User, PayrollCoefficient } from '../types';
import { calculatePayroll } from './payrollUtils';
import { applyPdfUtf8Fonts, PDF_UTF8_FONT_FAMILY, pdfUtf8HeadStyles, pdfUtf8TableStyles } from './jspdfUtf8Font';

export const generatePayrollPDF = async (
  payroll: Payroll, 
  worker: User | undefined,
  coefficients: PayrollCoefficient[]
) => {
  const doc = new jsPDF() as any;
  await applyPdfUtf8Fonts(doc);
  const calc = calculatePayroll(payroll, coefficients, worker);
  const month = payroll.month;
  const workerName = worker?.name || 'Worker';
  
  // Header
  doc.setFontSize(22);
  doc.setTextColor(40);
  doc.text('ВІДОМІСТЬ НАРАХУВАННЯ ЗАРПЛАТИ', 105, 20, { align: 'center' });
  
  doc.setFontSize(12);
  doc.setTextColor(100);
  doc.text(`Період: ${month}`, 105, 30, { align: 'center' });
  
  // Worker Info
  doc.autoTable({
    startY: 40,
    head: [['Дані працівника', 'Значення']],
    body: [
      ['ПІБ', workerName],
      ['Завод', worker?.factoryId || 'N/A'],
      ['Посада', worker?.position || 'N/A'],
      ['Ставка (CZK/год)', payroll.hourlyRate || 0],
    ],
    theme: 'striped',
    styles: { ...pdfUtf8TableStyles },
    headStyles: { ...pdfUtf8HeadStyles, fillColor: [41, 128, 185] },
  });

  // Earnings
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 10,
    head: [['Нарахування', 'Години', 'Сума (CZK)']],
    body: [
      ['Основна зарплата', payroll.workedHours || 0, calc.baseSalary || 0],
      ['Нічні зміни', payroll.nightHours || 0, calc.nightBonus || 0],
      ['Вихідні', payroll.weekendHours || 0, calc.weekendBonus || 0],
      ['Понаднормові', payroll.overtimeHours || 0, calc.overtimeBonus || 0],
      ['Бонуси / Премії', '-', (payroll.bonus || 0) + (payroll.premium || 0)],
      ['Компенсація житла', '-', payroll.housingCompensation || 0],
      ['ГРУБО (Gross)', '-', calc.grossPay || 0],
    ],
    theme: 'grid',
    styles: { ...pdfUtf8TableStyles },
    headStyles: { ...pdfUtf8HeadStyles, fillColor: [39, 174, 96] },
  });

  // Deductions
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 10,
    head: [['Відрахування', 'Сума (CZK)']],
    body: [
      ['Соціальне страхування', calc.socialInsurance || 0],
      ['Медичне страхування', calc.healthInsurance || 0],
      ['Податок (Tax)', calc.tax || 0],
      ['Аванси', payroll.advanceDeductions || 0],
      ['Житло', payroll.housingDeductions || 0],
      ['Штрафи / Інше', (payroll.penalty || 0) + (payroll.otherDeductions || 0)],
    ],
    theme: 'grid',
    styles: { ...pdfUtf8TableStyles },
    headStyles: { ...pdfUtf8HeadStyles, fillColor: [192, 57, 43] },
  });

  // Summary
  const finalY = doc.lastAutoTable.finalY + 15;
  doc.setFontSize(16);
  doc.setTextColor(0);
  doc.setFont(PDF_UTF8_FONT_FAMILY, 'normal');
  doc.text(`ДО ВИПЛАТИ (Net): ${calc.netPay} CZK`, 20, finalY);
  
  // QR Code for payment
  if (worker?.iban) {
    const spaydString = `SPD*1.0*ACC:${worker.iban}*AM:${calc.netPay.toFixed(2)}*CC:CZK*MSG:Vyplata ${month} ${workerName}`;
    const qrDataUrl = await QRCode.toDataURL(spaydString);
    doc.addImage(qrDataUrl, 'PNG', 150, finalY - 10, 40, 40);
    doc.setFontSize(8);
    doc.setFont(PDF_UTF8_FONT_FAMILY, 'normal');
    doc.text('QR-код для оплати', 170, finalY + 35, { align: 'center' });
  }

  doc.save(`Payroll_${month}_${workerName.replace(/\s+/g, '_')}.pdf`);
};
