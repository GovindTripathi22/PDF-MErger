# Known Issues

Tracked from live source inspection & independent audit:
1. `json-validator`, `svg-tools`, `svg-inspector` download mismatched extensions (`.json`/`.svg` on text reports).
2. 54 duplicate `aria-hidden="true"` attrs & broken quote in Watermark `aria-label` in `index.html`.
3. Nested `<label>` in `engine-media.js:341`.
4. Silent `default: return a;` in `engine-dev.js`, `engine-security.js`, `engine-text.js`.
5. `secureRandomInt` infinite loop when `range > 0x100000000`.
6. `workspace-ui.js` stacks listeners on reused `#kit-tool-stage`.
7. `build-seo.js` copies `pdf-security.js` into `dist/`; `vercel.json` soft-200 catch-all.
8. See `CRITICAL_ISSUES.md` for P0 list.
