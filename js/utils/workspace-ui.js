/**
 * Shared Interactive Workspace UI Helpers for Kit Engines
 * Provides rich inline live previews (Image, Audio, Video, PDF, Text, ZIP),
 * drag-over bounce feedback, and clear error recovery across all 5 themes.
 */
(function () {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function svgIcon(name, cls = '', opts = {}) {
    return window.KitIcons ? window.KitIcons.svg(name, cls, opts) : `<span class="material-symbols-outlined ${cls}">${esc(name)}</span>`;
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n <= 0) return '0 B';
    const k = 1024;
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(Math.floor(Math.log(n) / Math.log(k)), units.length - 1);
    return `${parseFloat((n / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1))} ${units[i]}`;
  }

  function revokePreviewUrl(el) {
    if (el && el._kitPreviewUrl) {
      const oldUrl = el._kitPreviewUrl;
      el._kitPreviewUrl = null;
      el.querySelectorAll?.('img, audio, video').forEach(m => {
        try { m.pause?.(); m.removeAttribute('src'); } catch (e) {}
      });
      setTimeout(() => { try { URL.revokeObjectURL(oldUrl); } catch (e) {} }, 3000);
    }
  }

  function detectPreviewKind(blob, filename) {
    const type = String(blob?.type || '').toLowerCase();
    const fname = String(filename || '').toLowerCase();
    if (/^image\//.test(type) || /\.(png|jpe?g|webp|gif|svg|bmp|ico|avif)$/.test(fname)) return 'image';
    if (/^audio\//.test(type) || /\.(wav|mp3|ogg|m4a|flac|aac|opus)$/.test(fname)) return 'audio';
    if (/^video\//.test(type) || /\.(webm|mp4|mov|mkv|ogv)$/.test(fname)) return 'video';
    if (/pdf/.test(type) || /\.pdf$/.test(fname)) return 'pdf';
    if (/zip/.test(type) || /\.zip$/.test(fname)) return 'zip';
    if (/^(text\/|application\/(json|xml|javascript))/.test(type) || /\.(txt|json|csv|tsv|md|html?|xml|css|js|ts|sql|ya?ml|ini|log)$/.test(fname)) return 'text';
    return 'binary';
  }

  async function hydratePdfCard(blob, cardEl) {
    if (!cardEl || !blob) return;
    const badge = cardEl.querySelector('.kit-pdf-pages-badge');
    const thumbSlot = cardEl.querySelector('.kit-pdf-thumb-slot');
    try {
      const ab = await blob.arrayBuffer();
      const bytes = new Uint8Array(ab);
      if (window.pdfjsLib) {
        const pdf = await window.pdfjsLib.getDocument({ data: bytes.slice() }).promise;
        if (!cardEl.isConnected) return;
        if (badge) badge.innerText = `${pdf.numPages} Page${pdf.numPages === 1 ? '' : 's'}`;
        if (thumbSlot) {
          const page = await pdf.getPage(1);
          const vp0 = page.getViewport({ scale: 1 });
          const scale = Math.min(1.2, Math.max(0.25, 96 / Math.max(1, vp0.width)));
          const vp = page.getViewport({ scale });
          const c = document.createElement('canvas');
          c.width = Math.max(40, Math.round(vp.width));
          c.height = Math.max(50, Math.round(vp.height));
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          if (!cardEl.isConnected) return;
          c.className = 'w-full h-full object-contain block';
          thumbSlot.innerHTML = '';
          thumbSlot.appendChild(c);
        }
        return;
      }
      if (window.PDFLib) {
        const doc = await window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false });
        if (badge && cardEl.isConnected) {
          const cnt = doc.getPageCount();
          badge.innerText = `${cnt} Page${cnt === 1 ? '' : 's'}`;
        }
        return;
      }
    } catch (e) {
      // Encrypted or partial PDF fallback
    }
    if (badge && cardEl.isConnected) badge.innerText = 'PDF Ready';
  }

  async function hydrateZipCard(blob, slotEl) {
    if (!slotEl || !blob || !window.JSZip) return;
    try {
      const zip = await window.JSZip.loadAsync(await blob.arrayBuffer());
      if (!slotEl.isConnected) return;
      const entries = Object.keys(zip.files).filter(k => !zip.files[k].dir);
      const previewList = entries.slice(0, 4).map(esc).join(', ');
      const more = entries.length > 4 ? ` +${entries.length - 4} more` : '';
      slotEl.innerText = `${entries.length} archived file${entries.length === 1 ? '' : 's'}${previewList ? `: ${previewList}${more}` : ''}`;
    } catch (e) {}
  }

  async function hydrateTextSnippet(blob, slotEl) {
    if (!slotEl || !blob || blob.size > 256 * 1024) return;
    try {
      const txt = await blob.text();
      if (!slotEl.isConnected || !txt.trim()) return;
      const trimmed = txt.length > 1000 ? `${txt.slice(0, 1000)}\n... (${txt.length.toLocaleString()} chars total)` : txt;
      slotEl.innerHTML = `<pre class="p-3 rounded-xl border border-black/30 bg-black/15 font-mono text-[11px] max-h-44 overflow-auto whitespace-pre-wrap break-words text-left" style="color:var(--fg)">${esc(trimmed)}</pre>`;
    } catch (e) {}
  }

  function downloadBlob(blob, filename) {
    if (!blob) return;
    window.processedBlob = blob;
    window.processedFilename = filename;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
    if (typeof window.showToast === 'function') window.showToast(`Downloaded ${filename}`, 'success');
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(String(text));
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = String(text);
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (typeof window.showToast === 'function') window.showToast('Copied to clipboard!', 'success');
  }

  function readFileAsBytes(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(new Uint8Array(fr.result));
      fr.onerror = () => reject(fr.error || new Error('Failed to read file'));
      fr.readAsArrayBuffer(file);
    });
  }

  function loadImageFromFile(fileOrBytes) {
    return new Promise((resolve, reject) => {
      const blob = fileOrBytes instanceof Blob ? fileOrBytes : new Blob([fileOrBytes]);
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Invalid image file')); };
      img.src = url;
    });
  }

  function canvasToBlob(canvas, mime = 'image/png', quality = 0.92) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(async b => {
        try {
          if (!b || !b.size || b.type !== mime) throw new Error(`Browser cannot encode ${mime}. Choose another format.`);
          const header = new Uint8Array(await b.slice(0,12).arrayBuffer());
          const ascii = String.fromCharCode(...header);
          const ok = mime === 'image/png' ? [137,80,78,71,13,10,26,10].every((v,i)=>header[i]===v)
            : mime === 'image/jpeg' ? header[0]===255 && header[1]===216 && header[2]===255
            : mime === 'image/webp' ? ascii.startsWith('RIFF') && ascii.endsWith('WEBP')
            : mime === 'image/avif' && ascii.slice(4,12)==='ftypavif';
          if (!ok) throw new Error('Image format verification failed.');
          resolve(b);
        } catch (error) { reject(error); }
      }, mime, quality);
    });
  }

  function buildPreviewMarkup(blob, filename, objUrl, opts = {}) {
    const kind = detectPreviewKind(blob, filename);
    const hasSiblingVisual = !!opts.hasSiblingVisual;
    const hasSiblingText = !!opts.hasSiblingText;

    if (kind === 'image' && !hasSiblingVisual) {
      return `
        <div class="kit-preview-frame p-3 rounded-xl border-2 border-black/25 bg-black/10 flex flex-col items-center justify-center gap-2">
          <img src="${objUrl}" alt="${esc(filename)} preview" class="kit-preview-media max-h-64 max-w-full rounded-lg border-2 border-black object-contain bg-black/5"/>
          <span class="text-[10px] font-mono uppercase opacity-75">Live Image Preview • ${formatBytes(blob.size)}</span>
        </div>`;
    }
    if (kind === 'audio') {
      return `
        <div class="kit-preview-frame p-3 rounded-xl border-2 border-black/25 bg-black/10 space-y-2">
          <div class="text-[11px] font-mono font-black uppercase opacity-80 flex items-center gap-1.5">
            ${svgIcon('audio-waveform', 'w-4 h-4 text-brand-lime')}
            <span>Live Audio Player (${formatBytes(blob.size)})</span>
          </div>
          <audio controls preload="metadata" src="${objUrl}" class="kit-preview-media w-full"></audio>
        </div>`;
    }
    if (kind === 'video') {
      return `
        <div class="kit-preview-frame p-3 rounded-xl border-2 border-black/25 bg-black/10 space-y-2">
          <div class="text-[11px] font-mono font-black uppercase opacity-80 flex items-center gap-1.5">
            ${svgIcon('film', 'w-4 h-4 text-brand-pink')}
            <span>Live Video Preview (${formatBytes(blob.size)})</span>
          </div>
          <video controls playsinline preload="metadata" src="${objUrl}" class="kit-preview-media w-full max-h-72 rounded-lg border-2 border-black bg-black"></video>
        </div>`;
    }
    if (kind === 'pdf') {
      return `
        <div class="kit-preview-pdf-card p-3 rounded-xl border-2 border-black/25 bg-black/10 flex items-center gap-4 flex-wrap">
          <div class="kit-pdf-thumb-slot w-20 h-28 rounded-lg border-2 border-black bg-white text-black flex flex-col items-center justify-center shrink-0 overflow-hidden shadow">
            ${svgIcon('file-text', 'w-7 h-7 text-red-600')}
            <span class="text-[9px] font-mono font-black uppercase">PDF</span>
          </div>
          <div class="min-w-0 flex-1 space-y-1.5 text-left">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-black uppercase">PDF Output Preview</span>
              <span class="kit-pdf-pages-badge sticker-badge px-2 py-0.5 rounded bg-brand-cyan text-black text-[10px]">Inspecting...</span>
            </div>
            <div class="text-[11px] font-mono opacity-80 break-all">${esc(filename)} • ${formatBytes(blob.size)}</div>
            <div class="text-[11px] opacity-75">Compiled 100% locally in browser RAM</div>
          </div>
        </div>`;
    }
    if (kind === 'zip') {
      return `<div class="kit-preview-zip-slot px-3 py-2 rounded-xl border border-black/25 bg-black/10 text-[11px] font-mono opacity-85">Archive bundle (${formatBytes(blob.size)})</div>`;
    }
    if (kind === 'text' && !hasSiblingText) {
      return `<div class="kit-preview-text-slot"></div>`;
    }
    return '';
  }

  function hydratePreviewElement(blob, kind, rootEl) {
    if (!rootEl) return;
    if (kind === 'pdf') {
      const pdfCard = rootEl.querySelector('.kit-preview-pdf-card');
      if (pdfCard) hydratePdfCard(blob, pdfCard);
    } else if (kind === 'zip') {
      const zipSlot = rootEl.querySelector('.kit-preview-zip-slot');
      if (zipSlot) hydrateZipCard(blob, zipSlot);
    } else if (kind === 'text') {
      const textSlot = rootEl.querySelector('.kit-preview-text-slot');
      if (textSlot) hydrateTextSnippet(blob, textSlot);
    }
  }

  function setLastResult(blob, filename, previewEl) {
    window.kitLastBlob = blob;
    window.kitLastFilename = filename;
    window.processedBlob = blob;
    window.processedFilename = filename;

    if (!previewEl || !blob) return;

    revokePreviewUrl(previewEl);
    const objUrl = URL.createObjectURL(blob);
    previewEl._kitPreviewUrl = objUrl;

    const kind = detectPreviewKind(blob, filename);
    const hasSiblingVisual = Boolean(
      previewEl.parentElement &&
      Array.from(previewEl.parentElement.querySelectorAll('canvas, img, audio, video')).some(el => !previewEl.contains(el))
    );
    const hasSiblingText = Boolean(
      previewEl.parentElement &&
      Array.from(previewEl.parentElement.querySelectorAll('pre, textarea')).some(el => !previewEl.contains(el))
    );

    const leadBadge = (kind === 'image' && hasSiblingVisual)
      ? `<img src="${objUrl}" alt="${esc(filename)} thumbnail" class="w-12 h-12 rounded-xl border-2 border-black object-cover shrink-0 bg-black/10"/>`
      : `<span class="w-10 h-10 rounded-xl bg-brand-lime text-black border-2 border-black flex items-center justify-center shrink-0">
           ${svgIcon(kind === 'audio' ? 'music' : kind === 'video' ? 'film' : kind === 'pdf' ? 'file-text' : kind === 'image' ? 'images' : 'check-circle-2', 'w-5 h-5')}
         </span>`;

    const extraBtn = kind === 'text'
      ? `<button type="button" id="kit-result-copy-btn" class="btn-boxy px-4 py-2 min-h-[38px] bg-brand-cyan text-black text-xs font-black flex items-center gap-1.5">
           ${svgIcon('copy', 'w-3.5 h-3.5')}
           <span>COPY</span>
         </button>`
      : (kind === 'pdf' || kind === 'image')
      ? `<a href="${objUrl}" target="_blank" rel="noopener" class="btn-boxy px-4 py-2 min-h-[38px] bg-card-bg text-xs font-black flex items-center gap-1.5" style="background:var(--card-bg);color:var(--fg)">
           ${svgIcon('external-link', 'w-3.5 h-3.5')}
           <span>OPEN</span>
         </a>`
      : '';

    const previewBody = buildPreviewMarkup(blob, filename, objUrl, { hasSiblingVisual, hasSiblingText });

    previewEl.innerHTML = `
      <div class="kit-result-card boxy-card p-3.5 sm:p-4 mt-4 space-y-3" style="background:var(--card-bg-alt);color:var(--fg)">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0 flex-1">
            ${leadBadge}
            <div class="min-w-0">
              <div class="text-xs font-black uppercase font-dotmatrix break-all">${esc(filename)}</div>
              <div class="text-[11px] font-mono opacity-80">${formatBytes(blob.size)} (${blob.size.toLocaleString()} bytes) • Processed in local RAM</div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
            ${extraBtn}
            <button type="button" id="kit-result-download-btn" class="btn-boxy btn-primary-nothing flex-1 sm:flex-none px-5 py-2 min-h-[38px] bg-brand-yellow text-black text-xs font-black flex items-center justify-center gap-1.5">
              ${svgIcon('download', 'w-4 h-4')}
              <span>DOWNLOAD</span>
            </button>
          </div>
        </div>
        ${previewBody}
      </div>`;

    const dlBtn = previewEl.querySelector('#kit-result-download-btn');
    if (dlBtn) dlBtn.onclick = () => downloadBlob(blob, filename);

    const copyBtn = previewEl.querySelector('#kit-result-copy-btn');
    if (copyBtn) {
      copyBtn.onclick = async () => {
        try {
          const text = await blob.text();
          await copyText(text);
        } catch (e) {
          if (typeof window.showToast === 'function') window.showToast('Unable to copy binary output', 'error');
        }
      };
    }

    hydratePreviewElement(blob, kind, previewEl);
  }

  /**
   * Builds a clean File Drop + Run workspace shell for file-based tools.
   */
  function hasMeaningfulControls(html) {
    if (!html || !String(html).trim()) return false;
    const probe = document.createElement('div');
    probe.innerHTML = String(html);
    return Boolean(
      probe.querySelector('input, select, textarea, button, canvas, svg, label, img') ||
      probe.textContent.trim().length > 0
    );
  }

  function mountFileTool(container, opts) {
    const {
      accept = '*/*', multiple = false, buttonLabel = 'Run Tool',
      controlsHtml = '', defaultHint = 'Drag & drop or choose file(s) — zero server uploads.',
      onFilesReady
    } = opts;
    const showControls = hasMeaningfulControls(controlsHtml);
    const curToolId = window.currentTool?.id || '';
    const isPureViewer = ['pdf-viewer', 'pdf-presentation', 'image-viewer'].includes(curToolId);

    container.innerHTML = `
      <div class="space-y-4 sm:space-y-5">
        <div class="drop-zone-boxy p-5 sm:p-8 text-center cursor-pointer flex flex-col items-center justify-center bg-black/10 relative" id="kit-drop-zone">
          <input type="file" id="kit-file-input" class="hidden" accept="${esc(accept)}" ${multiple ? 'multiple' : ''}/>
          <span id="kit-dz-icon" class="kit-icon-slot text-brand-yellow mb-2 transition-transform">${svgIcon('file-up', 'w-9 h-9 sm:w-10 sm:h-10')}</span>
          <div id="kit-dz-hint" class="text-sm sm:text-lg font-black uppercase">${esc(defaultHint)}</div>
          <div id="kit-file-chosen" class="text-xs font-mono text-brand-lime mt-2 font-bold flex flex-wrap items-center justify-center gap-2 break-all"></div>
          <div class="flex flex-wrap items-center justify-center gap-2 mt-3.5 w-full sm:w-auto">
            <button type="button" id="kit-choose-btn" class="btn-boxy w-full sm:w-auto px-6 py-2.5 min-h-[42px] bg-brand-lime text-black text-xs font-black flex items-center justify-center gap-1.5">
              ${svgIcon('folder-open', 'w-4 h-4')}
              <span>Choose File${multiple ? 's' : ''}</span>
            </button>
            <button type="button" id="kit-clear-files-btn" class="hidden btn-boxy px-4 py-2.5 min-h-[42px] bg-card-bg text-xs font-black items-center gap-1" style="background:var(--card-bg);color:var(--fg)">
              ${svgIcon('x', 'w-3.5 h-3.5')}
              <span>Clear</span>
            </button>
          </div>
        </div>
        ${showControls ? `<div id="kit-tool-controls" class="boxy-card p-3.5 sm:p-5 space-y-3 sm:space-y-4" style="background:var(--card-bg)">${controlsHtml}</div>` : ''}
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span class="text-xs font-mono opacity-75 flex items-center gap-2">
            <span class="nothing-dot-led"></span> ${isPureViewer ? 'Instant Viewer · Auto-opens on file drop' : 'Local RAM Engine Ready'}
          </span>
          <button type="button" id="kit-run-btn" class="${isPureViewer ? 'hidden ' : ''}btn-boxy btn-primary-nothing w-full sm:w-auto px-7 py-3 min-h-[44px] bg-brand-yellow text-black text-sm font-black flex items-center justify-center gap-2">
            ${svgIcon('zap', 'w-4 h-4')}
            <span>${esc(buttonLabel)}</span>
          </button>
        </div>
        <div id="kit-output-area" class="space-y-4"></div>
      </div>`;

    const input = container.querySelector('#kit-file-input');
    const dz = container.querySelector('#kit-drop-zone');
    const dzIcon = container.querySelector('#kit-dz-icon');
    const dzHint = container.querySelector('#kit-dz-hint');
    const chosen = container.querySelector('#kit-file-chosen');
    const chooseBtn = container.querySelector('#kit-choose-btn');
    const clearBtn = container.querySelector('#kit-clear-files-btn');
    const runBtn = container.querySelector('#kit-run-btn');
    const outputArea = container.querySelector('#kit-output-area');

    window.kitActiveFiles = [];
    // Lifecycle-scoped listener AbortController so reused #kit-tool-stage never leaks listeners
    if (container._kitMountAbort) {
      try { container._kitMountAbort.abort(); } catch (_) {}
    }
    const mountAbort = new AbortController();
    container._kitMountAbort = mountAbort;
    const mountSignal = mountAbort.signal;
    const mountOpToken = Symbol('kit-file-mount');
    container._kitMountToken = mountOpToken;
    const isValidDropFile = (f) => {
      if (!accept || accept === '*/*') return true;
      const rules = String(accept).split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
      const name = String(f.name || '').toLowerCase();
      const type = String(f.type || '').toLowerCase();
      return rules.some(r => {
        if (r.startsWith('.')) return name.endsWith(r);
        if (r.endsWith('/*')) return type.startsWith(r.slice(0, -1));
        return type === r;
      });
    };
    const clearFileResult = () => {
      if (container._kitMountToken !== mountOpToken) return;
      window.kitLastBlob = window.processedBlob = null;
      revokePreviewUrl(outputArea);
      outputArea.querySelectorAll('*').forEach(node => { if(node._kitPreviewUrl) revokePreviewUrl(node); });
      outputArea.replaceChildren();
    };
    const shouldPreserveOutputOnControl = (target) => Boolean(
      target && (
        outputArea.contains(target) ||
        target.id === 'kit-file-input' ||
        target.id === 'k-pe-br' ||
        target.id === 'k-pe-ct' ||
        target.id === 'k-pe-sat' ||
        target.id === 'k-wm-rad' ||
        target.closest?.('[data-live-control="true"]')
      )
    );
    container.addEventListener('input', e => { if (!shouldPreserveOutputOnControl(e.target)) clearFileResult(); }, { capture: true, signal: mountSignal });
    container.addEventListener('change', e => { if (!shouldPreserveOutputOnControl(e.target)) clearFileResult(); }, { capture: true, signal: mountSignal });
    const setFiles = (fileList) => {
      clearFileResult();
      const incoming = Array.from(fileList || []);
      const accepted = incoming.filter(isValidDropFile);
      const rejected = incoming.length - accepted.length;
      if (rejected > 0 && accepted.length === 0) {
        window.kitActiveFiles = [];
        chosen.innerText = '';
        clearBtn.classList.add('hidden');
        clearBtn.classList.remove('inline-flex');
        renderFileError(new Error(`Unsupported file type. Expected: ${accept}`));
        return false;
      }
      if (!multiple && accepted.length > 1) {
        renderFileError(new Error(`This tool accepts only 1 file at a time (received ${accepted.length}). Select a single file.`));
        window.kitActiveFiles = [];
        chosen.innerText = '';
        clearBtn.classList.add('hidden');
        clearBtn.classList.remove('inline-flex');
        return false;
      }
      const emptyFiles = accepted.filter(f => f && f.size === 0);
      const nonEmpty = accepted.filter(f => !f || f.size > 0);
      if (emptyFiles.length > 0 && nonEmpty.length === 0) {
        window.kitActiveFiles = [];
        chosen.innerText = '';
        clearBtn.classList.add('hidden');
        clearBtn.classList.remove('inline-flex');
        renderFileError(new Error(`Selected file "${emptyFiles[0].name}" is empty (0 bytes).`));
        return false;
      }
      window.kitActiveFiles = multiple ? nonEmpty : nonEmpty.slice(0, 1);
      if (window.kitActiveFiles.length) {
        const notes = [];
        if (rejected > 0) notes.push(`${rejected} unsupported skipped`);
        if (emptyFiles.length > 0) notes.push(`${emptyFiles.length} empty skipped`);
        const suffix = notes.length ? ` (${notes.join(', ')})` : '';
        chosen.innerText = window.kitActiveFiles.map(f => `${f.name} (${formatBytes(f.size)})`).join(' • ') + suffix;
        clearBtn.classList.remove('hidden');
        clearBtn.classList.add('inline-flex');
      } else {
        chosen.innerText = '';
        clearBtn.classList.add('hidden');
        clearBtn.classList.remove('inline-flex');
      }
      return true;
    };

    const setDragActive = (active) => {
      dz.classList.toggle('dragover', active);
      dz.classList.toggle('kit-dz-bounce', active);
      if (dzIcon) dzIcon.style.transform = active ? 'scale(1.18) translateY(-4px)' : '';
      if (dzHint) dzHint.innerText = active ? 'Release to load into local RAM!' : defaultHint;
    };

    chooseBtn.onclick = (e) => { e.stopPropagation(); input.click(); };
    clearBtn.onclick = (e) => {
      e.stopPropagation();
      input.value = '';
      setFiles([]);
      revokePreviewUrl(outputArea);
      outputArea.innerHTML = '';
      window.kitLastBlob = window.processedBlob = null;
    };
    dz.onclick = (e) => {
      if (!e.target.closest('#kit-choose-btn') && !e.target.closest('#kit-clear-files-btn')) input.click();
    };
    const triggerFileChange = async () => {
      if (typeof opts.onFileChange === 'function' && window.kitActiveFiles.length) {
        try {
          await opts.onFileChange(window.kitActiveFiles, outputArea, container);
        } catch (err) {
          renderFileError(err);
        }
      }
    };
    input.onchange = () => {
      setFiles(input.files);
      input.value = "";
      triggerFileChange();
    };
    ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(true);
    }));
    dz.addEventListener('dragleave', e => {
      e.preventDefault();
      e.stopPropagation();
      if (!dz.contains(e.relatedTarget)) setDragActive(false);
    });
    dz.addEventListener('drop', e => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      setFiles(e.dataTransfer.files);
      triggerFileChange();
    });

    function renderFileError(err) {
      outputArea.innerHTML = `
        <div class="kit-error-card boxy-card p-4 rounded-xl bg-red-500/15 border-2 border-red-500 space-y-3 text-left">
          <div class="flex items-start gap-2.5">
            ${svgIcon('alert-circle', 'w-5 h-5 text-red-500 shrink-0')}
            <div class="min-w-0 flex-1">
              <div class="text-xs font-black uppercase text-red-400">Processing Failed</div>
              <div class="text-xs font-mono font-bold text-red-400 break-words mt-0.5">${esc(err?.message || 'Unexpected processing error')}</div>
              <p class="text-[11px] opacity-80 mt-1">Verify your file format/parameters and retry, or choose a different file.</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="kit-err-retry" class="btn-boxy px-3.5 py-1.5 bg-brand-yellow text-black text-xs font-black flex items-center gap-1">
              ${svgIcon('refresh-cw', 'w-3.5 h-3.5')}
              <span>Retry</span>
            </button>
            <button type="button" id="kit-err-reset" class="btn-boxy px-3.5 py-1.5 bg-card-bg text-xs font-black flex items-center gap-1" style="background:var(--card-bg);color:var(--fg)">
              ${svgIcon('folder-open', 'w-3.5 h-3.5')}
              <span>Choose Different File</span>
            </button>
          </div>
        </div>`;
      const retryBtn = outputArea.querySelector('#kit-err-retry');
      const resetBtn = outputArea.querySelector('#kit-err-reset');
      if (retryBtn) retryBtn.onclick = execute;
      if (resetBtn) resetBtn.onclick = () => {
        input.value = '';
        setFiles([]);
        outputArea.innerHTML = '';
        input.click();
      };
    }

    const execute = async () => {
      if (!window.kitActiveFiles.length && !opts.allowNoFiles) {
        if (typeof window.showToast === 'function') window.showToast('Please select a file first.', 'error');
        setDragActive(true);
        setTimeout(() => setDragActive(false), 380);
        return;
      }
      try {
        if (runBtn.disabled) return;
        runBtn.disabled = true;
        container.inert = true;
        window.kitLastBlob = window.processedBlob = null;
        revokePreviewUrl(outputArea);
        outputArea.innerHTML = `
          <div class="boxy-card p-4 text-xs font-mono font-bold flex items-center gap-3" style="background:var(--card-bg)">
            ${svgIcon('refresh-cw', 'w-4 h-4 animate-spin text-brand-yellow')}
            <span>Processing in local browser RAM...</span>
          </div>`;
        await onFilesReady(window.kitActiveFiles, outputArea, container);
        if (!container.isConnected || container._kitMountToken !== mountOpToken) return;
      } catch (err) {
        if (container.isConnected && container._kitMountToken === mountOpToken) renderFileError(err);
      } finally {
        if (container._kitMountToken === mountOpToken) {
          container.inert = false;
          runBtn.disabled = false;
        }
      }
    };
    runBtn.onclick = execute;
    window.kitExecuteCurrent = execute;
    return { input, runBtn, outputArea, setFiles };
  }

  /**
   * Builds a crisp Text / Transform split-pane studio with live execution, inline media/PDF previews & Copy/Download.
   */
  function mountTextTransformTool(container, opts) {
    const {
      inputLabel = 'Input', outputLabel = 'Output',
      defaultInput = '', secondaryLabel = null, defaultSecondary = '',
      controlsHtml = '', actionLabel = 'Transform', live = true,
      runOnMount = live, outputFilename = 'output.txt', transformFn
    } = opts;
    const isPasswordSecondary = /password|secret/i.test(String(secondaryLabel || ''));

    const showTextControls = hasMeaningfulControls(controlsHtml);

    container.innerHTML = `
      <div class="space-y-3.5 sm:space-y-4">
        ${showTextControls ? `<div id="kit-text-controls" class="boxy-card p-3.5 sm:p-4 flex flex-wrap items-center gap-3" style="background:var(--card-bg)">${controlsHtml}</div>` : ''}
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
          <div class="boxy-card p-3.5 sm:p-4 space-y-2" style="background:var(--card-bg)">
            <div class="flex items-center justify-between gap-2">
              <label class="text-xs font-black uppercase font-dotmatrix">${esc(inputLabel)}</label>
              <button type="button" id="kit-clear-in" class="px-3 py-1.5 min-h-[34px] rounded-lg border border-black/40 bg-black/15 hover:bg-brand-yellow hover:text-black text-[11px] font-black uppercase">Clear</button>
            </div>
            <textarea id="kit-in-a" rows="6" class="w-full p-3 rounded-xl border-2 border-black bg-black/15 font-mono text-xs sm:text-sm outline-none sm:min-h-[210px]" style="color:var(--fg)">${esc(defaultInput)}</textarea>
            ${secondaryLabel !== null ? `
              <label class="text-xs font-black uppercase font-dotmatrix block pt-1">${esc(secondaryLabel)}</label>
              ${isPasswordSecondary
                ? `<input id="kit-in-b" type="password" autocomplete="off" value="${esc(defaultSecondary)}" class="w-full p-3 rounded-xl border-2 border-black bg-black/15 font-mono text-xs sm:text-sm outline-none" style="color:var(--fg)"/>`
                : `<textarea id="kit-in-b" rows="4" class="w-full p-3 rounded-xl border-2 border-black bg-black/15 font-mono text-xs sm:text-sm outline-none" style="color:var(--fg)">${esc(defaultSecondary)}</textarea>`}
            ` : ''}
          </div>
          <div class="boxy-card p-3.5 sm:p-4 space-y-2" style="background:var(--card-bg)">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <label class="text-xs font-black uppercase font-dotmatrix">${esc(outputLabel)}</label>
              <div class="flex items-center gap-2">
                <button type="button" id="kit-copy-out" class="sticker-badge px-3 py-1.5 min-h-[34px] rounded-lg bg-brand-cyan text-black text-[11px] inline-flex items-center justify-center">Copy</button>
                <button type="button" id="kit-dl-out" class="sticker-badge px-3 py-1.5 min-h-[34px] rounded-lg bg-brand-lime text-black text-[11px] inline-flex items-center justify-center">Download</button>
              </div>
            </div>
            <textarea id="kit-out" rows="6" readonly class="w-full p-3 rounded-xl border-2 border-black bg-black/20 font-mono text-xs sm:text-sm outline-none sm:min-h-[210px]" style="color:var(--fg)"></textarea>
            <div id="kit-extra-out" class="text-xs font-mono pt-1 space-y-2 overflow-x-auto max-w-full"></div>
          </div>
        </div>
        <div class="flex justify-end">
          <button type="button" id="kit-run-btn" class="btn-boxy btn-primary-nothing w-full sm:w-auto px-7 py-3 min-h-[44px] bg-brand-yellow text-black text-sm font-black flex items-center justify-center gap-2">
            ${svgIcon('zap', 'w-4 h-4')}
            <span>${esc(actionLabel)}</span>
          </button>
        </div>
      </div>`;

    const inA = container.querySelector('#kit-in-a');
    const inB = container.querySelector('#kit-in-b');
    const out = container.querySelector('#kit-out');
    const extra = container.querySelector('#kit-extra-out');
    const runBtn = container.querySelector('#kit-run-btn');

    if (container._kitMountAbort) {
      try { container._kitMountAbort.abort(); } catch (_) {}
    }
    const mountAbort = new AbortController();
    container._kitMountAbort = mountAbort;
    const mountOpToken = Symbol('kit-text-mount');
    container._kitMountToken = mountOpToken;
    let revision = 0, result = null;
    const download = container.querySelector('#kit-dl-out');
    const invalidate = () => {
      if (container._kitMountToken !== mountOpToken) return;
      revision++;
      download.disabled = true;
      result = window.kitLastBlob = window.processedBlob = null;
      out.value = '';
      revokePreviewUrl(extra);
      extra.replaceChildren();
    };
    container.addEventListener('input', e => {
      if (e.target === out || extra.contains(e.target)) return;
      invalidate();
    }, { capture: true, signal: mountAbort.signal });
    invalidate();
    const run = async () => {
      invalidate();
      const token = revision;
      try {
        const res = await transformFn(inA.value, inB ? inB.value : '', container, extra);
        if (revision !== token || container._kitMountToken !== mountOpToken) return;
        if (typeof res === 'string') {
          out.value = res;
          const blob = new Blob([res], { type: 'text/plain;charset=utf-8' });
          window.kitLastBlob = window.processedBlob = blob;
          window.kitLastFilename = window.processedFilename = outputFilename;
        } else if (res && typeof res === 'object') {
          out.value = res.text ?? '';
          const fname = res.filename || outputFilename;
          const mime = res.mime || 'text/plain;charset=utf-8';
          const blob = res.blob || new Blob([out.value], { type: mime });
          window.kitLastBlob = window.processedBlob = blob;
          window.kitLastFilename = window.processedFilename = fname;

          if (res.html !== undefined) {
            extra.innerHTML = res.html;
          } else {
            const kind = detectPreviewKind(blob, fname);
            if (['image', 'audio', 'video', 'pdf'].includes(kind)) {
              const objUrl = URL.createObjectURL(blob);
              extra._kitPreviewUrl = objUrl;
              extra.innerHTML = buildPreviewMarkup(blob, fname, objUrl, { hasSiblingVisual: false, hasSiblingText: true });
              hydratePreviewElement(blob, kind, extra);
            } else {
              extra.innerHTML = '';
            }
          }
        }
        if (window.kitLastBlob?.size) {
          result = {blob:window.kitLastBlob, name:window.kitLastFilename};
          download.disabled = false;
        }
      } catch (e) {
        if (revision !== token) return;
        invalidate();
        out.value = `Error: ${e.message}`;
        extra.innerHTML = `
          <div class="kit-error-card p-3 rounded-xl bg-red-500/15 border-2 border-red-500 flex flex-wrap items-center justify-between gap-2">
            <span class="text-red-400 font-bold break-words">${esc(e.message)}</span>
            <button type="button" id="kit-text-reset-btn" class="sticker-badge px-2.5 py-1 rounded bg-brand-yellow text-black text-[10px]">Reset Sample</button>
          </div>`;
        const resetBtn = extra.querySelector('#kit-text-reset-btn');
        if (resetBtn) {
          resetBtn.onclick = () => {
            inA.value = defaultInput;
            if (inB) inB.value = defaultSecondary;
            run();
          };
        }
      }
    };

    let debounceTimer = null;
    const scheduleLiveRun = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (container.isConnected && container._kitMountToken === mountOpToken) run();
      }, 120);
    };
    runBtn.onclick = run;
    container.querySelector('#kit-clear-in').onclick = () => {
      clearTimeout(debounceTimer);
      inA.value = '';
      if (inB) inB.value = '';
      invalidate();
    };
    container.querySelector('#kit-copy-out').onclick = () => copyText(out.value);
    container.querySelector('#kit-dl-out').onclick = () => {
      if (result) downloadBlob(result.blob, result.name);
    };
    if (live) {
      inA.addEventListener('input', scheduleLiveRun);
      if (inB) inB.addEventListener('input', scheduleLiveRun);
      container.querySelectorAll('#kit-text-controls input, #kit-text-controls select').forEach(el => {
        el.addEventListener('input', scheduleLiveRun);
        el.addEventListener('change', scheduleLiveRun);
      });
    }
    mountAbort.signal.addEventListener('abort', () => clearTimeout(debounceTimer));
    window.kitExecuteCurrent = run;
    if (runOnMount && !isPasswordSecondary) setTimeout(() => { if (revision === 1 && container.isConnected && container._kitMountToken === mountOpToken) run(); }, 10);
    return { run, inA, inB, out, extra };
  }

  window.KitUI = {
    esc, formatBytes, downloadBlob, copyText, readFileAsBytes, loadImageFromFile,
    canvasToBlob, setLastResult, mountFileTool, mountTextTransformTool
  };
})();
