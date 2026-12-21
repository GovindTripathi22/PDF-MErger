# Next Steps

1. Review & approve commit/PR of `feat/master-remediation` (keeping `main` untouched until owner signs off).
2. Phase E continuation:
   - Self-host `Space Grotesk`, `Space Mono`, `DotGothic16`, plus on-demand `Noto Sans` / `Noto Sans Devanagari` / `Noto Sans Symbols` via `js/utils/pdf-font-service.js` and remove global `PDFLib` prototype patches (`sanitizeWinAnsi`).
   - Extract `index.html` inline JS/CSS into modular files and compile a thin shared shell for the `594` SEO pages (shrinking `dist/` from ~330 MiB).
   - Register `sw.js` cleanly and verify offline reload + direct tool processing.
   - Complete 5-theme computed contrast audit, `drawer.inert`, `prefersReducedMotion()` JS helper, and 21-viewport bounding-rect matrix.
3. Phase F continuation:
   - Rewrite `test_all_572_tools_e2e.js` with per-tool semantic assertions and 7 separate counters.
   - Add ESLint + `html-validate` + `axe-core` + Stylelint.
   - Refresh `PROJECT_COMPLETE_DOCUMENTATION.pdf` after final Phase E/F commit.
