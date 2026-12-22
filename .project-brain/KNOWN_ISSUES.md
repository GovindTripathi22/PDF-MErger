# Known Issues

Updated: 2026-12-22 (prior baseline issues #1–#7 are resolved; see `CHANGELOG.md`).

Active open items:
1. **Unicode PDF Font Binaries Absent (P0-01)**: `assets/fonts/pdf/` contains no self-hosted Noto Unicode fonts; standard PDF fonts only encode WinAnsi. Mitigated with pre-export `warnWinAnsiLossIfAny()` warnings rather than silent glyph replacement.
2. **Local OCR Engine Absent (P0-02)**: `Tesseract.js` and traineddata are not bundled; `ocr-pdf` remains honestly labeled `Extract PDF Text` and Semantic `PDF → HTML` clearly rejects scanned/empty PDFs.
3. **PDF → PPTX Editable Text Boxes (P0-03)**: Visual-slide mode renders raster slides cleanly (honestly disclosed); editable positioned text boxes + PowerPoint/LibreOffice open testing remain pending.
4. **Local Display Font Binaries Absent**: External `fonts.googleapis.com` / `fonts.gstatic.com` links were removed; UI currently uses self-contained system font stacks until `.woff2` files are bundled locally.
5. **Untested Active Surface**: 539 active tools still await automated semantic output decoding before earning `VERIFIED_PASS`.
6. **Cross-Browser & Hardware Gap**: Firefox, WebKit/Safari, and physical mobile/tablet/TV devices were not tested in this container.
7. **23 `REVIEW_HOLD` Tools + OmniConvert `html:pdf`**: Intentionally disabled pending security/accuracy exit criteria (see `BLOCKERS.md`).
