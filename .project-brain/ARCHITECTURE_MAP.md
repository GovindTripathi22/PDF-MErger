# Architecture Map

- `index.html` (10,505 lines baseline): Shell, 27 core PDF tools, OmniConvert, inline CSS/JS.
- `js/catalog-registry.js` (6,115 lines): 545 extended tools, 12 categories + all, 23 alias mappings.
- `js/kit-app.js`: App orchestrator, router, search, favorites/recents, REVIEW_HOLD enforcement.
- `js/utils/`: icons, theme-engine, workspace-ui, parsers, crypto-codec, media-codecs, barcode-qr, pdf-security (excluded from runtime & dist), plus new capabilities.js & operation-manager.js.
- `js/engines/`: 12 modular engines (images:87, pdf-pro:41, data:25, dev:97, text:62, design:37, files:12, utilities:82, business:23, social:17, security:21, media:41).
- `server.js` / `scripts/build-seo.js` / `vercel.json` / `deploy/oracle/`: Serving & static SEO build.
