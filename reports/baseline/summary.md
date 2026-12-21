# PDFZen Baseline Summary (`7226a2c`)

- **Date**: 2026-12-21
- **Branch created**: `feat/master-remediation` (off `main` @ `7226a2c`)
- **Environment**: Windows NT 10.0.26300.0, Node `v22.20.0`, npm `11.8.0`, Chrome available (`true`)

| Check | Exit | Result |
|---|---:|---|
| `npm run lint` | `1` | Failed on Windows (POSIX `for f in ...` loop in `package.json`) |
| `npm run build` | `0` | Built `643` files (`346,326,155` B / ~330.3 MiB uncompressed in `dist/`) |
| `npm test` | `0` | 22/22 checks passed |
| `node --test tests/core-logic.test.js` | `0` | 15/15 unit tests passed |

## Pre-Existing Known Audit Findings Confirmed Live
- `json-validator` downloads `.json` containing plain-text report; `svg-tools` & `svg-inspector` download `.svg` containing plain-text report.
- `index.html:1464` broken `aria-label` quote; duplicate `aria-hidden="true"` attributes on core cards; `"Why Traditional PDF Sites Suck"` (`index.html:1808`); `sandbox="allow-same-origin"` (`index.html:4370,9669`).
- `src/tailwind.css:9` `--font-mono: "Space Grotesk", monospace;`.
- `css/themes.css:1227` hides focus outline on `#tool-search-input:focus-visible`.
- `js/utils/crypto-codec.js:380-392` `secureRandomInt` infinite loop when `range > 0x100000000`.
- `js/utils/workspace-ui.js:416-417,612` stacks `input`/`change` listeners on reused `#kit-tool-stage`.
- `server.js:130` blocks `pdf-security.js`, while `scripts/build-seo.js:426-438` recursively copies `js/` into `dist/`.
- `vercel.json:38-43` soft-200 catch-all rewrite for unknown URLs.
- `test_every_single_tool_e2e.js:232-236` fakes `tts-reader` output blob; `test_all_572_tools_e2e.js` treats `hasBlob || hasText` and `REVIEW_HOLD` as passing.
