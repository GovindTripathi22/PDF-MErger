/**
 * Business & Accounting Suite (23 PDFZen Business Tools)
 * 10 Live PDF Generators with Crisp Live HTML Document Previews + Multi-Page Pagination
 * (Invoice, Receipt, Quote, Bill, Expense Report, Packing Slip, Timesheet Invoice, Purchase Order,
 * Proforma Invoice, Credit Note) + 13 Division-Safe Finance/Marketing Calculators.
 */
(function () {
  const { esc, mountTextTransformTool } = window.KitUI;
  const SAFE = (s) => (window.sanitizeWinAnsi ? window.sanitizeWinAnsi(String(s || ''), false) : String(s || ''));

  const PDF_DOCS = new Set([
    'invoice-generator', 'receipt-generator', 'quote-generator', 'bill-generator',
    'expense-report', 'packing-slip', 'invoice-hours', 'purchase-order',
    'proforma-invoice', 'credit-note'
  ]);

  function parseNumericFields(raw, labels) {
    const parts = String(raw ?? '').split(',').map(s => s.trim());
    if (parts.length !== labels.length) {
      throw new Error(`Expected ${labels.length} comma-separated values (${labels.join(', ')}), got ${parts.filter(Boolean).length}.`);
    }
    return parts.map((field, idx) => {
      if (!field) throw new Error(`${labels[idx]} (value ${idx + 1}) is required.`);
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(field)) {
        throw new Error(`${labels[idx]} (value ${idx + 1}) must be a valid finite number (got "${field}").`);
      }
      const n = Number(field);
      if (!Number.isFinite(n)) throw new Error(`${labels[idx]} (value ${idx + 1}) is out of range.`);
      return n;
    });
  }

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
        outputLabel: 'Compiled PDF & Live Document Preview',
        defaultInput: defItems,
        actionLabel: `Generate ${titles[id]} PDF`,
        outputFilename: `${id}.pdf`,
        live: true,
        controlsHtml: `
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs font-bold w-full">
            <label for="k-bz-from">From Business: <input id="k-bz-from" value="PDFZen Studio Inc." class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label for="k-bz-to">Bill To / Client: <input id="k-bz-to" value="Acme Corp" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label for="k-bz-num">Doc # / Ref: <input id="k-bz-num" value="DOC-2026-001" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label for="k-bz-date">Date: <input id="k-bz-date" type="date" value="${(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })()}" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label for="k-bz-tax">Tax (%): <input id="k-bz-tax" type="number" min="0" max="100" step="0.5" value="18" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label for="k-bz-cur">Currency: <select id="k-bz-cur" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="$">$ USD</option><option value="€">€ EUR</option><option value="£">£ GBP</option><option value="₹">₹ INR</option></select></label>
          </div>`,
        transformFn: async (itemsRaw) => {
          const fromRaw = (document.getElementById('k-bz-from')?.value || '').trim();
          const toRaw = (document.getElementById('k-bz-to')?.value || '').trim();
          const numRaw = (document.getElementById('k-bz-num')?.value || '').trim();
          if (!fromRaw) throw new Error('From Business name is required.');
          if (!toRaw) throw new Error('Bill To / Client name is required.');
          if (!numRaw) throw new Error('Document reference number (Doc #) is required.');
          const taxRaw = String(document.getElementById('k-bz-tax')?.value ?? '').trim();
          const taxPct = taxRaw === '' ? NaN : Number(taxRaw);
          if (!Number.isFinite(taxPct) || taxPct < 0 || taxPct > 100) {
            throw new Error('Tax percentage must be a valid number between 0 and 100.');
          }
          const curSym = document.getElementById('k-bz-cur')?.value || '$';
          const curPdf = curSym === '₹' ? 'Rs.' : curSym;
          const now = new Date();
          const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
          const dateStr = (document.getElementById('k-bz-date')?.value || localToday).trim();

          const rawLines = String(itemsRaw || '').split('\n').map(l => l.trim()).filter(Boolean);
          if (!rawLines.length) throw new Error('Enter at least one line item in the format: Description | Quantity | Rate.');
          const items = rawLines.map((line, idx) => {
            const rowNum = idx + 1;
            const parts = line.split('|').map(s => s.trim());
            const name = parts[0] || '';
            const qtyStr = parts[1] ?? '';
            const rateStr = parts[2] ?? '';
            if (!name) throw new Error(`Row ${rowNum}: Item description is required.`);
            if (!qtyStr || !Number.isFinite(Number(qtyStr)) || Number(qtyStr) < 0) {
              throw new Error(`Row ${rowNum}: Invalid quantity "${qtyStr}". Enter a non-negative number.`);
            }
            const q = Number(qtyStr);
            let r = 0;
            if (id !== 'packing-slip') {
              if (!rateStr || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(rateStr) || !Number.isFinite(Number(rateStr))) {
                throw new Error(`Row ${rowNum}: Invalid rate "${rateStr}". Enter a valid number.`);
              }
              r = Number(rateStr);
              if (id !== 'credit-note' && r < 0) {
                throw new Error(`Row ${rowNum}: Rate cannot be negative on ${titles[id]}. Use Credit Note for negative adjustments.`);
              }
            }
            const totalCents = Math.round(q * r * 100);
            return { rawName: name, name: SAFE(name), q, r, total: totalCents / 100, totalCents };
          });
          const subCents = items.reduce((s, x) => s + x.totalCents, 0);
          const taxCents = id === 'packing-slip' ? 0 : Math.round((subCents * taxPct) / 100);
          const sub = subCents / 100;
          const taxAmt = taxCents / 100;
          const grand = (subCents + taxCents) / 100;

          // Build clean multi-page PDF with dynamic line wrapping and repeated headers
          const doc = await PDFLib.PDFDocument.create();
          const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
          const bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);

          const wrapPdfText = (text, maxW, size = 10) => {
            const words = String(text || '').split(/\s+/).filter(Boolean);
            if (!words.length) return [''];
            const lines = [];
            let cur = '';
            for (const w of words) {
              const cand = cur ? `${cur} ${w}` : w;
              if (font.widthOfTextAtSize(cand, size) <= maxW) {
                cur = cand;
              } else {
                if (cur) lines.push(cur);
                if (font.widthOfTextAtSize(w, size) <= maxW) {
                  cur = w;
                } else {
                  let chunk = '';
                  for (const ch of w) {
                    if (font.widthOfTextAtSize(chunk + ch, size) > maxW && chunk) {
                      lines.push(chunk);
                      chunk = ch;
                    } else chunk += ch;
                  }
                  cur = chunk;
                }
              }
            }
            if (cur) lines.push(cur);
            return lines;
          };

          const drawHeader = (pg, pageIdx) => {
            pg.drawRectangle({ x: 0, y: 760, width: 595.28, height: 82, color: PDFLib.rgb(0.06, 0.06, 0.08) });
            pg.drawText(SAFE(titles[id]), { x: 40, y: 794, size: 22, font: bold, color: PDFLib.rgb(1, 1, 1) });
            pg.drawText(SAFE(`No: ${numRaw} | Date: ${dateStr}${pageIdx > 0 ? ` (p.${pageIdx + 1})` : ''}`), { x: 330, y: 798, size: 10, font, color: PDFLib.rgb(0.95, 0.25, 0.3) });
            if (pageIdx === 0) {
              pg.drawText(SAFE(`From: ${fromRaw}`), { x: 40, y: 725, size: 11, font: bold });
              pg.drawText(SAFE(`To: ${toRaw}`), { x: 320, y: 725, size: 11, font: bold });
            }
            const hdrY = pageIdx === 0 ? 680 : 730;
            pg.drawRectangle({ x: 36, y: hdrY - 6, width: 523, height: 22, color: PDFLib.rgb(0.93, 0.94, 0.96) });
            pg.drawText('DESCRIPTION', { x: 44, y: hdrY, size: 9, font: bold });
            pg.drawText('QTY', { x: 340, y: hdrY, size: 9, font: bold });
            if (id !== 'packing-slip') {
              pg.drawText('RATE', { x: 408, y: hdrY, size: 9, font: bold });
              pg.drawText('TOTAL', { x: 486, y: hdrY, size: 9, font: bold });
            }
            return hdrY - 24;
          };

          let pageIdx = 0;
          let pg = doc.addPage([595.28, 841.89]);
          let y = drawHeader(pg, pageIdx);

          items.forEach(it => {
            const wrapped = wrapPdfText(it.name, id === 'packing-slip' ? 280 : 275, 10);
            const rowH = Math.max(20, wrapped.length * 13 + 8);
            if (y - rowH < 90) {
              pageIdx++;
              pg = doc.addPage([595.28, 841.89]);
              y = drawHeader(pg, pageIdx);
            }
            wrapped.forEach((ln, li) => {
              pg.drawText(ln, { x: 44, y: y - li * 13, size: 10, font });
            });
            pg.drawText(String(it.q), { x: 340, y, size: 10, font });
            if (id !== 'packing-slip') {
              pg.drawText(SAFE(`${curPdf}${it.r.toFixed(2)}`), { x: 408, y, size: 10, font });
              pg.drawText(SAFE(`${curPdf}${it.total.toFixed(2)}`), { x: 486, y, size: 10, font });
            }
            pg.drawLine({ start: { x: 36, y: y - rowH + 14 }, end: { x: 559, y: y - rowH + 14 }, thickness: 0.5, color: PDFLib.rgb(0.85, 0.85, 0.88) });
            y -= rowH;
          });

          if (id !== 'packing-slip') {
            y -= 16;
            if (y < 80) {
              pageIdx++;
              pg = doc.addPage([595.28, 841.89]);
              y = 740;
            }
            pg.drawText(SAFE(`Subtotal: ${curPdf}${sub.toFixed(2)}`), { x: 390, y, size: 10, font });
            pg.drawText(SAFE(`Tax (${taxPct}%): ${curPdf}${taxAmt.toFixed(2)}`), { x: 390, y: y - 16, size: 10, font });
            pg.drawText(SAFE(`GRAND TOTAL: ${curPdf}${grand.toFixed(2)}`), { x: 390, y: y - 38, size: 13, font: bold, color: PDFLib.rgb(0.84, 0.1, 0.13) });
          }

          const bytes = await doc.save();
          const blob = new Blob([bytes], { type: 'application/pdf' });

          const rowsHtml = items.map(it => `
            <tr style="border-bottom:1px solid #e4e4e7;background:#ffffff;color:#09090b;">
              <td style="padding:8px 10px;font-weight:600;color:#09090b;">${esc(it.rawName)}</td>
              <td style="padding:8px 10px;text-align:right;color:#09090b;">${esc(it.q)}</td>
              ${id !== 'packing-slip' ? `<td style="padding:8px 10px;text-align:right;color:#09090b;">${esc(curSym)}${it.r.toFixed(2)}</td><td style="padding:8px 10px;text-align:right;font-weight:700;color:#09090b;">${esc(curSym)}${it.total.toFixed(2)}</td>` : ''}
            </tr>`).join('');

          const invoiceHtml = `
            <div class="rounded-xl border-2 border-black overflow-hidden shadow-lg mt-2" style="background:#ffffff;color:#09090b;font-family:sans-serif;">
              <div style="background:#09090b;color:#ffffff;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <div>
                  <div style="font-size:18px;font-weight:900;letter-spacing:0.04em;">${esc(titles[id])}</div>
                  <div style="font-size:11px;color:#a1a1aa;">${esc(fromRaw)}</div>
                </div>
                <div style="text-align:right;font-family:monospace;font-size:11px;">
                  <div style="color:#f43f5e;font-weight:800;">#${esc(numRaw)}</div>
                  <div style="color:#d4d4d8;">Date: ${esc(dateStr)}</div>
                </div>
              </div>
              <div style="padding:16px 20px;font-size:12px;">
                <div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:14px;">
                  <div><div style="font-size:10px;text-transform:uppercase;color:#71717a;font-weight:700;">From</div><div style="font-weight:800;">${esc(fromRaw)}</div></div>
                  <div><div style="font-size:10px;text-transform:uppercase;color:#71717a;font-weight:700;">Bill To</div><div style="font-weight:800;">${esc(toRaw)}</div></div>
                </div>
                <div class="overflow-x-auto max-w-full">
                <table class="bg-white" style="width:100%;border-collapse:collapse;font-size:12px;background:#ffffff;color:#09090b;">
                  <thead>
                    <tr style="background:#f4f4f5;text-align:left;font-size:10px;text-transform:uppercase;color:#3f3f46;">
                      <th style="padding:7px 10px;color:#3f3f46;">Description</th>
                      <th style="padding:7px 10px;text-align:right;color:#3f3f46;">Qty</th>
                      ${id !== 'packing-slip' ? '<th style="padding:7px 10px;text-align:right;color:#3f3f46;">Rate</th><th style="padding:7px 10px;text-align:right;color:#3f3f46;">Amount</th>' : ''}
                    </tr>
                  </thead>
                  <tbody>${rowsHtml || `<tr><td colspan="${id !== 'packing-slip' ? 4 : 2}" style="padding:12px;text-align:center;color:#71717a;">No line items</td></tr>`}</tbody>
                </table>
                </div>
                ${id !== 'packing-slip' ? `
                <div style="margin-top:14px;display:flex;justify-content:flex-end;">
                  <div style="width:100%;max-width:220px;font-size:12px;line-height:1.7;">
                    <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>${esc(curSym)}${sub.toFixed(2)}</span></div>
                    <div style="display:flex;justify-content:space-between;"><span>Tax (${taxPct}%)</span><span>${esc(curSym)}${taxAmt.toFixed(2)}</span></div>
                    <div style="display:flex;justify-content:space-between;border-top:2px solid #09090b;margin-top:4px;padding-top:4px;font-weight:900;font-size:14px;color:#D71921;">
                      <span>TOTAL</span><span>${esc(curSym)}${grand.toFixed(2)}</span>
                    </div>
                  </div>
                </div>` : ''}
              </div>
            </div>`;

          const summaryText = id === 'packing-slip'
            ? `${titles[id]} #${numRaw}\nFrom: ${fromRaw} -> To: ${toRaw}\nDate: ${dateStr}\nItems: ${items.length}\nPDF Compiled: ${bytes.length.toLocaleString()} bytes`
            : `${titles[id]} #${numRaw}\nFrom: ${fromRaw} -> To: ${toRaw}\nDate: ${dateStr}\nItems: ${items.length}\nSubtotal: ${curSym}${sub.toFixed(2)} | Tax: ${curSym}${taxAmt.toFixed(2)} | Total: ${curSym}${grand.toFixed(2)}\nPDF Compiled: ${bytes.length.toLocaleString()} bytes`;
          return {
            text: summaryText,
            html: invoiceHtml,
            blob,
            filename: `${id}_${(numRaw.replace(/\W+/g, '_') || 'doc')}.pdf`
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

    const pct = (num, den) => (den !== 0 ? `${((num / den) * 100).toFixed(2)}%` : 'Undefined (denominator is 0)');
    const divSafe = (num, den) => (den !== 0 ? num / den : null);

    mountTextTransformTool(container, {
      inputLabel: 'Business Inputs (comma separated numbers)',
      outputLabel: 'Financial Metrics Breakdown',
      defaultInput: DEFAULTS[id] || '100, 200',
      actionLabel: `Compute ${tool.name}`,
      outputFilename: `${id}.txt`,
      transformFn: async (txt) => {
        switch (id) {
          case 'profit-margin': {
            const [cost, price] = parseNumericFields(txt, ['Cost', 'Selling Price']);
            const prof = price - cost;
            return `Gross Profit: $${prof.toFixed(2)}\nGross Margin: ${pct(prof, price)}\nMarkup: ${pct(prof, cost)}`;
          }
          case 'markup-calculator': {
            const [cost, mPct] = parseNumericFields(txt, ['Cost', 'Markup %']);
            const price = cost * (1 + mPct / 100);
            return `Selling Price: $${price.toFixed(2)}\nProfit: $${(price - cost).toFixed(2)}\nMargin: ${pct(price - cost, price)}`;
          }
          case 'break-even-calculator': {
            const [fixed, varC, price] = parseNumericFields(txt, ['Fixed Costs', 'Variable Cost/Unit', 'Price/Unit']);
            if (fixed < 0) throw new Error('Fixed Costs cannot be negative.');
            const contrib = price - varC;
            if (contrib <= 0) return `Contribution Margin: $${contrib.toFixed(2)}/unit\nPrice must exceed variable cost to break even.`;
            const units = Math.ceil(fixed / contrib);
            return `Break-Even Units: ${units.toLocaleString()}\nBreak-Even Revenue: $${(units * price).toFixed(2)}\nContribution Margin: $${contrib.toFixed(2)}/unit`;
          }
          case 'revenue-calculator': {
            const [cur, gPct, mos] = parseNumericFields(txt, ['Current Monthly Revenue', 'Monthly Growth %', 'Months']);
            if (gPct <= -100) throw new Error('Monthly Growth % must be greater than -100.');
            if (mos < 0 || mos > 360) throw new Error('Months must be between 0 and 360.');
            const proj = cur * Math.pow(1 + gPct / 100, mos);
            return `Current Monthly: $${cur.toFixed(2)}\nProjected after ${mos} mo (@${gPct}%): $${proj.toFixed(2)}`;
          }
          case 'commission-calculator': {
            const [sales, rate, base] = parseNumericFields(txt, ['Sales', 'Commission Rate %', 'Base Pay']);
            const comm = (sales * rate) / 100;
            return `Commission: $${comm.toFixed(2)}\nTotal Pay: $${(base + comm).toFixed(2)}`;
          }
          case 'salary-calculator': {
            const [hr, hrsWk] = parseNumericFields(txt, ['Hourly Rate', 'Hours/Week']);
            if (hrsWk < 0) throw new Error('Hours/Week cannot be negative.');
            const wk = hr * hrsWk;
            return `Hourly: $${hr.toFixed(2)}\nWeekly: $${wk.toFixed(2)}\nMonthly (~4.33w): $${(wk * 4.3333).toFixed(2)}\nAnnual (52w): $${(wk * 52).toFixed(2)}`;
          }
          case 'roi-calculator': {
            const [inv, ret, yrs] = parseNumericFields(txt, ['Investment', 'Final Value', 'Years']);
            if (yrs <= 0) throw new Error('Years must be greater than 0.');
            const net = ret - inv;
            const ratio = inv > 0 && ret > 0 ? ret / inv : 0;
            const ann = ratio > 0 ? ((Math.pow(ratio, 1 / yrs) - 1) * 100).toFixed(2) : 'N/A';
            return `Net Profit: $${net.toFixed(2)}\nTotal ROI: ${pct(net, inv)}\nAnnualized ROI: ${ann}%`;
          }
          case 'roas-calculator': {
            const [spend, rev] = parseNumericFields(txt, ['Ad Spend', 'Revenue']);
            const roas = divSafe(rev, spend);
            if (roas === null) return `ROAS: Undefined (ad spend is 0)\nNet Above Ad Spend: $${(rev - spend).toFixed(2)}`;
            return `ROAS: ${roas.toFixed(2)}x (${(roas * 100).toFixed(0)}%)\nNet Above Ad Spend: $${(rev - spend).toFixed(2)}`;
          }
          case 'conversion-rate': {
            const [conv, vis] = parseNumericFields(txt, ['Conversions', 'Visitors']);
            const cr = divSafe(conv, vis);
            return `Conversion Rate: ${cr === null ? 'Undefined (visitors is 0)' : `${(cr * 100).toFixed(3)}%`}`;
          }
          case 'ctr-calculator': {
            const [clk, imp] = parseNumericFields(txt, ['Clicks', 'Impressions']);
            const ctr = divSafe(clk, imp);
            return `Click-Through Rate (CTR): ${ctr === null ? 'Undefined (impressions is 0)' : `${(ctr * 100).toFixed(3)}%`}`;
          }
          case 'cpm-calculator': {
            const [spend, imp] = parseNumericFields(txt, ['Spend', 'Impressions']);
            const cpm = divSafe(spend, imp);
            return `CPM (Cost per 1,000 impressions): ${cpm === null ? 'Undefined (impressions is 0)' : `$${(cpm * 1000).toFixed(2)}`}`;
          }
          case 'cpc-calculator': {
            const [spend, clk] = parseNumericFields(txt, ['Spend', 'Clicks']);
            const cpc = divSafe(spend, clk);
            return `CPC (Cost per Click): ${cpc === null ? 'Undefined (clicks is 0)' : `$${cpc.toFixed(3)}`}`;
          }
          case 'freelance-rate-calculator': {
            const [goal, exp, tax] = parseNumericFields(txt, ['Target Income', 'Annual Expenses', 'Tax Rate %']);
            if (tax < 0 || tax >= 100) throw new Error('Tax Rate % must be >= 0 and < 100.');
            const grossNeeded = (goal + exp) / (1 - tax / 100);
            return `Target Gross Billing: $${grossNeeded.toFixed(2)}/yr\nHourly Rate (1500 billable hrs): $${(grossNeeded / 1500).toFixed(2)}/hr\nDay Rate (8 hrs): $${((grossNeeded / 1500) * 8).toFixed(2)}/day`;
          }
          default: throw new Error(`No implementation registered for tool "${id}".`);
        }
      }
    });
  }

  window.KitBusinessEngine = { mount: mountBusinessTool };
})();
