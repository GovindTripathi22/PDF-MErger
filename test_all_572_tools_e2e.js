const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

(async () => {
  console.log('==================================================================');
  console.log('🧪 E2E AUDIT: TESTING ALL 572+ TOOLS + ALIASES + THEMES IN CHROME');
  console.log('==================================================================\n');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });

  const page = await browser.newPage();
  const consoleErrors = [];
  const pageErrors = [];

  page.on('console', msg => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('favicon') && !txt.includes('cdn.tailwindcss.com')) consoleErrors.push(txt);
    }
  });
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle2', timeout: 30000 });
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
    // A. 2-page Sample PDF
    const pdoc = await PDFLib.PDFDocument.create();
    const p1 = pdoc.addPage([595, 842]); p1.drawText('PDFZen Page 1 Sample Text Hello World', { x: 50, y: 760, size: 18 });
    const p2 = pdoc.addPage([595, 842]); p2.drawText('PDFZen Page 2 Confidential Report', { x: 50, y: 760, size: 18 });
    window.__TEST_PDF = await pdoc.save();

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

    // F. Short WebM Video Blob via Canvas stream (if supported)
    try {
      const stream = c.captureStream(10);
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      const p = new Promise(res => { rec.onstop = () => res(); });
      rec.start();
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 10, 10);
      await new Promise(res => setTimeout(res, 120));
      rec.stop();
      await p;
      window.__TEST_WEBM = new Uint8Array(await new Blob(chunks, { type: 'video/webm' }).arrayBuffer());
    } catch (e) {
      window.__TEST_WEBM = window.__TEST_PNG;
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
  const failed = [];
  let passedCount = 0;

  for (let idx = 0; idx < extList.length; idx++) {
    const t = extList[idx];
    const res = await page.evaluate(async (tool) => {
      try {
        window.processedBlob = null;
        window.processedFilename = '';
        window.router.navigate(tool.id, false);
        const kitView = document.getElementById('view-kit-tool');
        if (!kitView || kitView.classList.contains('hidden')) {
          return { ok: false, err: '#view-kit-tool not shown' };
        }
        const title = document.getElementById('kit-tool-title')?.innerText?.trim();
        if (!title) return { ok: false, err: 'Empty tool title' };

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
            await new Promise(r => setTimeout(r, 20));
          }
        }

        if (typeof window.kitExecuteCurrent === 'function') {
          await window.kitExecuteCurrent();
        }
        // Small settle wait for text-transform tools or canvas blobs
        if (tool.id.startsWith('video-') || tool.id === 'mute-video') {
          await new Promise(r => setTimeout(r, 80));
        } else {
          await new Promise(r => setTimeout(r, 15));
        }

        const outTxt = document.getElementById('kit-out')?.value || '';
        const outArea = document.getElementById('kit-output-area')?.innerText || '';
        const errInArea = document.querySelector('#kit-output-area .text-red-400')?.innerText;
        if (errInArea) return { ok: false, err: `UI Error: ${errInArea}` };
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
    }, t);

    if (res.ok) {
      passedCount++;
    } else {
      failed.push({ id: t.id, category: t.category, err: res.err });
      console.log(`  ❌ [${t.category}/${t.id}] FAILED: ${res.err}`);
    }
    if ((idx + 1) % 50 === 0 || idx === extList.length - 1) {
      console.log(`Progress: ${idx + 1}/${extList.length} extended tools checked (${passedCount} passed, ${failed.length} failed)`);
    }
  }

  // 5. Verify all 23 Jellykit PDF Aliases resolve cleanly to core #view-tool workspaces
  let aliasOk = 0;
  for (const aKey of aliasKeys) {
    const ok = await page.evaluate((k) => {
      window.router.navigate(k, false);
      return !document.getElementById('view-tool').classList.contains('hidden');
    }, aKey);
    if (ok) aliasOk++;
    else failed.push({ id: aKey, category: 'alias', err: 'Alias failed to open #view-tool' });
  }
  console.log(`\nJellykit PDF Alias Resolution: ${aliasOk}/${aliasKeys.length} OK`);

  console.log('\n==================================================================');
  console.log(`SUMMARY:`);
  console.log(`  Extended Tools Passed : ${passedCount}/${extList.length}`);
  console.log(`  PDF Aliases Passed    : ${aliasOk}/${aliasKeys.length}`);
  console.log(`  Console Errors        : ${consoleErrors.length}`);
  console.log(`  Page Exceptions       : ${pageErrors.length}`);
  if (consoleErrors.length) console.log('  Sample console errors:', consoleErrors.slice(0, 5));
  if (pageErrors.length) console.log('  Sample page errors:', pageErrors.slice(0, 5));
  console.log('==================================================================');

  await browser.close();
  process.exit(failed.length === 0 && consoleErrors.length === 0 && pageErrors.length === 0 ? 0 : 1);
})();
