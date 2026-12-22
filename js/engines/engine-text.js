/**
 * Text & Writing Suite Engine (62 PDFZen Text Tools + LaTeX-to-PDF + Speech Studio)
 */
(function () {
  const { esc, mountTextTransformTool } = window.KitUI;
  const P = window.KitParsers;

  const WORDS = 'modern browser tools process every file inside client memory without server uploads ensuring complete privacy fast performance instant previews and clean geometric design for everyday creators developers students and teams across mobile tablets and desktops'.split(' ');

  function wordsOf(s) {
    try {
      return (String(s || '').trim().match(/[\p{L}\p{N}'’-]+/gu)) || [];
    } catch (e) {
      return (String(s || '').trim().match(/[\w'’-]+/g)) || [];
    }
  }
  const toTokens = (s) => String(s || '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_\-./]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

  function mountTextTool(tool, container) {
    const id = tool.id;

    // 1. Text-to-Speech Studio
    if (id === 'text-to-speech-studio') {
      mountTextTransformTool(container, {
        inputLabel: 'Text to Read Aloud',
        outputLabel: 'Speech Analysis & Preview',
        defaultInput: 'Welcome to PDFZen Nothing Edition. All 572+ tools run inside your browser RAM with zero server uploads.',
        actionLabel: 'Speak / Analyze Text',
        outputFilename: 'speech_script.txt',
        live: false,
        controlsHtml: `<div class="flex flex-wrap gap-3 text-xs font-bold items-center"><label>Rate: <input id="k-tts-r" type="number" step="0.1" value="1.0" min="0.5" max="2" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><button type="button" id="k-tts-stop" class="btn-boxy px-3 py-1 bg-red-500 text-white text-xs">■ Stop Audio</button></div>`,
        transformFn: async (txt) => {
          const wc = wordsOf(txt).length;
          if (txt.trim() && typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined') {
            try {
              speechSynthesis.cancel();
              const u = new SpeechSynthesisUtterance(txt);
              u.rate = Math.min(2, Math.max(0.5, parseFloat(document.getElementById('k-tts-r')?.value || '1') || 1));
              speechSynthesis.speak(u);
            } catch (e) {}
          }
          const stop = document.getElementById('k-tts-stop');
          if (stop) stop.onclick = () => { try { speechSynthesis.cancel(); } catch (e) {} };
          return `Ready to narrate ${wc} words (~${Math.max(1, Math.ceil(wc / 150))} min speaking time).`;
        }
      });
      return;
    }

    // 2. LaTeX Editor -> Live Formatted Render + Real Typeset PDF Export
    if (id === 'latex-editor') {
      const defTex = `\\title{Quantum Optimization Notes}\n\\author{PDFZen Studio}\n\\begin{document}\n\\maketitle\n\n\\section{Introduction}\nAll equations render locally with \\textbf{zero cloud latency}.\n\n$$E = mc^2 \\quad \\text{and} \\quad \\sum_{i=1}^n x_i = \\frac{n(n+1)}{2}$$\n\n\\begin{itemize}\n\\item Private client-side compilation\n\\item Instant PDF download\n\\end{itemize}\n\\end{document}`;
      const studio = mountTextTransformTool(container, {
        inputLabel: 'LaTeX Source (.tex)',
        outputLabel: 'Compiled Preview & PDF',
        defaultInput: defTex,
        actionLabel: 'Compile PDF',
        outputFilename: 'latex_document.pdf',
        live: false,
        transformFn: async (tex) => {
          const rendered = P.renderLatexToHtml(tex);
          const previewHtml = `<div id="k-tex-preview" class="p-5 rounded-xl bg-white text-black border-2 border-black max-h-80 overflow-auto leading-relaxed font-serif">${rendered}</div>`;
          let pdfBytes;
          if (typeof window.html2canvas === 'function' && window.PDFLib) {
            const stage = document.createElement('div');
            stage.style.cssText = 'position:fixed;left:-99999px;top:0;width:794px;padding:56px;background:#ffffff;color:#111111;font-family:Georgia,serif;line-height:1.55;font-size:15px;';
            stage.innerHTML = rendered;
            document.body.appendChild(stage);
            try {
              const canvas = await window.html2canvas(stage, { backgroundColor: '#ffffff', scale: 1.5, logging: false });
              const doc = await PDFLib.PDFDocument.create();
              const pageW = 595.28, pageH = 841.89, margin = 24;
              const contentW = pageW - margin * 2;
              const sliceH = Math.max(100, Math.round(canvas.width * ((pageH - margin * 2) / contentW)));
              let yOff = 0;
              while (yOff < canvas.height) {
                const curH = Math.min(sliceH, canvas.height - yOff);
                const sliceCanvas = document.createElement('canvas');
                sliceCanvas.width = canvas.width;
                sliceCanvas.height = curH;
                const sctx = sliceCanvas.getContext('2d');
                sctx.fillStyle = '#ffffff';
                sctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
                sctx.drawImage(canvas, 0, yOff, canvas.width, curH, 0, 0, canvas.width, curH);
                const pngBytes = window.dataUrlToBytes(sliceCanvas.toDataURL('image/png'));
                const embedded = await doc.embedPng(pngBytes);
                const pg = doc.addPage([pageW, pageH]);
                const drawH = (curH / canvas.width) * contentW;
                pg.drawImage(embedded, { x: margin, y: pageH - margin - drawH, width: contentW, height: drawH });
                yOff += curH;
              }
              pdfBytes = await doc.save();
            } finally {
              stage.remove();
            }
          } else {
            const cleanRaw = tex.replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1').replace(/\\begin\{[^}]+\}|\\end\{[^}]+\}|\\maketitle/g, '').trim() || 'LaTeX Document';
            if (typeof window.generateTextPdf === 'function') {
              pdfBytes = await window.generateTextPdf(cleanRaw, { title: 'LaTeX Compiled Document' });
            } else {
              const doc = await PDFLib.PDFDocument.create();
              const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
              const pg = doc.addPage([595.28, 841.89]);
              const cleanText = window.sanitizeWinAnsi ? window.sanitizeWinAnsi(cleanRaw, true) : cleanRaw;
              pg.drawText(cleanText.slice(0, 3500) || ' ', { x: 48, y: 780, size: 11, font, maxWidth: 500, lineHeight: 15 });
              pdfBytes = await doc.save();
            }
          }
          return {
            text: `LaTeX compiled cleanly (${pdfBytes.length.toLocaleString()} bytes PDF).`,
            html: previewHtml,
            blob: new Blob([pdfBytes], { type: 'application/pdf' }),
            filename: 'latex_compiled.pdf'
          };
        }
      });
      if (studio?.inA && studio?.extra) {
        studio.inA.addEventListener('input', () => {
          studio.extra.innerHTML = `<div id="k-tex-preview" class="p-5 rounded-xl bg-white text-black border-2 border-black max-h-80 overflow-auto leading-relaxed font-serif">${P.renderLatexToHtml(studio.inA.value)}</div>`;
        });
      }
      return;
    }

    const DEFAULTS = {
      'markdown-editor': ['# PDFZen Docs\n\nWrite **Markdown** with *live preview* and [links](https://pdfzen.local).\n\n- Zero uploads\n- Fast WASM', ''],
      'markdown-preview': ['## Live Preview\n\n> Built for speed & clarity.', ''],
      'find-replace': ['Hello world! Welcome to world-class tools.', 'world => universe'],
      'text-diff': ['Line A\nLine B\nLine C', 'Line A\nLine B edited\nLine D'],
      'markdown-diff': ['# Doc\n- One\n- Two', '# Doc\n- One\n- Three'],
      'html-to-markdown': ['<h1>Heading</h1><p>Hello <strong>World</strong></p>', ''],
      'strip-html-tags': ['<div><h1>Hello</h1><p>World &amp; Friends</p></div>', ''],
      'duplicate-word-finder': ['This is is a quick quick test of the the duplicate word finder.', ''],
      'repeated-phrase-finder': ['pdfzen studio works offline. pdfzen studio runs fast in client memory.', ''],
      'extract-urls': ['Visit https://pdfzen.org and http://localhost:3000 today!', ''],
      'extract-emails': ['Contact support@pdfzen.org or team@pdfzen.dev anytime.', ''],
      'extract-hashtags': ['Shipping #NothingOS #GenZ #WebAssembly tools!', ''],
      'extract-mentions': ['Shoutout to @PDFZenApp and @GovindTripathi22!', ''],
      'extract-numbers': ['Order #42 costs $129.50 with 3 items and -15% discount.', ''],
      'extract-phone-numbers': ['Call +1 (415) 555-0192 or +91 98765 43210.', ''],
      'fancy-to-plain-text': ['𝐏𝐃𝐅𝐙𝐞𝐧 𝓝𝓸𝓽𝓱𝓲𝓷𝓰 𝔼𝕕𝕚𝕥𝕚𝕠𝕟 ⓐⓑⓒ', ''],
      'fancy-text-generator': ['PDFZen Nothing Edition 2026', ''],
      'upside-down-text': ['Hello World', ''],
      'smart-quotes': ['“Smart quotes” — it’s ‘working’!', ''],
      'whitespace-visualizer': ['Hello\tWorld\u00A0Here   End', ''],
      'lorem-ipsum': ['3', '']
    };

    const [defA, defB] = DEFAULTS[id] || ['PDFZen makes every workflow 10x faster!\nPDFZen makes every workflow 10x faster!\n  Clean text  with   extra spaces.', ''];
    const needsB = ['find-replace', 'text-diff', 'markdown-diff'].includes(id);

    mountTextTransformTool(container, {
      inputLabel: id === 'lorem-ipsum' ? 'Paragraph Count (1-50)' : 'Text Input',
      secondaryLabel: needsB ? (id === 'find-replace' ? 'Find => Replace' : 'Modified Text') : null,
      defaultInput: defA,
      defaultSecondary: defB,
      outputLabel: 'Output Result',
      actionLabel: `Run ${tool.name}`,
      outputFilename: id.includes('markdown-to-html') ? 'output.html' : id.includes('markdown') ? 'output.md' : `${id}.txt`,
      controlsHtml: id === 'find-replace'
        ? `<div class="flex flex-wrap items-center gap-4 text-xs font-bold"><label class="flex items-center gap-1.5"><input type="checkbox" id="k-fr-regex"/> Regex mode</label><label class="flex items-center gap-1.5"><input type="checkbox" id="k-fr-case" checked/> Case-sensitive</label></div>`
        : '',
      transformFn: async (a, b) => {
        const lines = String(a || '').replace(/\r\n/g, '\n').split('\n');
        switch (id) {
          case 'markdown-editor':
          case 'markdown-preview':
          case 'markdown-to-html': {
            const h = P.markdownToHtml(a);
            return { text: h, html: `<div class="p-4 rounded-xl border-2 border-black bg-white text-black max-h-72 overflow-auto">${h}</div>`, filename: 'markdown.html' };
          }
          case 'html-to-markdown':
            return a.replace(/<h([1-6])[^>]*>(.*?)<\/h\1>/gi, (_, n, t) => '#'.repeat(Number(n)) + ' ' + t + '\n\n')
              .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
              .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
              .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
              .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
              .replace(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
              .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
              .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
              .replace(/<[^>]+>/g, '').trim();
          case 'markdown-toc':
            return lines.map(l => l.match(/^(#{1,6})\s+(.*)$/)).filter(Boolean)
              .map(m => `${'  '.repeat(m[1].length - 1)}- [${m[2]}](#${m[2].toLowerCase().replace(/[^a-z0-9]+/g, '-')})`).join('\n') || 'No headings found.';
          case 'markdown-link-extractor':
            return Array.from(a.matchAll(/!?\[([^\]]*)\]\(([^)]+)\)/g)).map(m => `${m[1] || 'link'} -> ${m[2]}`).join('\n') || 'No Markdown links found.';
          case 'markdown-formatter':
            return lines.map(l => l.replace(/^(#{1,6})\s*/, '$1 ').replace(/^[*+]\s+/, '- ').trimEnd()).join('\n');
          case 'text-cleaner': return Array.from(new Set(lines.map(l => l.trim().replace(/\s+/g, ' ')).filter(Boolean))).join('\n');
          case 'text-analyzer':
          case 'word-counter':
          case 'character-counter':
          case 'reading-time':
          case 'sentence-counter':
          case 'paragraph-counter':
          case 'line-counter': {
            const w = wordsOf(a).length;
            const sents = a.split(/[.!?]+/).filter(x => x.trim()).length;
            const paras = a.split(/\n\s*\n/).filter(x => x.trim()).length;
            const bytes = new TextEncoder().encode(a).length;
            return `Words            : ${w}\nChars (total)    : ${Array.from(a).length}\nChars (no space) : ${Array.from(a.replace(/\s/g, '')).length}\nUTF-8 Bytes      : ${bytes}\nLines            : ${lines.length} (blank: ${lines.filter(l => !l.trim()).length})\nParagraphs       : ${paras}\nSentences        : ${sents}\nReading Time     : ~${w === 0 ? 0 : Math.max(1, Math.ceil(w / 220))} min\nSpeaking Time    : ~${w === 0 ? 0 : Math.max(1, Math.ceil(w / 140))} min`;
          }
          case 'remove-duplicate-lines': return Array.from(new Set(lines)).join('\n');
          case 'sort-lines': return [...lines].sort((x, y) => x.localeCompare(y, undefined, { numeric: true })).join('\n');
          case 'reverse-lines': return [...lines].reverse().join('\n');
          case 'remove-empty-lines': return lines.filter(l => l.trim().length > 0).join('\n');
          case 'shuffle-lines': {
            const arr = [...lines];
            for (let i = arr.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            return arr.join('\n');
          }
          case 'trim-whitespace': return lines.map(l => l.trim()).join('\n');
          case 'remove-extra-spaces': return lines.map(l => l.replace(/[ \t]+/g, ' ').trim()).join('\n');
          case 'strip-html-tags': {
            const doc = new DOMParser().parseFromString(a, 'text/html');
            return doc.body?.textContent || '';
          }
          case 'smart-quotes': return a.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--').replace(/–/g, '-');
          case 'extract-urls': return (a.match(/https?:\/\/[^\s"'<>]+/g) || []).join('\n') || 'None found';
          case 'extract-emails': return (a.match(/[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}/g) || []).join('\n') || 'None found';
          case 'extract-hashtags': return (a.match(/#[\p{L}\p{N}_]+/gu) || []).join('\n') || 'None found';
          case 'extract-mentions': return (a.match(/@[A-Za-z0-9_.-]+/g) || []).join('\n') || 'None found';
          case 'extract-numbers': return (a.match(/-?\d+(?:\.\d+)?/g) || []).join('\n') || 'None found';
          case 'extract-phone-numbers': return (a.match(/\+?\d[\d\s\-().]{7,}\d/g) || []).join('\n') || 'None found';
          case 'case-converter': {
            const toks = toTokens(a);
            return `UPPERCASE     : ${a.toUpperCase()}\nlowercase     : ${a.toLowerCase()}\nTitle Case    : ${toks.map(cap).join(' ')}\ncamelCase     : ${toks.map((w,i)=>i?cap(w):w.toLowerCase()).join('')}\nPascalCase    : ${toks.map(cap).join('')}\nsnake_case    : ${toks.map(w=>w.toLowerCase()).join('_')}\nkebab-case    : ${toks.map(w=>w.toLowerCase()).join('-')}\nCONSTANT_CASE : ${toks.map(w=>w.toUpperCase()).join('_')}`;
          }
          case 'camel-case': { const t = toTokens(a); return t.map((w, i) => i ? cap(w) : w.toLowerCase()).join(''); }
          case 'pascal-case': return toTokens(a).map(cap).join('');
          case 'snake-case': return toTokens(a).map(w => w.toLowerCase()).join('_');
          case 'kebab-case':
          case 'slug-generator': return toTokens(a).map(w => w.toLowerCase()).join('-');
          case 'constant-case': return toTokens(a).map(w => w.toUpperCase()).join('_');
          case 'dot-case': return toTokens(a).map(w => w.toLowerCase()).join('.');
          case 'path-case': return toTokens(a).map(w => w.toLowerCase()).join('/');
          case 'lowercase': return a.toLowerCase();
          case 'uppercase': return a.toUpperCase();
          case 'title-case': return a.replace(/(^|[\s\-_/])([a-zA-Z])/g, (_, sep, ch) => sep + ch.toUpperCase());
          case 'sentence-case': return a.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, c => c.toUpperCase());
          case 'lorem-ipsum': {
            const cnt = Math.min(50, Math.max(1, parseInt(a, 10) || 3));
            return Array.from({ length: cnt }, (_, p) => {
              const seg = Array.from({ length: 28 }, (__, w) => WORDS[(p * 11 + w) % WORDS.length]).join(' ');
              return seg.charAt(0).toUpperCase() + seg.slice(1) + '.';
            }).join('\n\n');
          }
          case 'text-diff':
          case 'markdown-diff': {
            const l2 = (b || '').replace(/\r\n/g, '\n').split('\n');
            let pfx = 0;
            while (pfx < lines.length && pfx < l2.length && lines[pfx] === l2[pfx]) pfx++;
            let sfx = 0;
            while (sfx < lines.length - pfx && sfx < l2.length - pfx && lines[lines.length - 1 - sfx] === l2[l2.length - 1 - sfx]) sfx++;
            const aMid = lines.slice(pfx, lines.length - sfx);
            const bMid = l2.slice(pfx, l2.length - sfx);
            const ops = [];
            for (let k = 0; k < pfx; k++) ops.push({ t: '=', s: lines[k] });
            if (aMid.length * bMid.length <= 250000) {
              const dp = Array.from({ length: aMid.length + 1 }, () => new Int32Array(bMid.length + 1));
              for (let i = aMid.length - 1; i >= 0; i--) {
                for (let j = bMid.length - 1; j >= 0; j--) {
                  dp[i][j] = aMid[i] === bMid[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
                }
              }
              let i = 0, j = 0;
              while (i < aMid.length && j < bMid.length) {
                if (aMid[i] === bMid[j]) { ops.push({ t: '=', s: aMid[i++] }); j++; }
                else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push({ t: '-', s: aMid[i++] });
                else ops.push({ t: '+', s: bMid[j++] });
              }
              while (i < aMid.length) ops.push({ t: '-', s: aMid[i++] });
              while (j < bMid.length) ops.push({ t: '+', s: bMid[j++] });
            } else {
              aMid.forEach(s => ops.push({ t: '-', s }));
              bMid.forEach(s => ops.push({ t: '+', s }));
            }
            for (let k = lines.length - sfx; k < lines.length; k++) ops.push({ t: '=', s: lines[k] });
            const out = ops.map(o => o.t === '=' ? `  ${o.s}` : `${o.t} ${o.s}`);
            const htmlLines = ops.map(o => o.t === '='
              ? `<div class="opacity-70">  ${esc(o.s)}</div>`
              : o.t === '-'
              ? `<div style="background:rgba(239,68,68,0.2);color:#fca5a5;">- ${esc(o.s)}</div>`
              : `<div style="background:rgba(163,230,53,0.2);color:#bef264;">+ ${esc(o.s)}</div>`);
            return { text: out.join('\n'), html: `<div class="p-3 rounded-xl border-2 border-black bg-black/40 font-mono text-xs max-h-48 overflow-auto">${htmlLines.join('')}</div>` };
          }
          case 'find-replace': {
            const spec = String(b ?? '');
            const sepIdx = spec.indexOf('=>');
            const find = sepIdx >= 0 ? spec.slice(0, sepIdx).trimEnd() : spec;
            const rawRep = sepIdx >= 0 ? spec.slice(sepIdx + 2) : '';
            const rep = rawRep.startsWith(' ') ? rawRep.slice(1) : rawRep;
            if (!find) return a;
            const useRegex = Boolean(document.getElementById('k-fr-regex')?.checked);
            const caseSensitive = document.getElementById('k-fr-case')?.checked !== false;
            if (find.startsWith('/') && find.lastIndexOf('/') > 0) {
              const lastSlash = find.lastIndexOf('/');
              const pattern = find.slice(1, lastSlash);
              const flags = find.slice(lastSlash + 1);
              if (/^[gimsuy]*$/.test(flags)) {
                const re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
                return a.replace(re, rep);
              }
            }
            if (useRegex) {
              return a.replace(new RegExp(find, caseSensitive ? 'g' : 'gi'), rep);
            }
            if (!caseSensitive) {
              const escRe = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              return a.replace(new RegExp(escRe, 'gi'), rep);
            }
            return a.split(find).join(rep);
          }
          case 'line-numbers': return lines.map((l, i) => `${String(i + 1).padStart(3, ' ')} | ${l}`).join('\n');
          case 'whitespace-visualizer': return a.replace(/ /g, '·').replace(/\t/g, '→   ').replace(/\u00A0/g, '[NBSP]').replace(/\n/g, '↵\n');
          case 'duplicate-word-finder': {
            const doubles = Array.from(a.matchAll(/\b(\w+)\s+\1\b/gi)).map(m => `"${m[0]}" at index ${m.index}`);
            const counts = new Map();
            wordsOf(a.toLowerCase()).forEach(w => counts.set(w, (counts.get(w) || 0) + 1));
            const top = Array.from(counts.entries()).filter(e => e[1] > 1).sort((x, y) => y[1] - x[1]).map(e => `${e[0]}: ${e[1]}×`);
            return `Consecutive doubles: ${doubles.length ? doubles.join(', ') : 'None'}\n\nRepeated words:\n${top.join('\n') || 'None'}`;
          }
          case 'repeated-phrase-finder': {
            const w = wordsOf(a.toLowerCase()), ngrams = new Map();
            for (let i = 0; i <= w.length - 3; i++) {
              const p = w.slice(i, i + 3).join(' ');
              ngrams.set(p, (ngrams.get(p) || 0) + 1);
            }
            return Array.from(ngrams.entries()).filter(e => e[1] > 1).map(e => `"${e[0]}" (${e[1]}×)`).join('\n') || 'No repeated 3-word phrases found.';
          }
          case 'fancy-text-generator': return P.FANCY_STYLES.map(s => `${s.name.padEnd(22)}: ${P.toFancyText(a, s.id)}`).join('\n');
          case 'bold-text-generator': return P.toFancyText(a, 'bold');
          case 'italic-text-generator': return P.toFancyText(a, 'italic');
          case 'cursive-text-generator': return P.toFancyText(a, 'script');
          case 'strikethrough-text': return P.toFancyText(a, 'strike');
          case 'upside-down-text': return P.toFancyText(a, 'upsidedown');
          case 'small-caps-text': return P.toFancyText(a, 'smallcaps');
          case 'bubble-text': return P.toFancyText(a, 'bubble');
          case 'fancy-to-plain-text': return P.fancyToPlainText(a);
          default: throw new Error(`No implementation registered for tool "${id}".`);
        }
      }
    });
  }

  window.KitTextEngine = { mount: mountTextTool };
})();
