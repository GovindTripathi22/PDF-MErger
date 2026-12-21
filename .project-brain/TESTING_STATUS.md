# Testing Status

Baseline (`7226a2c`):
- `npm test`: 22/22 PASS
- `node --test tests/core-logic.test.js`: 15/15 PASS
- `npm run lint` (new `scripts/lint.js`): 56 errors found (54 dup `aria-hidden`, 1 nested `<label>`, 1 self-regex)
- Prior deep Chromium binary audit: 541 PASS / 5 UI-hardware / 23 REVIEW_HOLD / 3 filename bugs; 23/23 aliases; 50/50 OmniConvert pairs.
- Note: Semantic E2E rewrite pending Phase F.
