/**
 * Pure-JS ISO 18004 QR Code Generator (Byte mode, GF(256) Reed-Solomon, V1..V10)
 * + Linear Barcode Encoders (Code 128B, EAN-13, UPC-A, EAN-8, Code 39)
 * Renders cleanly to <canvas> or vector <svg> 100% offline.
 */
(function () {
  // ---------------- 1. GF(256) QR CODE GENERATOR ----------------
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  }
  function gfMul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }
  function rsGenPoly(nsym) {
    let poly = [1];
    for (let i = 0; i < nsym; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }
  function rsEncode(data, nsym) {
    const gen = rsGenPoly(nsym);
    const res = new Uint8Array(data.length + nsym);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
      }
    }
    return res.subarray(data.length);
  }

  // Version specs for ECC level M (15% recovery) V1..V22 (up to ~779 UTF-8 bytes)
  // Format: [ver, size, dataCodewords_M, ecPerBlock_M, blocks_M, alignCoords]
  const QR_VERSIONS_M = [
    null,
    [1, 21, 16, 10, 1, []],
    [2, 25, 28, 16, 1, [6, 18]],
    [3, 29, 44, 26, 1, [6, 22]],
    [4, 33, 64, 18, 2, [6, 26]],
    [5, 37, 86, 24, 2, [6, 30]],
    [6, 41, 108, 16, 4, [6, 34]],
    [7, 45, 124, 18, 4, [6, 22, 38]],
    [8, 49, 154, 22, 4, [6, 24, 42]],
    [9, 53, 182, 22, 5, [6, 26, 46]],
    [10, 57, 216, 26, 5, [6, 28, 50]],
    [11, 61, 254, 30, 5, [6, 30, 54]],
    [12, 65, 290, 22, 8, [6, 32, 58]],
    [13, 69, 334, 22, 9, [6, 34, 62]],
    [14, 73, 365, 24, 9, [6, 26, 46, 66]],
    [15, 77, 415, 24, 10, [6, 26, 48, 70]],
    [16, 81, 453, 28, 10, [6, 26, 50, 74]],
    [17, 85, 507, 28, 11, [6, 30, 54, 78]],
    [18, 89, 563, 26, 13, [6, 30, 56, 82]],
    [19, 93, 627, 26, 14, [6, 30, 58, 86]],
    [20, 97, 669, 26, 16, [6, 34, 62, 90]],
    [21, 101, 714, 26, 17, [6, 28, 50, 72, 94]],
    [22, 105, 782, 28, 17, [6, 26, 50, 74, 98]]
  ];

  // BCH format string (ECC M = 00, mask 0..7)
  const FORMAT_INFOS_M = [
    0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0
  ];

  function generateQrMatrix(text) {
    const rawStr = String(text ?? '');
    if (!rawStr.length) {
      throw new Error('QR payload cannot be empty.');
    }
    const utf8 = new TextEncoder().encode(rawStr);
    let spec = null;
    for (let v = 1; v < QR_VERSIONS_M.length; v++) {
      const s = QR_VERSIONS_M[v];
      const hdrBits = v <= 9 ? 12 : 20;
      const capBytes = Math.floor((s[2] * 8 - hdrBits) / 8);
      if (utf8.length <= capBytes) { spec = s; break; }
    }
    if (!spec) {
      throw new Error(`QR payload (${utf8.length} bytes) exceeds max V22 capacity (779 UTF-8 bytes).`);
    }
    const payload = utf8;

    const [ver, size, totalDataCw, ecPerBlock, numBlocks, align] = spec;

    // Encode Byte mode bit stream
    const bits = [];
    const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    pushBits(0b0100, 4); // Byte mode
    pushBits(payload.length, ver <= 9 ? 8 : 16);
    for (const b of payload) pushBits(b, 8);
    const maxDataBits = totalDataCw * 8;
    for (let i = 0; i < 4 && bits.length < maxDataBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (bits.length < maxDataBits) { pushBits(padBytes[pIdx++ & 1], 8); }

    const dataCw = new Uint8Array(totalDataCw);
    for (let i = 0; i < totalDataCw; i++) {
      let val = 0;
      for (let b = 0; b < 8; b++) val = (val << 1) | bits[i * 8 + b];
      dataCw[i] = val;
    }

    // Split into blocks & compute RS ECC
    const baseLen = Math.floor(totalDataCw / numBlocks);
    const extraBlocks = totalDataCw % numBlocks;
    const dataBlocks = [];
    const ecBlocks = [];
    let ptr = 0;
    for (let b = 0; b < numBlocks; b++) {
      const len = baseLen + (b >= numBlocks - extraBlocks ? 1 : 0);
      const blk = dataCw.subarray(ptr, ptr + len);
      ptr += len;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecPerBlock));
    }

    const interleaved = [];
    const maxBlkLen = baseLen + (extraBlocks > 0 ? 1 : 0);
    for (let i = 0; i < maxBlkLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) interleaved.push(blk[i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (const ec of ecBlocks) interleaved.push(ec[i]);
    }

    // Initialize grid (-1 = unset, 0 = white, 1 = black) + fixed mask
    const mod = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const fixed = Array.from({ length: size }, () => new Uint8Array(size));

    const setFixed = (r, c, val) => {
      if (r >= 0 && r < size && c >= 0 && c < size) { mod[r][c] = val; fixed[r][c] = 1; }
    };
    const drawFinder = (top, left) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = top + r, cc = left + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const on = (r >= 0 && r <= 6 && c >= 0 && c <= 6) &&
                     (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setFixed(rr, cc, on ? 1 : 0);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    for (const r of align) {
      for (const c of align) {
        if (fixed[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const on = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setFixed(r + dr, c + dc, on ? 1 : 0);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!fixed[6][i]) setFixed(6, i, i % 2 === 0 ? 1 : 0);
      if (!fixed[i][6]) setFixed(i, 6, i % 2 === 0 ? 1 : 0);
    }

    // Dark module + reserve format info
    setFixed(size - 8, 8, 1);
    for (let i = 0; i < 9; i++) {
      if (!fixed[8][i]) { mod[8][i] = 0; fixed[8][i] = 1; }
      if (!fixed[i][8]) { mod[i][8] = 0; fixed[i][8] = 1; }
    }
    for (let i = 0; i < 8; i++) {
      if (!fixed[8][size - 1 - i]) { mod[8][size - 1 - i] = 0; fixed[8][size - 1 - i] = 1; }
      if (!fixed[size - 1 - i][8]) { mod[size - 1 - i][8] = 0; fixed[size - 1 - i][8] = 1; }
    }

    // Version info for >= 7
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const verBits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (verBits >>> i) & 1;
        const a = Math.floor(i / 3), b = size - 11 + (i % 3);
        setFixed(a, b, bit); setFixed(b, a, bit);
      }
    }

    // Place zig-zag data bits
    const allBits = [];
    for (const byte of interleaved) {
      for (let b = 7; b >= 0; b--) allBits.push((byte >>> b) & 1);
    }
    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = upward ? (size - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!fixed[r][c]) {
            mod[r][c] = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    // Test masks 0..7 and pick lowest ISO 18004 4-rule penalty
    const maskPred = [
      (r, c) => (r + c) % 2 === 0,
      (r, c) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
      (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
      (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0
    ];

    const applyMaskAndFormat = (mIdx) => {
      const grid = mod.map((row, r) => row.map((v, c) => fixed[r][c] ? v : (v ^ (maskPred[mIdx](r, c) ? 1 : 0))));
      const fmt = FORMAT_INFOS_M[mIdx];
      // ISO 18004 format information: bits 14 (MSB) down to 0 (LSB)
      for (let i = 0; i < 6; i++) grid[8][i] = (fmt >>> (14 - i)) & 1;
      grid[8][7] = (fmt >>> 8) & 1;
      grid[8][8] = (fmt >>> 7) & 1;
      grid[7][8] = (fmt >>> 6) & 1;
      for (let i = 0; i < 6; i++) grid[5 - i][8] = (fmt >>> (5 - i)) & 1;

      for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = (fmt >>> (14 - i)) & 1;
      for (let i = 0; i < 8; i++) grid[8][size - 8 + i] = (fmt >>> (7 - i)) & 1;
      return grid;
    };

    const scoreGrid = (g) => {
      let p = 0;
      let darkCount = 0;
      // Rule 1: Runs of >=5 same color + dark module count
      for (let r = 0; r < size; r++) {
        let run = 1;
        if (g[r][0] === 1) darkCount++;
        for (let c = 1; c < size; c++) {
          if (g[r][c] === 1) darkCount++;
          if (g[r][c] === g[r][c - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; }
          else run = 1;
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (g[r][c] === g[r - 1][c]) { run++; if (run === 5) p += 3; else if (run > 5) p++; }
          else run = 1;
        }
      }
      // Rule 2: 2x2 same color blocks
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = g[r][c];
          if (g[r][c + 1] === v && g[r + 1][c] === v && g[r + 1][c + 1] === v) p += 3;
        }
      }
      // Rule 3: Finder-like 1:1:3:1:1 patterns flanked by 4 light modules
      const patA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
      const patB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c <= size - 11; c++) {
          let mA = true, mB = true;
          for (let k = 0; k < 11; k++) {
            if (g[r][c + k] !== patA[k]) mA = false;
            if (g[r][c + k] !== patB[k]) mB = false;
          }
          if (mA || mB) p += 40;
        }
      }
      for (let c = 0; c < size; c++) {
        for (let r = 0; r <= size - 11; r++) {
          let mA = true, mB = true;
          for (let k = 0; k < 11; k++) {
            if (g[r + k][c] !== patA[k]) mA = false;
            if (g[r + k][c] !== patB[k]) mB = false;
          }
          if (mA || mB) p += 40;
        }
      }
      // Rule 4: Dark/light ratio balance
      const darkPct = (darkCount * 100) / (size * size);
      p += Math.floor(Math.abs(darkPct - 50) / 5) * 10;
      return p;
    };

    let bestGrid = applyMaskAndFormat(0), bestScore = scoreGrid(bestGrid);
    for (let m = 1; m < 8; m++) {
      const g = applyMaskAndFormat(m);
      const sc = scoreGrid(g);
      if (sc < bestScore) { bestScore = sc; bestGrid = g; }
    }
    return bestGrid;
  }

  function drawQrToCanvas(canvas, text, { sizePx = 320, fg = '#000000', bg = '#ffffff', quiet = 4 } = {}) {
    const matrix = generateQrMatrix(text);
    const n = matrix.length;
    const total = n + quiet * 2;
    canvas.width = sizePx; canvas.height = sizePx;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, sizePx, sizePx);
    const cell = sizePx / total;
    ctx.fillStyle = fg;
    for (let r = 0; r < n; r++) {
      const y0 = Math.round((r + quiet) * cell);
      const h = Math.round((r + 1 + quiet) * cell) - y0;
      for (let c = 0; c < n; c++) {
        if (matrix[r][c]) {
          const x0 = Math.round((c + quiet) * cell);
          const w = Math.round((c + 1 + quiet) * cell) - x0;
          ctx.fillRect(x0, y0, w, h);
        }
      }
    }
    return matrix;
  }

  function qrToSvg(text, { sizePx = 320, fg = '#000000', bg = '#ffffff', quiet = 4 } = {}) {
    const m = generateQrMatrix(text);
    const n = m.length;
    const total = n + quiet * 2;
    let rects = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (m[r][c]) rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`;
      }
    }
    const safeColor = (c, fallback) => {
      const s = String(c || '').trim();
      return /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,20}|rgba?\(\s*[\d.\s,%]+\)|hsla?\(\s*[\d.\s,%]+\))$/.test(s) ? s : fallback;
    };
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${safeColor(bg, '#ffffff')}"/><g fill="${safeColor(fg, '#000000')}">${rects}</g></svg>`;
  }

  // ---------------- 2. LINEAR BARCODES ----------------
  const CODE128_PATTERNS = [
    "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
    "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
    "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
    "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
    "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
    "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
    "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
    "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
    "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
    "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
    "114131","311141","411131","211412","211214","211232","2331112"
  ];
  const EAN_L = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
  const EAN_G = ["0100111","0110011","0011011","0100001","0011101","0111001","0000101","0010001","0001001","0010111"];
  const EAN_R = ["1110010","1100110","1101100","1000010","1011100","1001110","1010000","1000100","1001000","1110100"];
  const EAN_PARITY = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
  const CODE39_MAP = {
    '0':'101001101101','1':'110100101011','2':'101100101011','3':'110110010101','4':'101001101011',
    '5':'110100110101','6':'101100110101','7':'101001011011','8':'110100101101','9':'101100101101',
    'A':'110101001011','B':'101101001011','C':'110110100101','D':'101011001011','E':'110101100101',
    'F':'101101100101','G':'101010011011','H':'110101001101','I':'101101001101','J':'101011001101',
    'K':'110101010011','L':'101101010011','M':'110110101001','N':'101011010011','O':'110101101001',
    'P':'101101101001','Q':'101010110011','R':'110101011001','S':'101101011001','T':'101011011001',
    'U':'110010101011','V':'100110101011','W':'110011010101','X':'100101101011','Y':'110010110101',
    'Z':'100110110101','-':'100101011011','.':'110010101101',' ':'100110101101','$':'100100100101',
    '/':'100100101001','+':'100101001001','%':'101001001001','*':'100101101101'
  };

  function encodeBarcodeBits(value, format = 'code128') {
    const fmt = format.toLowerCase();
    if (fmt === 'ean13' || fmt === 'ean-13') {
      const raw = String(value ?? '').trim();
      if (!/^\d{12,13}$/.test(raw)) throw new Error('EAN-13 requires exactly 12 digits (check digit calculated) or 13 digits (check digit validated).');
      const d = raw.slice(0, 12).split('').map(Number);
      const sum = d.reduce((s, v, idx) => s + v * (idx % 2 === 0 ? 1 : 3), 0);
      const chk = (10 - (sum % 10)) % 10;
      if (raw.length === 13 && Number(raw[12]) !== chk) throw new Error(`Invalid EAN-13 check digit (expected ${chk}, received ${raw[12]}).`);
      const digits = [...d, chk];
      const par = EAN_PARITY[digits[0]];
      let bits = '101';
      for (let i = 1; i <= 6; i++) bits += (par[i - 1] === 'L' ? EAN_L : EAN_G)[digits[i]];
      bits += '01010';
      for (let i = 7; i <= 12; i++) bits += EAN_R[digits[i]];
      bits += '101';
      return { bits, label: digits.join('') };
    }
    if (fmt === 'upca' || fmt === 'upc-a') {
      const raw = String(value ?? '').trim();
      if (!/^\d{11,12}$/.test(raw)) throw new Error('UPC-A requires exactly 11 digits (check digit calculated) or 12 digits (check digit validated).');
      const d = raw.slice(0, 11).split('').map(Number);
      const sum = d.reduce((s, v, idx) => s + v * (idx % 2 === 0 ? 3 : 1), 0);
      const chk = (10 - (sum % 10)) % 10;
      if (raw.length === 12 && Number(raw[11]) !== chk) throw new Error(`Invalid UPC-A check digit (expected ${chk}, received ${raw[11]}).`);
      const digits = [...d, chk];
      let bits = '101';
      for (let i = 0; i < 6; i++) bits += EAN_L[digits[i]];
      bits += '01010';
      for (let i = 6; i < 12; i++) bits += EAN_R[digits[i]];
      bits += '101';
      return { bits, label: digits.join('') };
    }
    if (fmt === 'ean8' || fmt === 'ean-8') {
      const raw = String(value ?? '').trim();
      if (!/^\d{7,8}$/.test(raw)) throw new Error('EAN-8 requires exactly 7 digits (check digit calculated) or 8 digits (check digit validated).');
      const d = raw.slice(0, 7).split('').map(Number);
      const sum = d.reduce((s, v, idx) => s + v * (idx % 2 === 0 ? 3 : 1), 0);
      const chk = (10 - (sum % 10)) % 10;
      if (raw.length === 8 && Number(raw[7]) !== chk) throw new Error(`Invalid EAN-8 check digit (expected ${chk}, received ${raw[7]}).`);
      const digits = [...d, chk];
      let bits = '101';
      for (let i = 0; i < 4; i++) bits += EAN_L[digits[i]];
      bits += '01010';
      for (let i = 4; i < 8; i++) bits += EAN_R[digits[i]];
      bits += '101';
      return { bits, label: digits.join('') };
    }
    if (fmt === 'code39' || fmt === 'code-39') {
      const raw = String(value ?? '');
      if (!raw.length) throw new Error('Code 39 barcode value cannot be empty.');
      const upper = raw.toUpperCase();
      if (/[^0-9A-Z\-. $/+%]/.test(upper)) {
        const bad = Array.from(new Set(upper.match(/[^0-9A-Z\-. $/+%]/g) || [])).join(', ');
        throw new Error(`Code 39 does not support character(s): ${bad}`);
      }
      const txt = '*' + upper + '*';
      let bits = '';
      for (let i = 0; i < txt.length; i++) {
        bits += CODE39_MAP[txt[i]] + '0';
      }
      return { bits, label: upper };
    }
    // Default: Code 128B
    const str = String(value ?? '');
    if (!str.length) throw new Error('Code 128B barcode value cannot be empty.');
    const codes = [104]; // Start B
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 32 || c > 126) {
        throw new Error(`Code 128B supports printable ASCII (32–126) only; invalid char at position ${i + 1}.`);
      }
      codes.push(c - 32);
    }
    let checksum = codes[0];
    for (let i = 1; i < codes.length; i++) checksum += codes[i] * i;
    codes.push(checksum % 103);
    codes.push(106); // Stop
    let bits = '';
    for (const c of codes) {
      const pat = CODE128_PATTERNS[c];
      for (let i = 0; i < pat.length; i++) bits += (i % 2 === 0 ? '1' : '0').repeat(parseInt(pat[i], 10));
    }
    return { bits, label: str };
  }

  function renderBarcodeToCanvas(canvas, value, format = 'code128', { width = 420, height = 140, fg = '#000000', bg = '#ffffff' } = {}) {
    const { bits, label } = encodeBarcodeBits(value, format);
    const padX = 24;
    const minW = bits.length * 2 + padX * 2;
    const outW = Math.max(width, minW);
    canvas.width = outW; canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, outW, height);
    const drawW = outW - padX * 2;
    const barW = drawW / bits.length;
    ctx.fillStyle = fg;
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] === '1') {
        const x0 = Math.round(padX + i * barW);
        const x1 = Math.round(padX + (i + 1) * barW);
        ctx.fillRect(x0, 14, Math.max(1, x1 - x0), height - 42);
      }
    }
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, outW / 2, height - 10);
    return { bits, label, width: outW };
  }

  function barcodeToSvg(value, format = 'code128', { width = 420, height = 140, fg = '#000000', bg = '#ffffff' } = {}) {
    const { bits, label } = encodeBarcodeBits(value, format);
    const padX = 24;
    const outW = Math.max(width, bits.length * 2 + padX * 2);
    const barW = (outW - padX * 2) / bits.length;
    let bars = '';
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] === '1') {
        bars += `<rect x="${(padX + i * barW).toFixed(2)}" y="14" width="${Math.max(1, barW).toFixed(2)}" height="${height - 42}"/>`;
      }
    }
    const safeColor = (c, fallback) => {
      const s = String(c || '').trim();
      return /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,20}|rgba?\(\s*[\d.\s,%]+\)|hsla?\(\s*[\d.\s,%]+\))$/.test(s) ? s : fallback;
    };
    const safeFg = safeColor(fg, '#000000');
    const safeBg = safeColor(bg, '#ffffff');
    const safeLabel = String(label || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${height}" viewBox="0 0 ${outW} ${height}"><rect width="${outW}" height="${height}" fill="${safeBg}"/><g fill="${safeFg}">${bars}</g><text x="${outW / 2}" y="${height - 10}" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="15" fill="${safeFg}">${safeLabel}</text></svg>`;
  }

  const api = {
    generateQrMatrix, drawQrToCanvas, qrToSvg,
    encodeBarcodeBits, renderBarcodeToCanvas, barcodeToSvg
  };
  if (typeof window !== 'undefined') window.KitBarcodeQR = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
