/**
 * PDFZen Client-Side ISO 32000-1 Standard Security Handler (RC4-128, V=2, R=3)
 * Works in browser (window.PdfSecurity) and Node.js (module.exports).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.PdfSecurity = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PADDING = Uint8Array.from([
    0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41,
    0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08,
    0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80,
    0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A
  ]);

  // Pure-JS RFC 1321 MD5 returning 16-byte Uint8Array
  function md5(bytes) {
    const msg = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const origLenBits = BigInt(msg.length) * 8n;
    const withOne = msg.length + 1;
    const padLen = (56 - (withOne % 64) + 64) % 64;
    const padded = new Uint8Array(withOne + padLen + 8);
    padded.set(msg, 0);
    padded[msg.length] = 0x80;
    const dv = new DataView(padded.buffer, padded.byteOffset, padded.byteLength);
    dv.setBigUint64(padded.length - 8, origLenBits, true);

    const S = [
      7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
      5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20,
      4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
      6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
    ];
    const K = new Uint32Array(64);
    for (let i = 0; i < 64; i++) {
      K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
    }

    let a0 = 0x67452301 >>> 0;
    let b0 = 0xefcdab89 >>> 0;
    let c0 = 0x98badcfe >>> 0;
    let d0 = 0x10325476 >>> 0;

    for (let offset = 0; offset < padded.length; offset += 64) {
      const M = new Uint32Array(16);
      for (let j = 0; j < 16; j++) {
        M[j] = dv.getUint32(offset + j * 4, true);
      }
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) {
          F = (B & C) | ((~B) & D);
          g = i;
        } else if (i < 32) {
          F = (D & B) | ((~D) & C);
          g = (5 * i + 1) % 16;
        } else if (i < 48) {
          F = B ^ C ^ D;
          g = (3 * i + 5) % 16;
        } else {
          F = C ^ (B | (~D));
          g = (7 * i) % 16;
        }
        const sum = (A + (F >>> 0) + K[i] + M[g]) >>> 0;
        const shift = S[i];
        const rot = ((sum << shift) | (sum >>> (32 - shift))) >>> 0;
        A = D;
        D = C;
        C = B;
        B = (B + rot) >>> 0;
      }
      a0 = (a0 + A) >>> 0;
      b0 = (b0 + B) >>> 0;
      c0 = (c0 + C) >>> 0;
      d0 = (d0 + D) >>> 0;
    }

    const out = new Uint8Array(16);
    const outDv = new DataView(out.buffer);
    outDv.setUint32(0, a0, true);
    outDv.setUint32(4, b0, true);
    outDv.setUint32(8, c0, true);
    outDv.setUint32(12, d0, true);
    return out;
  }

  function rc4(key, data) {
    const s = new Uint8Array(256);
    for (let i = 0; i < 256; i++) s[i] = i;
    let j = 0;
    for (let i = 0; i < 256; i++) {
      j = (j + s[i] + key[i % key.length]) & 0xff;
      const tmp = s[i];
      s[i] = s[j];
      s[j] = tmp;
    }
    const out = new Uint8Array(data.length);
    let i = 0;
    j = 0;
    for (let k = 0; k < data.length; k++) {
      i = (i + 1) & 0xff;
      j = (j + s[i]) & 0xff;
      const tmp = s[i];
      s[i] = s[j];
      s[j] = tmp;
      out[k] = data[k] ^ s[(s[i] + s[j]) & 0xff];
    }
    return out;
  }

  function concatBytes(...arrays) {
    const total = arrays.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const a of arrays) {
      out.set(a, off);
      off += a.length;
    }
    return out;
  }

  function toHex(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) {
      s += bytes[i].toString(16).padStart(2, '0').toUpperCase();
    }
    return s;
  }

  function randomBytes16() {
    const buf = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(buf);
      return buf;
    }
    for (let i = 0; i < 16; i++) {
      buf[i] = Math.floor(Math.random() * 256);
    }
    return buf;
  }

  function padPassword(pw) {
    const raw = typeof TextEncoder !== 'undefined'
      ? new TextEncoder().encode(String(pw || ''))
      : Uint8Array.from(String(pw || ''), ch => ch.charCodeAt(0) & 0xff);
    const out = new Uint8Array(32);
    const copyLen = Math.min(32, raw.length);
    out.set(raw.subarray(0, copyLen), 0);
    if (copyLen < 32) {
      out.set(PADDING.subarray(0, 32 - copyLen), copyLen);
    }
    return out;
  }

  function computePermissionFlags(opts = {}) {
    const allowPrint = opts.allowPrint !== false;
    const allowCopy = opts.allowCopy !== false;
    const allowModify = opts.allowModify !== false;
    // ISO 32000-1 Table 22 permission bits for R=3: reserved bits 7,8,13..32 = 1 (-3904)
    let p = -3904;
    if (allowPrint) p |= (4 | 2048);
    if (allowModify) p |= (8 | 32 | 256 | 1024);
    if (allowCopy) p |= (16 | 512);
    return p | 0;
  }

  function computeEncryptionParams({ userPassword, ownerPassword, fileId, permissions }) {
    const idBytes = fileId && fileId.length === 16 ? fileId : randomBytes16();
    const uPad = padPassword(userPassword);
    const oPad = padPassword(ownerPassword || userPassword);
    const P = typeof permissions === 'number' ? (permissions | 0) : computePermissionFlags(permissions || {});
    const pBytes = new Uint8Array([
      P & 0xff,
      (P >>> 8) & 0xff,
      (P >>> 16) & 0xff,
      (P >>> 24) & 0xff
    ]);

    // Algorithm 3: Owner key (/O), R=3
    let oDigest = md5(oPad);
    for (let i = 0; i < 50; i++) {
      oDigest = md5(oDigest.subarray(0, 16));
    }
    let O = rc4(oDigest.subarray(0, 16), uPad);
    for (let i = 1; i <= 19; i++) {
      const k = new Uint8Array(16);
      for (let b = 0; b < 16; b++) k[b] = oDigest[b] ^ i;
      O = rc4(k, O);
    }

    // Algorithm 2: File encryption key (128-bit), R=3
    let keyDigest = md5(concatBytes(uPad, O, pBytes, idBytes));
    for (let i = 0; i < 50; i++) {
      keyDigest = md5(keyDigest.subarray(0, 16));
    }
    const fileKey = keyDigest.subarray(0, 16);

    // Algorithm 5: User hash (/U), R=3
    let uDigest = md5(concatBytes(PADDING, idBytes));
    uDigest = rc4(fileKey, uDigest);
    for (let i = 1; i <= 19; i++) {
      const k = new Uint8Array(16);
      for (let b = 0; b < 16; b++) k[b] = fileKey[b] ^ i;
      uDigest = rc4(k, uDigest);
    }
    const U = new Uint8Array(32);
    U.set(uDigest.subarray(0, 16), 0);
    // Trailing 16 bytes arbitrary padding

    return { O, U, P, fileKey, fileId: idBytes };
  }

  function deriveObjectKey(fileKey, objNum, genNum) {
    const suffix = new Uint8Array([
      objNum & 0xff,
      (objNum >>> 8) & 0xff,
      (objNum >>> 16) & 0xff,
      genNum & 0xff,
      (genNum >>> 8) & 0xff
    ]);
    return md5(concatBytes(fileKey, suffix));
  }

  function bytesToLatin1(bytes) {
    const chunkSize = 0x8000;
    const parts = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return parts.join('');
  }

  function latin1ToBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      out[i] = str.charCodeAt(i) & 0xff;
    }
    return out;
  }

  function decodePdfLiteralString(bodyStr) {
    const out = [];
    for (let i = 0; i < bodyStr.length; i++) {
      const ch = bodyStr[i];
      if (ch !== '\\') {
        out.push(ch.charCodeAt(0) & 0xff);
        continue;
      }
      i++;
      if (i >= bodyStr.length) break;
      const esc = bodyStr[i];
      if (esc === 'n') out.push(10);
      else if (esc === 'r') out.push(13);
      else if (esc === 't') out.push(9);
      else if (esc === 'b') out.push(8);
      else if (esc === 'f') out.push(12);
      else if (esc === '(' || esc === ')' || esc === '\\') out.push(esc.charCodeAt(0));
      else if (esc === '\r') {
        if (bodyStr[i + 1] === '\n') i++;
      } else if (esc === '\n') {
        // Line continuation: skip
      } else if (esc >= '0' && esc <= '7') {
        let oct = esc;
        if (i + 1 < bodyStr.length && bodyStr[i + 1] >= '0' && bodyStr[i + 1] <= '7') {
          oct += bodyStr[++i];
          if (i + 1 < bodyStr.length && bodyStr[i + 1] >= '0' && bodyStr[i + 1] <= '7') {
            oct += bodyStr[++i];
          }
        }
        out.push(parseInt(oct, 8) & 0xff);
      } else {
        out.push(esc.charCodeAt(0) & 0xff);
      }
    }
    return new Uint8Array(out);
  }

  function decodePdfHexString(hexBody) {
    const clean = hexBody.replace(/\s+/g, '');
    const padded = clean.length % 2 === 1 ? clean + '0' : clean;
    const out = new Uint8Array(padded.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16) || 0;
    }
    return out;
  }

  function encryptPdfStringsInSection(sectionStr, objKey) {
    let out = '';
    let i = 0;
    const n = sectionStr.length;
    while (i < n) {
      const ch = sectionStr[i];
      // Preserve PDF comments intact
      if (ch === '%') {
        const nl = sectionStr.indexOf('\n', i);
        if (nl === -1) {
          out += sectionStr.slice(i);
          break;
        }
        out += sectionStr.slice(i, nl + 1);
        i = nl + 1;
        continue;
      }
      // Literal string (...)
      if (ch === '(') {
        let depth = 1;
        let j = i + 1;
        while (j < n && depth > 0) {
          const c = sectionStr[j];
          if (c === '\\') {
            j += 2;
            continue;
          }
          if (c === '(') depth++;
          else if (c === ')') depth--;
          j++;
        }
        const inner = sectionStr.slice(i + 1, j - 1);
        const plainBytes = decodePdfLiteralString(inner);
        const cipher = rc4(objKey, plainBytes);
        out += `<${toHex(cipher)}>`;
        i = j;
        continue;
      }
      // Dictionary delimiters << and >>
      if (ch === '<' && sectionStr[i + 1] === '<') {
        out += '<<';
        i += 2;
        continue;
      }
      if (ch === '>' && sectionStr[i + 1] === '>') {
        out += '>>';
        i += 2;
        continue;
      }
      // Hex string <...>
      if (ch === '<') {
        const closeIdx = sectionStr.indexOf('>', i + 1);
        if (closeIdx !== -1) {
          const innerHex = sectionStr.slice(i + 1, closeIdx);
          const plainBytes = decodePdfHexString(innerHex);
          const cipher = rc4(objKey, plainBytes);
          out += `<${toHex(cipher)}>`;
          i = closeIdx + 1;
          continue;
        }
      }
      out += ch;
      i++;
    }
    return out;
  }

  function findStreamBounds(bodyStr) {
    // Locate dict-top-level 'stream\r\n' or 'stream\n' skipping literal/hex strings
    let i = 0;
    const n = bodyStr.length;
    while (i < n) {
      const ch = bodyStr[i];
      if (ch === '%') {
        const nl = bodyStr.indexOf('\n', i);
        if (nl === -1) break;
        i = nl + 1;
        continue;
      }
      if (ch === '(') {
        let depth = 1;
        i++;
        while (i < n && depth > 0) {
          if (bodyStr[i] === '\\') i += 2;
          else {
            if (bodyStr[i] === '(') depth++;
            else if (bodyStr[i] === ')') depth--;
            i++;
          }
        }
        continue;
      }
      if (ch === '<' && bodyStr[i + 1] === '<') { i += 2; continue; }
      if (ch === '>' && bodyStr[i + 1] === '>') { i += 2; continue; }
      if (ch === '<') {
        const closeIdx = bodyStr.indexOf('>', i + 1);
        if (closeIdx !== -1) { i = closeIdx + 1; continue; }
      }
      if (bodyStr.startsWith('stream', i)) {
        const prev = i === 0 ? ' ' : bodyStr[i - 1];
        const nextChar = bodyStr[i + 6];
        if ((prev === '>' || /\s/.test(prev)) && (nextChar === '\r' || nextChar === '\n')) {
          const dataStart = (nextChar === '\r' && bodyStr[i + 7] === '\n') ? i + 8 : i + 7;
          const dictHeader = bodyStr.slice(0, i);
          const lenMatch = dictHeader.match(/\/Length\s+(\d+)\b/);
          let dataEnd = -1;
          let afterEnd = -1;
          if (lenMatch) {
            const declaredLen = parseInt(lenMatch[1], 10);
            const candidateEnd = dataStart + declaredLen;
            const tail = bodyStr.slice(candidateEnd, candidateEnd + 16);
            if (/^\s*endstream\b/.test(tail)) {
              dataEnd = candidateEnd;
              afterEnd = candidateEnd + tail.indexOf('endstream') + 'endstream'.length;
            }
          }
          if (dataEnd === -1) {
            const endIdx = bodyStr.lastIndexOf('endstream');
            if (endIdx > dataStart) {
              dataEnd = endIdx;
              if (bodyStr[dataEnd - 1] === '\n') dataEnd--;
              if (bodyStr[dataEnd - 1] === '\r') dataEnd--;
              afterEnd = endIdx + 'endstream'.length;
            }
          }
          if (dataEnd >= dataStart) {
            return { dictHeader, dataStart, dataEnd, suffix: bodyStr.slice(afterEnd) };
          }
        }
      }
      i++;
    }
    return null;
  }

  function extractRefFromDict(dictStr, key) {
    const rx = new RegExp(`/${key}\\s+(\\d+\\s+\\d+\\s+R)`);
    const m = dictStr.match(rx);
    return m ? m[1] : null;
  }

  /**
   * Encrypts a classic (non-ObjStm) PDF byte array with ISO 32000-1 RC4-128.
   * For PDF-lib documents, save with `{ useObjectStreams: false }` first before passing here.
   */
  function encryptFlatPdfBytes(rawPdfBytes, options = {}) {
    const userPassword = String(options.userPassword ?? '');
    const ownerPassword = String(options.ownerPassword ?? userPassword);
    if (!userPassword) {
      throw new Error('User password cannot be blank.');
    }

    const bin = bytesToLatin1(rawPdfBytes instanceof Uint8Array ? rawPdfBytes : new Uint8Array(rawPdfBytes));
    if (!bin.startsWith('%PDF-')) {
      throw new Error('Invalid PDF byte header.');
    }

    const headerMatch = bin.match(/^%PDF-\d\.\d[\r\n]+(?:%[^\r\n]*[\r\n]+)?/);
    const headerStr = headerMatch ? headerMatch[0] : '%PDF-1.7\n%\xE2\xE3\xCF\xD3\n';

    const params = computeEncryptionParams({
      userPassword,
      ownerPassword,
      permissions: options.permissions || options
    });

    // Extract indirect objects using a cursor scanner that respects stream /Length
    const objects = new Map();
    let maxObjNum = 0;
    const objStartRx = /(?:^|[\r\n])(\d+)\s+(\d+)\s+obj(?=\s|<<|\[|\(|<|\/)/g;
    let match;
    while ((match = objStartRx.exec(bin)) !== null) {
      const objNum = parseInt(match[1], 10);
      const genNum = parseInt(match[2], 10);
      const bodyStart = match.index + match[0].length;
      if (objNum > maxObjNum) maxObjNum = objNum;

      const objKey = deriveObjectKey(params.fileKey, objNum, genNum);
      const windowEnd = Math.min(bin.length, bodyStart + 65536);
      const headerProbe = bin.slice(bodyStart, windowEnd);
      const streamInfo = findStreamBounds(headerProbe.includes('endstream') ? headerProbe : bin.slice(bodyStart));

      let bodyEnd = -1;
      let newBody = '';
      if (streamInfo && !/endobj\b/.test(streamInfo.dictHeader)) {
        const absDataStart = bodyStart + streamInfo.dataStart;
        const absDataEnd = bodyStart + streamInfo.dataEnd;
        const afterEndstreamIdx = bin.indexOf('endstream', absDataEnd);
        const searchEndObjFrom = afterEndstreamIdx !== -1 ? afterEndstreamIdx + 9 : absDataEnd;
        const endObjIdx = bin.indexOf('endobj', searchEndObjFrom);
        if (endObjIdx !== -1) {
          bodyEnd = endObjIdx + 6;
          const encHeader = encryptPdfStringsInSection(streamInfo.dictHeader, objKey);
          const streamBytes = latin1ToBytes(bin.slice(absDataStart, absDataEnd));
          const encStream = bytesToLatin1(rc4(objKey, streamBytes));
          const between = bin.slice(searchEndObjFrom, endObjIdx);
          newBody = `${encHeader}stream\n${encStream}\nendstream${between}`;
          objStartRx.lastIndex = bodyEnd;
        }
      }

      if (bodyEnd === -1) {
        const endObjIdx = bin.indexOf('endobj', bodyStart);
        if (endObjIdx === -1) continue;
        bodyEnd = endObjIdx + 6;
        const body = bin.slice(bodyStart, endObjIdx);
        newBody = encryptPdfStringsInSection(body, objKey);
        objStartRx.lastIndex = bodyEnd;
      }

      objects.set(objNum, { objNum, genNum, serialized: `${objNum} ${genNum} obj${newBody}endobj\n` });
    }

    if (objects.size === 0) {
      throw new Error('Could not locate PDF indirect objects (ensure useObjectStreams is disabled).');
    }

    // Locate trailer /Root and optional /Info references
    const trailerIdx = bin.lastIndexOf('trailer');
    const trailerSection = trailerIdx !== -1 ? bin.slice(trailerIdx) : bin.slice(-2048);
    let rootRef = extractRefFromDict(trailerSection, 'Root');
    let infoRef = extractRefFromDict(trailerSection, 'Info');
    if (!rootRef) {
      // Fallback: inspect objects for /Type /Catalog
      const rawBinMatches = bin.matchAll(/(\d+)\s+(\d+)\s+obj\b[\s\S]*?\/Type\s*\/Catalog\b/g);
      for (const cm of rawBinMatches) {
        rootRef = `${cm[1]} ${cm[2]} R`;
        break;
      }
    }
    if (!rootRef) {
      throw new Error('Missing PDF Catalog (/Root) reference.');
    }

    const encryptObjNum = maxObjNum + 1;
    const encryptDict =
      `${encryptObjNum} 0 obj\n<<\n` +
      `/Filter /Standard\n` +
      `/V 2\n` +
      `/R 3\n` +
      `/Length 128\n` +
      `/P ${params.P}\n` +
      `/O <${toHex(params.O)}>\n` +
      `/U <${toHex(params.U)}>\n` +
      `>>\nendobj\n`;
    objects.set(encryptObjNum, { objNum: encryptObjNum, genNum: 0, serialized: encryptDict });

    const chunks = [headerStr];
    let byteCursor = headerStr.length;
    const totalSize = encryptObjNum + 1;
    const offsets = new Array(totalSize).fill(null);

    const sortedNums = Array.from(objects.keys()).sort((a, b) => a - b);
    for (const num of sortedNums) {
      const entry = objects.get(num);
      offsets[num] = { offset: byteCursor, gen: entry.genNum };
      chunks.push(entry.serialized);
      byteCursor += entry.serialized.length;
    }

    const startXref = byteCursor;
    const xrefLines = [`xref\n0 ${totalSize}\n`, '0000000000 65535 f \n'];
    for (let i = 1; i < totalSize; i++) {
      const rec = offsets[i];
      if (rec) {
        xrefLines.push(`${String(rec.offset).padStart(10, '0')} ${String(rec.gen).padStart(5, '0')} n \n`);
      } else {
        xrefLines.push('0000000000 65535 f \n');
      }
    }

    const idHex = toHex(params.fileId);
    const trailerLines = [
      'trailer\n<<\n',
      `/Size ${totalSize}\n`,
      `/Root ${rootRef}\n`,
      infoRef ? `/Info ${infoRef}\n` : '',
      `/Encrypt ${encryptObjNum} 0 R\n`,
      `/ID [<${idHex}><${idHex}>]\n`,
      `>>\nstartxref\n${startXref}\n%%EOF\n`
    ];

    chunks.push(xrefLines.join(''), trailerLines.join(''));
    return latin1ToBytes(chunks.join(''));
  }

  /**
   * High-level browser/Node wrapper using PDFLib when available to normalize object streams before encryption.
   */
  async function encryptPdfWithPdfLib(pdfBytes, options = {}, PDFLibInstance = (typeof PDFLib !== 'undefined' ? PDFLib : null)) {
    let flatBytes = pdfBytes instanceof Uint8Array ? pdfBytes : new Uint8Array(pdfBytes);
    if (PDFLibInstance && PDFLibInstance.PDFDocument) {
      const doc = await PDFLibInstance.PDFDocument.load(flatBytes, { ignoreEncryption: true, updateMetadata: false });
      flatBytes = await doc.save({ useObjectStreams: false });
    }
    return encryptPdfStringsAndStreamsSafe(flatBytes, options);
  }

  function encryptPdfStringsAndStreamsSafe(flatBytes, options) {
    return encryptFlatPdfBytes(flatBytes, options);
  }

  return {
    md5,
    rc4,
    padPassword,
    computePermissionFlags,
    computeEncryptionParams,
    deriveObjectKey,
    encryptFlatPdfBytes,
    encryptPdfWithPdfLib
  };
});
