/**
 * Shared Interactive Workspace UI Helpers for Kit Engines
 * Eliminates boilerplate while maintaining Nothing OS + Original Colorful Boxy styling.
 */
(function () {
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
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
    return new Promise((resolve) => canvas.toBlob(b => resolve(b), mime, quality));
  }

  function setLastResult(blob, filename, previewEl) {
    window.kitLastBlob = blob;
    window.kitLastFilename = filename;
    window.processedBlob = blob;
    window.processedFilename = filename;
    if (previewEl) {
      previewEl.innerHTML = `
        <div class="boxy-card p-4 flex flex-wrap items-center justify-between gap-3 mt-4" style="background:var(--card-bg-alt)">
          <div class="flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-brand-lime text-black border-2 border-black flex items-center justify-center">
              <span class="material-symbols-outlined font-black">check_circle</span>
            </span>
            <div>
              <div class="text-xs font-black uppercase font-dotmatrix">${esc(filename)}</div>
              <div class="text-[11px] font-mono opacity-75">${blob.size.toLocaleString()} bytes • Processed in local RAM</div>
            </div>
          </div>
          <button type="button" id="kit-result-download-btn" class="btn-boxy btn-primary-nothing px-5 py-2 bg-brand-yellow text-black text-xs font-black flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm font-black">download</span>
            <span>DOWNLOAD</span>
          </button>
        </div>`;
      const btn = previewEl.querySelector('#kit-result-download-btn');
      if (btn) btn.onclick = () => downloadBlob(blob, filename);
    }
  }

  /**
   * Builds a clean File Drop + Run workspace shell for file-based tools.
   */
  function mountFileTool(container, opts) {
    const {
      accept = '*/*', multiple = false, buttonLabel = 'Run Tool',
      controlsHtml = '', defaultHint = 'Drag & drop or choose file(s) — zero server uploads.',
      onFilesReady
    } = opts;

    container.innerHTML = `
      <div class="space-y-5">
        <div class="drop-zone-boxy p-6 sm:p-8 text-center cursor-pointer flex flex-col items-center justify-center bg-black/10" id="kit-drop-zone">
          <input type="file" id="kit-file-input" class="hidden" accept="${esc(accept)}" ${multiple ? 'multiple' : ''}/>
          <span class="material-symbols-outlined text-4xl text-brand-yellow mb-2 font-black">upload_file</span>
          <div class="text-base sm:text-lg font-black uppercase">${esc(defaultHint)}</div>
          <div id="kit-file-chosen" class="text-xs font-mono text-brand-lime mt-1.5 font-bold"></div>
          <button type="button" id="kit-choose-btn" class="btn-boxy mt-4 px-6 py-2.5 bg-brand-lime text-black text-xs font-black flex items-center gap-1.5">
            <span class="material-symbols-outlined text-base font-black">folder_open</span>
            <span>Choose File${multiple ? 's' : ''}</span>
          </button>
        </div>
        ${controlsHtml ? `<div id="kit-tool-controls" class="boxy-card p-5 space-y-4" style="background:var(--card-bg)">${controlsHtml}</div>` : ''}
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span class="text-xs font-mono opacity-75 flex items-center gap-2">
            <span class="nothing-dot-led"></span> Local RAM Engine Ready
          </span>
          <button type="button" id="kit-run-btn" class="btn-boxy btn-primary-nothing px-7 py-3 bg-brand-yellow text-black text-sm font-black flex items-center gap-2">
            <span class="material-symbols-outlined text-lg font-black">bolt</span>
            <span>${esc(buttonLabel)}</span>
          </button>
        </div>
        <div id="kit-output-area" class="space-y-4"></div>
      </div>`;

    const input = container.querySelector('#kit-file-input');
    const dz = container.querySelector('#kit-drop-zone');
    const chosen = container.querySelector('#kit-file-chosen');
    const chooseBtn = container.querySelector('#kit-choose-btn');
    const runBtn = container.querySelector('#kit-run-btn');
    const outputArea = container.querySelector('#kit-output-area');

    window.kitActiveFiles = [];
    const setFiles = (fileList) => {
      window.kitActiveFiles = Array.from(fileList || []);
      chosen.innerText = window.kitActiveFiles.length
        ? window.kitActiveFiles.map(f => `${f.name} (${f.size.toLocaleString()} B)`).join(' • ')
        : '';
    };

    chooseBtn.onclick = (e) => { e.stopPropagation(); input.click(); };
    dz.onclick = (e) => { if (e.target.id !== 'kit-choose-btn') input.click(); };
    input.onchange = () => {
      setFiles(input.files);
      if (typeof opts.onFileChange === 'function' && window.kitActiveFiles.length) {
        opts.onFileChange(window.kitActiveFiles, outputArea, container);
      }
    };
    ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('dragover'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('dragover'); }));
    dz.addEventListener('drop', e => {
      setFiles(e.dataTransfer.files);
      if (typeof opts.onFileChange === 'function' && window.kitActiveFiles.length) {
        opts.onFileChange(window.kitActiveFiles, outputArea, container);
      }
    });

    const execute = async () => {
      if (!window.kitActiveFiles.length && !opts.allowNoFiles) {
        if (typeof window.showToast === 'function') window.showToast('Please select a file first.', 'error');
        return;
      }
      try {
        runBtn.disabled = true;
        outputArea.innerHTML = `<div class="p-4 text-xs font-mono font-bold opacity-80">Processing in local browser RAM...</div>`;
        await onFilesReady(window.kitActiveFiles, outputArea, container);
      } catch (err) {
        outputArea.innerHTML = `<div class="p-4 rounded-xl bg-red-500/15 border-2 border-red-500 text-red-400 text-xs font-mono font-bold">${esc(err.message)}</div>`;
      } finally {
        runBtn.disabled = false;
      }
    };
    runBtn.onclick = execute;
    window.kitExecuteCurrent = execute;
    return { input, runBtn, outputArea, setFiles };
  }

  /**
   * Builds a crisp Text / Transform split-pane studio with live execution & Copy/Download.
   */
  function mountTextTransformTool(container, opts) {
    const {
      inputLabel = 'Input', outputLabel = 'Output',
      defaultInput = '', secondaryLabel = null, defaultSecondary = '',
      controlsHtml = '', actionLabel = 'Transform', live = true,
      outputFilename = 'output.txt', transformFn
    } = opts;

    container.innerHTML = `
      <div class="space-y-4">
        ${controlsHtml ? `<div id="kit-text-controls" class="boxy-card p-4 flex flex-wrap items-center gap-3" style="background:var(--card-bg)">${controlsHtml}</div>` : ''}
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="boxy-card p-4 space-y-2" style="background:var(--card-bg)">
            <div class="flex items-center justify-between">
              <label class="text-xs font-black uppercase font-dotmatrix">${esc(inputLabel)}</label>
              <button type="button" id="kit-clear-in" class="text-[11px] font-bold underline opacity-75">Clear</button>
            </div>
            <textarea id="kit-in-a" rows="10" class="w-full p-3 rounded-xl border-2 border-black bg-black/15 font-mono text-xs sm:text-sm outline-none" style="color:var(--fg)">${esc(defaultInput)}</textarea>
            ${secondaryLabel !== null ? `
              <label class="text-xs font-black uppercase font-dotmatrix block pt-1">${esc(secondaryLabel)}</label>
              <textarea id="kit-in-b" rows="4" class="w-full p-3 rounded-xl border-2 border-black bg-black/15 font-mono text-xs sm:text-sm outline-none" style="color:var(--fg)">${esc(defaultSecondary)}</textarea>
            ` : ''}
          </div>
          <div class="boxy-card p-4 space-y-2" style="background:var(--card-bg)">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <label class="text-xs font-black uppercase font-dotmatrix">${esc(outputLabel)}</label>
              <div class="flex items-center gap-2">
                <button type="button" id="kit-copy-out" class="sticker-badge px-2.5 py-1 rounded bg-brand-cyan text-black text-[10px]">Copy</button>
                <button type="button" id="kit-dl-out" class="sticker-badge px-2.5 py-1 rounded bg-brand-lime text-black text-[10px]">Download</button>
              </div>
            </div>
            <textarea id="kit-out" rows="10" readonly class="w-full p-3 rounded-xl border-2 border-black bg-black/20 font-mono text-xs sm:text-sm outline-none" style="color:var(--fg)"></textarea>
            <div id="kit-extra-out" class="text-xs font-mono pt-1"></div>
          </div>
        </div>
        <div class="flex justify-end">
          <button type="button" id="kit-run-btn" class="btn-boxy btn-primary-nothing px-7 py-3 bg-brand-yellow text-black text-sm font-black flex items-center gap-2">
            <span class="material-symbols-outlined text-base font-black">bolt</span>
            <span>${esc(actionLabel)}</span>
          </button>
        </div>
      </div>`;

    const inA = container.querySelector('#kit-in-a');
    const inB = container.querySelector('#kit-in-b');
    const out = container.querySelector('#kit-out');
    const extra = container.querySelector('#kit-extra-out');
    const runBtn = container.querySelector('#kit-run-btn');

    const run = async () => {
      try {
        const res = await transformFn(inA.value, inB ? inB.value : '', container, extra);
        if (typeof res === 'string') {
          out.value = res;
          const blob = new Blob([res], { type: 'text/plain;charset=utf-8' });
          window.kitLastBlob = window.processedBlob = blob;
          window.kitLastFilename = window.processedFilename = outputFilename;
        } else if (res && typeof res === 'object') {
          out.value = res.text ?? '';
          if (res.html !== undefined) extra.innerHTML = res.html;
          const blob = res.blob || new Blob([out.value], { type: 'text/plain;charset=utf-8' });
          window.kitLastBlob = window.processedBlob = blob;
          window.kitLastFilename = window.processedFilename = res.filename || outputFilename;
        }
      } catch (e) {
        out.value = `Error: ${e.message}`;
        extra.innerHTML = `<span class="text-red-400 font-bold">${esc(e.message)}</span>`;
      }
    };

    runBtn.onclick = run;
    container.querySelector('#kit-clear-in').onclick = () => { inA.value = ''; if (inB) inB.value = ''; run(); };
    container.querySelector('#kit-copy-out').onclick = () => copyText(out.value);
    container.querySelector('#kit-dl-out').onclick = () => {
      const b = window.kitLastBlob || new Blob([out.value], { type: 'text/plain;charset=utf-8' });
      downloadBlob(b, window.kitLastFilename || outputFilename);
    };
    if (live) {
      inA.addEventListener('input', run);
      if (inB) inB.addEventListener('input', run);
      container.querySelectorAll('#kit-text-controls input, #kit-text-controls select').forEach(el => {
        el.addEventListener('input', run);
        el.addEventListener('change', run);
      });
    }
    window.kitExecuteCurrent = run;
    setTimeout(run, 10);
    return { run, inA, inB, out, extra };
  }

  window.KitUI = {
    esc, downloadBlob, copyText, readFileAsBytes, loadImageFromFile,
    canvasToBlob, setLastResult, mountFileTool, mountTextTransformTool
  };
})();
