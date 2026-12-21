# Performance Status

- **Baseline (`7226a2c`)**: `index.html` = `583,634 B` (`10,656` lines post-Phase-B/C); `dist/` = `643` files, `346,326,155 B` (`330.3 MiB`).
- **Post-Phase-E (`feat/master-remediation`)**:
  - Extracted `css/core-app.css` (`17,245 B`) and `js/core/app-core.js` (`390,330 B`).
  - `index.html` reduced to `176,274 B` (**-69.8%**).
  - `dist/` reduced to `648` files, **`109,111,076 B` (`104.1 MiB`, -68.5% / -226.2 MiB saved!)**.
  - App-shell Service Worker `sw.js` (`pdfzen-shell-v2`) active & verified for real offline reload (`offlineOk: true`).
  - `icons.js` `MutationObserver` scoped to `mutation.addedNodes` (no full-document rescans).
