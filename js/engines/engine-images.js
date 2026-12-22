/**
 * Complete Client-Side Image Suite Engine (87 PDFZen Image Tools)
 * Layered Live Photo Editor, Screenshot Studio & Mockups, Pixel Inpainting Watermark Remover,
 * Chroma-Key Green Screen, Signature Extractor, Background Removal, 21 Filters/Effects,
 * Batch Transforms (Resize/Convert/Compress/Rotate/Crop), GIF Maker, Multi-Size ICO & App Icons,
 * Sprite Sheets, ASCII Art, Color Extractor, Color Blindness & Lossless EXIF Inspector/Stripper.
 */
(function () {
  const { esc, readFileAsBytes, loadImageFromFile, canvasToBlob, setLastResult } = window.KitUI;
  const { parseImageMetadata, stripImageMetadataLossless, encodeAnimatedGif, canvasesToIcoBlob } = window.KitMediaCodecs;

  // Color Blindness 3x3 simulation matrices
  const CB_MATRICES = {
    protanopia: [0.567,0.433,0, 0.558,0.442,0, 0,0.242,0.758],
    deuteranopia: [0.625,0.375,0, 0.700,0.300,0, 0,0.300,0.700],
    tritanopia: [0.950,0.050,0, 0,0.433,0.567, 0,0.475,0.525],
    achromatopsia: [0.299,0.587,0.114, 0.299,0.587,0.114, 0.299,0.587,0.114]
  };

  function hexToRgb(hex) {
    const clean = (hex || '#ffffff').replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function applyPixelFilter(canvas, toolId, opts = {}) {
    const w = Math.max(1, canvas.width), h = Math.max(1, canvas.height);
    const ctx = canvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    if (toolId === 'blur-image') {
      const amt = Math.max(1, Math.min(40, parseFloat(opts.amount ?? 6) || 6));
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
      const tctx = tmp.getContext('2d');
      tctx.filter = `blur(${amt}px)`;
      tctx.drawImage(canvas, 0, 0);
      ctx.clearRect(0, 0, w, h); ctx.drawImage(tmp, 0, 0);
      return canvas;
    }

    if (toolId === 'pixel-art-maker' || toolId === 'image-pixelate') {
      const block = Math.max(2, Math.min(64, parseInt(opts.block || 12, 10) || 12));
      const smallW = Math.max(1, Math.floor(w / block)), smallH = Math.max(1, Math.floor(h / block));
      const tmp = document.createElement('canvas'); tmp.width = smallW; tmp.height = smallH;
      tmp.getContext('2d').drawImage(canvas, 0, 0, smallW, smallH);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(tmp, 0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      return canvas;
    }

    if (toolId === 'sharpen-image' || toolId === 'emboss-image' || toolId === 'edge-detection') {
      const src = new Uint8ClampedArray(d);
      const kernel = toolId === 'sharpen-image'
        ? [0,-1,0,-1,5,-1,0,-1,0]
        : toolId === 'emboss-image'
        ? [-2,-1,0,-1,1,1,0,1,2]
        : null;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = (y * w + x) * 4;
          if (toolId === 'edge-detection') {
            let gx = 0, gy = 0;
            const sobX = [-1,0,1,-2,0,2,-1,0,1], sobY = [-1,-2,-1,0,0,0,1,2,1];
            let k = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const si = ((y + dy) * w + (x + dx)) * 4;
                const lum = 0.299 * src[si] + 0.587 * src[si + 1] + 0.114 * src[si + 2];
                gx += lum * sobX[k]; gy += lum * sobY[k]; k++;
              }
            }
            const mag = Math.min(255, Math.hypot(gx, gy));
            d[i] = d[i + 1] = d[i + 2] = mag;
          } else {
            for (let c = 0; c < 3; c++) {
              let acc = 0, k = 0;
              for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) acc += src[((y + dy) * w + (x + dx)) * 4 + c] * kernel[k++];
              }
              d[i + c] = Math.max(0, Math.min(255, acc));
            }
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
      return canvas;
    }

    if (toolId === 'halftone-generator') {
      const step = Math.max(4, Math.min(32, parseInt(opts.dotSize || 10, 10) || 10));
      const src = new Uint8ClampedArray(d);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#09090b';
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const i = (Math.min(h - 1, y + (step >> 1)) * w + Math.min(w - 1, x + (step >> 1))) * 4;
          const lum = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
          const r = (1 - lum) * (step * 0.52);
          if (r > 0.6) { ctx.beginPath(); ctx.arc(x + step / 2, y + step / 2, r, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      return canvas;
    }

    const tol = Math.max(1, parseFloat(opts.tolerance ?? 55) || 55);
    const gamma = Math.max(0.1, Math.min(5, parseFloat(opts.gamma ?? 1.4) || 1.4));
    const levels = Math.max(2, Math.min(32, parseInt(opts.levels ?? 4, 10) || 4));
    const rawThresh = parseInt(opts.threshold ?? 128, 10);
    const thresh = Math.max(0, Math.min(255, Number.isFinite(rawThresh) ? rawThresh : 128));
    const tint = hexToRgb(opts.color || '#f43f5e');
    const c2 = hexToRgb(opts.color2 || '#facc15');
    const cbMat = CB_MATRICES[opts.cbType || 'deuteranopia'] || CB_MATRICES.deuteranopia;

    let bgCornerRef = [255, 255, 255];
    if (toolId === 'remove-background') {
      const pts = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map(([cx, cy]) => {
        const ci = (cy * w + cx) * 4;
        return [d[ci], d[ci + 1], d[ci + 2]];
      });
      const med = (idx) => {
        const arr = pts.map(p => p[idx]).sort((a, b) => a - b);
        return Math.round((arr[1] + arr[2]) / 2);
      };
      bgCornerRef = [med(0), med(1), med(2)];
    }

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (toolId === 'grayscale-image' || toolId === 'photo-to-sketch') {
        const v = toolId === 'photo-to-sketch' ? Math.min(255, Math.max(0, 255 - Math.abs(lum - 128) * 1.4)) : lum;
        d[i] = d[i + 1] = d[i + 2] = v;
      } else if (toolId === 'sepia-filter') {
        d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
        d[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
        d[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
      } else if (toolId === 'invert-image') {
        d[i] = 255 - r; d[i + 1] = 255 - g; d[i + 2] = 255 - b;
      } else if (toolId === 'solarize-image') {
        d[i] = r > 128 ? 255 - r : r;
        d[i + 1] = g > 128 ? 255 - g : g;
        d[i + 2] = b > 128 ? 255 - b : b;
      } else if (toolId === 'posterize-image') {
        const step = 255 / (levels - 1);
        d[i] = Math.round(r / step) * step;
        d[i + 1] = Math.round(g / step) * step;
        d[i + 2] = Math.round(b / step) * step;
      } else if (toolId === 'threshold-image') {
        const bw = lum >= thresh ? 255 : 0;
        d[i] = d[i + 1] = d[i + 2] = bw;
      } else if (toolId === 'duotone-generator') {
        const t = lum / 255;
        d[i] = tint[0] * (1 - t) + c2[0] * t;
        d[i + 1] = tint[1] * (1 - t) + c2[1] * t;
        d[i + 2] = tint[2] * (1 - t) + c2[2] * t;
      } else if (toolId === 'colorize-image') {
        d[i] = Math.round((r * 0.55) + tint[0] * 0.45);
        d[i + 1] = Math.round((g * 0.55) + tint[1] * 0.45);
        d[i + 2] = Math.round((b * 0.55) + tint[2] * 0.45);
      } else if (toolId === 'gamma-correction') {
        const inv = 1 / gamma;
        d[i] = Math.pow(r / 255, inv) * 255;
        d[i + 1] = Math.pow(g / 255, inv) * 255;
        d[i + 2] = Math.pow(b / 255, inv) * 255;
      } else if (toolId === 'hue-shift') {
        const deg = ((parseFloat(opts.hue ?? 90) || 0) * Math.PI) / 180;
        const cosA = Math.cos(deg), sinA = Math.sin(deg);
        d[i] = Math.max(0, Math.min(255, r * (0.213 + cosA * 0.787 - sinA * 0.213) + g * (0.715 - cosA * 0.715 - sinA * 0.715) + b * (0.072 - cosA * 0.072 + sinA * 0.928)));
        d[i + 1] = Math.max(0, Math.min(255, r * (0.213 - cosA * 0.213 + sinA * 0.143) + g * (0.715 + cosA * 0.285 + sinA * 0.140) + b * (0.072 - cosA * 0.072 - sinA * 0.283)));
        d[i + 2] = Math.max(0, Math.min(255, r * (0.213 - cosA * 0.213 - sinA * 0.787) + g * (0.715 - cosA * 0.715 + sinA * 0.715) + b * (0.072 + cosA * 0.928 + sinA * 0.072)));
      } else if (toolId === 'film-grain') {
        const noise = (Math.random() - 0.5) * 48;
        d[i] = Math.max(0, Math.min(255, r + noise));
        d[i + 1] = Math.max(0, Math.min(255, g + noise));
        d[i + 2] = Math.max(0, Math.min(255, b + noise));
      } else if (toolId === 'image-filters' || toolId === 'image-effects') {
        const preset = opts.preset || 'noir';
        if (preset === 'warm') { d[i] = Math.min(255, r * 1.15); d[i + 1] = Math.min(255, g * 1.03); d[i + 2] = b * 0.82; }
        else if (preset === 'matte') { d[i] = r * 0.86 + 22; d[i + 1] = g * 0.86 + 20; d[i + 2] = b * 0.88 + 26; }
        else if (preset === 'cyber') { d[i] = Math.min(255, r * 1.15 + 10); d[i + 1] = g * 0.82; d[i + 2] = Math.min(255, b * 1.25 + 20); }
        else { d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, (lum - 128) * 1.35 + 128)); }
      } else if (toolId === 'image-color-blindness') {
        d[i] = r * cbMat[0] + g * cbMat[1] + b * cbMat[2];
        d[i + 1] = r * cbMat[3] + g * cbMat[4] + b * cbMat[5];
        d[i + 2] = r * cbMat[6] + g * cbMat[7] + b * cbMat[8];
      } else if (toolId === 'remove-white-background' || toolId === 'remove-background') {
        const ref = toolId === 'remove-background' ? bgCornerRef : [255, 255, 255];
        const dist = Math.hypot(r - ref[0], g - ref[1], b - ref[2]);
        if (dist < tol) d[i + 3] = 0;
        else if (dist < tol + 18) d[i + 3] = Math.min(d[i + 3], Math.round(((dist - tol) / 18) * 255));
      } else if (toolId === 'signature-extractor') {
        if (lum > 180) d[i + 3] = 0;
        else {
          d[i] = d[i + 1] = d[i + 2] = 10;
          d[i + 3] = Math.min(255, Math.round((200 - lum) * 2));
        }
      } else if (toolId === 'green-screen-remover') {
        const isBlue = opts.keyColor === 'blue';
        const dominant = isBlue ? b : g;
        const otherMax = isBlue ? Math.max(r, g) : Math.max(r, b);
        const diff = dominant - otherMax;
        if (diff > Math.max(15, 100 - tol)) d[i + 3] = 0;
        else if (diff > 10) {
          if (isBlue) d[i + 2] = otherMax;
          else d[i + 1] = otherMax;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);

    if (toolId === 'vignette-effect') {
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.68);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    }
    return canvas;
  }

  function renderFrameOrMockup(img, toolId, opts = {}) {
    const iw = Math.max(1, img.width || 1), ih = Math.max(1, img.height || 1);
    const rawPad = parseInt(opts.padding ?? 48, 10);
    const pad = Math.max(0, Math.min(160, Number.isFinite(rawPad) ? rawPad : 48));
    const barH = (toolId === 'browser-mockup' || toolId === 'macos-window-frame' || toolId === 'windows-window-frame' || toolId === 'screenshot-studio') ? 38 :
                 (toolId === 'add-caption' || toolId === 'meme-generator') ? 54 : 0;
    const phoneExtra = toolId === 'phone-mockup' ? 40 : (toolId === 'laptop-mockup' ? 48 : 0);
    const outW = iw + pad * 2 + (toolId === 'laptop-mockup' ? 60 : 0);
    const outH = ih + pad * 2 + barH + phoneExtra + (toolId === 'meme-generator' ? 54 : 0);
    const c = document.createElement('canvas'); c.width = outW; c.height = outH;
    const ctx = c.getContext('2d');

    if (toolId === 'rounded-corners' || toolId === 'circle-crop') {
      c.width = toolId === 'circle-crop' ? Math.min(iw, ih) : iw;
      c.height = toolId === 'circle-crop' ? c.width : ih;
      ctx.save();
      ctx.beginPath();
      if (toolId === 'circle-crop') {
        ctx.arc(c.width / 2, c.height / 2, c.width / 2, 0, Math.PI * 2);
      } else {
        const r = Math.max(0, Math.min(parseInt(opts.radius ?? 32, 10) || 0, c.width / 2, c.height / 2));
        ctx.roundRect(0, 0, c.width, c.height, r);
      }
      ctx.clip();
      const sx = (iw - c.width) / 2, sy = (ih - c.height) / 2;
      ctx.drawImage(img, -sx, -sy, iw, ih);
      ctx.restore();
      return c;
    }

    const grad = ctx.createLinearGradient(0, 0, outW, outH);
    grad.addColorStop(0, opts.bg1 || '#18181b');
    grad.addColorStop(1, opts.bg2 || '#27272a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outW, outH);

    const frameX = pad + (toolId === 'laptop-mockup' ? 30 : 0);
    const frameY = pad;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;

    if (toolId === 'browser-mockup' || toolId === 'macos-window-frame' || toolId === 'windows-window-frame' || toolId === 'screenshot-studio') {
      ctx.fillStyle = '#1e1e24';
      ctx.beginPath(); ctx.roundRect(frameX, frameY, iw, ih + (barH || 36), 14); ctx.fill();
      ctx.restore();
      const th = barH || 36;
      if (toolId === 'windows-window-frame') {
        ctx.fillStyle = '#ffffff'; ctx.font = '13px sans-serif'; ctx.fillText(opts.title || 'App Window', frameX + 16, frameY + 23);
        ctx.fillText('—  □  ×', frameX + iw - 70, frameY + 23);
      } else {
        ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((col, i) => {
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(frameX + 20 + i * 20, frameY + th / 2, 6, 0, Math.PI * 2); ctx.fill();
        });
      }
      if (toolId === 'browser-mockup') {
        ctx.fillStyle = '#2d2d36'; ctx.fillRect(frameX + 80, frameY + 8, Math.max(80, iw - 100), 22);
        ctx.fillStyle = '#a1a1aa'; ctx.font = '11px monospace'; ctx.fillText((opts.url || 'https://pdfzen.local').slice(0, 42), frameX + 90, frameY + 23);
      }
      ctx.drawImage(img, frameX, frameY + th, iw, ih);
    } else if (toolId === 'phone-mockup') {
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.roundRect(frameX - 12, frameY - 12, iw + 24, ih + 52, 36); ctx.fill();
      ctx.restore();
      ctx.drawImage(img, frameX, frameY + 24, iw, ih);
      ctx.fillStyle = '#27272a'; ctx.beginPath(); ctx.roundRect(frameX + iw / 2 - 36, frameY - 2, 72, 12, 6); ctx.fill();
    } else if (toolId === 'laptop-mockup') {
      ctx.fillStyle = '#18181b';
      ctx.beginPath(); ctx.roundRect(frameX - 10, frameY - 10, iw + 20, ih + 24, 14); ctx.fill();
      ctx.restore();
      ctx.drawImage(img, frameX, frameY, iw, ih);
      ctx.fillStyle = '#71717a';
      ctx.fillRect(frameX - 36, frameY + ih + 16, iw + 72, 14);
    } else if (toolId === 'meme-generator') {
      c.width = iw; c.height = ih;
      ctx.drawImage(img, 0, 0, iw, ih);
      const sz = Math.max(18, Math.round(ih * 0.09));
      ctx.font = `900 ${sz}px Impact, sans-serif`;
      ctx.textAlign = 'center'; ctx.lineWidth = Math.max(3, sz * 0.12);
      ctx.strokeStyle = '#000000'; ctx.fillStyle = '#ffffff';
      const topT = (opts.topText || 'WHEN EVERYTHING RUNS').toUpperCase();
      const botT = (opts.bottomText || 'IN CLIENT RAM').toUpperCase();
      ctx.strokeText(topT, iw / 2, sz + 10); ctx.fillText(topT, iw / 2, sz + 10);
      ctx.strokeText(botT, iw / 2, ih - 14); ctx.fillText(botT, iw / 2, ih - 14);
    } else if (toolId === 'add-caption') {
      c.width = iw; c.height = ih + 54;
      ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, iw, ih);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(opts.caption || 'Captured with PDFZen Studio', c.width / 2, ih + 34);
    } else {
      ctx.fillStyle = opts.borderCol || '#000000'; ctx.fillRect(frameX - 6, frameY - 6, iw + 12, ih + 12);
      ctx.restore();
      ctx.drawImage(img, frameX, frameY, iw, ih);
    }
    return c;
  }

  function mountImageTool(tool, container) {
    const id = tool.id;

    // 1. Zero-upload Generators (Placeholder PNG & Multi-Size Favicon ICO)
    if (id === 'placeholder-image' || id === 'text-favicon') {
      window.KitUI.mountTextTransformTool(container, {
        inputLabel: id === 'placeholder-image' ? 'Dimensions & Label (e.g. 800x450 Hello World)' : 'Letter / Emoji (e.g. ⚡ or P)',
        outputLabel: 'Generated Output & Live Preview',
        defaultInput: id === 'placeholder-image' ? '800x450 PDFZen Mockup' : '⚡',
        actionLabel: id === 'placeholder-image' ? 'Generate Placeholder Image' : 'Generate Favicon Package',
        outputFilename: id === 'placeholder-image' ? 'placeholder.png' : 'favicon.ico',
        controlsHtml: `<div class="flex flex-wrap gap-3 text-xs font-bold items-center"><label>Background: <input id="k-img-bg" type="color" value="#f43f5e"/></label><label>Text Color: <input id="k-img-fg" type="color" value="#ffffff"/></label></div>`,
        transformFn: async (val) => {
          const bg = document.getElementById('k-img-bg')?.value || '#f43f5e';
          const fg = document.getElementById('k-img-fg')?.value || '#ffffff';
          const c = document.createElement('canvas');
          if (id === 'placeholder-image') {
            const m = String(val || '').trim().match(/^(\d+)\s*[x×*]\s*(\d+)\s*(.*)$/i);
            c.width = Math.min(2000, Math.max(32, parseInt(m?.[1] || '640', 10) || 640));
            c.height = Math.min(2000, Math.max(32, parseInt(m?.[2] || '360', 10) || 360));
            const ctx = c.getContext('2d');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
            // Subtle dot grid accent
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            const step = Math.max(20, Math.round(c.width / 24));
            for (let y = step; y < c.height; y += step) for (let x = step; x < c.width; x += step) {
              ctx.fillRect(x, y, 2, 2);
            }
            const label = ((m?.[3] || val || `${c.width} × ${c.height}`).trim()) || `${c.width} × ${c.height}`;
            ctx.fillStyle = fg;
            ctx.font = `900 ${Math.max(16, Math.round(Math.min(c.width, c.height) / 10))}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(label.slice(0, 48), c.width / 2, c.height / 2, c.width * 0.88);
            const blob = await canvasToBlob(c, 'image/png');
            const dataUrl = c.toDataURL('image/png');
            return {
              text: `PNG ${c.width}×${c.height} generated (${blob.size.toLocaleString()} bytes).`,
              html: `<div class="boxy-card p-3 flex flex-col items-center gap-2 mt-2" style="background:var(--card-bg-alt)"><img src="${dataUrl}" alt="Placeholder preview" class="max-h-64 rounded-lg border-2 border-black shadow"/><div class="text-[11px] font-mono opacity-75">${c.width}×${c.height} px • PNG</div></div>`,
              blob,
              filename: `placeholder_${c.width}x${c.height}.png`
            };
          } else {
            const sized = [];
            const previews = [];
            const glyphs = Array.from(String(val || 'Z').trim() || 'Z').slice(0, 2).join('');
            for (const s of [16, 32, 48, 64]) {
              c.width = s; c.height = s;
              const ctx = c.getContext('2d');
              ctx.clearRect(0, 0, s, s);
              ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(0, 0, s, s, Math.round(s * 0.22)); ctx.fill();
              ctx.fillStyle = fg; ctx.font = `bold ${Math.round(s * 0.6)}px sans-serif`;
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText(glyphs, s / 2, s / 2 + 1);
              const durl = c.toDataURL('image/png');
              previews.push({ s, durl });
              if (s <= 48) sized.push({ size: s, pngBytes: window.dataUrlToBytes(durl) });
            }
            const ico = await canvasesToIcoBlob(sized);
            const html = `
              <div class="boxy-card p-3 space-y-2 mt-2" style="background:var(--card-bg-alt)">
                <div class="text-[11px] font-mono opacity-80">Live Favicon Previews (16px, 32px, 48px, 64px)</div>
                <div class="flex flex-wrap items-end gap-4 p-3 rounded-lg border border-black/30 bg-white/10">
                  ${previews.map(p => `<div class="flex flex-col items-center gap-1"><img src="${p.durl}" width="${p.s}" height="${p.s}" alt="${p.s}px icon" class="border border-black/30 rounded"/><span class="text-[10px] font-mono">${p.s}px</span></div>`).join('')}
                </div>
              </div>`;
            return { text: `Multi-size favicon.ico created (16px, 32px, 48px • ${ico.size.toLocaleString()} bytes).`, html, blob: ico, filename: 'favicon.ico' };
          }
        }
      });
      return;
    }

    const multi = id.startsWith('batch-') || ['image-combine', 'contact-sheet', 'gif-maker', 'screenshot-stitch-vertical', 'screenshot-stitch-horizontal', 'sprite-sheet-generator', 'image-compare'].includes(id);
    const hasBrush = id === 'image-watermark-remover';
    const isMockup = ['rounded-corners','circle-crop','image-border','browser-mockup','macos-window-frame','windows-window-frame','phone-mockup','laptop-mockup','screenshot-studio','meme-generator','add-caption'].includes(id);

    let controlsHtml = `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">`;
    if (id === 'image-compress' || id === 'image-optimizer' || id === 'batch-compress') {
      controlsHtml += `<label>Quality (0.1–1.0): <input id="k-im-q" type="number" step="0.05" min="0.1" max="1" value="0.72" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'image-resize' || id === 'batch-resize') {
      controlsHtml += `<label>Width (px): <input id="k-im-w" type="number" min="16" max="8000" value="800" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Height (px): <input id="k-im-h" type="number" min="16" max="8000" value="600" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label class="flex items-center gap-2 pt-5"><input type="checkbox" id="k-im-keep" checked/> Keep Aspect Ratio</label>`;
    } else if (id === 'image-crop' || id === 'batch-crop') {
      controlsHtml += `<label>Crop X (px): <input id="k-im-x" type="number" min="0" max="8000" value="0" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Crop Y (px): <input id="k-im-y" type="number" min="0" max="8000" value="0" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Crop Width (px): <input id="k-im-w" type="number" min="16" max="8000" value="400" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Crop Height (px): <input id="k-im-h" type="number" min="16" max="8000" value="300" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label class="flex items-center gap-2 pt-5"><input type="checkbox" id="k-im-center" checked/> Center Crop</label>`;
    } else if (id === 'image-rotate' || id === 'batch-rotate' || id === 'image-flip' || id === 'image-transform') {
      controlsHtml += `<label>Angle: <select id="k-im-ang" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="0" ${id === 'image-flip' ? 'selected' : ''}>0° (Flip Only)</option><option value="90" ${id !== 'image-flip' ? 'selected' : ''}>90° CW</option><option value="180">180°</option><option value="270">270° CW (90° CCW)</option></select></label><label class="flex items-center gap-2 pt-5"><input type="checkbox" id="k-im-fliph" ${id === 'image-flip' ? 'checked' : ''}/> Flip Horizontal</label><label class="flex items-center gap-2 pt-5"><input type="checkbox" id="k-im-flipv"/> Flip Vertical</label>`;
    } else if (id === 'image-watermark' || id === 'add-text-to-image' || id === 'add-caption') {
      controlsHtml += `<label class="col-span-full sm:col-span-2">Text / Overlay: <input id="k-im-txt" value="PDFZen Studio" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'meme-generator') {
      controlsHtml += `<label>Top Caption: <input id="k-im-txt" value="WHEN EVERYTHING RUNS" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Bottom Caption: <input id="k-im-txt2" value="IN CLIENT RAM" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'photo-editor') {
      controlsHtml += `
        <label>Brightness (<span id="k-pe-br-v">100</span>%): <input id="k-pe-br" type="range" min="30" max="200" value="100" class="w-full mt-1"/></label>
        <label>Contrast (<span id="k-pe-ct-v">100</span>%): <input id="k-pe-ct" type="range" min="30" max="200" value="100" class="w-full mt-1"/></label>
        <label>Saturation (<span id="k-pe-sat-v">100</span>%): <input id="k-pe-sat" type="range" min="0" max="250" value="100" class="w-full mt-1"/></label>`;
    } else if (hasBrush) {
      controlsHtml += `<div class="col-span-full flex flex-wrap items-center gap-3"><span>Paint over the watermark on the preview canvas below, then click Apply:</span><label>Brush Radius: <input id="k-wm-rad" type="number" value="12" min="3" max="36" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><button type="button" id="k-wm-clr" class="btn-boxy px-3 py-1 bg-card-bg text-[11px]">Clear Mask</button><span id="k-wm-cnt" class="font-mono opacity-80">0 stroke(s)</span></div>`;
    } else if (id === 'image-redact') {
      controlsHtml += `<div class="col-span-full flex flex-wrap items-center gap-3"><span>Drag rectangle(s) on the preview canvas below to redact areas, then click Apply:</span><button type="button" id="k-rd-clr" class="btn-boxy px-3 py-1 bg-card-bg text-[11px]">Clear Boxes</button><span id="k-rd-cnt" class="font-mono opacity-80">0 box(es)</span></div>`;
    } else if (id === 'image-split') {
      controlsHtml += `<label>Columns: <input id="k-sp-c" type="number" value="2" min="1" max="8" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Rows: <input id="k-sp-r" type="number" value="2" min="1" max="8" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'image-color-blindness') {
      controlsHtml += `<label>Vision Deficiency: <select id="k-cb-t" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="deuteranopia">Deuteranopia (Red-Green)</option><option value="protanopia">Protanopia (Red Weak)</option><option value="tritanopia">Tritanopia (Blue-Yellow)</option><option value="achromatopsia">Achromatopsia (Mono)</option></select></label>`;
    } else if (id === 'blur-image') {
      controlsHtml += `<label>Blur Radius (px): <input id="k-im-amt" type="range" min="1" max="30" value="6" class="w-full mt-1"/></label>`;
    } else if (id === 'pixel-art-maker' || id === 'image-pixelate') {
      controlsHtml += `<label>Pixel Block Size: <input id="k-im-blk" type="range" min="4" max="40" value="12" class="w-full mt-1"/></label>`;
    } else if (id === 'halftone-generator') {
      controlsHtml += `<label>Dot Grid (px): <input id="k-im-dot" type="range" min="6" max="24" value="10" class="w-full mt-1"/></label>`;
    } else if (id === 'gamma-correction') {
      controlsHtml += `<label>Gamma (0.3–3.0): <input id="k-im-gam" type="number" step="0.1" min="0.3" max="3.0" value="1.4" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'posterize-image') {
      controlsHtml += `<label>Color Levels (2–16): <input id="k-im-lvl" type="number" min="2" max="16" value="4" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'threshold-image') {
      controlsHtml += `<label>Threshold (0–255): <input id="k-im-thr" type="range" min="0" max="255" value="128" class="w-full mt-1"/></label>`;
    } else if (id === 'hue-shift') {
      controlsHtml += `<label>Hue Angle (-180°..180°): <input id="k-im-hue" type="range" min="-180" max="180" value="90" class="w-full mt-1"/></label>`;
    } else if (id === 'duotone-generator' || id === 'colorize-image') {
      controlsHtml += `<label>Primary Tint: <input id="k-im-col1" type="color" value="#f43f5e" class="mt-1"/></label>${id === 'duotone-generator' ? `<label>Highlight Tint: <input id="k-im-col2" type="color" value="#facc15" class="mt-1"/></label>` : ''}`;
    } else if (id === 'image-filters' || id === 'image-effects') {
      controlsHtml += `<label>Preset Filter: <select id="k-im-pre" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="noir">High-Contrast Noir</option><option value="warm">Golden Warm</option><option value="matte">Film Matte</option><option value="cyber">Neon Cyber</option></select></label>`;
    } else if (id === 'green-screen-remover') {
      controlsHtml += `<label>Key Color: <select id="k-im-key" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="green">Green Screen</option><option value="blue">Blue Screen</option></select></label><label>Tolerance: <input id="k-im-tol" type="number" value="55" min="5" max="180" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (isMockup) {
      controlsHtml += `<label>Backdrop Start: <input id="k-mk-bg1" type="color" value="#18181b"/></label><label>Backdrop End: <input id="k-mk-bg2" type="color" value="#27272a"/></label>${id === 'rounded-corners' ? `<label>Radius (px): <input id="k-mk-rad" type="number" value="32" min="0" max="200" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>` : `<label>Padding (px): <input id="k-mk-pad" type="number" value="48" min="0" max="120" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`}`;
    } else if (id === 'gif-maker') {
      controlsHtml += `<label>Frame Delay (ms, 50–2000): <input id="k-gif-delay" type="number" min="50" max="2000" step="25" value="350" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><div class="sm:col-span-2 text-[11px] opacity-80 flex items-end pb-1">Tip: Select 2 or more images to build an animated looping GIF.</div>`;
    } else if (id === 'image-viewer') {
      controlsHtml = '';
    } else if (id === 'remove-background' || id === 'remove-white-background') {
      controlsHtml += `<label>Output Format: <select id="k-im-fmt" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label><label>Color Tolerance (1–180): <input id="k-im-tol" type="number" value="55" min="1" max="180" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else {
      controlsHtml += `<label>Output Format: <select id="k-im-fmt" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select></label><label>Quality (0.1–1.0): <input id="k-im-q" type="number" step="0.05" min="0.1" max="1" value="0.90" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    }
    if (controlsHtml) controlsHtml += `</div>`;

    let maskStrokes = [];
    let redactBoxes = [];
    let previewW = 0, previewH = 0;
    let liveSourceImg = null;
    let liveFileName = 'photo.png';
    let liveBlobTimer = null;

    const renderLivePhotoEditor = async (outEl, withDownloadBar = false) => {
      if (!liveSourceImg) return;
      const br = document.getElementById('k-pe-br')?.value || '100';
      const ct = document.getElementById('k-pe-ct')?.value || '100';
      const sat = document.getElementById('k-pe-sat')?.value || '100';
      const brV = document.getElementById('k-pe-br-v'); if (brV) brV.innerText = br;
      const ctV = document.getElementById('k-pe-ct-v'); if (ctV) ctV.innerText = ct;
      const satV = document.getElementById('k-pe-sat-v'); if (satV) satV.innerText = sat;

      let canvas = outEl.querySelector('#k-pe-canvas');
      if (!canvas) {
        outEl.innerHTML = `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><div class="text-[11px] font-mono opacity-80">Live Interactive Photo Preview</div><canvas id="k-pe-canvas" class="mx-auto max-h-72 w-auto border-2 border-black rounded-xl boxy-shadow"></canvas><div id="k-pe-dl" class="w-full"></div></div>`;
        canvas = outEl.querySelector('#k-pe-canvas');
      }
      canvas.width = Math.max(1, liveSourceImg.width);
      canvas.height = Math.max(1, liveSourceImg.height);
      const ctx = canvas.getContext('2d');
      ctx.filter = `brightness(${br}%) contrast(${ct}%) saturate(${sat}%)`;
      ctx.drawImage(liveSourceImg, 0, 0);
      ctx.filter = 'none';

      const updateBlob = async () => {
        if (!outEl.isConnected || !liveSourceImg) return;
        try {
          const blob = await canvasToBlob(canvas, 'image/png', 0.92);
          const dlWrap = outEl.querySelector('#k-pe-dl');
          if (blob && dlWrap && outEl.isConnected) {
            setLastResult(blob, `${liveFileName.replace(/\.[^.]+$/, '')}_edited.png`, dlWrap);
          }
        } catch (err) {
          console.warn('Photo editor preview encode failed:', err?.message || err);
        }
      };
      if (withDownloadBar) {
        await updateBlob();
      } else {
        window.kitLastBlob = window.processedBlob = null;
        clearTimeout(liveBlobTimer);
        liveBlobTimer = setTimeout(updateBlob, 90);
      }
    };

    const mountInteractiveImageViewer = async (file, outEl) => {
      const rawBytes = await readFileAsBytes(file);
      const img = await loadImageFromFile(file);
      let zoom = 1.0, rot = 0;
      const drawView = async () => {
        const c = document.createElement('canvas');
        const swap = rot === 90 || rot === 270;
        const dw = Math.max(1, Math.round((swap ? img.height : img.width) * zoom));
        const dh = Math.max(1, Math.round((swap ? img.width : img.height) * zoom));
        c.width = dw; c.height = dh;
        const ctx = c.getContext('2d');
        ctx.save();
        ctx.translate(dw / 2, dh / 2);
        ctx.rotate((rot * Math.PI) / 180);
        ctx.drawImage(img, -(img.width * zoom) / 2, -(img.height * zoom) / 2, img.width * zoom, img.height * zoom);
        ctx.restore();
        const stage = outEl.querySelector('#k-iv-stage');
        const zb = outEl.querySelector('#k-iv-zb');
        if (stage) { c.style.maxWidth = 'none'; stage.innerHTML = ''; stage.appendChild(c); }
        if (zb) zb.innerText = `${Math.round(zoom * 100)}%`;
      };
      outEl.innerHTML = `
        <div class="boxy-card p-4 space-y-3" style="background:var(--card-bg)">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-black">
            <span class="font-mono">${esc(file.name)} (${img.width}×${img.height}px)</span>
            <div class="flex items-center gap-1.5">
              <button type="button" id="k-iv-out" class="btn-boxy px-2.5 py-1 bg-card-bg">−</button>
              <span id="k-iv-zb" class="px-2 font-mono">100%</span>
              <button type="button" id="k-iv-in" class="btn-boxy px-2.5 py-1 bg-card-bg">+</button>
              <button type="button" id="k-iv-rot" class="btn-boxy px-2.5 py-1 bg-card-bg">↻ 90°</button>
              <button type="button" id="k-iv-fit" class="btn-boxy px-2.5 py-1 bg-brand-yellow text-black">100%</button>
            </div>
          </div>
          <div id="k-iv-stage" class="flex justify-center items-center p-3 rounded-xl bg-black/30 overflow-auto max-h-[460px]"></div>
        </div>`;
      outEl.querySelector('#k-iv-out').onclick = () => { zoom = Math.max(0.25, +(zoom - 0.25).toFixed(2)); drawView(); };
      outEl.querySelector('#k-iv-in').onclick = () => { zoom = Math.min(4.0, +(zoom + 0.25).toFixed(2)); drawView(); };
      outEl.querySelector('#k-iv-rot').onclick = () => { rot = (rot + 90) % 360; drawView(); };
      outEl.querySelector('#k-iv-fit').onclick = () => { zoom = 1.0; rot = 0; drawView(); };
      await drawView();
      setLastResult(new Blob([rawBytes], { type: file.type || 'image/png' }), file.name, outEl.appendChild(document.createElement('div')));
    };

    window.KitUI.mountFileTool(container, {
      accept: 'image/*,.svg,.bmp,.avif,.gif,.ico',
      multiple: multi,
      buttonLabel: id === 'image-viewer' ? 'Open in Zoom Viewer' : `Apply ${tool.name}`,
      controlsHtml,
      onFileChange: async (files, outEl) => {
        if (id === 'image-viewer') {
          await mountInteractiveImageViewer(files[0], outEl);
          return;
        }
        if (id === 'photo-editor') {
          liveSourceImg = await loadImageFromFile(files[0]);
          liveFileName = files[0].name;
          await renderLivePhotoEditor(outEl, true);
          return;
        }
        if (hasBrush) {
          const img = await loadImageFromFile(files[0]);
          const iw = Math.max(1, img.width), ih = Math.max(1, img.height);
          const w = Math.min(540, iw), sc = w / iw, h = Math.max(1, Math.round(ih * sc));
          previewW = w; previewH = h;
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><div class="text-[11px] font-mono opacity-80">Brush over watermark pixels (${iw}×${ih}px)</div><canvas id="k-wm-c" width="${w}" height="${h}" class="border-2 border-black cursor-crosshair touch-none max-w-full"></canvas></div>`;
          const c = outEl.querySelector('#k-wm-c'), ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const getRad = () => Math.max(3, Math.min(36, parseInt(document.getElementById('k-wm-rad')?.value || '12', 10) || 12));
          maskStrokes = [];
          const cntEl = document.getElementById('k-wm-cnt');
          if (cntEl) cntEl.innerText = '0 stroke(s)';
          let down = false;
          const redrawMask = () => {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            ctx.fillStyle = 'rgba(215, 25, 33, 0.55)';
            for (const pt of maskStrokes) {
              ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
            }
            if (cntEl) cntEl.innerText = `${maskStrokes.length} stroke(s)`;
          };
          const clrBtn = document.getElementById('k-wm-clr');
          if (clrBtn) clrBtn.onclick = () => { maskStrokes = []; redrawMask(); };
          const addPt = (cx, cy) => {
            const rect = c.getBoundingClientRect();
            const px = (cx - rect.left) * (c.width / Math.max(1, rect.width));
            const py = (cy - rect.top) * (c.height / Math.max(1, rect.height));
            const r = getRad();
            maskStrokes.push({ x: Math.round(px), y: Math.round(py), r });
            ctx.fillStyle = 'rgba(215, 25, 33, 0.55)'; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
            if (cntEl) cntEl.innerText = `${maskStrokes.length} stroke(s)`;
          };
          c.onmousedown = (e) => { down = true; addPt(e.clientX, e.clientY); };
          c.onmousemove = (e) => { if (down) addPt(e.clientX, e.clientY); };
          c.ontouchstart = (e) => { e.preventDefault(); down = true; addPt(e.touches[0].clientX, e.touches[0].clientY); };
          c.ontouchmove = (e) => { e.preventDefault(); if (down) addPt(e.touches[0].clientX, e.touches[0].clientY); };
          const stopDraw = () => { down = false; if (!document.body.contains(c)) { window.removeEventListener('mouseup', stopDraw); window.removeEventListener('touchend', stopDraw); } };
          window.addEventListener('mouseup', stopDraw);
          window.addEventListener('touchend', stopDraw);
          return;
        }
        if (id === 'image-redact') {
          const img = await loadImageFromFile(files[0]);
          const iw = Math.max(1, img.width), ih = Math.max(1, img.height);
          const w = Math.min(540, iw), sc = w / iw, h = Math.max(1, Math.round(ih * sc));
          previewW = w; previewH = h;
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><div class="text-[11px] font-mono opacity-80">Drag boxes to redact sensitive regions (${iw}×${ih}px)</div><canvas id="k-rd-c" width="${w}" height="${h}" class="border-2 border-black cursor-crosshair touch-none max-w-full"></canvas></div>`;
          const c = outEl.querySelector('#k-rd-c'), ctx = c.getContext('2d');
          redactBoxes = [];
          const cntEl = document.getElementById('k-rd-cnt');
          const redraw = (draft) => {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            ctx.fillStyle = 'rgba(0,0,0,0.88)';
            for (const b of redactBoxes) ctx.fillRect(b.x, b.y, b.w, b.h);
            if (draft) {
              ctx.save();
              ctx.fillStyle = 'rgba(215, 25, 33, 0.35)';
              ctx.strokeStyle = '#D71921';
              ctx.lineWidth = 2;
              ctx.setLineDash([4, 3]);
              ctx.fillRect(draft.x, draft.y, draft.w, draft.h);
              ctx.strokeRect(draft.x, draft.y, draft.w, draft.h);
              ctx.restore();
            }
            if (cntEl) cntEl.innerText = `${redactBoxes.length} box(es)`;
          };
          redraw(null);
          const clrBtn = document.getElementById('k-rd-clr');
          if (clrBtn) clrBtn.onclick = () => { redactBoxes = []; redraw(null); };
          let startPt = null, curDraft = null;
          const ptOf = (cx, cy) => {
            const rect = c.getBoundingClientRect();
            return {
              x: Math.max(0, Math.min(w, (cx - rect.left) * (w / Math.max(1, rect.width)))),
              y: Math.max(0, Math.min(h, (cy - rect.top) * (h / Math.max(1, rect.height))))
            };
          };
          const finishBox = () => {
            if (curDraft && curDraft.w >= 3 && curDraft.h >= 3) redactBoxes.push(curDraft);
            startPt = null; curDraft = null; redraw(null);
          };
          c.onmousedown = (e) => { startPt = ptOf(e.clientX, e.clientY); curDraft = null; };
          c.onmousemove = (e) => {
            if (!startPt) return;
            const p = ptOf(e.clientX, e.clientY);
            curDraft = { x: Math.min(startPt.x, p.x), y: Math.min(startPt.y, p.y), w: Math.abs(p.x - startPt.x), h: Math.abs(p.y - startPt.y) };
            redraw(curDraft);
          };
          c.ontouchstart = (e) => { e.preventDefault(); startPt = ptOf(e.touches[0].clientX, e.touches[0].clientY); curDraft = null; };
          c.ontouchmove = (e) => {
            e.preventDefault();
            if (!startPt) return;
            const p = ptOf(e.touches[0].clientX, e.touches[0].clientY);
            curDraft = { x: Math.min(startPt.x, p.x), y: Math.min(startPt.y, p.y), w: Math.abs(p.x - startPt.x), h: Math.abs(p.y - startPt.y) };
            redraw(curDraft);
          };
          const onEnd = () => {
            if (startPt) finishBox();
            if (!document.body.contains(c)) { window.removeEventListener('mouseup', onEnd); window.removeEventListener('touchend', onEnd); }
          };
          window.addEventListener('mouseup', onEnd);
          window.addEventListener('touchend', onEnd);
          return;
        }
        if (id === 'image-crop') {
          const img = await loadImageFromFile(files[0]);
          const iw = Math.max(1, img.width), ih = Math.max(1, img.height);
          const w = Math.min(540, iw), sc = w / iw, h = Math.max(1, Math.round(ih * sc));
          previewW = w; previewH = h;
          const xEl = document.getElementById('k-im-x');
          const yEl = document.getElementById('k-im-y');
          const wEl = document.getElementById('k-im-w');
          const hEl = document.getElementById('k-im-h');
          const ctrEl = document.getElementById('k-im-center');
          if (wEl) wEl.value = String(Math.min(iw, Math.max(16, parseInt(wEl.value, 10) || Math.round(iw * 0.7))));
          if (hEl) hEl.value = String(Math.min(ih, Math.max(16, parseInt(hEl.value, 10) || Math.round(ih * 0.7))));
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><div class="text-[11px] font-mono opacity-80">Drag on preview to set custom crop box (${iw}×${ih}px)</div><canvas id="k-cr-c" width="${w}" height="${h}" class="border-2 border-black cursor-crosshair touch-none max-w-full"></canvas></div>`;
          const c = outEl.querySelector('#k-cr-c'), ctx = c.getContext('2d');
          const drawCropOverlay = (box) => {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            const tw = Math.min(iw, Math.max(1, parseInt(wEl?.value || iw, 10) || iw));
            const th = Math.min(ih, Math.max(1, parseInt(hEl?.value || ih, 10) || ih));
            const isCtr = ctrEl?.checked ?? true;
            const rx = box ? box.x : ((isCtr ? Math.floor((iw - tw) / 2) : (parseInt(xEl?.value || '0', 10) || 0)) * sc);
            const ry = box ? box.y : ((isCtr ? Math.floor((ih - th) / 2) : (parseInt(yEl?.value || '0', 10) || 0)) * sc);
            const rw = box ? box.w : tw * sc;
            const rh = box ? box.h : th * sc;
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
            ctx.fillRect(0, 0, w, h);
            ctx.clearRect(rx, ry, rw, rh);
            ctx.drawImage(img, rx / sc, ry / sc, rw / sc, rh / sc, rx, ry, rw, rh);
            ctx.strokeStyle = '#a3e635';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 3]);
            ctx.strokeRect(rx + 1, ry + 1, Math.max(1, rw - 2), Math.max(1, rh - 2));
            ctx.restore();
          };
          drawCropOverlay(null);
          let startPt = null, dragBox = null;
          const ptOf = (cx, cy) => {
            const rect = c.getBoundingClientRect();
            return {
              x: Math.max(0, Math.min(w, (cx - rect.left) * (w / Math.max(1, rect.width)))),
              y: Math.max(0, Math.min(h, (cy - rect.top) * (h / Math.max(1, rect.height))))
            };
          };
          const syncInputs = (b) => {
            if (!b || b.w < 4 || b.h < 4) return;
            if (ctrEl) ctrEl.checked = false;
            if (xEl) xEl.value = String(Math.max(0, Math.round(b.x / sc)));
            if (yEl) yEl.value = String(Math.max(0, Math.round(b.y / sc)));
            if (wEl) wEl.value = String(Math.max(1, Math.round(b.w / sc)));
            if (hEl) hEl.value = String(Math.max(1, Math.round(b.h / sc)));
          };
          c.onmousedown = (e) => { startPt = ptOf(e.clientX, e.clientY); dragBox = null; };
          c.onmousemove = (e) => {
            if (!startPt) return;
            const p = ptOf(e.clientX, e.clientY);
            dragBox = { x: Math.min(startPt.x, p.x), y: Math.min(startPt.y, p.y), w: Math.abs(p.x - startPt.x), h: Math.abs(p.y - startPt.y) };
            syncInputs(dragBox);
            drawCropOverlay(dragBox);
          };
          c.ontouchstart = (e) => { e.preventDefault(); startPt = ptOf(e.touches[0].clientX, e.touches[0].clientY); dragBox = null; };
          c.ontouchmove = (e) => {
            e.preventDefault();
            if (!startPt) return;
            const p = ptOf(e.touches[0].clientX, e.touches[0].clientY);
            dragBox = { x: Math.min(startPt.x, p.x), y: Math.min(startPt.y, p.y), w: Math.abs(p.x - startPt.x), h: Math.abs(p.y - startPt.y) };
            syncInputs(dragBox);
            drawCropOverlay(dragBox);
          };
          const endCrop = () => {
            if (dragBox) { syncInputs(dragBox); drawCropOverlay(null); }
            startPt = null; dragBox = null;
            if (!document.body.contains(c)) { window.removeEventListener('mouseup', endCrop); window.removeEventListener('touchend', endCrop); }
          };
          window.addEventListener('mouseup', endCrop);
          window.addEventListener('touchend', endCrop);
          [xEl, yEl, wEl, hEl, ctrEl].forEach(el => { if (el) el.oninput = () => drawCropOverlay(null); });
        }
      },
      onFilesReady: async (files, outEl) => {
        const base = files[0].name.replace(/\.[^.]+$/, '');
        const rawBytes = await readFileAsBytes(files[0]);

        if (id === 'photo-editor') {
          liveSourceImg = await loadImageFromFile(files[0]);
          liveFileName = files[0].name;
          await renderLivePhotoEditor(outEl, true);
          return;
        }

        // Interactive Zoom Image Viewer
        if (id === 'image-viewer') {
          await mountInteractiveImageViewer(files[0], outEl);
          return;
        }

        // Metadata inspect / lossless remove
        if (id === 'image-metadata') {
          const img = await loadImageFromFile(files[0]);
          const iw = Math.max(1, img.width), ih = Math.max(1, img.height);
          const meta = parseImageMetadata(rawBytes);
          meta.dimensions = `${iw}×${ih}`;
          meta.aspectRatio = (iw / ih).toFixed(3);
          meta.megapixels = ((iw * ih) / 1e6).toFixed(2);
          const jsonStr = JSON.stringify(meta, null, 2);
          outEl.innerHTML = `<pre class="boxy-card p-4 text-xs font-mono overflow-auto max-h-72" style="background:var(--card-bg)">${esc(jsonStr)}</pre>`;
          setLastResult(new Blob([jsonStr], { type: 'application/json' }), `${base}_exif.json`, outEl.appendChild(document.createElement('div')));
          return;
        }
        if (id === 'remove-metadata') {
          const res = stripImageMetadataLossless(rawBytes);
          let outBlob, outName;
          if (res.stripped) {
            outBlob = new Blob([res.bytes], { type: res.mime });
            outName = `${base}_clean.${res.mime.split('/')[1]}`;
          } else {
            const img = await loadImageFromFile(files[0]);
            const c = document.createElement('canvas'); c.width = Math.max(1, img.width); c.height = Math.max(1, img.height);
            c.getContext('2d').drawImage(img, 0, 0);
            outBlob = await canvasToBlob(c, 'image/png');
            outName = `${base}_clean.png`;
          }
          if (outEl._kitPreviewUrl) { try { URL.revokeObjectURL(outEl._kitPreviewUrl); } catch (_) {} }
          const url = URL.createObjectURL(outBlob);
          outEl._kitPreviewUrl = url;
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><img src="${url}" alt="Clean image preview" class="max-h-56 rounded-lg border-2 border-black"/><div class="text-xs font-mono text-brand-lime">EXIF / XMP / Comment metadata stripped cleanly</div></div>`;
          setLastResult(outBlob, outName, outEl.appendChild(document.createElement('div')));
          return;
        }
        if (id === 'image-dimensions') {
          const img = await loadImageFromFile(files[0]);
          const iw = Math.max(1, img.width), ih = Math.max(1, img.height);
          const g = (a, b) => b ? g(b, a % b) : a;
          const div = g(iw, ih);
          const txt = `File: ${files[0].name}\nWidth: ${iw}px\nHeight: ${ih}px\nAspect Ratio: ${iw / div}:${ih / div} (${(iw / ih).toFixed(3)})\nMegapixels: ${((iw * ih) / 1e6).toFixed(2)} MP`;
          outEl.innerHTML = `<pre class="boxy-card p-4 text-xs font-mono" style="background:var(--card-bg)">${esc(txt)}</pre>`;
          setLastResult(new Blob([txt], { type: 'text/plain' }), `${base}_dimensions.txt`, outEl.appendChild(document.createElement('div')));
          return;
        }
        if (id === 'image-to-base64') {
          const b64 = window.KitCrypto.bytesToBase64(rawBytes);
          const uri = `data:${files[0].type || 'image/png'};base64,${b64}`;
          outEl.innerHTML = `<div class="boxy-card p-3 space-y-2" style="background:var(--card-bg)"><img src="${uri}" alt="Base64 preview" class="max-h-36 mx-auto rounded border-2 border-black"/><textarea rows="5" readonly class="w-full p-3 rounded-xl border-2 border-black font-mono text-xs bg-black/20">${esc(uri)}</textarea></div>`;
          setLastResult(new Blob([uri], { type: 'text/plain' }), `${base}_base64.txt`, outEl.appendChild(document.createElement('div')));
          return;
        }

        // Color extractor / Palette from image
        if (id === 'color-extractor' || id === 'image-palette') {
          const img = await loadImageFromFile(files[0]);
          const c = document.createElement('canvas'); c.width = 48; c.height = 48;
          c.getContext('2d').drawImage(img, 0, 0, 48, 48);
          const pix = c.getContext('2d').getImageData(0, 0, 48, 48).data;
          const buckets = new Map();
          for (let i = 0; i < pix.length; i += 4) {
            if (pix[i + 3] < 64) continue;
            const rq = (pix[i] >> 4) << 4, gq = (pix[i + 1] >> 4) << 4, bq = (pix[i + 2] >> 4) << 4;
            const hex = '#' + [rq, gq, bq].map(v => v.toString(16).padStart(2, '0')).join('');
            buckets.set(hex, (buckets.get(hex) || 0) + 1);
          }
          const top = Array.from(buckets.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8).map(e => e[0]);
          const css = `:root {\n${top.map((h, i) => `  --palette-${i + 1}: ${h};`).join('\n')}\n}`;
          outEl.innerHTML = `<div class="boxy-card p-4 space-y-3" style="background:var(--card-bg)"><div class="flex flex-wrap gap-2">${top.map(h => `<div class="px-3 py-2 rounded-lg border-2 border-black font-mono text-xs font-bold" style="background:${h};color:#000">${h}</div>`).join('')}</div><pre class="text-xs font-mono">${esc(css)}</pre></div>`;
          setLastResult(new Blob([css], { type: 'text/css' }), `${base}_palette.css`, outEl.appendChild(document.createElement('div')));
          return;
        }

        // Image to ASCII
        if (id === 'image-to-ascii') {
          const img = await loadImageFromFile(files[0]);
          const iw = Math.max(1, img.width), ih = Math.max(1, img.height);
          const cols = 80, rows = Math.max(12, Math.round((ih / iw) * cols * 0.48));
          const c = document.createElement('canvas'); c.width = cols; c.height = rows;
          c.getContext('2d').drawImage(img, 0, 0, cols, rows);
          const d = c.getContext('2d').getImageData(0, 0, cols, rows).data;
          const ramp = ' .:-=+*#%@';
          let art = '';
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              const i = (y * cols + x) * 4;
              const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
              art += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
            }
            art += '\n';
          }
          outEl.innerHTML = `<pre class="boxy-card p-3 text-[9px] leading-none font-mono overflow-auto" style="background:var(--card-bg)">${esc(art)}</pre>`;
          setLastResult(new Blob([art], { type: 'text/plain' }), `${base}_ascii.txt`, outEl.appendChild(document.createElement('div')));
          return;
        }

        // GIF Maker / Icons / Multi-Image Stitch & Compare
        if (id === 'gif-maker') {
          const delayMs = Math.min(2000, Math.max(50, parseInt(document.getElementById('k-gif-delay')?.value || '350', 10) || 350));
          const imgs = await Promise.all(files.map(loadImageFromFile));
          const iw = Math.max(1, imgs[0].width), ih = Math.max(1, imgs[0].height);
          const w = Math.min(480, iw), h = Math.max(1, Math.round(ih * (w / iw)));
          const frames = imgs.map(im => {
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            c.getContext('2d').drawImage(im, 0, 0, w, h); return c;
          });
          const gifBlob = encodeAnimatedGif(frames, delayMs);
          frames.forEach(c => { try { c.width = 0; c.height = 0; } catch (_) {} });
          if (outEl._kitPreviewUrl) { try { URL.revokeObjectURL(outEl._kitPreviewUrl); } catch (_) {} }
          const gifUrl = URL.createObjectURL(gifBlob);
          outEl._kitPreviewUrl = gifUrl;
          const note = imgs.length < 2 ? ' • Single frame (add 2+ images for animation)' : ` • ${delayMs}ms/frame`;
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><img src="${gifUrl}" alt="Animated GIF preview" class="max-h-64 rounded-lg border-2 border-black"/><div class="text-xs font-mono opacity-75">${frames.length} frame(s) • ${w}×${h}px${note}</div></div>`;
          setLastResult(gifBlob, `${base}_animated.gif`, outEl.appendChild(document.createElement('div')));
          return;
        }
        if (id === 'favicon-generator' || id === 'image-to-ico' || id === 'app-icon-generator') {
          const img = await loadImageFromFile(files[0]);
          const sizes = id === 'image-to-ico' ? [16, 32, 48] : (id === 'favicon-generator' ? [16, 32, 48, 180, 192, 512] : [48, 72, 96, 144, 192, 512, 1024]);
          const icoList = [];
          const previews = [];
          const zip = new JSZip();
          for (const s of sizes) {
            const c = document.createElement('canvas'); c.width = s; c.height = s;
            c.getContext('2d').drawImage(img, 0, 0, s, s);
            const durl = c.toDataURL('image/png');
            const pb = window.dataUrlToBytes(durl);
            zip.file(`icon-${s}x${s}.png`, pb);
            if (s <= 48) icoList.push({ size: s, pngBytes: pb });
            if (previews.length < 5) previews.push({ s, durl });
          }
          const ico = await canvasesToIcoBlob(icoList);
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-wrap items-end justify-center gap-3" style="background:var(--card-bg)">${previews.map(p => `<div class="flex flex-col items-center gap-1"><img src="${p.durl}" alt="${p.s}px" class="w-12 h-12 object-contain rounded border border-black/40"/><span class="text-[10px] font-mono">${p.s}px</span></div>`).join('')}</div>`;
          if (id === 'image-to-ico') {
            setLastResult(ico, `${base}.ico`, outEl.appendChild(document.createElement('div')));
          } else {
            zip.file('favicon.ico', new Uint8Array(await ico.arrayBuffer()));
            zip.file('manifest.json', JSON.stringify({ name: 'App', icons: [{ src: 'icon-192x192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512x512.png', sizes: '512x512', type: 'image/png' }] }, null, 2));
            setLastResult(await zip.generateAsync({ type: 'blob' }), `${base}_icons.zip`, outEl.appendChild(document.createElement('div')));
          }
          return;
        }
        if (id === 'sprite-sheet-generator' || id === 'contact-sheet' || id === 'image-combine' || id === 'screenshot-stitch-vertical' || id === 'screenshot-stitch-horizontal' || id === 'image-compare') {
          const imgs = await Promise.all(files.map(loadImageFromFile));
          if (id === 'image-compare') {
            if (imgs.length !== 2) throw new Error('Select exactly two images to compare.');
            const imgB = imgs[1];
            const w = Math.max(1, imgs[0].width, imgB.width), h = Math.max(1, imgs[0].height, imgB.height);
            const c = document.createElement('canvas'); c.width = w * 2 + 12; c.height = h;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(imgs[0], 0, 0); ctx.drawImage(imgB, w + 12, 0);
            c.className = 'mx-auto max-h-64 w-auto border-2 border-black rounded-xl boxy-shadow';
            outEl.innerHTML = ''; outEl.appendChild(c);
            setLastResult(await canvasToBlob(c, 'image/png'), `${base}_compare.png`, outEl.appendChild(document.createElement('div')));
            return;
          }
          const vert = id === 'screenshot-stitch-vertical';
          const horiz = id === 'screenshot-stitch-horizontal' || id === 'image-combine';
          const c = document.createElement('canvas');
          if (vert) {
            c.width = Math.max(1, ...imgs.map(i => i.width));
            c.height = Math.max(1, imgs.reduce((s, i) => s + i.height, 0));
            const ctx = c.getContext('2d'); let y = 0;
            imgs.forEach(i => { ctx.drawImage(i, 0, y); y += i.height; });
          } else if (horiz) {
            c.width = Math.max(1, imgs.reduce((s, i) => s + i.width, 0));
            c.height = Math.max(1, ...imgs.map(i => i.height));
            const ctx = c.getContext('2d'); let x = 0;
            imgs.forEach(i => { ctx.drawImage(i, x, 0); x += i.width; });
          } else {
            const cols = Math.ceil(Math.sqrt(imgs.length)), rows = Math.ceil(imgs.length / cols);
            const cw = Math.max(1, ...imgs.map(i => i.width)), ch = Math.max(1, ...imgs.map(i => i.height));
            c.width = cols * cw; c.height = rows * ch;
            const ctx = c.getContext('2d');
            const cssMeta = [];
            imgs.forEach((im, idx) => {
              const x = (idx % cols) * cw, y = Math.floor(idx / cols) * ch;
              ctx.drawImage(im, x, y);
              cssMeta.push(`.sprite-${idx} { background-position: -${x}px -${y}px; width: ${im.width}px; height: ${im.height}px; }`);
            });
            if (id === 'sprite-sheet-generator') {
              const zip = new JSZip();
              zip.file('spritesheet.png', window.dataUrlToBytes(c.toDataURL('image/png')));
              zip.file('spritesheet.css', cssMeta.join('\n'));
              const spriteJson = [];
              let jx = 0;
              imgs.forEach((im, idx) => {
                spriteJson.push({ name: files[idx]?.name || `sprite_${idx}`, x: jx, y: 0, width: im.width, height: im.height });
                jx += im.width;
              });
              zip.file('spritesheet.json', JSON.stringify({ frames: spriteJson, sheetWidth: c.width, sheetHeight: c.height }, null, 2));
              c.className = 'mx-auto max-h-64 w-auto border-2 border-black rounded-xl boxy-shadow';
              outEl.innerHTML = ''; outEl.appendChild(c);
              setLastResult(await zip.generateAsync({ type: 'blob' }), 'spritesheet_bundle.zip', outEl.appendChild(document.createElement('div')));
              return;
            }
          }
          c.className = 'mx-auto max-h-64 w-auto border-2 border-black rounded-xl boxy-shadow';
          outEl.innerHTML = ''; outEl.appendChild(c);
          setLastResult(await canvasToBlob(c, 'image/png'), `${base}_${id}.png`, outEl.appendChild(document.createElement('div')));
          return;
        }

        // Lossless boundary Tile Split (zero dropped remainder pixels on odd dimensions)
        if (id === 'image-split') {
          const img = await loadImageFromFile(files[0]);
          const iw = Math.max(1, img.width), ih = Math.max(1, img.height);
          const cols = Math.min(8, Math.max(1, parseInt(document.getElementById('k-sp-c')?.value || '2', 10) || 2));
          const rows = Math.min(8, Math.max(1, parseInt(document.getElementById('k-sp-r')?.value || '2', 10) || 2));
          if (cols > iw || rows > ih) {
            throw new Error(`Cannot split a ${iw}×${ih}px image into ${cols}×${rows} non-empty tiles.`);
          }
          const zip = new JSZip();
          const thumbs = [];
          for (let r = 0; r < rows; r++) {
            const y0 = Math.floor((r * ih) / rows);
            const y1 = Math.floor(((r + 1) * ih) / rows);
            const th = Math.max(1, y1 - y0);
            for (let col = 0; col < cols; col++) {
              const x0 = Math.floor((col * iw) / cols);
              const x1 = Math.floor(((col + 1) * iw) / cols);
              const tw = Math.max(1, x1 - x0);
              const tc = document.createElement('canvas'); tc.width = tw; tc.height = th;
              tc.getContext('2d').drawImage(img, x0, y0, tw, th, 0, 0, tw, th);
              const durl = tc.toDataURL('image/png');
              zip.file(`tile_${r + 1}_${col + 1}.png`, window.dataUrlToBytes(durl));
              if (thumbs.length < 12) thumbs.push(durl);
            }
          }
          outEl.innerHTML = `<div class="boxy-card p-3 grid gap-1.5 justify-center" style="background:var(--card-bg);grid-template-columns:repeat(${cols},minmax(0,64px))">${thumbs.map((u, idx) => `<img src="${u}" alt="Tile ${idx + 1}" class="w-16 h-16 object-cover border border-black rounded"/>`).join('')}</div>`;
          setLastResult(await zip.generateAsync({ type: 'blob' }), `${base}_tiles.zip`, outEl.appendChild(document.createElement('div')));
          return;
        }

        // Format conversion detection
        const TARGET_FORMAT = {
          'jpg-to-png':'image/png','webp-to-png':'image/png','avif-to-png':'image/png','bmp-to-png':'image/png','gif-to-png':'image/png',
          'png-to-jpg':'image/jpeg','webp-to-jpg':'image/jpeg','avif-to-jpg':'image/jpeg',
          'jpg-to-webp':'image/webp','png-to-webp':'image/webp','image-optimizer':'image/webp'
        };

        const processOne = async (file) => {
          const img = await loadImageFromFile(file);
          const iw = Math.max(1, img.width || 1), ih = Math.max(1, img.height || 1);
          let canvas;
          if (isMockup) {
            const txt = document.getElementById('k-im-txt')?.value;
            const txt2 = document.getElementById('k-im-txt2')?.value;
            canvas = renderFrameOrMockup(img, id, {
              topText: txt,
              bottomText: txt2 || 'POWERED BY PDFZEN',
              caption: txt,
              bg1: document.getElementById('k-mk-bg1')?.value,
              bg2: document.getElementById('k-mk-bg2')?.value,
              radius: document.getElementById('k-mk-rad')?.value,
              padding: document.getElementById('k-mk-pad')?.value
            });
          } else {
            canvas = document.createElement('canvas');
            const isCrop = id === 'image-crop' || id === 'batch-crop';
            const isResize = id === 'image-resize' || id === 'batch-resize';
            let targetW = iw, targetH = ih;
            if (isResize) {
              targetW = Math.max(16, Math.min(8000, parseInt(document.getElementById('k-im-w')?.value || iw, 10) || iw));
              const keepAspect = document.getElementById('k-im-keep')?.checked;
              targetH = keepAspect
                ? Math.max(16, Math.round(ih * (targetW / iw)))
                : Math.max(16, Math.min(8000, parseInt(document.getElementById('k-im-h')?.value || ih, 10) || ih));
            } else if (isCrop) {
              targetW = Math.min(iw, Math.max(1, parseInt(document.getElementById('k-im-w')?.value || iw, 10) || iw));
              targetH = Math.min(ih, Math.max(1, parseInt(document.getElementById('k-im-h')?.value || ih, 10) || ih));
            }

            const ang = (id === 'image-rotate' || id === 'batch-rotate' || id === 'image-transform')
              ? (parseInt(document.getElementById('k-im-ang')?.value || '90', 10) || 0) : 0;
            const swap = ang === 90 || ang === 270;
            canvas.width = swap ? targetH : targetW;
            canvas.height = swap ? targetW : targetH;
            const ctx = canvas.getContext('2d');

            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            if (ang) ctx.rotate((ang * Math.PI) / 180);
            const fliphEl = document.getElementById('k-im-fliph');
            const flipvEl = document.getElementById('k-im-flipv');
            const fh = (fliphEl ? fliphEl.checked : false) ? -1 : 1;
            const fv = (flipvEl ? flipvEl.checked : false) ? -1 : 1;
            if (fh === -1 || fv === -1) ctx.scale(fh, fv);
            if (isCrop) {
              const center = document.getElementById('k-im-center')?.checked ?? true;
              const rawX = Math.max(0, parseInt(document.getElementById('k-im-x')?.value || '0', 10) || 0);
              const rawY = Math.max(0, parseInt(document.getElementById('k-im-y')?.value || '0', 10) || 0);
              const sx = center ? Math.floor((iw - targetW) / 2) : Math.min(iw - targetW, rawX);
              const sy = center ? Math.floor((ih - targetH) / 2) : Math.min(ih - targetH, rawY);
              ctx.drawImage(img, sx, sy, targetW, targetH, -targetW / 2, -targetH / 2, targetW, targetH);
            } else {
              ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
            }
            ctx.restore();

            if (hasBrush) {
              if (!maskStrokes.length) {
                throw new Error('Paint over the watermark area on the preview canvas before applying.');
              }
              const cw = canvas.width, ch = canvas.height;
              const imgD = ctx.getImageData(0, 0, cw, ch);
              const px = imgD.data;
              const scaleX = cw / Math.max(1, previewW || Math.min(540, cw));
              const scaleY = ch / Math.max(1, previewH || ch);
              const mask = new Uint8Array(cw * ch);
              let minX = cw - 1, minY = ch - 1, maxX = 0, maxY = 0;
              for (const pt of maskStrokes) {
                const cx = Math.round(pt.x * scaleX), cy = Math.round(pt.y * scaleY);
                const r = Math.max(2, Math.round(pt.r * Math.max(scaleX, scaleY)));
                const x0 = Math.max(0, cx - r), x1 = Math.min(cw - 1, cx + r);
                const y0 = Math.max(0, cy - r), y1 = Math.min(ch - 1, cy + r);
                for (let py = y0; py <= y1; py++) {
                  for (let pxX = x0; pxX <= x1; pxX++) {
                    if ((pxX - cx) * (pxX - cx) + (py - cy) * (py - cy) <= r * r) {
                      mask[py * cw + pxX] = 1;
                      if (pxX < minX) minX = pxX; if (pxX > maxX) maxX = pxX;
                      if (py < minY) minY = py; if (py > maxY) maxY = py;
                    }
                  }
                }
              }
              // Seed masked pixels from boundary ring, then run iterative 8-neighbor diffusion inpainting
              const filled = new Uint8Array(mask.length);
              for (let i = 0; i < mask.length; i++) filled[i] = mask[i] ? 0 : 1;
              let frontier = true, passes = 0;
              while (frontier && passes < 48) {
                frontier = false; passes++;
                const newlyFilled = [];
                for (let py = minY; py <= maxY; py++) {
                  for (let pxX = minX; pxX <= maxX; pxX++) {
                    const idx = py * cw + pxX;
                    if (!mask[idx] || filled[idx]) continue;
                    let sr = 0, sg = 0, sb = 0, cnt = 0;
                    for (let dy = -1; dy <= 1; dy++) {
                      for (let dx = -1; dx <= 1; dx++) {
                        if (!dx && !dy) continue;
                        const nx = pxX + dx, ny = py + dy;
                        if (nx >= 0 && nx < cw && ny >= 0 && ny < ch && filled[ny * cw + nx]) {
                          const ni = (ny * cw + nx) * 4;
                          sr += px[ni]; sg += px[ni + 1]; sb += px[ni + 2]; cnt++;
                        }
                      }
                    }
                    if (cnt > 0) newlyFilled.push([idx, sr / cnt, sg / cnt, sb / cnt]);
                    else frontier = true;
                  }
                }
                for (const [idx, ar, ag, ab] of newlyFilled) {
                  const ti = idx * 4;
                  px[ti] = ar; px[ti + 1] = ag; px[ti + 2] = ab;
                  filled[idx] = 1;
                }
              }
              // Smooth interior seams via 6 diffusion relaxation passes
              for (let relax = 0; relax < 6; relax++) {
                for (let py = Math.max(1, minY); py <= Math.min(ch - 2, maxY); py++) {
                  for (let pxX = Math.max(1, minX); pxX <= Math.min(cw - 2, maxX); pxX++) {
                    const idx = py * cw + pxX;
                    if (!mask[idx]) continue;
                    let sr = 0, sg = 0, sb = 0;
                    for (let dy = -1; dy <= 1; dy++) {
                      for (let dx = -1; dx <= 1; dx++) {
                        if (!dx && !dy) continue;
                        const ni = ((py + dy) * cw + (pxX + dx)) * 4;
                        sr += px[ni]; sg += px[ni + 1]; sb += px[ni + 2];
                      }
                    }
                    const ti = idx * 4;
                    px[ti] = Math.round(sr / 8); px[ti + 1] = Math.round(sg / 8); px[ti + 2] = Math.round(sb / 8);
                  }
                }
              }
              ctx.putImageData(imgD, 0, 0);
            } else if (id === 'image-redact' || id === 'image-watermark' || id === 'add-text-to-image') {
              if (id === 'image-redact') {
                if (!redactBoxes.length) {
                  throw new Error('Drag at least one redaction box on the preview canvas before applying.');
                }
                const sxScale = canvas.width / Math.max(1, previewW || canvas.width);
                const syScale = canvas.height / Math.max(1, previewH || canvas.height);
                ctx.fillStyle = '#000000';
                for (const b of redactBoxes) {
                  ctx.fillRect(b.x * sxScale, b.y * syScale, b.w * sxScale, b.h * syScale);
                }
              } else {
                const label = document.getElementById('k-im-txt')?.value || 'PDFZen';
                ctx.save(); ctx.globalAlpha = 0.65; ctx.fillStyle = '#f43f5e';
                ctx.font = `bold ${Math.max(18, Math.round(canvas.width / 14))}px sans-serif`;
                ctx.textAlign = 'center'; ctx.fillText(label, canvas.width / 2, canvas.height / 2); ctx.restore();
              }
            } else {
              applyPixelFilter(canvas, id, {
                tolerance: document.getElementById('k-im-tol')?.value,
                cbType: document.getElementById('k-cb-t')?.value,
                amount: document.getElementById('k-im-amt')?.value,
                block: document.getElementById('k-im-blk')?.value,
                dotSize: document.getElementById('k-im-dot')?.value,
                gamma: document.getElementById('k-im-gam')?.value,
                levels: document.getElementById('k-im-lvl')?.value,
                threshold: document.getElementById('k-im-thr')?.value,
                hue: document.getElementById('k-im-hue')?.value,
                color: document.getElementById('k-im-col1')?.value,
                color2: document.getElementById('k-im-col2')?.value,
                preset: document.getElementById('k-im-pre')?.value,
                keyColor: document.getElementById('k-im-key')?.value
              });
            }
          }

          const outMime = TARGET_FORMAT[id] || document.getElementById('k-im-fmt')?.value || (id === 'image-compress' || id === 'batch-compress' ? 'image/jpeg' : 'image/png');
          const quality = Math.min(1, Math.max(0.1, parseFloat(document.getElementById('k-im-q')?.value || '0.88') || 0.88));
          const blob = await canvasToBlob(canvas, outMime, quality);
          const ext = outMime.split('/')[1].replace('jpeg', 'jpg');
          return { blob, name: `${file.name.replace(/\.[^.]+$/, '')}_${id}.${ext}`, canvas };
        };

        if (files.length > 1) {
          const zip = new JSZip();
          const previews = [];
          for (const f of files) {
            const res = await processOne(f);
            let filename = res.name.replace(/[\\/]/g, '_');
            for (let n=2; zip.file(filename); n++) filename = `${n}_${res.name.replace(/[\\/]/g, '_')}`;
            zip.file(filename, new Uint8Array(await res.blob.arrayBuffer()));
            if (previews.length < 6) previews.push(res.canvas.toDataURL('image/png'));
          }
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-wrap gap-2 justify-center" style="background:var(--card-bg)">${previews.map((u, idx) => `<img src="${u}" alt="Processed ${idx + 1}" class="h-24 rounded border-2 border-black"/>`).join('')}</div>`;
          setLastResult(await zip.generateAsync({ type: 'blob' }), `${base}_batch.zip`, outEl.appendChild(document.createElement('div')));
        } else {
          const res = await processOne(files[0]);
          const prevWrap = document.createElement('div');
          res.canvas.className = 'mx-auto max-h-64 w-auto border-2 border-black rounded-xl boxy-shadow';
          outEl.innerHTML = ''; outEl.appendChild(res.canvas);
          setLastResult(res.blob, res.name, outEl.appendChild(prevWrap));
        }
      }
    });

    if (id === 'photo-editor') {
      window.kitCleanupCurrent = () => {
        clearTimeout(liveBlobTimer);
        liveBlobTimer = null;
        liveSourceImg = null;
      };
      ['#k-pe-br', '#k-pe-ct', '#k-pe-sat'].forEach(sel => {
        const el = container.querySelector(sel);
        if (el) {
          el.addEventListener('input', () => {
            const outEl = container.querySelector('#kit-output-area');
            if (liveSourceImg && outEl) renderLivePhotoEditor(outEl, false);
          });
        }
      });
    }
  }

  window.KitImageEngine = { mount: mountImageTool };
})();
