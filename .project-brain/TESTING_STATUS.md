# Testing Status

Updated: 2026-12-22

- `npm run lint` (`scripts/lint.js`): PASS (`0` errors).
- `npm run build` (`tailwindcss` + `scripts/build-seo.js --dist`): PASS (`594` SEO pages + `404.html`, `551` canonical URLs, `pdf-security.js` absent from `dist/`).
- `npm test` (`test_suite.js`): **22/22 PASS**.
- `node --test tests/core-logic.test.js`: **32/32 PASS** (820 ms).
- `node scripts/inventory.js`: `572` tools (`27` core + `545` extended), `21` non-self aliases, `0` self-aliases, `23` holds, `595` routes. Sum=`572`: `VERIFIED_PASS: 0, PARTIAL: 5, FAILED: 0, HARDWARE_PENDING: 5, REVIEW_HOLD: 23, UNSUPPORTED: 0, UNTESTED: 539`.
- **Targeted Real Chromium Semantic Verification (2026-12-22)**:
  - `PDF → HTML` Semantic & Visual modes, blank PDF rejection, `PDF → TXT`, `PDF → DOCX` (5-part OpenXML ZIP), `DOCX → HTML`, `MD → HTML` (`<ol>`, `<table>`, safe links), `PPTX → HTML` (blank slide note), `html:pdf` hold (`isHeld: true`).
  - `Compress PDF` (text-heavy honest rejection; 1.57 MB image-heavy → 262 KB `compressed_image-heavy.pdf`, `%PDF-`, 1 valid page).
  - `Page Numbers` direct deep-link (`/page-numbers`, 0 console errors) on 90° rotated CropBox PDF (`numbered_rotated.pdf`, `Page 1 of 1`).
  - Service Worker `sw.js` active (`pdfzen-shell-v5`), all 5 themes verified, `0px` horizontal overflow at `375px`/`768px`/`1440px`/`1920px`, `0` console errors / `0` warnings.
- **Not Executed**: Full per-tool semantic automation for the remaining 539 active tools; Firefox, WebKit/Safari, physical mobile/tablet/TV hardware, and `axe-core` audit.
