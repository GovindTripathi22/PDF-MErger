# AGENTS.md — PDFZen Permanent Engineering Entrypoint

This file is the single shared entrypoint for any coding agent or engineer working on **PDFZen** (`pdfzen.org`, `https://github.com/GovindTripathi22/PDF-MErger.git`).

## Session Start Protocol
1. Read this file, then inspect:
   - `.project-brain/CURRENT_STATUS.md`
   - `.project-brain/ACTIVE_TASKS.md`
   - `.project-brain/MASTER_TASK_LIST.md`
   - `.project-brain/SESSION_HANDOFF.md`
   - `.project-brain/NEXT_STEPS.md`
2. Run `git status`, `git branch --show-current`, and `git log -n 5 --oneline`.
3. Verify documentation matches live code before editing.

## Session End Protocol
Update `.project-brain/CURRENT_STATUS.md`, `ACTIVE_TASKS.md`, `COMPLETED_TASKS.md`, `TESTING_STATUS.md`, `SESSION_HANDOFF.md`, `NEXT_STEPS.md`, and `CHANGELOG.md` with exact files changed, commands run, real results, and unresolved issues.

## Non-Negotiable Rules
1. **No fake functionality or placeholder outputs.** Reject invalid/empty/unsupported inputs honestly with actionable errors.
2. **No false test passes.** Never treat `blob.size > 0`, `hasText`, card existence, or `REVIEW_HOLD` cards as functional tool passes.
3. **No silent data loss.** Disclose rasterization, extraction limits, or unsupported glyphs before export; never substitute defaults (`1`, `0`, `2026`, `1.0.0`, page 1) for invalid user inputs.
4. **No bypassing `PDFZEN_CAPABILITIES` / `REVIEW_HOLD`.** Keep held tools disabled until their full exit criteria pass independent verification.
5. **Privacy-first local processing.** Zero unauthorized external APIs, analytics, trackers, or remote document uploads.
6. **Zero external brand references.** Keep the repository independent under PDFZen branding.
7. **Never pollute public `dist/`.** Exclude `.project-brain/`, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`, `reports/`, `tests/`, root test scripts, and experimental `js/utils/pdf-security.js`.
8. **Never force-push or deploy to production without explicit owner approval.**

## Core Commands (Cross-Platform)
- `npm run lint` — Portable Node static syntax/HTML/JSON/brand check (`scripts/lint.js`).
- `npm run build` — Compile `css/tailwind.min.css` and generate `./dist/` (`scripts/build-seo.js --dist`).
- `npm test` — 22 integration/unit checks (`test_suite.js`).
- `node --test tests/core-logic.test.js` — Built-in Node unit tests.
- `node scripts/inventory.js` — Regenerate `reports/inventory/*` from live registry.
- `npm start` / `npm run dev` — Local Node server (`server.js`).
- Browser suites: `node browser_full_audit.js`, `node test_universal_page.js`, `node test_every_single_tool_e2e.js`, `node test_all_572_tools_e2e.js`.

## Key Architecture
- **Core PDF (`27` tools)** + **OmniConvert**: `index.html` (to be incrementally modularized into `js/core/` and `js/omni/`).
- **Extended catalog (`545` tools)** + **21 non-self aliases**: `js/catalog-registry.js`, `js/kit-app.js`, `js/engines/engine-*.js` (12 engines), `js/utils/*.js` (utilities).
- **Capability Policy**: `js/utils/capabilities.js` (`PDFZEN_CAPABILITIES`, `PDFZEN_HOLDS`).
- **Lifecycle**: `js/utils/operation-manager.js` (`OperationManager`).
- **5 Visual Themes**: `css/themes.css`, `src/tailwind.css`, `js/utils/theme-engine.js`.
- **Deployment**: Vercel static (`dist/`, `vercel.json`), Oracle Cloud Always Free (`deploy/oracle/`), optional Node server (`server.js`).

Detailed docs live inside `.project-brain/`.
