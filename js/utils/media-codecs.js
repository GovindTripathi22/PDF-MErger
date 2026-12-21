/**
 * Pure-JS Media Codecs:
 * 1. Animated GIF89a Encoder (6x6x6 Web-Safe+Gray Palette + LZW)
 * 2. Multi-size Windows .ICO Binary Encoder (PNG-in-ICO)
 * 3. RIFF WAV Audio Encoder (16-bit, 24-bit, 32-bit Float)
 * 4. Radix-2 Cooley-Tukey FFT & Audio DSP utilities
 * 5. EXIF / JPEG / PNG Binary Inspector & Lossless Metadata Stripper
 */
(function () {
  // ---------------- 1. GIF89a ENCODER ----------------
  function buildDefaultPalette() {
    // 256-color fixed 6x6x6 cube (216) + 40 grayscale ramp -> fast, high-quality, zero external deps
    const pal = new Uint8Array(256 * 3);
    let idx = 0;
    for (let r = 0; r < 6; r++) {
      for (let g = 0; g < 6; g++) {
        for (let b = 0; b < 6; b++) {
          pal[idx++] = Math.round(r * 51);
          pal[idx++] = Math.round(g * 51);
          pal[idx++] = Math.round(b * 51);
        }
      }
    }
    for (let i = 0; i < 40; i++) {
      const v = Math.round((i / 39) * 255);
      pal[idx++] = v; pal[idx++] = v; pal[idx++] = v;
    }
    return pal;
  }

  function quantizeRgbaToIndices(rgba) {
    const count = rgba.length >> 2;
    const indices = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      const p = i << 2;
      const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
      // Check if nearly grayscale for smooth monochrome gradients
      if (Math.max(r, g, b) - Math.min(r, g, b) <= 6) {
        const gray = Math.round((r + g + b) / 3);
        indices[i] = 216 + Math.min(39, Math.round((gray / 255) * 39));
      } else {
        const rq = Math.round(r / 51), gq = Math.round(g / 51), bq = Math.round(b / 51);
        indices[i] = rq * 36 + gq * 6 + bq;
      }
    }
    return indices;
  }

  function lzwEncode(indices, minCodeSize = 8) {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    const out = [];
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    let dict = new Int32Array(4096 * 256);
    dict.fill(-1);

    let bitBuf = 0, bitCount = 0;
    const emit = (code) => {
      bitBuf |= code << bitCount;
      bitCount += codeSize;
      while (bitCount >= 8) {
        out.push(bitBuf & 0xff);
        bitBuf >>>= 8;
        bitCount -= 8;
      }
    };

    const resetDict = () => {
      dict.fill(-1);
      codeSize = minCodeSize + 1;
      nextCode = eoiCode + 1;
    };

    emit(clearCode);
    if (indices.length === 0) {
      emit(eoiCode);
      if (bitCount > 0) out.push(bitBuf & 0xff);
      return out;
    }

    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const dictKey = (prefix << 8) | k;
      const existing = dict[dictKey];
      if (existing !== -1) {
        prefix = existing;
      } else {
        emit(prefix);
        if (nextCode < 4096) {
          dict[dictKey] = nextCode;
          if (nextCode === (1 << codeSize) && codeSize < 12) codeSize++;
          nextCode++;
        } else {
          emit(clearCode);
          resetDict();
        }
        prefix = k;
      }
    }
    emit(prefix);
    emit(eoiCode);
    if (bitCount > 0) out.push(bitBuf & 0xff);
    return out;
  }

  function encodeAnimatedGif(canvases, delayMs = 250) {
    if (!canvases || canvases.length === 0) throw new Error('No frames provided for GIF');
    const w = Math.max(1, Math.round(canvases[0].width || 1));
    const h = Math.max(1, Math.round(canvases[0].height || 1));
    const palette = buildDefaultPalette();
    const delayCs = Math.max(2, Math.round((Number(delayMs) || 250) / 10));
    const chunks = [];
    const pushStr = (s) => { for (let i = 0; i < s.length; i++) chunks.push(s.charCodeAt(i)); };
    const pushU16 = (v) => { chunks.push(v & 0xff, (v >> 8) & 0xff); };

    // Header + Logical Screen Descriptor
    pushStr('GIF89a');
    pushU16(w); pushU16(h);
    chunks.push(0xF7, 0, 0); // Global color table 256 colors (bit 7 + cr=7 + size=7)
    for (let i = 0; i < palette.length; i++) chunks.push(palette[i]);

    // Netscape 2.0 loop extension
    chunks.push(0x21, 0xFF, 0x0B);
    pushStr('NETSCAPE2.0');
    chunks.push(0x03, 0x01, 0x00, 0x00, 0x00);

    const scratch = document.createElement('canvas');
    scratch.width = w; scratch.height = h;
    const sctx = scratch.getContext('2d');

    for (const c of canvases) {
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, w, h);
      sctx.drawImage(c, 0, 0, w, h);
      const rgba = sctx.getImageData(0, 0, w, h).data;
      const indices = quantizeRgbaToIndices(rgba);

      // Graphic Control Extension
      chunks.push(0x21, 0xF9, 0x04, 0x00);
      pushU16(delayCs);
      chunks.push(0x00, 0x00);

      // Image Descriptor
      chunks.push(0x2C);
      pushU16(0); pushU16(0); pushU16(w); pushU16(h);
      chunks.push(0x00);

      // Image Data LZW
      chunks.push(8);
      const lzw = lzwEncode(indices, 8);
      for (let i = 0; i < lzw.length; i += 255) {
        const sub = lzw.slice(i, i + 255);
        chunks.push(sub.length);
        for (const b of sub) chunks.push(b);
      }
      chunks.push(0x00);
    }

    chunks.push(0x3B); // Trailer
    return new Blob([new Uint8Array(chunks)], { type: 'image/gif' });
  }

  // ---------------- 2. MULTI-SIZE .ICO ENCODER ----------------
  async function canvasesToIcoBlob(sizedPngs) {
    // sizedPngs: array of { size: number, pngBytes: Uint8Array }
    if (!sizedPngs || !sizedPngs.length) throw new Error('No icon frames provided for ICO');
    const count = sizedPngs.length;
    const headerSize = 6 + count * 16;
    const totalPayload = sizedPngs.reduce((s, p) => s + p.pngBytes.length, 0);
    const out = new Uint8Array(headerSize + totalPayload);
    const dv = new DataView(out.buffer);
    dv.setUint16(0, 0, true); // Reserved
    dv.setUint16(2, 1, true); // Type: ICO
    dv.setUint16(4, count, true);

    let offset = headerSize;
    sizedPngs.forEach((entry, idx) => {
      const base = 6 + idx * 16;
      const dim = entry.size >= 256 ? 0 : entry.size;
      out[base] = dim;
      out[base + 1] = dim;
      out[base + 2] = 0;
      out[base + 3] = 0;
      dv.setUint16(base + 4, 1, true);  // planes
      dv.setUint16(base + 6, 32, true); // bpp
      dv.setUint32(base + 8, entry.pngBytes.length, true);
      dv.setUint32(base + 12, offset, true);
      out.set(entry.pngBytes, offset);
      offset += entry.pngBytes.length;
    });
    return new Blob([out], { type: 'image/x-icon' });
  }

  // ---------------- 3. WAV ENCODER & AUDIO DSP ----------------
  function audioBufferToWavBlob(channels, sampleRate, bitDepth = 16) {
    const safeChannels = (channels && channels.length) ? channels : [new Float32Array(1)];
    const numChannels = safeChannels.length;
    const numFrames = Math.max(1, safeChannels[0].length);
    const bd = [16, 24, 32].includes(Number(bitDepth)) ? Number(bitDepth) : 16;
    const sr = Math.max(8000, Math.round(Number(sampleRate) || 22050));
    const bytesPerSample = bd / 8;
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = numFrames * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const dv = new DataView(buffer);

    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF');
    dv.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    dv.setUint32(16, 16, true);
    dv.setUint16(20, bd === 32 ? 3 : 1, true); // 3 = IEEE float, 1 = PCM
    dv.setUint16(22, numChannels, true);
    dv.setUint32(24, sr, true);
    dv.setUint32(28, sr * blockAlign, true);
    dv.setUint16(32, blockAlign, true);
    dv.setUint16(34, bd, true);
    writeStr(36, 'data');
    dv.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < numFrames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const raw = safeChannels[ch][i];
        const s = Number.isFinite(raw) ? Math.max(-1, Math.min(1, raw)) : 0;
        if (bd === 32) {
          dv.setFloat32(offset, s, true);
        } else if (bd === 24) {
          const v = Math.round(s * 8388607);
          dv.setUint8(offset, v & 0xff);
          dv.setUint8(offset + 1, (v >> 8) & 0xff);
          dv.setUint8(offset + 2, (v >> 16) & 0xff);
        } else {
          dv.setInt16(offset, s < 0 ? Math.round(s * 32768) : Math.round(s * 32767), true);
        }
        offset += bytesPerSample;
      }
    }
    return new Blob([buffer], { type: 'audio/wav' });
  }

  // Cooley-Tukey Radix-2 FFT (auto zero-pads to next power of 2)
  function fftMagnitude(realInput) {
    const rawLen = realInput ? realInput.length : 0;
    let N = 2;
    while (N < rawLen) N <<= 1;
    const re = new Float32Array(N);
    if (rawLen) re.set(realInput.subarray ? realInput.subarray(0, N) : realInput);
    const im = new Float32Array(N);
    let j = 0;
    for (let i = 1; i < N; i++) {
      let bit = N >> 1;
      while (j & bit) { j ^= bit; bit >>= 1; }
      j ^= bit;
      if (i < j) { const tr = re[i]; re[i] = re[j]; re[j] = tr; }
    }
    for (let len = 2; len <= N; len <<= 1) {
      const ang = -2 * Math.PI / len;
      const wlenRe = Math.cos(ang), wlenIm = Math.sin(ang);
      for (let i = 0; i < N; i += len) {
        let wRe = 1, wIm = 0;
        for (let k = 0; k < len >> 1; k++) {
          const uRe = re[i + k], uIm = im[i + k];
          const vRe = re[i + k + (len >> 1)] * wRe - im[i + k + (len >> 1)] * wIm;
          const vIm = re[i + k + (len >> 1)] * wIm + im[i + k + (len >> 1)] * wRe;
          re[i + k] = uRe + vRe; im[i + k] = uIm + vIm;
          re[i + k + (len >> 1)] = uRe - vRe; im[i + k + (len >> 1)] = uIm - vIm;
          const nwRe = wRe * wlenRe - wIm * wlenIm;
          wIm = wRe * wlenIm + wIm * wlenRe;
          wRe = nwRe;
        }
      }
    }
    const mag = new Float32Array(N >> 1);
    for (let i = 0; i < N >> 1; i++) mag[i] = Math.hypot(re[i], im[i]) / (N >> 1);
    return mag;
  }

  // OLA Time-Scale / Pitch Shift DSP
  function olaTimeStretch(input, factor = 1.0) {
    if (!input || !input.length) return new Float32Array(1);
    const f = Math.max(0.25, Math.min(4.0, Number(factor) || 1.0));
    if (Math.abs(f - 1.0) < 0.01 || input.length < 128) return new Float32Array(input);
    const winSize = Math.min(1024, Math.max(64, 1 << Math.floor(Math.log2(input.length / 2))));
    const hopOut = Math.max(8, Math.round(winSize / 4));
    const hopIn = Math.max(4, Math.round(hopOut * f));
    const outLen = Math.max(winSize, Math.round(input.length / f));
    const out = new Float32Array(outLen);
    const norm = new Float32Array(outLen);
    const hann = new Float32Array(winSize);
    for (let i = 0; i < winSize; i++) hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winSize - 1)));

    let inPos = 0, outPos = 0;
    while (inPos < input.length && outPos < outLen) {
      const copyLen = Math.min(winSize, input.length - inPos, outLen - outPos);
      if (copyLen < 2) break;
      for (let i = 0; i < copyLen; i++) {
        const w = copyLen === winSize ? hann[i] : 0.5 * (1 - Math.cos((2 * Math.PI * i) / (copyLen - 1)));
        out[outPos + i] += input[inPos + i] * w;
        norm[outPos + i] += w;
      }
      if (inPos + winSize > input.length || outPos + winSize > outLen) break;
      inPos += hopIn;
      outPos += hopOut;
    }
    for (let i = 0; i < outLen; i++) {
      if (norm[i] > 1e-4) out[i] /= norm[i];
    }
    return out;
  }

  function resampleLinear(input, ratio) {
    if (!input || !input.length) return new Float32Array(1);
    const r = Math.max(0.1, Math.min(8.0, Number(ratio) || 1.0));
    const outLen = Math.max(1, Math.round(input.length / r));
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const idx = i * r;
      const i0 = Math.floor(idx);
      const frac = idx - i0;
      const s0 = input[Math.min(input.length - 1, i0)] || 0;
      const s1 = input[Math.min(input.length - 1, i0 + 1)] || 0;
      out[i] = s0 + (s1 - s0) * frac;
    }
    return out;
  }

  // ---------------- 4. EXIF / JPEG / PNG METADATA ----------------
  function parseImageMetadata(bytes) {
    if (!bytes || bytes.length < 4) return { format: 'Unknown', size: bytes ? bytes.length : 0, tags: {}, gps: null, chunks: [] };
    const info = { format: 'Unknown', size: bytes.length, tags: {}, gps: null, chunks: [] };
    if (bytes[0] === 0xFF && bytes[1] === 0xD8) {
      info.format = 'JPEG';
      let pos = 2;
      while (pos + 4 < bytes.length) {
        if (bytes[pos] !== 0xFF) break;
        const marker = bytes[pos + 1];
        if (marker === 0xDA || marker === 0xD9) break;
        const segLen = (bytes[pos + 2] << 8) | bytes[pos + 3];
        if (segLen < 2) break;
        if (marker === 0xE1 && pos + 10 < bytes.length) {
          const header = String.fromCharCode(...bytes.subarray(pos + 4, pos + 10));
          if (header.startsWith('Exif\0')) {
            info.hasExif = true;
            const tiffStart = pos + 10;
            const little = bytes[tiffStart] === 0x49 && bytes[tiffStart + 1] === 0x49;
            const dv = new DataView(bytes.buffer, bytes.byteOffset + tiffStart, Math.min(segLen - 8, bytes.length - tiffStart));
            try {
              const firstIfd = dv.getUint32(4, little);
              const visitedIfds = new Set();
              const readTags = (ifdOff) => {
                if (visitedIfds.has(ifdOff) || ifdOff + 2 >= dv.byteLength) return;
                visitedIfds.add(ifdOff);
                const count = dv.getUint16(ifdOff, little);
                const TAG_NAMES = {
                  0x010F: 'Make', 0x0110: 'Model', 0x0112: 'Orientation', 0x0131: 'Software',
                  0x0132: 'DateTime', 0x8769: 'ExifIFDPointer', 0x8825: 'GPSInfoIFDPointer',
                  0x829A: 'ExposureTime', 0x829D: 'FNumber', 0x8827: 'ISO', 0x9003: 'DateTimeOriginal'
                };
                for (let i = 0; i < count; i++) {
                  const ent = ifdOff + 2 + i * 12;
                  if (ent + 12 > dv.byteLength) break;
                  const tag = dv.getUint16(ent, little);
                  const type = dv.getUint16(ent + 2, little);
                  const cnt = dv.getUint32(ent + 4, little);
                  const valOff = dv.getUint32(ent + 8, little);
                  const name = TAG_NAMES[tag];
                  if (tag === 0x8769) readTags(valOff);
                  else if (tag === 0x8825) { info.gps = { rawOffset: valOff }; info.tags['GPS'] = 'Present (coordinates embedded)'; }
                  else if (name && type === 2 && cnt > 0 && cnt < 256) {
                    const ptr = cnt <= 4 ? (ent + 8) : valOff;
                    if (ptr + cnt <= dv.byteLength) {
                      info.tags[name] = String.fromCharCode(...new Uint8Array(dv.buffer, dv.byteOffset + ptr, cnt)).replace(/\0+$/, '');
                    }
                  } else if (name && type === 3) {
                    info.tags[name] = dv.getUint16(ent + 8, little);
                  }
                }
              };
              readTags(firstIfd);
            } catch (e) {}
          }
        } else if (marker === 0xFE) {
          info.tags['Comment'] = new TextDecoder().decode(bytes.subarray(pos + 4, Math.min(bytes.length, pos + 2 + segLen)));
        }
        pos += 2 + segLen;
      }
    } else if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
      info.format = 'PNG';
      let pos = 8;
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
      while (pos + 12 <= bytes.length) {
        const len = dv.getUint32(pos, false);
        if (pos + 12 + len > bytes.length) break;
        const type = String.fromCharCode(...bytes.subarray(pos + 4, pos + 8));
        info.chunks.push(type);
        if (type === 'IHDR' && len >= 8) {
          info.width = dv.getUint32(pos + 8, false);
          info.height = dv.getUint32(pos + 12, false);
        } else if (type === 'tEXt' || type === 'iTXt') {
          info.tags[`PNG:${type}`] = new TextDecoder().decode(bytes.subarray(pos + 8, pos + 8 + len)).replace(/\0/g, ': ');
        } else if (type === 'eXIf') {
          info.hasExif = true;
          info.tags['eXIf'] = `${len} bytes`;
        }
        pos += 12 + len;
        if (type === 'IEND') break;
      }
    } else if (bytes.length >= 12 && String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP') {
      info.format = 'WebP';
    }
    return info;
  }

  function stripImageMetadataLossless(bytes) {
    // JPEG: copy SOI and all segments except APP1..APP13 (except APP0 JFIF & APP2 ICC if desired, strip APP1/EXIF/XMP & COM 0xFE)
    if (bytes[0] === 0xFF && bytes[1] === 0xD8) {
      const out = [bytes.subarray(0, 2)];
      let pos = 2;
      while (pos < bytes.length) {
        if (bytes[pos] !== 0xFF) { out.push(bytes.subarray(pos)); break; }
        const marker = bytes[pos + 1];
        if (marker === 0xDA) { // Start of Scan -> copy remainder verbatim
          out.push(bytes.subarray(pos));
          break;
        }
        if (marker === 0xD9) { out.push(bytes.subarray(pos, pos + 2)); break; }
        const len = (bytes[pos + 2] << 8) | bytes[pos + 3];
        if (len < 2) break;
        const segEnd = Math.min(bytes.length, pos + 2 + len);
        // Strip APP1(0xE1 EXIF/XMP), APP13(0xED IPTC), COM(0xFE)
        if (marker !== 0xE1 && marker !== 0xED && marker !== 0xFE) {
          out.push(bytes.subarray(pos, segEnd));
        }
        pos = segEnd;
      }
      const total = out.reduce((s, a) => s + a.length, 0);
      const res = new Uint8Array(total);
      let off = 0;
      for (const part of out) { res.set(part, off); off += part.length; }
      return { bytes: res, mime: 'image/jpeg', stripped: true };
    }
    // PNG: strip tEXt, zTXt, iTXt, eXIf, tIME chunks losslessly
    if (bytes[0] === 0x89 && bytes[1] === 0x50) {
      const out = [bytes.subarray(0, 8)];
      let pos = 8;
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
      const STRIP = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);
      while (pos + 12 <= bytes.length) {
        const len = dv.getUint32(pos, false);
        const type = String.fromCharCode(...bytes.subarray(pos + 4, pos + 8));
        if (pos + 12 + len > bytes.length) break;
        const end = pos + 12 + len;
        if (!STRIP.has(type)) out.push(bytes.subarray(pos, end));
        pos = end;
        if (type === 'IEND') break;
      }
      const total = out.reduce((s, a) => s + a.length, 0);
      const res = new Uint8Array(total);
      let off = 0;
      for (const part of out) { res.set(part, off); off += part.length; }
      return { bytes: res, mime: 'image/png', stripped: true };
    }
    return { bytes, mime: 'image/webp', stripped: false };
  }

  const api = {
    encodeAnimatedGif, canvasesToIcoBlob, audioBufferToWavBlob,
    fftMagnitude, olaTimeStretch, resampleLinear,
    parseImageMetadata, stripImageMetadataLossless
  };
  if (typeof window !== 'undefined') window.KitMediaCodecs = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
