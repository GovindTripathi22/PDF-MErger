# Dependency Map

- Runtime vendored local scripts: `pdf-lib.min.js`, `pdf.min.js`, `pdf.worker.min.js`, `jszip.min.js`, `Sortable.min.js`, `html2canvas.min.js`, `confetti.browser.min.js`, `jsQR.js`, `docx-preview.min.js`.
- Dev dependencies: `tailwindcss`, `@tailwindcss/cli`, `@tailwindcss/forms`, `lucide`, `puppeteer-core`.
- External resources currently to eliminate in Phase E: Google Fonts links (`index.html:43-45`, exported HTML L9118/9468/9861) and `unpkg.com` docx-preview fallback (`index.html:9287`).
