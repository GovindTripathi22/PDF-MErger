const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = process.env.CHROME_PATH || [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].find(p => fs.existsSync(p)) || undefined;
const BASE_URL = process.env.PDFZEN_TEST_URL || 'http://127.0.0.1:3000';

(async () => {
  console.log('==================================================================');
  console.log('🧪 E2E AUDIT: TESTING ALL 572+ TOOLS + ALIASES + THEMES IN CHROME');
  console.log('==================================================================\n');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });

  const page = await browser.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  let dialogMode = 'accept';
  const dialogsSeen = [];

  page.on('dialog', async d => {
    dialogsSeen.push({ type: d.type(), message: d.message(), mode: dialogMode });
    if (dialogMode === 'dismiss') await d.dismiss();
    else await d.accept();
  });

  page.on('console', msg => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('favicon') && !txt.includes('cdn.tailwindcss.com')) consoleErrors.push(txt);
    }
  });
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto(BASE_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await page.waitForSelector('#tools-grid');

  // 1. Test All 5 Themes (Nothing × Colorful, Nothing Dark, Nothing Light, Boxy Dark, Boxy Light)
  const themeResults = await page.evaluate(() => {
    const res = [];
    for (const th of (window.PDFZEN_THEMES || [])) {
      window.applyTheme(th.id);
      const attr = document.documentElement.getAttribute('data-theme');
      const hasClass = document.documentElement.classList.contains(th.mode);
      res.push({ id: th.id, attr, hasClass, bg: getComputedStyle(document.body).backgroundColor });
    }
    window.applyTheme('nothing-colorful');
    return res;
  });
  console.log('Theme Switcher Verification:', themeResults.map(r => `${r.id} (${r.attr}, ${r.hasClass ? 'OK' : 'FAIL'})`).join(' | '));
  if (themeResults.length !== 5 || themeResults.some(r => r.attr !== r.id || !r.hasClass)) {
    throw new Error('Theme verification failed!');
  }

  // 2. Synthesize shared test binary assets in browser memory once
  await page.evaluate(async () => {
    // A. 2-page Sample PDF (page 1 has text, page 2 is blank, plus an AcroForm field & Watermark annotation for specialized tools)
    const pdoc = await PDFLib.PDFDocument.create();
    const p1 = pdoc.addPage([595, 842]); p1.drawText('PDFZen Page 1 Sample Text Hello World', { x: 50, y: 760, size: 18 });
    const p2 = pdoc.addPage([595, 842]); p2.drawText('PDFZen Page 2 Confidential Report', { x: 50, y: 760, size: 18 });
    window.__TEST_PDF = await pdoc.save();

    // A2. PDF with a truly blank page (for pdf-delete-blank)
    const blankDoc = await PDFLib.PDFDocument.create();
    blankDoc.addPage([595, 842]).drawText('Keep this page', { x: 50, y: 760, size: 18 });
    blankDoc.addPage([595, 842]);
    window.__TEST_BLANK_PDF = await blankDoc.save();

    // A3. PDF with an interactive AcroForm field (for pdf-flatten)
    const formDoc = await PDFLib.PDFDocument.create();
    const fp = formDoc.addPage([595, 842]);
    const form = formDoc.getForm();
    const tf = form.createTextField('sample_name');
    tf.setText('PDFZen');
    tf.addToPage(fp, { x: 50, y: 700, width: 200, height: 30 });
    window.__TEST_FORM_PDF = await formDoc.save();

    // A4. PDF with a /Watermark annotation (for pdf-watermark-remover)
    const wmDoc = await PDFLib.PDFDocument.create();
    const wp = wmDoc.addPage([595, 842]);
    wp.drawText('Document with watermark annotation', { x: 50, y: 760, size: 16 });
    const wmAnnot = wmDoc.context.obj({
      Type: PDFLib.PDFName.of('Annot'),
      Subtype: PDFLib.PDFName.of('Watermark'),
      Rect: [50, 700, 250, 740]
    });
    const wmRef = wmDoc.context.register(wmAnnot);
    wp.node.set(PDFLib.PDFName.of('Annots'), wmDoc.context.obj([wmRef]));
    window.__TEST_WM_PDF = await wmDoc.save();

    // B. Sample 120x90 PNG & GIF
    const c = document.createElement('canvas'); c.width = 120; c.height = 90;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#00cc44'; ctx.fillRect(0, 0, 120, 90);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(20, 20, 80, 50);
    ctx.fillStyle = '#D71921'; ctx.fillText('TEST', 40, 50);
    const pngBlob = await new Promise(r => c.toBlob(r, 'image/png'));
    window.__TEST_PNG = new Uint8Array(await pngBlob.arrayBuffer());
    const gifBlob = window.KitMediaCodecs.encodeAnimatedGif([c, c], 150);
    window.__TEST_GIF = new Uint8Array(await gifBlob.arrayBuffer());

    // C. Sample ZIP (with docx/pptx/xlsx markers)
    const zip = new JSZip();
    zip.file('word/document.xml', '<w:document><w:body><w:p><w:r><w:t>Hello Word Document</w:t></w:r></w:p></w:body></w:document>');
    zip.file('ppt/slides/slide1.xml', '<p:sld><a:t>Slide 1 Title</a:t><a:t>Bullet content</a:t></p:sld>');
    zip.file('xl/sharedStrings.xml', '<sst><si><t>Cell Value</t></si></sst>');
    window.__TEST_OFFICE_ZIP = new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));

    // D. Sample 0.3s Stereo WAV
    const sr = 22050, n = Math.round(sr * 0.3);
    const l = new Float32Array(n), r = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = Math.sin(2 * Math.PI * 440 * (i / sr)) * 0.5; l[i] = v; r[i] = v; }
    const wavBlob = window.KitMediaCodecs.audioBufferToWavBlob([l, r], sr, 16);
    window.__TEST_WAV = new Uint8Array(await wavBlob.arrayBuffer());

    // E. Encrypted Test File (.enc)
    window.__TEST_ENC = await window.KitCrypto.aesEncryptBytes(new TextEncoder().encode('Secret Data'), 'PDFZenSecret2026');

    // F. Short WebM Video Blob via Canvas stream (~1.0s so video-to-gif's 0.5-10s guard passes reliably, plus <0.5s clip for negative check)
    try {
      const recordWebm = async (frames, delayMs) => {
        const stream = c.captureStream(10);
        const rec = new MediaRecorder(stream);
        const chunks = [];
        rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        const p = new Promise(res => { rec.onstop = () => res(); });
        rec.start();
        for (let i = 0; i < frames; i++) {
          ctx.fillStyle = i % 2 ? '#00cc44' : '#D71921';
          ctx.fillRect(0, 0, 120, 90);
          await new Promise(res => setTimeout(res, delayMs));
        }
        rec.stop();
        await p;
        stream.getTracks().forEach(tr => tr.stop());
        return new Uint8Array(await new Blob(chunks, { type: 'video/webm' }).arrayBuffer());
      };
      window.__TEST_WEBM = await recordWebm(11, 95);
      window.__TEST_SHORT_WEBM = await recordWebm(2, 80);
    } catch (e) {
      window.__TEST_WEBM = null;
      window.__TEST_SHORT_WEBM = null;
      window.__TEST_WEBM_ERR = String(e?.message || e);
    }
  });

  // 3. Collect all extended tools + aliases
  const extList = await page.evaluate(() => window.KIT_REGISTRY.map(t => ({ id: t.id, name: t.name, category: t.category, engine: t.engine })));
  const aliasKeys = await page.evaluate(() => Object.keys(window.TOOL_ALIASES || {}));
  console.log(`\nDiscovered ${extList.length} extended tools + 27 core tools (${extList.length + 27} total) + ${aliasKeys.length} aliases.\n`);

  // Verify DOM Card Hydration Count
  const domCardCount = await page.evaluate(() => document.querySelectorAll('#tools-grid > .tool-item-card').length);
  console.log(`DOM #tools-grid rendered card count: ${domCardCount}`);
  if (domCardCount !== extList.length + 27) {
    throw new Error(`Expected ${extList.length + 27} DOM cards in #tools-grid, found ${domCardCount}`);
  }

  // Test Search Modal across new categories
  await page.evaluate(() => { window.openSearchModal(); window.filterToolsInModal('binaural'); });
  const searchCount = await page.evaluate(() => document.querySelectorAll('#search-results .search-result-item').length);
  console.log(`Command Palette search "binaural" returned: ${searchCount} result(s)`);
  if (searchCount === 0) throw new Error('Search modal did not find extended tool binaural-beats');
  await page.evaluate(() => window.closeSearchModal());

  // 4. Test EVERY SINGLE ONE of the 545 extended tools sequentially in chunks
  const holdsSet = new Set(await page.evaluate(() => Array.isArray(window.PDFZEN_HOLDS) ? window.PDFZEN_HOLDS : []));
  const failed = [];
  let passedCount = 0;
  let heldCount = 0;
  let hwPendingCount = 0;

  for (let idx = 0; idx < extList.length; idx++) {
    const t = extList[idx];
    const isHeld = holdsSet.has(t.id);
    const res = await page.evaluate(async (tool, expectHold) => {
      try {
        window.processedBlob = null;
        window.processedFilename = '';
        window.kitExecuteCurrent = null;
        window.router.navigate(tool.id, false);
        const kitView = document.getElementById('view-kit-tool');
        if (!kitView || kitView.classList.contains('hidden')) {
          return { ok: false, err: '#view-kit-tool not shown' };
        }
        const title = document.getElementById('kit-tool-title')?.innerText?.trim();
        if (!title) return { ok: false, err: 'Empty tool title' };

        if (expectHold) {
          const badge = document.getElementById('kit-tool-badge')?.innerText?.trim() || '';
          const stageTxt = document.getElementById('kit-tool-stage')?.innerText || '';
          const hasControls = !!document.querySelector('#kit-tool-stage #kit-file-input, #kit-tool-stage textarea, #kit-tool-stage #kit-run-btn');
          const hasExec = typeof window.kitExecuteCurrent === 'function';
          if (badge !== 'REVIEW HOLD' || !/temporarily unavailable/i.test(title) || !stageTxt.includes(tool.id) || hasControls || hasExec) {
            return { ok: false, err: `Hold bypassed or malformed (badge=${badge}, title=${title}, hasControls=${hasControls}, hasExec=${hasExec})` };
          }
          return { ok: true, held: true, size: 0 };
        }

        const fileInput = document.getElementById('kit-file-input');
        if (fileInput) {
          // Prepare matching File(s) for file-based tools
          let f1, f2 = null;
          if (tool.id === 'docx-to-pdf') {
            f1 = new File([window.__TEST_OFFICE_ZIP], 'sample.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
          } else if (tool.id === 'pptx-to-pdf') {
            f1 = new File([window.__TEST_OFFICE_ZIP], 'slides.pptx', { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
          } else if (tool.id === 'xlsx-to-pdf') {
            f1 = new File([window.__TEST_OFFICE_ZIP], 'sheet.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
          } else if (tool.id === 'pdf-interleave') {
            f1 = new File([window.__TEST_PDF], 'front.pdf', { type: 'application/pdf' });
            f2 = new File([window.__TEST_PDF], 'back.pdf', { type: 'application/pdf' });
          } else if (tool.id === 'pdf-delete-blank') {
            f1 = new File([window.__TEST_BLANK_PDF], 'with_blank.pdf', { type: 'application/pdf' });
          } else if (tool.id === 'pdf-flatten') {
            f1 = new File([window.__TEST_FORM_PDF], 'with_form.pdf', { type: 'application/pdf' });
          } else if (tool.id === 'pdf-watermark-remover') {
            f1 = new File([window.__TEST_WM_PDF], 'with_watermark.pdf', { type: 'application/pdf' });
          } else if (tool.category === 'pdf') {
            f1 = new File([window.__TEST_PDF], 'doc.pdf', { type: 'application/pdf' });
          } else if (tool.id === 'decrypt-file') {
            f1 = new File([window.__TEST_ENC], 'secret.txt.enc', { type: 'application/octet-stream' });
          } else if (tool.id === 'gif-frames') {
            f1 = new File([window.__TEST_GIF], 'anim.gif', { type: 'image/gif' });
          } else if (tool.id === 'zip-tool' || tool.id === 'zip-browser') {
            f1 = new File([window.__TEST_OFFICE_ZIP], 'bundle.zip', { type: 'application/zip' });
          } else if (tool.category === 'images' || tool.id === 'batch-images' || tool.id === 'gif-maker-media' || tool.id === 'qr-scanner' || tool.id.startsWith('exif')) {
            f1 = new File([window.__TEST_PNG], 'sample.png', { type: 'image/png' });
            if (tool.id === 'image-compare' || tool.id === 'gif-maker' || tool.id === 'gif-maker-media') {
              f2 = new File([window.__TEST_PNG], 'sample2.png', { type: 'image/png' });
            }
          } else if (tool.id === 'font-inspector') {
            f1 = null; // allowNoFiles supported for preview
          } else if (tool.id.startsWith('video-') || tool.id === 'mute-video') {
            f1 = new File([window.__TEST_WEBM], 'clip.webm', { type: 'video/webm' });
          } else if (tool.category === 'media') {
            f1 = new File([window.__TEST_WAV], 'tone.wav', { type: 'audio/wav' });
            if (tool.id === 'audio-joiner') f2 = new File([window.__TEST_WAV], 'tone2.wav', { type: 'audio/wav' });
          } else if (tool.id === 'duplicate-files' || tool.id === 'file-compare') {
            f1 = new File([window.__TEST_PNG], 'a.bin', { type: 'application/octet-stream' });
            f2 = new File([window.__TEST_PNG], 'b.bin', { type: 'application/octet-stream' });
          } else {
            f1 = new File([window.__TEST_PNG], 'data.png', { type: 'image/png' });
          }

          if (f1) {
            const dt = new DataTransfer();
            dt.items.add(f1);
            if (f2) dt.items.add(f2);
            fileInput.files = dt.files;
            fileInput.dispatchEvent(new Event('change'));
            await new Promise(r => setTimeout(r, 40));
          }
        }

    // Supply realistic inputs for tools that honestly reject empty/unset inputs
        if (tool.id === 'encrypt-file' || tool.id === 'decrypt-file') {
          const pwEl = document.getElementById('k-sec-pw');
          if (pwEl) pwEl.value = 'PDFZenSecret2026';
        } else if (tool.id === 'image-watermark-remover') {
          await new Promise(r => setTimeout(r, 120));
          const wmCanvas = document.getElementById('k-wm-c');
          if (wmCanvas) {
            const rect = wmCanvas.getBoundingClientRect();
            const ev = (t, dx, dy) => new MouseEvent(t, { bubbles: true, clientX: rect.left + dx, clientY: rect.top + dy });
            wmCanvas.dispatchEvent(ev('mousedown', 25, 25));
            wmCanvas.dispatchEvent(ev('mousemove', 55, 45));
            window.dispatchEvent(ev('mouseup', 55, 45));
          }
        } else if (tool.id === 'jwt-decoder') {
          const inA = document.getElementById('kit-in-a');
          const inB = document.getElementById('kit-in-b');
          if (inA && inB) {
            inB.value = 'pdfzen-test-secret';
            inA.value = await window.KitCrypto.signJwt({ sub: '123', name: 'PDFZen' }, 'pdfzen-test-secret', 'HS256');
          }
        } else if (tool.id === 'jwt-generator') {
          const inA = document.getElementById('kit-in-a');
          const inB = document.getElementById('kit-in-b');
          if (inA) inA.value = '{"sub":"123","name":"PDFZen"}';
          if (inB) inB.value = 'pdfzen-test-secret';
        } else if (tool.id === 'encrypt-text') {
          const inA = document.getElementById('kit-in-a');
          const inB = document.getElementById('kit-in-b');
          if (inA) inA.value = 'Confidential PDFZen payload';
          if (inB) inB.value = 'PDFZenSecret2026';
        } else if (tool.id === 'decrypt-text') {
          const inA = document.getElementById('kit-in-a');
          const inB = document.getElementById('kit-in-b');
          if (inA && inB) {
            inA.value = await window.KitCrypto.aesEncryptText('Confidential PDFZen payload', 'PDFZenSecret2026');
            inB.value = 'PDFZenSecret2026';
          }
        } else if (tool.id === 'totp-generator') {
          const inA = document.getElementById('kit-in-a');
          const inB = document.getElementById('kit-in-b');
          if (inA) inA.value = 'JBSWY3DPEHPK3PXP';
          if (inB) inB.value = 'user@pdfzen.org';
        }

        // Hardware capture studios cannot record in headless Chrome without real devices; count separately as HARDWARE_PENDING
        if (['screen-recorder', 'webcam-recorder', 'voice-recorder', 'webcam-photo'].includes(tool.id)) {
          const previewEl = document.getElementById('k-rec-prev');
          const hasStudioUi = !!previewEl && /studio/i.test(document.getElementById('kit-tool-stage').textContent || '');
          return hasStudioUi ? { ok: true, hardwarePending: true, size: 1 } : { ok: false, err: 'Capture studio UI did not mount' };
        }

        if (typeof window.kitExecuteCurrent === 'function') {
          await window.kitExecuteCurrent();
        }
        // Wait for text-transform tools or canvas blobs; also include actual error detail if failed
        if (tool.id.startsWith('video-') || tool.id === 'mute-video') {
          await new Promise(r => setTimeout(r, 80));
        } else {
          await new Promise(r => setTimeout(r, 15));
        }

        const outTxt = document.getElementById('kit-out')?.value || '';
        const outArea = document.getElementById('kit-output-area')?.innerText || '';
        const errInArea = document.querySelector('#kit-output-area .text-red-400')?.innerText;
        if (errInArea) return { ok: false, err: `UI Error: ${outArea.replace(/\s+/g, ' ').slice(0, 180)}` };
        if (outTxt.startsWith('Error:')) return { ok: false, err: outTxt };

        const hasBlob = window.processedBlob instanceof Blob && window.processedBlob.size > 0;
        const hasText = outTxt.trim().length > 0 || outArea.trim().length > 0;
        if (!hasBlob && !hasText) {
          return { ok: false, err: 'Produced neither output Blob nor output text' };
        }
        return { ok: true, size: hasBlob ? window.processedBlob.size : outTxt.length };
      } catch (e) {
        return { ok: false, err: e.message || String(e) };
      }
    }, t, isHeld);

    if (res.ok) {
      if (res.held) heldCount++;
      else if (res.hardwarePending) hwPendingCount++;
      else passedCount++;
    } else {
      failed.push({ id: t.id, category: t.category, err: res.err });
      console.log(`  ❌ [${t.category}/${t.id}] FAILED: ${res.err}`);
    }
    if ((idx + 1) % 50 === 0 || idx === extList.length - 1) {
      console.log(`Progress: ${idx + 1}/${extList.length} extended tools checked (${passedCount} active executed, ${hwPendingCount} hardware-pending, ${heldCount} REVIEW HOLD, ${failed.length} failed)`);
    }
  }

  // 5. Verify 23 PDF Route Aliases resolve cleanly (active -> #view-tool, held -> REVIEW HOLD in #view-kit-tool)
  let aliasOk = 0;
  let aliasHeld = 0;
  const aliasMap = await page.evaluate(() => window.TOOL_ALIASES || {});
  for (const aKey of aliasKeys) {
    const targetId = aliasMap[aKey] || aKey;
    const expectHold = holdsSet.has(targetId);
    const ok = await page.evaluate((k, isHeldAlias, mappedId) => {
      window.router.navigate(k, false);
      if (isHeldAlias) {
        const kitVisible = !document.getElementById('view-kit-tool')?.classList.contains('hidden');
        const toolHidden = document.getElementById('view-tool')?.classList.contains('hidden');
        const badge = document.getElementById('kit-tool-badge')?.innerText?.trim() || '';
        const stageTxt = document.getElementById('kit-tool-stage')?.innerText || '';
        return kitVisible && toolHidden && badge === 'REVIEW HOLD' && stageTxt.includes(mappedId);
      }
      return !document.getElementById('view-tool')?.classList.contains('hidden');
    }, aKey, expectHold, targetId);
    if (ok) {
      aliasOk++;
      if (expectHold) aliasHeld++;
    } else {
      failed.push({ id: aKey, category: 'alias', err: expectHold ? 'Held alias failed to show REVIEW HOLD' : 'Alias failed to open #view-tool' });
    }
  }
  console.log(`\nPDF Route Alias Resolution: ${aliasOk}/${aliasKeys.length} OK (${aliasHeld} REVIEW HOLD gated)`);

  // 6. Verify Intentional Honest Rejections across Buckets A, B, C (no fake fallbacks)
  const deleteBlankConfirmSeen = dialogsSeen.some(d => d.type === 'confirm' && /Review potential blank pages/i.test(d.message));
  const negativeCases = [
    { id: 'image-watermark-remover', label: 'no brush strokes', file: 'png', expect: /Paint over the watermark area/i },
    { id: 'pdf-watermark-remover', label: 'no /Watermark annot', file: 'pdf', expect: /No Watermark annotations found/i },
    { id: 'pdf-delete-blank', label: 'no blank pages', file: 'pdf', expect: /No blank pages found/i },
    { id: 'pdf-delete-blank', label: 'confirm dismissed', file: 'blank-pdf', dismissDialog: true, expect: /Removal cancelled/i },
    { id: 'pdf-flatten', label: 'no AcroForm fields', file: 'pdf', expect: /No interactive form fields found/i },
    { id: 'encrypt-file', label: 'empty password', file: 'png', pw: '', expect: /Password required/i },
    { id: 'decrypt-file', label: 'empty password', file: 'enc', pw: '', expect: /Password required/i },
    { id: 'decrypt-file', label: 'wrong password', file: 'enc', pw: 'WrongPassword!', expect: /./ },
    { id: 'video-to-gif', label: 'clip shorter than 0.5s / non-video', file: 'short-webm', expect: /0\.5 to 10 seconds|finite, seekable video|Could not decode/i },
    { id: 'jwt-decoder', label: 'empty JWT', expect: /Invalid JWT format/i },
    { id: 'jwt-generator', label: 'empty payload', expect: /Enter a JSON payload/i },
    { id: 'encrypt-text', label: 'empty text/password', expect: /Enter both text and a password/i },
    { id: 'decrypt-text', label: 'empty text/password', expect: /Enter both text and a password/i },
    { id: 'totp-generator', label: 'empty Base32 secret', expect: /Base32 secret of at least 16/i },
    { id: 'webcam-photo', label: 'no live camera preview', studio: true, expect: /Camera preview is not ready yet/i },
    { id: 'screen-recorder', label: 'missing display hardware', studioMock: 'getDisplayMedia', expect: /Capture failed:.*not found/i },
    { id: 'webcam-recorder', label: 'missing camera/mic hardware', studioMock: 'getUserMedia', expect: /Capture failed:.*not found/i },
    { id: 'voice-recorder', label: 'missing microphone hardware', studioMock: 'getUserMedia', expect: /Capture failed:.*not found/i }
  ];

  let negOk = 0;
  for (const nc of negativeCases) {
    dialogMode = nc.dismissDialog ? 'dismiss' : 'accept';
    const r = await page.evaluate(async (c) => {
      window.processedBlob = null;
      window.processedFilename = '';
      window.kitExecuteCurrent = null;
      window.router.navigate(c.id, false);
      await new Promise(res => setTimeout(res, 25));

      const fi = document.getElementById('kit-file-input');
      if (fi && c.file) {
        let f = null;
        if (c.file === 'png') f = new File([window.__TEST_PNG], 'sample.png', { type: 'image/png' });
        else if (c.file === 'pdf') f = new File([window.__TEST_PDF], 'doc.pdf', { type: 'application/pdf' });
        else if (c.file === 'blank-pdf') f = new File([window.__TEST_BLANK_PDF], 'with_blank.pdf', { type: 'application/pdf' });
        else if (c.file === 'enc') f = new File([window.__TEST_ENC], 'secret.txt.enc', { type: 'application/octet-stream' });
        else if (c.file === 'short-webm') f = new File([window.__TEST_SHORT_WEBM], 'short.webm', { type: 'video/webm' });
        if (f) {
          const dt = new DataTransfer();
          dt.items.add(f);
          fi.files = dt.files;
          fi.dispatchEvent(new Event('change'));
          await new Promise(res => setTimeout(res, 60));
        }
      }

      if (typeof c.pw === 'string') {
        const pwEl = document.getElementById('k-sec-pw');
        if (pwEl) pwEl.value = c.pw;
      }

      if (c.studioMock) {
        const md = navigator.mediaDevices || {};
        const hadMd = !!navigator.mediaDevices;
        const origFn = md[c.studioMock];
        const fakeFail = async () => { throw new DOMException('Requested device not found', 'NotFoundError'); };
        try {
          if (!hadMd) Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { [c.studioMock]: fakeFail } });
          else md[c.studioMock] = fakeFail;
          document.getElementById('k-rec-go')?.click();
          await new Promise(res => setTimeout(res, 60));
        } finally {
          if (!hadMd) delete navigator.mediaDevices;
          else md[c.studioMock] = origFn;
        }
        return {
          err: document.querySelector('#k-rec-out .text-red-400')?.innerText?.trim() || '',
          hasBlob: window.processedBlob instanceof Blob && window.processedBlob.size > 0
        };
      }

      if (c.studio) {
        if (typeof window.kitExecuteCurrent === 'function') await window.kitExecuteCurrent();
        await new Promise(res => setTimeout(res, 40));
        return {
          err: document.querySelector('#k-rec-out .text-red-400')?.innerText?.trim() || '',
          hasBlob: window.processedBlob instanceof Blob && window.processedBlob.size > 0
        };
      }

      if (typeof window.kitExecuteCurrent === 'function') await window.kitExecuteCurrent();
      await new Promise(res => setTimeout(res, 60));
      const errArea = document.querySelector('#kit-output-area .text-red-400')?.innerText?.trim() || '';
      const outErr = document.getElementById('kit-out')?.value?.trim() || '';
      const areaTxt = document.getElementById('kit-output-area')?.innerText?.replace(/\s+/g, ' ').trim() || '';
      return {
        err: errArea ? areaTxt : outErr,
        hasBlob: window.processedBlob instanceof Blob && window.processedBlob.size > 0
      };
    }, { id: nc.id, file: nc.file, pw: nc.pw, studio: nc.studio, studioMock: nc.studioMock });

    if (!r.hasBlob && nc.expect.test(r.err)) {
      negOk++;
    } else {
      failed.push({ id: `${nc.id} [negative: ${nc.label}]`, category: 'negative-check', err: `hasBlob=${r.hasBlob}, err=${JSON.stringify(r.err.slice(0, 160))}` });
      console.log(`  ❌ [negative/${nc.id}] (${nc.label}) FAILED: hasBlob=${r.hasBlob}, err=${r.err.slice(0, 160)}`);
    }
  }
  dialogMode = 'accept';
  if (!deleteBlankConfirmSeen) {
    failed.push({ id: 'pdf-delete-blank [confirm dialog]', category: 'negative-check', err: 'Expected confirm() dialog during positive auto-blank check' });
    console.log('  ❌ [pdf-delete-blank] confirm() dialog was not seen during positive run');
  }
  console.log(`Honest Rejections Verified: ${negOk}/${negativeCases.length} OK (delete-blank confirm seen: ${deleteBlankConfirmSeen ? 'YES' : 'NO'})`);

  console.log('\n==================================================================');
  console.log(`SUMMARY:`);
  console.log(`  Extended Tools Total  : ${passedCount + hwPendingCount + heldCount}/${extList.length} (${passedCount} active executed, ${hwPendingCount} HARDWARE_PENDING, ${heldCount} REVIEW_HOLD, ${failed.length} failed)`);
  console.log(`  PDF Aliases Passed    : ${aliasOk}/${aliasKeys.length} (${aliasHeld} REVIEW HOLD gated)`);
  console.log(`  Honest Rejections     : ${negOk}/${negativeCases.length}`);
  console.log(`  Console Errors        : ${consoleErrors.length}`);
  console.log(`  Page Exceptions       : ${pageErrors.length}`);
  if (consoleErrors.length) console.log('  Sample console errors:', consoleErrors.slice(0, 5));
  if (pageErrors.length) console.log('  Sample page errors:', pageErrors.slice(0, 5));
  console.log('==================================================================');

  await browser.close();
  process.exit(failed.length === 0 && consoleErrors.length === 0 && pageErrors.length === 0 ? 0 : 1);
})();
