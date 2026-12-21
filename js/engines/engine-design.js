/**
 * Design & CSS System Engine (37 PDFZen Design Tools + CSS Grid, Flexbox, Waves, PNG Textures & Contrast Matrix)
 */
(function () {
  const { esc, mountTextTransformTool, setLastResult, canvasToBlob, readFileAsBytes, mountFileTool, loadImageFromFile } = window.KitUI;

  function hexToRgb(hex, strict = false) {
    const raw = String(hex ?? '').trim();
    if (strict && !/^#?(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw)) {
      throw new Error(`Invalid hex color "${hex}". Use #RGB or #RRGGBB.`);
    }
    const clean = raw.replace(/^#/, '');
    if (!/^(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(clean)) {
      throw new Error(`Invalid hex color "${hex}". Use #RGB or #RRGGBB.`);
    }
    const full = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean;
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0, s = 0, l = (max + min) / 2;
    if (d) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
  }
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
      const k = (n + h / 30) % 12;
      const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }
  function relLum([r, g, b]) {
    const fn = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * fn(r) + 0.7152 * fn(g) + 0.0722 * fn(b);
  }
  function contrastRatio(h1, h2) {
    const l1 = relLum(hexToRgb(h1)), l2 = relLum(hexToRgb(h2));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function simColorBlindHex(hex, mat) {
    const [r, g, b] = hexToRgb(hex);
    const nr = Math.round(Math.max(0, Math.min(255, r * mat[0] + g * mat[1] + b * mat[2])));
    const ng = Math.round(Math.max(0, Math.min(255, r * mat[3] + g * mat[4] + b * mat[5])));
    const nb = Math.round(Math.max(0, Math.min(255, r * mat[6] + g * mat[7] + b * mat[8])));
    return '#' + [nr, ng, nb].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  function mountDesignTool(tool, container) {
    const id = tool.id;

    // 1. SVG Tools (File or Markup)
    if (id === 'svg-tools' || id === 'svg-optimizer' || id === 'svg-to-png' || id === 'svg-inspector') {
      const defSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240">\n  <!-- Editor comment -->\n  <rect width="120" height="120" rx="24" fill="#D71921"/>\n  <circle cx="60" cy="60" r="32" fill="#facc15" stroke="#000" stroke-width="5"/>\n</svg>';
      const svgControls = `<div class="flex flex-wrap items-center gap-3 text-xs font-bold">
        <label class="btn-boxy px-3 py-1.5 bg-brand-cyan text-black cursor-pointer inline-flex items-center gap-1.5"><span>📁 Upload .SVG</span><input id="k-svg-up" type="file" accept=".svg,image/svg+xml" class="hidden"/></label>
        ${id === 'svg-to-png' ? `<label>Scale: <select id="k-svg-sc" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="1">1x</option><option value="2" selected>2x</option><option value="4">4x</option></select></label>` : ''}
      </div>`;
      const studio = mountTextTransformTool(container, {
        inputLabel: 'SVG XML Source',
        outputLabel: id === 'svg-to-png' ? 'PNG Conversion Result & Preview' : 'Optimized / Inspected SVG',
        defaultInput: defSvg,
        controlsHtml: svgControls,
        actionLabel: `Run ${tool.name}`,
        outputFilename: id === 'svg-to-png' ? 'vector.png' : 'output.svg',
        transformFn: async (svgSrc) => {
          const safeSrc = String(svgSrc || '').trim() || defSvg;
          const doc = new DOMParser().parseFromString(safeSrc, 'image/svg+xml');
          const svg = doc.documentElement;
          const scripts = doc.querySelectorAll('script').length + (/\bon\w+\s*=/i.test(safeSrc) ? 1 : 0);
          const cleanDoc = new DOMParser().parseFromString(safeSrc, 'image/svg+xml');
          cleanDoc.querySelectorAll('script, foreignObject, iframe, object, embed, link, meta').forEach(el => el.remove());
          cleanDoc.querySelectorAll('*').forEach(el => {
            Array.from(el.attributes).forEach(attr => {
              const name = attr.name.toLowerCase();
              const val = String(attr.value || '').trim().replace(/[\s\x00-\x1f]+/g, '').toLowerCase();
              if (name.startsWith('on')) el.removeAttribute(attr.name);
              else if ((name === 'href' || name === 'xlink:href' || name === 'src') && (/^(javascript|vbscript):/.test(val) || val.startsWith('data:text/html'))) {
                el.removeAttribute(attr.name);
              }
            });
          });
          const sanitizedPreview = new XMLSerializer().serializeToString(cleanDoc.documentElement);
          if (id === 'svg-to-png') {
            const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
            const rawW = parseFloat(svg.getAttribute('width') || '');
            const rawH = parseFloat(svg.getAttribute('height') || '');
            const baseW = Number.isFinite(rawW) && rawW > 0 ? rawW : (vb.length === 4 && vb[2] > 0 ? vb[2] : 800);
            const baseH = Number.isFinite(rawH) && rawH > 0 ? rawH : (vb.length === 4 && vb[3] > 0 ? vb[3] : 600);
            const scale = Math.max(1, Math.min(4, parseInt(document.getElementById('k-svg-sc')?.value || '2', 10) || 2));
            const outW = Math.round(baseW * scale), outH = Math.round(baseH * scale);
            const sizedDoc = new DOMParser().parseFromString(sanitizedPreview, 'image/svg+xml');
            if (sizedDoc.documentElement && sizedDoc.documentElement.nodeName.toLowerCase() === 'svg') {
              sizedDoc.documentElement.setAttribute('width', String(outW));
              sizedDoc.documentElement.setAttribute('height', String(outH));
            }
            const serialized = new XMLSerializer().serializeToString(sizedDoc);
            const img = await loadImageFromFile(new Blob([serialized], { type: 'image/svg+xml' }));
            const c = document.createElement('canvas');
            c.width = outW; c.height = outH;
            c.getContext('2d').drawImage(img, 0, 0, outW, outH);
            const blob = await canvasToBlob(c, 'image/png');
            return {
              text: `Rasterized SVG -> PNG (${c.width}×${c.height}, ${blob.size.toLocaleString()} bytes)`,
              html: `<div class="p-3 bg-white/10 rounded-xl inline-block border-2 border-black"><img src="${c.toDataURL('image/png')}" alt="SVG PNG preview" class="max-h-48 rounded"/></div>`,
              blob,
              filename: 'rasterized.png'
            };
          }
          if (id === 'svg-optimizer') {
            const min = safeSrc.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
            return { text: min, html: `<div class="p-3 bg-white/10 rounded-xl inline-block max-w-full overflow-auto">${sanitizedPreview}</div>`, filename: 'optimized.svg' };
          }
          const vb = svg.getAttribute('viewBox') || 'none';
          const paths = doc.querySelectorAll('path,rect,circle,polygon,line').length;
          return {
            text: `viewBox: ${vb}\nShapes count: ${paths}\nSafety Report: ${scripts ? '⚠️ Script/event handler detected' : '✓ Safe (zero scripts)'}`,
            html: `<div class="p-3 bg-white rounded-xl inline-block max-w-full overflow-auto">${sanitizedPreview}</div>`,
            filename: 'svg-report.txt',
            mime: 'text/plain;charset=utf-8'
          };
        }
      });
      const upInp = container.querySelector('#k-svg-up');
      if (upInp && studio?.inA) {
        upInp.onchange = async () => {
          const f = upInp.files?.[0];
          if (!f) return;
          studio.inA.value = await f.text();
          studio.run();
        };
      }
      return;
    }

    // 2. Local Font File Inspector
    if (id === 'font-inspector') {
      mountFileTool(container, {
        accept: '.ttf,.otf,.woff,.woff2',
        allowNoFiles: true,
        buttonLabel: 'Inspect / Preview Font',
        defaultHint: 'Drop a .TTF / .OTF / .WOFF2 font file (or preview default specimen)',
        controlsHtml: `<input id="k-font-txt" value="The quick brown fox jumps over the lazy dog 0123456789" class="w-full px-3 py-2 rounded-xl border-2 border-black bg-black/15 font-bold text-xs"/>`,
        onFilesReady: async (files, outEl) => {
          const sample = document.getElementById('k-font-txt')?.value || 'Specimen 1234567890';
          let family = 'Space Grotesk';
          if (files.length) {
            const buf = await readFileAsBytes(files[0]);
            family = 'KitCustomFont_' + Date.now();
            const ff = new FontFace(family, buf);
            await ff.load();
            document.fonts.add(ff);
          }
          outEl.innerHTML = `<div class="boxy-card p-6 space-y-3" style="background:var(--card-bg);font-family:'${family}',sans-serif;"><div class="text-xs font-mono opacity-75">Loaded Family: ${esc(files[0]?.name || 'System Default')}</div><div class="text-3xl font-black">${esc(sample)}</div><div class="text-base">${esc(sample)}</div></div>`;
          setLastResult(new Blob([sample], { type: 'text/plain' }), 'font_specimen.txt', outEl.appendChild(document.createElement('div')));
        }
      });
      return;
    }

    // 3. Visual PNG Texture & SVG Wave Generators
    if (id === 'background-generator' || id === 'mesh-gradient-generator' || id === 'noise-texture-generator' || id === 'svg-wave-generator') {
      mountTextTransformTool(container, {
        inputLabel: 'Primary & Accent Hex Colors (comma separated)',
        outputLabel: 'CSS / SVG / PNG Output & Live Preview',
        defaultInput: '#050507, #D71921, #f43f5e, #06b6d4',
        actionLabel: `Generate ${tool.name}`,
        outputFilename: id === 'svg-wave-generator' ? 'wave.svg' : 'texture.png',
        transformFn: async (inp) => {
          const cols = String(inp || '').split(/[\s,]+/).filter(x => /^#[0-9a-fA-F]{3,6}$/.test(x));
          const c1 = cols[0] || '#050507', c2 = cols[1] || '#D71921', c3 = cols[2] || '#06b6d4';
          if (id === 'svg-wave-generator') {
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 220"><path fill="${c2}" d="M0,96L60,117.3C120,139,240,181,360,176C480,171,600,117,720,96C840,75,960,85,1080,101.3L1200,117L1200,220L0,220Z"/><path fill="${c3}" fill-opacity="0.55" d="M0,160L80,144C160,128,320,96,480,106.7C640,117,800,171,960,176C1120,181,1280,139,1360,117L1200,220L0,220Z"/></svg>`;
            return { text: svg, html: `<div class="rounded-xl overflow-hidden border-2 border-black">${svg}</div>`, blob: new Blob([svg], { type: 'image/svg+xml' }), filename: 'wave.svg' };
          }
          const c = document.createElement('canvas'); c.width = 800; c.height = 450;
          const ctx = c.getContext('2d');
          ctx.fillStyle = c1; ctx.fillRect(0, 0, 800, 450);
          if (id === 'noise-texture-generator') {
            const idata = ctx.getImageData(0, 0, 800, 450);
            for (let i = 0; i < idata.data.length; i += 4) {
              const v = Math.random() * 48;
              idata.data[i] = Math.min(255, idata.data[i] + v);
              idata.data[i + 1] = Math.min(255, idata.data[i + 1] + v);
              idata.data[i + 2] = Math.min(255, idata.data[i + 2] + v);
            }
            ctx.putImageData(idata, 0, 0);
          } else {
            const g1 = ctx.createRadialGradient(200, 140, 20, 200, 140, 380);
            g1.addColorStop(0, c2); g1.addColorStop(1, 'transparent');
            ctx.fillStyle = g1; ctx.fillRect(0, 0, 800, 450);
            const g2 = ctx.createRadialGradient(620, 320, 20, 620, 320, 380);
            g2.addColorStop(0, c3); g2.addColorStop(1, 'transparent');
            ctx.fillStyle = g2; ctx.fillRect(0, 0, 800, 450);
          }
          const blob = await canvasToBlob(c, 'image/png');
          const previewUrl = c.toDataURL('image/png');
          return {
            text: `Generated 800×450 PNG (${blob.size.toLocaleString()} bytes)`,
            html: `<div class="boxy-card p-3 flex justify-center mt-2" style="background:var(--card-bg-alt)"><img src="${previewUrl}" alt="Generated texture preview" class="max-h-56 w-auto rounded-xl border-2 border-black shadow"/></div>`,
            blob,
            filename: `${id}.png`
          };
        }
      });
      return;
    }

    const DEFAULTS = {
      'color-tools': ['#D71921', ''],
      'palette-generator': ['#f43f5e', ''],
      'gradient-generator': ['#f43f5e, #facc15', '135deg'],
      'css-shadow': ['6px 6px 0px #000000', ''],
      'border-radius': ['24px 8px 24px 8px', ''],
      'contrast-checker': ['#ffffff', '#D71921'],
      'palette-contrast-matrix': ['#09090b, #ffffff, #D71921, #facc15', ''],
      'type-scale': ['16', '1.25'],
      'font-pairing': ['DotGothic16 + Space Grotesk', ''],
      'spacing-calculator': ['8px', ''],
      'text-shadow-generator': ['3px 3px 0px #000000', '#facc15'],
      'glassmorphism-generator': ['rgba(255,255,255,0.12)', '16px'],
      'neumorphism-generator': ['#e0e5ec', ''],
      'neo-brutalism-generator': ['#facc15', '#000000'],
      'css-button-generator': ['#a3e635', '#000000'],
      'css-blob-generator': ['62% 38% 46% 54% / 60% 42% 58% 40%', ''],
      'css-noise-generator': ['0.08', ''],
      'clamp-generator': ['16, 40', '375, 1280'],
      'responsive-font-calculator': ['14, 24', '375, 1200'],
      'color-blindness-simulator': ['#D71921', ''],
      'pattern-generator': ['#a3e635', 'dots'],
      'css-pattern-generator': ['#D71921', '20px'],
      'px-to-rem': ['24', '16'],
      'viewport-calculator': ['1440', '900'],
      'grid-calculator': ['16, 24, 48, 60', '8'],
      'golden-ratio': ['1000', ''],
      'css-grid-generator': ['3, 2', '16px'],
      'flexbox-playground': ['space-between', 'center']
    };
    const [defA, defB] = DEFAULTS[id] || ['#a3e635', ''];
    const needsB = ['gradient-generator','contrast-checker','text-shadow-generator','glassmorphism-generator','neo-brutalism-generator','css-button-generator','clamp-generator','responsive-font-calculator','px-to-rem','viewport-calculator','grid-calculator','css-grid-generator','flexbox-playground','type-scale','pattern-generator','css-pattern-generator'].includes(id);

    mountTextTransformTool(container, {
      inputLabel: 'Design Parameters / Value',
      secondaryLabel: needsB ? 'Secondary Parameter / Base' : null,
      defaultInput: defA, defaultSecondary: defB,
      outputLabel: 'CSS / Visual Output',
      actionLabel: `Generate ${tool.name}`,
      outputFilename: `${id}.css`,
      transformFn: async (a, b) => {
        if (id === 'color-tools') {
          const rgb = hexToRgb(a), hsl = rgbToHsl(...rgb);
          return {
            text: `HEX : ${a.trim()}\nRGB : rgb(${rgb.join(', ')})\nHSL : hsl(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%)\nCSS : --brand: ${a.trim()};`,
            html: `<div class="h-14 rounded-xl border-2 border-black" style="background:${esc(a.trim() || '#D71921')}"></div>`
          };
        }
        if (id === 'color-blindness-simulator') {
          const base = a.trim() || '#D71921';
          const sims = [
            ['Original', base],
            ['Protanopia', simColorBlindHex(base, [0.567,0.433,0, 0.558,0.442,0, 0,0.242,0.758])],
            ['Deuteranopia', simColorBlindHex(base, [0.625,0.375,0, 0.7,0.3,0, 0,0.3,0.7])],
            ['Tritanopia', simColorBlindHex(base, [0.95,0.05,0, 0,0.433,0.567, 0,0.475,0.525])],
            ['Achromatopsia', simColorBlindHex(base, [0.299,0.587,0.114, 0.299,0.587,0.114, 0.299,0.587,0.114])]
          ];
          return {
            text: sims.map(([n, h]) => `${n.padEnd(15)}: ${h}`).join('\n'),
            html: `<div class="grid grid-cols-5 gap-2">${sims.map(([n, h]) => `<div class="text-center"><div class="h-12 rounded-lg border-2 border-black" style="background:${h}"></div><div class="text-[10px] font-mono mt-1">${n}<br/>${h}</div></div>`).join('')}</div>`
          };
        }
        if (id === 'palette-generator') {
          const [h, s, l] = rgbToHsl(...hexToRgb(a));
          const sw = [hslToHex(h, s, l), hslToHex(h + 30, s, l), hslToHex(h + 180, s, l), hslToHex(h + 120, s, l), hslToHex(h, s, Math.min(92, l + 25)), hslToHex(h, s, Math.max(12, l - 25))];
          return {
            text: sw.map((c, i) => `--swatch-${i + 1}: ${c};`).join('\n'),
            html: `<div class="flex gap-2">${sw.map(c => `<div class="flex-1 h-12 rounded-lg border-2 border-black text-[10px] font-mono font-black flex items-end p-1" style="background:${c};color:#000">${c}</div>`).join('')}</div>`
          };
        }
        if (id === 'contrast-checker') {
          const fg = a.trim() || '#ffffff', bg = b.trim() || '#000000';
          const ratio = contrastRatio(fg, bg);
          return {
            text: `Contrast Ratio: ${ratio.toFixed(2)}:1\nWCAG AA Normal (>=4.5): ${ratio >= 4.5 ? 'PASS ✓' : 'FAIL ✕'}\nWCAG AAA Normal (>=7.0): ${ratio >= 7 ? 'PASS ✓' : 'FAIL ✕'}`,
            html: `<div class="p-4 rounded-xl border-2 border-black font-black text-center" style="background:${esc(bg)};color:${esc(fg)}">Preview Sample Text (${ratio.toFixed(2)}:1)</div>`
          };
        }
        if (id === 'palette-contrast-matrix') {
          const cols = String(a || '').split(/[\s,]+/).filter(Boolean).slice(0, 6);
          if (!cols.length) return 'Provide 2+ hex colors separated by commas.';
          const txt = cols.flatMap(fg => cols.map(bg => `${fg} on ${bg}: ${contrastRatio(fg, bg).toFixed(2)}:1`)).join('\n');
          const tbl = `<div class="overflow-auto"><table class="w-full text-[10px] font-mono border-collapse"><tr><th>FG \\ BG</th>${cols.map(bg => `<th class="p-1 border border-black/30">${esc(bg)}</th>`).join('')}</tr>${cols.map(fg => `<tr><th class="p-1 border border-black/30">${esc(fg)}</th>${cols.map(bg => { const r = contrastRatio(fg, bg); return `<td class="p-1.5 text-center font-bold border border-black/30" style="background:${esc(bg)};color:${esc(fg)}">${r.toFixed(1)} ${r >= 4.5 ? '✓' : '✕'}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
          return { text: txt, html: tbl };
        }
        if (id === 'px-to-rem') {
          const px = parseFloat(a) || 0, base = Math.max(1, parseFloat(b) || 16);
          return `${px}px = ${(px / base).toFixed(4)}rem (root ${base}px)`;
        }
        if (id === 'clamp-generator' || id === 'responsive-font-calculator') {
          const [minPx = 16, maxPx = 40] = a.split(',').map(Number);
          const [minW = 375, maxW = 1280] = (b || '375,1280').split(',').map(Number);
          const span = (maxW - minW) || 1;
          const slope = (maxPx - minPx) / span;
          const yInt = (minPx - slope * minW) / 16;
          return `font-size: clamp(${(minPx / 16).toFixed(3)}rem, ${yInt.toFixed(4)}rem + ${(slope * 100).toFixed(4)}vw, ${(maxPx / 16).toFixed(3)}rem);`;
        }
        if (id === 'golden-ratio') {
          const total = parseFloat(a) || 1000, phi = 1.6180339887;
          return `Total: ${total}\nMajor (A): ${(total / phi).toFixed(2)}\nMinor (B): ${(total - total / phi).toFixed(2)}\nRatio A/B: ${phi.toFixed(4)}`;
        }
        if (id === 'grid-calculator') {
          const unit = Math.max(1, parseFloat(b) || 8);
          return a.split(/[\s,]+/).map(Number).filter(Number.isFinite).map(v => `${v}px -> snapped: ${Math.round(v / unit) * unit}px`).join('\n');
        }
        if (id === 'spacing-calculator') {
          const base = Math.max(1, parseFloat(a) || 8);
          return [0.25, 0.5, 1, 1.5, 2, 3, 4, 6, 8].map((m, idx) => `--space-${idx + 1}: ${(base * m).toFixed(1).replace(/\.0$/, '')}px; /* ${m}x */`).join('\n');
        }
        if (id === 'type-scale') {
          const base = Math.max(8, parseFloat(a) || 16), r = Math.max(1.05, Math.min(2.5, parseFloat(b) || 1.25));
          const names = ['xs','sm','base','lg','xl','2xl','3xl','4xl'];
          const rows = names.map((n, i) => [n, (base * Math.pow(r, i - 2))]);
          return {
            text: rows.map(([n, px]) => `--text-${n}: ${px.toFixed(2)}px;`).join('\n'),
            html: `<div class="space-y-1 p-3 rounded-xl border border-black/30 bg-black/15">${rows.slice().reverse().map(([n, px]) => `<div style="font-size:${Math.min(42, Math.round(px))}px;line-height:1.15" class="font-bold truncate">${n}: PDFZen Typography (${px.toFixed(1)}px)</div>`).join('')}</div>`
          };
        }
        if (id === 'font-pairing') {
          const [rawHead = 'DotGothic16', rawBody = 'Space Grotesk'] = String(a || '').split('+').map(s => s.trim());
          const safeCssFont = (f) => String(f || '').replace(/['"\\;{}<>]/g, '').trim() || 'sans-serif';
          const headF = safeCssFont(rawHead), bodyF = safeCssFont(rawBody);
          return {
            text: `Heading Font: '${headF}'\nBody Font   : '${bodyF}'\n\nh1, h2 { font-family: '${headF}', monospace; }\nbody   { font-family: '${bodyF}', sans-serif; }`,
            html: `<div class="p-4 rounded-xl border-2 border-black bg-white text-black space-y-1"><div style="font-family:'${esc(headF)}',monospace;font-size:22px;font-weight:900;">${esc(headF)} Heading Specimen</div><div style="font-family:'${esc(bodyF)}',sans-serif;font-size:13px;">Paired with ${esc(bodyF)} body copy for crisp technical readability.</div></div>`
          };
        }
        if (id === 'text-shadow-generator') {
          const col = b || '#facc15', sh = a || '3px 3px 0px #000000';
          return {
            text: `color: ${col};\ntext-shadow: ${sh};`,
            html: `<div class="p-4 rounded-xl border-2 border-black bg-neutral-900 text-center text-2xl font-black" style="color:${esc(col)};text-shadow:${esc(sh)};">PDFZen Text Shadow</div>`
          };
        }
        if (id === 'css-noise-generator') {
          const op = Math.min(1, Math.max(0.01, parseFloat(a) || 0.08));
          return {
            text: `.noise-overlay {\n  opacity: ${op};\n  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");\n}`,
            html: `<div class="h-14 rounded-xl border-2 border-black flex items-center justify-center text-xs font-mono" style="background:repeating-radial-gradient(#000 0 0.0001%,#222 0 0.0002%) 50% 0/2500px 2500px;opacity:${Math.max(0.25, op * 4)}">Noise Grain Layer (${op})</div>`
          };
        }
        if (id === 'viewport-calculator') {
          const w = parseFloat(a) || 1440, h = parseFloat(b) || 900;
          return `10vw = ${(w * 0.1).toFixed(1)}px\n50vw = ${(w * 0.5).toFixed(1)}px\n10vh = ${(h * 0.1).toFixed(1)}px\n10vmin = ${(Math.min(w, h) * 0.1).toFixed(1)}px`;
        }
        if (id === 'css-grid-generator') {
          const [rawC, rawR] = a.split(',').map(Number);
          const cols = Math.min(12, Math.max(1, Math.round(rawC || 3)));
          const rows = Math.min(12, Math.max(1, Math.round(rawR || 2)));
          const gapVal = String(b || '16px').trim();
          const css = `.grid-box {\n  display: grid;\n  grid-template-columns: repeat(${cols}, minmax(0, 1fr));\n  grid-template-rows: repeat(${rows}, auto);\n  gap: ${gapVal};\n}`;
          return { text: css, html: `<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:${esc(gapVal)};">${'<div class="p-2 bg-brand-lime text-black font-black text-xs rounded border-2 border-black text-center">Cell</div>'.repeat(cols * rows)}</div>` };
        }
        if (id === 'flexbox-playground') {
          const css = `.flex-box {\n  display: flex;\n  justify-content: ${a || 'space-between'};\n  align-items: ${b || 'center'};\n  gap: 12px;\n}`;
          return { text: css, html: `<div style="display:flex;justify-content:${esc(a)};align-items:${esc(b)};padding:12px;border:2px solid #000;border-radius:10px;background:#111;"><span class="px-3 py-1 bg-brand-yellow text-black font-bold text-xs rounded">A</span><span class="px-3 py-1 bg-brand-pink text-white font-bold text-xs rounded">B</span><span class="px-3 py-1 bg-brand-cyan text-black font-bold text-xs rounded">C</span></div>` };
        }
        const safeA = String(a || '').trim();
        const CSS_TEMPLATES = {
          'gradient-generator': { css: `background: linear-gradient(${b || '135deg'}, ${safeA || '#f43f5e, #facc15'});`, style: `background:linear-gradient(${esc(b || '135deg')}, ${esc(safeA || '#f43f5e, #facc15')});` },
          'css-shadow': { css: `box-shadow: ${safeA || 'none'};`, style: `background:var(--card-bg-alt);box-shadow:${esc(safeA || 'none')};` },
          'border-radius': { css: `border-radius: ${safeA || '0'};`, style: `background:#f43f5e;border-radius:${esc(safeA || '0')};` },
          'glassmorphism-generator': { css: `background: ${a};\nbackdrop-filter: blur(${b || '14px'});\nborder: 1px solid rgba(255,255,255,0.22);\nborder-radius: 20px;`, style: `background:${esc(a)};backdrop-filter:blur(${esc(b || '14px')});border:1px solid rgba(255,255,255,0.3);` },
          'neumorphism-generator': { css: `background: ${a};\nborder-radius: 24px;\nbox-shadow: 10px 10px 20px #bebebe, -10px -10px 20px #ffffff;`, style: `background:${esc(a)};color:#111;border-radius:24px;box-shadow:6px 6px 14px #999,-6px -6px 14px #fff;` },
          'neo-brutalism-generator': { css: `background: ${a};\nborder: 3px solid ${b || '#000'};\nbox-shadow: 6px 6px 0px ${b || '#000'};\nborder-radius: 16px;`, style: `background:${esc(a)};color:#000;border:3px solid ${esc(b || '#000')};box-shadow:5px 5px 0 #000;` },
          'css-button-generator': { css: `.btn { background:${a}; color:${b || '#000'}; padding:12px 24px; border:3px solid #000; border-radius:12px; font-weight:800; box-shadow:4px 4px 0 #000; }`, style: `background:${esc(a)};color:${esc(b || '#000')};border:3px solid #000;box-shadow:4px 4px 0 #000;` },
          'css-blob-generator': { css: `border-radius: ${a};`, style: `background:#c084fc;border-radius:${esc(a)};` },
          'css-pattern-generator': { css: `background-image: radial-gradient(${a} 1.5px, transparent 1.5px);\nbackground-size: ${b || '20px'} ${b || '20px'};`, style: `background-image:radial-gradient(${esc(a)} 2px, transparent 2px);background-size:${esc(b || '20px')} ${esc(b || '20px')};` },
          'pattern-generator': (() => {
            const pMode = String(b || 'dots').trim().toLowerCase();
            if (pMode === 'grid') return { css: `background-image: linear-gradient(${a}44 1px, transparent 1px), linear-gradient(90deg, ${a}44 1px, transparent 1px);\nbackground-size: 20px 20px;`, style: `background-image:linear-gradient(${esc(a)}66 1px, transparent 1px), linear-gradient(90deg, ${esc(a)}66 1px, transparent 1px);background-size:20px 20px;` };
            if (pMode === 'stripes') return { css: `background-image: repeating-linear-gradient(45deg, ${a}33 0 10px, transparent 10px 20px);`, style: `background-image:repeating-linear-gradient(45deg, ${esc(a)}55 0 10px, transparent 10px 20px);` };
            return { css: `background-image: radial-gradient(${a} 1.8px, transparent 1.8px);\nbackground-size: 16px 16px;`, style: `background-image:radial-gradient(${esc(a)} 2px, transparent 2px);background-size:16px 16px;` };
          })()
        };
        const t = CSS_TEMPLATES[id];
        if (!t) throw new Error(`No CSS generator implemented for tool "${id}".`);
        return { text: t.css, html: `<div class="h-16 rounded-xl flex items-center justify-center font-black text-xs" style="${t.style}">Live CSS Component Preview</div>` };
      }
    });
  }

  window.KitDesignEngine = { mount: mountDesignTool };
})();
