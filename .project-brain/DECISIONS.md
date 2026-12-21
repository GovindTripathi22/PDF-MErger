# Architecture Decisions

1. Branch `feat/master-remediation` off `7226a2c` to protect `main`.
2. Single source of truth for release status: `js/utils/capabilities.js` (`PDFZEN_CAPABILITIES` + derived `PDFZEN_HOLDS`).
3. OmniConvert `HTML -> PDF` gated under `htmlDocumentRendering` hold alongside core `html-to-pdf`.
4. Vanilla ES modules preferred over introducing Vite unless measured gains warrant it.
5. Zero external brand references enforced by `scripts/lint.js`.
