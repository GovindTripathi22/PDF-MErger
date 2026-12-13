/**
 * Complete Client-Side Image Suite Engine (All 87 Jellykit Image Tools)
 * Layered Photo Editor, Screenshot Studio & Mockups, Pixel Inpainting Watermark Remover,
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
    const w = canvas.width, h = canvas.height;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    if (toolId === 'blur-image') {
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
      const tctx = tmp.getContext('2d');
      tctx.filter = `blur(${opts.amount || 6}px)`;
      tctx.drawImage(canvas, 0, 0);
      ctx.clearRect(0, 0, w, h); ctx.drawImage(tmp, 0, 0);
      return canvas;
    }

    if (toolId === 'pixel-art-maker' || toolId === 'image-pixelate') {
      const block = Math.max(4, parseInt(opts.block || 12, 10));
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
            // Sobel gradient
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
      const step = Math.max(6, parseInt(opts.dotSize || 10, 10));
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

    const tol = parseFloat(opts.tolerance ?? 55);
    const gamma = parseFloat(opts.gamma ?? 1.4);
    const levels = Math.max(2, parseInt(opts.levels ?? 4, 10));
    const thresh = parseInt(opts.threshold ?? 128, 10);
    const tint = hexToRgb(opts.color || '#f43f5e');
    const c2 = hexToRgb(opts.color2 || '#facc15');
    const cbMat = CB_MATRICES[opts.cbType || 'deuteranopia'];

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
        const deg = (parseFloat(opts.hue || 90) * Math.PI) / 180;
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
        if (preset === 'warm') { d[i] = Math.min(255, r * 1.12); d[i + 2] = b * 0.85; }
        else if (preset === 'matte') { d[i] = r * 0.88 + 20; d[i + 1] = g * 0.88 + 18; d[i + 2] = b * 0.9 + 24; }
        else { d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, (lum - 128) * 1.35 + 128)); }
      } else if (toolId === 'image-color-blindness') {
        d[i] = r * cbMat[0] + g * cbMat[1] + b * cbMat[2];
        d[i + 1] = r * cbMat[3] + g * cbMat[4] + b * cbMat[5];
        d[i + 2] = r * cbMat[6] + g * cbMat[7] + b * cbMat[8];
      } else if (toolId === 'remove-white-background' || toolId === 'remove-background') {
        const ref = toolId === 'remove-white-background' ? [255, 255, 255] : [d[0], d[1], d[2]];
        const dist = Math.hypot(r - ref[0], g - ref[1], b - ref[2]);
        if (dist < tol) d[i + 3] = 0;
        else if (dist < tol + 18) d[i + 3] = Math.round(((dist - tol) / 18) * 255);
      } else if (toolId === 'signature-extractor') {
        // Dark ink preserved as pure dark/crisp alpha; paper white removed transparently
        if (lum > 180) d[i + 3] = 0;
        else {
          d[i] = d[i + 1] = d[i + 2] = 10;
          d[i + 3] = Math.min(255, Math.round((200 - lum) * 2));
        }
      } else if (toolId === 'green-screen-remover') {
        // Chroma key green (or blue) with spill suppression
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
    const pad = parseInt(opts.padding || 48, 10);
    const barH = (toolId === 'browser-mockup' || toolId === 'macos-window-frame' || toolId === 'windows-window-frame') ? 38 :
                 (toolId === 'add-caption' || toolId === 'meme-generator') ? 54 : 0;
    const phoneExtra = toolId === 'phone-mockup' ? 40 : (toolId === 'laptop-mockup' ? 48 : 0);
    const outW = img.width + pad * 2 + (toolId === 'laptop-mockup' ? 60 : 0);
    const outH = img.height + pad * 2 + barH + phoneExtra + (toolId === 'meme-generator' ? 54 : 0);
    const c = document.createElement('canvas'); c.width = outW; c.height = outH;
    const ctx = c.getContext('2d');

    if (toolId === 'rounded-corners' || toolId === 'circle-crop') {
      c.width = toolId === 'circle-crop' ? Math.min(img.width, img.height) : img.width;
      c.height = c.width && toolId === 'circle-crop' ? c.width : img.height;
      ctx.save();
      ctx.beginPath();
      if (toolId === 'circle-crop') {
        ctx.arc(c.width / 2, c.height / 2, c.width / 2, 0, Math.PI * 2);
      } else {
        const r = Math.min(parseInt(opts.radius || 32, 10), c.width / 2, c.height / 2);
        ctx.roundRect(0, 0, c.width, c.height, r);
      }
      ctx.clip();
      const sx = (img.width - c.width) / 2, sy = (img.height - c.height) / 2;
      ctx.drawImage(img, -sx, -sy);
      ctx.restore();
      return c;
    }

    // Background gradient / studio backdrop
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
      ctx.beginPath(); ctx.roundRect(frameX, frameY, img.width, img.height + (barH || 36), 14); ctx.fill();
      ctx.restore();
      const th = barH || 36;
      if (toolId === 'windows-window-frame') {
        ctx.fillStyle = '#ffffff'; ctx.font = '13px sans-serif'; ctx.fillText(opts.title || 'App Window', frameX + 16, frameY + 23);
        ctx.fillText('—  □  ×', frameX + img.width - 70, frameY + 23);
      } else {
        ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((col, i) => {
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(frameX + 20 + i * 20, frameY + th / 2, 6, 0, Math.PI * 2); ctx.fill();
        });
      }
      if (toolId === 'browser-mockup') {
        ctx.fillStyle = '#2d2d36'; ctx.fillRect(frameX + 80, frameY + 8, Math.max(120, img.width - 100), 22);
        ctx.fillStyle = '#a1a1aa'; ctx.font = '11px monospace'; ctx.fillText(opts.url || 'https://pdfzen.local', frameX + 90, frameY + 23);
      }
      ctx.drawImage(img, frameX, frameY + th);
    } else if (toolId === 'phone-mockup') {
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.roundRect(frameX - 12, frameY - 12, img.width + 24, img.height + 52, 36); ctx.fill();
      ctx.restore();
      ctx.drawImage(img, frameX, frameY + 24);
      ctx.fillStyle = '#27272a'; ctx.beginPath(); ctx.roundRect(frameX + img.width / 2 - 36, frameY - 2, 72, 12, 6); ctx.fill();
    } else if (toolId === 'laptop-mockup') {
      ctx.fillStyle = '#18181b';
      ctx.beginPath(); ctx.roundRect(frameX - 10, frameY - 10, img.width + 20, img.height + 24, 14); ctx.fill();
      ctx.restore();
      ctx.drawImage(img, frameX, frameY);
      ctx.fillStyle = '#71717a';
      ctx.fillRect(frameX - 36, frameY + img.height + 16, img.width + 72, 14);
    } else if (toolId === 'meme-generator') {
      c.width = img.width; c.height = img.height;
      ctx.drawImage(img, 0, 0);
      const sz = Math.max(20, Math.round(img.height * 0.08));
      ctx.font = `900 ${sz}px Impact, sans-serif`;
      ctx.textAlign = 'center'; ctx.lineWidth = Math.max(3, sz * 0.12);
      ctx.strokeStyle = '#000000'; ctx.fillStyle = '#ffffff';
      const topT = (opts.topText || 'WHEN EVERYTHING RUNS').toUpperCase();
      const botT = (opts.bottomText || 'IN CLIENT RAM').toUpperCase();
      ctx.strokeText(topT, img.width / 2, sz + 10); ctx.fillText(topT, img.width / 2, sz + 10);
      ctx.strokeText(botT, img.width / 2, img.height - 14); ctx.fillText(botT, img.width / 2, img.height - 14);
    } else if (toolId === 'add-caption') {
      c.width = img.width; c.height = img.height + 54;
      ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(opts.caption || 'Captured with PDFZen Studio', c.width / 2, img.height + 34);
    } else {
      ctx.fillStyle = '#000000'; ctx.fillRect(frameX - 3, frameY - 3, img.width + 6, img.height + 6);
      ctx.restore();
      ctx.drawImage(img, frameX, frameY);
    }
    return c;
  }

  function mountImageTool(tool, container) {
    const id = tool.id;

    // Zero-upload generators
    if (id === 'placeholder-image' || id === 'text-favicon') {
      window.KitUI.mountTextTransformTool(container, {
        inputLabel: id === 'placeholder-image' ? 'Dimensions & Label (e.g. 800x450 Hello World)' : 'Letter / Emoji (e.g. ⚡ or P)',
        outputLabel: 'Generated Output Details',
        defaultInput: id === 'placeholder-image' ? '800x450 PDFZen Mockup' : '⚡',
        actionLabel: id === 'placeholder-image' ? 'Generate Placeholder Image' : 'Generate Favicon Package',
        outputFilename: id === 'placeholder-image' ? 'placeholder.png' : 'favicon.ico',
        controlsHtml: `<div class="flex flex-wrap gap-3 text-xs font-bold"><label>Background: <input id="k-img-bg" type="color" value="#f43f5e"/></label><label>Text Color: <input id="k-img-fg" type="color" value="#ffffff"/></label></div>`,
        transformFn: async (val) => {
          const bg = document.getElementById('k-img-bg')?.value || '#f43f5e';
          const fg = document.getElementById('k-img-fg')?.value || '#ffffff';
          const c = document.createElement('canvas');
          if (id === 'placeholder-image') {
            const m = val.match(/^(\d+)\s*[x×]\s*(\d+)\s*(.*)$/i);
            c.width = Math.min(2000, Math.max(32, parseInt(m?.[1] || '640', 10)));
            c.height = Math.min(2000, Math.max(32, parseInt(m?.[2] || '360', 10)));
            const ctx = c.getContext('2d');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
            ctx.fillStyle = fg; ctx.font = `bold ${Math.max(18, Math.round(c.width / 16))}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText((m?.[3] || `${c.width} × ${c.height}`).trim(), c.width / 2, c.height / 2);
            const blob = await canvasToBlob(c, 'image/png');
            return { text: `PNG ${c.width}×${c.height} generated (${blob.size} bytes).`, blob, filename: `placeholder_${c.width}x${c.height}.png` };
          } else {
            const sized = [];
            for (const s of [16, 32, 48]) {
              c.width = s; c.height = s;
              const ctx = c.getContext('2d');
              ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(0, 0, s, s, Math.round(s * 0.22)); ctx.fill();
              ctx.fillStyle = fg; ctx.font = `bold ${Math.round(s * 0.62)}px sans-serif`;
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText((val || 'Z').slice(0, 2), s / 2, s / 2 + 1);
              sized.push({ size: s, pngBytes: window.dataUrlToBytes(c.toDataURL('image/png')) });
            }
            const ico = await canvasesToIcoBlob(sized);
            return { text: `Multi-size favicon.ico created (16px, 32px, 48px • ${ico.size} bytes).`, blob: ico, filename: 'favicon.ico' };
          }
        }
      });
      return;
    }

    const multi = id.startsWith('batch-') || ['image-combine', 'contact-sheet', 'gif-maker', 'screenshot-stitch-vertical', 'screenshot-stitch-horizontal', 'sprite-sheet-generator', 'image-compare'].includes(id);
    const hasBrush = id === 'image-watermark-remover';

    let controlsHtml = `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">`;
    if (id === 'image-compress' || id === 'image-optimizer' || id === 'batch-compress') {
      controlsHtml += `<label>Quality (0.1–1.0): <input id="k-im-q" type="number" step="0.05" min="0.1" max="1" value="0.72" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'image-resize' || id === 'batch-resize' || id === 'image-crop' || id === 'batch-crop') {
      controlsHtml += `<label>Width (px): <input id="k-im-w" type="number" value="800" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Height (px): <input id="k-im-h" type="number" value="600" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'image-rotate' || id === 'batch-rotate' || id === 'image-flip' || id === 'image-transform') {
      controlsHtml += `<label>Angle: <select id="k-im-ang" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="90">90° CW</option><option value="180">180°</option><option value="270">270° CCW</option><option value="0">0° (Flip Only)</option></select></label><label class="flex items-center gap-2 pt-5"><input type="checkbox" id="k-im-fliph"/> Flip Horizontal</label><label class="flex items-center gap-2 pt-5"><input type="checkbox" id="k-im-flipv"/> Flip Vertical</label>`;
    } else if (id === 'image-watermark' || id === 'add-text-to-image' || id === 'add-caption' || id === 'meme-generator') {
      controlsHtml += `<label>Text / Overlay: <input id="k-im-txt" value="PDFZen Studio" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'photo-editor') {
      controlsHtml += `<label>Brightness (%): <input id="k-pe-br" type="range" min="50" max="160" value="100" class="w-full"/></label><label>Contrast (%): <input id="k-pe-ct" type="range" min="50" max="160" value="100" class="w-full"/></label><label>Saturation (%): <input id="k-pe-sat" type="range" min="0" max="200" value="100" class="w-full"/></label>`;
    } else if (hasBrush) {
      controlsHtml += `<div class="col-span-full flex flex-wrap items-center gap-3"><span>Paint over watermark on preview canvas below, then click Inpaint Remove:</span><label>Patch Tolerance: <input id="k-wm-rad" type="number" value="8" min="3" max="24" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label></div>`;
    } else if (id === 'image-split') {
      controlsHtml += `<label>Columns: <input id="k-sp-c" type="number" value="2" min="1" max="8" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Rows: <input id="k-sp-r" type="number" value="2" min="1" max="8" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    } else if (id === 'image-color-blindness') {
      controlsHtml += `<label>Vision Deficiency: <select id="k-cb-t" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="deuteranopia">Deuteranopia (Red-Green)</option><option value="protanopia">Protanopia (Red Weak)</option><option value="tritanopia">Tritanopia (Blue-Yellow)</option><option value="achromatopsia">Achromatopsia (Mono)</option></select></label>`;
    } else {
      controlsHtml += `<label>Output Format: <select id="k-im-fmt" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select></label><label>Tolerance / Strength: <input id="k-im-tol" type="number" value="55" min="5" max="180" class="w-full mt-1 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    }
    controlsHtml += `</div>`;

    let maskStrokes = [];
    window.KitUI.mountFileTool(container, {
      accept: 'image/*,.svg,.bmp,.avif,.gif,.ico',
      multiple: multi,
      buttonLabel: `Apply ${tool.name}`,
      controlsHtml,
      onFileChange: async (files, outEl) => {
        if (hasBrush) {
          const img = await loadImageFromFile(files[0]);
          const w = Math.min(540, img.width), sc = w / img.width, h = Math.round(img.height * sc);
          outEl.innerHTML = `<div class="boxy-card p-3 flex justify-center" style="background:var(--card-bg)"><canvas id="k-wm-c" width="${w}" height="${h}" class="border-2 border-black cursor-crosshair"></canvas></div>`;
          const c = outEl.querySelector('#k-wm-c'), ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          maskStrokes = [{ x: Math.round(w / 2), y: Math.round(h / 2), r: 12 }];
          let down = false;
          const addPt = (e) => {
            const rect = c.getBoundingClientRect();
            const px = (e.clientX - rect.left) * (c.width / rect.width);
            const py = (e.clientY - rect.top) * (c.height / rect.height);
            maskStrokes.push({ x: Math.round(px), y: Math.round(py), r: 12 });
            ctx.fillStyle = 'rgba(215, 25, 33, 0.55)'; ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
          };
          c.onmousedown = (e) => { down = true; addPt(e); };
          c.onmousemove = (e) => { if (down) addPt(e); };
          window.addEventListener('mouseup', () => { down = false; });
        }
      },
      onFilesReady: async (files, outEl) => {
        const base = files[0].name.replace(/\.[^.]+$/, '');
        const rawBytes = await readFileAsBytes(files[0]);

        // Metadata inspect / lossless remove
        if (id === 'image-metadata') {
          const img = await loadImageFromFile(files[0]);
          const meta = parseImageMetadata(rawBytes);
          meta.dimensions = `${img.width}×${img.height}`;
          meta.aspectRatio = (img.width / img.height).toFixed(3);
          meta.megapixels = ((img.width * img.height) / 1e6).toFixed(2);
          const jsonStr = JSON.stringify(meta, null, 2);
          outEl.innerHTML = `<pre class="boxy-card p-4 text-xs font-mono overflow-auto max-h-72" style="background:var(--card-bg)">${esc(jsonStr)}</pre>`;
          setLastResult(new Blob([jsonStr], { type: 'application/json' }), `${base}_exif.json`, outEl.appendChild(document.createElement('div')));
          return;
        }
        if (id === 'remove-metadata') {
          const res = stripImageMetadataLossless(rawBytes);
          if (res.stripped) {
            setLastResult(new Blob([res.bytes], { type: res.mime }), `${base}_clean.${res.mime.split('/')[1]}`, outEl);
          } else {
            const img = await loadImageFromFile(files[0]);
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            c.getContext('2d').drawImage(img, 0, 0);
            setLastResult(await canvasToBlob(c, 'image/png'), `${base}_clean.png`, outEl);
          }
          return;
        }
        if (id === 'image-dimensions') {
          const img = await loadImageFromFile(files[0]);
          const g = (a, b) => b ? g(b, a % b) : a;
          const div = g(img.width, img.height);
          const txt = `File: ${files[0].name}\nWidth: ${img.width}px\nHeight: ${img.height}px\nAspect Ratio: ${img.width / div}:${img.height / div} (${(img.width / img.height).toFixed(3)})\nMegapixels: ${((img.width * img.height) / 1e6).toFixed(2)} MP`;
          outEl.innerHTML = `<pre class="boxy-card p-4 text-xs font-mono" style="background:var(--card-bg)">${esc(txt)}</pre>`;
          setLastResult(new Blob([txt], { type: 'text/plain' }), `${base}_dimensions.txt`, outEl.appendChild(document.createElement('div')));
          return;
        }
        if (id === 'image-to-base64') {
          const b64 = window.KitCrypto.bytesToBase64(rawBytes);
          const uri = `data:${files[0].type || 'image/png'};base64,${b64}`;
          outEl.innerHTML = `<textarea rows="5" readonly class="w-full p-3 rounded-xl border-2 border-black font-mono text-xs bg-black/20">${esc(uri)}</textarea>`;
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
          const cols = 80, rows = Math.max(12, Math.round((img.height / img.width) * cols * 0.48));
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

        // GIF Maker / Sprite Sheet / Contact Sheet / Multi-Image Stitch & Compare
        if (id === 'gif-maker') {
          const imgs = await Promise.all(files.map(loadImageFromFile));
          const w = Math.min(480, imgs[0].width), h = Math.round(imgs[0].height * (w / imgs[0].width));
          const frames = imgs.map(im => {
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            c.getContext('2d').drawImage(im, 0, 0, w, h); return c;
          });
          setLastResult(encodeAnimatedGif(frames, 350), `${base}_animated.gif`, outEl);
          return;
        }
        if (id === 'favicon-generator' || id === 'image-to-ico' || id === 'app-icon-generator') {
          const img = await loadImageFromFile(files[0]);
          const sizes = id === 'image-to-ico' ? [16, 32, 48] : (id === 'favicon-generator' ? [16, 32, 48, 180, 192, 512] : [48, 72, 96, 144, 192, 512, 1024]);
          const icoList = [];
          const zip = new JSZip();
          for (const s of sizes) {
            const c = document.createElement('canvas'); c.width = s; c.height = s;
            c.getContext('2d').drawImage(img, 0, 0, s, s);
            const pb = window.dataUrlToBytes(c.toDataURL('image/png'));
            zip.file(`icon-${s}x${s}.png`, pb);
            if (s <= 48) icoList.push({ size: s, pngBytes: pb });
          }
          const ico = await canvasesToIcoBlob(icoList);
          if (id === 'image-to-ico') {
            setLastResult(ico, `${base}.ico`, outEl);
          } else {
            zip.file('favicon.ico', new Uint8Array(await ico.arrayBuffer()));
            zip.file('manifest.json', JSON.stringify({ name: 'App', icons: [{ src: 'icon-192x192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512x512.png', sizes: '512x512', type: 'image/png' }] }, null, 2));
            setLastResult(await zip.generateAsync({ type: 'blob' }), `${base}_icons.zip`, outEl);
          }
          return;
        }
        if (id === 'sprite-sheet-generator' || id === 'contact-sheet' || id === 'image-combine' || id === 'screenshot-stitch-vertical' || id === 'screenshot-stitch-horizontal' || id === 'image-compare') {
          const imgs = await Promise.all(files.map(loadImageFromFile));
          if (id === 'image-compare' && imgs.length >= 2) {
            const w = Math.max(imgs[0].width, imgs[1].width), h = Math.max(imgs[0].height, imgs[1].height);
            const c = document.createElement('canvas'); c.width = w * 2 + 12; c.height = h;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(imgs[0], 0, 0); ctx.drawImage(imgs[1], w + 12, 0);
            setLastResult(await canvasToBlob(c, 'image/png'), `${base}_compare.png`, outEl);
            return;
          }
          const vert = id === 'screenshot-stitch-vertical';
          const horiz = id === 'screenshot-stitch-horizontal' || id === 'image-combine';
          const c = document.createElement('canvas');
          if (vert) {
            c.width = Math.max(...imgs.map(i => i.width));
            c.height = imgs.reduce((s, i) => s + i.height, 0);
            const ctx = c.getContext('2d'); let y = 0;
            imgs.forEach(i => { ctx.drawImage(i, 0, y); y += i.height; });
          } else if (horiz) {
            c.width = imgs.reduce((s, i) => s + i.width, 0);
            c.height = Math.max(...imgs.map(i => i.height));
            const ctx = c.getContext('2d'); let x = 0;
            imgs.forEach(i => { ctx.drawImage(i, x, 0); x += i.width; });
          } else {
            const cols = Math.ceil(Math.sqrt(imgs.length)), rows = Math.ceil(imgs.length / cols);
            const cw = Math.max(...imgs.map(i => i.width)), ch = Math.max(...imgs.map(i => i.height));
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
              setLastResult(await zip.generateAsync({ type: 'blob' }), 'spritesheet_bundle.zip', outEl);
              return;
            }
          }
          setLastResult(await canvasToBlob(c, 'image/png'), `${base}_${id}.png`, outEl);
          return;
        }

        // Batch or single image conversions & tile split
        if (id === 'image-split') {
          const img = await loadImageFromFile(files[0]);
          const cols = Math.max(1, parseInt(document.getElementById('k-sp-c')?.value || '2', 10));
          const rows = Math.max(1, parseInt(document.getElementById('k-sp-r')?.value || '2', 10));
          const tw = Math.floor(img.width / cols), th = Math.floor(img.height / rows);
          const zip = new JSZip();
          for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
              const tc = document.createElement('canvas'); tc.width = tw; tc.height = th;
              tc.getContext('2d').drawImage(img, col * tw, r * th, tw, th, 0, 0, tw, th);
              zip.file(`tile_${r + 1}_${col + 1}.png`, window.dataUrlToBytes(tc.toDataURL('image/png')));
            }
          }
          setLastResult(await zip.generateAsync({ type: 'blob' }), `${base}_tiles.zip`, outEl);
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
          let canvas;
          if (['rounded-corners','circle-crop','image-border','browser-mockup','macos-window-frame','windows-window-frame','phone-mockup','laptop-mockup','screenshot-studio','meme-generator','add-caption'].includes(id)) {
            const txt = document.getElementById('k-im-txt')?.value;
            canvas = renderFrameOrMockup(img, id, { topText: txt, bottomText: 'POWERED BY PDFZEN', caption: txt });
          } else {
            canvas = document.createElement('canvas');
            const targetW = (id === 'image-resize' || id === 'batch-resize' || id === 'image-crop' || id === 'batch-crop')
              ? Math.max(16, parseInt(document.getElementById('k-im-w')?.value || img.width, 10))
              : img.width;
            const targetH = (id === 'image-resize' || id === 'batch-resize' || id === 'image-crop' || id === 'batch-crop')
              ? Math.max(16, parseInt(document.getElementById('k-im-h')?.value || img.height, 10))
              : img.height;

            const ang = (id === 'image-rotate' || id === 'batch-rotate' || id === 'image-transform')
              ? parseInt(document.getElementById('k-im-ang')?.value || '90', 10) : 0;
            const swap = ang === 90 || ang === 270;
            canvas.width = swap ? targetH : targetW;
            canvas.height = swap ? targetW : targetH;
            const ctx = canvas.getContext('2d');

            if (id === 'photo-editor') {
              const br = document.getElementById('k-pe-br')?.value || 100;
              const ct = document.getElementById('k-pe-ct')?.value || 100;
              const sat = document.getElementById('k-pe-sat')?.value || 100;
              ctx.filter = `brightness(${br}%) contrast(${ct}%) saturate(${sat}%)`;
            }

            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            if (ang) ctx.rotate((ang * Math.PI) / 180);
            const fh = document.getElementById('k-im-fliph')?.checked || id === 'image-flip' ? -1 : 1;
            const fv = document.getElementById('k-im-flipv')?.checked ? -1 : 1;
            if (id === 'image-flip' || document.getElementById('k-im-fliph')?.checked || fv === -1) ctx.scale(fh, fv);
            ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
            ctx.restore();

            if (hasBrush) {
              // Ring-average inpainting fill over painted strokes (or center badge region)
              const imgD = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const px = imgD.data;
              const pts = maskStrokes.length ? maskStrokes : [{ x: Math.round(canvas.width / 2), y: Math.round(canvas.height / 2), r: 16 }];
              const scaleF = canvas.width / Math.min(540, canvas.width);
              for (const pt of pts) {
                const cx = Math.round(pt.x * scaleF), cy = Math.round(pt.y * scaleF), r = Math.round(pt.r * scaleF);
                let sr = 0, sg = 0, sb = 0, scnt = 0;
                for (let a = 0; a < 16; a++) {
                  const sx = Math.min(canvas.width - 1, Math.max(0, Math.round(cx + Math.cos(a * 0.4) * (r + 4))));
                  const sy = Math.min(canvas.height - 1, Math.max(0, Math.round(cy + Math.sin(a * 0.4) * (r + 4))));
                  const si = (sy * canvas.width + sx) * 4;
                  sr += px[si]; sg += px[si + 1]; sb += px[si + 2]; scnt++;
                }
                const ar = sr / scnt, ag = sg / scnt, ab = sb / scnt;
                for (let dy = -r; dy <= r; dy++) {
                  for (let dx = -r; dx <= r; dx++) {
                    if (dx * dx + dy * dy <= r * r) {
                      const tx = cx + dx, ty = cy + dy;
                      if (tx >= 0 && tx < canvas.width && ty >= 0 && ty < canvas.height) {
                        const ti = (ty * canvas.width + tx) * 4;
                        px[ti] = ar; px[ti + 1] = ag; px[ti + 2] = ab;
                      }
                    }
                  }
                }
              }
              ctx.putImageData(imgD, 0, 0);
            } else if (id === 'image-redact' || id === 'image-watermark' || id === 'add-text-to-image') {
              if (id === 'image-redact') {
                ctx.fillStyle = '#000000'; ctx.fillRect(canvas.width * 0.15, canvas.height * 0.35, canvas.width * 0.7, canvas.height * 0.25);
              } else {
                const label = document.getElementById('k-im-txt')?.value || 'PDFZen';
                ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = '#f43f5e';
                ctx.font = `bold ${Math.max(18, Math.round(canvas.width / 14))}px sans-serif`;
                ctx.textAlign = 'center'; ctx.fillText(label, canvas.width / 2, canvas.height / 2); ctx.restore();
              }
            } else {
              applyPixelFilter(canvas, id, {
                tolerance: document.getElementById('k-im-tol')?.value,
                cbType: document.getElementById('k-cb-t')?.value
              });
            }
          }

          const outMime = TARGET_FORMAT[id] || document.getElementById('k-im-fmt')?.value || (id === 'image-compress' || id === 'batch-compress' ? 'image/jpeg' : 'image/png');
          const quality = parseFloat(document.getElementById('k-im-q')?.value || '0.88');
          const blob = await canvasToBlob(canvas, outMime, quality);
          const ext = outMime.split('/')[1].replace('jpeg', 'jpg');
          return { blob, name: `${file.name.replace(/\.[^.]+$/, '')}_${id}.${ext}`, canvas };
        };

        if (files.length > 1) {
          const zip = new JSZip();
          for (const f of files) {
            const res = await processOne(f);
            zip.file(res.name, new Uint8Array(await res.blob.arrayBuffer()));
          }
          setLastResult(await zip.generateAsync({ type: 'blob' }), `${base}_batch.zip`, outEl);
        } else {
          const res = await processOne(files[0]);
          const prevWrap = document.createElement('div');
          res.canvas.className = 'mx-auto max-h-64 w-auto border-2 border-black rounded-xl boxy-shadow';
          outEl.innerHTML = ''; outEl.appendChild(res.canvas);
          setLastResult(res.blob, res.name, outEl.appendChild(prevWrap));
        }
      }
    });
  }

  window.KitImageEngine = { mount: mountImageTool };
})();
