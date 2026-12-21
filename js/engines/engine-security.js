/**
 * Privacy & Security Engine (21 PDFZen Security Tools + Password Entropy Auditor)
 * AES-256-GCM File/Text Encryption, Ed25519/RSA/ECDSA/SSH Keys, RFC 6238 TOTP 2FA + QR,
 * Multi-Hash File Checksums, Lossless EXIF Inspector/Remover, PII Text Redactor.
 */
(function () {
  const { esc, mountTextTransformTool, mountFileTool, readFileAsBytes, setLastResult } = window.KitUI;
  const C = window.KitCrypto;
  const MC = window.KitMediaCodecs;
  const QR = window.KitBarcodeQR;

  const DICE_WORDS = 'amber,atlas,badge,brisk,cedar,cipher,cloud,comet,coral,crisp,delta,ember,epoch,flame,flint,forge,frost,gamma,glaze,grove,haven,helix,ivory,jade,kinetic,lumen,lunar,matrix,metro,mosaic,nebula,nexus,nova,onyx,orbit,oxide,pearl,photon,pixel,prism,pulse,quartz,radar,rapid,ridge,river,rover,ruby,sable,shield,signal,slate,solar,sonic,spark,sphere,spire,steel,storm,summit,tempo,terra,timber,titan,torch,ultra,vapor,vector,velvet,vertex,vortex,zenith'.split(',');

  function randChars(len, charset) {
    return Array.from({ length: len }, () => charset[C.secureRandomInt(0, charset.length - 1)]).join('');
  }

  function mountSecurityTool(tool, container) {
    const id = tool.id;

    // 1. File-based Security Tools
    if (['exif-viewer', 'exif-remover', 'file-hash', 'encrypt-file', 'decrypt-file'].includes(id)) {
      let controlsHtml = '';
      if (id === 'encrypt-file' || id === 'decrypt-file') {
        controlsHtml = `<div class="text-xs font-bold"><label>AES-256-GCM Password: <input id="k-sec-pw" type="password" autocomplete="off" class="px-3 py-1.5 rounded border-2 border-black bg-black/15 ml-2"/></label></div>`;
      } else if (id === 'file-hash') {
        controlsHtml = `<div class="text-xs font-bold"><label>Verify Expected Hash (optional): <input id="k-sec-exp" placeholder="Paste SHA-256 hex to verify..." class="w-full mt-1 px-3 py-1.5 rounded border-2 border-black bg-black/15 font-mono"/></label></div>`;
      }
      mountFileTool(container, {
        accept: id.startsWith('exif') ? 'image/*' : '*/*',
        buttonLabel: `Run ${tool.name}`,
        controlsHtml,
        onFilesReady: async (files, outEl) => {
          const f = files[0], bytes = await readFileAsBytes(f);
          const base = f.name.replace(/\.[^.]+$/, '');
          if (outEl._kitPreviewUrl) { try { URL.revokeObjectURL(outEl._kitPreviewUrl); } catch (_) {} outEl._kitPreviewUrl = null; }
          if (id === 'exif-viewer') {
            const meta = MC.parseImageMetadata(bytes);
            const txt = JSON.stringify(meta, null, 2);
            const imgUrl = URL.createObjectURL(f);
            outEl._kitPreviewUrl = imgUrl;
            outEl.innerHTML = `<div class="boxy-card p-4 space-y-2" style="background:var(--card-bg)"><img src="${imgUrl}" alt="Inspected image" class="max-h-36 rounded border border-black"/><pre class="text-xs font-mono overflow-auto max-h-60">${esc(txt)}</pre></div>`;
            setLastResult(new Blob([txt], { type: 'application/json' }), `${base}_exif.json`, outEl.appendChild(document.createElement('div')));
          } else if (id === 'exif-remover') {
            const res = MC.stripImageMetadataLossless(bytes);
            if (!res.stripped) {
              throw new Error(`Metadata stripping is not supported for this container format (${res.mime || 'unknown'}). Original bytes were not modified.`);
            }
            const cleanBlob = new Blob([res.bytes], { type: res.mime });
            const url = URL.createObjectURL(cleanBlob);
            outEl._kitPreviewUrl = url;
            outEl.innerHTML = `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><img src="${url}" alt="EXIF stripped image" class="max-h-48 rounded border border-black"/><div class="text-xs font-mono text-brand-lime">Metadata scrubbed (${res.bytes.length.toLocaleString()} bytes)</div></div>`;
            setLastResult(cleanBlob, `${base}_no_exif.${res.mime.split('/')[1] || 'bin'}`, outEl.appendChild(document.createElement('div')));
          } else if (id === 'file-hash') {
            const md5 = await C.hashData('MD5', bytes);
            const sha1 = await C.hashData('SHA-1', bytes);
            const sha256 = await C.hashData('SHA-256', bytes);
            const sha384 = await C.hashData('SHA-384', bytes);
            const sha512 = await C.hashData('SHA-512', bytes);
            const exp = (document.getElementById('k-sec-exp')?.value || '').trim().toLowerCase();
            const matchLine = exp ? `\nMatch Status: ${[md5, sha1, sha256, sha384, sha512].includes(exp) ? 'VERIFIED MATCH ✓' : 'MISMATCH ✕'}` : '';
            const rep = `File: ${f.name} (${bytes.length.toLocaleString()} bytes)\nMD5    : ${md5}\nSHA-1  : ${sha1}\nSHA-256: ${sha256}\nSHA-384: ${sha384}\nSHA-512: ${sha512}${matchLine}`;
            outEl.innerHTML = `<pre class="boxy-card p-4 text-xs font-mono overflow-auto" style="background:var(--card-bg)">${esc(rep)}</pre>`;
            setLastResult(new Blob([rep], { type: 'text/plain' }), `${base}_checksums.txt`, outEl.appendChild(document.createElement('div')));
          } else if (id === 'encrypt-file') {
            const pw = document.getElementById('k-sec-pw')?.value || '';
            if (!pw) throw new Error('Password required for AES-256-GCM encryption.');
            const enc = await C.aesEncryptBytes(bytes, pw);
            setLastResult(new Blob([enc], { type: 'application/octet-stream' }), `${f.name}.enc`, outEl);
          } else if (id === 'decrypt-file') {
            const pw = document.getElementById('k-sec-pw')?.value || '';
            if (!pw) throw new Error('Password required for AES-256-GCM decryption.');
            const plain = await C.aesDecryptBytes(bytes, pw);
            const outName = f.name.endsWith('.enc') ? f.name.slice(0, -4) : `${base}_decrypted`;
            setLastResult(new Blob([plain], { type: 'application/octet-stream' }), outName, outEl);
          }
        }
      });
      return;
    }

    // 2. Text / Generator / Keypair / TOTP Security Tools
    const DEFAULTS = {
      'password-generator': ['20', 'upper+lower+digit+sym'],
      'passphrase-generator': ['5', '-'],
      'random-string': ['32', 'alnum'],
      'secret-generator': ['32', ''],
      'pin-generator': ['6', ''],
      'random-hex': ['64', ''],
      'random-base64': ['32', ''],
      'encrypt-text': ['', ''],
      'decrypt-text': ['', ''],
      'text-redactor': ['Contact Jane Doe (jane@acme.com) at +1 415-555-0199 or SSN 123-45-6789 card 4532-1122-3344-5566.', 'Jane Doe'],
      'jwt-inspect': ['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlBERlplbiIsImV4cCI6MTkwMDAwMDAwMH0.sig', ''],
      'totp-generator': ['', ''],
      'key-pair-generator': ['Ed25519', 'user@pdfzen.local'],
      'ssh-key-generator': ['Ed25519', 'github-deploy@pdfzen'],
      'rsa-key-generator': ['2048', 'rsa@pdfzen'],
      'password-strength-audit': ['', '']
    };
    const [defA, defB] = DEFAULTS[id] || ['32', ''];
    const needsB = ['encrypt-text', 'decrypt-text', 'text-redactor', 'totp-generator', 'key-pair-generator', 'ssh-key-generator', 'rsa-key-generator'].includes(id);

    mountTextTransformTool(container, {
      inputLabel: id === 'encrypt-text' || id === 'decrypt-text' ? 'Message / Ciphertext' : 'Parameter / Secret / Text',
      secondaryLabel: needsB ? (id.includes('encrypt') || id.includes('decrypt') ? 'Encryption Password' : 'Label / Issuer / Custom Term') : null,
      defaultInput: defA, defaultSecondary: defB,
      outputLabel: 'Cryptographic Output',
      actionLabel: `Execute ${tool.name}`,
      live: !id.startsWith('rsa-'),
      outputFilename: id.includes('key') ? `${id}.pem` : `${id}.txt`,
      transformFn: async (a, b) => {
        switch (id) {
          case 'password-generator': {
            const len = Math.min(128, Math.max(6, parseInt(a, 10) || 20));
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=';
            const pw = randChars(len, chars);
            const ent = (len * Math.log2(chars.length)).toFixed(1);
            return `${pw}\n\nLength: ${len} chars | Entropy: ~${ent} bits (Strong CSPRNG)`;
          }
          case 'passphrase-generator': {
            const cnt = Math.min(16, Math.max(3, parseInt(a, 10) || 5));
            const picked = Array.from({ length: cnt }, () => DICE_WORDS[C.secureRandomInt(0, DICE_WORDS.length - 1)]);
            return `${picked.join(b || '-')}\n\n${cnt} random words (~${(cnt * Math.log2(DICE_WORDS.length)).toFixed(1)} bits entropy)`;
          }
          case 'random-string': return randChars(Math.min(256, Math.max(4, parseInt(a, 10) || 32)), 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-');
          case 'secret-generator':
          case 'random-base64': {
            const n = Math.min(128, Math.max(16, parseInt(a, 10) || 32));
            const bytes = crypto.getRandomValues(new Uint8Array(n));
            return `Hex       : ${C.bytesToHex(bytes)}\nBase64    : ${C.bytesToBase64(bytes)}\nBase64URL : ${C.bytesToBase64Url(bytes)}`;
          }
          case 'random-hex': {
            const chars = Math.min(256, Math.max(8, parseInt(a, 10) || 64));
            return C.bytesToHex(crypto.getRandomValues(new Uint8Array(Math.ceil(chars / 2)))).slice(0, chars);
          }
          case 'pin-generator': {
            const len = Math.min(12, Math.max(4, parseInt(a, 10) || 6));
            return Array.from({ length: 5 }, () => randChars(len, '0123456789')).join('\n');
          }
          case 'password-strength-audit': {
            const pw = String(a || '');
            let pool = 0;
            if (/[a-z]/.test(pw)) pool += 26;
            if (/[A-Z]/.test(pw)) pool += 26;
            if (/[0-9]/.test(pw)) pool += 10;
            if (/[^a-zA-Z0-9]/.test(pw)) pool += 32;
            const ent = pw.length ? pw.length * Math.log2(Math.max(1, pool)) : 0;
            const rating = ent >= 80 ? 'VERY STRONG' : ent >= 60 ? 'STRONG' : ent >= 40 ? 'MODERATE' : 'WEAK';
            const barPct = Math.min(100, Math.round((ent / 100) * 100));
            const barCol = ent >= 60 ? '#a3e635' : ent >= 40 ? '#facc15' : '#ef4444';
            return {
              text: `Rating: ${rating}\nLength: ${pw.length}\nCharset Size: ${pool}\nEstimated Entropy: ${ent.toFixed(1)} bits`,
              html: `<div class="space-y-1 mt-1"><div class="flex justify-between text-xs font-mono"><span>${rating}</span><span>${ent.toFixed(1)} bits</span></div><div class="w-full h-2.5 rounded-full bg-black/30 overflow-hidden"><div style="width:${barPct}%;height:100%;background:${barCol}"></div></div></div>`
            };
          }
          case 'encrypt-text':
          case 'decrypt-text': {
            if (!a || !b) throw new Error('Enter both text and a password.');
            return id==='encrypt-text' ? C.aesEncryptText(a,b) : C.aesDecryptText(a.trim(),b);
          }
          case 'text-redactor': {
            let out = String(a || '')
              .replace(/[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
              .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_SSN]')
              .replace(/\b(?:\d[ -]*?){13,16}\b/g, '[REDACTED_CARD]')
              .replace(/\+?\d[\d\s\-().]{7,}\d/g, '[REDACTED_PHONE]');
            (b || '').split(',').map(s => s.trim()).filter(Boolean).forEach(term => { out = out.split(term).join('[REDACTED_NAME]'); });
            return out;
          }
          case 'jwt-inspect': {
            const dec = await C.decodeAndVerifyJwt(a);
            const exp = Number.isFinite(dec.payload.exp) ? new Date(dec.payload.exp * 1000).toISOString() : 'None';
            const expired = Number.isFinite(dec.payload.exp) ? (Date.now() >= dec.payload.exp * 1000 ? 'EXPIRED ✕' : 'Not expired') : 'No exp claim';
            return `Signature not verified. Expiration: ${expired} (Expires: ${exp})\n\nHeader:\n${JSON.stringify(dec.header, null, 2)}\n\nPayload:\n${JSON.stringify(dec.payload, null, 2)}`;
          }
          case 'totp-generator': {
            let secret = (a || '').trim();
            if (secret.startsWith('otpauth://')) {
              try {
                const u = new URL(secret);
                secret = u.searchParams.get('secret') || '';
                const alg = (u.searchParams.get('algorithm') || 'SHA1').toUpperCase();
                const dig = u.searchParams.get('digits') || '6';
                const per = u.searchParams.get('period') || '30';
                if (u.hostname !== 'totp' || alg !== 'SHA1' || dig !== '6' || per !== '30') throw Error();
              } catch (e) { throw Error('Use a Base32 secret for SHA-1, 6 digits and 30 seconds.'); }
            }
            if (!/^[A-Z2-7]{16,}={0,6}$/i.test(secret)) throw Error('Enter a Base32 secret of at least 16 characters.');
            const res = await C.generateTotp(secret);
            const uri = `otpauth://totp/${encodeURIComponent(b || 'PDFZen')}?secret=${encodeURIComponent(secret)}&issuer=PDFZen`;
            const svg = QR.qrToSvg(uri, { sizePx: 180 });
            return {
              text: `2FA TOTP Code: ${res.code}\nValid for: ${res.remaining}s (step ${res.period}s)\nURI: ${uri}`,
              html: `<div class="flex flex-wrap items-center gap-4 mt-2"><div class="text-4xl font-black font-dotmatrix px-4 py-2 bg-black text-brand-lime rounded-xl">${res.code}</div><div class="p-2 bg-white rounded-xl border-2 border-black">${svg}</div></div>`
            };
          }
          case 'key-pair-generator':
          case 'ssh-key-generator':
          case 'rsa-key-generator': {
            const algo = id === 'rsa-key-generator' ? 'RSA' : (a.trim().startsWith('RSA') ? 'RSA' : a.trim().startsWith('EC') ? 'ECDSA-P256' : 'Ed25519');
            const bits = id === 'rsa-key-generator' ? Math.min(4096, Math.max(2048, parseInt(a, 10) || 2048)) : 2048;
            const kp = await C.generateAsymmetricKeyPair(algo, bits, b || 'pdfzen-user');
            return `Algorithm: ${kp.algo}\n\n# OpenSSH Public Key\n${kp.sshPublicKey}\n\n${kp.publicPem}\n\n${kp.privatePem}`;
          }
          default: throw new Error(`No implementation registered for tool "${id}".`);
        }
      }
    });
  }

  window.KitSecurityEngine = { mount: mountSecurityTool };
})();
