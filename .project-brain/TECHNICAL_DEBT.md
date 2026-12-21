# Technical Debt

- Monolithic 10,505-line `index.html` duplicated across ~594 SEO HTML files (~330 MiB uncompressed `dist/`).
- Duplicate CSS between `index.html <style>` and `css/themes.css`, heavy `!important` usage.
- All 12 engines + heavy vendor libs loaded eagerly at startup.
- `icons.js` MutationObserver scans full `document` on DOM mutations.
- Non-semantic test assertions (`hasBlob || hasText`, fake `tts-reader` blob).
