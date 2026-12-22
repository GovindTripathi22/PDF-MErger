/**
 * File Tools Engine (12 PDFZen File Tools)
 * Magic-Byte Type Detector, Hex+ASCII Inspector, Interactive ZIP Browser/Extractor/Creator,
 * SHA-256 Duplicate File Finder, Byte-for-Byte Compare, Folder Overview & Batch Rename/Images.
 */
(function () {
  const { esc, readFileAsBytes, setLastResult, mountFileTool, loadImageFromFile, canvasToBlob, downloadBlob } = window.KitUI;
  const C = window.KitCrypto;

  const MAGIC_SIGS = [
    { name: 'PDF Document (.pdf)', match: b => b[0]===0x25 && b[1]===0x50 && b[2]===0x44 && b[3]===0x46 },
    { name: 'PNG Image (.png)', match: b => b[0]===0x89 && b[1]===0x50 && b[2]===0x4E && b[3]===0x47 },
    { name: 'JPEG Image (.jpg)', match: b => b[0]===0xFF && b[1]===0xD8 && b[2]===0xFF },
    { name: 'GIF Image (.gif)', match: b => b[0]===0x47 && b[1]===0x49 && b[2]===0x46 && b[3]===0x38 },
    { name: 'ZIP / Office OpenXML (.zip/.docx/.xlsx/.pptx)', match: b => b[0]===0x50 && b[1]===0x4B && (b[2]===0x03 || b[2]===0x05) },
    { name: 'RIFF WAV / WebP / AVI', match: b => b[0]===0x52 && b[1]===0x49 && b[2]===0x46 && b[3]===0x46 },
    { name: 'GZIP Archive (.gz)', match: b => b[0]===0x1F && b[1]===0x8B },
    { name: 'WebAssembly Binary (.wasm)', match: b => b[0]===0x00 && b[1]===0x61 && b[2]===0x73 && b[3]===0x6D },
    { name: 'WebM / Matroska (.webm/.mkv)', match: b => b[0]===0x1A && b[1]===0x45 && b[2]===0xDF && b[3]===0xA3 },
    { name: 'MP3 Audio (.mp3)', match: b => (b[0]===0x49 && b[1]===0x44 && b[2]===0x33) || (b[0]===0xFF && (b[1] & 0xE0)===0xE0) },
    { name: 'Windows Executable (.exe/.dll)', match: b => b[0]===0x4D && b[1]===0x5A },
    { name: 'ELF Binary', match: b => b[0]===0x7F && b[1]===0x45 && b[2]===0x4C && b[3]===0x46 }
  ];

  function detectMagic(bytes, filename = '') {
    for (const s of MAGIC_SIGS) if (bytes.length >= 4 && s.match(bytes)) return s.name;
    const head = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 128)).trim();
    if (head.startsWith('<svg') || head.includes('<svg ')) return 'SVG Vector Graphic (.svg)';
    if (head.startsWith('{') || head.startsWith('[')) return 'JSON / Text Data';
    if (head.startsWith('<')) return 'HTML / XML Markup';
    if (/^[\x09\x0A\x0D\x20-\x7E]*$/.test(head)) return 'Plain UTF-8 / ASCII Text';
    return `Binary Data (${filename.split('.').pop() || 'unknown'})`;
  }

  function formatHexDump(bytes, maxBytes = 1024, baseOffset = 0) {
    const slice = bytes.subarray(0, maxBytes);
    const lines = [];
    for (let i = 0; i < slice.length; i += 16) {
      const row = slice.subarray(i, i + 16);
      const hex = Array.from(row, b => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
      const asc = Array.from(row, b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : '.').join('');
      lines.push(`${(baseOffset + i).toString(16).padStart(8, '0')}  ${hex}  |${asc}|`);
    }
    return lines.join('\n') || '(Empty 0-byte file)';
  }

  function uniqueZipName(zip, rawName) {
    const clean = String(rawName || 'file').replace(/\\/g, '/').split('/').filter(s => s && s !== '.' && s !== '..').join('/') || 'file';
    if (!zip.file(clean)) return clean;
    const slash = clean.lastIndexOf('/');
    const dir = slash >= 0 ? clean.slice(0, slash + 1) : '';
    const base = slash >= 0 ? clean.slice(slash + 1) : clean;
    const dot = base.lastIndexOf('.');
    const stem = dot > 0 ? base.slice(0, dot) : base;
    const ext = dot > 0 ? base.slice(dot) : '';
    let n = 2;
    let candidate = `${dir}${stem}_${n}${ext}`;
    while (zip.file(candidate)) {
      n++;
      candidate = `${dir}${stem}_${n}${ext}`;
    }
    return candidate;
  }

  function mountFilesTool(tool, container) {
    const id = tool.id;
    const multi = ['zip-create', 'duplicate-files', 'file-compare', 'file-size-analyzer', 'folder-inspector', 'batch-rename', 'batch-images'].includes(id);

    let controlsHtml = '';
    if (id === 'batch-rename') {
      controlsHtml = `<div class="flex flex-wrap gap-3 text-xs font-bold"><label>Prefix: <input id="k-br-pre" value="file_" class="px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Start Index: <input id="k-br-idx" type="number" value="1" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label></div>`;
    } else if (id === 'batch-images') {
      controlsHtml = `<div class="flex flex-wrap gap-3 text-xs font-bold"><label>Max Width: <input id="k-bi-w" type="number" min="16" max="8000" value="800" class="w-20 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Format: <select id="k-bi-f" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="image/webp">WebP</option><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option></select></label></div>`;
    } else if (id === 'folder-inspector') {
      controlsHtml = `<div class="flex flex-wrap items-center gap-3 text-xs font-bold"><label class="btn-boxy px-4 py-1.5 bg-brand-cyan text-black cursor-pointer inline-flex items-center gap-1.5"><span>📁 Select Entire Folder</span><input id="k-fi-dir" type="file" webkitdirectory directory multiple class="hidden"/></label><span class="opacity-75">Or select/drop multiple files above to inspect folder structure.</span></div>`;
    }

    const fileApi = mountFileTool(container, {
      accept: id === 'batch-images' ? 'image/*' : (id === 'zip-tool' || id === 'zip-browser' ? '.zip' : '*/*'),
      multiple: multi,
      buttonLabel: `Run ${tool.name}`,
      controlsHtml,
      onFilesReady: async (files, outEl) => {
        if (id === 'zip-create' || id === 'batch-rename') {
          const zip = new JSZip();
          const pre = document.getElementById('k-br-pre')?.value || 'renamed_';
          const rawIdx = parseInt(document.getElementById('k-br-idx')?.value ?? '1', 10);
          let idx = Number.isFinite(rawIdx) ? rawIdx : 1;
          const names = [];
          for (const f of files) {
            const ext = f.name.includes('.') ? '.' + f.name.split('.').pop() : '';
            const baseOut = id === 'batch-rename' ? `${pre}${idx++}${ext}` : f.name;
            const outName = uniqueZipName(zip, baseOut);
            names.push(`${f.name} → ${outName}`);
            zip.file(outName, await readFileAsBytes(f));
          }
          outEl.innerHTML = `<div class="boxy-card p-3 text-xs font-mono" style="background:var(--card-bg)">${names.map(n => `<div>${esc(n)}</div>`).join('')}</div>`;
          setLastResult(await zip.generateAsync({ type: 'blob' }), id === 'batch-rename' ? 'renamed_bundle.zip' : 'archive.zip', outEl.appendChild(document.createElement('div')));
          return;
        }
        if (id === 'zip-tool' || id === 'zip-browser') {
          const raw = await readFileAsBytes(files[0]);
          const zip = await JSZip.loadAsync(raw);
          const entries = Object.values(zip.files).filter(e => !e.dir);
          const resultWrap = document.createElement('div');
          const box = document.createElement('div');
          box.className = 'boxy-card p-4 text-xs font-mono space-y-2.5';
          box.style.background = 'var(--card-bg)';
          box.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="font-black">Archive Contents (${entries.length} files)</div>
              <div class="flex flex-wrap items-center gap-2">
                <input id="k-zip-q" type="text" placeholder="Filter filenames..." class="px-2.5 py-1 rounded border-2 border-black bg-black/15 text-xs"/>
                <button type="button" id="k-zip-sel-all" class="btn-boxy px-2.5 py-1 bg-card-bg text-[11px]">Toggle All</button>
                <button type="button" id="k-zip-dl-sel" class="btn-boxy px-3 py-1 bg-brand-lime text-black text-[11px] font-black">Download Selected</button>
              </div>
            </div>
            <div id="k-zip-list" class="max-h-72 overflow-auto divide-y divide-black/15"></div>`;
          outEl.innerHTML = '';
          outEl.appendChild(box);
          outEl.appendChild(resultWrap);

          const selectedIdx = new Set(entries.map((_, i) => i));
          const listEl = box.querySelector('#k-zip-list');
          const qInp = box.querySelector('#k-zip-q');

          const renderEntries = () => {
            const q = (qInp.value || '').trim().toLowerCase();
            const filtered = entries.map((e, i) => ({ e, i })).filter(({ e }) => !q || e.name.toLowerCase().includes(q));
            listEl.innerHTML = filtered.map(({ e, i }) => `
              <div class="flex items-center justify-between py-1.5 gap-2">
                <label class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                  <input type="checkbox" class="k-zip-chk" data-zip-chk="${i}" ${selectedIdx.has(i) ? 'checked' : ''}/>
                  <span class="truncate">${esc(e.name)}</span>
                </label>
                <button type="button" data-zip-idx="${i}" class="sticker-badge px-2 py-0.5 rounded bg-brand-cyan text-black text-[10px] shrink-0">Extract</button>
              </div>`).join('') || '<div class="py-2 opacity-75">No matching entries.</div>';

            listEl.querySelectorAll('.k-zip-chk').forEach(chk => {
              chk.onchange = () => {
                const idx = parseInt(chk.getAttribute('data-zip-chk'), 10);
                if (chk.checked) selectedIdx.add(idx); else selectedIdx.delete(idx);
              };
            });
            listEl.querySelectorAll('[data-zip-idx]').forEach(btn => {
              btn.onclick = async () => {
                const entry = entries[parseInt(btn.getAttribute('data-zip-idx'), 10)];
                if (!entry) return;
                const b = await entry.async('blob');
                const fname = entry.name.split('/').pop() || 'file';
                setLastResult(b, fname, resultWrap);
                downloadBlob(b, fname);
              };
            });
          };

          const buildSelectedZip = async () => {
            const chosen = entries.filter((_, i) => selectedIdx.has(i));
            if (!chosen.length) throw new Error('Select at least one archive entry to download.');
            if (chosen.length === 1) {
              const b = await chosen[0].async('blob');
              setLastResult(b, chosen[0].name.split('/').pop() || 'extracted_file', resultWrap);
              return b;
            }
            const outZip = new JSZip();
            for (const entry of chosen) {
              outZip.file(uniqueZipName(outZip, entry.name), await entry.async('uint8array'));
            }
            const b = await outZip.generateAsync({ type: 'blob' });
            setLastResult(b, `${files[0].name.replace(/\.zip$/i, '')}_selected.zip`, resultWrap);
            return b;
          };

          qInp.oninput = renderEntries;
          box.querySelector('#k-zip-sel-all').onclick = () => {
            if (selectedIdx.size === entries.length) selectedIdx.clear();
            else entries.forEach((_, i) => selectedIdx.add(i));
            renderEntries();
          };
          box.querySelector('#k-zip-dl-sel').onclick = async () => {
            const b = await buildSelectedZip();
            downloadBlob(b, window.kitLastFilename || 'extracted_selected.zip');
          };

          renderEntries();
          if (!entries.length) {
            setLastResult(new Blob(['Empty archive'], { type: 'text/plain' }), 'empty_zip.txt', resultWrap);
          }
          return;
        }
        if (id === 'batch-images') {
          const zip = new JSZip();
          const maxW = Math.max(16, Math.min(8000, parseInt(document.getElementById('k-bi-w')?.value || '800', 10) || 800));
          const mime = document.getElementById('k-bi-f')?.value || 'image/webp';
          const ext = mime.split('/')[1].replace('jpeg', 'jpg');
          const previews = [];
          for (const f of files) {
            const img = await loadImageFromFile(f);
            const iw = Math.max(1, img.width || 1), ih = Math.max(1, img.height || 1);
            const sc = Math.min(1, maxW / iw);
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(iw * sc));
            c.height = Math.max(1, Math.round(ih * sc));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            const b = await canvasToBlob(c, mime, 0.85);
            const outName = uniqueZipName(zip, `${f.name.replace(/\.[^.]+$/, '')}.${ext}`);
            zip.file(outName, new Uint8Array(await b.arrayBuffer()));
            if (previews.length < 6) previews.push(c.toDataURL('image/png'));
          }
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-wrap gap-2 justify-center" style="background:var(--card-bg)">${previews.map((u, idx) => `<img src="${u}" alt="Batch image ${idx + 1}" class="h-20 rounded border-2 border-black"/>`).join('')}</div>`;
          setLastResult(await zip.generateAsync({ type: 'blob' }), 'batch_processed_images.zip', outEl.appendChild(document.createElement('div')));
          return;
        }
        if (id === 'duplicate-files' || id === 'file-compare') {
          const hashes = [];
          for (const f of files) {
            const b = await readFileAsBytes(f);
            hashes.push({ name: f.name, size: b.length, sha256: await C.hashData('SHA-256', b) });
          }
          let report = '';
          if (id === 'file-compare') {
            if (hashes.length !== 2) throw new Error('File Compare requires exactly two files.');
            const same = hashes[0].sha256 === hashes[1].sha256;
            report = `Byte-for-Byte Comparison:\n${hashes.map(h => `${h.name}: ${h.size.toLocaleString()}B | SHA-256 ${h.sha256}`).join('\n')}\n\nResult: ${same ? 'IDENTICAL BYTES ✓' : 'DIFFERENT FILES ✕'}`;
          } else {
            const groups = new Map();
            hashes.forEach(h => {
              const arr = groups.get(h.sha256) || [];
              arr.push(h.name);
              groups.set(h.sha256, arr);
            });
            const dupGroups = Array.from(groups.entries()).filter(([, arr]) => arr.length > 1);
            report = `Scanned ${hashes.length} file(s) • Duplicate Groups: ${dupGroups.length}\n\n` +
              (dupGroups.length ? dupGroups.map(([sha, arr], idx) => `Group ${idx + 1} (${sha.slice(0, 12)}...): ${arr.join(', ')}\n`).join('') + '\n' : '') +
              hashes.map(h => `${h.name} (${h.size} B) -> ${h.sha256.slice(0, 16)}...`).join('\n');
          }
          outEl.innerHTML = `<pre class="boxy-card p-4 text-xs font-mono overflow-auto" style="background:var(--card-bg)">${esc(report)}</pre>`;
          setLastResult(new Blob([report], { type: 'text/plain' }), `${id}_report.txt`, outEl.appendChild(document.createElement('div')));
          return;
        }

        // Paginated Hex Viewer via file.slice() so multi-GB files only read 4 KB at a time
        if (id === 'hex-viewer') {
          const target = files[0];
          const PAGE_SIZE = 4096;
          let offset = 0;
          const total = target.size || 0;
          const renderPage = async () => {
            const safeOff = Math.max(0, Math.min(Math.max(0, total - 1), offset));
            const end = Math.min(total, safeOff + PAGE_SIZE);
            const buf = new Uint8Array(await target.slice(safeOff, end).arrayBuffer());
            const dump = formatHexDump(buf, PAGE_SIZE, safeOff);
            const rangeLbl = total ? `Bytes ${safeOff.toLocaleString()}–${Math.max(safeOff, end - 1).toLocaleString()} of ${total.toLocaleString()}` : '0 bytes';
            outEl.innerHTML = `
              <div class="boxy-card p-3 space-y-2" style="background:var(--card-bg)">
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span class="font-mono">${esc(target.name)} • ${rangeLbl}</span>
                  <div class="flex items-center gap-1.5">
                    <button type="button" id="k-hex-prev" class="btn-boxy px-2.5 py-1 text-[11px]" ${safeOff <= 0 ? 'disabled' : ''}>&larr; Prev 4KB</button>
                    <button type="button" id="k-hex-next" class="btn-boxy px-2.5 py-1 text-[11px]" ${end >= total ? 'disabled' : ''}>Next 4KB &rarr;</button>
                  </div>
                </div>
                <pre class="text-[11px] font-mono overflow-auto max-h-80 p-2 rounded bg-black/10">${esc(dump)}</pre>
                <div id="k-hex-dl"></div>
              </div>`;
            outEl.querySelector('#k-hex-prev')?.addEventListener('click', () => { offset = Math.max(0, safeOff - PAGE_SIZE); renderPage(); });
            outEl.querySelector('#k-hex-next')?.addEventListener('click', () => { offset = Math.min(Math.max(0, total - PAGE_SIZE), safeOff + PAGE_SIZE); renderPage(); });
            setLastResult(new Blob([dump], { type: 'text/plain' }), `${target.name}_offset_${safeOff}.hex.txt`, outEl.querySelector('#k-hex-dl'));
          };
          await renderPage();
          return;
        }

        // File Inspector / Type Detector / Folder & Size Analyzer
        const rows = [];
        let totalSize = 0;
        for (const f of files) {
          const b = await readFileAsBytes(f);
          totalSize += b.length;
          const relName = f.webkitRelativePath || f.name;
          const sizeOnly = (id === 'file-size-analyzer' || id === 'folder-inspector');
          rows.push({
            name: f.name, relName, size: b.length, magic: detectMagic(b, f.name),
            sha256: sizeOnly ? '' : await C.hashData('SHA-256', b),
            hex: formatHexDump(b, 256),
            isImg: /\.(png|jpe?g|gif|webp|svg)$/i.test(f.name) || /^image\//.test(f.type)
          });
        }
        let outTxt = '';
        if (id === 'file-size-analyzer' || id === 'folder-inspector') {
          const sorted = [...rows].sort((a, b) => b.size - a.size);
          const dirCounts = new Map();
          sorted.forEach(r => {
            const parts = r.relName.split('/');
            const dir = parts.length > 1 ? parts.slice(0, -1).join('/') : '(root)';
            const acc = dirCounts.get(dir) || { files: 0, bytes: 0 };
            acc.files++; acc.bytes += r.size;
            dirCounts.set(dir, acc);
          });
          const dirHeader = id === 'folder-inspector'
            ? `Folders: ${dirCounts.size} | ${Array.from(dirCounts.entries()).map(([d, v]) => `${d} (${v.files} files, ${v.bytes.toLocaleString()} B)`).join(' • ')}\n\n`
            : '';
          outTxt = `Total Files: ${rows.length} | Total Size: ${totalSize.toLocaleString()} bytes\n${dirHeader}` +
            sorted.map(r => `${r.relName.padEnd(32)} ${String(r.size.toLocaleString() + ' B').padStart(12)}  (${totalSize ? ((r.size / totalSize) * 100).toFixed(1) : '100.0'}%)  ${r.magic}`).join('\n');
        } else if (id === 'file-type-detector') {
          outTxt = rows.map(r => `File: ${r.name}\nDetected Signature: ${r.magic}\nSize: ${r.size.toLocaleString()} bytes\nHeader Hex: ${r.hex.split('\n')[0] || ''}`).join('\n\n---\n\n');
        } else {
          outTxt = rows.map(r => `File: ${r.name}\nMagic Type: ${r.magic}\nSize: ${r.size.toLocaleString()} bytes\nSHA-256: ${r.sha256}\nHead Hex:\n${r.hex.split('\n').slice(0, 8).join('\n')}`).join('\n\n---\n\n');
        }
        outEl.innerHTML = `<pre class="boxy-card p-4 text-[11px] font-mono overflow-auto max-h-80" style="background:var(--card-bg)">${esc(outTxt)}</pre>`;
        setLastResult(new Blob([outTxt], { type: 'text/plain' }), `${files[0].name}_${id}.txt`, outEl.appendChild(document.createElement('div')));
      }
    });

    if (id === 'folder-inspector') {
      const dirInp = container.querySelector('#k-fi-dir');
      if (dirInp && fileApi?.setFiles) {
        dirInp.onchange = () => {
          if (dirInp.files?.length) fileApi.setFiles(dirInp.files);
        };
      }
    }
  }

  window.KitFilesEngine = { mount: mountFilesTool };
})();
