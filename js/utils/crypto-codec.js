/**
 * Pure-JS Cryptography, Hashing, Base32, TOTP, AES-256-GCM, Key Pairs, and JWT Engine
 * 100% Client-Side via Web Crypto API + RFC-compliant pure JS implementations.
 */
(function () {
  const webCrypto = typeof crypto !== 'undefined' ? crypto : (typeof globalThis !== 'undefined' ? globalThis.crypto : null);
  const ENC = new TextEncoder();
  const DEC = new TextDecoder();

  function bytesToHex(bytes) {
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  }
  function hexToBytes(hex) {
    const clean = hex.replace(/[^0-9a-fA-F]/g, '');
    if (clean.length % 2 !== 0) throw new Error('Hex string must have even length');
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
    return out;
  }
  function bytesToBase64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }
  function base64ToBytes(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = clean.length % 4 ? '='.repeat(4 - (clean.length % 4)) : '';
    const bin = atob(clean + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bytesToBase64Url(bytes) {
    return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // RFC 4648 Base32
  const B32_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  function base32Encode(bytes) {
    let bits = 0, val = 0, out = '';
    for (let i = 0; i < bytes.length; i++) {
      val = (val << 8) | bytes[i];
      bits += 8;
      while (bits >= 5) {
        out += B32_ALPHA[(val >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }
    if (bits > 0) out += B32_ALPHA[(val << (5 - bits)) & 31];
    while (out.length % 8 !== 0) out += '=';
    return out;
  }
  function base32Decode(str) {
    const clean = String(str || '').toUpperCase().replace(/[\s=-]+/g, '');
    let bits = 0, val = 0;
    const out = [];
    for (let i = 0; i < clean.length; i++) {
      const idx = B32_ALPHA.indexOf(clean[i]);
      if (idx === -1) throw new Error(`Invalid Base32 character: ${clean[i]}`);
      val = (val << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        out.push((val >>> (bits - 8)) & 255);
        bits -= 8;
      }
    }
    return new Uint8Array(out);
  }

  // RFC 1321 MD5 (Pure JS for legacy checksum compatibility)
  function md5Bytes(inputBytes) {
    const bytes = inputBytes instanceof Uint8Array ? inputBytes : ENC.encode(String(inputBytes));
    const n = bytes.length;
    const wordLen = (((n + 8) >>> 6) + 1) * 16;
    const w = new Uint32Array(wordLen);
    for (let i = 0; i < n; i++) w[i >>> 2] |= bytes[i] << ((i % 4) * 8);
    w[n >>> 2] |= 0x80 << ((n % 4) * 8);
    w[wordLen - 2] = (n * 8) >>> 0;
    w[wordLen - 1] = Math.floor((n * 8) / 4294967296);

    const S = [
      7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
      5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
      4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
      6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21
    ];
    const K = new Uint32Array(64);
    for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296);

    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let i = 0; i < wordLen; i += 16) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let j = 0; j < 64; j++) {
        let f, g;
        if (j < 16) { f = (B & C) | ((~B) & D); g = j; }
        else if (j < 32) { f = (D & B) | ((~D) & C); g = (5 * j + 1) % 16; }
        else if (j < 48) { f = B ^ C ^ D; g = (3 * j + 5) % 16; }
        else { f = C ^ (B | (~D)); g = (7 * j) % 16; }
        const temp = D;
        D = C;
        C = B;
        const x = (A + f + K[j] + w[i + g]) >>> 0;
        const s = S[j];
        B = (B + ((x << s) | (x >>> (32 - s)))) >>> 0;
        A = temp;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const res = new Uint8Array(16);
    const dv = new DataView(res.buffer);
    dv.setUint32(0, a0, true); dv.setUint32(4, b0, true); dv.setUint32(8, c0, true); dv.setUint32(12, d0, true);
    return bytesToHex(res);
  }

  async function hashData(algo, data) {
    const bytes = data instanceof Uint8Array ? data : ENC.encode(String(data));
    if (algo.toUpperCase() === 'MD5') return md5Bytes(bytes);
    const digest = await crypto.subtle.digest(algo.toUpperCase(), bytes);
    return bytesToHex(new Uint8Array(digest));
  }

  async function hmacData(algo, keyStr, data) {
    const key = await crypto.subtle.importKey(
      'raw', ENC.encode(keyStr),
      { name: 'HMAC', hash: { name: algo.toUpperCase() } },
      false, ['sign']
    );
    const bytes = data instanceof Uint8Array ? data : ENC.encode(String(data));
    const sig = await crypto.subtle.sign('HMAC', key, bytes);
    return new Uint8Array(sig);
  }

  // RFC 6238 TOTP
  async function generateTotp(secretB32, { digits = 6, period = 30, algo = 'SHA-1', nowMs = Date.now() } = {}) {
    const keyBytes = base32Decode(secretB32);
    const counter = Math.floor(nowMs / 1000 / period);
    const msg = new Uint8Array(8);
    let tmp = counter;
    for (let i = 7; i >= 0; i--) { msg[i] = tmp & 0xff; tmp = Math.floor(tmp / 256); }
    const cryptoKey = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: { name: algo } }, false, ['sign']);
    const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, msg));
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binCode = ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3];
    const code = (binCode % Math.pow(10, digits)).toString().padStart(digits, '0');
    const remaining = period - (Math.floor(nowMs / 1000) % period);
    return { code, remaining, period, counter };
  }

  // AES-256-GCM + PBKDF2-SHA256
  async function deriveAesKey(password, salt, usages) {
    const baseKey = await crypto.subtle.importKey('raw', ENC.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      usages
    );
  }

  async function aesEncryptBytes(plainBytes, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(password, salt, ['encrypt']);
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
    const cipher = new Uint8Array(cipherBuf);
    // Header: "PZENC1" (6) + salt (16) + iv (12) + ciphertext
    const magic = ENC.encode('PZENC1');
    const out = new Uint8Array(6 + 16 + 12 + cipher.length);
    out.set(magic, 0);
    out.set(salt, 6);
    out.set(iv, 22);
    out.set(cipher, 34);
    return out;
  }

  async function aesDecryptBytes(encBytes, password) {
    if (encBytes.length < 35) throw new Error('Invalid encrypted payload (too short)');
    const magic = DEC.decode(encBytes.subarray(0, 6));
    if (magic !== 'PZENC1') throw new Error('Unrecognized file envelope or corrupted ciphertext');
    const salt = encBytes.subarray(6, 22);
    const iv = encBytes.subarray(22, 34);
    const cipher = encBytes.subarray(34);
    const key = await deriveAesKey(password, salt, ['decrypt']);
    try {
      const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
      return new Uint8Array(plainBuf);
    } catch (e) {
      throw new Error('Decryption failed: wrong password or tampered data');
    }
  }

  async function aesEncryptText(text, password) {
    const out = await aesEncryptBytes(ENC.encode(text), password);
    return bytesToBase64(out);
  }
  async function aesDecryptText(b64, password) {
    const plain = await aesDecryptBytes(base64ToBytes(b64), password);
    return DEC.decode(plain);
  }

  // PEM Formatter
  function toPem(label, derBuffer) {
    const b64 = bytesToBase64(new Uint8Array(derBuffer));
    const lines = b64.match(/.{1,64}/g) || [];
    return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
  }

  function sshString(bytesOrStr) {
    const b = typeof bytesOrStr === 'string' ? ENC.encode(bytesOrStr) : bytesOrStr;
    const out = new Uint8Array(4 + b.length);
    new DataView(out.buffer).setUint32(0, b.length, false);
    out.set(b, 4);
    return out;
  }
  function concatBytes(...arrs) {
    const total = arrs.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const a of arrs) { out.set(a, off); off += a.length; }
    return out;
  }

  async function generateAsymmetricKeyPair(algo = 'Ed25519', modulusLength = 2048, comment = 'pdfzen-user') {
    let keyPair;
    if (algo === 'Ed25519') {
      try {
        keyPair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
      } catch (e) {
        algo = 'ECDSA-P256';
      }
    }
    if (algo === 'ECDSA-P256' || algo === 'ECDSA') {
      keyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    } else if (algo === 'ECDSA-P384') {
      keyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-384' }, true, ['sign', 'verify']);
    } else if (algo === 'RSA') {
      keyPair = await crypto.subtle.generateKey(
        { name: 'RSASSA-PKCS1-v1_5', modulusLength, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
        true,
        ['sign', 'verify']
      );
    }

    const spki = await crypto.subtle.exportKey('spki', keyPair.publicKey);
    const pkcs8 = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
    const jwkPub = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
    const jwkPriv = await crypto.subtle.exportKey('jwk', keyPair.privateKey);

    let sshPub = '';
    if (algo === 'Ed25519') {
      const raw = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey));
      const blob = concatBytes(sshString('ssh-ed25519'), sshString(raw));
      sshPub = `ssh-ed25519 ${bytesToBase64(blob)} ${comment}`;
    } else if (algo === 'RSA') {
      const eBytes = base64ToBytes(jwkPub.e);
      let nBytes = base64ToBytes(jwkPub.n);
      if (nBytes[0] & 0x80) nBytes = concatBytes(new Uint8Array([0]), nBytes);
      const blob = concatBytes(sshString('ssh-rsa'), sshString(eBytes), sshString(nBytes));
      sshPub = `ssh-rsa ${bytesToBase64(blob)} ${comment}`;
    } else {
      const curve = jwkPub.crv === 'P-384' ? 'nistp384' : 'nistp256';
      const x = base64ToBytes(jwkPub.x), y = base64ToBytes(jwkPub.y);
      const point = concatBytes(new Uint8Array([4]), x, y);
      const keyType = `ecdsa-sha2-${curve}`;
      const blob = concatBytes(sshString(keyType), sshString(curve), sshString(point));
      sshPub = `${keyType} ${bytesToBase64(blob)} ${comment}`;
    }

    return {
      algo,
      publicPem: toPem('PUBLIC KEY', spki),
      privatePem: toPem('PRIVATE KEY', pkcs8),
      sshPublicKey: sshPub,
      jwkPublic: JSON.stringify(jwkPub, null, 2),
      jwkPrivate: JSON.stringify(jwkPriv, null, 2),
      keyPair
    };
  }

  // Sign & Decode JWT
  async function signJwt(payloadObj, secretOrKey, alg = 'HS256') {
    const header = { alg, typ: 'JWT' };
    const hB64 = bytesToBase64Url(ENC.encode(JSON.stringify(header)));
    const pB64 = bytesToBase64Url(ENC.encode(JSON.stringify(payloadObj)));
    const signingInput = `${hB64}.${pB64}`;

    if (alg.startsWith('HS')) {
      if (!secretOrKey) throw new Error('Enter a signing secret.');
      const hashName = 'SHA-' + alg.slice(2);
      const sig = await hmacData(hashName, secretOrKey, signingInput);
      return `${signingInput}.${bytesToBase64Url(sig)}`;
    } else if (alg === 'ES256') {
      const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, ENC.encode(signingInput)));
      const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
      return { token: `${signingInput}.${bytesToBase64Url(sig)}`, publicJwk: jwk };
    } else if (alg === 'RS256' || alg === 'PS256') {
      const name = alg === 'PS256' ? 'RSA-PSS' : 'RSASSA-PKCS1-v1_5';
      const kp = await crypto.subtle.generateKey({ name, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
      const signAlg = alg === 'PS256' ? { name, saltLength: 32 } : { name };
      const sig = new Uint8Array(await crypto.subtle.sign(signAlg, kp.privateKey, ENC.encode(signingInput)));
      const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
      return { token: `${signingInput}.${bytesToBase64Url(sig)}`, publicJwk: jwk };
    } else if (alg === 'EdDSA') {
      const kp = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
      const sig = new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, kp.privateKey, ENC.encode(signingInput)));
      const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
      return { token: `${signingInput}.${bytesToBase64Url(sig)}`, publicJwk: jwk };
    }
    throw new Error('Unsupported JWT algorithm: ' + alg);
  }

  function pemToDerBytes(pem) {
    const clean = String(pem || '')
      .replace(/-----BEGIN [A-Z0-9 ]+-----/g, '')
      .replace(/-----END [A-Z0-9 ]+-----/g, '')
      .replace(/\s+/g, '');
    return base64ToBytes(clean);
  }

  async function decodeAndVerifyJwt(token, keyOrSecret = '') {
    const parts = String(token || '').trim().split('.');
    if (parts.length < 2) throw new Error('Invalid JWT format (expected header.payload.signature)');
    const header = JSON.parse(DEC.decode(base64ToBytes(parts[0])));
    const payload = JSON.parse(DEC.decode(base64ToBytes(parts[1])));
    let verified = null;
    const alg = String(header.alg || '');
    const hasSig = parts.length === 3 && parts[2].length > 0;
    const keyInput = typeof keyOrSecret === 'string' ? keyOrSecret.trim() : keyOrSecret;

    if (keyInput && hasSig) {
      const signingInput = `${parts[0]}.${parts[1]}`;
      if (alg.startsWith('HS')) {
        const hashName = 'SHA-' + alg.slice(2);
        const expected = bytesToBase64Url(await hmacData(hashName, String(keyInput), signingInput));
        verified = expected === parts[2];
      } else if (['RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512', 'ES256', 'ES384', 'ES512', 'EdDSA'].includes(alg)) {
        const hashBits = alg.slice(2);
        const hashName = `SHA-${hashBits}`;
        let importAlgo, verifyAlgo;
        if (alg.startsWith('RS')) {
          importAlgo = { name: 'RSASSA-PKCS1-v1_5', hash: hashName };
          verifyAlgo = { name: 'RSASSA-PKCS1-v1_5' };
        } else if (alg.startsWith('PS')) {
          importAlgo = { name: 'RSA-PSS', hash: hashName };
          verifyAlgo = { name: 'RSA-PSS', saltLength: Number(hashBits) / 8 };
        } else if (alg.startsWith('ES')) {
          const crv = hashBits === '256' ? 'P-256' : (hashBits === '384' ? 'P-384' : 'P-521');
          importAlgo = { name: 'ECDSA', namedCurve: crv };
          verifyAlgo = { name: 'ECDSA', hash: hashName };
        } else {
          importAlgo = { name: 'Ed25519' };
          verifyAlgo = { name: 'Ed25519' };
        }
        try {
          let cryptoKey;
          if (typeof keyInput === 'string' && keyInput.includes('BEGIN PUBLIC KEY')) {
            cryptoKey = await webCrypto.subtle.importKey('spki', pemToDerBytes(keyInput), importAlgo, false, ['verify']);
          } else {
            const jwkObj = typeof keyInput === 'string' ? JSON.parse(keyInput) : Object.assign({}, keyInput);
            const pubJwk = Object.assign({}, jwkObj);
            delete pubJwk.d; delete pubJwk.p; delete pubJwk.q; delete pubJwk.dp; delete pubJwk.dq; delete pubJwk.qi; delete pubJwk.oth;
            pubJwk.key_ops = ['verify'];
            cryptoKey = await webCrypto.subtle.importKey('jwk', pubJwk, importAlgo, false, ['verify']);
          }
          verified = await webCrypto.subtle.verify(verifyAlgo, cryptoKey, base64ToBytes(parts[2]), ENC.encode(signingInput));
        } catch (e) {
          verified = false;
        }
      }
    }
    return { header, payload, signature: parts[2] || '', verified };
  }

  // Secure random helpers (safe across arbitrary integer ranges, prevents maxValid === 0 loop)
  function secureRandomInt(min, max) {
    let lo = Number.isFinite(Number(min)) ? Math.floor(Number(min)) : 0;
    let hi = Number.isFinite(Number(max)) ? Math.floor(Number(max)) : lo;
    if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi)) {
      throw new RangeError('secureRandomInt bounds must be safe integers.');
    }
    if (lo > hi) [lo, hi] = [hi, lo];
    const range = BigInt(hi) - BigInt(lo) + 1n;
    if (range <= 1n) return lo;
    if (range <= 0x100000000n) {
      const rNum = Number(range);
      const arr = new Uint32Array(1);
      const maxValid = Math.floor(0x100000000 / rNum) * rNum;
      while (true) {
        crypto.getRandomValues(arr);
        if (arr[0] < maxValid) return lo + (arr[0] % rNum);
      }
    }
    // 53-bit+ safe BigInt rejection sampling
    const maxBig = 1n << 64n;
    const maxValid = (maxBig / range) * range;
    const buf = new BigUint64Array(1);
    while (true) {
      crypto.getRandomValues(buf);
      if (buf[0] < maxValid) return Number(BigInt(lo) + (buf[0] % range));
    }
  }

  const exported = {
    bytesToHex, hexToBytes, bytesToBase64, base64ToBytes, bytesToBase64Url,
    base32Encode, base32Decode, md5Bytes, hashData, hmacData, generateTotp,
    aesEncryptBytes, aesDecryptBytes, aesEncryptText, aesDecryptText,
    generateAsymmetricKeyPair, signJwt, decodeAndVerifyJwt, secureRandomInt
  };
  if (typeof window !== 'undefined') window.KitCrypto = exported;
  if (typeof module !== 'undefined' && module.exports) module.exports = exported;
})();
