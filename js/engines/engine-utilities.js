/**
 * Utilities, Math, Science, Finance, Date/Time, QR/Barcode & Converter Engine
 * Covers 82 PDFZen Utilities + Matrix Linear Algebra, Batch QR ZIP & vCard Studio.
 */
(function () {
  const UI = (typeof window !== 'undefined' && window.KitUI) ? window.KitUI : {};
  const { esc, mountTextTransformTool, setLastResult, canvasToBlob, mountFileTool, loadImageFromFile } = UI;
  const P = (typeof window !== 'undefined' && window.KitParsers) ? window.KitParsers : {};
  const QR = (typeof window !== 'undefined' && window.KitBarcodeQR) ? window.KitBarcodeQR : {};
  const C = (typeof window !== 'undefined' && window.KitCrypto) ? window.KitCrypto : {};

  const UNITS = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
    weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125, t: 1000 },
    speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
    area: { sqm: 1, sqkm: 1e6, sqft: 0.092903, acre: 4046.8564, hectare: 10000 },
    volume: { L: 1, mL: 0.001, gal: 3.785411784, cup: 0.236588, cum: 1000 },
    bytes: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, PB: 1125899906842624 }
  };

  const UNIT_ALIASES = {
    m: 'm', meter: 'm', meters: 'm', km: 'km', kilometer: 'km', kilometers: 'km',
    cm: 'cm', mm: 'mm', mi: 'mi', mile: 'mi', miles: 'mi', yd: 'yd', yard: 'yd', yards: 'yd',
    ft: 'ft', foot: 'ft', feet: 'ft', in: 'in', inch: 'in', inches: 'in',
    kg: 'kg', g: 'g', gram: 'g', grams: 'g', mg: 'mg', lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
    oz: 'oz', ounce: 'oz', ounces: 'oz', t: 't', ton: 't', tonne: 't',
    'm/s': 'm/s', mps: 'm/s', 'km/h': 'km/h', kmh: 'km/h', kph: 'km/h', mph: 'mph', knot: 'knot', knots: 'knot',
    sqm: 'sqm', 'sq m': 'sqm', m2: 'sqm', sqkm: 'sqkm', 'sq km': 'sqkm', km2: 'sqkm',
    sqft: 'sqft', 'sq ft': 'sqft', ft2: 'sqft', acre: 'acre', acres: 'acre', hectare: 'hectare', hectares: 'hectare', ha: 'hectare',
    l: 'L', liter: 'L', liters: 'L', litre: 'L', litres: 'L', ml: 'mL', gal: 'gal', gallon: 'gal', gallons: 'gal',
    cup: 'cup', cups: 'cup', cum: 'cum', m3: 'cum',
    b: 'B', byte: 'B', bytes: 'B', kb: 'KB', mb: 'MB', gb: 'GB', tb: 'TB', pb: 'PB'
  };

  function resolveUnitKey(group, raw) {
    const clean = String(raw || '').trim();
    if (!clean) return null;
    if (clean in group) return clean;
    const lower = clean.toLowerCase();
    const alias = UNIT_ALIASES[lower];
    if (alias && alias in group) return alias;
    return Object.keys(group).find(k => k.toLowerCase() === lower) || null;
  }

  function convertUnitValue(val, fromRaw, toRaw, groupName) {
    const rawStr = String(val ?? '').trim();
    if (!rawStr || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(rawStr)) {
      throw new Error(`Invalid numeric value "${val}".`);
    }
    const v = Number(rawStr);
    if (!Number.isFinite(v)) throw new Error('Invalid numeric input.');
    if (groupName && groupName !== 'unit' && !UNITS[groupName]) {
      throw new Error(`Unknown unit category "${groupName}".`);
    }
    const grp = (!groupName || groupName === 'unit')
      ? Object.values(UNITS).find(g => resolveUnitKey(g, fromRaw) && resolveUnitKey(g, toRaw))
      : UNITS[groupName];
    if (!grp) {
      throw new Error(`Incompatible or unknown units: "${fromRaw}" → "${toRaw}".`);
    }
    const fKey = resolveUnitKey(grp, fromRaw);
    const tKey = resolveUnitKey(grp, toRaw);
    if (!fKey) throw new Error(`Unknown source unit "${fromRaw}".`);
    if (!tKey) throw new Error(`Unknown target unit "${toRaw}".`);
    const res = (v * grp[fKey]) / grp[tKey];
    return { value: res, fromKey: fKey, toKey: tKey, group: grp };
  }

  function gcd(a, b) {
    a = Math.abs(Math.round(Number(a) || 0));
    b = Math.abs(Math.round(Number(b) || 0));
    if (!a && !b) return 0;
    while (b) { [a, b] = [b, a % b]; }
    return a;
  }
  function bigFactorial(n) {
    const num = Number(n);
    if (!Number.isInteger(num) || num < 0) throw new Error('Factorial requires a non-negative integer.');
    if (num > 2000) throw new Error('Factorial input exceeds maximum supported value (2000).');
    let r = 1n;
    for (let i = 2n; i <= BigInt(num); i++) r *= i;
    return r.toString();
  }
  function factorize(n) {
    let x = Math.abs(Math.floor(Number(n) || 0));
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
    const FNS = {
      sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
      sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, log: Math.log10, ln: Math.log, log2: Math.log2,
      pow: Math.pow, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round,
      min: Math.min, max: Math.max,
      fact: (n) => { let r = 1; for (let i = 2; i <= Math.min(170, Math.floor(n)); i++) r *= i; return r; },
      nCr: (n, r) => {
        if (r < 0 || r > n) return 0;
        let res = 1;
        for (let i = 1; i <= r; i++) res = (res * (n - r + i)) / i;
        return Math.round(res);
      }
    };
    const CONSTS = { pi: Math.PI, PI: Math.PI, e: Math.E, E: Math.E };
    const src = String(expr || '0').replace(/π/g, 'PI').replace(/\*\*/g, '^');
    const tokens = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        const m = src.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+\-]?\d+)?/);
        if (!m) throw new Error(`Invalid number near "${src.slice(i, i + 8)}"`);
        tokens.push({ t: 'num', v: parseFloat(m[0]) });
        i += m[0].length;
      } else if (/[a-zA-Z_]/.test(ch)) {
        const m = src.slice(i).match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
        tokens.push({ t: 'id', v: m[0] });
        i += m[0].length;
      } else if ('+-*/%^!(),'.includes(ch)) {
        tokens.push({ t: 'op', v: ch });
        i++;
      } else {
        throw new Error(`Disallowed character "${ch}" in expression`);
      }
    }
    if (!tokens.length) return 0;
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseAdd() {
      let left = parseMul();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = consume().v;
        const right = parseMul();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }
    function parseMul() {
      let left = parseUnary();
      while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/' || peek().v === '%')) {
        const op = consume().v;
        const right = parseUnary();
        left = op === '*' ? left * right : op === '/' ? left / right : left % right;
      }
      return left;
    }
    function parseUnary() {
      if (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = consume().v;
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePow();
    }
    function parsePow() {
      const base = parsePostfix();
      if (peek() && peek().t === 'op' && peek().v === '^') {
        consume();
        return Math.pow(base, parseUnary());
      }
      return base;
    }
    function parsePostfix() {
      let val = parsePrimary();
      while (peek() && peek().t === 'op' && peek().v === '!') {
        consume();
        val = FNS.fact(val);
      }
      return val;
    }
    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');
      if (tok.t === 'num') { consume(); return tok.v; }
      if (tok.t === 'op' && tok.v === '(') {
        consume();
        const v = parseAdd();
        if (!peek() || peek().v !== ')') throw new Error('Missing closing parenthesis');
        consume();
        return v;
      }
      if (tok.t === 'id') {
        consume();
        if (peek() && peek().t === 'op' && peek().v === '(') {
          consume();
          const args = [];
          if (!peek() || peek().v !== ')') {
            args.push(parseAdd());
            while (peek() && peek().t === 'op' && peek().v === ',') {
              consume();
              args.push(parseAdd());
            }
          }
          if (!peek() || peek().v !== ')') throw new Error(`Missing closing parenthesis in ${tok.v}()`);
          consume();
          const fn = FNS[tok.v];
          if (!fn) throw new Error(`Unknown function: ${tok.v}`);
          return fn(...args);
        }
        if (tok.v in CONSTS) return CONSTS[tok.v];
        throw new Error(`Unknown symbol: ${tok.v}`);
      }
      throw new Error(`Unexpected token "${tok.v}"`);
    }

    const res = parseAdd();
    if (pos < tokens.length) throw new Error(`Unexpected token "${tokens[pos].v}"`);
    return res;
  }
  function parseHmsSeconds(s) {
    const parts = String(s || '0').trim().split(':').map(n => parseFloat(n) || 0);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 3600 + parts[1] * 60;
    return parts[0] || 0;
  }
  function formatHms(totalSec) {
    const sign = totalSec < 0 ? '-' : '';
    const abs = Math.abs(Math.round(totalSec));
    const h = Math.floor(abs / 3600), m = Math.floor((abs % 3600) / 60), s = abs % 60;
    return `${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function isoWeekNumber(d) {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    return Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
  }

  function mountUtilityTool(tool, container) {
    const id = tool.id;

    // 1. QR Code Scanner (BarcodeDetector + Pure-JS jsQR Canvas Decoder)
    if (id === 'qr-scanner') {
      mountFileTool(container, {
        accept: 'image/*',
        buttonLabel: 'Scan QR / Barcode',
        defaultHint: 'Drop a QR Code or barcode image to decode locally',
        onFilesReady: async (files, outEl) => {
          const img = await loadImageFromFile(files[0]);
          const iw = Math.max(1, img.naturalWidth || img.width || 1);
          const ih = Math.max(1, img.naturalHeight || img.height || 1);
          let decoded = '';
          if ('BarcodeDetector' in window) {
            try {
              const det = new window.BarcodeDetector({ formats: ['qr_code', 'ean_13', 'code_128', 'upc_a'] });
              const res = await det.detect(img);
              decoded = res.map(r => `[${r.format}] ${r.rawValue}`).join('\n');
            } catch (e) {}
          }
          if (!decoded && typeof window.jsQR === 'function') {
            const tryDecodeAt = (w, h) => {
              const c = document.createElement('canvas');
              c.width = w; c.height = h;
              const ctx = c.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, w, h);
              ctx.drawImage(img, 0, 0, w, h);
              const imgData = ctx.getImageData(0, 0, w, h);
              return window.jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
            };
            let qr = tryDecodeAt(iw, ih);
            if (!qr && Math.max(iw, ih) > 900) {
              const scale = 800 / Math.max(iw, ih);
              qr = tryDecodeAt(Math.max(32, Math.round(iw * scale)), Math.max(32, Math.round(ih * scale)));
            }
            if (!qr && Math.max(iw, ih) < 160) {
              const scale = 320 / Math.max(iw, ih);
              qr = tryDecodeAt(Math.round(iw * scale), Math.round(ih * scale));
            }
            if (qr && qr.data) {
              decoded = `[qr_code] ${qr.data}`;
            }
          }
          const txt = decoded || `Scanned ${files[0].name} (${iw}×${ih}px): No QR code or supported barcode matrix detected.`;
          if (outEl._kitPreviewUrl) { try { URL.revokeObjectURL(outEl._kitPreviewUrl); } catch (_) {} }
          const url = URL.createObjectURL(files[0]);
          outEl._kitPreviewUrl = url;
          outEl.innerHTML = `<div class="boxy-card p-4 space-y-2" style="background:var(--card-bg)"><img src="${url}" alt="Scanned image" class="max-h-36 rounded border border-black"/><pre class="text-xs font-mono whitespace-pre-wrap">${esc(txt)}</pre></div>`;
          setLastResult(new Blob([decoded || txt], { type: 'text/plain' }), 'qr_scan.txt', outEl.appendChild(document.createElement('div')));
        }
      });
      return;
    }

    // 2. Batch QR Generator (ZIP + Preview)
    if (id === 'qr-batch-generator') {
      mountTextTransformTool(container, {
        inputLabel: 'Items List (one URL or text per line)',
        outputLabel: 'Batch QR Archive & Previews',
        defaultInput: 'https://pdfzen.local\nhttps://pdfzen.org\nWIFI:T:WPA;S:StudioNet;P:pass123;;',
        actionLabel: 'Generate QR ZIP',
        outputFilename: 'batch_qrcodes.zip',
        transformFn: async (txt) => {
          const lines = String(txt || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
          const safeLines = lines.length ? lines : ['https://pdfzen.local'];
          const zip = new JSZip();
          const c = document.createElement('canvas');
          const svgs = [];
          for (let i = 0; i < safeLines.length; i++) {
            QR.drawQrToCanvas(c, safeLines[i], { sizePx: 256 });
            const svg = QR.qrToSvg(safeLines[i], { sizePx: 110 });
            zip.file(`qr_${i + 1}.png`, window.dataUrlToBytes(c.toDataURL('image/png')));
            zip.file(`qr_${i + 1}.svg`, svg);
            if (svgs.length < 6) svgs.push(`<div class="p-2 bg-white rounded-lg border-2 border-black text-center">${svg}<div class="text-[9px] text-black font-mono truncate max-w-[110px] mt-1">${esc(safeLines[i])}</div></div>`);
          }
          const blob = await zip.generateAsync({ type: 'blob' });
          return {
            text: `Compiled ${safeLines.length} QR PNGs + SVGs into ZIP (${blob.size.toLocaleString()} bytes).`,
            html: `<div class="flex flex-wrap gap-2 mt-2">${svgs.join('')}</div>`,
            blob,
            filename: 'batch_qrcodes.zip'
          };
        }
      });
      return;
    }

    // 3. Visual Timer / Stopwatch / Pomodoro
    if (id === 'stopwatch' || id === 'timer' || id === 'pomodoro-timer') {
      container.innerHTML = `
        <div class="boxy-card p-6 text-center space-y-5" style="background:var(--card-bg)">
          <div class="sticker-badge inline-block px-3 py-1 rounded bg-brand-yellow text-black text-xs font-black">${esc(tool.name)}</div>
          <div id="k-clk-disp" class="text-5xl font-black font-dotmatrix py-4">${id === 'stopwatch' ? '00:00' : id === 'pomodoro-timer' ? '25:00' : '05:00'}</div>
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
        timerId = setInterval(() => {
          if (!document.body.contains(container)) { clearInterval(timerId); timerId = null; return; }
          sec = id === 'stopwatch' ? sec + 1 : Math.max(0, sec - 1);
          renderClock();
        }, 1000);
      };
      container.querySelector('#k-clk-pause').onclick = () => { clearInterval(timerId); timerId = null; };
      container.querySelector('#k-clk-reset').onclick = () => { clearInterval(timerId); timerId = null; sec = id === 'stopwatch' ? 0 : id === 'pomodoro-timer' ? 1500 : 300; renderClock(); };
      window.kitCleanupCurrent = () => { if (timerId) { clearInterval(timerId); timerId = null; } };
      window.kitExecuteCurrent = () => { renderClock(); container.querySelector('#k-clk-laps').innerText = `Snapshot recorded at ${disp.innerText}`; };
      renderClock();
      return;
    }

    // 4. QR / Barcode Generators
    if (['qr-generator', 'wifi-qr', 'vcard-qr', 'vcard-generator', 'barcode-generator', 'ean-barcode', 'upc-barcode'].includes(id)) {
      const def = id === 'wifi-qr' ? 'MyStudioWiFi, Pass12345, WPA'
        : (id === 'vcard-qr' || id === 'vcard-generator') ? 'Govind Tripathi, +1-415-555-0192, dev@pdfzen.local'
        : id === 'ean-barcode' ? '590123412345'
        : id === 'upc-barcode' ? '01234567890'
        : 'https://pdfzen.local';
      mountTextTransformTool(container, {
        inputLabel: id === 'wifi-qr' ? 'SSID, Password, Encryption' : (id.includes('vcard') ? 'Full Name, Phone, Email' : 'Payload / Code'),
        outputLabel: 'Vector SVG + Canvas PNG Preview',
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
            const safeSlug = String(res.label || 'barcode').replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'barcode';
            return { text: `Barcode (${fmt.toUpperCase()}) generated: ${res.label}`, html: `<div class="p-3 bg-white inline-block rounded-xl border-2 border-black">${svg}</div>`, blob, filename: `${fmt}_${safeSlug}.png` };
          }
          let qrText = inp.trim() || 'https://pdfzen.local';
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

    // 5. Calculators, Converters, Date/Time & Random Generators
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
      'duration-calculator': ['09:30:00, 17:45:30', ''],
      'date-difference': ['2026-01-01, 2026-12-31', ''],
      'working-days': ['2026-12-01, 2026-12-31', ''],
      'add-days': ['2026-12-14, 45', ''],
      'week-number': ['2026-12-14', ''],
      'iso-8601-formatter': ['2026-12-14T12:00:00Z', ''],
      'relative-time': ['2026-12-31', ''],
      'countdown-timer': ['2027-01-01', ''],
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
        const nums = String(a || '').split(/[,\s]+/).filter(Boolean).map(Number).filter(n => Number.isFinite(n));
        switch (id) {
          case 'scientific-calculator':
          case 'scientific-calculator-pro': return `${a.trim()} = ${evalSciExpr(a)}`;
          case 'unix-timestamp': {
            const now = Math.floor(Date.now() / 1000);
            const val = Number(a.trim());
            const dt = a.trim() && Number.isFinite(val) ? new Date(val > 1e11 ? val : val * 1000) : new Date();
            if (Number.isNaN(dt.getTime())) return `Current Epoch: ${now}\nInvalid input timestamp.`;
            return `Current Epoch: ${now}\nInput Date ISO: ${dt.toISOString()}\nUTC: ${dt.toUTCString()}`;
          }
          case 'aspect-ratio': {
            const w = Math.max(1, nums[0] ?? 1920), h = Math.max(1, nums[1] ?? 1080);
            const d = gcd(w, h);
            const tw = Math.max(1, Number(b) || w);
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
            const grpName = id === 'unit-converter' ? 'unit' : id.split('-')[0];
            const { value: res, fromKey: fKey, toKey: tKey, group: grp } = convertUnitValue(v, fromU, toU, grpName);
            return `${v} ${fKey} = ${res.toFixed(6).replace(/\.?0+$/, '')} ${tKey}\n\nAll Conversions:\n` + Object.entries(grp).map(([u, mul]) => `${((v * grp[fKey]) / mul).toPrecision(6)} ${u}`).join('\n');
          }
          case 'temperature-converter': {
            const [vStr='37', u='C'] = a.split(',').map(s => s.trim().toUpperCase());
            const v = parseFloat(vStr) || 0;
            const c = u === 'F' ? (v - 32) * 5 / 9 : u === 'K' ? v - 273.15 : v;
            return `Celsius    : ${c.toFixed(2)} °C\nFahrenheit : ${(c * 9 / 5 + 32).toFixed(2)} °F\nKelvin     : ${(c + 273.15).toFixed(2)} K`;
          }
          case 'percentage-calculator': {
            const p = nums[0] ?? 10, tot = nums[1] ?? 200;
            return `${p}% of ${tot} = ${((p / 100) * tot).toFixed(4).replace(/\.?0+$/, '')}\n${p} is ${tot !== 0 ? ((p / tot) * 100).toFixed(2) : '0.00'}% of ${tot}`;
          }
          case 'percentage-change': {
            const v1 = nums[0] ?? 100, v2 = nums[1] ?? 150;
            return `Change: ${v1 !== 0 ? (((v2 - v1) / v1) * 100).toFixed(2) : 'N/A'}% (Diff: ${v2 - v1})`;
          }
          case 'ratio-calculator':
          case 'proportion-calculator': {
            if (nums.length >= 3) {
              const res = nums[0] !== 0 ? ((nums[1] * nums[2]) / nums[0]).toFixed(4) : 'Undefined (div by 0)';
              return `${nums[0]} : ${nums[1]} = ${nums[2]} : ${res}`;
            }
            const x = nums[0] ?? 16, y = nums[1] ?? 9;
            const d = gcd(x, y);
            return `Simplified Ratio: ${x / d} : ${y / d}`;
          }
          case 'compound-interest': {
            const p = nums[0] ?? 10000, r = nums[1] ?? 8, y = Math.min(100, Math.max(0, nums[2] ?? 10)), m = nums[3] ?? 0;
            let bal = p;
            const months = Math.round(y * 12);
            for (let mo = 0; mo < months; mo++) bal = bal * (1 + r / 100 / 12) + m;
            return `Final Balance: $${bal.toFixed(2)}\nPrincipal + Contributions: $${(p + m * months).toFixed(2)}\nInterest Earned: $${(bal - p - m * months).toFixed(2)}`;
          }
          case 'cagr-calculator': {
            const s = nums[0] ?? 100, e = nums[1] ?? 200, y = Math.max(0.01, nums[2] ?? 5);
            if (s <= 0 || e <= 0) return 'CAGR requires positive start and end values.';
            return `CAGR: ${((Math.pow(e / s, 1 / y) - 1) * 100).toFixed(3)}% per year`;
          }
          case 'loan-calculator':
          case 'emi-calculator':
          case 'mortgage-calculator': {
            const p = Math.max(0, nums[0] ?? 250000), r = Math.max(0, nums[1] ?? 6.5), yrs = Math.max(0.1, nums[2] ?? 30);
            const mr = r / 100 / 12, n = Math.max(1, Math.round(yrs * 12));
            const emi = mr === 0 ? p / n : (p * mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1);
            return `Monthly Payment: $${emi.toFixed(2)}\nTotal Paid (${n} mo): $${(emi * n).toFixed(2)}\nTotal Interest: $${(emi * n - p).toFixed(2)}`;
          }
          case 'discount-calculator': { const price = nums[0] ?? 100, disc = nums[1] ?? 20; return `Sale Price: $${(price * (1 - disc / 100)).toFixed(2)} (You save $${(price * disc / 100).toFixed(2)})`; }
          case 'tip-calculator':
          case 'split-bill': {
            const bill = nums[0] ?? 100, tip = nums[1] ?? 15, ppl = Math.max(1, nums[2] ?? 4);
            const total = bill * (1 + tip / 100);
            return `Tip: $${(bill * tip / 100).toFixed(2)}\nTotal: $${total.toFixed(2)}\nPer Person (${ppl}): $${(total / ppl).toFixed(2)}`;
          }
          case 'simple-interest': { const p = nums[0] ?? 1000, r = nums[1] ?? 5, t = nums[2] ?? 3; return `Interest: $${(p * r * t / 100).toFixed(2)}\nTotal: $${(p + p * r * t / 100).toFixed(2)}`; }
          case 'sip-calculator': {
            const m = nums[0] ?? 500, r = Math.max(0, nums[1] ?? 12), y = Math.max(0.1, nums[2] ?? 10);
            const i = r / 100 / 12, n = Math.max(1, Math.round(y * 12));
            const fv = i === 0 ? m * n : m * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
            return `Future Value: $${fv.toFixed(2)}\nInvested: $${(m * n).toFixed(2)}\nGain: $${(fv - m * n).toFixed(2)}`;
          }
          case 'inflation-calculator': {
            const amt = nums[0] ?? 10000, r = Math.max(-99, nums[1] ?? 4), y = Math.max(0, nums[2] ?? 10);
            return `Future Equivalent Cost: $${(amt * Math.pow(1 + r / 100, y)).toFixed(2)}\nPurchasing Power Today: $${(amt / Math.pow(1 + r / 100, y)).toFixed(2)}`;
          }
          case 'savings-goal': {
            const goal = nums[0] ?? 50000, init = nums[1] ?? 10000, mo = nums[2] ?? 500, r = nums[3] ?? 6;
            if (goal <= init) return 'Goal already reached (0 months needed).';
            if (mo <= 0 && (init <= 0 || r <= 0)) throw new Error('Enter a positive monthly contribution or interest rate to reach the goal.');
            const mr = r / 100 / 12;
            let bal = init, months = 0;
            while (bal < goal && months < 1200) {
              bal = bal * (1 + mr) + mo;
              months++;
            }
            if (bal < goal) return 'Goal not reached within 100 years (1,200 months) at the specified rate and contribution.';
            return `Months Needed (compounded monthly): ${months} months (${(months / 12).toFixed(1)} years)\nProjected Final Balance: $${bal.toFixed(2)}`;
          }
          case 'rule-of-72': { const r = nums[0] ?? 8; return r > 0 ? `Years to Double @ ${r}%: ${(72 / r).toFixed(2)} years` : 'Enter a positive rate (> 0%).'; }
          case 'unit-price': {
            const packs = a.split('|').map(p => p.trim().split(',').map(Number));
            return packs.map(([qty = 1, price = 0], idx) => `Pack ${idx + 1}: $${(price / Math.max(1e-6, qty || 1)).toFixed(4)} per unit`).join('\n');
          }
          case 'vat-calculator': {
            const amt = nums[0] ?? 100, rate = Math.max(-99, nums[1] ?? 18);
            return `Exclusive + Tax: $${(amt * (1 + rate / 100)).toFixed(2)} (Tax: $${(amt * rate / 100).toFixed(2)})\nExtracted Pre-Tax (if inclusive): $${(amt / (1 + rate / 100)).toFixed(2)}`;
          }
          case 'average-calculator':
          case 'weighted-average': {
            if (id === 'weighted-average') {
              const pairs = a.split(',').map(p => p.split(':').map(Number));
              const wSum = pairs.reduce((s, [, w = 1]) => s + (Number.isFinite(w) ? w : 0), 0);
              const valSum = pairs.reduce((s, [v = 0, w = 1]) => s + ((Number.isFinite(v) ? v : 0) * (Number.isFinite(w) ? w : 0)), 0);
              return `Weighted Avg: ${(wSum !== 0 ? valSum / wSum : 0).toFixed(4)}`;
            }
            const sum = nums.reduce((s, x) => s + x, 0);
            return `Count: ${nums.length}\nSum: ${sum}\nMean: ${(sum / (nums.length || 1)).toFixed(4)}`;
          }
          case 'prime-checker': {
            const n = Math.floor(nums[0] ?? 2027);
            if (n < 2) return `${n} is NEITHER PRIME NOR COMPOSITE`;
            const fac = factorize(n);
            return `${n} is ${fac.length === 1 && fac[0] === n ? 'PRIME ✓' : 'COMPOSITE'}\nPrime Factors: ${fac.join(' × ')}`;
          }
          case 'gcd-lcm': {
            const x = nums[0] ?? 48, y = nums[1] ?? 180;
            const g = gcd(x, y);
            const lcm = g === 0 ? 0 : Math.abs(x * y) / g;
            return `GCD(${x}, ${y}) = ${g}\nLCM(${x}, ${y}) = ${lcm}`;
          }
          case 'factorial-calculator': {
            const raw = String(a || '').trim();
            if (!/^-?\d+$/.test(raw)) throw new Error('Factorial requires an integer (0–2000).');
            const n = Number(raw);
            return `${n}! =\n${bigFactorial(n)}`;
          }
          case 'exponent-calculator': {
            const base = nums[0] ?? 2, exp = nums[1] ?? 10;
            return `${base}^${exp} = ${Math.pow(base, exp)}\n${exp}√(${base}) = ${exp !== 0 ? Math.pow(base, 1 / exp).toFixed(6) : 'Undefined (0th root)'}`;
          }
          case 'logarithm-calculator': {
            const x = nums[0] ?? 1024, base = nums[1] ?? 2;
            if (x <= 0 || base <= 0 || base === 1) return 'Logarithm requires x > 0, base > 0, and base ≠ 1.';
            return `log_${base}(${x}) = ${(Math.log(x) / Math.log(base)).toFixed(6)}\nln(${x}) = ${Math.log(x).toFixed(6)}`;
          }
          case 'modulo-calculator': {
            const x = nums[0] ?? 137, y = nums[1] ?? 12;
            if (y === 0) return 'Modulo by 0 is undefined.';
            return `Remainder: ${x % y}\nTrue Modulo: ${((x % y) + y) % y}\nQuotient: ${Math.floor(x / y)}`;
          }
          case 'quadratic-solver': {
            const qa = nums[0] ?? 1, qb = nums[1] ?? -5, qc = nums[2] ?? 6;
            if (qa === 0) return qb === 0 ? 'Degenerate equation (a=0, b=0).' : `Linear root: x = ${(-qc / qb).toFixed(4)}`;
            const disc = qb * qb - 4 * qa * qc;
            if (disc >= 0) return `x1 = ${((-qb + Math.sqrt(disc)) / (2 * qa)).toFixed(4)}\nx2 = ${((-qb - Math.sqrt(disc)) / (2 * qa)).toFixed(4)}`;
            const re = (-qb / (2 * qa)).toFixed(4), im = Math.abs(Math.sqrt(-disc) / (2 * qa)).toFixed(4);
            return `Complex roots:\nx1 = ${re} + ${im}i\nx2 = ${re} - ${im}i`;
          }
          case 'fraction-calculator': {
            const m = a.match(/(-?\d+)\s*\/\s*(\d+)\s*([+\-*/])\s*(-?\d+)\s*\/\s*(\d+)/);
            if (!m) return 'Format: a/b + c/d';
            const n1 = +m[1], d1 = +m[2], op = m[3], n2 = +m[4], d2 = +m[5];
            if (!d1 || !d2) return 'Denominator cannot be zero.';
            let rn = op === '+' ? n1*d2 + n2*d1 : op === '-' ? n1*d2 - n2*d1 : op === '*' ? n1*n2 : n1*d2;
            let rd = op === '/' ? d1*n2 : d1*d2;
            if (rd === 0) return 'Division by zero.';
            const g = gcd(rn, rd); return `${rn / g}/${rd / g} (= ${(rn / rd).toFixed(4)})`;
          }
          case 'date-difference':
          case 'working-days': {
            const parts = a.split(',').map(s => s.trim()).filter(Boolean);
            if (parts.length < 2) throw new Error('Enter two dates separated by a comma (YYYY-MM-DD, YYYY-MM-DD).');
            const s1 = new Date(parts[0]), s2 = new Date(parts[1]);
            if (Number.isNaN(s1.getTime()) || Number.isNaN(s2.getTime())) throw new Error('Invalid date format. Use YYYY-MM-DD.');
            const days = Math.round((s2 - s1) / 86400000);
            if (Math.abs(days) > 40000) throw new Error('Date span exceeds 40,000 days (~109 years) supported for day-by-day business day counting.');
            const start = s1 <= s2 ? new Date(s1) : new Date(s2);
            const end = s1 <= s2 ? s2 : s1;
            let work = 0;
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
              const day = d.getDay(); if (day !== 0 && day !== 6) work++;
            }
            return `Total Days: ${days} (${(days / 7).toFixed(1)} weeks)\nBusiness Days (Mon–Fri, excluding weekends only; holidays not deducted): ${work}`;
          }
          case 'add-days': {
            const [dStr, delta='30'] = a.split(',').map(s => s.trim());
            const d = new Date(dStr);
            if (Number.isNaN(d.getTime())) return 'Invalid start date (use YYYY-MM-DD).';
            d.setDate(d.getDate() + (parseInt(delta, 10) || 0));
            return `Result Date: ${d.toISOString().slice(0, 10)}`;
          }
          case 'world-clock':
          case 'timezone-converter': {
            const d = a.trim() ? new Date(a.trim()) : new Date();
            const safeD = Number.isNaN(d.getTime()) ? new Date() : d;
            const zones = ['UTC', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo'];
            return zones.map(z => `${z.padEnd(18)}: ${safeD.toLocaleString('en-US', { timeZone: z })}`).join('\n');
          }
          case 'time-calculator': {
            const m = a.match(/([0-9:]+)\s*([+\-])\s*([0-9:]+)/);
            if (!m) return `Format: HH:MM:SS + HH:MM:SS (got "${a.trim()}")`;
            const s1 = parseHmsSeconds(m[1]), s2 = parseHmsSeconds(m[3]);
            const res = m[2] === '-' ? s1 - s2 : s1 + s2;
            return `Result: ${formatHms(res)}\nTotal Seconds: ${res.toFixed(0)}s (${(res / 3600).toFixed(3)} hrs)`;
          }
          case 'duration-calculator': {
            const [t1='09:00', t2='17:30'] = a.split(',').map(s => s.trim());
            if (t1.includes('-') || t2.includes('-')) {
              const d1 = new Date(t1), d2 = new Date(t2);
              if (!Number.isNaN(d1.getTime()) && !Number.isNaN(d2.getTime())) {
                const diffSec = Math.abs((d2 - d1) / 1000);
                return `Duration: ${formatHms(diffSec)} (${(diffSec / 86400).toFixed(2)} days)`;
              }
            }
            const diff = Math.abs(parseHmsSeconds(t2) - parseHmsSeconds(t1));
            return `Duration: ${formatHms(diff)} (${(diff / 60).toFixed(1)} min / ${(diff / 3600).toFixed(2)} hrs)`;
          }
          case 'week-number': {
            const d = a.trim() ? new Date(a.trim()) : new Date();
            const safeD = Number.isNaN(d.getTime()) ? new Date() : d;
            const doy = Math.floor((Date.UTC(safeD.getUTCFullYear(), safeD.getUTCMonth(), safeD.getUTCDate()) - Date.UTC(safeD.getUTCFullYear(), 0, 0)) / 86400000);
            return `Date: ${safeD.toISOString().slice(0, 10)}\nISO Week: W${String(isoWeekNumber(safeD)).padStart(2, '0')}\nQuarter: Q${Math.floor(safeD.getUTCMonth() / 3) + 1}\nDay of Year: ${doy}`;
          }
          case 'iso-8601-formatter': {
            const d = a.trim() ? new Date(a.trim()) : new Date();
            const safeD = Number.isNaN(d.getTime()) ? new Date() : d;
            return `ISO 8601 : ${safeD.toISOString()}\nRFC 2822 : ${safeD.toUTCString()}\nUnix Sec : ${Math.floor(safeD.getTime() / 1000)}`;
          }
          case 'relative-time':
          case 'countdown-timer': {
            const d = a.trim() ? new Date(a.trim()) : new Date(Date.now() + 86400000);
            const safeD = Number.isNaN(d.getTime()) ? new Date(Date.now() + 86400000) : d;
            const diffSec = Math.round((safeD.getTime() - Date.now()) / 1000);
            const abs = Math.abs(diffSec);
            const days = Math.floor(abs / 86400), hrs = Math.floor((abs % 86400) / 3600), mins = Math.floor((abs % 3600) / 60);
            const rel = diffSec >= 0 ? `In ${days}d ${hrs}h ${mins}m` : `${days}d ${hrs}h ${mins}m ago`;
            return `Target: ${safeD.toISOString()}\nDelta : ${rel} (${diffSec.toLocaleString()} seconds)`;
          }
          case 'dpi-calculator':
          case 'resolution-calculator': {
            const w = Math.max(1, nums[0] ?? 2400), h = Math.max(1, nums[1] ?? 3000), dpi = Math.max(1, nums[2] ?? 300);
            return `${w}×${h}px (${((w * h) / 1e6).toFixed(2)} MP)\nAt ${dpi} DPI -> Print Size: ${(w / dpi).toFixed(2)}" × ${(h / dpi).toFixed(2)}"`;
          }
          case 'random-number': {
            const mn = nums[0] ?? 1, mx = nums[1] ?? 100, cnt = Math.min(100, Math.max(1, Math.round(nums[2] ?? 5)));
            return Array.from({ length: cnt }, () => C.secureRandomInt(mn, mx)).join(', ');
          }
          case 'random-color': return Array.from({ length: 5 }, () => '#' + C.bytesToHex(crypto.getRandomValues(new Uint8Array(3)))).join('\n');
          case 'random-name': {
            const firsts = ['Aarav','Ananya','Arlo','Clara','Dev','Elena','Felix','Gauri','Hana','Ishaan','Jonas','Kabir','Leila','Maya','Nikhil','Nora','Omar','Priya','Rohan','Sana','Tariq','Uma','Vikram','Zoya'];
            const lasts = ['Bhat','Chen','Desai','Gupta','Iyer','Kapoor','Khan','Kim','Mehta','Nair','Patel','Rao','Reddy','Roy','Sen','Shah','Sharma','Singh','Silva','Vance','Verma','Weber','Zhang'];
            const cnt = Math.min(50, Math.max(1, Math.round(nums[0] ?? 5)));
            const out = new Set();
            while (out.size < cnt && out.size < firsts.length * lasts.length) {
              out.add(`${firsts[C.secureRandomInt(0, firsts.length - 1)]} ${lasts[C.secureRandomInt(0, lasts.length - 1)]}`);
            }
            return Array.from(out).join('\n');
          }
          case 'random-picker': { const items = a.split('\n').filter(Boolean); return `Winner: ${items[C.secureRandomInt(0, Math.max(0, items.length - 1))] || 'N/A'}`; }
          case 'dice-roller': {
            const m = a.match(/(\d*)d(\d+)/i);
            const cnt = Math.min(50, Math.max(1, parseInt(m?.[1] || '2', 10) || 2));
            const sides = Math.min(1000, Math.max(2, parseInt(m?.[2] || '6', 10) || 6));
            const rolls = Array.from({ length: cnt }, () => C.secureRandomInt(1, sides));
            return `Rolls (${cnt}d${sides}): [${rolls.join(', ')}] | Sum: ${rolls.reduce((s,x)=>s+x,0)} | Coin: ${C.secureRandomInt(0,1) ? 'HEADS' : 'TAILS'}`;
          }
          case 'number-base-converter': {
            const [numStr = '', fromBaseStr = '10'] = a.split(',').map(s => s.trim());
            const radix = parseInt(fromBaseStr, 10);
            if (!Number.isInteger(radix) || radix < 2 || radix > 36) {
              throw new Error(`Invalid base "${fromBaseStr}". Expected integer 2–36.`);
            }
            const clean = numStr.trim();
            if (!clean) throw new Error('Enter a number to convert.');
            const neg = clean.startsWith('-');
            const body = clean.replace(/^[+-]/, '').toLowerCase();
            if (!body) throw new Error(`Invalid number "${numStr}" for base ${radix}.`);
            const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, radix);
            let big = 0n;
            for (const ch of body) {
              const d = alphabet.indexOf(ch);
              if (d < 0) throw new Error(`Invalid digit "${ch}" in "${numStr}" for base ${radix}.`);
              big = big * BigInt(radix) + BigInt(d);
            }
            if (neg && big > 0n) big = -big;
            const fmt = (r) => (big < 0n ? '-' : '') + (big < 0n ? -big : big).toString(r).toUpperCase();
            return `Decimal (10): ${fmt(10)}\nHex (16)    : ${fmt(16)}\nOctal (8)   : ${fmt(8)}\nBinary (2)  : ${fmt(2)}\nBase36      : ${fmt(36)}`;
          }
          case 'roman-numerals': {
            const raw = a.trim();
            if (!raw) throw new Error('Enter an integer (1–3999) or a Roman numeral.');
            if (/^\d+$/.test(raw)) {
              const n = parseInt(raw, 10);
              if (n < 1 || n > 3999) throw new Error('Roman numerals support integers from 1 to 3999.');
              return `Roman: ${toRoman(n)}`;
            }
            const up = raw.toUpperCase();
            if (!/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(up)) {
              throw new Error(`Invalid Roman numeral "${raw}".`);
            }
            const vals = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
            let total = 0;
            for (let i = 0; i < up.length; i++) {
              const v = vals[up[i]], next = vals[up[i + 1]] || 0;
              total += v < next ? -v : v;
            }
            return `Decimal: ${total}`;
          }
          case 'number-to-words': return P.numberToWords(a.trim() || '0');
          case 'amount-in-words': { const [amt='100', cur='USD'] = a.split(',').map(s => s.trim()); return P.amountToWords(amt, cur.toUpperCase()); }
          case 'bmi-calculator': {
            const kg = Math.max(1, nums[0] ?? 72), cm = Math.max(10, nums[1] ?? 178);
            const bmi = kg / Math.pow(cm / 100, 2);
            return `BMI: ${bmi.toFixed(1)} (${bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy' : bmi < 30 ? 'Overweight' : 'Obese'})`;
          }
          case 'calorie-calculator': { const w = nums[0] ?? 72, h = nums[1] ?? 178, age = nums[2] ?? 28, act = nums[3] ?? 1.55; const bmr = 10 * w + 6.25 * h - 5 * age + 5; return `BMR: ${Math.round(bmr)} kcal/day\nMaintenance (TDEE): ${Math.round(bmr * act)} kcal/day`; }
          case 'age-calculator': {
            const dob = new Date(a.trim()); const now = new Date();
            if (!a.trim() || Number.isNaN(dob.getTime())) throw new Error('Invalid date of birth (use YYYY-MM-DD).');
            if (dob > now) throw new Error('Date of birth cannot be in the future.');
            let yrs = now.getFullYear() - dob.getFullYear();
            let mos = now.getMonth() - dob.getMonth();
            let days = now.getDate() - dob.getDate();
            if (days < 0) { mos--; const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).getDate(); days += prevMonthEnd; }
            if (mos < 0) { yrs--; mos += 12; }
            let nextBday = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
            if (nextBday < new Date(now.getFullYear(), now.getMonth(), now.getDate())) nextBday = new Date(now.getFullYear() + 1, dob.getMonth(), dob.getDate());
            const daysToBday = Math.ceil((nextBday - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
            return `Exact Age: ${yrs} years, ${mos} months, ${days} days (~${Math.floor((now - dob) / 86400000).toLocaleString()} total days)\nNext Birthday: ${daysToBday === 0 ? 'Today!' : `in ${daysToBday} day(s)`}`;
          }
          case 'fuel-cost-calculator': {
            const dist = Math.max(0, nums[0] ?? 450), eff = Math.max(0.1, nums[1] ?? 15), price = Math.max(0, nums[2] ?? 1.35);
            return `Fuel Needed: ${(dist / eff).toFixed(2)} L\nTrip Cost: $${((dist / eff) * price).toFixed(2)}`;
          }
          case 'electricity-cost-calculator': { const watts = nums[0] ?? 1500, hrs = nums[1] ?? 8, rate = nums[2] ?? 0.16; const kwh = (watts / 1000) * hrs; return `Daily: ${kwh.toFixed(2)} kWh ($${(kwh * rate).toFixed(2)})\nMonthly: $${(kwh * 30 * rate).toFixed(2)}\nYearly: $${(kwh * 365 * rate).toFixed(2)}`; }
          case 'pace-calculator': {
            const km = Math.max(0.01, nums[0] ?? 10), mins = Math.max(0.01, nums[1] ?? 50);
            return `Pace: ${(mins / km).toFixed(2)} min/km\nSpeed: ${(km / (mins / 60)).toFixed(2)} km/h\nHalf Marathon Est: ${((21.0975 * mins) / km).toFixed(1)} min`;
          }
          case 'matrix-calculator': {
            const parseMat = (s, label) => {
              const rawRows = String(s || '').split(';').map(r => r.trim()).filter(Boolean);
              if (!rawRows.length) throw new Error(`Matrix ${label} is empty. Separate rows with ; and numbers with ,.`);
              const mat = rawRows.map((r, ri) => r.split(',').map((cell, ci) => {
                const tok = cell.trim();
                if (!tok || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(tok)) {
                  throw new Error(`Matrix ${label} invalid entry "${tok}" at row ${ri + 1}, col ${ci + 1}.`);
                }
                return Number(tok);
              }));
              const cols = mat[0].length;
              if (mat.some(r => r.length !== cols)) throw new Error(`Matrix ${label} rows must all have the same number of columns.`);
              return mat;
            };
            const A = parseMat(a, 'A');
            const B = String(b || '').trim() ? parseMat(b, 'B') : A;
            if (A.length !== B.length || A[0].length !== B[0].length) {
              throw new Error(`Matrix dimensions must match for addition (A is ${A.length}×${A[0].length}, B is ${B.length}×${B[0].length}).`);
            }
            const det2 = A.length === 2 && A[0].length === 2 ? A[0][0] * A[1][1] - A[0][1] * A[1][0] : 'N/A (2x2 only)';
            const sumM = A.map((r, i) => r.map((v, j) => v + B[i][j]));
            return `A + B = ${JSON.stringify(sumM)}\ndet(A) = ${det2}\nTranspose(A) = ${JSON.stringify(A[0].map((_, c) => A.map(r => r[c])))}`;
          }
          default: throw new Error(`No implementation registered for utility "${id}".`);
        }
      }
    });
  }

  const helpers = { evalSciExpr, convertUnitValue, resolveUnitKey, UNITS, gcd, bigFactorial, factorize, toRoman };
  if (typeof window !== 'undefined') {
    window.KitUtilityEngine = { mount: mountUtilityTool };
    window.KitUtilityHelpers = helpers;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = helpers;
  }
})();
