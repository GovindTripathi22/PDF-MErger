/**
 * Developer Tools Engine (97 PDFZen Developer Tools + Live Code-to-Image Studio)
 */
(function () {
  const UI = typeof window !== 'undefined' ? (window.KitUI || {}) : {};
  const { esc, mountTextTransformTool, setLastResult, canvasToBlob } = UI;
  const C = typeof window !== 'undefined' ? (window.KitCrypto || {}) : {};
  const P = typeof window !== 'undefined' ? (window.KitParsers || {}) : {};

  const MORSE = {
    A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',
    M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',
    Y:'-.--',Z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....',
    '6':'-....','7':'--...','8':'---..','9':'----.',' ':'/'
  };
  const REV_MORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

  function uuidv7() {
    const ms = BigInt(Date.now());
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[0] = Number((ms >> 40n) & 0xffn); b[1] = Number((ms >> 32n) & 0xffn);
    b[2] = Number((ms >> 24n) & 0xffn); b[3] = Number((ms >> 16n) & 0xffn);
    b[4] = Number((ms >> 8n) & 0xffn);  b[5] = Number(ms & 0xffn);
    b[6] = (b[6] & 0x0f) | 0x70;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = C.bytesToHex(b);
    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
  }

  function ipToInt(ip) {
    const p = String(ip || '').trim().split('.').map(Number);
    if (p.length !== 4 || p.some(n => !Number.isInteger(n) || n < 0 || n > 255)) throw new Error('Invalid IPv4 address');
    return (((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0);
  }
  function intToIp(n) {
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  }
  function expandIpv6(ip) {
    let s = String(ip || '').trim();
    if (!s) throw new Error('Empty IPv6 address');
    if (s.includes('::')) {
      const parts = s.split('::');
      if (parts.length > 2) throw new Error('Invalid IPv6 (multiple ::)');
      const lp = parts[0] ? parts[0].split(':') : [], rp = parts[1] ? parts[1].split(':') : [];
      const fillLen = Math.max(0, 8 - lp.length - rp.length);
      const fill = new Array(fillLen).fill('0000');
      s = [...lp, ...fill, ...rp].join(':');
    }
    const groups = s.split(':');
    if (groups.length !== 8) throw new Error('Invalid IPv6 address');
    return groups.map(g => g.padStart(4, '0')).join(':');
  }

  const CRON_MONTHS = { jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12 };
  const CRON_DOW = { sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6 };
  function parseCronNum(tok, map, minVal, maxVal) {
    const low = String(tok).toLowerCase();
    let n = map && (low in map) ? map[low] : parseInt(low, 10);
    if (maxVal === 7 && n === 7) n = 0;
    return Number.isFinite(n) ? n : NaN;
  }
  function matchCronField(spec, val, minVal, maxVal, map) {
    const s = String(spec || '*').trim().toLowerCase();
    if (s === '*') return true;
    const normVal = (maxVal === 7 && val === 7) ? 0 : val;
    return s.split(',').some(rawTok => {
      const tok = rawTok.trim();
      if (!tok) return false;
      const [base, stepStr] = tok.split('/');
      const step = stepStr !== undefined ? Math.max(1, parseInt(stepStr, 10) || 1) : 1;
      if (base === '*') return (normVal - minVal) % step === 0;
      if (base.includes('-')) {
        const [aRaw, bRaw] = base.split('-');
        let a = parseCronNum(aRaw, map, minVal, maxVal);
        let b = parseCronNum(bRaw, map, minVal, maxVal);
        if (maxVal === 7 && parseInt(bRaw, 10) === 7) b = 7; // allow 1-7 or 5-7
        if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
        const vCheck = (maxVal === 7 && normVal === 0 && b === 7) ? 7 : normVal;
        if (a <= b) return vCheck >= a && vCheck <= b && (vCheck - a) % step === 0;
        // Wrap-around range like 5-1 (Fri..Mon)
        return (vCheck >= a && (vCheck - a) % step === 0) || (vCheck <= b && ((maxVal - a + 1 + vCheck) % step === 0));
      }
      const single = parseCronNum(base, map, minVal, maxVal);
      if (!Number.isFinite(single)) return false;
      return stepStr !== undefined
        ? (normVal >= single && (normVal - single) % step === 0)
        : single === normVal;
    });
  }

  function nextCronRuns(expr, count = 5, startDate = new Date()) {
    const parts = String(expr || '').trim().split(/\s+/);
    if (parts.length !== 5) throw new Error('Cron must have 5 fields: min hour dom month dow');
    const [mSpec, hSpec, domSpec, monSpec, dowSpec] = parts;
    const domWild = domSpec.trim() === '*';
    const dowWild = dowSpec.trim() === '*';
    const runs = [];
    const cur = new Date(startDate.getTime());
    cur.setUTCSeconds(0, 0);
    cur.setUTCMinutes(cur.getUTCMinutes() + 1);
    const maxDate = new Date(cur.getTime());
    maxDate.setUTCFullYear(maxDate.getUTCFullYear() + 4);

    while (cur < maxDate && runs.length < count) {
      const month = cur.getUTCMonth() + 1;
      const dom = cur.getUTCDate();
      const dow = cur.getUTCDay();
      const domMatch = matchCronField(domSpec, dom, 1, 31, null);
      const dowMatch = matchCronField(dowSpec, dow, 0, 7, CRON_DOW);
      const dayOk = (domWild && dowWild) ? true
        : (!domWild && !dowWild) ? (domMatch || dowMatch)
        : (domWild ? dowMatch : domMatch);
      if (!matchCronField(monSpec, month, 1, 12, CRON_MONTHS) || !dayOk) {
        cur.setUTCHours(24, 0, 0, 0);
        continue;
      }
      if (!matchCronField(hSpec, cur.getUTCHours(), 0, 23, null)) {
        cur.setUTCMinutes(60, 0, 0);
        continue;
      }
      if (matchCronField(mSpec, cur.getUTCMinutes(), 0, 59, null)) {
        runs.push(cur.toISOString());
      }
      cur.setUTCMinutes(cur.getUTCMinutes() + 1);
    }
    return runs;
  }

  function ipRangeToCidrs(startStr, endStr) {
    let s = ipToInt(startStr), e = ipToInt(endStr === undefined || endStr === '' ? startStr : endStr);
    if (s > e) [s, e] = [e, s];
    let cur = BigInt(s), endB = BigInt(e);
    const cidrs = [];
    while (cur <= endB) {
      let maxBit = 32n;
      while (maxBit > 0n && (cur & ((1n << maxBit) - 1n)) !== 0n) maxBit--;
      const remain = endB - cur + 1n;
      while (maxBit > 0n && (1n << maxBit) > remain) maxBit--;
      const pfx = Number(32n - maxBit);
      cidrs.push(`${intToIp(Number(cur))}/${pfx}`);
      cur += (1n << maxBit);
    }
    return { cidrs, total: (e - s) + 1 };
  }

  function formatXmlTokens(markup) {
    const tokens = String(markup || '').replace(/>\s*</g, '><').match(/<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->|<[^>]+>|[^<]+/g) || [];
    const VOID = /^<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i;
    let depth = 0;
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok.trim()) continue;
      if (tok.startsWith('</')) {
        depth = Math.max(0, depth - 1);
        out.push('  '.repeat(depth) + tok.trim());
      } else if (tok.startsWith('<?') || tok.startsWith('<!') || tok.endsWith('/>') || VOID.test(tok)) {
        out.push('  '.repeat(depth) + tok.trim());
      } else if (tok.startsWith('<')) {
        // Inline single short text child + closing tag on same line
        if (i + 2 < tokens.length && !tokens[i + 1].startsWith('<') && tokens[i + 2].startsWith('</')) {
          out.push('  '.repeat(depth) + tok.trim() + tokens[i + 1].trim() + tokens[i + 2].trim());
          i += 2;
        } else {
          out.push('  '.repeat(depth) + tok.trim());
          depth++;
        }
      } else {
        out.push('  '.repeat(depth) + tok.trim());
      }
    }
    return out.join('\n');
  }

  function formatCssPretty(css) {
    const src = String(css || '');
    let out = '', depth = 0, i = 0, inQuote = null;
    while (i < src.length) {
      const ch = src[i];
      if (inQuote) {
        out += ch;
        if (ch === '\\' && i + 1 < src.length) { out += src[++i]; }
        else if (ch === inQuote) inQuote = null;
        i++;
        continue;
      }
      if (ch === '"' || ch === "'") { inQuote = ch; out += ch; i++; continue; }
      if (ch === '/' && src[i + 1] === '*') {
        const end = src.indexOf('*/', i + 2);
        const comment = end === -1 ? src.slice(i) : src.slice(i, end + 2);
        out += (out.endsWith('\n') ? '  '.repeat(depth) : '') + comment + '\n';
        i = end === -1 ? src.length : end + 2;
        continue;
      }
      if (ch === '{') {
        out = out.replace(/[ \t]+$/, '') + ' {\n';
        depth++;
      } else if (ch === '}') {
        depth = Math.max(0, depth - 1);
        out = out.replace(/\s+$/, '') + '\n' + '  '.repeat(depth) + '}\n';
      } else if (ch === ';') {
        out = out.replace(/\s+$/, '') + ';\n';
      } else if (ch === ':' && depth > 0 && src[i + 1] !== ':' && src[i + 1] !== '/' && !/(?:https?|data)$/i.test(out)) {
        out += ': ';
      } else if (/\s/.test(ch)) {
        if (!out.endsWith('\n') && !out.endsWith(' ')) out += ' ';
      } else {
        if (out === '' || out.endsWith('\n')) out += '  '.repeat(depth);
        out += ch;
      }
      i++;
    }
    return out.trim();
  }

  const MOCK_FIRST = ['Aarav', 'Maya', 'Zara', 'Liam', 'Kai', 'Nia', 'Rohan', 'Elena', 'Dev', 'Chloe'];
  const MOCK_LAST = ['Patel', 'Chen', 'Kim', 'Sharma', 'Vance', 'Singh', 'Reyes', 'Okafor', 'Diaz', 'Nair'];
  function makeMockRows(n = 8) {
    return Array.from({ length: n }, (_, i) => ({
      id: i + 1,
      name: `${MOCK_FIRST[i % MOCK_FIRST.length]} ${MOCK_LAST[(i * 3) % MOCK_LAST.length]}`,
      email: `user${i + 1}@pdfzen.dev`,
      role: i % 3 === 0 ? 'admin' : 'member',
      amount: Number((49.5 + i * 27.35).toFixed(2)),
      active: i % 4 !== 0
    }));
  }

  function drawSyntaxLine(ctx, line, x, y, palette) {
    const tokenRe = /(\/\/.*$|#.*$|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|`(?:\\.|[^`])*`|\b(?:function|return|const|let|var|if|else|for|while|async|await|import|export|from|class|new|true|false|null|undefined|def|print)\b|\b\d+(?:\.\d+)?\b|[{}()\[\].,:;+\-*/=<>!&|]+|\s+|[^\s{}()\[\].,:;+\-*/=<>!&|]+)/g;
    let cx = x;
    let m;
    while ((m = tokenRe.exec(line)) !== null) {
      const tok = m[0];
      if (tok.startsWith('//') || tok.startsWith('#')) ctx.fillStyle = palette.comment;
      else if (/^["'`]/.test(tok)) ctx.fillStyle = palette.string;
      else if (/^(function|return|const|let|var|if|else|for|while|async|await|import|export|from|class|new|true|false|null|undefined|def|print)$/.test(tok)) ctx.fillStyle = palette.keyword;
      else if (/^\d/.test(tok)) ctx.fillStyle = palette.number;
      else ctx.fillStyle = palette.text;
      ctx.fillText(tok, cx, y);
      cx += ctx.measureText(tok).width;
    }
  }

  function mountDevTool(tool, container) {
    const id = tool.id;

    // 1. Sandboxed Code Playgrounds (HTML / CSS / JS)
    if (id === 'html-playground' || id === 'css-playground' || id === 'javascript-playground') {
      const def = id === 'javascript-playground'
        ? "console.log('Running safely in sandbox!');\nconsole.log('2^10 =', 2 ** 10);\nreturn 'Computed OK';"
        : id === 'css-playground'
        ? ".card { padding: 20px; background: #D71921; color: #fff; border-radius: 16px; font-family: monospace; font-weight: bold; }"
        : "<div class=\"card\">Hello from PDFZen Sandbox ⚡</div>\n<style>.card { padding: 18px; background: #a3e635; color: #000; border: 3px solid #000; border-radius: 14px; font-weight: 900; }</style>\n<script>console.log('Sandbox booted');</script>";
      container.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="boxy-card p-4 space-y-3" style="background:var(--card-bg)">
            <div class="flex justify-between items-center"><span class="text-xs font-black uppercase font-dotmatrix">${esc(tool.name)} Editor</span><button type="button" id="k-pg-run" class="btn-boxy px-4 py-1.5 bg-brand-yellow text-black text-xs">▶ Run</button></div>
            <textarea id="k-pg-code" rows="11" class="w-full p-3 rounded-xl border-2 border-black bg-black/20 font-mono text-xs">${esc(def)}</textarea>
          </div>
          <div class="boxy-card p-4 space-y-2" style="background:var(--card-bg)">
            <span class="text-xs font-black uppercase font-dotmatrix">Sandboxed Output</span>
            <iframe id="k-pg-frame" sandbox="allow-scripts" class="w-full h-44 rounded-xl border-2 border-black bg-white"></iframe>
            <pre id="k-pg-log" class="p-3 rounded-xl bg-black/30 font-mono text-xs h-24 overflow-auto"></pre>
          </div>
        </div>`;
      const runPg = () => {
        const code = container.querySelector('#k-pg-code').value;
        const logEl = container.querySelector('#k-pg-log');
        const frame = container.querySelector('#k-pg-frame');
        if (id === 'javascript-playground') {
          const logs = [];
          try {
            const fn = new Function('console', code);
            const ret = fn({ log: (...a) => logs.push(a.map(String).join(' ')), warn: (...a) => logs.push('WARN: ' + a.join(' ')) });
            if (ret !== undefined) logs.push('=> ' + JSON.stringify(ret));
          } catch (e) { logs.push('Error: ' + e.message); }
          const out = logs.join('\n') || '(No console output)';
          logEl.innerText = out;
          window.processedBlob = new Blob([out], { type: 'text/plain' });
          window.processedFilename = 'sandbox_console.txt';
        } else {
          const docHtml = id === 'css-playground'
            ? `<!DOCTYPE html><html><head><style>${code}</style></head><body><div class="card">CSS Live Target Box • .card</div></body></html>`
            : code;
          frame.srcdoc = docHtml;
          logEl.innerText = 'Rendered in isolated iframe sandbox.';
          window.processedBlob = new Blob([docHtml], { type: 'text/html' });
          window.processedFilename = 'sandbox.html';
        }
      };
      container.querySelector('#k-pg-run').onclick = runPg;
      window.kitExecuteCurrent = runPg;
      runPg();
      return;
    }

    // 2. Interactive Keyboard Inspector
    if (id === 'keyboard-tester') {
      container.innerHTML = `
        <div class="boxy-card p-6 text-center space-y-4" style="background:var(--card-bg)">
          <div class="text-xs font-black uppercase font-dotmatrix">Press Any Key on Your Keyboard</div>
          <div id="k-key-big" class="text-4xl font-black font-dotmatrix py-6 px-4 rounded-2xl border-2 border-black bg-black/20">Space / Enter / A</div>
          <div id="k-key-meta" class="font-mono text-xs opacity-80">key: " " | code: "Space" | modifiers: none</div>
        </div>`;
      const handler = (e) => {
        const el = document.getElementById('k-key-big');
        if (!el) { window.removeEventListener('keydown', handler); return; }
        el.innerText = e.key === ' ' ? 'SPACEBAR' : e.key.toUpperCase();
        document.getElementById('k-key-meta').innerText = `key: "${e.key}" | code: "${e.code}" | keyCode: ${e.keyCode} | ctrl:${e.ctrlKey} shift:${e.shiftKey} alt:${e.altKey}`;
      };
      window.addEventListener('keydown', handler);
      window.kitExecuteCurrent = () => {
        const info = document.getElementById('k-key-meta')?.innerText || 'Keyboard tester active';
        window.processedBlob = new Blob([info], { type: 'text/plain' });
        window.processedFilename = 'keyboard_event.txt';
      };
      window.kitExecuteCurrent();
      return;
    }

    // 3. Live HTTP Client
    if (id === 'http-client') {
      container.innerHTML = `
        <div class="boxy-card p-5 space-y-4" style="background:var(--card-bg)">
          <div class="flex flex-wrap gap-2">
            <select id="k-hc-m" class="px-3 py-2 rounded-xl border-2 border-black bg-black/20 font-black text-xs"><option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option></select>
            <input id="k-hc-u" value="/index.html" class="flex-1 px-3 py-2 rounded-xl border-2 border-black bg-black/20 font-mono text-xs"/>
            <button type="button" id="k-hc-send" class="btn-boxy px-6 py-2 bg-brand-yellow text-black text-xs">Send Request</button>
          </div>
          <textarea id="k-hc-body" rows="3" placeholder='{"hello":"world"}' class="w-full p-3 rounded-xl border-2 border-black bg-black/15 font-mono text-xs"></textarea>
          <pre id="k-hc-out" class="p-4 rounded-xl bg-black/30 font-mono text-xs max-h-72 overflow-auto">Click Send Request to test...</pre>
          <div id="k-hc-dl"></div>
        </div>`;
      const send = async () => {
        const method = container.querySelector('#k-hc-m').value;
        const url = container.querySelector('#k-hc-u').value;
        const body = container.querySelector('#k-hc-body').value;
        const out = container.querySelector('#k-hc-out');
        const dlWrap = container.querySelector('#k-hc-dl');
        const t0 = performance.now();
        try {
          const resp = await fetch(url, { method, body: method !== 'GET' && body ? body : undefined });
          const txt = await resp.text();
          const dt = Math.round(performance.now() - t0);
          const hdrLines = [];
          resp.headers.forEach((v, k) => hdrLines.push(`${k}: ${v}`));
          const hdrBlock = hdrLines.length ? `${hdrLines.join('\n')}\n` : '(No exposed headers)\n';
          const fullReport = `HTTP ${resp.status} ${resp.statusText} (${dt} ms)\n${hdrBlock}\n${txt}`;
          const previewReport = fullReport.length > 12000
            ? `${fullReport.slice(0, 12000)}\n\n... [Truncated preview at 12,000 chars of ${fullReport.length.toLocaleString()} total chars — use Download for full body]`
            : fullReport;
          out.innerText = previewReport;
          const outBlob = new Blob([fullReport], { type: 'text/plain;charset=utf-8' });
          window.processedBlob = outBlob;
          window.processedFilename = 'http_response.txt';
          if (dlWrap && typeof setLastResult === 'function') setLastResult(outBlob, 'http_response.txt', dlWrap);
        } catch (err) {
          out.innerText = `Fetch blocked or CORS error: ${err.message}`;
          if (dlWrap) dlWrap.innerHTML = '';
        }
      };
      container.querySelector('#k-hc-send').onclick = send;
      window.kitExecuteCurrent = send;
      return;
    }

    // 4. Code to Image Studio (Live Syntax Highlighted PNG Preview!)
    if (id === 'code-to-image') {
      const THEMES = {
        nothing: { card: '#09090b', border: '#27272a', text: '#f4f4f5', keyword: '#f43f5e', string: '#a3e635', comment: '#71717a', number: '#facc15', title: '#a1a1aa' },
        indigo:  { card: '#0f172a', border: '#334155', text: '#e2e8f0', keyword: '#c084fc', string: '#34d399', comment: '#64748b', number: '#fb923c', title: '#94a3b8' },
        light:   { card: '#ffffff', border: '#cbd5e1', text: '#0f172a', keyword: '#d71921', string: '#15803d', comment: '#64748b', number: '#b45309', title: '#475569' }
      };
      mountTextTransformTool(container, {
        inputLabel: 'Source Code Snippet',
        outputLabel: 'Code Card Render & Live PNG Preview',
        defaultInput: "// Zero-upload Client Engine\nfunction pdfzenTurbo(files) {\n  return files.map((f, idx) => ({\n    index: idx + 1,\n    name: f.name,\n    privacy: '100% Client RAM'\n  }));\n}",
        actionLabel: 'Render PNG Code Shot',
        outputFilename: 'code_snippet.png',
        controlsHtml: `
          <div class="flex flex-wrap gap-3 text-xs font-bold items-center">
            <label>Backdrop: <input id="k-ci-bg" type="color" value="#1e1b4b"/></label>
            <label>Theme: <select id="k-ci-th" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="nothing">Nothing Dark</option><option value="indigo">Slate Indigo</option><option value="light">Ceramic Light</option></select></label>
            <label>Title: <input id="k-ci-ttl" value="snippet.js" class="px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label class="flex items-center gap-1.5"><input id="k-ci-ln" type="checkbox" checked/> Line #</label>
          </div>`,
        transformFn: async (code) => {
          const bg = document.getElementById('k-ci-bg')?.value || '#1e1b4b';
          const pal = THEMES[document.getElementById('k-ci-th')?.value || 'nothing'] || THEMES.nothing;
          const title = document.getElementById('k-ci-ttl')?.value || 'snippet.js';
          const showLn = document.getElementById('k-ci-ln')?.checked ?? true;
          const lines = String(code || '').split('\n').slice(0, 32);
          const c = document.createElement('canvas');
          c.width = 820;
          c.height = Math.max(240, lines.length * 24 + 132);
          const ctx = c.getContext('2d');

          const gr = ctx.createLinearGradient(0, 0, c.width, c.height);
          gr.addColorStop(0, bg);
          gr.addColorStop(1, '#09090b');
          ctx.fillStyle = gr; ctx.fillRect(0, 0, c.width, c.height);

          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
          ctx.fillStyle = pal.card;
          ctx.beginPath(); ctx.roundRect(40, 36, c.width - 80, c.height - 72, 16); ctx.fill();
          ctx.restore();
          ctx.strokeStyle = pal.border; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(40, 36, c.width - 80, c.height - 72, 16); ctx.stroke();

          ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((col, i) => {
            ctx.fillStyle = col; ctx.beginPath(); ctx.arc(68 + i * 20, 64, 6, 0, Math.PI * 2); ctx.fill();
          });
          ctx.fillStyle = pal.title; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
          ctx.fillText(title.slice(0, 48), c.width / 2, 68);

          ctx.textAlign = 'left'; ctx.font = '14px monospace';
          lines.forEach((ln, i) => {
            const yy = 104 + i * 24;
            if (showLn) {
              ctx.fillStyle = pal.comment;
              ctx.fillText(String(i + 1).padStart(2, ' '), 58, yy);
            }
            drawSyntaxLine(ctx, ln.slice(0, 72), showLn ? 92 : 60, yy, pal);
          });

          const blob = await canvasToBlob(c, 'image/png');
          const previewUrl = c.toDataURL('image/png');
          return {
            text: `Rendered PNG (${c.width}×${c.height}px, ${blob.size.toLocaleString()} bytes).`,
            html: `<div class="boxy-card p-3 flex flex-col items-center gap-2 mt-2" style="background:var(--card-bg-alt)"><img src="${previewUrl}" alt="Code snippet PNG preview" class="max-h-72 w-auto rounded-xl border-2 border-black shadow"/><div class="text-[11px] font-mono opacity-80">${c.width}×${c.height} px • Syntax Highlighted PNG</div></div>`,
            blob,
            filename: 'code_shot.png'
          };
        }
      });
      return;
    }

    // 5. All Remaining Text/Transform-Based Developer Tools
    const DEFAULTS = {
      'regex-tester': ['Hello user@pdfzen.dev and support@pdfzen.org!', '[\\w.-]+@[\\w.-]+\\.\\w+'],
      'regex-library': ['Email', ''],
      'base64-decode': ['SGVsbG8gUERGWmVuISAxMDAlIExvY2FsICYgUHJpdmF0ZS4=', ''],
      'url-decoder': ['https%3A%2F%2Fpdfzen.local%2F%3Ftool%3Dmerge%26fast%3Dtrue', ''],
      'timestamp-converter': ['1794000000', ''],
      'hex-decoder': ['50 44 46 5a 65 6e 20 52 41 4d', ''],
      'json-minifier': ['{\n  "name": "PDFZen",\n  "tools": 572,\n  "offline": true\n}', ''],
      'json-sort-keys': ['{"z":1,"a":{"d":4,"b":2},"m":3}', ''],
      'json-flatten': ['{"user":{"name":"Arlo","meta":{"role":"dev","active":true}}}', ''],
      'json-unflatten': ['{"user.name":"Arlo","user.meta.role":"dev"}', ''],
      'json-to-typescript': ['{"id":1,"name":"PDFZen","tags":["pdf","nothing"],"active":true}', ''],
      'json-to-pydantic-zod': ['{"id":1,"name":"PDFZen","price":0,"active":true}', ''],
      'url-parser': ['https://pdfzen.local/docs?tool=merge&theme=nothing#top', ''],
      'url-cleaner': ['https://pdfzen.local/docs?utm_source=x&utm_campaign=launch&fbclid=12345&id=42', ''],
      'utm-cleaner': ['https://pdfzen.local/?utm_source=twitter&utm_medium=social&ref=abc&page=2', ''],
      'query-string-builder': ['theme=nothing\ncount=572\nmode=local', ''],
      'query-string-parser': ['?theme=nothing&count=572&mode=local', ''],
      'utm-builder': ['https://pdfzen.local/', ''],
      'github-url-parser': ['https://github.com/GovindTripathi22/PDF-MErger', ''],
      'diff-checker': ['line one\nline two\nline three', 'line one\nline TWO updated\nline four'],
      'jwt-decoder': ['', ''],
      'jwt-generator': ['', ''],
      'json-diff': ['{"a":1,"b":[2,3],"c":"old"}', '{"b":[2,3],"a":1,"c":"new","d":4}'],
      'json-path': ['{"store":{"book":[{"title":"PDFZen","price":0},{"title":"Nothing","price":29}]}}', '$.store.book[*].title'],
      'yaml-formatter': ['name: pdfzen\nversion: 3.0\nfeatures:\n  - nothing-os\n  - offline-wasm', ''],
      'yaml-json': ['name: pdfzen\nmode: local\ncount: 575', ''],
      'sql-formatter': ['select id, name, email from users where active = 1 and role = "admin" order by created_at desc limit 25', ''],
      'sql-minifier': ['SELECT id, name\nFROM users\nWHERE active = 1;', ''],
      'xml-formatter': ['<root><tool id="1"><name>PDFZen</name><local>true</local></tool></root>', ''],
      'xml-validator': ['<root><item status="ok">Valid XML</item></root>', ''],
      'html-formatter': ['<div><h1>Title</h1><p>Content</p></div>', ''],
      'html-minifier': ['<div>\n  <!-- comment -->\n  <h1>Hello   World</h1>\n</div>', ''],
      'css-formatter': ['.btn{background:#f43f5e;color:#fff;padding:12px 20px;}', ''],
      'css-minifier': ['/* card */\n.btn {\n  background: #f43f5e;\n  color: #fff;\n}', ''],
      'curl-converter': ['curl -X POST https://api.pdfzen.dev/v1/convert -H "Content-Type: application/json" -d \'{"format":"pdf"}\'', ''],
      'curl-generator': ['https://api.pdfzen.dev/v1/status', 'POST'],
      'fetch-generator': ['https://api.pdfzen.dev/v1/items', 'GET'],
      'axios-generator': ['https://api.pdfzen.dev/v1/items', 'POST'],
      'httpie-generator': ['https://api.pdfzen.dev/v1/items', 'POST'],
      'csv-to-sql': ['id,name,plan\n1,Alice,pro\n2,Bob,free', 'users'],
      'json-to-sql': ['[{"id":1,"name":"Alice"},{"id":2,"name":"Bob"}]', 'users'],
      'sql-insert-generator': ['1,Alice\n2,Bob', 'accounts(id,name)'],
      'sql-in-clause': ['alpha\nbeta\ngamma', ''],
      'subnet-calculator': ['192.168.1.42/24', ''],
      'cidr-splitter': ['10.0.0.0/24', '26'],
      'ip-range-to-cidr': ['192.168.1.0 - 192.168.1.255', ''],
      'ipv6-calculator': ['2001:db8::1', ''],
      'ip-converter': ['192.168.1.1', ''],
      'cidr-ip-lookup': ['10.24.0.15', ''],
      'chmod-calculator': ['755', ''],
      'cron-helper': ['*/15 9-17 * * 1-5', ''],
      'crontab-builder': ['0 9 * * 1', ''],
      'toml-to-json': ['title = "PDFZen Config"\nport = 3000\n[theme]\nmode = "nothing-colorful"', ''],
      'env-to-json': ['PORT=3000\nNODE_ENV=production\nAPP_NAME="PDFZen Pro"', '']
    };

    const [defA, defB] = DEFAULTS[id] || ['Hello PDFZen! 100% Local & Private.', ''];
    const needsB = ['regex-tester', 'regex-splitter', 'regex-match-extractor', 'diff-checker', 'jwt-decoder', 'jwt-generator', 'json-diff', 'json-path', 'curl-generator', 'fetch-generator', 'axios-generator', 'httpie-generator', 'csv-to-sql', 'json-to-sql', 'sql-insert-generator', 'cidr-splitter'].includes(id);

    mountTextTransformTool(container, {
      inputLabel: needsB ? 'Primary Input / Source' : 'Input Data',
      secondaryLabel: needsB ? (id.startsWith('regex') ? 'Pattern / Delimiter' : id.includes('jwt') ? 'HMAC Secret or Public JWK/PEM' : 'Secondary Input / Parameter') : null,
      defaultInput: defA,
      defaultSecondary: defB,
      outputLabel: 'Output Result',
      actionLabel: `Execute ${tool.name}`,
      outputFilename: `${id}.txt`,
      transformFn: async (a, b) => {
        switch (id) {
          case 'regex-tester': {
            const re = new RegExp(b || '\\w+', 'g');
            const matches = Array.from(a.matchAll(re));
            return `Matches (${matches.length}):\n` + matches.slice(0, 200).map((m, i) => `[${i}] "${m[0]}" at index ${m.index}${m.length > 1 ? ` groups:${JSON.stringify(m.slice(1))}` : ''}`).join('\n');
          }
          case 'regex-library': {
            const list = [
              ['Email', '^[\\w.%+-]+@[\\w.-]+\\.[A-Za-z]{2,}$'],
              ['URL (HTTPS)', '^https?:\\/\\/[^\\s/$.?#].[^\\s]*$'],
              ['IPv4', '^(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)(?:\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)){3}$'],
              ['UUID v4', '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'],
              ['ISO Date', '^\\d{4}-\\d{2}-\\d{2}$'],
              ['Hex Color', '^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$'],
              ['SemVer', '^\\d+\\.\\d+\\.\\d+(?:-[\\w.-]+)?$']
            ];
            const filtered = list.filter(r => !a.trim() || r.join(' ').toLowerCase().includes(a.trim().toLowerCase()));
            return (filtered.length ? filtered : list).map(r => `${r[0].padEnd(16)} : ${r[1]}`).join('\n');
          }
          case 'regex-escape': return a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          case 'regex-splitter': return JSON.stringify(a.split(new RegExp(b || '[,;\\s]+')), null, 2);
          case 'regex-match-extractor': return Array.from(a.matchAll(new RegExp(b || '\\S+', 'g'))).map(m => m[1] || m[0]).join('\n');
          case 'diff-checker': {
            const l1 = a.split('\n'), l2 = (b || '').split('\n');
            const max = Math.max(l1.length, l2.length);
            const lines = [];
            for (let i = 0; i < max; i++) {
              if (l1[i] === l2[i]) lines.push(`  ${l1[i] ?? ''}`);
              else {
                if (l1[i] !== undefined) lines.push(`- ${l1[i]}`);
                if (l2[i] !== undefined) lines.push(`+ ${l2[i]}`);
              }
            }
            return lines.join('\n');
          }
          case 'jwt-decoder': return JSON.stringify(await C.decodeAndVerifyJwt(a, b), null, 2);
          case 'jwt-generator': {
            if (!String(a || '').trim()) throw new Error('Enter a JSON payload (e.g. {"sub":"123","name":"Alice"}) to sign.');
            let payload;
            try {
              payload = JSON.parse(a);
            } catch (_) {
              throw new Error('Invalid JSON payload. Check quotes, commas, and braces.');
            }
            const res = await C.signJwt(payload, b, 'HS256');
            return typeof res === 'string' ? res : JSON.stringify(res, null, 2);
          }
          case 'base64': return C.bytesToBase64(new TextEncoder().encode(a));
          case 'base64-decode': return new TextDecoder().decode(C.base64ToBytes(a));
          case 'url-encoder': return encodeURIComponent(a);
          case 'url-decoder': return decodeURIComponent(a);
          case 'html-entities': return P.escapeHtml(a).replace(/'/g, '&#39;');
          case 'html-decode': {
            const doc = new DOMParser().parseFromString(a, 'text/html');
            return doc.documentElement.textContent || '';
          }
          case 'hash-generator': {
            const algos = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
            const rows = await Promise.all(algos.map(async al => `${al.padEnd(8)}: ${await C.hashData(al, a)}`));
            return rows.join('\n');
          }
          case 'uuid-generator': return `UUID v4: ${crypto.randomUUID()}\nUUID v7: ${uuidv7()}\nUUID v4: ${crypto.randomUUID()}`;
          case 'nanoid-generator': {
            const alph = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-';
            return Array.from({ length: 5 }, () => Array.from({ length: 21 }, () => alph[C.secureRandomInt(0, alph.length - 1)]).join('')).join('\n');
          }
          case 'timestamp-converter': {
            const trimmed = a.trim();
            const n = Number(trimmed);
            const d = Number.isFinite(n) && trimmed ? new Date(n > 1e11 ? n : n * 1000) : new Date(trimmed || Date.now());
            if (Number.isNaN(d.getTime())) return 'Invalid timestamp or date string.';
            return `Unix (sec) : ${Math.floor(d.getTime() / 1000)}\nUnix (ms)  : ${d.getTime()}\nISO 8601   : ${d.toISOString()}\nUTC String : ${d.toUTCString()}\nLocal      : ${d.toString()}`;
          }
          case 'sql-formatter': return P.formatSql(a, true);
          case 'sql-minifier': return P.minifySql(a);
          case 'yaml-formatter': return P.jsonToYaml(P.yamlToJson(a));
          case 'yaml-json': {
            const t = a.trim();
            if (!t) return '{}';
            return (t.startsWith('{') || t.startsWith('[')) ? P.jsonToYaml(JSON.parse(t)) : JSON.stringify(P.yamlToJson(t), null, 2);
          }
          case 'xml-formatter': {
            if (!a.trim()) return '';
            const doc = new DOMParser().parseFromString(a, 'application/xml');
            if (doc.querySelector('parsererror')) throw new Error(doc.querySelector('parsererror').textContent);
            return formatXmlTokens(a);
          }
          case 'xml-validator': {
            if (!a.trim()) return 'Enter XML to validate.';
            const doc = new DOMParser().parseFromString(a, 'application/xml');
            const err = doc.querySelector('parsererror');
            return err ? `INVALID XML: ${err.textContent}` : `VALID XML ✓ Root element: <${doc.documentElement.nodeName}>`;
          }
          case 'cron-helper':
          case 'crontab-builder': {
            const runs = nextCronRuns(a || '* * * * *', 5);
            return `Expression: ${a.trim()}\nNext 5 scheduled UTC triggers:\n` + runs.map((r, i) => `${i + 1}. ${r}`).join('\n');
          }
          case 'http-status': return '200 OK • 201 Created • 204 No Content\n301 Moved Permanently • 304 Not Modified\n400 Bad Request • 401 Unauthorized • 403 Forbidden • 404 Not Found • 429 Too Many Requests\n500 Internal Server Error • 502 Bad Gateway • 503 Service Unavailable';
          case 'mime-lookup': {
            const MAP = { pdf:'application/pdf', png:'image/png', jpg:'image/jpeg', webp:'image/webp', svg:'image/svg+xml', json:'application/json', csv:'text/csv', html:'text/html', wasm:'application/wasm', mp4:'video/mp4', wav:'audio/wav', zip:'application/zip', docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
            const k = a.trim().toLowerCase().replace(/^\./, '');
            return MAP[k] ? `.${k} -> ${MAP[k]}` : Object.entries(MAP).map(([e, m]) => `.${e.padEnd(5)} -> ${m}`).join('\n');
          }
          case 'user-agent':
          case 'browser-info':
          case 'browser-storage-inspector': {
            let lsCount = 'restricted';
            try { lsCount = String(Object.keys(localStorage).length); } catch (_) {}
            return `UserAgent: ${navigator.userAgent}\nPlatform: ${navigator.platform}\nScreen: ${window.screen.width}x${window.screen.height} @ ${window.devicePixelRatio}x\nCores: ${navigator.hardwareConcurrency || 'n/a'}\nLocalStorage Keys: ${lsCount}`;
          }
          case 'hex-encoder': return C.bytesToHex(new TextEncoder().encode(a)).replace(/(.{2})/g, '$1 ').trim();
          case 'hex-decoder': return new TextDecoder().decode(C.hexToBytes(a));
          case 'binary-converter': return Array.from(new TextEncoder().encode(a), b => b.toString(2).padStart(8, '0')).join(' ');
          case 'ascii-converter': return Array.from(a, c => c.codePointAt(0)).join(' ');
          case 'octal-converter': return Array.from(new TextEncoder().encode(a), b => b.toString(8).padStart(3, '0')).join(' ');
          case 'unicode-converter': return Array.from(a, c => { const cp = c.codePointAt(0); return cp > 0xFFFF ? `\\u{${cp.toString(16)}}` : `\\u${cp.toString(16).padStart(4, '0')}`; }).join('');
          case 'code-point-converter': return Array.from(a, c => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`).join(' ');
          case 'base32-encoder': return C.base32Encode(new TextEncoder().encode(a));
          case 'rot13': return a.replace(/[a-zA-Z]/g, c => String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26));
          case 'morse-code': {
            const t = a.trim();
            if (!t) return '';
            return /^[.\-\/\s]+$/.test(t)
              ? t.split(' ').map(c => REV_MORSE[c] || '?').join('')
              : t.toUpperCase().split('').map(c => MORSE[c] || c).join(' ');
          }
          case 'unicode-inspector': return Array.from(a).slice(0, 64).map(c => `'${c}'  U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')}  UTF-8:[${Array.from(new TextEncoder().encode(c), x => x.toString(16)).join(' ')}]`).join('\n');
          case 'json-minifier': return JSON.stringify(JSON.parse(a || '{}'));
          case 'json-sort-keys': return JSON.stringify(P.sortJsonKeys(JSON.parse(a || '{}')), null, 2);
          case 'json-flatten': return JSON.stringify(P.flattenJson(JSON.parse(a || '{}')), null, 2);
          case 'json-unflatten': return JSON.stringify(P.unflattenJson(JSON.parse(a || '{}')), null, 2);
          case 'json-escape': return JSON.stringify(a);
          case 'json-unescape': return JSON.parse(a.trim().startsWith('"') ? a : JSON.stringify(a));
          case 'json-diff': {
            const o1 = JSON.parse(a || '{}'), o2 = JSON.parse(b || '{}');
            const f1 = P.flattenJson(o1), f2 = P.flattenJson(o2);
            const keys = new Set([...Object.keys(f1), ...Object.keys(f2)]);
            const diffs = [];
            keys.forEach(k => { if (JSON.stringify(f1[k]) !== JSON.stringify(f2[k])) diffs.push(`${k}: ${JSON.stringify(f1[k])} -> ${JSON.stringify(f2[k])}`); });
            return diffs.length ? diffs.join('\n') : 'Identical JSON objects ✓';
          }
          case 'json-path': return JSON.stringify(P.evaluateJsonPath(JSON.parse(a || '{}'), b || '$'), null, 2);
          case 'json-to-typescript': {
            const parsed = JSON.parse(a || '{}');
            const ts = P.jsonToTypeScript(parsed);
            return ts || `export type RootType = ${parsed === null ? 'null' : typeof parsed};`;
          }
          case 'json-to-pydantic-zod': {
            const obj = JSON.parse(a || '{}');
            const target = Array.isArray(obj) ? (obj[0] || {}) : (obj && typeof obj === 'object' ? obj : {});
            const entries = Object.entries(target);
            const zod = `import { z } from "zod";\nexport const Schema = z.object({\n${entries.map(([k, v]) => `  ${k}: z.${typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'string'}(),`).join('\n')}\n});`;
            const pyd = `from pydantic import BaseModel\nclass Model(BaseModel):\n${entries.map(([k, v]) => `    ${k}: ${typeof v === 'number' ? 'float' : typeof v === 'boolean' ? 'bool' : 'str'}`).join('\n') || '    pass'}`;
            return `${zod}\n\n# Python Pydantic v2\n${pyd}`;
          }
          case 'toml-to-json': {
            const stripTomlComment = (line) => {
              let inSingle = false, inDouble = false;
              for (let i = 0; i < line.length; i++) {
                const ch = line[i];
                if (ch === "'" && !inDouble) inSingle = !inSingle;
                else if (ch === '"' && !inSingle && line[i - 1] !== '\\') inDouble = !inDouble;
                else if (ch === '#' && !inSingle && !inDouble) return line.slice(0, i);
              }
              return line;
            };
            const parseTomlVal = (raw) => {
              const v = raw.trim();
              if (v === 'true') return true;
              if (v === 'false') return false;
              if (/^[+-]?\d+$/.test(v.replace(/_/g, ''))) return Number(v.replace(/_/g, ''));
              if (/^[+-]?\d+\.\d+([eE][+-]?\d+)?$/.test(v.replace(/_/g, ''))) return Number(v.replace(/_/g, ''));
              if (v.startsWith('"') && v.endsWith('"') && v.length >= 2) {
                try { return JSON.parse(v); } catch (_) { return v.slice(1, -1); }
              }
              if (v.startsWith("'") && v.endsWith("'") && v.length >= 2) return v.slice(1, -1);
              if (v.startsWith('[') && v.endsWith(']')) {
                const inner = v.slice(1, -1).trim();
                if (!inner) return [];
                const items = [];
                let buf = '', inS = false, inD = false, depth = 0;
                for (let i = 0; i < inner.length; i++) {
                  const ch = inner[i];
                  if (ch === "'" && !inD) inS = !inS;
                  else if (ch === '"' && !inS && inner[i - 1] !== '\\') inD = !inD;
                  else if (!inS && !inD) {
                    if (ch === '[') depth++;
                    else if (ch === ']') depth--;
                    else if (ch === ',' && depth === 0) { items.push(parseTomlVal(buf)); buf = ''; continue; }
                  }
                  buf += ch;
                }
                if (buf.trim()) items.push(parseTomlVal(buf));
                return items;
              }
              return v;
            };
            const out = {}; let section = out;
            a.split('\n').forEach(l => {
              const s = stripTomlComment(l).trim();
              if (!s) return;
              const sm = s.match(/^\[(.+)\]$/);
              if (sm) {
                const key = sm[1].trim();
                out[key] = out[key] || {};
                section = out[key];
                return;
              }
              const eqIdx = s.indexOf('=');
              if (eqIdx > 0) {
                const key = s.slice(0, eqIdx).trim().replace(/^["']|["']$/g, '');
                section[key] = parseTomlVal(s.slice(eqIdx + 1));
              }
            });
            return JSON.stringify(out, null, 2);
          }
          case 'env-to-json': {
            const out = {};
            a.split('\n').forEach(l => {
              const t = l.trim(); if (!t || t.startsWith('#')) return;
              const idx = t.indexOf('=');
              if (idx > 0) out[t.slice(0, idx).trim()] = t.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
            });
            return JSON.stringify(out, null, 2);
          }
          case 'url-parser': {
            const raw = a.trim() || 'https://example.com/';
            const u = new URL(raw.startsWith('http') ? raw : `https://example.com/${raw.replace(/^\/+/, '')}`);
            return JSON.stringify({ href: u.href, protocol: u.protocol, host: u.host, pathname: u.pathname, params: Object.fromEntries(u.searchParams.entries()), hash: u.hash }, null, 2);
          }
          case 'url-cleaner':
          case 'utm-cleaner': {
            const raw = a.trim() || 'https://pdfzen.local/';
            const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
            ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','fbclid','gclid','mc_eid','ref'].forEach(p => u.searchParams.delete(p));
            return u.toString();
          }
          case 'query-string-builder': {
            const entries = a.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
              const idx = l.indexOf('=');
              return idx >= 0 ? [l.slice(0, idx).trim(), l.slice(idx + 1).trim()] : [l, ''];
            });
            return '?' + new URLSearchParams(entries).toString();
          }
          case 'query-string-parser': {
            const q = a.includes('?') ? a.split('?')[1] : a;
            const outObj = Object.create(null);
            for (const [k, v] of new URLSearchParams(q)) {
              if (!(k in outObj)) outObj[k] = v;
              else if (Array.isArray(outObj[k])) outObj[k].push(v);
              else outObj[k] = [outObj[k], v];
            }
            return JSON.stringify(outObj, null, 2);
          }
          case 'utm-builder': {
            const baseRaw = a.trim();
            if (!baseRaw) throw new Error('Enter a destination URL first.');
            const u = new URL(baseRaw);
            const kv = Object.create(null);
            String(b || '').split(/[\n&;]+/).map(s => s.trim()).filter(Boolean).forEach(pair => {
              const eq = pair.indexOf('=');
              if (eq > 0) kv[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
            });
            for (const [k, v] of Object.entries(kv)) {
              const key = k.startsWith('utm_') ? k : `utm_${k}`;
              u.searchParams.set(key, v);
            }
            return u.toString();
          }
          case 'curl-converter': {
            const p = P.parseCurl(a);
            return `// fetch()\nfetch("${p.url}", {\n  method: "${p.method}",\n  headers: ${JSON.stringify(p.headers, null, 2)}${p.body ? `,\n  body: ${JSON.stringify(p.body)}` : ''}\n});\n\n# Python requests\nimport requests\nrequests.${p.method.toLowerCase()}("${p.url}", headers=${JSON.stringify(p.headers)})`;
          }
          case 'curl-generator': return `curl -X ${JSON.stringify(b || 'GET')} ${JSON.stringify(a.trim())} -H "Accept: application/json"`;
          case 'fetch-generator': return `const res = await fetch(${JSON.stringify(a.trim())}, { method: ${JSON.stringify(b || 'GET')} });\nconst data = await res.json();`;
          case 'axios-generator': return `const { data } = await axios({ method: ${JSON.stringify((b || 'GET').toLowerCase())}, url: ${JSON.stringify(a.trim())} });`;
          case 'httpie-generator': return `http ${JSON.stringify(b || 'GET')} ${JSON.stringify(a.trim())} Accept:application/json`;
          case 'http-headers-reference': return 'Content-Type: Media type of payload\nAuthorization: Bearer/Basic credentials\nCache-Control: Caching policy (no-store, max-age=3600)\nAccess-Control-Allow-Origin: CORS origin permission';
          case 'git-commands': return 'git status\ngit add -A && git commit -m "feat: update"\ngit reset --soft HEAD~1  # Undo last commit keep changes\ngit reflog               # Recover lost commits';
          case 'ascii-table': return Array.from({ length: 128 }, (_, c) => {
            const ctrl = ['NUL','SOH','STX','ETX','EOT','ENQ','ACK','BEL','BS','HT','LF','VT','FF','CR','SO','SI','DLE','DC1','DC2','DC3','DC4','NAK','SYN','ETB','CAN','EM','SUB','ESC','FS','GS','RS','US'];
            const ch = c < 32 ? ctrl[c] : (c === 127 ? 'DEL' : String.fromCharCode(c));
            return `${c} (0x${c.toString(16).toUpperCase().padStart(2, '0')}) : ${ch}`;
          }).join('   |   ');
          case 'gitignore-generator': return `node_modules/\ndist/\n.env\n.env.local\n__pycache__/\n*.pyc\n.DS_Store\nThumbs.db\n${a.includes('py') ? 'venv/\n' : ''}`;
          case 'conventional-commit': {
            const summary = a.trim().replace(/\n/g, ' ');
            if (!summary) throw new Error('Enter a commit summary message.');
            const meta = (b || 'feat').trim();
            const isBreaking = /!|breaking/i.test(meta);
            const cleanType = meta.replace(/!|breaking/gi, '').trim() || 'feat';
            const scopeMatch = cleanType.match(/^([a-z]+)(?:\(([^)]+)\))?$/i);
            const type = scopeMatch ? scopeMatch[1].toLowerCase() : 'feat';
            const scope = scopeMatch && scopeMatch[2] ? `(${scopeMatch[2]})` : '';
            return `${type}${scope}${isBreaking ? '!' : ''}: ${summary}`;
          }
          case 'git-branch-name': return 'feat/' + a.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
          case 'semver-calculator':
          case 'semver-parser': {
            const m = a.trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([\w.]+))?(?:\+([\w.]+))?$/);
            if (!m) throw new Error(`Invalid semantic version "${a.trim()}". Expected format: MAJOR.MINOR.PATCH (e.g., 1.2.3).`);
            const ma = parseInt(m[1], 10), mi = parseInt(m[2], 10), pa = parseInt(m[3], 10);
            const pre = m[4] ? `\nPre-release: ${m[4]}` : '';
            const build = m[5] ? `\nBuild Metadata: ${m[5]}` : '';
            return `Major: ${ma}, Minor: ${mi}, Patch: ${pa}${pre}${build}\nNext Patch: ${ma}.${mi}.${pa + 1}\nNext Minor: ${ma}.${mi + 1}.0\nNext Major: ${ma + 1}.0.0`;
          }
          case 'github-url-parser': {
            const m = a.match(/github\.com\/([^/]+)\/([^/]+)(?:\/(?:blob|tree)\/([^/]+)\/(.*))?/);
            if (!m) return 'Paste a GitHub URL (e.g. https://github.com/owner/repo)';
            return `Owner: ${m[1]}\nRepo: ${m[2]}\nClone: https://github.com/${m[1]}/${m[2]}.git\nZIP: https://github.com/${m[1]}/${m[2]}/archive/HEAD.zip`;
          }
          case 'csv-to-sql': {
            const rows = P.parseCsv(a); if (rows.length < 2) return 'Need header + >=1 row';
            const tbl = b || 'table_name', cols = rows[0].join(', ');
            return rows.slice(1).map(r => `INSERT INTO ${tbl} (${cols}) VALUES (${r.map(v => `'${String(v).replace(/'/g, "''")}'`).join(', ')});`).join('\n');
          }
          case 'json-to-sql': {
            const arr = JSON.parse(a || '[]'); const tbl = b || 'table_name';
            const list = (Array.isArray(arr) ? arr : [arr]).filter(o => o && typeof o === 'object' && !Array.isArray(o));
            if (!list.length) return 'Provide a JSON object or array of objects.';
            return list.map(o => `INSERT INTO ${tbl} (${Object.keys(o).join(', ')}) VALUES (${Object.values(o).map(v => typeof v === 'number' ? v : (v === null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`)).join(', ')});`).join('\n');
          }
          case 'sql-insert-generator': {
            const rows = P.parseCsv(a);
            return rows.map(r => `INSERT INTO ${b || 'records'} VALUES (${r.map(v => `'${String(v).replace(/'/g, "''")}'`).join(', ')});`).join('\n');
          }
          case 'sql-in-clause': return `IN (${a.split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(v => /^\d+$/.test(v) ? v : `'${v.replace(/'/g, "''")}'`).join(', ')})`;
          case 'mock-data-generator':
          case 'mock-json': return JSON.stringify(makeMockRows(6), null, 2);
          case 'mock-csv': {
            const rows = makeMockRows(6); const cols = Object.keys(rows[0]);
            return P.serializeCsv([cols, ...rows.map(r => cols.map(c => r[c]))]);
          }
          case 'html-formatter': return formatXmlTokens(a);
          case 'html-minifier': return a.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
          case 'css-formatter': return formatCssPretty(a);
          case 'css-minifier': return a.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{}:;,])\s*/g, '$1').replace(/;}/g, '}').trim();
          case 'subnet-calculator':
          case 'cidr-ip-lookup': {
            const [ipStr, prefixStr] = a.trim().split('/');
            const ip = ipToInt(ipStr), pfx = Math.min(32, Math.max(0, parseInt(prefixStr ?? '24', 10) || 0));
            const mask = pfx === 0 ? 0 : (0xffffffff << (32 - pfx)) >>> 0;
            const net = (ip & mask) >>> 0, bcast = (net | (~mask)) >>> 0;
            const hosts = pfx >= 31 ? (pfx === 32 ? 1 : 2) : Math.pow(2, 32 - pfx) - 2;
            const scope = ipStr.startsWith('10.') || ipStr.startsWith('192.168.') ? 'RFC 1918 Private' : ipStr.startsWith('127.') ? 'Loopback' : 'Public / Routable';
            return `IP: ${ipStr}/${pfx} (${scope})\nNetwork   : ${intToIp(net)}\nBroadcast : ${intToIp(bcast)}\nNetmask   : ${intToIp(mask)}\nRange     : ${intToIp(net + (pfx < 31 ? 1 : 0))} - ${intToIp(bcast - (pfx < 31 ? 1 : 0))}\nUsable    : ${hosts.toLocaleString()}`;
          }
          case 'cidr-splitter': {
            const [ipStr, oldPfxStr] = a.trim().split('/');
            const oldPfx = Math.min(30, Math.max(0, parseInt(oldPfxStr || '24', 10) || 24));
            const newPfx = Math.min(32, Math.max(oldPfx, parseInt(b || '26', 10) || oldPfx));
            const mask = oldPfx === 0 ? 0 : (0xffffffff << (32 - oldPfx)) >>> 0;
            const base = (ipToInt(ipStr) & mask) >>> 0;
            const count = Math.min(16, Math.pow(2, newPfx - oldPfx)), step = Math.pow(2, 32 - newPfx);
            return Array.from({ length: count }, (_, i) => `${intToIp((base + i * step) >>> 0)}/${newPfx}`).join('\n');
          }
          case 'ip-range-to-cidr': {
            const parts = a.split('-').map(x => x.trim()).filter(Boolean);
            const res = ipRangeToCidrs(parts[0], parts[1] ?? parts[0]);
            return `${res.cidrs.join('\n')}\n(${res.total.toLocaleString()} address${res.total === 1 ? '' : 'es'} across ${res.cidrs.length} aligned CIDR block${res.cidrs.length === 1 ? '' : 's'})`;
          }
          case 'ipv6-calculator': return `Expanded: ${expandIpv6(a)}\nCompressed: ${a.trim().toLowerCase()}`;
          case 'ip-converter': {
            const ip = ipToInt(a.trim());
            return `Integer: ${ip}\nHex: 0x${ip.toString(16).padStart(8,'0')}\nBinary: ${ip.toString(2).padStart(32,'0')}\nIPv4-Mapped IPv6: ::ffff:${a.trim()}`;
          }
          case 'chmod-calculator': {
            const m = a.trim().replace(/[^0-7]/g, '').padStart(3, '0').slice(-3);
            const sym = (d) => `${(d & 4) ? 'r' : '-'}${(d & 2) ? 'w' : '-'}${(d & 1) ? 'x' : '-'}`;
            return `Octal: ${m}\nSymbolic: ${m.split('').map(Number).map(sym).join('')}\nCommand: chmod ${m} file`;
          }
          default: throw new Error(`No implementation registered for tool "${id}".`);
        }
      }
    });
  }

  const exported = {
    mount: mountDevTool,
    nextCronRuns, ipRangeToCidrs, ipToInt, intToIp, expandIpv6, formatXmlTokens, formatCssPretty
  };
  if (typeof window !== 'undefined') window.KitDevEngine = exported;
  if (typeof module !== 'undefined' && module.exports) module.exports = exported;
})();
