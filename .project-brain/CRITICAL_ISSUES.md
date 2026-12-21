# Critical (P0) Issues

- **P0-001**: `runOrganize()` rebuilds all original pages when DOM grid is empty.
- **P0-002**: `runEdit()` swallows `embedPng()` errors & still declares success.
- **P0-003**: `runMetadata()` claims full tracking/fingerprint removal while only updating selected Info fields.
- **P0-004**: Review holds not enforced at capability level (OmniConvert `HTML -> PDF` overlaps held `html-to-pdf`).
- **P0-005**: Global `PDFLib` prototype patch (`sanitizeWinAnsi`) corrupts Unicode/INR/Devanagari.
- **P0-006**: `runHtmlToPdf()` contains `fbCanvas` placeholder fallback.
- **P0-007**: Unescaped user-controlled strings in `showToast()`, `doc2.name`, and HTML templates.
- **P0-008**: Shared global async state & container reuse races.
- **P0-009**: `engine-business.js` silently substitutes qty=1 / rate=0 on invalid rows & truncates >44 chars.
