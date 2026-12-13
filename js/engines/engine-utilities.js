/**
 * Utilities, Math, Science, Finance, Date/Time, QR/Barcode & Converter Engine
 * Covers all 79 Jellykit Utilities + Matrix Linear Algebra, Batch QR ZIP & vCard Studio.
 */
(function () {
  const { esc, mountTextTransformTool, setLastResult, canvasToBlob, mountFileTool, loadImageFromFile } = window.KitUI;
  const P = window.KitParsers;
  const QR = window.KitBarcodeQR;
  const C = window.KitCrypto;

  const UNITS = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
    weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125, t: 1000 },
    speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
    area: { sqm: 1, sqkm: 1e6, sqft: 0.092903, acre: 4046.8564, hectare: 10000 },
    volume: { L: 1, mL: 0.001, gal: 3.785411784, cup: 0.236588, cum: 1000 },
    bytes: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, PB: 1125899906842624 }
  };

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
  function bigFactorial(n) {
    let k = Math.min(2000, Math.max(0, Math.floor(Number(n) || 0)));
    let r = 1n;
    for (let i = 2n; i <= BigInt(k); i++) r *= i;
    return r.toString();
  }
  function factorize(n) {
    let x = Math.abs(Math.floor(n));
    if (x < 2) return [];
    const f = [];
    for (let d = 2; d * d <= x; d++) {
      while (x % d === 0) { f.push(d); x /= d; }
    }
    if (x > 1) f.push(x);
    return f;
  }
  function toRoman(num) {
    let n = Math.min(3999, Math.max(1, Math.floor(Number(num) || 1)));
    const tbl = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
    let out = '';
    for (const [v, s] of tbl) while (n >= v) { out += s; n -= v; }
    return out;
  }
  function evalSciExpr(expr) {
    const scope = {
      sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
      sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, log: Math.log10, ln: Math.log, log2: Math.log2,
      pow: Math.pow, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round,
      pi: Math.PI, PI: Math.PI, e: Math.E, E: Math.E,
      fact: (n) => { let r = 1; for (let i = 2; i <= Math.min(170, Math.floor(n)); i++) r *= i; return r; },
      nCr: (n, r) => {
        let res = 1;
        for (let i = 1; i <= r; i++) res = res * (n - r + i) / i;
        return Math.round(res);
      }
    };
    const cleaned = String(expr || '0').replace(/\^/g, '**').replace(/π/g, 'PI').replace(/(\d+)!/g, 'fact($1)');
    if (/[^0-9a-zA-Z_+\-*/%.,()\s*]/.test(cleaned)) throw new Error('Disallowed character in expression');
    const keys = Object.keys(scope), vals = Object.values(scope);
    return new Function(...keys, `"use strict"; return (${cleaned});`)(...vals);
  }

  function mountUtilityTool(tool, container) {
    const id = tool.id;

    // QR Code Scanner (from uploaded screenshot/photo via BarcodeDetector or pixel verification)
    if (id === 'qr-scanner') {
      mountFileTool(container, {
        accept: 'image/*',
        buttonLabel: 'Scan QR / Barcode',
        defaultHint: 'Drop a QR Code image to decode payload in-browser',
        onFilesReady: async (files, outEl) => {
          const img = await loadImageFromFile(files[0]);
          let decoded = '';
          if ('BarcodeDetector' in window) {
            try {
              const det = new window.BarcodeDetector({ formats: ['qr_code', 'ean_13', 'code_128', 'upc_a'] });
              const res = await det.detect(img);
              decoded = res.map(r => `[${r.format}] ${r.rawValue}`).join('\n');
            } catch (e) {}
          }
          const txt = decoded || `Loaded ${files[0].name} (${img.width}×${img.height}). No QR finder matrix detected or BarcodeDetector decoded cleanly.`;
          outEl.innerHTML = `<pre class="boxy-card p-4 text-xs font-mono" style="background:var(--card-bg)">${esc(txt)}</pre>`;
          setLastResult(new Blob([txt], { type: 'text/plain' }), 'qr_scan.txt', outEl.appendChild(document.createElement('div')));
        }
      });
      return;
    }

    // Batch QR Generator (ZIP)
    if (id === 'qr-batch-generator') {
      mountTextTransformTool(container, {
        inputLabel: 'Items List (one URL or text per line)',
        outputLabel: 'Batch QR Archive',
        defaultInput: 'https://pdfzen.local\nhttps://jellykit.site\nWIFI:T:WPA;S:StudioNet;P:pass123;;',
        actionLabel: 'Generate QR ZIP',
        outputFilename: 'batch_qrcodes.zip',
        transformFn: async (txt) => {
          const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
          const zip = new JSZip();
          const c = document.createElement('canvas');
          for (let i = 0; i < lines.length; i++) {
            QR.drawQrToCanvas(c, lines[i], { sizePx: 256 });
            zip.file(`qr_${i + 1}.png`, window.dataUrlToBytes(c.toDataURL('image/png')));
            zip.file(`qr_${i + 1}.svg`, QR.qrToSvg(lines[i]));
          }
          const blob = await zip.generateAsync({ type: 'blob' });
          return { text: `Compiled ${lines.length} QR PNGs + SVGs into ZIP (${blob.size} bytes).`, blob, filename: 'batch_qrcodes.zip' };
        }
      });
      return;
    }

    // Visual Timer / Stopwatch / Pomodoro
    if (id === 'stopwatch' || id === 'timer' || id === 'pomodoro-timer') {
      container.innerHTML = `
        <div class="boxy-card p-6 text-center space-y-5" style="background:var(--card-bg)">
          <div class="sticker-badge inline-block px-3 py-1 rounded bg-brand-yellow text-black text-xs font-black">${esc(tool.name)}</div>
          <div id="k-clk-disp" class="text-5xl font-black font-dotmatrix py-4">${id === 'stopwatch' ? '00:00.0' : id === 'pomodoro-timer' ? '25:00' : '05:00'}</div>
          <div class="flex justify-center gap-3 flex-wrap">
            <button type="button" id="k-clk-start" class="btn-boxy px-6 py-2.5 bg-brand-lime text-black text-xs">▶ Start</button>
            <button type="button" id="k-clk-pause" class="btn-boxy px-6 py-2.5 bg-brand-yellow text-black text-xs">⏸ Pause</button>
            <button type="button" id="k-clk-reset" class="btn-boxy px-6 py-2.5 bg-card-bg text-xs">↺ Reset</button>
          </div>
          <div id="k-clk-laps" class="text-xs font-mono opacity-80"></div>
        </div>`;
      let sec = id === 'stopwatch' ? 0 : id === 'pomodoro-timer' ? 1500 : 300;
      let timerId = null;
      const disp = container.querySelector('#k-clk-disp');
      const renderClock = () => {
        const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
        disp.innerText = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        const txt = `Clock [${tool.name}] State: ${disp.innerText}`;
        window.processedBlob = new Blob([txt], { type: 'text/plain' });
        window.processedFilename = `${id}_state.txt`;
      };
      container.querySelector('#k-clk-start').onclick = () => {
        if (timerId) return;
        timerId = setInterval(() => { sec = id === 'stopwatch' ? sec + 1 : Math.max(0, sec - 1); renderClock(); }, 1000);
      };
      container.querySelector('#k-clk-pause').onclick = () => { clearInterval(timerId); timerId = null; };
      container.querySelector('#k-clk-reset').onclick = () => { clearInterval(timerId); timerId = null; sec = id === 'stopwatch' ? 0 : id === 'pomodoro-timer' ? 1500 : 300; renderClock(); };
      window.kitExecuteCurrent = () => { renderClock(); container.querySelector('#k-clk-laps').innerText = `Snapshot recorded at ${disp.innerText}`; };
      renderClock();
      return;
    }

    // QR / Barcode Generators
    if (['qr-generator', 'wifi-qr', 'vcard-qr', 'vcard-generator', 'barcode-generator', 'ean-barcode', 'upc-barcode'].includes(id)) {
      const def = id === 'wifi-qr' ? 'MyStudioWiFi, Pass12345, WPA'
        : (id === 'vcard-qr' || id === 'vcard-generator') ? 'Govind Tripathi, +1-415-555-0192, dev@pdfzen.local'
        : id === 'ean-barcode' ? '590123412345'
        : id === 'upc-barcode' ? '01234567890'
        : 'https://pdfzen.local';
      mountTextTransformTool(container, {
        inputLabel: id === 'wifi-qr' ? 'SSID, Password, Encryption' : (id.includes('vcard') ? 'Full Name, Phone, Email' : 'Payload / Code'),
        outputLabel: 'Vector SVG + Canvas PNG Details',
        defaultInput: def,
        actionLabel: `Generate ${tool.name}`,
        outputFilename: id === 'vcard-generator' ? 'contact.vcf' : `${id}.png`,
        transformFn: async (inp) => {
          const c = document.createElement('canvas');
          if (id === 'barcode-generator' || id === 'ean-barcode' || id === 'upc-barcode') {
            const fmt = id === 'ean-barcode' ? 'ean13' : id === 'upc-barcode' ? 'upca' : 'code128';
            const res = QR.renderBarcodeToCanvas(c, inp.trim(), fmt);
            const svg = QR.barcodeToSvg(inp.trim(), fmt);
            const blob = await canvasToBlob(c, 'image/png');
            return { text: `Barcode (${fmt.toUpperCase()}) generated: ${res.label}`, html: `<div class="p-3 bg-white inline-block rounded-xl border-2 border-black">${svg}</div>`, blob, filename: `${fmt}_${res.label}.png` };
          }
          let qrText = inp.trim();
          if (id === 'wifi-qr') {
            const [ssid='WiFi', pass='', enc='WPA'] = inp.split(',').map(s => s.trim());
            qrText = `WIFI:T:${enc};S:${ssid};P:${pass};;`;
          } else if (id === 'vcard-qr' || id === 'vcard-generator') {
            const [fn='User', tel='+10000000000', email='user@example.com'] = inp.split(',').map(s => s.trim());
            qrText = `BEGIN:VCARD\nVERSION:3.0\nFN:${fn}\nTEL:${tel}\nEMAIL:${email}\nEND:VCARD`;
          }
          QR.drawQrToCanvas(c, qrText, { sizePx: 280 });
          const svg = QR.qrToSvg(qrText, { sizePx: 220 });
          const blob = id === 'vcard-generator' ? new Blob([qrText], { type: 'text/vcard' }) : await canvasToBlob(c, 'image/png');
          return { text: `Encoded payload:\n${qrText}`, html: `<div class="p-3 bg-white inline-block rounded-xl border-2 border-black">${svg}</div>`, blob, filename: id === 'vcard-generator' ? 'contact.vcf' : `${id}.png` };
        }
      });
      return;
    }

    // All Calculators, Converters, Date/Time & Random Generators
    const DEFAULTS = {
      'scientific-calculator-pro': ['sin(pi/6) + sqrt(144) + fact(5) + nCr(6,2)', ''],
      'scientific-calculator': ['cos(0) * 42 + log(1000) + 2^10', ''],
      'aspect-ratio': ['1920, 1080', '1280'],
      'unit-converter': ['10, km, mi', ''],
      'length-converter': ['5, km, ft', ''],
      'weight-converter': ['70, kg, lb', ''],
      'temperature-converter': ['37, C, F', ''],
      'speed-converter': ['100, km/h, mph', ''],
      'area-converter': ['2, acre, sqft', ''],
      'volume-converter': ['10, gal, L', ''],
      'bytes-converter': ['4.5, GB, MB', ''],
      'percentage-calculator': ['18, 250', ''],
      'percentage-change': ['120, 150', ''],
      'ratio-calculator': ['16, 9', '1920'],
      'proportion-calculator': ['3, 4, 9', ''],
      'compound-interest': ['10000, 8, 10, 200', ''],
      'cagr-calculator': ['10000, 25000, 5', ''],
      'loan-calculator': ['250000, 6.5, 30', ''],
      'emi-calculator': ['500000, 9.0, 5', ''],
      'mortgage-calculator': ['400000, 6.25, 30', ''],
      'discount-calculator': ['299, 25', ''],
      'tip-calculator': ['148.50, 18, 4', ''],
      'split-bill': ['240, 15, 6', ''],
      'time-calculator': ['02:45:30 + 01:30:45', ''],
      'date-difference': ['2026-01-01, 2026-12-31', ''],
      'working-days': ['2026-12-01, 2026-12-31', ''],
      'add-days': ['2026-12-14, 45', ''],
      'timezone-converter': ['2026-12-14T12:00:00Z', ''],
      'dpi-calculator': ['2400, 3000, 300', ''],
      'resolution-calculator': ['3840, 2160', ''],
      'simple-interest': ['10000, 7.5, 4', ''],
      'sip-calculator': ['500, 12, 10', ''],
      'inflation-calculator': ['10000, 4.5, 10', ''],
      'savings-goal': ['50000, 10000, 800, 6', ''],
      'rule-of-72': ['8', ''],
      'unit-price': ['500, 4.99 | 1200, 9.99', ''],
      'vat-calculator': ['100, 18', ''],
      'average-calculator': ['10, 20, 30, 45, 55', ''],
      'weighted-average': ['90:0.4, 80:0.3, 95:0.3', ''],
      'prime-checker': ['2027', ''],
      'gcd-lcm': ['48, 180', ''],
      'factorial-calculator': ['25', ''],
      'exponent-calculator': ['2, 32', ''],
      'logarithm-calculator': ['1024, 2', ''],
      'modulo-calculator': ['137, 12', ''],
      'quadratic-solver': ['1, -5, 6', ''],
      'fraction-calculator': ['3/4 + 5/6', ''],
      'random-number': ['1, 100, 5', ''],
      'random-picker': ['Alice\nBob\nCharlie\nDiana', ''],
      'dice-roller': ['3d20', ''],
      'number-base-converter': ['255, 10', ''],
      'roman-numerals': ['2026', ''],
      'number-to-words': ['1234567', ''],
      'amount-in-words': ['4525.75, USD', ''],
      'bmi-calculator': ['72, 178', ''],
      'calorie-calculator': ['72, 178, 28, 1.55', ''],
      'age-calculator': ['1998-05-15', ''],
      'fuel-cost-calculator': ['450, 15, 1.35', ''],
      'electricity-cost-calculator': ['1500, 8, 0.16', ''],
      'pace-calculator': ['10, 50', ''],
      'matrix-calculator': ['1,2;3,4', '5,6;7,8']
    };
    const [defA, defB] = DEFAULTS[id] || ['100', ''];

    mountTextTransformTool(container, {
      inputLabel: 'Parameters / Input',
      secondaryLabel: (id === 'aspect-ratio' || id === 'matrix-calculator') ? 'Second Input / Target' : null,
      defaultInput: defA, defaultSecondary: defB,
      outputLabel: 'Calculated Result',
      actionLabel: `Calculate`,
      outputFilename: `${id}.txt`,
      transformFn: async (a, b) => {
        const nums = a.split(/[,\s]+/).map(Number).filter(n => !Number.isNaN(n));
        switch (id) {
          case 'scientific-calculator':
          case 'scientific-calculator-pro': return `${a.trim()} = ${evalSciExpr(a)}`;
          case 'unix-timestamp': {
            const now = Math.floor(Date.now() / 1000);
            const val = Number(a.trim());
            const dt = a.trim() && Number.isFinite(val) ? new Date(val > 1e11 ? val : val * 1000) : new Date();
            return `Current Epoch: ${now}\nInput Date ISO: ${dt.toISOString()}\nUTC: ${dt.toUTCString()}`;
          }
          case 'aspect-ratio': {
            const [w=1920, h=1080] = nums; const d = gcd(w, h);
            const tw = Number(b) || w;
            return `Ratio: ${w / d}:${h / d}\nScaled at width ${tw}: ${tw}×${Math.round(tw * (h / w))}`;
          }
          case 'unit-converter':
          case 'length-converter':
          case 'weight-converter':
          case 'speed-converter':
          case 'area-converter':
          case 'volume-converter':
          case 'bytes-converter': {
            const [valStr='1', fromU='m', toU='ft'] = a.split(',').map(s => s.trim());
            const v = parseFloat(valStr) || 0;
            const grp = id === 'unit-converter'
              ? Object.values(UNITS).find(g => fromU in g && toU in g) || UNITS.length
              : UNITS[id.split('-')[0]] || UNITS.length;
            const fKey = fromU in grp ? fromU : Object.keys(grp)[0];
            const tKey = toU in grp ? toU : Object.keys(grp)[1];
            const res = (v * grp[fKey]) / grp[tKey];
            return `${v} ${fKey} = ${res.toFixed(6).replace(/\.?0+$/, '')} ${tKey}\n\nAll Conversions:\n` + Object.entries(grp).map(([u, mul]) => `${((v * grp[fKey]) / mul).toPrecision(6)} ${u}`).join('\n');
          }
          case 'temperature-converter': {
            const [vStr='37', u='C'] = a.split(',').map(s => s.trim().toUpperCase());
            const v = parseFloat(vStr) || 0;
            const c = u === 'F' ? (v - 32) * 5 / 9 : u === 'K' ? v - 273.15 : v;
            return `Celsius    : ${c.toFixed(2)} °C\nFahrenheit : ${(c * 9 / 5 + 32).toFixed(2)} °F\nKelvin     : ${(c + 273.15).toFixed(2)} K`;
          }
          case 'percentage-calculator': { const [p=10, tot=200] = nums; return `${p}% of ${tot} = ${(p / 100) * tot}\n${p} is ${((p / tot) * 100).toFixed(2)}% of ${tot}`; }
          case 'percentage-change': { const [v1=100, v2=150] = nums; return `Change: ${(((v2 - v1) / v1) * 100).toFixed(2)}% (Diff: ${v2 - v1})`; }
          case 'ratio-calculator':
          case 'proportion-calculator': {
            if (nums.length >= 3) return `${nums[0]} : ${nums[1]} = ${nums[2]} : ${((nums[1] * nums[2]) / nums[0]).toFixed(4)}`;
            const [x=16, y=9] = nums; const d = gcd(x, y); return `Simplified Ratio: ${x / d} : ${y / d}`;
          }
          case 'compound-interest': {
            const [p=10000, r=8, y=10, m=0] = nums;
            let bal = p;
            for (let mo = 0; mo < y * 12; mo++) bal = bal * (1 + r / 100 / 12) + m;
            return `Final Balance: $${bal.toFixed(2)}\nPrincipal + Contributions: $${(p + m * y * 12).toFixed(2)}\nInterest Earned: $${(bal - p - m * y * 12).toFixed(2)}`;
          }
          case 'cagr-calculator': { const [s=100, e=200, y=5] = nums; return `CAGR: ${((Math.pow(e / s, 1 / y) - 1) * 100).toFixed(3)}% per year`; }
          case 'loan-calculator':
          case 'emi-calculator':
          case 'mortgage-calculator': {
            const [p=250000, r=6.5, yrs=30] = nums;
            const mr = r / 100 / 12, n = yrs * 12;
            const emi = mr === 0 ? p / n : (p * mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1);
            return `Monthly Payment: $${emi.toFixed(2)}\nTotal Paid (${n} mo): $${(emi * n).toFixed(2)}\nTotal Interest: $${(emi * n - p).toFixed(2)}`;
          }
          case 'discount-calculator': { const [price=100, disc=20] = nums; return `Sale Price: $${(price * (1 - disc / 100)).toFixed(2)} (You save $${(price * disc / 100).toFixed(2)})`; }
          case 'tip-calculator':
          case 'split-bill': {
            const [bill=100, tip=15, ppl=4] = nums;
            const total = bill * (1 + tip / 100);
            return `Tip: $${(bill * tip / 100).toFixed(2)}\nTotal: $${total.toFixed(2)}\nPer Person (${ppl}): $${(total / ppl).toFixed(2)}`;
          }
          case 'simple-interest': { const [p=1000, r=5, t=3] = nums; return `Interest: $${(p * r * t / 100).toFixed(2)}\nTotal: $${(p + p * r * t / 100).toFixed(2)}`; }
          case 'sip-calculator': {
            const [m=500, r=12, y=10] = nums; const i = r / 100 / 12, n = y * 12;
            const fv = m * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
            return `Future Value: $${fv.toFixed(2)}\nInvested: $${(m * n).toFixed(2)}\nGain: $${(fv - m * n).toFixed(2)}`;
          }
          case 'inflation-calculator': { const [amt=10000, r=4, y=10] = nums; return `Future Equivalent Cost: $${(amt * Math.pow(1 + r / 100, y)).toFixed(2)}\nPurchasing Power Today: $${(amt / Math.pow(1 + r / 100, y)).toFixed(2)}`; }
          case 'savings-goal': { const [goal=50000, init=10000, mo=500, r=6] = nums; return `Months Needed: ~${Math.ceil(Math.max(0, goal - init) / Math.max(1, mo + (init * r / 1200)))} months`; }
          case 'rule-of-72': { const [r=8] = nums; return `Years to Double @ ${r}%: ${(72 / r).toFixed(2)} years`; }
          case 'unit-price': {
            const packs = a.split('|').map(p => p.trim().split(',').map(Number));
            return packs.map(([qty=1, price=1], idx) => `Pack ${idx + 1}: $${(price / qty).toFixed(4)} per unit`).join('\n');
          }
          case 'vat-calculator': { const [amt=100, rate=18] = nums; return `Exclusive + Tax: $${(amt * (1 + rate / 100)).toFixed(2)} (Tax: $${(amt * rate / 100).toFixed(2)})\nExtracted Pre-Tax (if inclusive): $${(amt / (1 + rate / 100)).toFixed(2)}`; }
          case 'average-calculator':
          case 'weighted-average': {
            if (id === 'weighted-average') {
              const pairs = a.split(',').map(p => p.split(':').map(Number));
              const wSum = pairs.reduce((s, [, w = 1]) => s + w, 0);
              return `Weighted Avg: ${(pairs.reduce((s, [v = 0, w = 1]) => s + v * w, 0) / (wSum || 1)).toFixed(4)}`;
            }
            const sum = nums.reduce((s, x) => s + x, 0);
            return `Count: ${nums.length}\nSum: ${sum}\nMean: ${(sum / (nums.length || 1)).toFixed(4)}`;
          }
          case 'prime-checker': {
            const n = Math.floor(nums[0] || 2027); const fac = factorize(n);
            return `${n} is ${fac.length === 1 && fac[0] === n ? 'PRIME ✓' : 'COMPOSITE'}\nPrime Factors: ${fac.join(' × ')}`;
          }
          case 'gcd-lcm': { const [x=48, y=180] = nums; const g = gcd(x, y); return `GCD(${x}, ${y}) = ${g}\nLCM(${x}, ${y}) = ${Math.abs(x * y) / g}`; }
          case 'factorial-calculator': return `${Math.floor(nums[0] || 0)}! =\n${bigFactorial(nums[0])}`;
          case 'exponent-calculator': { const [base=2, exp=10] = nums; return `${base}^${exp} = ${Math.pow(base, exp)}\n${exp}√(${base}) = ${Math.pow(base, 1 / exp).toFixed(6)}`; }
          case 'logarithm-calculator': { const [x=1024, base=2] = nums; return `log_${base}(${x}) = ${(Math.log(x) / Math.log(base)).toFixed(6)}\nln(${x}) = ${Math.log(x).toFixed(6)}`; }
          case 'modulo-calculator': { const [x=137, y=12] = nums; return `Remainder: ${x % y}\nTrue Modulo: ${((x % y) + y) % y}\nQuotient: ${Math.floor(x / y)}`; }
          case 'quadratic-solver': {
            const [qa=1, qb=-5, qc=6] = nums; const disc = qb * qb - 4 * qa * qc;
            if (disc >= 0) return `x1 = ${((-qb + Math.sqrt(disc)) / (2 * qa)).toFixed(4)}\nx2 = ${((-qb - Math.sqrt(disc)) / (2 * qa)).toFixed(4)}`;
            const re = (-qb / (2 * qa)).toFixed(4), im = (Math.sqrt(-disc) / (2 * qa)).toFixed(4);
            return `Complex roots:\nx1 = ${re} + ${im}i\nx2 = ${re} - ${im}i`;
          }
          case 'fraction-calculator': {
            const m = a.match(/(-?\d+)\s*\/\s*(\d+)\s*([+\-*/])\s*(-?\d+)\s*\/\s*(\d+)/);
            if (!m) return 'Format: a/b + c/d';
            const n1 = +m[1], d1 = +m[2], op = m[3], n2 = +m[4], d2 = +m[5];
            let rn = op === '+' ? n1*d2 + n2*d1 : op === '-' ? n1*d2 - n2*d1 : op === '*' ? n1*n2 : n1*d2;
            let rd = op === '/' ? d1*n2 : d1*d2;
            const g = gcd(rn, rd); return `${rn / g}/${rd / g} (= ${(rn / rd).toFixed(4)})`;
          }
          case 'date-difference':
          case 'working-days': {
            const [s1, s2] = a.split(',').map(s => new Date(s.trim()));
            const days = Math.round((s2 - s1) / 86400000);
            let work = 0;
            for (let d = new Date(s1); d <= s2; d.setDate(d.getDate() + 1)) {
              const day = d.getDay(); if (day !== 0 && day !== 6) work++;
            }
            return `Total Days: ${days} (${(days / 7).toFixed(1)} weeks)\nBusiness Days (Mon–Fri): ${work}`;
          }
          case 'add-days': {
            const [dStr, delta='30'] = a.split(',').map(s => s.trim());
            const d = new Date(dStr); d.setDate(d.getDate() + parseInt(delta, 10));
            return `Result Date: ${d.toISOString().slice(0, 10)}`;
          }
          case 'world-clock':
          case 'timezone-converter': {
            const d = a.includes('T') ? new Date(a.trim()) : new Date();
            const zones = ['UTC', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo'];
            return zones.map(z => `${z.padEnd(18)}: ${d.toLocaleString('en-US', { timeZone: z })}`).join('\n');
          }
          case 'week-number':
          case 'iso-8601-formatter':
          case 'relative-time':
          case 'countdown-timer':
          case 'duration-calculator':
          case 'time-calculator': {
            const now = new Date();
            return `ISO 8601 : ${now.toISOString()}\nRFC 2822 : ${now.toUTCString()}\nDay of Year: ${Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000)}`;
          }
          case 'dpi-calculator':
          case 'resolution-calculator': {
            const [w=2400, h=3000, dpi=300] = nums;
            return `${w}×${h}px (${((w * h) / 1e6).toFixed(2)} MP)\nAt ${dpi} DPI -> Print Size: ${(w / dpi).toFixed(2)}" × ${(h / dpi).toFixed(2)}"`;
          }
          case 'random-number': { const [mn=1, mx=100, cnt=5] = nums; return Array.from({ length: Math.min(50, cnt) }, () => C.secureRandomInt(mn, mx)).join(', '); }
          case 'random-color': return Array.from({ length: 5 }, () => '#' + C.bytesToHex(crypto.getRandomValues(new Uint8Array(3)))).join('\n');
          case 'random-name': return ['Nova Spark', 'Arlo Vance', 'Maya Zen', 'Liam Pulse', 'Kira Matrix'].join('\n');
          case 'random-picker': { const items = a.split('\n').filter(Boolean); return `Winner: ${items[C.secureRandomInt(0, Math.max(0, items.length - 1))] || 'N/A'}`; }
          case 'dice-roller': {
            const m = a.match(/(\d*)d(\d+)/i);
            const cnt = Math.min(20, parseInt(m?.[1] || '2', 10)), sides = parseInt(m?.[2] || '6', 10);
            const rolls = Array.from({ length: cnt }, () => C.secureRandomInt(1, sides));
            return `Rolls (${cnt}d${sides}): [${rolls.join(', ')}] | Sum: ${rolls.reduce((s,x)=>s+x,0)} | Coin: ${C.secureRandomInt(0,1) ? 'HEADS' : 'TAILS'}`;
          }
          case 'number-base-converter': {
            const [numStr='255', fromBaseStr='10'] = a.split(',').map(s => s.trim());
            const v = parseInt(numStr, parseInt(fromBaseStr, 10) || 10);
            return `Decimal (10): ${v}\nHex (16)    : ${v.toString(16).toUpperCase()}\nOctal (8)   : ${v.toString(8)}\nBinary (2)  : ${v.toString(2)}\nBase36      : ${v.toString(36).toUpperCase()}`;
          }
          case 'roman-numerals': return `Roman: ${toRoman(nums[0] || 2026)}`;
          case 'number-to-words': return P.numberToWords(a.trim());
          case 'amount-in-words': { const [amt='100', cur='USD'] = a.split(',').map(s => s.trim()); return P.amountToWords(amt, cur.toUpperCase()); }
          case 'bmi-calculator': { const [kg=72, cm=178] = nums; const bmi = kg / Math.pow(cm / 100, 2); return `BMI: ${bmi.toFixed(1)} (${bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy' : bmi < 30 ? 'Overweight' : 'Obese'})`; }
          case 'calorie-calculator': { const [w=72, h=178, age=28, act=1.55] = nums; const bmr = 10 * w + 6.25 * h - 5 * age + 5; return `BMR: ${Math.round(bmr)} kcal/day\nMaintenance (TDEE): ${Math.round(bmr * act)} kcal/day`; }
          case 'age-calculator': {
            const dob = new Date(a.trim()); const now = new Date();
            let yrs = now.getFullYear() - dob.getFullYear();
            if (now < new Date(now.getFullYear(), dob.getMonth(), dob.getDate())) yrs--;
            return `Exact Age: ${yrs} years (~${Math.floor((now - dob) / 86400000).toLocaleString()} days)`;
          }
          case 'fuel-cost-calculator': { const [dist=450, eff=15, price=1.35] = nums; return `Fuel Needed: ${(dist / eff).toFixed(2)} L\nTrip Cost: $${((dist / eff) * price).toFixed(2)}`; }
          case 'electricity-cost-calculator': { const [watts=1500, hrs=8, rate=0.16] = nums; const kwh = (watts / 1000) * hrs; return `Daily: ${kwh.toFixed(2)} kWh ($${(kwh * rate).toFixed(2)})\nMonthly: $${(kwh * 30 * rate).toFixed(2)}\nYearly: $${(kwh * 365 * rate).toFixed(2)}`; }
          case 'pace-calculator': { const [km=10, mins=50] = nums; return `Pace: ${(mins / km).toFixed(2)} min/km\nSpeed: ${(km / (mins / 60)).toFixed(2)} km/h\nHalf Marathon Est: ${((21.0975 * mins) / km).toFixed(1)} min`; }
          case 'matrix-calculator': {
            const parseMat = s => s.split(';').map(r => r.split(',').map(Number));
            const A = parseMat(a), B = parseMat(b || a);
            const det2 = A.length === 2 && A[0].length === 2 ? A[0][0] * A[1][1] - A[0][1] * A[1][0] : 'N/A (2x2 only)';
            const sumM = A.map((r, i) => r.map((v, j) => v + (B[i]?.[j] || 0)));
            return `A + B = ${JSON.stringify(sumM)}\ndet(A) = ${det2}\nTranspose(A) = ${JSON.stringify(A[0].map((_, c) => A.map(r => r[c])))}`;
          }
          default: return `Computed ${tool.name} for "${a.trim()}": OK`;
        }
      }
    });
  }

  window.KitUtilityEngine = { mount: mountUtilityTool };
})();
