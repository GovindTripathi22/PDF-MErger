/**
 * Social Media Studio & Formatter Engine (All 17 Jellykit Social Tools)
 * Platform Canvas Studios with Safe-Area Overlays + Character/Thread/Hashtag Tools.
 */
(function () {
  const { mountTextTransformTool, canvasToBlob } = window.KitUI;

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

  function mountSocialTool(tool, container) {
    const id = tool.id;
    const spec = PLATFORMS[id];

    if (spec) {
      const [w, h, label] = spec;
      mountTextTransformTool(container, {
        inputLabel: 'Headline | Subheadline',
        outputLabel: 'Exported Social Creative Details',
        defaultInput: 'SHIPPED 575+ FREE TOOLS | Zero server uploads. 100% browser RAM.',
        actionLabel: `Render ${label} PNG`,
        outputFilename: `${id}.png`,
        controlsHtml: `
          <div class="flex flex-wrap gap-3 text-xs font-bold items-center">
            <label>Accent: <input id="k-soc-col" type="color" value="#D71921"/></label>
            <label>BG: <input id="k-soc-bg" type="color" value="#09090b"/></label>
            <label><input type="checkbox" id="k-soc-safe" checked/> Show Safe-Area Guides</label>
          </div>`,
        transformFn: async (inp) => {
          const [head = 'Headline', sub = ''] = inp.split('|').map(s => s.trim());
          const col = document.getElementById('k-soc-col')?.value || '#D71921';
          const bg = document.getElementById('k-soc-bg')?.value || '#09090b';
          const showSafe = document.getElementById('k-soc-safe')?.checked;

          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

          // Dot matrix motif
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          const step = Math.max(24, Math.round(w / 40));
          for (let y = step; y < h; y += step) for (let x = step; x < w; x += step) {
            ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
          }

          // Accent stripe / circle avatar frame
          ctx.fillStyle = col;
          if (id === 'profile-picture-maker') {
            ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.42, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillRect(Math.round(w * 0.06), Math.round(h * 0.14), 16, Math.round(h * 0.72));
          }

          if (showSafe && (id === 'x-header-image' || id === 'linkedin-banner-image' || id === 'youtube-banner-image' || id === 'instagram-story-image')) {
            ctx.strokeStyle = 'rgba(250,204,21,0.5)'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
            ctx.strokeRect(w * 0.15, h * 0.2, w * 0.7, h * 0.6);
            ctx.setLineDash([]);
          }

          ctx.fillStyle = '#ffffff';
          ctx.textAlign = id === 'profile-picture-maker' ? 'center' : 'left';
          const tx = id === 'profile-picture-maker' ? w / 2 : Math.round(w * 0.1);
          const fontSize = Math.max(28, Math.round(Math.min(w, h) * 0.095));
          ctx.font = `900 ${fontSize}px sans-serif`;
          ctx.fillText(head.slice(0, 36), tx, Math.round(h * 0.48));
          if (sub) {
            ctx.fillStyle = '#e4e4e7';
            ctx.font = `bold ${Math.round(fontSize * 0.45)}px monospace`;
            ctx.fillText(sub.slice(0, 64), tx, Math.round(h * 0.62));
          }
          const blob = await canvasToBlob(c, 'image/png');
          return { text: `Rendered ${label} (${w}×${h}px, ${blob.size.toLocaleString()} bytes PNG).`, blob, filename: `${id}.png` };
        }
      });
      return;
    }

    const DEFAULTS = {
      'social-character-counter': 'Shipping PDFZen + Nothing OS inspired 575+ free tools today! Every file stays inside your browser RAM. Zero uploads. #Privacy #WebAssembly',
      'caption-formatter': 'Day 1 shipping 575+ client-side tools!\n\nEvery single file stays in browser RAM.\n\n#pdfzen #nothingos #webdev',
      'line-break-formatter': 'Line one hook!\n\nLine two story.\n\nLine three CTA.',
      'hashtag-formatter': 'nothing os, boxy design, client side pdf, webassembly tools',
      'thread-splitter': '1/ Building 575 client-side tools without any server backend requires smart modular codecs. Canvas 2D handles image transformations, Web Audio handles spectral DSP and WAV export, WebCrypto powers AES-256-GCM and Ed25519 keys, and PDF-Lib plus PDF.js give full document control directly inside Chrome and Safari memory with complete privacy for every user.'
    };

    mountTextTransformTool(container, {
      inputLabel: 'Social Copy / Post Draft',
      outputLabel: 'Formatted Social Output',
      defaultInput: DEFAULTS[id] || '',
      actionLabel: `Format ${tool.name}`,
      outputFilename: `${id}.txt`,
      transformFn: async (txt) => {
        if (id === 'social-character-counter') {
          const n = txt.length;
          const limits = [['X / Twitter', 280], ['Instagram', 2200], ['LinkedIn', 3000], ['TikTok', 2200], ['YouTube Title', 100], ['SEO Meta', 160], ['SMS', 160]];
          return `Length: ${n} chars | Words: ${txt.trim().split(/\s+/).filter(Boolean).length}\n\n` +
            limits.map(([p, l]) => `${p.padEnd(14)}: ${n}/${l} (${n <= l ? `${l - n} left ✓` : `OVER by ${n - l} ✕`})`).join('\n');
        }
        if (id === 'caption-formatter' || id === 'line-break-formatter') {
          return txt.replace(/\n\s*\n/g, '\n\u2800\n');
        }
        if (id === 'hashtag-formatter') {
          const tags = Array.from(new Set(txt.split(/[,\n]+/).map(s => s.trim()).filter(Boolean)))
            .map(t => '#' + t.replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(''));
          return tags.join(' ');
        }
        if (id === 'thread-splitter') {
          const words = txt.trim().split(/\s+/);
          const posts = []; let cur = '';
          words.forEach(w => {
            if ((cur + ' ' + w).length > 250) { posts.push(cur.trim()); cur = w; }
            else cur += (cur ? ' ' : '') + w;
          });
          if (cur.trim()) posts.push(cur.trim());
          return posts.map((p, i) => `[${i + 1}/${posts.length}] ${p}`).join('\n\n---\n\n');
        }
        return txt;
      }
    });
  }

  window.KitSocialEngine = { mount: mountSocialTool };
})();
