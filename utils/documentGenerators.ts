import { User, Payroll, WorkerGeneratedDocument } from '../types';

const COMPANY_DATA = {
  name: 'Agency ERP s.r.o.',
  ico: '12345678',
  address: 'Václavské náměstí 1, 110 00 Praha 1',
  contact: 'info@agencyerp.cz',
  dic: 'CZ12345678'
};

export const generateDocumentHtml = (
  type: WorkerGeneratedDocument['type'],
  worker: User,
  payrolls: Payroll[],
  periodData: { month?: string; year?: string; from?: string; to?: string },
  generatedBy: User | undefined
): { html: string; data: any } => {
  const today = new Date().toLocaleDateString('cs-CZ');
  const generatorName = generatedBy?.name || 'Systém';

  let html = '';
  let data = {};

  const baseStyles = `
    <style>
      body { font-family: 'Arial', sans-serif; color: #000; line-height: 1.3; font-size: 11px; margin: 0; padding: 0; background: #fff; }
      h1 { font-size: 18px; font-weight: bold; text-align: center; margin: 0 0 5px 0; text-transform: uppercase; letter-spacing: 1px; }
      h2 { font-size: 14px; font-weight: bold; text-align: center; margin: 0 0 15px 0; }
      h3 { font-size: 12px; font-weight: bold; margin: 10px 0 5px 0; }
      .text-center { text-align: center; }
      .text-right { text-align: right; }
      .font-bold { font-weight: bold; }
      .text-xs { font-size: 9px; }
      .mt-2 { margin-top: 8px; }
      .mt-4 { margin-top: 16px; }
      .mb-2 { margin-bottom: 8px; }
      .mb-4 { margin-bottom: 16px; }
      
      .official-header { border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
      .law-ref { font-size: 10px; text-align: center; margin-bottom: 15px; }
      
      .boxed-section { border: 1px solid #000; padding: 8px; margin-bottom: 15px; }
      .boxed-row { display: flex; border-bottom: 1px solid #ccc; padding: 4px 0; }
      .boxed-row:last-child { border-bottom: none; }
      .boxed-label { width: 40%; font-size: 10px; }
      .boxed-value { width: 60%; font-weight: bold; font-size: 11px; }
      
      .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
      
      table.official-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; border: 1px solid #000; }
      table.official-table th, table.official-table td { border: 1px solid #000; padding: 4px 6px; vertical-align: middle; }
      table.official-table th { font-weight: normal; font-size: 10px; background-color: #fff; text-align: left; }
      table.official-table td.num-col { width: 30px; text-align: center; font-weight: bold; border-right: 2px solid #000; }
      table.official-table td.value-col { font-weight: bold; text-align: right; }
      
      .footer-block { margin-top: 30px; border: 1px solid #000; padding: 10px; display: flex; justify-content: space-between; }
      .footer-col { width: 48%; }
      .signature-line { border-bottom: 1px solid #000; height: 20px; margin-top: 10px; }
      .signature-label { font-size: 9px; text-align: center; margin-top: 2px; }
      
      .period-box { display: inline-block; border: 1px solid #000; padding: 2px 10px; font-weight: bold; margin-left: 10px; }
    </style>
  `;

  const renderHeader = (title: string, subtitle?: string, period?: string) => `
    <div class="official-header">
      <h1>${title}</h1>
      ${subtitle ? `<div class="law-ref">${subtitle}</div>` : ''}
      ${period ? `<div class="text-center mb-4">za období <span class="period-box">${period}</span></div>` : ''}
    </div>
    <div class="grid-2">
      <div class="boxed-section">
        <h3>Zaměstnavatel (Plátce daně)</h3>
        <div class="boxed-row"><div class="boxed-label">Název:</div><div class="boxed-value">${COMPANY_DATA.name}</div></div>
        <div class="boxed-row"><div class="boxed-label">IČO:</div><div class="boxed-value">${COMPANY_DATA.ico}</div></div>
        <div class="boxed-row"><div class="boxed-label">DIČ:</div><div class="boxed-value">${COMPANY_DATA.dic}</div></div>
        <div class="boxed-row"><div class="boxed-label">Sídlo:</div><div class="boxed-value">${COMPANY_DATA.address}</div></div>
      </div>
      <div class="boxed-section">
        <h3>Zaměstnanec (Poplatník)</h3>
        <div class="boxed-row"><div class="boxed-label">Jméno a příjmení:</div><div class="boxed-value">${worker.name}</div></div>
        <div class="boxed-row"><div class="boxed-label">Rodné číslo:</div><div class="boxed-value">${worker.rodneCislo || '---'}</div></div>
        <div class="boxed-row"><div class="boxed-label">Datum narození:</div><div class="boxed-value">${worker.dob || '---'}</div></div>
        <div class="boxed-row"><div class="boxed-label">Adresa bydliště:</div><div class="boxed-value">${worker.addressCZ || '---'}</div></div>
        <div class="boxed-row"><div class="boxed-label">Pozice:</div><div class="boxed-value">${worker.position || 'Zaměstnanec'}</div></div>
      </div>
    </div>
  `;

  const renderSignatures = () => `
    <div class="footer-block">
      <div class="footer-col">
        <div class="boxed-row"><div class="boxed-label">Vyhotovil:</div><div class="boxed-value">${generatorName}</div></div>
        <div class="boxed-row"><div class="boxed-label">Číslo telefonu:</div><div class="boxed-value">${COMPANY_DATA.contact}</div></div>
        <div class="boxed-row"><div class="boxed-label">Dne:</div><div class="boxed-value">${today}</div></div>
      </div>
      <div class="footer-col" style="display: flex; flex-direction: column; justify-content: flex-end;">
        <div class="signature-line"></div>
        <div class="signature-label">Podpis plátce daně / razítko</div>
      </div>
    </div>
  `;

  switch (type) {
    case 'VYPLATNI_PASKA': {
      const targetMonth = periodData.month || new Date().toISOString().slice(0, 7);
      const payroll = payrolls.find(p => p.workerId === worker.id && p.month === targetMonth);
      
      data = {
        month: targetMonth,
        gross: payroll?.grossPay || 0,
        net: payroll?.netPay || 0,
        hours: payroll?.workedHours || 0
      };

      html = `
        ${baseStyles}
        ${renderHeader(`Výplatní páska`, undefined, targetMonth)}
        
        <table class="official-table">
          <thead>
            <tr>
              <th>Položka</th>
              <th class="text-right">Hodiny / Dny</th>
              <th class="text-right">Sazba (CZK)</th>
              <th class="text-right">Částka (CZK)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Základní mzda</td>
              <td class="text-right">${payroll?.workedHours || 0}</td>
              <td class="text-right">${payroll?.hourlyRate || worker.hourlyRate || 0}</td>
              <td class="value-col">${(payroll?.baseSalary || 0).toFixed(2)}</td>
            </tr>
            ${payroll?.bonus ? `<tr><td>Bonusy</td><td></td><td></td><td class="value-col">${payroll.bonus.toFixed(2)}</td></tr>` : ''}
            ${payroll?.premium ? `<tr><td>Prémie</td><td></td><td></td><td class="value-col">${payroll.premium.toFixed(2)}</td></tr>` : ''}
            <tr style="background-color: #f3f4f6;">
              <td colspan="3"><strong>Hrubá mzda celkem</strong></td>
              <td class="value-col">${(payroll?.grossPay || 0).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <table class="official-table">
          <tbody>
            <tr>
              <td>Sociální pojištění</td>
              <td class="value-col">-${(payroll?.socialInsurance || 0).toFixed(2)}</td>
            </tr>
            <tr>
              <td>Zdravotní pojištění</td>
              <td class="value-col">-${(payroll?.healthInsurance || 0).toFixed(2)}</td>
            </tr>
            <tr>
              <td>Záloha na daň</td>
              <td class="value-col">-${(payroll?.tax || 0).toFixed(2)}</td>
            </tr>
            ${payroll?.advanceDeductions ? `<tr><td>Zálohy</td><td class="value-col">-${payroll.advanceDeductions.toFixed(2)}</td></tr>` : ''}
            ${payroll?.housingDeductions ? `<tr><td>Srážka za ubytování</td><td class="value-col">-${payroll.housingDeductions.toFixed(2)}</td></tr>` : ''}
            <tr style="background-color: #f3f4f6;">
              <td><strong>Čistá mzda k výplatě</strong></td>
              <td class="value-col">${(payroll?.netPay || 0).toFixed(2)} CZK</td>
            </tr>
          </tbody>
        </table>
        
        ${renderSignatures()}
      `;
      break;
    }

    case 'POTVRZENI_PRIJEM': {
      const year = periodData.year || new Date().getFullYear().toString();
      const yearPayrolls = payrolls.filter(p => p.workerId === worker.id && p.month.startsWith(year));
      const totalGross = yearPayrolls.reduce((sum, p) => sum + (p.grossPay || 0), 0);
      const totalNet = yearPayrolls.reduce((sum, p) => sum + (p.netPay || 0), 0);
      const avgNet = yearPayrolls.length > 0 ? totalNet / yearPayrolls.length : 0;

      data = { year, totalGross, totalNet, avgNet };

      html = `
        ${baseStyles}
        ${renderHeader('POTVRZENÍ O VÝŠI PŘÍJMU', 'pro účely posouzení nároku na dávky státní sociální podpory')}
        
        <div class="mt-4 mb-4">
          <p>Zaměstnavatel tímto potvrzuje, že výše uvedený zaměstnanec dosáhl v období <strong>${periodData.from || `${year}-01`}</strong> až <strong>${periodData.to || `${year}-12`}</strong> následujících příjmů ze závislé činnosti:</p>
        </div>

        <table class="official-table">
          <thead>
            <tr>
              <th>Měsíc</th>
              <th class="text-right">Hrubý příjem (CZK)</th>
              <th class="text-right">Čistý příjem (CZK)</th>
            </tr>
          </thead>
          <tbody>
            ${yearPayrolls.map(p => `
              <tr>
                <td>${p.month}</td>
                <td class="value-col">${(p.grossPay || 0).toFixed(2)}</td>
                <td class="value-col">${(p.netPay || 0).toFixed(2)}</td>
              </tr>
            `).join('')}
            <tr style="background-color: #f3f4f6;">
              <td><strong>Celkem za období</strong></td>
              <td class="value-col">${totalGross.toFixed(2)}</td>
              <td class="value-col">${totalNet.toFixed(2)}</td>
            </tr>
            <tr style="background-color: #f3f4f6;">
              <td><strong>Průměrný měsíční čistý příjem</strong></td>
              <td></td>
              <td class="value-col">${avgNet.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <div class="mt-4">
          <p>Potvrzení se vydává na žádost zaměstnance pro účely doložení příjmů.</p>
        </div>

        ${renderSignatures()}
      `;
      break;
    }

    case 'POTVRZENI_ZDANITELNE_PRIJMY': {
      const year = periodData.year || new Date().getFullYear().toString();
      const yearPayrolls = payrolls.filter(p => p.workerId === worker.id && p.month.startsWith(year));
      const totalGross = yearPayrolls.reduce((sum, p) => sum + (p.grossPay || 0), 0);
      const totalTax = yearPayrolls.reduce((sum, p) => sum + (p.tax || 0), 0);
      const totalHealth = yearPayrolls.reduce((sum, p) => sum + (p.healthInsurance || 0), 0);
      const totalSocial = yearPayrolls.reduce((sum, p) => sum + (p.socialInsurance || 0), 0);

      data = { year, totalGross, totalTax };

      html = `
        ${baseStyles}
        ${renderHeader(
          'POTVRZENÍ', 
          'o zdanitelných příjmech ze závislé činnosti,<br>sražených zálohách na daň z těchto příjmů a daňovém zvýhodnění<br>podle zákona č. 586/1992 Sb., o daních z příjmů, ve znění pozdějších předpisů',
          year
        )}
        
        <table class="official-table">
          <tbody>
            <tr>
              <td class="num-col">1.</td>
              <td>Úhrn zúčtovaných příjmů ze závislé činnosti zdanitelných v ČR</td>
              <td class="value-col">${totalGross.toFixed(2)}</td>
            </tr>
            <tr>
              <td class="num-col">2.</td>
              <td>Z ř. 1 příjmy vyplacené nebo obdržené do 31. ledna následujícího roku</td>
              <td class="value-col">${totalGross.toFixed(2)}</td>
            </tr>
            <tr>
              <td class="num-col">3.</td>
              <td>Zúčtováno v měsících (číselné označení)</td>
              <td class="value-col">1-12</td>
            </tr>
            <tr>
              <td class="num-col">4.</td>
              <td>Doplatky příjmů podle § 5 odst. 4 zákona zúčtovaných v minulých zdaňovacích obdobích</td>
              <td class="value-col">0.00</td>
            </tr>
            <tr>
              <td class="num-col">5.</td>
              <td>Základ daně (ř. 2 + ř. 4)</td>
              <td class="value-col">${totalGross.toFixed(2)}</td>
            </tr>
            <tr>
              <td class="num-col">6.</td>
              <td>Skutečně sražená záloha na daň z příjmů uvedených na ř. 2</td>
              <td class="value-col">${totalTax.toFixed(2)}</td>
            </tr>
            <tr>
              <td class="num-col">7.</td>
              <td>Skutečně sražená záloha na daň z příjmů uvedených na ř. 4</td>
              <td class="value-col">0.00</td>
            </tr>
            <tr>
              <td class="num-col">8.</td>
              <td>Záloha na daň z příjmů celkem (ř. 6 + ř. 7)</td>
              <td class="value-col">${totalTax.toFixed(2)}</td>
            </tr>
            <tr>
              <td class="num-col">9.</td>
              <td>Úhrn vyplacených měsíčních daňových bonusů</td>
              <td class="value-col">0.00</td>
            </tr>
            <tr>
              <td class="num-col">10.</td>
              <td>Příspěvek zaměstnavatele na daňově podporované produkty na stáří</td>
              <td class="value-col">0.00</td>
            </tr>
            <tr>
              <td class="num-col">14.</td>
              <td>Úhrn pojistného podle § 38j odst. 10 zákona, které je povinen platit daňový nerezident ČR</td>
              <td class="value-col">${(totalHealth + totalSocial).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        ${renderSignatures()}
      `;
      break;
    }

    case 'ELDP_NAHLED':
    case 'ELDP_ROCNI':
    case 'ELDP_VYSTUPNI': {
      const year = periodData.year || new Date().getFullYear().toString();
      const yearPayrolls = payrolls.filter(p => p.workerId === worker.id && p.month.startsWith(year));
      const totalGross = yearPayrolls.reduce((sum, p) => sum + (p.grossPay || 0), 0);
      const days = 365; // Simplified

      data = { year, totalGross };

      html = `
        ${baseStyles}
        ${renderHeader(
          'EVIDENČNÍ LIST DŮCHODOVÉHO POJIŠTĚNÍ', 
          type === 'ELDP_NAHLED' ? '(Náhled)' : type === 'ELDP_VYSTUPNI' ? '(Výstupní)' : '(Roční)',
          year
        )}
        
        <div class="boxed-section">
          <h3>Průběh pojištění v daném roce</h3>
          <table class="official-table">
            <thead>
              <tr>
                <th>Rok</th>
                <th>Dny pojištění</th>
                <th>Vyměřovací základ (CZK)</th>
                <th>Doba odečtená (dny)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="text-center">${year}</td>
                <td class="text-center">${days}</td>
                <td class="value-col">${totalGross.toFixed(2)}</td>
                <td class="text-center">0</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mt-4">
          <p>Tento dokument slouží jako ${type === 'ELDP_NAHLED' ? 'náhled' : 'oficiální výpis'} pro účely důchodového pojištění.</p>
        </div>

        ${renderSignatures()}
      `;
      break;
    }

    case 'POTVRZENI_ZAMESTNANI': {
      data = { start: worker.joinedAt, end: worker.terminationDate || worker.leaveDate };

      html = `
        ${baseStyles}
        ${renderHeader('POTVRZENÍ O ZAMĚSTNÁNÍ', '(Zápočtový list)')}
        
        <div class="mt-4 mb-4">
          <p>podle § 313 zákona č. 262/2006 Sb., zákoník práce, ve znění pozdějších předpisů.</p>
        </div>

        <div class="boxed-section">
          <h3>Údaje o zaměstnání</h3>
          <div class="boxed-row"><div class="boxed-label">Pracovní poměr trval od:</div><div class="boxed-value">${worker.joinedAt || '---'}</div></div>
          <div class="boxed-row"><div class="boxed-label">Pracovní poměr trval do:</div><div class="boxed-value">${worker.terminationDate || worker.leaveDate || '---'}</div></div>
          <div class="boxed-row"><div class="boxed-label">Druh pracovního poměru:</div><div class="boxed-value">${worker.paymentModel === 'AGENCY' ? 'Agenturní zaměstnávání' : 'Hlavní pracovní poměr'}</div></div>
          <div class="boxed-row"><div class="boxed-label">Zastávaná funkce:</div><div class="boxed-value">${worker.position || 'Zaměstnanec'}</div></div>
        </div>

        <div class="boxed-section">
          <h3>Srážky ze mzdy</h3>
          <p class="text-xs mt-2">Zda jsou ze mzdy prováděny srážky, v čí prospěch, jak vysoká je pohledávka, pro kterou mají být srážky dále prováděny, jaká je výše dosud provedených srážek a jaké je pořadí pohledávky:</p>
          <div class="boxed-row mt-2"><div class="boxed-label">Srážky ze mzdy:</div><div class="boxed-value">NEJSOU PROVÁDĚNY</div></div>
        </div>

        <div class="boxed-section">
          <h3>Započitatelná doba</h3>
          <p class="text-xs mt-2">Doba zaměstnání se plně započítává pro účely nemocenského a důchodového pojištění.</p>
        </div>

        ${renderSignatures()}
      `;
      break;
    }
    
    default:
      html = `<div style="font-family: sans-serif; padding: 20px;"><h1>Dokument</h1><p>Typ dokumentu není podporován pro automatickou generaci HTML.</p></div>`;
  }

  return { html, data };
};
