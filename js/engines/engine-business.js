/**
 * Business & Accounting Suite (All 23 Jellykit Business Tools)
 * 10 Live PDF Generators (Invoice, Receipt, Quote, Bill, Expense Report, Packing Slip,
 * Timesheet Invoice, Purchase Order, Proforma Invoice, Credit Note) + 13 Finance/Marketing Calculators.
 */
(function () {
  const { esc, mountTextTransformTool } = window.KitUI;
  const SAFE = (s) => (window.sanitizeWinAnsi ? window.sanitizeWinAnsi(String(s || ''), false) : String(s || ''));

  const PDF_DOCS = new Set([
    'invoice-generator', 'receipt-generator', 'quote-generator', 'bill-generator',
    'expense-report', 'packing-slip', 'invoice-hours', 'purchase-order',
    'proforma-invoice', 'credit-note'
  ]);

  function mountBusinessTool(tool, container) {
    const id = tool.id;

    if (PDF_DOCS.has(id)) {
      const titles = {
        'invoice-generator': 'INVOICE', 'receipt-generator': 'PAYMENT RECEIPT', 'quote-generator': 'PRICE QUOTE',
        'bill-generator': 'CUSTOMER BILL', 'expense-report': 'EXPENSE REPORT', 'packing-slip': 'PACKING SLIP',
        'invoice-hours': 'TIMESHEET INVOICE', 'purchase-order': 'PURCHASE ORDER',
        'proforma-invoice': 'PROFORMA INVOICE', 'credit-note': 'CREDIT NOTE'
      };
      const defItems = id === 'invoice-hours'
        ? 'Frontend Architecture | 12 | 95\nWebAssembly Testing | 8 | 110'
        : 'PDFZen Pro License | 2 | 49\nCustom Theme Integration | 1 | 250\nSupport Retainer | 1 | 120';

      mountTextTransformTool(container, {
        inputLabel: 'Line Items (Item | Qty | Unit Price)',
        outputLabel: 'Compiled PDF Document Details',
        defaultInput: defItems,
        actionLabel: `Generate ${titles[id]} PDF`,
        outputFilename: `${id}.pdf`,
        live: true,
        controlsHtml: `
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-bold w-full">
            <label>From Business: <input id="k-bz-from" value="PDFZen Studio Inc." class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label>Bill To / Client: <input id="k-bz-to" value="Acme Corp" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label>Doc # / Date: <input id="k-bz-num" value="DOC-2026-001" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label>Tax (%) / Currency: <input id="k-bz-tax" type="number" value="18" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
          </div>`,
        transformFn: async (itemsRaw) => {
          const from = SAFE(document.getElementById('k-bz-from')?.value || 'Sender');
          const to = SAFE(document.getElementById('k-bz-to')?.value || 'Client');
          const num = SAFE(document.getElementById('k-bz-num')?.value || 'DOC-001');
          const taxPct = parseFloat(document.getElementById('k-bz-tax')?.value || '0') || 0;

          const items = itemsRaw.split('\n').filter(Boolean).map(line => {
            const [name='Item', qty='1', rate='0'] = line.split('|').map(s => s.trim());
            const q = parseFloat(qty) || 1, r = parseFloat(rate) || 0;
            return { name: SAFE(name), q, r, total: q * r };
          });
          const sub = items.reduce((s, x) => s + x.total, 0);
          const taxAmt = id === 'packing-slip' ? 0 : (sub * taxPct) / 100;
          const grand = sub + taxAmt;

          const doc = await PDFLib.PDFDocument.create();
          const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
          const bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
          const pg = doc.addPage([595.28, 841.89]);
          pg.drawRectangle({ x: 0, y: 760, width: 595.28, height: 82, color: PDFLib.rgb(0.06, 0.06, 0.08) });
          pg.drawText(SAFE(titles[id]), { x: 40, y: 794, size: 22, font: bold, color: PDFLib.rgb(1, 1, 1) });
          pg.drawText(SAFE(`No: ${num} | Date: ${new Date().toISOString().slice(0, 10)}`), { x: 350, y: 798, size: 10, font, color: PDFLib.rgb(0.85, 0.15, 0.2) });
          pg.drawText(SAFE(`From: ${from}`), { x: 40, y: 725, size: 11, font: bold });
          pg.drawText(SAFE(`To: ${to}`), { x: 320, y: 725, size: 11, font: bold });

          let y = 675;
          pg.drawText('DESCRIPTION', { x: 40, y, size: 9, font: bold });
          pg.drawText('QTY', { x: 340, y, size: 9, font: bold });
          if (id !== 'packing-slip') {
            pg.drawText('RATE', { x: 410, y, size: 9, font: bold });
            pg.drawText('TOTAL', { x: 490, y, size: 9, font: bold });
          }
          y -= 20;
          items.forEach(it => {
            pg.drawText(it.name.slice(0, 42), { x: 40, y, size: 10, font });
            pg.drawText(String(it.q), { x: 340, y, size: 10, font });
            if (id !== 'packing-slip') {
              pg.drawText(`$${it.r.toFixed(2)}`, { x: 410, y, size: 10, font });
              pg.drawText(`$${it.total.toFixed(2)}`, { x: 490, y, size: 10, font });
            }
            y -= 18;
          });

          if (id !== 'packing-slip') {
            y -= 16;
            pg.drawText(`Subtotal: $${sub.toFixed(2)}`, { x: 400, y, size: 10, font });
            pg.drawText(`Tax (${taxPct}%): $${taxAmt.toFixed(2)}`, { x: 400, y: y - 16, size: 10, font });
            pg.drawText(`GRAND TOTAL: $${grand.toFixed(2)}`, { x: 400, y: y - 38, size: 13, font: bold, color: PDFLib.rgb(0.84, 0.1, 0.13) });
          }

          const bytes = await doc.save();
          const blob = new Blob([bytes], { type: 'application/pdf' });
          return {
            text: `${titles[id]} #${num}\nFrom: ${from} -> To: ${to}\nItems: ${items.length}\nSubtotal: $${sub.toFixed(2)} | Tax: $${taxAmt.toFixed(2)} | Total: $${grand.toFixed(2)}\nPDF Compiled: ${bytes.length.toLocaleString()} bytes`,
            blob,
            filename: `${id}_${num.replace(/\W+/g, '_')}.pdf`
          };
        }
      });
      return;
    }

    const DEFAULTS = {
      'profit-margin': '45, 100',
      'markup-calculator': '60, 40',
      'break-even-calculator': '25000, 15, 45',
      'revenue-calculator': '10000, 12, 12',
      'commission-calculator': '85000, 8, 2500',
      'salary-calculator': '45, 40',
      'roi-calculator': '5000, 8750, 2',
      'roas-calculator': '2500, 11250',
      'conversion-rate': '340, 12500',
      'ctr-calculator': '820, 40000',
      'cpm-calculator': '650, 125000',
      'cpc-calculator': '1200, 950',
      'freelance-rate-calculator': '90000, 12000, 25'
    };

    mountTextTransformTool(container, {
      inputLabel: 'Business Inputs (comma separated numbers)',
      outputLabel: 'Financial Metrics Breakdown',
      defaultInput: DEFAULTS[id] || '100, 200',
      actionLabel: `Compute ${tool.name}`,
      outputFilename: `${id}.txt`,
      transformFn: async (txt) => {
        const nums = txt.split(/[\s,;]+/).map(Number).filter(n => Number.isFinite(n));
        switch (id) {
          case 'profit-margin': { const [cost=45, price=100] = nums; const prof = price - cost; return `Gross Profit: $${prof.toFixed(2)}\nGross Margin: ${((prof / price) * 100).toFixed(2)}%\nMarkup: ${((prof / cost) * 100).toFixed(2)}%`; }
          case 'markup-calculator': { const [cost=60, pct=40] = nums; const price = cost * (1 + pct / 100); return `Selling Price: $${price.toFixed(2)}\nProfit: $${(price - cost).toFixed(2)}\nMargin: ${(((price - cost) / price) * 100).toFixed(2)}%`; }
          case 'break-even-calculator': { const [fixed=25000, varC=15, price=45] = nums; const units = Math.ceil(fixed / Math.max(0.01, price - varC)); return `Break-Even Units: ${units.toLocaleString()}\nBreak-Even Revenue: $${(units * price).toFixed(2)}`; }
          case 'revenue-calculator': { const [cur=10000, gPct=12, mos=12] = nums; const proj = cur * Math.pow(1 + gPct / 100, mos); return `Current Monthly: $${cur.toFixed(2)}\nProjected after ${mos} mo (@${gPct}%): $${proj.toFixed(2)}`; }
          case 'commission-calculator': { const [sales=85000, rate=8, base=2500] = nums; const comm = (sales * rate) / 100; return `Commission: $${comm.toFixed(2)}\nTotal Pay: $${(base + comm).toFixed(2)}`; }
          case 'salary-calculator': { const [hr=45, hrsWk=40] = nums; const wk = hr * hrsWk; return `Hourly: $${hr.toFixed(2)}\nWeekly: $${wk.toFixed(2)}\nMonthly (~4.33w): $${(wk * 4.3333).toFixed(2)}\nAnnual (52w): $${(wk * 52).toFixed(2)}`; }
          case 'roi-calculator': { const [inv=5000, ret=8750, yrs=2] = nums; const net = ret - inv; return `Net Profit: $${net.toFixed(2)}\nTotal ROI: ${((net / inv) * 100).toFixed(2)}%\nAnnualized ROI: ${((Math.pow(ret / inv, 1 / yrs) - 1) * 100).toFixed(2)}%`; }
          case 'roas-calculator': { const [spend=2500, rev=11250] = nums; return `ROAS: ${(rev / spend).toFixed(2)}x (${((rev / spend) * 100).toFixed(0)}%)\nNet Above Ad Spend: $${(rev - spend).toFixed(2)}`; }
          case 'conversion-rate': { const [conv=340, vis=12500] = nums; return `Conversion Rate: ${((conv / vis) * 100).toFixed(3)}%`; }
          case 'ctr-calculator': { const [clk=820, imp=40000] = nums; return `Click-Through Rate (CTR): ${((clk / imp) * 100).toFixed(3)}%`; }
          case 'cpm-calculator': { const [spend=650, imp=125000] = nums; return `CPM (Cost per 1,000 impressions): $${((spend / imp) * 1000).toFixed(2)}`; }
          case 'cpc-calculator': { const [spend=1200, clk=950] = nums; return `CPC (Cost per Click): $${(spend / clk).toFixed(3)}`; }
          case 'freelance-rate-calculator': {
            const [goal=90000, exp=12000, tax=25] = nums;
            const grossNeeded = (goal + exp) / (1 - tax / 100);
            return `Target Gross Billing: $${grossNeeded.toFixed(2)}/yr\nHourly Rate (1500 billable hrs): $${(grossNeeded / 1500).toFixed(2)}/hr\nDay Rate (8 hrs): $${((grossNeeded / 1500) * 8).toFixed(2)}/day`;
          }
          default: return 'OK';
        }
      }
    });
  }

  window.KitBusinessEngine = { mount: mountBusinessTool };
})();
