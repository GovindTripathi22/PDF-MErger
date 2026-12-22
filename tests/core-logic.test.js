const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const PDFLib = require(path.join(__dirname, '..', 'vendor', 'pdf-lib.min.js'));
const jsQR = require('jsqr');

const PdfSecurity = require('../js/utils/pdf-security.js');
const Parsers = require('../js/utils/parsers.js');
const DevEngine = require('../js/engines/engine-dev.js');
const UtilHelpers = require('../js/engines/engine-utilities.js');
const BarcodeQR = require('../js/utils/barcode-qr.js');
const CryptoCodec = require('../js/utils/crypto-codec.js');
const MediaCodecs = require('../js/utils/media-codecs.js');

// ---------------------------------------------------------------------------
// 1. PDF Security (ISO 32000-1 RC4-128 /V 2 /R 3 /Length 128)
// ---------------------------------------------------------------------------
test('PdfSecurity.encryptPdfWithPdfLib produces valid /Encrypt dictionary and RC4-128 encrypted streams', async () => {
  const doc = await PDFLib.PDFDocument.create();
  const page = doc.addPage([400, 300]);
  const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  page.drawText('SECRET_CONFIDENTIAL_PAYLOAD', { x: 40, y: 150, size: 16, font });
  doc.setTitle('Confidential Report');
  const rawBytes = await doc.save({ useObjectStreams: false });

  const encryptedBytes = await PdfSecurity.encryptPdfWithPdfLib(rawBytes, {
    userPassword: 'user-pass-123',
    ownerPassword: 'owner-pass-456',
    allowPrint: true,
    allowCopy: false,
    allowModify: false
  }, PDFLib);

  const latin1 = Buffer.from(encryptedBytes).toString('latin1');
  assert.ok(latin1.startsWith('%PDF-'), 'Encrypted output must retain %PDF- header');
  assert.ok(latin1.includes('/Filter /Standard'), 'Must include /Filter /Standard');
  assert.ok(latin1.includes('/V 2'), 'Must specify V=2');
  assert.ok(latin1.includes('/R 3'), 'Must specify R=3');
  assert.ok(latin1.includes('/Length 128'), 'Must specify 128-bit key length');
  assert.ok(/\/Encrypt\s+\d+\s+0\s+R/.test(latin1), 'Trailer must reference /Encrypt object');
  assert.ok(!latin1.includes('Confidential Report'), 'Plaintext Info metadata strings must be RC4-encrypted');
  assert.ok(!latin1.includes('SECRET_CONFIDENTIAL_PAYLOAD'), 'Plaintext content stream must be RC4-encrypted');

  const expectedP = PdfSecurity.computePermissionFlags({
    allowPrint: true,
    allowCopy: false,
    allowModify: false
  });
  assert.ok(latin1.includes(`/P ${expectedP}`), 'Permission flags /P must match ISO 32000-1 bitmask');
});

// ---------------------------------------------------------------------------
// 2. Parsers: YAML 1.2 & LaTeX-to-HTML
// ---------------------------------------------------------------------------
test('Parsers.yamlToJson preserves # inside quoted strings and literal/folded blocks while stripping real comments', () => {
  const yaml = [
    '# Leading full-line comment',
    'title: "Hex #FF00AA & tag #1" # trailing comment',
    "single: 'Keep #hash in single quotes' # strip this",
    'unquoted: value # strip comment here',
    'notes: |',
    '  Line 1 # keep hash in literal block',
    '  Line 2 # also keep hash',
    'summary: >',
    '  Folded line # keep hash',
    '  continued # still kept'
  ].join('\n');

  const parsed = Parsers.yamlToJson(yaml);
  assert.equal(parsed.title, 'Hex #FF00AA & tag #1');
  assert.equal(parsed.single, 'Keep #hash in single quotes');
  assert.equal(parsed.unquoted, 'value');
  assert.equal(parsed.notes, 'Line 1 # keep hash in literal block\nLine 2 # also keep hash');
  assert.equal(parsed.summary, 'Folded line # keep hash continued # still kept');
});

test('Parsers.renderLatexToHtml does not double-escape math delimiters and protects non-math HTML', () => {
  const tex = String.raw`
\section{Inequality & Safety}
Inline math: $a < b & c > d$ and display:
$$x < y \rightarrow \frac{a}{b}$$
Script test: <script>alert(1)</script>
`;
  const html = Parsers.renderLatexToHtml(tex);
  assert.ok(!html.includes('&amp;lt;'), 'Math < must not be double-escaped as &amp;lt;');
  assert.ok(!html.includes('&amp;gt;'), 'Math > must not be double-escaped as &amp;gt;');
  assert.ok(html.includes('&lt;b') || html.includes('a &lt; b'), 'Inline math < must be single-escaped');
  assert.ok(html.includes('→'), 'Math arrow must render cleanly');
  assert.ok(!html.includes('<script>alert(1)</script>'), 'Raw <script> outside math must be escaped');
  assert.ok(html.includes('&lt;script&gt;'), 'Unsafe tags must appear escaped');
});

// ---------------------------------------------------------------------------
// 3. Dev Engine: Cron, IP Range to CIDR, XML & CSS Formatters
// ---------------------------------------------------------------------------
test('DevEngine.nextCronRuns handles standard 5-field schedules, OR dom+dow semantics, and dow=7', () => {
  // Every Monday (dow=1) at 09:00 UTC starting from Tuesday 2026-01-06T00:00:00Z
  const monRuns = DevEngine.nextCronRuns('0 9 * * 1', 3, new Date('2026-01-06T00:00:00Z'));
  assert.equal(monRuns.length, 3);
  assert.equal(monRuns[0], '2026-01-12T09:00:00.000Z');
  assert.equal(monRuns[1], '2026-01-19T09:00:00.000Z');

  // dow=7 means Sunday (same as 0)
  const sunRuns = DevEngine.nextCronRuns('30 14 * * 7', 1, new Date('2026-01-10T00:00:00Z'));
  assert.equal(sunRuns[0], '2026-01-11T14:30:00.000Z');

  // Vixie cron OR semantics: when both dom and dow are restricted, match either dom OR dow
  const orRuns = DevEngine.nextCronRuns('0 0 15 * 1', 2, new Date('2026-01-11T12:00:00Z'));
  // Next after Jan 11 12:00Z: Mon Jan 12, then Thu Jan 15 (dom=15)
  assert.equal(orRuns[0], '2026-01-12T00:00:00.000Z');
  assert.equal(orRuns[1], '2026-01-15T00:00:00.000Z');
});

test('DevEngine.ipRangeToCidrs computes exact minimal aligned CIDR blocks', () => {
  const full24 = DevEngine.ipRangeToCidrs('192.168.1.0', '192.168.1.255');
  assert.deepEqual(full24.cidrs, ['192.168.1.0/24']);
  assert.equal(full24.total, 256);

  const partial = DevEngine.ipRangeToCidrs('192.168.1.1', '192.168.1.6');
  assert.deepEqual(partial.cidrs, [
    '192.168.1.1/32',
    '192.168.1.2/31',
    '192.168.1.4/31',
    '192.168.1.6/32'
  ]);
  assert.equal(partial.total, 6);
});

test('DevEngine.formatXmlTokens & formatCssPretty format nested markup and rules deterministically', () => {
  const xml = DevEngine.formatXmlTokens('<root><item id="1"><name>PDFZen</name></item></root>');
  assert.ok(xml.includes('<root>\n  <item id="1">\n    <name>PDFZen</name>\n  </item>\n</root>'));

  const css = DevEngine.formatCssPretty('body{color:red;margin:0;}h1{font-size:24px;}');
  assert.ok(css.includes('body {\n  color: red;\n  margin: 0;\n}'));
  assert.ok(css.includes('h1 {\n  font-size: 24px;\n}'));
});

// ---------------------------------------------------------------------------
// 4. Utility Helpers: Recursive Descent Math Evaluator & Unit Converter
// ---------------------------------------------------------------------------
test('UtilHelpers.evalSciExpr follows standard precedence (unary minus below exponentiation)', () => {
  assert.equal(UtilHelpers.evalSciExpr('-2^2'), -4);
  assert.equal(UtilHelpers.evalSciExpr('(-2)^2'), 4);
  assert.equal(UtilHelpers.evalSciExpr('2^-2'), 0.25);
  assert.equal(UtilHelpers.evalSciExpr('5!'), 120);
  assert.equal(UtilHelpers.evalSciExpr('2^3^2'), 512);
  assert.equal(UtilHelpers.evalSciExpr('sqrt(16) + 3 * (4 - 1)'), 13);
});

test('UtilHelpers.convertUnitValue resolves binary byte units, liters, and area aliases cleanly', () => {
  const bytesRes = UtilHelpers.convertUnitValue(1024, 'mb', 'gb', 'bytes');
  assert.equal(bytesRes.value, 1);

  const volRes = UtilHelpers.convertUnitValue(1, 'l', 'ml', 'volume');
  assert.equal(Math.round(volRes.value), 1000);

  const areaRes = UtilHelpers.convertUnitValue(10, 'sq ft', 'sqft', 'area');
  assert.ok(Math.abs(areaRes.value - 10) < 1e-9);
});

// ---------------------------------------------------------------------------
// 5. QR Encoder + jsQR Decoding Verification (V1 through V20+, overflow error)
// ---------------------------------------------------------------------------
function decodeMatrixWithJsQr(matrix) {
  const n = matrix.length;
  const quiet = 4;
  const scale = 4;
  const dim = (n + quiet * 2) * scale;
  const rgba = new Uint8ClampedArray(dim * dim * 4);
  rgba.fill(255);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c] === 1) {
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const py = (r + quiet) * scale + dy;
            const px = (c + quiet) * scale + dx;
            const idx = (py * dim + px) * 4;
            rgba[idx] = 0;
            rgba[idx + 1] = 0;
            rgba[idx + 2] = 0;
            rgba[idx + 3] = 255;
          }
        }
      }
    }
  }
  return jsQR(rgba, dim, dim);
}

test('BarcodeQR.generateQrMatrix encodes V1 through V20 payloads decoded byte-for-byte by jsQR', () => {
  const payloads = [
    'https://pdfzen.org/',
    'Hello QR 🚀 UTF-8 Check — 123456',
    'A'.repeat(250),
    'B'.repeat(550)
  ];
  for (const text of payloads) {
    const matrix = BarcodeQR.generateQrMatrix(text);
    const decoded = decodeMatrixWithJsQr(matrix);
    assert.ok(decoded, `jsQR must decode QR matrix for payload length ${text.length}`);
    assert.equal(decoded.data, text);
  }

  assert.throws(
    () => BarcodeQR.generateQrMatrix('X'.repeat(900)),
    /exceeds max V22 capacity/
  );
});

// ---------------------------------------------------------------------------
// 6. CryptoCodec: JWT Signing & Verification (HS256, RS256, PS256, ES256, EdDSA)
// ---------------------------------------------------------------------------
test('CryptoCodec signs and verifies JWTs across HS256, RS256, PS256, ES256, and EdDSA, rejecting tampering', async () => {
  const payload = { sub: 'user-42', role: 'admin', iat: 1765000000 };

  // HS256
  const hsToken = await CryptoCodec.signJwt(payload, 'super-secret-hmac', 'HS256');
  const hsOk = await CryptoCodec.decodeAndVerifyJwt(hsToken, 'super-secret-hmac');
  assert.equal(hsOk.verified, true);
  assert.deepEqual(hsOk.payload, payload);

  const hsWrong = await CryptoCodec.decodeAndVerifyJwt(hsToken, 'wrong-secret');
  assert.equal(hsWrong.verified, false);

  // Asymmetric algorithms
  for (const alg of ['RS256', 'PS256', 'ES256', 'EdDSA']) {
    const { token, publicJwk } = await CryptoCodec.signJwt(payload, '', alg);
    const okRes = await CryptoCodec.decodeAndVerifyJwt(token, JSON.stringify(publicJwk));
    assert.equal(okRes.verified, true, `${alg} valid signature must verify true`);

    // Tamper payload
    const parts = token.split('.');
    const tamperedPayload = Buffer.from(JSON.stringify({ ...payload, role: 'superadmin' })).toString('base64url');
    const tamperedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;
    const badRes = await CryptoCodec.decodeAndVerifyJwt(tamperedToken, publicJwk);
    assert.equal(badRes.verified, false, `${alg} tampered JWT must verify false`);
  }
});

// ---------------------------------------------------------------------------
// 7. Audited Edge Cases: Fancy Digits, Currency Rollover, YAML, Image Metadata & SVG Colors
// ---------------------------------------------------------------------------
test('Parsers.toFancyText maps digits accurately for bubble, dark-bubble, and parens styles', () => {
  assert.equal(Parsers.toFancyText('0123456789', 'bubble'), '⓪①②③④⑤⑥⑦⑧⑨');
  assert.equal(Parsers.toFancyText('0123456789', 'dark-bubble'), '⓿❶❷❸❹❺❻❼❽❾');
  assert.equal(Parsers.toFancyText('0123456789', 'parens'), '0⑴⑵⑶⑷⑸⑹⑺⑻⑼');
});

test('Parsers.amountToWords rolls over cents cleanly on 1.999 instead of emitting 100 cents', () => {
  assert.equal(Parsers.amountToWords(1.999, 'USD'), 'Two Dollars Only');
  assert.equal(Parsers.amountToWords(0, 'USD'), 'Zero Dollars Only');
  assert.equal(Parsers.amountToWords(12.34, 'EUR'), 'Twelve Euros and Thirty-four Cents Only');
});

test('Parsers.yamlToJson handles single-quoted escaped apostrophes and nested list-item block scalars', () => {
  const yaml = [
    "quote: 'It''s a literal \\n test'",
    'items:',
    '  - name: first',
    '    body: |',
    '      line one # keep hash',
    '      line two',
    '  - name: second',
    '    summary: >',
    '      wrapped',
    '      text'
  ].join('\n');
  const parsed = Parsers.yamlToJson(yaml);
  assert.equal(parsed.quote, "It's a literal \\n test");
  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].body, 'line one # keep hash\nline two');
  assert.equal(parsed.items[1].summary, 'wrapped text');
});

test('MediaCodecs.parseImageMetadata handles cyclic EXIF pointers, truncated PNG chunks, and non-WebP RIFF files', () => {
  // Cyclic EXIF IFD: firstIfd=8 points to ExifIFDPointer (0x8769) -> 8
  const tiff = Buffer.alloc(24);
  tiff.write('II', 0, 'ascii');
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4);      // firstIfd = 8
  tiff.writeUInt16LE(1, 8);      // 1 entry
  tiff.writeUInt16LE(0x8769, 10);// ExifIFDPointer
  tiff.writeUInt16LE(4, 12);     // LONG
  tiff.writeUInt32LE(1, 14);     // count 1
  tiff.writeUInt32LE(8, 18);     // self-loop back to offset 8
  const exifPayload = Buffer.concat([Buffer.from('Exif\0\0', 'ascii'), tiff]);
  const segLen = exifPayload.length + 2;
  const jpeg = Buffer.concat([
    Buffer.from([0xFF, 0xD8, 0xFF, 0xE1, (segLen >> 8) & 0xFF, segLen & 0xFF]),
    exifPayload,
    Buffer.from([0xFF, 0xD9])
  ]);
  const exifRes = MediaCodecs.parseImageMetadata(new Uint8Array(jpeg));
  assert.equal(exifRes.hasExif, true);

  // Truncated PNG chunk length should stop cleanly without throwing
  const badPng = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x09, 0x00, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01]);
  const pngRes = MediaCodecs.parseImageMetadata(new Uint8Array(badPng));
  assert.equal(pngRes.format, 'PNG');
  assert.deepEqual(pngRes.chunks, []);

  // RIFF WAVE must not be mislabeled as WebP
  const wav = Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt ', 'binary');
  const wavRes = MediaCodecs.parseImageMetadata(new Uint8Array(wav));
  assert.notEqual(wavRes.format, 'WebP');
});

test('BarcodeQR SVG generators neutralize unsafe color attributes', () => {
  const qrSvg = BarcodeQR.qrToSvg('https://pdfzen.org', { fg: 'red" onload="alert(1)', bg: 'javascript:alert(1)' });
  assert.ok(!qrSvg.includes('onload='));
  assert.ok(!qrSvg.includes('javascript:'));
  assert.ok(qrSvg.includes('fill="#000000"'));
  assert.ok(qrSvg.includes('fill="#ffffff"'));

  const bcSvg = BarcodeQR.barcodeToSvg('PDFZEN', 'code128', { fg: '" onclick="evil()', bg: 'url(javascript:x)' });
  assert.ok(!bcSvg.includes('onclick='));
  assert.ok(!bcSvg.includes('javascript:'));
  assert.ok(bcSvg.includes('fill="#000000"'));
  assert.ok(bcSvg.includes('fill="#ffffff"'));
});

test('CryptoCodec.secureRandomInt handles >32-bit ranges cleanly without looping', () => {
  const val = CryptoCodec.secureRandomInt(0, 5_000_000_000);
  assert.ok(Number.isSafeInteger(val) && val >= 0 && val <= 5_000_000_000);
  assert.throws(() => CryptoCodec.secureRandomInt(0, Number.MAX_SAFE_INTEGER + 10), RangeError);
});

test('BarcodeQR rejects invalid EAN-13, UPC-A, and EAN-8 lengths and bad check digits', () => {
  assert.throws(() => BarcodeQR.encodeBarcodeBits('123', 'ean13'), /EAN-13 requires exactly 12 digits/);
  assert.throws(() => BarcodeQR.encodeBarcodeBits('5901234123450', 'ean13'), /Invalid EAN-13 check digit/);
  assert.equal(BarcodeQR.encodeBarcodeBits('590123412345', 'ean13').label, '5901234123457');
  assert.throws(() => BarcodeQR.encodeBarcodeBits('0123', 'upca'), /UPC-A requires exactly 11 digits/);
  assert.throws(() => BarcodeQR.encodeBarcodeBits('9638', 'ean8'), /EAN-8 requires exactly 7 digits/);
});

test('Capabilities policy holds 23 tools plus OmniConvert html:pdf', () => {
  const Policy = require('../js/utils/capabilities.js');
  assert.equal(Policy.HOLDS.length, 23);
  assert.equal(Policy.isToolHeld('protect'), true);
  assert.equal(Policy.isToolHeld('merge'), false);
  assert.equal(Policy.isConversionHeld('html', 'pdf'), true);
  assert.equal(Policy.isConversionHeld('docx', 'pdf'), false);
});

test('OperationManager cancels superseded operations and blocks stale completions', () => {
  const { OperationManager, OP_STATE } = require('../js/utils/operation-manager.js');
  const mgr = new OperationManager();
  let cleaned = false;
  const op1 = mgr.start('merge');
  mgr.registerCleanup(op1, () => { cleaned = true; });
  const op2 = mgr.start('split');
  assert.equal(cleaned, true);
  assert.equal(mgr.isCurrent(op1), false);
  assert.equal(mgr.complete(op1), false);
  assert.equal(mgr.isCurrent(op2), true);
  assert.equal(mgr.complete(op2), true);
  assert.equal(mgr.state, OP_STATE.SUCCESS);
});

test('Parsers.evaluateJsonPath honors <= and >= equality bounds', () => {
  const data = { items: [{ name: 'a', price: 99 }, { name: 'b', price: 100 }, { name: 'c', price: 150 }] };
  assert.deepEqual(Parsers.evaluateJsonPath(data, '$.items[?(@.price >= 100)]').map(x => x.name), ['b', 'c']);
  assert.deepEqual(Parsers.evaluateJsonPath(data, '$.items[?(@.price <= 100)]').map(x => x.name), ['a', 'b']);
});

// ---------------------------------------------------------------------------
// 8. Regression Tests for 5f02ae3 Technical Audit Remediation
// ---------------------------------------------------------------------------
test('OperationManager clears current on complete/fail so next start does not cancel a terminal op', () => {
  const { OperationManager, OP_STATE } = require('../js/utils/operation-manager.js');
  const mgr = new OperationManager();
  let cleanupCalled = false;
  const op1 = mgr.start('merge');
  mgr.registerCleanup(op1, () => { cleanupCalled = true; });
  assert.equal(mgr.complete(op1), true);
  assert.equal(mgr.state, OP_STATE.SUCCESS);
  assert.equal(mgr.current, null);
  const op2 = mgr.start('split');
  assert.equal(cleanupCalled, false, 'Completed op must not be cancelled/cleaned up when a new op starts');
  assert.equal(mgr.isCurrent(op2), true);
  assert.equal(mgr.fail(op2), true);
  assert.equal(mgr.current, null);
  assert.equal(mgr.state, OP_STATE.ERROR);
});

test('Parsers.parseCsv rejects unclosed quotes, serializeCsv quotes standalone CR, and inferJsonSchema merges array items', () => {
  assert.throws(() => Parsers.parseCsv('a,"unclosed'), /unclosed quoted field/i);
  assert.equal(Parsers.serializeCsv([['a', 'b\rc']]), 'a,"b\rc"');
  const schema = Parsers.inferJsonSchema([{ id: 1, name: 'x' }, { id: 2, active: true }]);
  assert.equal(schema.items.type, 'object');
  assert.deepEqual(schema.items.required, ['id']);
  assert.ok(schema.items.properties.name && schema.items.properties.active);
});

test('Parsers.evaluateJsonPath handles recursive descent ($..price)', () => {
  const nested = { store: { book: [{ price: 8 }, { price: 12 }], bicycle: { price: 19 } } };
  assert.deepEqual(Parsers.evaluateJsonPath(nested, '$..price').sort((a, b) => a - b), [8, 12, 19]);
});

test('BarcodeQR rejects empty QR payloads and unsupported Code 39 / Code 128B characters', () => {
  assert.throws(() => BarcodeQR.generateQrMatrix(''), /cannot be empty/i);
  assert.throws(() => BarcodeQR.encodeBarcodeBits('', 'code39'), /cannot be empty/i);
  assert.throws(() => BarcodeQR.encodeBarcodeBits('BAD_CHAR!', 'code39'), /does not support/i);
  assert.throws(() => BarcodeQR.encodeBarcodeBits('', 'code128'), /cannot be empty/i);
  assert.throws(() => BarcodeQR.encodeBarcodeBits('Hi\nThere', 'code128'), /printable ASCII/i);
  const longSvg = BarcodeQR.barcodeToSvg('A'.repeat(40), 'code128');
  const widthM = longSvg.match(/width="(\d+)"/);
  assert.ok(widthM && Number(widthM[1]) > 420, 'Long Code 128 SVG should widen dynamically');
});

test('UtilHelpers fixes gcd(0,0), strict factorial validation, and unknown unit errors', () => {
  assert.equal(UtilHelpers.gcd(0, 0), 0);
  assert.throws(() => UtilHelpers.bigFactorial(-1), /non-negative integer/i);
  assert.throws(() => UtilHelpers.bigFactorial(2001), /maximum supported value/i);
  assert.throws(() => UtilHelpers.convertUnitValue(5, 'xyz', 'm', 'length'), /Unknown source unit/i);
  assert.throws(() => UtilHelpers.convertUnitValue(5, 'm', 'xyz', 'length'), /Unknown target unit/i);
  assert.throws(() => UtilHelpers.convertUnitValue('abc', 'm', 'km', 'length'), /Invalid numeric/i);
});

test('MediaCodecs.olaTimeStretch preserves tail samples cleanly without NaN', () => {
  const input = new Float32Array(2500);
  for (let i = 0; i < input.length; i++) input[i] = Math.sin(i * 0.1);
  const stretched = MediaCodecs.olaTimeStretch(input, 1.25);
  assert.ok(stretched.length > 0);
  for (let i = 0; i < stretched.length; i++) {
    assert.ok(Number.isFinite(stretched[i]), `Sample ${i} must be finite`);
  }
  assert.ok(Math.abs(stretched[stretched.length - 20]) > 0.01 || Math.abs(stretched[stretched.length - 10]) > 0.01);
});

test('Static guards: no fake utility default return, no undeclared outEl in social engine, no implicit event in setRotateAngle', () => {
  const fs = require('node:fs');
  const utilSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'engines', 'engine-utilities.js'), 'utf8');
  assert.ok(!utilSrc.includes('Computed ${tool.name}'), 'Fake utility default success string must stay removed');
  const socSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'engines', 'engine-social.js'), 'utf8');
  assert.ok(/transformFn:\s*async\s*\(\s*inp,\s*_secondary,\s*_container,\s*outEl\s*\)/.test(socSrc), 'Social engine must declare outEl parameter');
  const coreSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'core', 'app-core.js'), 'utf8');
  assert.ok(!/event\.currentTarget\.classList\.add\('bg-brand-yellow'/.test(coreSrc), 'setRotateAngle must not use implicit global event');
  assert.ok(!coreSrc.includes('100% Fidelity'), 'DOCX->PDF must not claim 100% Fidelity');
  assert.ok(!coreSrc.includes("'(Empty sheet)'"), 'parseXlsxSheets must not fabricate (Empty sheet) rows');
  const test572 = fs.readFileSync(path.join(__dirname, '..', 'test_all_572_tools_e2e.js'), 'utf8');
  assert.ok(!test572.includes('passedCount - heldCount'), 'E2E summary must not double-subtract heldCount');
  assert.ok(!test572.includes('window.__TEST_WEBM = window.__TEST_PNG'), 'E2E fixture must not substitute PNG for failed WebM');
  assert.ok(!/getElementById\('univ-file-icon'\)\.innerText\s*=/.test(coreSrc), 'OmniConvert file icon must use KitIcons.set(), not raw innerText');
});

// ---------------------------------------------------------------------------
// 9. Regression Tests for PDF2.1.html Fix, Offline HTML Exports & Polish Pass
// ---------------------------------------------------------------------------
const PdfTextLayout = require('../js/utils/pdf-text-layout.js');

test('KitPdfTextLayout prevents mid-word splits, detects headings, lists, code, tables, and escapes XSS', () => {
  const items = [
    // Large H1 title at y=750
    { str: 'Report', transform: [20, 0, 0, 20, 50, 750], width: 62, height: 20 },
    { str: 'Title', transform: [20, 0, 0, 20, 118, 750], width: 42, height: 20 },
    // Body prose with kerning split ("i" + "mage", "o" + "verflow-auto") at y=710
    { str: 'i', transform: [10, 0, 0, 10, 50, 710], width: 3, height: 10 },
    { str: 'mage', transform: [10, 0, 0, 10, 53.2, 710], width: 22, height: 10 },
    { str: 'uses', transform: [10, 0, 0, 10, 79.5, 710], width: 20, height: 10 },
    { str: 'o', transform: [10, 0, 0, 10, 103.5, 710], width: 5, height: 10 },
    { str: 'verflow-auto', transform: [10, 0, 0, 10, 108.8, 710], width: 55, height: 10 },
    // XSS payload at y=696 (same paragraph)
    { str: '<script>alert(1)</script>', transform: [10, 0, 0, 10, 50, 696], width: 120, height: 10 },
    // Bullet list items at y=660, y=646
    { str: '- First item', transform: [10, 0, 0, 10, 50, 660], width: 60, height: 10 },
    { str: '- Second item', transform: [10, 0, 0, 10, 50, 646], width: 65, height: 10 },
    // Code block with monospace font at y=610, y=596
    { str: 'const x = 42;', transform: [10, 0, 0, 10, 50, 610], width: 70, height: 10, fontName: 'Courier' },
    { str: 'return x * 2;', transform: [10, 0, 0, 10, 50, 596], width: 70, height: 10, fontName: 'Courier' },
    // Tabular aligned rows at y=560, y=546
    { str: 'Name', transform: [10, 0, 0, 10, 50, 560], width: 30, height: 10 },
    { str: 'Score', transform: [10, 0, 0, 10, 200, 560], width: 30, height: 10 },
    { str: 'Alice', transform: [10, 0, 0, 10, 50, 546], width: 25, height: 10 },
    { str: '98', transform: [10, 0, 0, 10, 200, 546], width: 14, height: 10 }
  ];

  const layout = PdfTextLayout.reconstructPdfPageLayout(items);
  assert.equal(layout.hasText, true);
  assert.ok(layout.blocks.some(b => b.type === 'h1' && b.text === 'Report Title'), 'Expected H1 Report Title');
  const para = layout.blocks.find(b => b.type === 'p');
  assert.ok(para, 'Expected merged paragraph block');
  assert.ok(para.text.includes('image uses overflow-auto'), `Expected joined words, got: ${para.text}`);
  assert.ok(!para.text.includes('i mage') && !para.text.includes('o verflow-auto'));
  assert.ok(layout.blocks.some(b => b.type === 'ul' && b.items.length === 2), 'Expected 2-item unordered list');
  assert.ok(layout.blocks.some(b => b.type === 'pre' && b.text.includes('const x = 42;')), 'Expected code block');
  assert.ok(layout.blocks.some(b => b.type === 'table' && b.rows.length === 2 && b.rows[0][0] === 'Name'), 'Expected 2-row table');

  const html = PdfTextLayout.layoutToHtml(layout.blocks);
  assert.ok(!html.includes('<script>alert(1)</script>'), 'Raw <script> tag must be escaped');
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('<h2>Report Title</h2>'));
  assert.ok(html.includes('<ul><li>First item</li><li>Second item</li></ul>'));
  assert.ok(html.includes('<pre><code>'));
  assert.ok(html.includes('<table><thead><tr><th>Name</th><th>Score</th></tr></thead>'));

  const txt = PdfTextLayout.layoutToPlainText(layout.blocks);
  assert.ok(txt.includes('# Report Title') && txt.includes('- First item') && txt.includes('Name\tScore'));

  // Empty/scanned-only input returns hasText=false
  const empty = PdfTextLayout.reconstructPdfPageLayout([{ str: '   ', transform: [10, 0, 0, 10, 0, 0] }]);
  assert.equal(empty.hasText, false);
  assert.equal(empty.blocks.length, 0);
});

test('KitPdfTextLayout.buildStandaloneHtmlDoc is 100% offline, responsive, print-friendly, and XSS-safe', () => {
  const doc = PdfTextLayout.buildStandaloneHtmlDoc({
    title: 'Bad <script>"\' Title',
    subtitle: 'Offline export',
    bodyHtml: '<section class="pdf-page"><p>Clean body</p></section>'
  });
  assert.ok(!/https?:\/\/fonts\.googleapis\.com/i.test(doc));
  assert.ok(!/https?:\/\/fonts\.gstatic\.com/i.test(doc));
  assert.ok(doc.includes('@media print'));
  assert.ok(doc.includes('overflow-wrap: anywhere'));
  assert.ok(doc.includes('Bad &lt;script&gt;&quot;&#39; Title'));
  assert.ok(doc.includes('<meta name="viewport" content="width=device-width, initial-scale=1.0"/>'));
});

test('KitPdfTextLayout.extractDocxBlocks preserves headings, lists, and tables', () => {
  const xml = `
    <w:document><w:body>
      <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Overview</w:t></w:r></w:p>
      <w:p><w:r><w:t>Intro paragraph.</w:t></w:r></w:p>
      <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>Bullet A</w:t></w:r></w:p>
      <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>Bullet B</w:t></w:r></w:p>
      <w:tbl>
        <w:tr><w:tc><w:p><w:r><w:t>Col1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Col2</w:t></w:r></w:p></w:tc></w:tr>
        <w:tr><w:tc><w:p><w:r><w:t>Val1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Val2</w:t></w:r></w:p></w:tc></w:tr>
      </w:tbl>
    </w:body></w:document>`;
  const blocks = PdfTextLayout.extractDocxBlocks(xml);
  assert.deepEqual(blocks.map(b => b.type), ['h1', 'p', 'ul', 'table']);
  assert.equal(blocks[0].text, 'Overview');
  assert.deepEqual(blocks[2].items, ['Bullet A', 'Bullet B']);
  assert.deepEqual(blocks[3].rows[1], ['Val1', 'Val2']);
});

test('Parsers.markdownToHtml handles ordered lists, pipe tables, safe URLs, and single-quote escaping', () => {
  assert.equal(Parsers.escapeHtml(`a'b"c<d>`), 'a&#39;b&quot;c&lt;d&gt;');
  const md = [
    '# Heading',
    '',
    '1. First',
    '2. Second',
    '',
    '| Key | Value |',
    '| --- | --- |',
    '| Host | Local |',
    '',
    '[Evil](javascript:alert(1))'
  ].join('\n');
  const html = Parsers.markdownToHtml(md);
  assert.ok(html.includes('<ol class="list-decimal'));
  assert.ok(html.includes('<li>First</li>'));
  assert.ok(html.includes('<table><thead><tr><th>Key</th><th>Value</th></tr></thead>'));
  assert.ok(html.includes('<td>Host</td><td>Local</td>'));
  assert.ok(!html.includes('javascript:alert'), 'Unsafe javascript: URL must be neutralized');
});

test('Static guards: zero Google Fonts CDNs, SW v5, zero raw material icons in app-core, OperationManager wired, 22 fancy styles copy', () => {
  const fs = require('node:fs');
  const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const coreSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'core', 'app-core.js'), 'utf8');
  const swSrc = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  const regSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'catalog-registry.js'), 'utf8');

  assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(indexHtml), 'index.html must not load external Google Fonts');
  assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(coreSrc), 'app-core.js exports must not embed external Google Fonts');
  assert.ok(swSrc.includes("CACHE_NAME = 'pdfzen-shell-v5'"), 'sw.js must be bumped to pdfzen-shell-v5');
  assert.ok(swSrc.includes('/js/utils/pdf-text-layout.js'), 'sw.js must precache pdf-text-layout.js');
  assert.ok(!coreSrc.includes('material-symbols-outlined'), 'app-core.js must use KitIcons inline SVGs instead of material-symbols-outlined');
  assert.ok(coreSrc.includes("opMgr.start('core-'"), 'executeCurrentTool must wire OperationManager');
  assert.ok(coreSrc.includes('opMgr.start(`univ-'), 'executeUniversalConversion must wire OperationManager');
  assert.ok(coreSrc.includes('univ-opt-html-mode'), 'PDF -> HTML must offer Semantic vs Visual mode selector');
  assert.equal(Parsers.FANCY_STYLES.length, 22);
  assert.ok(regSrc.includes('"22 Unicode styles:'), 'catalog-registry.js must match actual 22 Unicode fancy styles');
});




