/**
 * Extended PDF Pro Engine (41 Additional Client-Side PDF Tools)
 * Complements PDFZen's 27 Core Tools with Studio, Interactive Zoom Viewer, Booklet, N-Up,
 * Bates, Interleave, Flatten, Inspector, Structure, Fonts, Attachments, Watermark Remover & Office->PDF.
 */
(function () {
  const SAFE_WIN = (s, p = true) => (window.sanitizeWinAnsi ? window.sanitizeWinAnsi(s, p) : String(s || ''));
  const SAFE_DATA = (b) => (window.safePdfData ? window.safePdfData(b) : new Uint8Array(b).slice());
  const DATA_BYTES = (d) => (window.dataUrlToBytes ? window.dataUrlToBytes(d) : new Uint8Array(0));

  const PAGE_SIZES = {
    A4: [595.28, 841.89],
    Letter: [612, 792],
    A3: [841.89, 1190.55],
    A5: [419.53, 595.28],
    Legal: [612, 1008]
  };

  function classifyPaper(w, h) {
    const min = Math.min(w, h), max = Math.max(w, h);
    for (const [name, [pw, ph]] of Object.entries(PAGE_SIZES)) {
      if (Math.abs(min - Math.min(pw, ph)) < 8 && Math.abs(max - Math.max(pw, ph)) < 8) return name;
    }
    return `${Math.round(w)}×${Math.round(h)}pt`;
  }

  function parseIndices(spec, total) {
    if (!spec || !spec.trim()) return Array.from({ length: total }, (_, i) => i);
    if (window.parsePageRanges) {
      const res = window.parsePageRanges(spec, total);
      if (Array.isArray(res) && res.length) return res;
    }
    const set = new Set();
    for (const part of spec.split(',')) {
      const m = /^\s*([1-9]\d*)\s*(?:-\s*([1-9]\d*))?\s*$/.exec(part);
      if (!m) throw new Error('Invalid page number or range.');
      const a = Number(m[1]), b = Number(m[2] || m[1]);
      if (b < a || b > total) throw new Error(`Choose ascending ranges within 1–${total}.`);
      for (let i = a; i <= b; i++) set.add(i - 1);
    }
    return Array.from(set);
  }

  async function renderPdfPageCanvas(pdfDoc, pageNum, scale = 1.4) {
    const pg = await pdfDoc.getPage(Math.min(pdfDoc.numPages, Math.max(1, pageNum)));
    const vp = pg.getViewport({ scale });
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(vp.width));
    c.height = Math.max(1, Math.round(vp.height));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: ctx, viewport: vp }).promise;
    return { canvas: c, page: pg, viewport: vp };
  }

  async function renderFirstPdfPreviewDataUrl(pdfBytes, scale = 0.85) {
    try {
      const pdf = await pdfjsLib.getDocument({ data: SAFE_DATA(pdfBytes) }).promise;
      const { canvas } = await renderPdfPageCanvas(pdf, 1, scale);
      return { dataUrl: canvas.toDataURL('image/png'), pages: pdf.numPages };
    } catch (e) {
      return null;
    }
  }

  function mountPdfProTool(tool, container) {
    const id = tool.id;
    const { esc, setLastResult, readFileAsBytes, canvasToBlob } = window.KitUI;

    // 1. Direct PDF Document Generators from Text / Markdown
    if (id === 'text-to-pdf' || id === 'markdown-to-pdf') {
      const defaultTxt = id === 'markdown-to-pdf'
        ? '# Project Specification\n\nWelcome to **PDFZen Studio**.\n\n- Zero server uploads\n- Crisp local typography\n- Supports formulas & tables'
        : 'PDFZen Document Generator\n\nWrite or paste plain text here to compile a clean, multi-page vector PDF directly inside your browser RAM.';
      window.KitUI.mountTextTransformTool(container, {
        inputLabel: id === 'markdown-to-pdf' ? 'Markdown Source' : 'Plain Text Source',
        outputLabel: 'PDF Compilation & Visual Preview',
        defaultInput: defaultTxt,
        actionLabel: 'Generate PDF',
        live: false,
        outputFilename: `${id}.pdf`,
        controlsHtml: `
          <div class="flex flex-wrap gap-3 items-center text-xs font-bold">
            <label>Title: <input id="k-pdf-title" value="PDFZen Document" class="px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label>Font Size: <input id="k-pdf-fsize" type="number" value="12" min="8" max="28" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>
            <label>Page: <select id="k-pdf-psize" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="A4">A4</option><option value="Letter">Letter</option></select></label>
          </div>`,
        transformFn: async (txt) => {
          const title = document.getElementById('k-pdf-title')?.value || 'Document';
          const fontSize = Math.min(28, Math.max(8, parseInt(document.getElementById('k-pdf-fsize')?.value || '12', 10) || 12));
          const psize = document.getElementById('k-pdf-psize')?.value || 'A4';
          let bytes;
          let htmlBody = '';
          if (id === 'text-to-pdf' && typeof window.generateTextPdf === 'function') {
            bytes = await window.generateTextPdf(txt, { title, fontSize, pageSize: psize });
          } else {
            htmlBody = window.KitParsers.markdownToHtml(txt);
            const wrap = document.createElement('div');
            wrap.style.cssText = 'position:fixed;left:-9999px;top:0;width:760px;padding:42px;background:#fff;color:#111;font-family:sans-serif;';
            wrap.innerHTML = `<h1 style="font-size:${Math.round(fontSize * 1.8)}px;font-weight:900;margin-bottom:14px;">${esc(title)}</h1><div style="font-size:${fontSize}px;line-height:1.6;">${htmlBody}</div>`;
            document.body.appendChild(wrap);
            try {
              const canvas = await html2canvas(wrap, { scale: 1.8, backgroundColor: '#ffffff' });
              const doc = await PDFLib.PDFDocument.create();
              const imgBytes = DATA_BYTES(canvas.toDataURL('image/png'));
              const img = await doc.embedPng(imgBytes);
              const [pw, ph] = PAGE_SIZES[psize] || PAGE_SIZES.A4;
              const drawW = pw - 48;
              const maxDrawH = ph - 48;
              const pxPerPt = Math.max(1, img.width) / drawW;
              const slicePxH = Math.max(100, Math.floor(maxDrawH * pxPerPt));
              for (let sy = 0; sy < canvas.height; sy += slicePxH) {
                const sh = Math.min(slicePxH, canvas.height - sy);
                const sliceCanvas = document.createElement('canvas');
                sliceCanvas.width = canvas.width;
                sliceCanvas.height = sh;
                const sctx = sliceCanvas.getContext('2d');
                sctx.fillStyle = '#ffffff';
                sctx.fillRect(0, 0, sliceCanvas.width, sh);
                sctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
                const sImg = await doc.embedPng(DATA_BYTES(sliceCanvas.toDataURL('image/png')));
                const drawH = sh / pxPerPt;
                const pg = doc.addPage([pw, ph]);
                pg.drawImage(sImg, { x: 24, y: ph - drawH - 24, width: drawW, height: drawH });
                sliceCanvas.width = 0;
              }
              bytes = await doc.save();
            } finally {
              wrap.remove();
            }
          }
          const blob = new Blob([bytes], { type: 'application/pdf' });
          const pv = await renderFirstPdfPreviewDataUrl(bytes, 0.7);
          const pvHtml = pv
            ? `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg-alt)"><div class="text-[11px] font-mono opacity-80">Rendered PDF Page 1 / ${pv.pages}</div><img src="${pv.dataUrl}" alt="PDF page preview" class="max-h-72 rounded border-2 border-black bg-white shadow"/></div>`
            : (htmlBody ? `<div class="p-4 rounded-xl bg-white text-black border-2 border-black max-h-72 overflow-auto">${htmlBody}</div>` : '');
          return {
            text: `Compiled "${title}" (${bytes.length.toLocaleString()} bytes PDF${pv ? `, ${pv.pages} page(s)` : ''}).\nClick Download to save.`,
            html: pvHtml,
            blob,
            filename: `${(title.replace(/\W+/g, '_') || 'document')}.pdf`
          };
        }
      });
      return;
    }

    // 2. Office Documents to PDF (docx-to-pdf, pptx-to-pdf, xlsx-to-pdf)
    if (id === 'docx-to-pdf' || id === 'pptx-to-pdf' || id === 'xlsx-to-pdf') {
      const acceptMap = { 'docx-to-pdf': '.docx', 'pptx-to-pdf': '.pptx', 'xlsx-to-pdf': '.xlsx,.csv' };
      window.KitUI.mountFileTool(container, {
        accept: acceptMap[id],
        buttonLabel: `Convert ${id.split('-')[0].toUpperCase()} to PDF`,
        defaultHint: `Drop a ${acceptMap[id].toUpperCase()} file for 100% client-side PDF conversion`,
        onFilesReady: async (files, outEl) => {
          const f = files[0];
          const bytes = await readFileAsBytes(f);
          const base = f.name.replace(/\.[^.]+$/, '');
          const isOle2 = bytes.length >= 4 && bytes[0] === 0xD0 && bytes[1] === 0xCF && bytes[2] === 0x11 && bytes[3] === 0xE0;
          if (isOle2 || /\.(doc|xls|ppt)$/i.test(f.name)) {
            throw new Error(`Legacy binary Office format (.${f.name.split('.').pop().toLowerCase()}) is not an OpenXML ZIP archive. Please save as .docx, .xlsx, or .pptx first.`);
          }
          const finishPdf = async (outBytes) => {
            const pv = await renderFirstPdfPreviewDataUrl(outBytes, 0.75);
            outEl.innerHTML = pv
              ? `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><div class="text-xs font-mono opacity-80">Page 1 / ${pv.pages} Preview</div><img src="${pv.dataUrl}" alt="Converted PDF preview" class="max-h-72 rounded border-2 border-black bg-white"/></div>`
              : '';
            setLastResult(new Blob([outBytes], { type: 'application/pdf' }), `${base}.pdf`, outEl.appendChild(document.createElement('div')));
          };

          const docxRenderFn = window.docx?.renderAsync || window.renderAsync;
          if (id === 'docx-to-pdf' && typeof docxRenderFn === 'function') {
            const stage = document.createElement('div');
            stage.style.cssText = 'position:fixed;left:-9999px;top:0;width:820px;background:#fff;color:#000;padding:30px;';
            document.body.appendChild(stage);
            try {
              await docxRenderFn(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), stage, null, { inWrapper: true, ignoreWidth: false });
              const canvas = await html2canvas(stage, { scale: 1.8, backgroundColor: '#ffffff', useCORS: true });
              const doc = await PDFLib.PDFDocument.create();
              const pageW = 595.28, pageH = 841.89, margin = 20;
              const drawW = pageW - margin * 2, maxDrawH = pageH - margin * 2;
              const pxPerPt = canvas.width / drawW;
              const slicePxH = Math.max(100, Math.floor(maxDrawH * pxPerPt));
              for (let sy = 0; sy < canvas.height; sy += slicePxH) {
                const sh = Math.min(slicePxH, canvas.height - sy);
                if (sh < 10) break;
                const sc = document.createElement('canvas');
                sc.width = canvas.width; sc.height = sh;
                const sctx = sc.getContext('2d');
                sctx.fillStyle = '#ffffff'; sctx.fillRect(0, 0, sc.width, sc.height);
                sctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
                const img = await doc.embedPng(DATA_BYTES(sc.toDataURL('image/png')));
                const pg = doc.addPage([pageW, pageH]);
                const drawH = (sh / canvas.width) * drawW;
                pg.drawImage(img, { x: margin, y: pageH - drawH - margin, width: drawW, height: drawH });
              }
              await finishPdf(await doc.save());
              return;
            } catch (e) {
              // Fallback XML extraction below
            } finally { stage.remove(); }
          }

          if (id === 'xlsx-to-pdf') {
            if (/\.csv$/i.test(f.name) && typeof window.generateTablePdf === 'function') {
              const csvTxt = new TextDecoder().decode(bytes);
              const rows = window.KitParsers.parseCsv(csvTxt);
              if (rows.length) {
                await finishPdf(await window.generateTablePdf(rows[0], rows.slice(1), { title: base }));
                return;
              }
            } else if (typeof window.parseXlsxSheets === 'function' && typeof window.generateTablePdf === 'function') {
              const sheets = await window.parseXlsxSheets(bytes);
              if (sheets?.length === 1 && sheets[0].rows?.length) {
                await finishPdf(await window.generateTablePdf(sheets[0].rows[0], sheets[0].rows.slice(1), { title: `${base} (${sheets[0].name})` }));
                return;
              } else if (sheets?.length > 1) {
                const merged = await PDFLib.PDFDocument.create();
                for (const sh of sheets) {
                  if (!sh.rows?.length) continue;
                  const sb = await window.generateTablePdf(sh.rows[0], sh.rows.slice(1), { title: `${base} — ${sh.name}` });
                  const sdoc = await PDFLib.PDFDocument.load(sb);
                  (await merged.copyPages(sdoc, sdoc.getPageIndices())).forEach(p => merged.addPage(p));
                }
                if (merged.getPageCount() > 0) {
                  await finishPdf(await merged.save());
                  return;
                }
              }
            }
          }

          const zip = await JSZip.loadAsync(bytes);
          if (id === 'pptx-to-pdf') {
            const slideKeys = Object.keys(zip.files)
              .filter(k => /^ppt\/slides\/slide\d+\.xml$/.test(k))
              .sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10));
            const doc = await PDFLib.PDFDocument.create();
            const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
            const fontBold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
            const decodeXml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&');
            const newSlidePage = (titleText) => {
              const pg = doc.addPage([841.89, 595.28]);
              pg.drawRectangle({ x: 0, y: 589, width: 841.89, height: 6, color: PDFLib.rgb(0.84, 0.1, 0.13) });
              pg.drawText(SAFE_WIN(titleText, false), { x: 42, y: 552, size: 14, font: fontBold });
              return { pg, y: 516 };
            };
            for (let si = 0; si < slideKeys.length; si++) {
              const xml = await zip.files[slideKeys[si]].async('text');
              const paras = Array.from(xml.matchAll(/<a:p\b[\s\S]*?<\/a:p>/g)).map(pm =>
                decodeXml(Array.from(pm[0].matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)).map(t => t[1]).join('')).trim()
              ).filter(Boolean);
              let state = newSlidePage(`Slide ${si + 1} of ${slideKeys.length} — ${base}`);
              for (const pLine of paras) {
                const words = SAFE_WIN(pLine, false).split(/\s+/).filter(Boolean);
                let line = '';
                const drawWrapped = (ln) => {
                  if (state.y < 52) {
                    state = newSlidePage(`Slide ${si + 1} (cont.) — ${base}`);
                  }
                  state.pg.drawText(ln, { x: 42, y: state.y, size: 11, font });
                  state.y -= 17;
                };
                for (const w of words) {
                  const test = line ? `${line} ${w}` : w;
                  if (font.widthOfTextAtSize(test, 11) > 755 && line) {
                    drawWrapped(line);
                    line = w;
                  } else {
                    line = test;
                  }
                }
                if (line) drawWrapped(line);
                state.y -= 6;
              }
            }
            if (!doc.getPageCount()) {
              throw new Error('No slides found in PowerPoint archive (.pptx).');
            }
            await finishPdf(await doc.save());
            return;
          }

          let lines = [];
          const xmlKeys = Object.keys(zip.files).filter(k => /^(word\/document\.xml|ppt\/slides\/slide\d+\.xml|xl\/worksheets\/sheet\d+\.xml|xl\/sharedStrings\.xml)$/i.test(k));
          if (!xmlKeys.length) throw new Error('Unsupported or unreadable OpenXML archive structure.');
          for (const xk of xmlKeys) {
            const xml = await zip.files[xk].async('text');
            const stripped = xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            if (stripped) lines.push(stripped);
          }
          if (!lines.length) {
            throw new Error(`No readable text content found inside "${f.name}".`);
          }
          if (typeof window.generateTextPdf === 'function') {
            await finishPdf(await window.generateTextPdf(lines.join('\n\n'), { title: base }));
          } else {
            const doc = await PDFLib.PDFDocument.create();
            const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
            const pg = doc.addPage([595.28, 841.89]);
            pg.drawText(SAFE_WIN(f.name, false), { x: 40, y: 800, size: 15, font });
            pg.drawText(SAFE_WIN(lines.join('\n\n')), { x: 40, y: 765, size: 10, font, maxWidth: 515, lineHeight: 14 });
            await finishPdf(await doc.save());
          }
        }
      });
      return;
    }

    // 3. Interleave (Front + Back Scans)
    if (id === 'pdf-interleave') {
      window.KitUI.mountFileTool(container, {
        accept: '.pdf', multiple: true, buttonLabel: 'Interleave Front & Back PDFs',
        defaultHint: 'Upload 2 PDFs: (1) Front Pages PDF and (2) Back Pages PDF',
        controlsHtml: `<label class="text-xs font-bold flex items-center gap-2"><input type="checkbox" id="k-inter-rev" checked/> Reverse order of Back Pages PDF (standard duplex scanner order)</label>`,
        onFilesReady: async (files, outEl) => {
          if (files.length !== 2) throw new Error('Please upload exactly two PDFs (Front & Back scans).');
          const rev = document.getElementById('k-inter-rev')?.checked;
          const d1 = await PDFLib.PDFDocument.load(await readFileAsBytes(files[0]));
          const d2 = await PDFLib.PDFDocument.load(await readFileAsBytes(files[1]));
          const out = await PDFLib.PDFDocument.create();
          const n1 = d1.getPageCount(), n2 = d2.getPageCount(), maxN = Math.max(n1, n2);
          for (let i = 0; i < maxN; i++) {
            if (i < n1) { const [p] = await out.copyPages(d1, [i]); out.addPage(p); }
            const j = rev ? (n2 - 1 - i) : i;
            if (j >= 0 && j < n2) { const [p] = await out.copyPages(d2, [j]); out.addPage(p); }
          }
          const bytes = await out.save();
          setLastResult(new Blob([bytes], { type: 'application/pdf' }), 'interleaved_duplex.pdf', outEl);
        }
      });
      return;
    }

    // 4. Unified Controls Matrix for All Single-PDF Tools
    let controlsHtml = '';
    let buttonLabel = `Run ${tool.name}`;
    let allowNoFiles = false;

    if (id === 'pdf-studio' || id === 'pdf-editor') {
      buttonLabel = 'Compile & Save Studio PDF';
      controlsHtml = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
          <label>Stamp Text / Overlay: <input id="k-st-text" value="APPROVED BY STUDIO" class="w-full mt-1 px-2 py-1.5 rounded border-2 border-black bg-black/15"/></label>
          <label>Watermark Diagonal: <input id="k-st-wm" value="" placeholder="Optional watermark..." class="w-full mt-1 px-2 py-1.5 rounded border-2 border-black bg-black/15"/></label>
          <label>Page Rotation (deg): <select id="k-st-rot" class="w-full mt-1 px-2 py-1.5 rounded border-2 border-black bg-black/15"><option value="0">0° (Keep)</option><option value="90">90° CW</option><option value="180">180°</option><option value="270">270°</option></select></label>
          <label class="flex items-center gap-2 pt-5"><input type="checkbox" id="k-st-num" checked/> Add Page Numbers</label>
        </div>
        <div id="k-studio-preview" class="pt-2 text-xs font-mono opacity-80">Upload a PDF to preview pages and edit live.</div>`;
    } else if (id === 'pdf-duplicate') {
      controlsHtml = `<div class="text-xs font-bold flex flex-wrap gap-4"><label>Pages to Duplicate (e.g. 1,1,2): <input id="k-dup-spec" value="1" class="px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Copies Each: <input id="k-dup-cnt" type="number" value="2" min="2" max="20" class="w-20 px-2 py-1 rounded border-2 border-black bg-black/15"/></label></div>`;
    } else if (id === 'pdf-delete-blank') {
      controlsHtml = `<div class="text-xs font-bold flex flex-wrap gap-4"><label>Explicit Pages Range (leave empty for auto-blank check, e.g. 2-4, 9): <input id="k-del-range" placeholder="2-3" class="px-2 py-1 rounded border-2 border-black bg-black/15"/></label></div>`;
    } else if (id === 'pdf-extract-odd-even') {
      controlsHtml = `<div class="text-xs font-bold flex gap-4"><label><input type="radio" name="k-oe" value="odd" checked/> Odd Pages Only</label><label><input type="radio" name="k-oe" value="even"/> Even Pages Only</label><label><input type="radio" name="k-oe" value="both"/> Both into ZIP</label></div>`;
    } else if (id === 'pdf-n-up') {
      controlsHtml = `<div class="text-xs font-bold">Pages Per Sheet: <select id="k-nup-n" class="px-3 py-1.5 rounded border-2 border-black bg-black/15"><option value="2">2-up (Side by Side)</option><option value="4" selected>4-up (2×2 Grid)</option><option value="6">6-up (3×2)</option><option value="9">9-up (3×3)</option><option value="16">16-up (4×4)</option></select></div>`;
    } else if (id === 'pdf-resize') {
      controlsHtml = `<div class="text-xs font-bold">Target Paper Size: <select id="k-res-sz" class="px-3 py-1.5 rounded border-2 border-black bg-black/15">${Object.keys(PAGE_SIZES).map(k => `<option value="${k}">${k}</option>`).join('')}</select></div>`;
    } else if (id === 'pdf-margins') {
      controlsHtml = `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold"><label>Top (pt): <input id="k-mt" type="number" min="0" max="300" value="36" class="w-full px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Right (pt): <input id="k-mr" type="number" min="0" max="300" value="36" class="w-full px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Bottom (pt): <input id="k-mb" type="number" min="0" max="300" value="36" class="w-full px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Left (pt): <input id="k-ml" type="number" min="0" max="300" value="36" class="w-full px-2 py-1 rounded border-2 border-black bg-black/15"/></label></div>`;
    } else if (id === 'pdf-header-footer') {
      controlsHtml = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold"><label>Header ({file}, {page}, {total}): <input id="k-hdr" value="{file} | Confidential" class="w-full px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Footer ({page}, {total}, {date}): <input id="k-ftr" value="Page {page} of {total} • {date}" class="w-full px-2 py-1 rounded border-2 border-black bg-black/15"/></label></div>`;
    } else if (id === 'pdf-add-date') {
      const now = new Date();
      const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      controlsHtml = `<div class="text-xs font-bold flex flex-wrap gap-3"><label>Date Text: <input id="k-dt" value="${localDate}" class="px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Corner: <select id="k-dt-pos" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="tr">Top Right</option><option value="br">Bottom Right</option><option value="tl">Top Left</option></select></label></div>`;
    } else if (id === 'pdf-bates') {
      controlsHtml = `<div class="text-xs font-bold flex flex-wrap gap-3"><label>Prefix: <input id="k-bt-pre" value="ACME-" class="w-24 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Start #: <input id="k-bt-st" type="number" value="1" class="w-20 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Digits: <input id="k-bt-dig" type="number" min="1" max="12" value="6" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label></div>`;
    } else if (id === 'pdf-change-password' || id === 'pdf-restrict') {
      controlsHtml = `<div class="text-xs font-bold flex flex-wrap gap-3 items-center"><label>Open Password: <input id="k-pw" type="password" placeholder="Enter password..." class="px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label class="flex items-center gap-1.5"><input type="checkbox" id="k-no-copy" checked/> Restrict Copy &amp; Modification (/P Permissions)</label></div>`;
    } else if (id === 'pdf-screenshot') {
      controlsHtml = `<div class="text-xs font-bold flex flex-wrap gap-3"><label>Page #: <input id="k-ss-pg" type="number" value="1" min="1" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Scale: <select id="k-ss-sc" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="2">2× Retina</option><option value="3">3× Ultra</option></select></label></div>`;
    }

    let studioRenderSeq = 0;
    async function mountInteractiveViewer(rawBytes, filename, outEl) {
      const pdf = await pdfjsLib.getDocument({ data: SAFE_DATA(rawBytes) }).promise;
      let cur = 1;
      let zoom = 1.25;
      let seq = ++studioRenderSeq;

      outEl.innerHTML = `
        <div class="boxy-card p-4 space-y-3" style="background:var(--card-bg)">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div class="flex items-center gap-1.5">
              <button type="button" id="k-vp-prev" class="btn-boxy px-3 py-1 bg-card-bg text-xs font-black">◀ Prev</button>
              <span class="px-2 py-1 font-mono text-xs font-black flex items-center gap-1">
                Page
                <input id="k-vp-jump" type="number" min="1" max="${pdf.numPages}" value="1" class="w-12 px-1.5 py-0.5 text-center rounded border-2 border-black bg-black/20 font-mono text-xs"/>
                <span id="k-vp-lbl">/ ${pdf.numPages}</span>
              </span>
              <button type="button" id="k-vp-next" class="btn-boxy px-3 py-1 bg-card-bg text-xs font-black">Next ▶</button>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" id="k-vp-zout" title="Zoom Out" class="btn-boxy px-2.5 py-1 bg-card-bg text-xs font-black">−</button>
              <span id="k-vp-zbadge" class="px-2 py-1 font-mono text-xs font-black">${Math.round(zoom * 100)}%</span>
              <button type="button" id="k-vp-zin" title="Zoom In" class="btn-boxy px-2.5 py-1 bg-card-bg text-xs font-black">+</button>
              <button type="button" id="k-vp-zfit" class="btn-boxy px-2.5 py-1 bg-card-bg text-xs font-black">Reset</button>
              ${id === 'pdf-presentation' ? '<button type="button" id="k-vp-fs" class="btn-boxy px-3 py-1 bg-brand-yellow text-black text-xs font-black">Fullscreen</button>' : ''}
            </div>
          </div>
          <div id="k-vp-stage" class="flex justify-center items-start bg-black/30 p-3 rounded-xl overflow-auto max-h-[540px]"></div>
        </div>`;

      const stage = outEl.querySelector('#k-vp-stage');
      const jump = outEl.querySelector('#k-vp-jump');
      const zBadge = outEl.querySelector('#k-vp-zbadge');
      const prevBtn = outEl.querySelector('#k-vp-prev');
      const nextBtn = outEl.querySelector('#k-vp-next');

      const draw = async () => {
        const mySeq = ++seq;
        const { canvas } = await renderPdfPageCanvas(pdf, cur, zoom);
        if (mySeq !== seq || !document.body.contains(stage)) return;
        canvas.className = 'shadow-xl rounded border border-black/40 bg-white';
        canvas.style.maxWidth = 'none';
        stage.innerHTML = '';
        stage.appendChild(canvas);
        jump.value = String(cur);
        zBadge.innerText = `${Math.round(zoom * 100)}%`;
        prevBtn.disabled = cur <= 1;
        nextBtn.disabled = cur >= pdf.numPages;
      };

      prevBtn.onclick = () => { if (cur > 1) { cur--; draw(); } };
      nextBtn.onclick = () => { if (cur < pdf.numPages) { cur++; draw(); } };
      jump.onchange = () => {
        const n = Math.min(pdf.numPages, Math.max(1, parseInt(jump.value, 10) || 1));
        cur = n; draw();
      };
      outEl.querySelector('#k-vp-zout').onclick = () => { zoom = Math.max(0.5, +(zoom - 0.25).toFixed(2)); draw(); };
      outEl.querySelector('#k-vp-zin').onclick = () => { zoom = Math.min(3.0, +(zoom + 0.25).toFixed(2)); draw(); };
      outEl.querySelector('#k-vp-zfit').onclick = () => { zoom = 1.25; draw(); };
      const fsBtn = outEl.querySelector('#k-vp-fs');
      if (fsBtn) fsBtn.onclick = () => stage.requestFullscreen?.();
      await draw();
      window.processedBlob = new Blob([rawBytes], { type: 'application/pdf' });
      window.processedFilename = filename;
    }

    window.KitUI.mountFileTool(container, {
      accept: '.pdf',
      buttonLabel,
      allowNoFiles,
      controlsHtml,
      onFileChange: async (files, outEl) => {
        if (id === 'pdf-viewer' || id === 'pdf-presentation') {
          const bytes = await readFileAsBytes(files[0]);
          await mountInteractiveViewer(bytes, files[0].name, outEl);
          return;
        }
        if (id === 'pdf-studio' || id === 'pdf-editor') {
          const bytes = await readFileAsBytes(files[0]);
          const pdf = await pdfjsLib.getDocument({ data: SAFE_DATA(bytes) }).promise;
          let pvPage = 1;
          const renderStudioPreview = async () => {
            if (outEl.querySelector('#kit-result-download-btn')) return;
            const rot = parseInt(document.getElementById('k-st-rot')?.value || '0', 10);
            const stamp = document.getElementById('k-st-text')?.value || '';
            const wm = document.getElementById('k-st-wm')?.value || '';
            const addNum = document.getElementById('k-st-num')?.checked;
            const { canvas } = await renderPdfPageCanvas(pdf, pvPage, 1.0);
            const c = document.createElement('canvas');
            const swap = rot === 90 || rot === 270;
            c.width = swap ? canvas.height : canvas.width;
            c.height = swap ? canvas.width : canvas.height;
            const ctx = c.getContext('2d');
            ctx.save();
            ctx.translate(c.width / 2, c.height / 2);
            if (rot) ctx.rotate((rot * Math.PI) / 180);
            ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
            ctx.restore();
            if (stamp) {
              ctx.fillStyle = '#D71921'; ctx.font = 'bold 12px sans-serif';
              ctx.fillText(stamp, 24, 28);
            }
            if (wm) {
              ctx.save(); ctx.translate(c.width / 2, c.height / 2); ctx.rotate(-0.6);
              ctx.fillStyle = 'rgba(128,128,128,0.28)'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
              ctx.fillText(wm, 0, 0); ctx.restore();
            }
            if (addNum) {
              ctx.fillStyle = '#111'; ctx.font = 'bold 10px monospace';
              ctx.fillText(`${pvPage} / ${pdf.numPages}`, c.width - 54, c.height - 14);
            }
            c.className = 'border-2 border-black rounded-lg max-h-80 w-auto bg-white shadow';
            outEl.innerHTML = `
              <div class="boxy-card p-4 text-center space-y-2" style="background:var(--card-bg)">
                <div class="flex items-center justify-center gap-3 text-xs font-black uppercase">
                  <button type="button" id="k-st-prev" class="btn-boxy px-2 py-0.5 bg-card-bg text-[11px]">◀</button>
                  <span>Live Studio Preview Page ${pvPage} / ${pdf.numPages}</span>
                  <button type="button" id="k-st-next" class="btn-boxy px-2 py-0.5 bg-card-bg text-[11px]">▶</button>
                </div>
                <div id="k-pv-mount" class="flex justify-center overflow-auto max-h-96"></div>
              </div>`;
            outEl.querySelector('#k-pv-mount').appendChild(c);
            outEl.querySelector('#k-st-prev').onclick = () => { if (pvPage > 1) { pvPage--; renderStudioPreview(); } };
            outEl.querySelector('#k-st-next').onclick = () => { if (pvPage < pdf.numPages) { pvPage++; renderStudioPreview(); } };
          };
          ['#k-st-text', '#k-st-wm', '#k-st-rot', '#k-st-num'].forEach(sel => {
            const el = container.querySelector(sel);
            if (el) { el.oninput = renderStudioPreview; el.onchange = renderStudioPreview; }
          });
          await renderStudioPreview();
        }
      },
      onFilesReady: async (files, outEl) => {
        const rawBytes = await readFileAsBytes(files[0]);
        const base = files[0].name.replace(/\.pdf$/i, '');

        if (id === 'pdf-studio' || id === 'pdf-editor') {
          const doc = await PDFLib.PDFDocument.load(rawBytes);
          const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
          const rot = parseInt(document.getElementById('k-st-rot')?.value || '0', 10);
          const stamp = SAFE_WIN(document.getElementById('k-st-text')?.value || '', false);
          const wm = SAFE_WIN(document.getElementById('k-st-wm')?.value || '', false);
          const addNum = document.getElementById('k-st-num')?.checked;
          const pages = doc.getPages();
          pages.forEach((p, idx) => {
            const { width, height } = p.getSize();
            if (rot) p.setRotation(PDFLib.degrees((p.getRotation().angle + rot) % 360));
            if (stamp) p.drawText(stamp, { x: 24, y: height - 28, size: 11, font, color: PDFLib.rgb(0.85, 0.1, 0.15) });
            if (wm) p.drawText(wm, { x: width * 0.25, y: height * 0.5, size: 36, font, color: PDFLib.rgb(0.5, 0.5, 0.5), opacity: 0.25, rotate: PDFLib.degrees(35) });
            if (addNum) p.drawText(`${idx + 1} / ${pages.length}`, { x: width - 60, y: 18, size: 9, font });
          });
          const outBytes = await doc.save();
          const pv = await renderFirstPdfPreviewDataUrl(outBytes, 0.8);
          outEl.innerHTML = pv ? `<div class="boxy-card p-3 flex justify-center" style="background:var(--card-bg)"><img src="${pv.dataUrl}" alt="Compiled PDF page 1" class="max-h-72 rounded border-2 border-black bg-white"/></div>` : '';
          setLastResult(new Blob([outBytes], { type: 'application/pdf' }), `${base}_studio.pdf`, outEl.appendChild(document.createElement('div')));
          return;
        }

        if (id === 'pdf-viewer' || id === 'pdf-presentation') {
          await mountInteractiveViewer(rawBytes, files[0].name, outEl);
          return;
        }

        if (id === 'pdf-duplicate') {
          const doc = await PDFLib.PDFDocument.load(rawBytes);
          const total = doc.getPageCount();
          const rawSpec = (document.getElementById('k-dup-spec')?.value || '').trim();
          if (!rawSpec) throw new Error('Enter page numbers to duplicate (e.g. 1 or 1, 3-4).');
          const indices = parseIndices(rawSpec, total);
          if (!indices.length) throw new Error('No valid pages selected to duplicate.');
          const rawCnt = parseInt(document.getElementById('k-dup-cnt')?.value || '2', 10);
          const cnt = Math.min(20, Math.max(2, Number.isFinite(rawCnt) ? rawCnt : 2));
          const dupCounts = new Map();
          indices.forEach(idx => dupCounts.set(idx, (dupCounts.get(idx) || 0) + (cnt - 1)));
          const out = await PDFLib.PDFDocument.create();
          for (let i = 0; i < total; i++) {
            const [p] = await out.copyPages(doc, [i]); out.addPage(p);
            const extra = dupCounts.get(i) || 0;
            for (let c = 0; c < extra; c++) { const [dp] = await out.copyPages(doc, [i]); out.addPage(dp); }
          }
          setLastResult(new Blob([await out.save()], { type: 'application/pdf' }), `${base}_duplicated.pdf`, outEl);
          return;
        }

        if (id === 'pdf-reverse') {
          const doc = await PDFLib.PDFDocument.load(rawBytes);
          const total = doc.getPageCount();
          const out = await PDFLib.PDFDocument.create();
          const revIndices = Array.from({ length: total }, (_, i) => total - 1 - i);
          const copied = await out.copyPages(doc, revIndices);
          copied.forEach(p => out.addPage(p));
          setLastResult(new Blob([await out.save()], { type: 'application/pdf' }), `${base}_reversed.pdf`, outEl);
          return;
        }

        if (id === 'pdf-delete-blank') {
          const doc = await PDFLib.PDFDocument.load(rawBytes);
          const total = doc.getPageCount();
          const spec = (document.getElementById('k-del-range')?.value || '').trim();
          let delSet = new Set();
          if (spec) {
            parseIndices(spec, total).forEach(i => delSet.add(i));
          } else {
            const pdf = await pdfjsLib.getDocument({ data: SAFE_DATA(rawBytes) }).promise;
            for (let p = 1; p <= total; p++) {
              const { canvas } = await renderPdfPageCanvas(pdf, p, 0.4);
              const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
              let nonWhite = 0;
              for (let k = 0; k < data.length; k += 16) {
                if (data[k] < 245 || data[k + 1] < 245 || data[k + 2] < 245) nonWhite++;
              }
              if (nonWhite < 5) delSet.add(p - 1);
            }
          }
          if (!delSet.size) throw Error('No blank pages found.');
          if (delSet.size >= total) throw Error('Keep at least one page.');
          if (!spec && !confirm('Review potential blank pages. Faint content may be missed. Remove pages '+[...delSet].map(n=>n+1).join(', ')+'?')) throw Error('Removal cancelled.');
          const keep = [];
          for (let i = 0; i < total; i++) if (!delSet.has(i)) keep.push(i);
          const out = await PDFLib.PDFDocument.create();
          (await out.copyPages(doc, keep)).forEach(p => out.addPage(p));
          setLastResult(new Blob([await out.save()], { type: 'application/pdf' }), `${base}_cleaned.pdf`, outEl);
          return;
        }

        if (id === 'pdf-remove-metadata') {
          const doc = await PDFLib.PDFDocument.load(rawBytes);
          doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]);
          doc.setProducer(''); doc.setCreator(''); doc.setCreationDate(new Date(0)); doc.setModificationDate(new Date(0));
          setLastResult(new Blob([await doc.save()], { type: 'application/pdf' }), `${base}_clean_meta.pdf`, outEl);
          return;
        }

        if (id === 'pdf-extract-odd-even') {
          const mode = document.querySelector('input[name="k-oe"]:checked')?.value || 'odd';
          const doc = await PDFLib.PDFDocument.load(rawBytes);
          const total = doc.getPageCount();
          const odds = [], evens = [];
          for (let i = 0; i < total; i++) ((i + 1) % 2 === 1 ? odds : evens).push(i);
          if (mode !== 'odd' && !evens.length) throw Error('This PDF has no even pages.');
          if (mode === 'both') {
            const zip = new JSZip();
            if (odds.length) { const d = await PDFLib.PDFDocument.create(); (await d.copyPages(doc, odds)).forEach(p => d.addPage(p)); zip.file(`${base}_odd.pdf`, await d.save()); }
            if (evens.length) { const d = await PDFLib.PDFDocument.create(); (await d.copyPages(doc, evens)).forEach(p => d.addPage(p)); zip.file(`${base}_even.pdf`, await d.save()); }
            setLastResult(await zip.generateAsync({ type: 'blob' }), `${base}_odd_even.zip`, outEl);
          } else {
            const pick = mode === 'even' ? evens : odds;
            const d = await PDFLib.PDFDocument.create();
            (await d.copyPages(doc, pick)).forEach(p => d.addPage(p));
            setLastResult(new Blob([await d.save()], { type: 'application/pdf' }), `${base}_${mode}.pdf`, outEl);
          }
          return;
        }

        if (id === 'pdf-n-up') {
          const n = parseInt(document.getElementById('k-nup-n')?.value || '4', 10) || 4;
          const cols = n === 2 ? 2 : n === 4 ? 2 : n === 6 ? 3 : n === 9 ? 3 : 4;
          const rows = Math.ceil(n / cols);
          const src = await PDFLib.PDFDocument.load(rawBytes);
          const out = await PDFLib.PDFDocument.create();
          const [sheetW, sheetH] = n === 2 ? [841.89, 595.28] : [595.28, 841.89];
          const embedded = await out.embedPdf(src, src.getPageIndices());
          for (let start = 0; start < embedded.length; start += n) {
            const sheet = out.addPage([sheetW, sheetH]);
            const cellW = sheetW / cols, cellH = sheetH / rows;
            for (let k = 0; k < n && start + k < embedded.length; k++) {
              const ep = embedded[start + k];
              const col = k % cols, row = Math.floor(k / cols);
              const sc = Math.min((cellW - 12) / Math.max(1, ep.width), (cellH - 12) / Math.max(1, ep.height));
              sheet.drawPage(ep, {
                x: col * cellW + (cellW - ep.width * sc) / 2,
                y: sheetH - (row + 1) * cellH + (cellH - ep.height * sc) / 2,
                width: ep.width * sc, height: ep.height * sc
              });
            }
          }
          const outBytes = await out.save();
          const pv = await renderFirstPdfPreviewDataUrl(outBytes, 0.75);
          outEl.innerHTML = pv ? `<div class="boxy-card p-3 flex justify-center" style="background:var(--card-bg)"><img src="${pv.dataUrl}" alt="${n}-up sheet preview" class="max-h-72 rounded border-2 border-black bg-white"/></div>` : '';
          setLastResult(new Blob([outBytes], { type: 'application/pdf' }), `${base}_${n}up.pdf`, outEl.appendChild(document.createElement('div')));
          return;
        }

        if (id === 'pdf-booklet') {
          const src = await PDFLib.PDFDocument.load(rawBytes);
          const total = src.getPageCount();
          const padTotal = Math.ceil(total / 4) * 4;
          const out = await PDFLib.PDFDocument.create();
          const embedded = await out.embedPdf(src, src.getPageIndices());
          const sheetW = 841.89, sheetH = 595.28;
          const order = [];
          for (let i = 0; i < padTotal / 2; i += 2) {
            order.push([padTotal - i, i + 1]);
            order.push([i + 2, padTotal - i - 1]);
          }
          for (const [leftP, rightP] of order) {
            const sheet = out.addPage([sheetW, sheetH]);
            const drawSlot = (pNum, slotX) => {
              if (pNum >= 1 && pNum <= embedded.length) {
                const ep = embedded[pNum - 1];
                const sc = Math.min((sheetW / 2 - 16) / Math.max(1, ep.width), (sheetH - 16) / Math.max(1, ep.height));
                sheet.drawPage(ep, { x: slotX + (sheetW / 2 - ep.width * sc) / 2, y: (sheetH - ep.height * sc) / 2, width: ep.width * sc, height: ep.height * sc });
              }
            };
            drawSlot(leftP, 0);
            drawSlot(rightP, sheetW / 2);
          }
          setLastResult(new Blob([await out.save()], { type: 'application/pdf' }), `${base}_booklet.pdf`, outEl);
          return;
        }

        if (id === 'pdf-resize' || id === 'pdf-margins') {
          const src = await PDFLib.PDFDocument.load(rawBytes);
          const out = await PDFLib.PDFDocument.create();
          const embedded = await out.embedPdf(src, src.getPageIndices());
          const target = PAGE_SIZES[document.getElementById('k-res-sz')?.value || 'A4'] || PAGE_SIZES.A4;
          const mt = Math.max(0, Math.min(300, parseFloat(document.getElementById('k-mt')?.value || '36') || 0));
          const mr = Math.max(0, Math.min(300, parseFloat(document.getElementById('k-mr')?.value || '36') || 0));
          const mb = Math.max(0, Math.min(300, parseFloat(document.getElementById('k-mb')?.value || '36') || 0));
          const ml = Math.max(0, Math.min(300, parseFloat(document.getElementById('k-ml')?.value || '36') || 0));
          embedded.forEach(ep => {
            if (id === 'pdf-resize') {
              const pg = out.addPage(target);
              const sc = Math.min(target[0] / Math.max(1, ep.width), target[1] / Math.max(1, ep.height));
              pg.drawPage(ep, { x: (target[0] - ep.width * sc) / 2, y: (target[1] - ep.height * sc) / 2, width: ep.width * sc, height: ep.height * sc });
            } else {
              const pg = out.addPage([Math.max(72, ep.width + ml + mr), Math.max(72, ep.height + mt + mb)]);
              pg.drawPage(ep, { x: ml, y: mb, width: ep.width, height: ep.height });
            }
          });
          setLastResult(new Blob([await out.save()], { type: 'application/pdf' }), `${base}_formatted.pdf`, outEl);
          return;
        }

        if (id === 'pdf-header-footer' || id === 'pdf-add-date' || id === 'pdf-bates') {
          const doc = await PDFLib.PDFDocument.load(rawBytes);
          const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
          const pages = doc.getPages();
          const today = new Date().toISOString().slice(0, 10);
          pages.forEach((p, idx) => {
            const { width, height } = p.getSize();
            if (id === 'pdf-header-footer') {
              const hdr = SAFE_WIN((document.getElementById('k-hdr')?.value || '').replace(/\{file\}/g, files[0].name).replace(/\{page\}/g, idx + 1).replace(/\{total\}/g, pages.length).replace(/\{date\}/g, today), false);
              const ftr = SAFE_WIN((document.getElementById('k-ftr')?.value || '').replace(/\{file\}/g, files[0].name).replace(/\{page\}/g, idx + 1).replace(/\{total\}/g, pages.length).replace(/\{date\}/g, today), false);
              if (hdr) p.drawText(hdr, { x: 28, y: height - 22, size: 9, font });
              if (ftr) p.drawText(ftr, { x: 28, y: 16, size: 9, font });
            } else if (id === 'pdf-add-date') {
              const dt = SAFE_WIN(document.getElementById('k-dt')?.value || today, false);
              const pos = document.getElementById('k-dt-pos')?.value || 'tr';
              const x = pos.endsWith('r') ? Math.max(20, width - 95) : 24;
              const y = pos.startsWith('t') ? height - 24 : 18;
              p.drawText(dt, { x, y, size: 10, font });
            } else {
              const pre = document.getElementById('k-bt-pre')?.value || 'ACME-';
              const rawStart = parseInt(document.getElementById('k-bt-st')?.value ?? '1', 10);
              const start = Math.max(0, Number.isFinite(rawStart) ? rawStart : 1);
              const dig = Math.min(12, Math.max(1, parseInt(document.getElementById('k-bt-dig')?.value || '6', 10) || 6));
              const bates = SAFE_WIN(pre + String(start + idx).padStart(dig, '0'), false);
              p.drawText(bates, { x: Math.max(20, width - bates.length * 7 - 24), y: 18, size: 10, font, color: PDFLib.rgb(0.1, 0.1, 0.4) });
            }
          });
          setLastResult(new Blob([await doc.save()], { type: 'application/pdf' }), `${base}_${id.replace('pdf-', '')}.pdf`, outEl);
          return;
        }

        if (id === 'pdf-flatten') {
          const doc = await PDFLib.PDFDocument.load(rawBytes);
          const form = doc.getForm(), fields = form.getFields();
          if (!fields.length) throw Error('No interactive form fields found.');
          if (fields.some(f=>f instanceof PDFLib.PDFSignature)) throw Error('Signed forms are unsupported.');
          form.flatten();
          if (form.getFields().length) throw Error('Not all fields could be flattened.');
          setLastResult(new Blob([await doc.save()], { type: 'application/pdf' }), `${base}_flattened.pdf`, outEl);
          return;
        }

        if (id === 'pdf-watermark-remover') {
          const doc = await PDFLib.PDFDocument.load(rawBytes);
          let removed=0;
          for (const page of doc.getPages()) {
            const annots = page.node.Annots();
            if (!annots) continue;
            for (let k=annots.size()-1;k>=0;k--) {
              const dict=doc.context.lookup(annots.get(k));
              if (dict.get(PDFLib.PDFName.of('Subtype'))?.toString()==='/Watermark') {
                annots.remove(k); removed++;
              }
            }
          }
          if (!removed) throw Error('No Watermark annotations found. Stamps and page content were not changed.');
          outEl.textContent=`Removed ${removed} Watermark annotations. Not a permanent sanitization operation.`;
          setLastResult(new Blob([await doc.save()], { type: 'application/pdf' }), `${base}_annotations.pdf`, outEl.appendChild(document.createElement('div')));
          return;
        }

        if (id === 'pdf-change-password' || id === 'pdf-restrict') {
          const pw = (document.getElementById('k-pw')?.value || '').trim();
          const noCopy = document.getElementById('k-no-copy')?.checked === true;
          if (!pw) throw new Error('Please enter a non-empty password to encrypt the PDF.');
          if (!window.PdfSecurity) throw new Error('PDF security engine not loaded.');
          const doc = await PDFLib.PDFDocument.load(rawBytes, { ignoreEncryption: false, updateMetadata: false });
          if (doc.isEncrypted || /\/Encrypt\b/.test(new TextDecoder('latin1').decode(rawBytes.subarray(0, Math.min(rawBytes.length, 65536))))) {
            throw new Error('This PDF is already encrypted. Unlock it first using the Unlock PDF tool before setting a new password or restrictions.');
          }
          const flatBytes = await doc.save({ useObjectStreams: false });
          const encBytes = await window.PdfSecurity.encryptPdfWithPdfLib(flatBytes, {
            userPassword: pw,
            ownerPassword: pw,
            allowPrint: true,
            allowCopy: !noCopy,
            allowModify: !noCopy
          }, PDFLib);
          outEl.innerHTML = `<div class="boxy-card p-3 text-xs font-bold text-brand-lime" style="background:var(--card-bg)">Encrypted with ISO 32000-1 RC4-128 (${noCopy ? 'Copy/Modify Restricted' : 'Full Permissions'}).</div>`;
          setLastResult(new Blob([encBytes], { type: 'application/pdf' }), `${base}_${id === 'pdf-restrict' ? 'restricted' : 'protected'}.pdf`, outEl.appendChild(document.createElement('div')));
          return;
        }

        if (id === 'pdf-to-png' || id === 'pdf-to-webp' || id === 'pdf-screenshot') {
          const pdf = await pdfjsLib.getDocument({ data: SAFE_DATA(rawBytes) }).promise;
          if (id === 'pdf-screenshot') {
            const pgNum = Math.min(pdf.numPages, Math.max(1, parseInt(document.getElementById('k-ss-pg')?.value || '1', 10) || 1));
            const sc = Math.min(4, Math.max(0.5, parseFloat(document.getElementById('k-ss-sc')?.value || '2') || 2));
            const { canvas } = await renderPdfPageCanvas(pdf, pgNum, sc);
            const blob = await canvasToBlob(canvas, 'image/png', 1.0);
            outEl.innerHTML = `<div class="boxy-card p-3 flex justify-center" style="background:var(--card-bg)"><img src="${canvas.toDataURL('image/png')}" alt="PDF Screenshot" class="max-h-72 rounded border-2 border-black bg-white"/></div>`;
            setLastResult(blob, `${base}_page${pgNum}.png`, outEl.appendChild(document.createElement('div')));
            return;
          }
          const mime = id === 'pdf-to-webp' ? 'image/webp' : 'image/png';
          const ext = id === 'pdf-to-webp' ? 'webp' : 'png';
          if (pdf.numPages === 1) {
            const { canvas } = await renderPdfPageCanvas(pdf, 1, 2.0);
            const blob = await canvasToBlob(canvas, mime, 0.92);
            outEl.innerHTML = `<div class="boxy-card p-3 flex justify-center" style="background:var(--card-bg)"><img src="${canvas.toDataURL(mime, 0.92)}" alt="PDF Page 1" class="max-h-72 rounded border-2 border-black bg-white"/></div>`;
            setLastResult(blob, `${base}_p1.${ext}`, outEl.appendChild(document.createElement('div')));
          } else {
            const zip = new JSZip();
            const thumbs = [];
            for (let p = 1; p <= pdf.numPages; p++) {
              const { canvas } = await renderPdfPageCanvas(pdf, p, 1.8);
              const durl = canvas.toDataURL(mime, 0.92);
              zip.file(`page_${p}.${ext}`, DATA_BYTES(durl));
              if (thumbs.length < 6) thumbs.push(durl);
            }
            outEl.innerHTML = `<div class="boxy-card p-3 flex flex-wrap gap-2 justify-center" style="background:var(--card-bg)">${thumbs.map((u, idx) => `<img src="${u}" alt="Page ${idx + 1}" class="h-28 rounded border-2 border-black bg-white"/>`).join('')}</div>`;
            setLastResult(await zip.generateAsync({ type: 'blob' }), `${base}_${ext}.zip`, outEl.appendChild(document.createElement('div')));
          }
          return;
        }

        if (id === 'pdf-images') {
          const pdf = await pdfjsLib.getDocument({ data: SAFE_DATA(rawBytes) }).promise;
          const zip = new JSZip();
          let imgCount = 0;
          const thumbs = [];
          for (let p = 1; p <= pdf.numPages; p++) {
            const pg = await pdf.getPage(p);
            const ops = await pg.getOperatorList();
            for (let k = 0; k < ops.fnArray.length; k++) {
              if (ops.fnArray[k] === pdfjsLib.OPS.paintImageXObject || ops.fnArray[k] === pdfjsLib.OPS.paintJpegXObject) {
                const objName = ops.argsArray[k][0];
                try {
                  const imgObj = await new Promise((res) => pg.objs.get(objName, res));
                  if (imgObj && imgObj.width && imgObj.height && imgObj.data) {
                    const c = document.createElement('canvas');
                    c.width = imgObj.width; c.height = imgObj.height;
                    const ctx = c.getContext('2d');
                    const idata = ctx.createImageData(imgObj.width, imgObj.height);
                    const ch = Math.round(imgObj.data.length / (imgObj.width * imgObj.height));
                    for (let px = 0; px < imgObj.width * imgObj.height; px++) {
                      idata.data[px * 4] = ch === 1 ? imgObj.data[px] : imgObj.data[px * ch];
                      idata.data[px * 4 + 1] = ch === 1 ? imgObj.data[px] : imgObj.data[px * ch + 1];
                      idata.data[px * 4 + 2] = ch === 1 ? imgObj.data[px] : imgObj.data[px * ch + 2];
                      idata.data[px * 4 + 3] = ch === 4 ? imgObj.data[px * 4 + 3] : 255;
                    }
                    ctx.putImageData(idata, 0, 0);
                    imgCount++;
                    const durl = c.toDataURL('image/png');
                    zip.file(`p${p}_img${imgCount}.png`, DATA_BYTES(durl));
                    if (thumbs.length < 6) thumbs.push(durl);
                  }
                } catch (e) {}
              }
            }
          }
          if (imgCount === 0) {
            const { canvas } = await renderPdfPageCanvas(pdf, 1, 1.5);
            const durl = canvas.toDataURL('image/png');
            zip.file(`${base}_page1_render.png`, DATA_BYTES(durl));
            thumbs.push(durl);
          }
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-wrap gap-2 justify-center" style="background:var(--card-bg)">${thumbs.map((u, idx) => `<img src="${u}" alt="Extracted image ${idx + 1}" class="h-24 rounded border-2 border-black bg-white"/>`).join('')}</div>`;
          setLastResult(await zip.generateAsync({ type: 'blob' }), `${base}_embedded_images.zip`, outEl.appendChild(document.createElement('div')));
          return;
        }

        // 5. PDF Inspection, Conversion to HTML, Attachments & Counters
        if (id === 'pdf-to-html' || id === 'pdf-word-counter' || id === 'pdf-size-analyzer' ||
            id === 'pdf-structure' || id === 'pdf-page-counter' || id === 'pdf-page-dimensions' ||
            id === 'pdf-version' || id === 'pdf-fonts' || id === 'pdf-attachments' ||
            id === 'pdf-color-space' || id === 'pdf-signature-verify') {
          const headerText = new TextDecoder('latin1').decode(rawBytes.subarray(0, Math.min(rawBytes.length, 65536)));
          const fullSample = new TextDecoder('latin1').decode(rawBytes);
          const verMatch = headerText.match(/%PDF-(\d\.\d)/);
          const doc = await PDFLib.PDFDocument.load(rawBytes, { ignoreEncryption: false });
          const pdf = await pdfjsLib.getDocument({ data: SAFE_DATA(rawBytes) }).promise;
          const pages = doc.getPages();

          if (id === 'pdf-to-html') {
            let sections = [];
            for (let p = 1; p <= pdf.numPages; p++) {
              const tc = await (await pdf.getPage(p)).getTextContent();
              sections.push(`<section><h2>Page ${p}</h2><p>${esc(tc.items.map(x => x.str).join(' '))}</p></section>`);
            }
            const htmlDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(base)}</title><style>body{font-family:sans-serif;max-width:780px;margin:40px auto;line-height:1.6}</style></head><body><h1>${esc(base)}</h1>${sections.join('\n')}</body></html>`;
            outEl.innerHTML = `<div class="boxy-card p-4 bg-white text-black max-h-64 overflow-auto text-xs space-y-2">${sections.join('')}</div>`;
            setLastResult(new Blob([htmlDoc], { type: 'text/html' }), `${base}.html`, outEl.appendChild(document.createElement('div')));
            return;
          }

          let reportRows = [];
          let extraHtml = '';
          if (id === 'pdf-word-counter') {
            let totalWords = 0, totalChars = 0;
            for (let p = 1; p <= pdf.numPages; p++) {
              const txt = (await (await pdf.getPage(p)).getTextContent()).items.map(x => x.str).join(' ').trim();
              const wc = txt ? txt.split(/\s+/).length : 0;
              totalWords += wc; totalChars += txt.length;
              reportRows.push([`Page ${p}`, `${wc} words`, `${txt.length} chars`]);
            }
            reportRows.unshift(['TOTAL SUMMARY', `${totalWords} words (~${Math.max(1, Math.ceil(totalWords / 220))} min read)`, `${totalChars} chars`]);
          } else if (id === 'pdf-page-counter' || id === 'pdf-page-dimensions') {
            pages.forEach((pg, i) => {
              const { width, height } = pg.getSize();
              const rot = pg.getRotation().angle;
              reportRows.push([`Page ${i + 1}`, classifyPaper(width, height), `${width.toFixed(1)}×${height.toFixed(1)}pt (${(width/72).toFixed(2)}×${(height/72).toFixed(2)}in) rot:${rot}°`]);
            });
          } else if (id === 'pdf-fonts') {
            const fontMap = new Map();
            doc.context.enumerateIndirectObjects().forEach(([, obj]) => {
              if (obj && typeof obj.get === 'function') {
                const t = obj.get(PDFLib.PDFName.of('Type'))?.toString?.();
                const bf = obj.get(PDFLib.PDFName.of('BaseFont'))?.toString?.()?.replace(/^\//, '');
                const sub = obj.get(PDFLib.PDFName.of('Subtype'))?.toString?.()?.replace(/^\//, '') || 'Font';
                if (t === '/Font' || bf) {
                  if (bf) fontMap.set(bf, sub);
                }
              }
            });
            for (const m of fullSample.matchAll(/\/BaseFont\s*\/([^\s\/<>\[\]()]+)/g)) {
              if (!fontMap.has(m[1])) fontMap.set(m[1], 'Stream Dict');
            }
            reportRows = Array.from(fontMap.entries()).map(([f, sub], idx) => [`Font #${idx + 1}`, f, f.includes('+') ? `${sub} (Embedded Subset)` : sub]);
            if (!reportRows.length) reportRows.push(['Fonts', 'No /Font dictionaries in PDF', 'Vector outlines or raster images']);
          } else if (id === 'pdf-attachments') {
            const attachments = (typeof pdf.getAttachments === 'function') ? (await pdf.getAttachments()) : null;
            const entries = attachments ? Object.entries(attachments) : [];
            if (entries.length) {
              entries.forEach(([fname, info]) => {
                const sizeB = info?.content?.length || 0;
                reportRows.push([fname, `${sizeB.toLocaleString()} bytes`, info?.description || 'Embedded File']);
              });
              extraHtml = `<div class="mb-3 flex flex-wrap gap-2">${entries.map(([fname, info], idx) => `<button type="button" data-att-idx="${idx}" class="kit-att-dl btn-boxy px-3 py-1.5 bg-brand-cyan text-black text-xs font-black">Download ${esc(fname)}</button>`).join('')}</div>`;
              outEl._attEntries = entries;
            } else {
              const hasNames = Boolean(doc.catalog.Names?.()?.lookup?.(PDFLib.PDFName.of('EmbeddedFiles')));
              reportRows.push(['EmbeddedFiles Catalog', hasNames ? 'Name tree present (0 blobs)' : 'None present', `Scanned ${pages.length} pages`]);
            }
          } else if (id === 'pdf-color-space') {
            const found = new Set();
            ['DeviceRGB', 'DeviceCMYK', 'DeviceGray', 'ICCBased', 'CalRGB'].forEach(s => { if (fullSample.includes('/' + s)) found.add(s); });
            doc.context.enumerateIndirectObjects().forEach(([, obj]) => {
              if (obj && typeof obj.get === 'function') {
                const cs = obj.get(PDFLib.PDFName.of('ColorSpace'))?.toString?.();
                if (cs) found.add(cs.replace(/^\//, ''));
              }
            });
            reportRows.push(['Detected Color Spaces', Array.from(found).join(', ') || 'Default DeviceRGB/Gray', `${pages.length} page(s) inspected`]);
          } else if (id === 'pdf-signature-verify') {
            const sigs = [];
            doc.context.enumerateIndirectObjects().forEach(([, obj]) => {
              if (obj && typeof obj.get === 'function') {
                const ft = obj.get(PDFLib.PDFName.of('FT'))?.toString?.();
                const t = obj.get(PDFLib.PDFName.of('Type'))?.toString?.();
                const hasBr = Boolean(obj.get(PDFLib.PDFName.of('ByteRange')));
                if (ft === '/Sig' || t === '/Sig' || hasBr) {
                  const signer = obj.get(PDFLib.PDFName.of('Name'))?.toString?.() || obj.get(PDFLib.PDFName.of('T'))?.toString?.() || 'Signer';
                  const reason = obj.get(PDFLib.PDFName.of('Reason'))?.toString?.() || 'Digital Signature';
                  const mDate = obj.get(PDFLib.PDFName.of('M'))?.toString?.() || '';
                  sigs.push([signer.replace(/[()]/g, ''), reason.replace(/[()]/g, ''), mDate.replace(/[()]/g, '') || (hasBr ? 'Valid /ByteRange dict' : 'Field dict')]);
                }
              }
            });
            if (sigs.length) {
              reportRows = sigs;
            } else {
              const rawBr = fullSample.includes('/ByteRange') || fullSample.includes('/FT/Sig');
              reportRows.push(['Digital Signatures (/FT/Sig)', rawBr ? 'Signature Field Detected' : 'No Cryptographic /Sig Found', `Inspected ${rawBytes.length.toLocaleString()} bytes`]);
            }
          } else if (id === 'pdf-size-analyzer') {
            let streamBytes = 0, streamCount = 0, imgObjs = 0, fontObjs = 0;
            doc.context.enumerateIndirectObjects().forEach(([, obj]) => {
              if (obj && typeof obj.getContentsSize === 'function') {
                streamCount++;
                streamBytes += obj.getContentsSize();
              }
              const dict = obj?.dict || obj;
              if (dict && typeof dict.get === 'function') {
                const sub = dict.get(PDFLib.PDFName.of('Subtype'))?.toString?.();
                const tp = dict.get(PDFLib.PDFName.of('Type'))?.toString?.();
                if (sub === '/Image') imgObjs++;
                if (tp === '/Font') fontObjs++;
              }
            });
            const overhead = Math.max(0, rawBytes.length - streamBytes);
            const streamPct = rawBytes.length ? Math.min(100, Math.round((streamBytes / rawBytes.length) * 100)) : 0;
            reportRows = [
              ['Total File Size', `${rawBytes.length.toLocaleString()} bytes`, `${Math.round(rawBytes.length / Math.max(1, pages.length)).toLocaleString()} B/page avg`],
              ['Stream Content Payloads', `${streamBytes.toLocaleString()} bytes (${streamPct}%)`, `${streamCount} stream(s)`],
              ['XRef, Catalog & Object Overhead', `${overhead.toLocaleString()} bytes (${100 - streamPct}%)`, `${pages.length} page(s)`],
              ['Embedded Objects', `${imgObjs} Image XObject(s)`, `${fontObjs} Font Dictionary(s)`]
            ];
            extraHtml = `<div class="mb-3"><div class="text-[11px] font-mono mb-1">Stream vs Structure Footprint</div><div class="w-full h-3 rounded-full overflow-hidden border border-black flex"><div style="width:${streamPct}%;background:#a3e635"></div><div style="width:${100 - streamPct}%;background:#06b6d4"></div></div></div>`;
          } else {
            const objCount = doc.context.enumerateIndirectObjects().length;
            reportRows = [
              ['PDF Header Version', verMatch ? `PDF ${verMatch[1]}` : '1.7', 'Spec Header'],
              ['Page Count', String(pages.length), pages.length ? classifyPaper(pages[0].getSize().width, pages[0].getSize().height) : 'Unknown'],
              ['Indirect Objects (Decompressed)', String(objCount), `${rawBytes.length.toLocaleString()} bytes`],
              ['Linearized (Fast Web)', headerText.includes('/Linearized') ? 'Yes' : 'No', 'Stream Flag'],
              ['Tagged PDF (/MarkInfo)', fullSample.includes('/MarkInfo') ? 'Yes' : 'No', 'Accessibility'],
              ['Producer', doc.getProducer() || 'Unknown', doc.getCreator() || 'Unknown']
            ];
          }

          const htmlTable = `<div class="boxy-card p-4 overflow-auto" style="background:var(--card-bg)">${extraHtml}<table class="w-full text-left text-xs font-mono"><tbody>${reportRows.map(r => `<tr class="border-b border-black/20"><td class="py-2 pr-3 font-black">${esc(r[0])}</td><td class="py-2 pr-3">${esc(r[1])}</td><td class="py-2 opacity-75">${esc(r[2] || '')}</td></tr>`).join('')}</tbody></table></div>`;
          outEl.innerHTML = htmlTable;
          outEl.querySelectorAll('.kit-att-dl').forEach(btn => {
            btn.onclick = () => {
              const idx = parseInt(btn.dataset.attIdx || '-1', 10);
              const entry = outEl._attEntries?.[idx];
              if (!entry) return;
              const [fname, info] = entry;
              const b = new Blob([info.content], { type: 'application/octet-stream' });
              const url = URL.createObjectURL(b);
              const a = document.createElement('a');
              a.href = url;
              a.download = fname || `attachment_${idx + 1}`;
              document.body.appendChild(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 1500);
            };
          });
          const jsonReport = JSON.stringify({ file: files[0].name, tool: id, metrics: reportRows }, null, 2);
          setLastResult(new Blob([jsonReport], { type: 'application/json' }), `${base}_${id}_report.json`, outEl.appendChild(document.createElement('div')));
        } else {
          throw new Error(`Extended PDF Pro handler not registered for "${id}".`);
        }
      }
    });
  }

  window.KitPdfProEngine = { mount: mountPdfProTool };
})();
