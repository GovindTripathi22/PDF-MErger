# Session Handoff

- **Date**: 2026-12-22
- **Git State**: Workspace snapshot `/app/applet` contains no `.git` directory. Sync changes onto an isolated branch (e.g., `feat/pdf-html-and-full-qa`) in the real Git repo before review/merge. Do NOT push to `main` or deploy without explicit owner approval.
- **Completed in this session**:
  - Created `/js/utils/pdf-text-layout.js` (UMD shared PDF/DOCX layout reconstruction helper, `buildStandaloneHtmlDoc`, `estimateCanvasMemory`) and precached it in `sw.js` (`pdfzen-shell-v5`).
  - Fixed `PDF → HTML` (`runUnivPdfToHtml()` with Semantic Text Mode + Visual Page Layout Mode + blank/scanned PDF rejection + XSS escaping), `PDF → TXT`, `PDF → DOCX`, `runPdfToWord()`, `DOCX → HTML`, `MD/Text → HTML`, and `PPTX → HTML`; removed all `fonts.googleapis.com` / `fonts.gstatic.com` links from `index.html` and exported HTML documents.
  - Migrated all 40 dynamic `material-symbols-outlined` spans in `js/core/app-core.js` to inline SVG (`KitIcons.svg`), wired `window.pdfzenOpManager` into `executeCurrentTool()` and `executeUniversalConversion()`, added `releaseCanvas(canvas)` cleanup, WinAnsi loss warning helper (`warnWinAnsiLossIfAny`), `Ctrl+K` modal focus trap/restoration, `prefers-reduced-motion` scroll behavior, CropBox + rotation handling in `runPageNumbers()`, and tall-row splitting in `generateTablePdf()`.
  - Fixed 3 real bugs caught during live Chromium verification:
    1. `executeUniversalConversion()` download timer exited early because `isCurrentOp()` returned `false` after `opMgr.complete(op)` cleared `current` (fixed by checking `!op.signal.aborted` and `opMgr.current !== op`).
    2. `js/core/app-core.js` called `init()` synchronously at line 625 before `activeRedactions` and `WIN_ANSI_SET`/`UNICODE_TO_WINANSI_MAP` initialized, causing TDZ `ReferenceError` on direct core tool deep-links like `/page-numbers` (fixed by moving `init()` call to the bottom of `app-core.js`).
    3. `js/utils/parsers.js` `markdownToHtml()` missed single-dash GFM table separators (`| - | - |`) and left a stray `)` on neutralized `[x](javascript:alert(1))` links.
  - Enhanced `remove-silence` (internal silence option), `stereo-to-mono` (L/R/Avg/Swap selector), `gif-maker` (delay input + canvas cleanup), `hex-viewer` (4 KB paginated `file.slice()`), `find-replace` (Regex & Case-sensitive checkboxes), and `fancy-text-generator` copy (`22 Unicode styles`).
  - Added 5 regression unit tests to `tests/core-logic.test.js` (`32/32` passing).
- **Next exact task**: (1) Review and commit changes on an isolated branch in the real Git clone; (2) optionally bundle self-hosted Noto Unicode PDF fonts and display `.woff2` fonts; (3) evaluate local `Tesseract.js` OCR bundling; (4) expand semantic output-decoding E2E coverage across the remaining 539 `UNTESTED` tools; (5) run Firefox/WebKit & physical device tests.
