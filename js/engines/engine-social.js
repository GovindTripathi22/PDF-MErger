/**
 * Social Media Studio & Formatter Engine (17 PDFZen Social Tools)
 * Live Visual Platform Canvas Studios with Safe-Area Overlays, Word-Wrapping, Optional Photo Backdrop
 * + Visual Character Limit Bars & Thread/Hashtag Formatters.
 */
(function () {
  const { esc, mountTextTransformTool, canvasToBlob, loadImageFromFile } = window.KitUI;

  const PLATFORMS = {
    'social-image-maker': [1200, 1200, 'Universal Post (1200×1200)'],
    'social-image-resizer': [1080, 1080, 'Auto Resized Post'],
    'instagram-post-image': [1080, 1080, 'Instagram Square (1080×1080)'],
    'instagram-story-image': [1080, 1920, 'IG Story Safe Zone (1080×1920)'],
    'x-post-image': [1600, 900, 'X / Twitter Feed (1600×900)'],
    'x-header-image': [1500, 500, 'X / Twitter Header (1500×500)'],
    'linkedin-post-image': [1200, 627, 'LinkedIn Post (1200×627)'],
    'linkedin-banner-image': [1584, 396, 'LinkedIn Banner (1584×396)'],
    'youtube-thumbnail-image': [1280, 720, 'YouTube Thumbnail (1280×720)'],
    'youtube-banner-image': [2560, 1440, 'YouTube Channel Art (2560×1440)'],
    'og-image-maker': [1200, 630, 'Open Graph Link Card (1200×630)'],
    'profile-picture-maker': [800, 800, 'Circular / Square Avatar (800×800)']
  };

  function wrapLines(ctx, text, maxW, maxLines = 4) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
        if (lines.length >= maxLines) break;
      } else {
        cur = test;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  function buildSafeZoneOverlayHtml(id, showSafe) {
    if (!showSafe) return '';
    // Percentage-based preview-only CSS overlays matching platform crop/UI zones; NEVER rendered into exported PNG
    const zones = {
      'instagram-story-image': { top: '14%', bottom: '18%', left: '6%', right: '6%', label: 'IG Story UI-Safe Zone (14% top / 18% bottom)' },
      'x-header-image': { top: '12%', bottom: '18%', left: '16%', right: '6%', label: 'X Header Avatar-Safe Zone' },
      'linkedin-banner-image': { top: '10%', bottom: '14%', left: '22%', right: '6%', label: 'LinkedIn Banner Safe Zone' },
      'youtube-banner-image': { top: '29%', bottom: '29%', left: '20%', right: '20%', label: 'YouTube TV/Desktop/Mobile Safe Area (1546×423)' }
    };
    const z = zones[id];
    if (!z) return '';
    return `<div data-safe-guide-overlay="true" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none;border-radius:0.75rem;overflow:hidden;">
      <div style="position:absolute;top:${z.top};bottom:${z.bottom};left:${z.left};right:${z.right};border:2px dashed #facc15;box-shadow:0 0 0 9999px rgba(0,0,0,0.32);">
        <span style="position:absolute;top:4px;left:4px;background:rgba(0,0,0,0.78);color:#facc15;font:700 9px/1.2 monospace;padding:2px 5px;border-radius:3px;">${esc(z.label)}</span>
      </div>
    </div>`;
  }

  function mountSocialTool(tool, container) {
    const id = tool.id;
    const spec = PLATFORMS[id];

    if (spec) {
      let [baseW, baseH, baseLabel] = spec;
      let uploadedBgImg = null;

      const sizeSelector = id === 'social-image-resizer'
        ? `<label>Target Preset: <select id="k-soc-dim" class="px-2 py-1 rounded border-2 border-black bg-black/15">
            <option value="1080x1080">1080×1080 (Square)</option>
            <option value="1200x630">1200×630 (OG Card)</option>
            <option value="1080x1920">1080×1920 (Story 9:16)</option>
            <option value="1600x900">1600×900 (X Feed 16:9)</option>
            <option value="1280x720">1280×720 (YouTube HD)</option>
          </select></label>`
        : '';

      const studio = mountTextTransformTool(container, {
        inputLabel: 'Headline | Subheadline',
        outputLabel: 'Exported Social Creative & Live Preview',
        defaultInput: 'SHIPPED 572+ FREE TOOLS | Zero server uploads. 100% browser RAM.',
        actionLabel: `Render ${baseLabel} PNG`,
        outputFilename: `${id}.png`,
        controlsHtml: `
          <div class="flex flex-wrap gap-3 text-xs font-bold items-center w-full">
            <label>Style: <select id="k-soc-style" class="px-2 py-1 rounded border-2 border-black bg-black/15">
              <option value="nothing">Nothing Matrix</option>
              <option value="gradient">Candy Gradient</option>
              <option value="brutal">Neo-Brutalism</option>
            </select></label>
            ${sizeSelector}
            <label>Accent: <input id="k-soc-col" type="color" value="#D71921"/></label>
            <label>BG: <input id="k-soc-bg" type="color" value="#09090b"/></label>
            <label><input type="checkbox" id="k-soc-safe" checked/> Safe-Area Guides</label>
            <label class="cursor-pointer px-2.5 py-1 rounded border-2 border-black bg-brand-cyan text-black">
              Upload Photo BG
              <input id="k-soc-file" type="file" accept="image/*" class="hidden"/>
            </label>
          </div>`,
        transformFn: async (inp, _secondary, _container, outEl) => {
          let w = baseW, h = baseH, label = baseLabel;
          const dimVal = document.getElementById('k-soc-dim')?.value;
          if (dimVal && dimVal.includes('x')) {
            const [dw, dh] = dimVal.split('x').map(Number);
            if (dw > 0 && dh > 0) { w = dw; h = dh; label = `Resized (${w}×${h})`; }
          }

          const parts = String(inp || '').split('|').map(s => s.trim());
          const head = parts[0] || 'Headline';
          const sub = parts.slice(1).join(' | ');
          const col = document.getElementById('k-soc-col')?.value || '#D71921';
          const bg = document.getElementById('k-soc-bg')?.value || '#09090b';
          const styleMode = document.getElementById('k-soc-style')?.value || 'nothing';
          const showSafe = document.getElementById('k-soc-safe')?.checked;

          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const ctx = c.getContext('2d');

          if (styleMode === 'gradient') {
            const gr = ctx.createLinearGradient(0, 0, w, h);
            gr.addColorStop(0, bg);
            gr.addColorStop(1, col);
            ctx.fillStyle = gr;
            ctx.fillRect(0, 0, w, h);
          } else {
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);
          }

          if (uploadedBgImg) {
            const scale = Math.max(w / Math.max(1, uploadedBgImg.width), h / Math.max(1, uploadedBgImg.height));
            const dw = uploadedBgImg.width * scale, dh = uploadedBgImg.height * scale;
            ctx.drawImage(uploadedBgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.fillRect(0, 0, w, h);
          }

          // Dot matrix motif
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          const step = Math.max(24, Math.round(w / 36));
          for (let y = step; y < h; y += step) for (let x = step; x < w; x += step) {
            ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
          }

          // Accent frame / neo-brutal badge / avatar circle
          ctx.fillStyle = col;
          if (id === 'profile-picture-maker') {
            ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.42, 0, Math.PI * 2);
            ctx.strokeStyle = col; ctx.lineWidth = Math.max(10, Math.round(w * 0.025)); ctx.stroke();
            ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.41, 0, Math.PI * 2);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(4, Math.round(w * 0.01)); ctx.stroke();
          } else if (styleMode === 'brutal') {
            const bx = Math.round(w * 0.06), by = Math.round(h * 0.14), bw = Math.round(w * 0.88), bh = Math.round(h * 0.72);
            ctx.fillStyle = '#000000'; ctx.fillRect(bx + 14, by + 14, bw, bh);
            ctx.fillStyle = '#18181b'; ctx.fillRect(bx, by, bw, bh);
            ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.strokeRect(bx, by, bw, bh);
          } else {
            ctx.fillRect(Math.round(w * 0.06), Math.round(h * 0.16), Math.max(12, Math.round(w * 0.012)), Math.round(h * 0.68));
          }

          // Safe-area guide is rendered ONLY as a CSS overlay in preview DOM, NEVER baked into exported PNG
          const hasSafeZone = Boolean(showSafe && (id === 'x-header-image' || id === 'linkedin-banner-image' || id === 'youtube-banner-image' || id === 'instagram-story-image'));
          if (outEl) {
            if (hasSafeZone) outEl.dataset.safeGuideOverlay = 'true';
            else delete outEl.dataset.safeGuideOverlay;
          }

          const isAvatar = id === 'profile-picture-maker';
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = isAvatar ? 'center' : 'left';
          ctx.textBaseline = 'middle';
          const tx = isAvatar ? w / 2 : Math.round(w * 0.11);
          const maxTextW = isAvatar ? w * 0.72 : w * 0.78;
          const fontSize = Math.max(26, Math.round(Math.min(w, h) * (isAvatar ? 0.11 : 0.09)));
          ctx.font = `900 ${fontSize}px sans-serif`;
          const headLines = wrapLines(ctx, head, maxTextW, 3);
          const lineH = fontSize * 1.15;
          const startY = h * 0.44 - ((headLines.length - 1) * lineH) / 2;
          headLines.forEach((ln, idx) => ctx.fillText(ln, tx, startY + idx * lineH, maxTextW));

          if (sub) {
            ctx.fillStyle = '#e4e4e7';
            const subSz = Math.max(18, Math.round(fontSize * 0.42));
            ctx.font = `bold ${subSz}px monospace`;
            const subLines = wrapLines(ctx, sub, maxTextW, 2);
            const subStartY = startY + headLines.length * lineH + subSz * 0.6;
            subLines.forEach((ln, idx) => ctx.fillText(ln, tx, subStartY + idx * (subSz * 1.25), maxTextW));
          }

          const blob = await canvasToBlob(c, 'image/png');
          const previewUrl = c.toDataURL('image/png');
          const safeOverlayHtml = buildSafeZoneOverlayHtml(id, hasSafeZone);
          return {
            text: `Rendered ${label} (${w}×${h}px, ${blob.size.toLocaleString()} bytes PNG).${hasSafeZone ? ' Safe-area guide is preview-only and excluded from exported PNG.' : ''}`,
            html: `
              <div class="boxy-card p-3 flex flex-col items-center gap-2 mt-2" style="background:var(--card-bg-alt)">
                <div class="relative inline-block max-w-full">
                  <img src="${previewUrl}" alt="${esc(label)} preview" class="max-h-72 w-auto rounded-xl border-2 border-black shadow block"/>
                  ${safeOverlayHtml}
                </div>
                <div class="text-[11px] font-mono opacity-80">${esc(label)} • ${w}×${h} px • PNG (${blob.size.toLocaleString()} B)</div>
              </div>`,
            blob,
            filename: `${id}.png`
          };
        }
      });

      const fileInp = container.querySelector('#k-soc-file');
      if (fileInp) {
        fileInp.onchange = async () => {
          if (fileInp.files?.[0]) {
            uploadedBgImg = await loadImageFromFile(fileInp.files[0]);
            studio.run();
          }
        };
      }
      return;
    }

    const DEFAULTS = {
      'social-character-counter': 'Shipping PDFZen + Nothing OS inspired 572+ free tools today! Every file stays inside your browser RAM. Zero uploads. #Privacy #WebAssembly',
      'caption-formatter': 'Day 1 shipping 572+ client-side tools!\n\nEvery single file stays in browser RAM.\n\n#pdfzen #nothingos #webdev',
      'line-break-formatter': 'Line one hook!\n\nLine two story.\n\nLine three CTA.',
      'hashtag-formatter': 'nothing os, boxy design, client side pdf, webassembly tools',
      'thread-splitter': '1/ Building 572+ client-side tools without any server backend requires smart modular codecs. Canvas 2D handles image transformations, Web Audio handles spectral DSP and WAV export, WebCrypto powers AES-256-GCM and Ed25519 keys, and PDF-Lib plus PDF.js give full document control directly inside Chrome and Safari memory with complete privacy for every user.'
    };

    mountTextTransformTool(container, {
      inputLabel: 'Social Copy / Post Draft',
      outputLabel: 'Formatted Social Output',
      defaultInput: DEFAULTS[id] || '',
      actionLabel: `Format ${tool.name}`,
      outputFilename: `${id}.txt`,
      transformFn: async (txt) => {
        const cleanTxt = String(txt || '');
        if (id === 'social-character-counter') {
          const n = Array.from(cleanTxt).length;
          const words = cleanTxt.trim() ? cleanTxt.trim().split(/\s+/).length : 0;
          const limits = [['X / Twitter', 280], ['Instagram', 2200], ['LinkedIn', 3000], ['TikTok', 2200], ['YouTube Title', 100], ['SEO Meta', 160], ['SMS', 160]];
          const report = `Characters: ${n} | UTF-16 Units: ${cleanTxt.length} | Words: ${words}\n\n` +
            limits.map(([p, l]) => `${p.padEnd(14)}: ${n}/${l} (${n <= l ? `${l - n} left ✓` : `OVER by ${n - l} ✕`})`).join('\n');
          const barsHtml = `<div class="space-y-1.5 mt-2">${limits.map(([p, l]) => {
            const pct = Math.min(100, Math.round((n / l) * 100));
            const col = n > l ? '#ef4444' : pct > 80 ? '#facc15' : '#a3e635';
            return `<div class="text-[11px] font-mono"><div class="flex justify-between"><span>${esc(p)}</span><span>${n}/${l}</span></div><div class="w-full h-2 rounded-full bg-black/30 overflow-hidden"><div style="width:${pct}%;height:100%;background:${col}"></div></div></div>`;
          }).join('')}</div>`;
          return { text: report, html: barsHtml };
        }
        if (id === 'caption-formatter' || id === 'line-break-formatter') {
          return cleanTxt.replace(/\n\s*\n/g, '\n\u2800\n');
        }
        if (id === 'hashtag-formatter') {
          const tags = Array.from(new Set(cleanTxt.split(/[,\n]+/).map(s => s.trim()).filter(Boolean)))
            .map(t => '#' + t.replace(/^#+/, '').replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(''))
            .filter(t => t.length > 1);
          return tags.join(' ');
        }
        if (id === 'thread-splitter') {
          const words = cleanTxt.trim().split(/\s+/).filter(Boolean);
          if (!words.length) return '';
          const posts = []; let cur = '';
          words.forEach(w => {
            if (cur && (cur + ' ' + w).length > 250) { posts.push(cur.trim()); cur = w; }
            else cur += (cur ? ' ' : '') + w;
          });
          if (cur.trim()) posts.push(cur.trim());
          return posts.map((p, i) => `[${i + 1}/${posts.length}] ${p}`).join('\n\n---\n\n');
        }
        return cleanTxt;
      }
    });
  }

  window.KitSocialEngine = { mount: mountSocialTool };
})();
