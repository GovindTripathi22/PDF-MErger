/**
 * Media Tools Engine (All 41 Jellykit Audio/Video/Recorder/Synthesizer Tools + Live WebAudio Studio)
 * Uses Web Audio API, Cooley-Tukey FFT Spectrogram, OLA Time-Stretch/Pitch Shift,
 * RIFF WAV (16/24/32-bit), Animated GIF89a, HTML5 Video/Canvas & MediaRecorder.
 */
(function () {
  const { esc, mountFileTool, mountTextTransformTool, readFileAsBytes, setLastResult, canvasToBlob } = window.KitUI;
  const MC = window.KitMediaCodecs;
  const revokeLater = (u) => { if (u) setTimeout(() => { try { URL.revokeObjectURL(u); } catch (_) {} }, 15000); };

  async function decodeAudioUniversal(bytes) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      let ctx;
      try {
        ctx = new AudioCtx();
        const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        const buf = await ctx.decodeAudioData(ab);
        const ch = [];
        for (let c = 0; c < buf.numberOfChannels; c++) ch.push(new Float32Array(buf.getChannelData(c)));
        await ctx.close();
        return { channels: ch, sampleRate: buf.sampleRate, duration: buf.duration };
      } catch (e) {
        try { if (ctx && ctx.state !== 'closed') await ctx.close(); } catch (_) {}
      }
    }
    // Pure-JS RIFF WAVE chunk-scanning parser fallback (8/16/24/32-bit PCM & IEEE Float)
    if (bytes.length >= 44 && String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF') {
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      let pos = 12, audioFmt = 1, nCh = 1, sr = 22050, bits = 16, dataOff = 44, dataLen = bytes.length - 44;
      while (pos + 8 <= bytes.length) {
        const cid = String.fromCharCode(...bytes.subarray(pos, pos + 4));
        const csz = dv.getUint32(pos + 4, true);
        if (cid === 'fmt ' && pos + 24 <= bytes.length) {
          audioFmt = dv.getUint16(pos + 8, true);
          nCh = Math.max(1, dv.getUint16(pos + 10, true));
          sr = Math.max(8000, dv.getUint32(pos + 12, true));
          bits = dv.getUint16(pos + 22, true) || 16;
        } else if (cid === 'data') {
          dataOff = pos + 8;
          dataLen = Math.min(csz, bytes.length - dataOff);
          break;
        }
        pos += 8 + csz + (csz % 2);
      }
      const bytesPerSample = Math.max(1, bits >> 3);
      const samplesPerCh = Math.max(1, Math.floor(dataLen / (nCh * bytesPerSample)));
      const channels = Array.from({ length: nCh }, () => new Float32Array(samplesPerCh));
      let off = dataOff;
      for (let i = 0; i < samplesPerCh; i++) {
        for (let c = 0; c < nCh; c++) {
          if (off + bytesPerSample <= bytes.length) {
            if (bits === 8) channels[c][i] = (dv.getUint8(off) - 128) / 128;
            else if (bits === 16) channels[c][i] = dv.getInt16(off, true) / 32768;
            else if (bits === 24) {
              let v = bytes[off] | (bytes[off + 1] << 8) | (bytes[off + 2] << 16);
              if (v & 0x800000) v |= ~0xffffff;
              channels[c][i] = v / 8388608;
            } else if (bits === 32 && audioFmt === 3) channels[c][i] = dv.getFloat32(off, true);
            else if (bits === 32) channels[c][i] = dv.getInt32(off, true) / 2147483648;
          }
          off += bytesPerSample;
        }
      }
      return { channels, sampleRate: sr, duration: samplesPerCh / sr };
    }
    throw new Error('Could not decode audio stream.');
  }

  function synthesizeWaveSamples(sr, durSec, genFn) {
    const n = Math.max(100, Math.round(sr * durSec));
    const left = new Float32Array(n), right = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const [l, r] = genFn(i / sr, i, n);
      left[i] = l; right[i] = r;
    }
    return [left, right];
  }

  function renderWaveformDataUrl(samples, label = '') {
    const c = document.createElement('canvas');
    c.width = 720; c.height = 140;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, c.width, c.height);
    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let y = 35; y < c.height; y += 35) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(c.width, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.moveTo(0, c.height / 2); ctx.lineTo(c.width, c.height / 2); ctx.stroke();
    // Waveform envelope
    const len = samples.length || 1;
    const step = Math.max(1, Math.floor(len / c.width));
    ctx.strokeStyle = '#a3e635';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = 0; x < c.width; x++) {
      const start = Math.min(len - 1, Math.floor((x / c.width) * len));
      let minV = 1, maxV = -1;
      for (let j = 0; j < step && start + j < len; j++) {
        const v = samples[start + j];
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
      const y1 = c.height / 2 - maxV * (c.height * 0.42);
      const y2 = c.height / 2 - minV * (c.height * 0.42);
      ctx.moveTo(x, y1);
      ctx.lineTo(x, Math.abs(y2 - y1) < 1 ? y1 + 1.5 : y2);
    }
    ctx.stroke();
    if (label) {
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(label, 10, 16);
    }
    return c.toDataURL('image/png');
  }

  function applyBiquadEQ(samples, sr, lowDb = 0, midDb = 0, highDb = 0) {
    if (Math.abs(lowDb) < 0.1 && Math.abs(midDb) < 0.1 && Math.abs(highDb) < 0.1) return new Float32Array(samples);
    const out = new Float32Array(samples);
    const runFilter = (buf, b0, b1, b2, a0, a1, a2) => {
      if (!a0) return;
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < buf.length; i++) {
        const x0 = buf[i];
        const y0 = (b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
        x2 = x1; x1 = x0; y2 = y1; y1 = y0;
        buf[i] = y0;
      }
    };
    const shelf = (freq, db, isHigh) => {
      if (Math.abs(db) < 0.1) return;
      const A = Math.pow(10, db / 40);
      const w0 = (2 * Math.PI * Math.min(sr * 0.45, freq)) / sr;
      const cosW = Math.cos(w0), sinW = Math.sin(w0);
      const alpha = (sinW / 2) * Math.SQRT2;
      const twoSqrtAAlpha = 2 * Math.sqrt(A) * alpha;
      if (!isHigh) {
        runFilter(out,
          A * ((A + 1) - (A - 1) * cosW + twoSqrtAAlpha),
          2 * A * ((A - 1) - (A + 1) * cosW),
          A * ((A + 1) - (A - 1) * cosW - twoSqrtAAlpha),
          (A + 1) + (A - 1) * cosW + twoSqrtAAlpha,
          -2 * ((A - 1) + (A + 1) * cosW),
          (A + 1) + (A - 1) * cosW - twoSqrtAAlpha
        );
      } else {
        runFilter(out,
          A * ((A + 1) + (A - 1) * cosW + twoSqrtAAlpha),
          -2 * A * ((A - 1) + (A + 1) * cosW),
          A * ((A + 1) + (A - 1) * cosW - twoSqrtAAlpha),
          (A + 1) - (A - 1) * cosW + twoSqrtAAlpha,
          2 * ((A - 1) - (A + 1) * cosW),
          (A + 1) - (A - 1) * cosW - twoSqrtAAlpha
        );
      }
    };
    shelf(180, lowDb, false);
    if (Math.abs(midDb) >= 0.1) {
      const A = Math.pow(10, midDb / 40);
      const w0 = (2 * Math.PI * 1000) / sr;
      const cosW = Math.cos(w0), alpha = Math.sin(w0) / 2;
      runFilter(out, 1 + alpha * A, -2 * cosW, 1 - alpha * A, 1 + alpha / A, -2 * cosW, 1 - alpha / A);
    }
    shelf(4200, highDb, true);
    for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i]));
    return out;
  }

  const DTMF_FREQS = {
    '1':[697,1209],'2':[697,1336],'3':[697,1477],'A':[697,1633],
    '4':[770,1209],'5':[770,1336],'6':[770,1477],'B':[770,1633],
    '7':[852,1209],'8':[852,1336],'9':[852,1477],'C':[852,1633],
    '*':[941,1209],'0':[941,1336],'#':[941,1477],'D':[941,1633]
  };

  function mountMediaTool(tool, container) {
    const id = tool.id;

    // 1. Live Capture Studio Tools (Screen / Webcam / Voice / Webcam Photo)
    if (['screen-recorder', 'webcam-recorder', 'voice-recorder', 'webcam-photo'].includes(id)) {
      const isPhoto = id === 'webcam-photo';
      container.innerHTML = `
        <div class="boxy-card p-6 text-center space-y-4" style="background:var(--card-bg)">
          <div class="text-sm font-black uppercase font-dotmatrix">${esc(tool.name)} Studio</div>
          <p class="text-xs opacity-75">Runs locally via browser MediaDevices &amp; MediaRecorder API (nothing leaves your device).</p>
          <video id="k-rec-prev" autoplay muted playsinline class="mx-auto max-h-56 rounded-xl border-2 border-black bg-black/50"></video>
          <div id="k-rec-status" class="text-xs font-mono opacity-80">Ready. Grant camera/microphone access to start.</div>
          <div class="flex justify-center gap-3 flex-wrap">
            <button type="button" id="k-rec-go" class="btn-boxy btn-primary-nothing px-6 py-2.5 bg-brand-pink text-white text-xs">${isPhoto ? '● Start Camera' : '● Start Recording'}</button>
            ${isPhoto ? '<button type="button" id="k-rec-snap" disabled class="btn-boxy px-6 py-2.5 bg-brand-lime text-black text-xs disabled:opacity-40">📸 Take Snapshot</button>' : ''}
            <button type="button" id="k-rec-stop" disabled class="btn-boxy px-6 py-2.5 bg-brand-yellow text-black text-xs disabled:opacity-40">${isPhoto ? '■ Stop Camera' : '■ Stop &amp; Export'}</button>
          </div>
          <div id="k-rec-out" class="space-y-3"></div>
        </div>`;
      let stream = null, rec = null, chunks = [], mediaUrl = null;
      const prev = container.querySelector('#k-rec-prev');
      const statusEl = container.querySelector('#k-rec-status');
      const goBtn = container.querySelector('#k-rec-go');
      const snapBtn = container.querySelector('#k-rec-snap');
      const stopBtn = container.querySelector('#k-rec-stop');
      const out = container.querySelector('#k-rec-out');
      const stopTracks = () => {
        if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
        prev.srcObject = null;
        if (snapBtn) snapBtn.disabled = true;
        stopBtn.disabled = true;
        goBtn.disabled = false;
      };
      const showError = (msg) => {
        statusEl.textContent = msg;
        out.innerHTML = `<div class="p-3 rounded-xl border-2 border-red-500/60 bg-red-500/10 text-xs font-mono text-red-400">${esc(msg)}</div>`;
      };
      const showPreviewAndResult = (blob, filename) => {
        revokeLater(mediaUrl);
        mediaUrl = URL.createObjectURL(blob);
        out.innerHTML = '';
        setLastResult(blob, filename, out.appendChild(document.createElement('div')));
      };
      const capturePhoto = async () => {
        if (!stream || prev.videoWidth <= 0 || prev.videoHeight <= 0) {
          showError('Camera preview is not ready yet. Start the camera and wait for the live video frame.');
          return;
        }
        const c = document.createElement('canvas');
        c.width = prev.videoWidth;
        c.height = prev.videoHeight;
        c.getContext('2d').drawImage(prev, 0, 0, c.width, c.height);
        const blob = await canvasToBlob(c, 'image/png');
        showPreviewAndResult(blob, 'webcam_photo.png');
        statusEl.textContent = `Captured ${c.width}×${c.height}px snapshot.`;
      };

      goBtn.onclick = async () => {
        out.innerHTML = '';
        try {
          if (!navigator.mediaDevices) throw new Error('MediaDevices API is unavailable in this browser context.');
          if (id === 'screen-recorder') stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
          else if (id === 'voice-recorder') stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          else stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: id === 'webcam-recorder' });

          prev.srcObject = stream;
          if (isPhoto) {
            await new Promise((res) => {
              if (prev.readyState >= 2 && prev.videoWidth > 0) return res();
              prev.onloadedmetadata = () => res();
              setTimeout(res, 1500);
            });
            try { await prev.play(); } catch (_) {}
            if (snapBtn) snapBtn.disabled = false;
            stopBtn.disabled = false;
            goBtn.disabled = true;
            statusEl.textContent = prev.videoWidth > 0 ? 'Camera live. Click "Take Snapshot" when ready.' : 'Camera started; waiting for video dimensions.';
          } else {
            if (typeof MediaRecorder === 'undefined') throw new Error('MediaRecorder API is not supported in this browser.');
            chunks = [];
            rec = new MediaRecorder(stream);
            rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
            rec.onstop = () => {
              const mime = rec.mimeType || (id === 'voice-recorder' ? 'audio/webm' : 'video/webm');
              if (!chunks.length) {
                showError('No media frames were recorded.');
                stopTracks();
                return;
              }
              const b = new Blob(chunks, { type: mime });
              showPreviewAndResult(b, `${id}.webm`);
              statusEl.textContent = `Saved ${b.size.toLocaleString()} bytes (${mime}).`;
              stopTracks();
            };
            rec.start(250);
            stopBtn.disabled = false;
            goBtn.disabled = true;
            statusEl.textContent = 'Recording in progress... click "Stop & Export" to finish.';
          }
        } catch (err) {
          stopTracks();
          showError(`Capture failed: ${err?.message || 'Permission denied or hardware unavailable.'}`);
        }
      };

      if (snapBtn) snapBtn.onclick = capturePhoto;
      stopBtn.onclick = () => {
        if (isPhoto) {
          stopTracks();
          statusEl.textContent = 'Camera stopped.';
          return;
        }
        if (rec && rec.state !== 'inactive') {
          rec.stop();
        } else {
          showError('No active recording to stop.');
          stopTracks();
        }
      };
      window.kitCleanupCurrent = () => {
        try { if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); } } catch (_) {}
        stopTracks();
        revokeLater(mediaUrl);
        mediaUrl = null;
      };
      window.kitExecuteCurrent = () => {
        if (isPhoto) return capturePhoto();
        if (rec && rec.state !== 'inactive') { rec.stop(); return; }
        goBtn.click();
      };
      return;
    }

    // 2. Interactive Live WebAudio Metronome Studio
    if (id === 'metronome') {
      container.innerHTML = `
        <div class="boxy-card p-6 space-y-5" style="background:var(--card-bg)">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="sticker-badge inline-block px-3 py-1 rounded bg-brand-yellow text-black text-xs font-black">LIVE WEBAUDIO METRONOME</div>
              <div class="text-xs font-mono opacity-75 mt-1">Real-time WebAudio click synthesis + WAV track export</div>
            </div>
            <div id="k-met-bpm-disp" class="text-4xl font-black font-dotmatrix text-brand-lime">120 BPM</div>
          </div>

          <div id="k-met-leds" class="flex justify-center gap-3 py-2"></div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-bold">
            <label class="space-y-1">
              <span>Tempo (30–260 BPM)</span>
              <input id="k-met-bpm" type="range" min="30" max="260" value="120" class="w-full"/>
              <input id="k-met-bpm-num" type="number" min="30" max="260" value="120" class="w-full px-2 py-1 rounded border-2 border-black bg-black/15"/>
            </label>
            <label class="space-y-1">
              <span>Beats per Measure (1–12)</span>
              <input id="k-met-beats" type="number" min="1" max="12" value="4" class="w-full px-2 py-1.5 rounded border-2 border-black bg-black/15"/>
            </label>
            <label class="space-y-1">
              <span>Click Volume</span>
              <input id="k-met-vol" type="range" min="0.1" max="1" step="0.05" value="0.75" class="w-full"/>
              <label class="flex items-center gap-2 pt-1"><input id="k-met-acc" type="checkbox" checked/> Accent Beat 1</label>
            </label>
          </div>

          <div class="flex justify-center gap-3 flex-wrap">
            <button type="button" id="k-met-toggle" class="btn-boxy btn-primary-nothing px-6 py-2.5 bg-brand-lime text-black text-xs font-black">▶ Start Audible Click</button>
            <button type="button" id="k-met-click-now" class="btn-boxy px-5 py-2.5 bg-brand-cyan text-black text-xs font-black">🔔 Test Click</button>
            <button type="button" id="k-met-tap" class="btn-boxy px-5 py-2.5 bg-card-bg text-xs font-black">👆 Tap Tempo</button>
            <button type="button" id="k-met-export" class="btn-boxy px-5 py-2.5 bg-brand-yellow text-black text-xs font-black">⬇ Export WAV</button>
          </div>

          <div id="k-met-out" class="space-y-3"></div>
        </div>`;

      const bpmRange = container.querySelector('#k-met-bpm');
      const bpmNum = container.querySelector('#k-met-bpm-num');
      const beatsInp = container.querySelector('#k-met-beats');
      const volInp = container.querySelector('#k-met-vol');
      const accChk = container.querySelector('#k-met-acc');
      const bpmDisp = container.querySelector('#k-met-bpm-disp');
      const ledsEl = container.querySelector('#k-met-leds');
      const toggleBtn = container.querySelector('#k-met-toggle');
      const outEl = container.querySelector('#k-met-out');

      let running = false, timerId = null, audioCtx = null, nextNoteTime = 0, currentBeat = 0;
      let tapTimes = [], wavUrl = null;

      const getBpm = () => Math.min(260, Math.max(30, parseInt(bpmNum.value, 10) || 120));
      const getBeats = () => Math.min(12, Math.max(1, parseInt(beatsInp.value, 10) || 4));

      const renderLeds = (activeBeat = -1) => {
        const n = getBeats();
        ledsEl.innerHTML = Array.from({ length: n }, (_, i) => {
          const on = i === activeBeat;
          const isAccent = i === 0 && accChk.checked;
          const cls = on
            ? (isAccent ? 'bg-red-500 scale-125 shadow-lg' : 'bg-brand-lime scale-115')
            : 'bg-black/30 opacity-60';
          return `<div class="w-8 h-8 rounded-full border-2 border-black flex items-center justify-center font-mono text-xs font-black transition-transform ${cls}" style="${on ? 'color:#000' : ''}">${i + 1}</div>`;
        }).join('');
      };

      const ensureCtx = () => {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!audioCtx || audioCtx.state === 'closed') audioCtx = new AC();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        return audioCtx;
      };

      const triggerClickSound = (when, isAccent) => {
        try {
          const ctx = ensureCtx();
          if (!ctx) return;
          const t = when ?? ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const vol = Math.min(1, Math.max(0.05, parseFloat(volInp.value) || 0.75));
          osc.type = isAccent ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(isAccent ? 1320 : 880, t);
          osc.frequency.exponentialRampToValueAtTime(isAccent ? 660 : 440, t + 0.035);
          gain.gain.setValueAtTime(vol, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.06);
        } catch (e) {}
      };

      const stopMetronome = () => {
        running = false;
        if (timerId) { clearInterval(timerId); timerId = null; }
        toggleBtn.innerText = '▶ Start Audible Click';
        toggleBtn.classList.remove('bg-red-500', 'text-white');
        toggleBtn.classList.add('bg-brand-lime', 'text-black');
        renderLeds(-1);
      };

      const scheduler = () => {
        if (!document.body.contains(container)) { stopMetronome(); try { audioCtx?.close(); } catch (_) {} return; }
        const ctx = ensureCtx();
        if (!ctx) return;
        const beatDur = 60 / getBpm();
        const beats = getBeats();
        while (nextNoteTime < ctx.currentTime + 0.12) {
          const b = currentBeat % beats;
          const isAcc = b === 0 && accChk.checked;
          triggerClickSound(nextNoteTime, isAcc);
          const delayMs = Math.max(0, (nextNoteTime - ctx.currentTime) * 1000);
          setTimeout(() => { if (running && document.body.contains(container)) renderLeds(b); }, delayMs);
          nextNoteTime += beatDur;
          currentBeat = (b + 1) % beats;
        }
      };

      const startMetronome = () => {
        const ctx = ensureCtx();
        running = true;
        currentBeat = 0;
        nextNoteTime = ctx ? ctx.currentTime + 0.02 : 0;
        toggleBtn.innerText = '■ Stop Metronome';
        toggleBtn.classList.remove('bg-brand-lime', 'text-black');
        toggleBtn.classList.add('bg-red-500', 'text-white');
        if (!ctx) {
          renderLeds(0);
          timerId = setInterval(() => {
            if (!document.body.contains(container)) { stopMetronome(); return; }
            currentBeat = (currentBeat + 1) % getBeats();
            renderLeds(currentBeat);
          }, (60 / getBpm()) * 1000);
          return;
        }
        scheduler();
        timerId = setInterval(scheduler, 25);
      };

      const buildMetronomeWav = async () => {
        const bpm = getBpm(), beats = getBeats(), sr = 22050;
        const beatSec = 60 / bpm;
        const totalSec = Math.min(12, Math.max(0.5, beatSec * beats));
        const acc = accChk.checked;
        const ch = synthesizeWaveSamples(sr, totalSec, (t) => {
          const posInBeat = t % beatSec;
          if (posInBeat < 0.045) {
            const isAcc = acc && (Math.floor(t / beatSec) % beats === 0);
            const v = Math.sin(2 * Math.PI * (isAcc ? 1320 : 880) * posInBeat) * Math.exp(-posInBeat * 75) * 0.8;
            return [v, v];
          }
          return [0, 0];
        });
        const wav = MC.audioBufferToWavBlob(ch, sr, 16);
        revokeLater(wavUrl);
        wavUrl = URL.createObjectURL(wav);
        const waveImg = renderWaveformDataUrl(ch[0], `${bpm} BPM • ${beats} Beats`);
        outEl.innerHTML = `
          <div class="boxy-card p-3 space-y-2" style="background:var(--card-bg-alt)">
            <img alt="Metronome waveform" src="${waveImg}" class="w-full rounded-lg border-2 border-black"/>
          </div>`;
        setLastResult(wav, `metronome_${bpm}bpm.wav`, outEl.appendChild(document.createElement('div')));
      };

      bpmRange.oninput = () => { bpmNum.value = bpmRange.value; bpmDisp.innerText = `${getBpm()} BPM`; };
      bpmNum.oninput = () => { bpmRange.value = getBpm(); bpmDisp.innerText = `${getBpm()} BPM`; };
      beatsInp.oninput = () => renderLeds(-1);
      toggleBtn.onclick = () => { if (running) stopMetronome(); else startMetronome(); };
      container.querySelector('#k-met-click-now').onclick = () => {
        triggerClickSound(null, true);
        renderLeds(0);
        setTimeout(() => { if (!running) renderLeds(-1); }, 160);
      };
      container.querySelector('#k-met-tap').onclick = () => {
        const now = performance.now();
        if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2000) tapTimes = [];
        tapTimes.push(now);
        if (tapTimes.length > 6) tapTimes.shift();
        if (tapTimes.length >= 2) {
          let sum = 0;
          for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
          const bpm = Math.min(260, Math.max(30, Math.round(60000 / (sum / (tapTimes.length - 1)))));
          bpmRange.value = bpmNum.value = bpm;
          bpmDisp.innerText = `${bpm} BPM`;
        }
        triggerClickSound(null, false);
      };
      container.querySelector('#k-met-export').onclick = buildMetronomeWav;
      window.kitCleanupCurrent = () => {
        stopMetronome();
        revokeLater(wavUrl);
        wavUrl = null;
        try { if (audioCtx && audioCtx.state !== 'closed') audioCtx.close().catch(() => {}); } catch (_) {}
      };
      window.kitExecuteCurrent = buildMetronomeWav;
      renderLeds(-1);
      buildMetronomeWav();
      return;
    }

    // 3. Audio Synthesizers & Generators (Tone / Noise / Sweep / Binaural / DTMF)
    if (['tone-generator', 'noise-generator', 'frequency-sweep', 'binaural-beats', 'dtmf-generator'].includes(id)) {
      const def = id === 'tone-generator' ? '440, sine, 1.5'
        : id === 'noise-generator' ? 'pink, 1.5'
        : id === 'frequency-sweep' ? '100, 2000, 2.0'
        : id === 'binaural-beats' ? '220, 10, 2.0'
        : '123456*#';

      let activeCtx = null, activeNodes = [], activeWavUrl = null;
      const stopLiveSynth = () => {
        activeNodes.forEach(n => { try { n.stop?.(); n.disconnect?.(); } catch (_) {} });
        activeNodes = [];
        if (activeCtx && activeCtx.state !== 'closed') {
          activeCtx.close().catch(() => {});
          activeCtx = null;
        }
      };

      const dtmfPadHtml = id === 'dtmf-generator'
        ? `<div class="grid grid-cols-4 gap-1.5 w-full sm:w-auto">${Object.keys(DTMF_FREQS).map(k => `<button type="button" data-dtmf="${k}" class="px-3 py-1.5 rounded border-2 border-black bg-card-bg hover:bg-brand-yellow hover:text-black font-mono font-black text-xs">${k}</button>`).join('')}</div>`
        : '';

      const studio = mountTextTransformTool(container, {
        inputLabel: id === 'dtmf-generator' ? 'Phone Sequence (0-9, *, #, A-D)' : 'Synth Parameters (comma separated)',
        outputLabel: 'Synthesized Audio WAV & Live Preview',
        defaultInput: def,
        actionLabel: `Synthesize ${tool.name} WAV`,
        outputFilename: `${id}.wav`,
        controlsHtml: `
          <div class="flex flex-wrap items-center gap-2.5 w-full">
            <button type="button" id="k-syn-play" class="btn-boxy px-4 py-1.5 bg-brand-lime text-black text-xs font-black">▶ Play Live Preview</button>
            <button type="button" id="k-syn-stop" class="btn-boxy px-4 py-1.5 bg-red-500 text-white text-xs font-black">■ Stop Audio</button>
            ${dtmfPadHtml}
          </div>`,
        transformFn: async (inp) => {
          const sr = 22050;
          let channels, metaLabel = '';
          if (id === 'tone-generator') {
            const [freqStr='440', waveRaw='sine', durStr='1.5'] = inp.split(',').map(s => s.trim());
            const f = Math.min(18000, Math.max(20, parseFloat(freqStr) || 440));
            const wave = ['sine', 'square', 'saw', 'sawtooth', 'triangle'].includes(waveRaw.toLowerCase()) ? waveRaw.toLowerCase() : 'sine';
            const dur = Math.min(10, Math.max(0.2, parseFloat(durStr) || 1.5));
            metaLabel = `${f} Hz • ${wave} • ${dur.toFixed(1)}s`;
            channels = synthesizeWaveSamples(sr, dur, (t) => {
              const p = (t * f) % 1;
              const v = wave === 'square' ? (p < 0.5 ? 0.5 : -0.5)
                : (wave === 'saw' || wave === 'sawtooth') ? (p * 2 - 1) * 0.5
                : wave === 'triangle' ? (1 - 4 * Math.abs(p - 0.5)) * 0.6
                : Math.sin(2 * Math.PI * f * t) * 0.6;
              return [v, v];
            });
          } else if (id === 'noise-generator') {
            const [kindRaw='pink', durStr='1.5'] = inp.split(',').map(s => s.trim().toLowerCase());
            const kind = ['white', 'pink', 'brown'].includes(kindRaw) ? kindRaw : 'pink';
            const dur = Math.min(10, Math.max(0.2, parseFloat(durStr) || 1.5));
            metaLabel = `${kind.toUpperCase()} NOISE • ${dur.toFixed(1)}s`;
            let b0=0,b1=0,b2=0, brown=0;
            channels = synthesizeWaveSamples(sr, dur, () => {
              const w = Math.random() * 2 - 1;
              if (kind === 'brown') { brown = Math.max(-1, Math.min(1, brown + w * 0.04)); return [brown * 0.5, brown * 0.5]; }
              if (kind === 'pink') { b0 = 0.99765*b0 + w*0.099; b1 = 0.963*b1 + w*0.296; b2 = 0.57*b2 + w*1.05; const p = (b0+b1+b2+w*0.18)*0.15; return [p, p]; }
              return [w * 0.35, w * 0.35];
            });
          } else if (id === 'frequency-sweep') {
            const parts = inp.split(',').map(Number);
            const f0 = Math.min(18000, Math.max(20, parts[0] || 100));
            const f1 = Math.min(18000, Math.max(20, parts[1] || 2000));
            const dur = Math.min(10, Math.max(0.2, parts[2] || 2.0));
            metaLabel = `SWEEP ${f0} Hz → ${f1} Hz • ${dur.toFixed(1)}s`;
            let phase = 0;
            channels = synthesizeWaveSamples(sr, dur, (t, i, n) => {
              const curF = f0 + ((f1 - f0) * i) / Math.max(1, n);
              phase += (2 * Math.PI * curF) / sr;
              const v = Math.sin(phase) * 0.5;
              return [v, v];
            });
          } else if (id === 'binaural-beats') {
            const parts = inp.split(',').map(Number);
            const base = Math.min(1200, Math.max(40, parts[0] || 220));
            const beat = Math.min(60, Math.max(0.5, Math.abs(parts[1] ?? 10)));
            const dur = Math.min(10, Math.max(0.2, parts[2] || 2.0));
            metaLabel = `L:${base}Hz / R:${base + beat}Hz (Δ${beat}Hz) • ${dur.toFixed(1)}s`;
            channels = synthesizeWaveSamples(sr, dur, (t) => [
              Math.sin(2 * Math.PI * base * t) * 0.5,
              Math.sin(2 * Math.PI * (base + beat) * t) * 0.5
            ]);
          } else { // dtmf-generator
            const digits = inp.toUpperCase().split('').filter(c => c in DTMF_FREQS);
            const useDigits = digits.length ? digits : ['1'];
            metaLabel = `DTMF (${useDigits.join('')})`;
            const seg = Math.round(sr * 0.14), gap = Math.round(sr * 0.04);
            const buf = new Float32Array(useDigits.length * (seg + gap));
            useDigits.forEach((d, idx) => {
              const [f1, f2] = DTMF_FREQS[d]; const start = idx * (seg + gap);
              for (let i = 0; i < seg; i++) buf[start + i] = (Math.sin(2*Math.PI*f1*(i/sr)) + Math.sin(2*Math.PI*f2*(i/sr))) * 0.35;
            });
            channels = [buf, buf];
          }
          const wav = MC.audioBufferToWavBlob(channels, sr, 16);
          revokeLater(activeWavUrl);
          activeWavUrl = URL.createObjectURL(wav);
          const waveUrl = renderWaveformDataUrl(channels[0], metaLabel);
          container._lastSynthChannels = channels;
          container._lastSynthSr = sr;
          return {
            text: `Synthesized ${wav.size.toLocaleString()} bytes RIFF WAV @ ${sr} Hz (${(channels[0].length / sr).toFixed(2)}s)\nSpec: ${metaLabel}`,
            html: `
              <div class="boxy-card p-3 space-y-2.5 mt-2" style="background:var(--card-bg-alt)">
                <img alt="Synthesized audio waveform" src="${waveUrl}" class="w-full rounded-lg border-2 border-black"/>
                <audio controls class="w-full" src="${activeWavUrl}"></audio>
              </div>`,
            blob: wav,
            filename: `${id}.wav`
          };
        }
      });

      const playSynthNow = async () => {
        stopLiveSynth();
        try {
          await studio.run();
          const ch = container._lastSynthChannels;
          const sr = container._lastSynthSr || 22050;
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC || !ch) return;
          activeCtx = new AC();
          if (activeCtx.state === 'suspended') await activeCtx.resume();
          const buf = activeCtx.createBuffer(ch.length, ch[0].length, sr);
          ch.forEach((c, idx) => buf.copyToChannel(c, idx));
          const src = activeCtx.createBufferSource();
          src.buffer = buf;
          src.connect(activeCtx.destination);
          src.onended = () => { if (!document.body.contains(container)) stopLiveSynth(); };
          src.start();
          activeNodes.push(src);
        } catch (e) {}
      };
      container.querySelector('#k-syn-play').onclick = playSynthNow;
      container.querySelector('#k-syn-stop').onclick = stopLiveSynth;
      window.kitCleanupCurrent = () => {
        stopLiveSynth();
        revokeLater(activeWavUrl);
        activeWavUrl = null;
      };

      if (id === 'dtmf-generator') {
        container.querySelectorAll('[data-dtmf]').forEach(btn => {
          btn.onclick = () => {
            const key = btn.getAttribute('data-dtmf');
            studio.inA.value = (studio.inA.value || '') + key;
            studio.run();
            // Instant live WebAudio dual-tone beep on key press
            try {
              const AC = window.AudioContext || window.webkitAudioContext;
              if (!AC) return;
              const ctx = new AC();
              const [f1, f2] = DTMF_FREQS[key];
              const g = ctx.createGain();
              g.gain.setValueAtTime(0.25, ctx.currentTime);
              g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
              g.connect(ctx.destination);
              [f1, f2].forEach(freq => {
                const osc = ctx.createOscillator();
                osc.frequency.value = freq;
                osc.connect(g);
                osc.start();
                osc.stop(ctx.currentTime + 0.16);
              });
              setTimeout(() => ctx.close().catch(() => {}), 250);
            } catch (e) {}
          };
        });
      }
      return;
    }

    // 4. Images -> Animated GIF (Media category variant)
    if (id === 'gif-maker-media') {
      mountFileTool(container, {
        accept: 'image/*', multiple: true, buttonLabel: 'Create Animated GIF',
        controlsHtml: `<div class="text-xs font-bold"><label>Frame Delay (ms): <input id="k-gm-del" type="number" min="40" max="2000" value="300" class="w-24 px-2 py-1 rounded border-2 border-black bg-black/15"/></label></div>`,
        onFilesReady: async (files, outEl) => {
          const imgs = await Promise.all(files.map(window.KitUI.loadImageFromFile));
          const delay = Math.max(40, parseInt(document.getElementById('k-gm-del')?.value || '300', 10));
          const w = Math.max(1, Math.min(480, imgs[0].width)), h = Math.max(1, Math.round(imgs[0].height * (w / Math.max(1, imgs[0].width))));
          const frames = imgs.map(im => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); return c; });
          const gifBlob = MC.encodeAnimatedGif(frames, delay);
          if (outEl._kitPreviewUrl) { try { URL.revokeObjectURL(outEl._kitPreviewUrl); } catch (_) {} }
          const url = URL.createObjectURL(gifBlob);
          outEl._kitPreviewUrl = url;
          outEl.innerHTML = `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><img alt="Animated GIF preview" src="${url}" class="max-h-64 rounded-lg border-2 border-black"/><div class="text-xs font-mono opacity-75">${frames.length} frame(s) • ${w}×${h}px • ${delay}ms/frame</div></div>`;
          setLastResult(gifBlob, 'animated_clip.gif', outEl.appendChild(document.createElement('div')));
        }
      });
      return;
    }

    // 5. GIF Frame Extractor (multi-frame via ImageDecoder when supported, canvas fallback)
    if (id === 'gif-frames') {
      mountFileTool(container, {
        accept: '.gif,image/gif', buttonLabel: 'Extract GIF Frames',
        onFilesReady: async (files, outEl) => {
          const zip = new JSZip();
          const thumbs = [];
          if (typeof window.ImageDecoder !== 'undefined') {
            try {
              const bytes = await readFileAsBytes(files[0]);
              const dec = new window.ImageDecoder({ data: bytes, type: 'image/gif' });
              await dec.tracks.ready;
              const count = Math.min(60, dec.tracks.selectedTrack?.frameCount || 1);
              for (let i = 0; i < count; i++) {
                const res = await dec.decode({ frameIndex: i });
                const c = document.createElement('canvas');
                c.width = res.image.displayWidth || res.image.codedWidth;
                c.height = res.image.displayHeight || res.image.codedHeight;
                c.getContext('2d').drawImage(res.image, 0, 0);
                res.image.close();
                const dataUrl = c.toDataURL('image/png');
                zip.file(`frame_${String(i + 1).padStart(3, '0')}.png`, window.dataUrlToBytes(dataUrl));
                if (thumbs.length < 8) thumbs.push(dataUrl);
              }
            } catch (e) {}
          }
          if (!thumbs.length) {
            const img = await window.KitUI.loadImageFromFile(files[0]);
            const c = document.createElement('canvas'); c.width = Math.max(1, img.width); c.height = Math.max(1, img.height);
            c.getContext('2d').drawImage(img, 0, 0);
            const dataUrl = c.toDataURL('image/png');
            zip.file('frame_001.png', window.dataUrlToBytes(dataUrl));
            thumbs.push(dataUrl);
          }
          outEl.innerHTML = `<div class="boxy-card p-3 space-y-2" style="background:var(--card-bg)"><div class="text-xs font-black uppercase">Extracted ${Object.keys(zip.files).length} Frame(s)</div><div class="flex flex-wrap gap-2">${thumbs.map((u, idx) => `<img src="${u}" alt="Frame ${idx + 1}" class="h-20 rounded border-2 border-black"/>`).join('')}</div></div>`;
          setLastResult(await zip.generateAsync({ type: 'blob' }), 'gif_frames.zip', outEl.appendChild(document.createElement('div')));
        }
      });
      return;
    }

    // 6. Video Tools
    if (id.startsWith('video-') || id === 'mute-video' || id === 'extract-audio') {
      const accept = id === 'extract-audio' ? 'video/*,audio/*' : 'video/*';
      let innerCtrl = '';
      if (id === 'video-trim') innerCtrl += `<label>Start (s): <input id="k-vt-s" type="number" min="0" step="0.1" value="0" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>End (s): <input id="k-vt-e" type="number" min="0.1" step="0.1" value="2" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
      else if (id === 'video-crop') innerCtrl += `<label>Ratio: <select id="k-vc-r" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="1">1:1 Square</option><option value="1.777">16:9 Wide</option><option value="0.5625">9:16 Vertical</option></select></label>`;
      else if (id === 'video-resize' || id === 'video-compress') innerCtrl += `<label>Width (px): <input id="k-vr-w" type="number" min="64" max="3840" value="480" class="w-20 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
      else if (id === 'video-rotate') innerCtrl += `<label>Angle: <select id="k-vro-a" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label>`;
      else if (id === 'video-speed') innerCtrl += `<label>Speed (0.25x–4x): <input id="k-vs-f" type="number" min="0.25" max="4" step="0.25" value="1.5" class="w-20 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
      else if (id === 'video-converter') innerCtrl += `<label>Target Format: <select id="k-vfmt" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="video/webm">WebM Video</option><option value="image/gif">Animated GIF</option></select></label>`;
      const controlsHtml = innerCtrl ? `<div class="flex flex-wrap gap-3 text-xs font-bold">${innerCtrl}</div>` : '';

      mountFileTool(container, {
        accept, buttonLabel: `Process ${tool.name}`, controlsHtml,
        onFilesReady: async (files, outEl) => {
          const f = files[0];
          const url = URL.createObjectURL(f);
          const vid = document.createElement('video');
          vid.muted = true; vid.playsInline = true; vid.src = url;
          await new Promise((res) => {
            vid.onloadeddata = () => res();
            vid.onerror = () => res();
            setTimeout(res, 1200);
          });
          const vw = Math.max(1, vid.videoWidth || 480), vh = Math.max(1, vid.videoHeight || 270);
          const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 1.0;

          const seekVideoTo = async (t) => {
            if (vid.readyState < 2 || !Number.isFinite(t)) return;
            const target = Math.max(0, Math.min(Math.max(0, dur - 0.02), t));
            if (Math.abs((vid.currentTime || 0) - target) < 0.01) return;
            await new Promise((res) => {
              let settled = false;
              const done = () => { if (!settled) { settled = true; vid.removeEventListener('seeked', done); res(); } };
              vid.addEventListener('seeked', done, { once: true });
              try { vid.currentTime = target; } catch (_) { done(); }
              setTimeout(done, 450);
            });
          };

          if (id === 'video-inspector') {
            const rep = `File: ${f.name}\nSize: ${f.size.toLocaleString()} bytes\nType: ${f.type || 'video/webm'}\nResolution: ${vw}×${vh}\nAspect: ${(vw / vh).toFixed(3)}\nDuration: ${dur.toFixed(2)}s`;
            outEl.innerHTML = `<pre class="boxy-card p-4 text-xs font-mono" style="background:var(--card-bg)">${esc(rep)}</pre>`;
            setLastResult(new Blob([rep], { type: 'text/plain' }), 'video_metadata.txt', outEl.appendChild(document.createElement('div')));
            vid.removeAttribute('src'); vid.load(); revokeLater(url); return;
          }
          if (id === 'extract-audio') {
            const bytes = await readFileAsBytes(f);
            try {
              const dec = await decodeAudioUniversal(bytes);
              const wav = MC.audioBufferToWavBlob(dec.channels, dec.sampleRate, 16);
              outEl.innerHTML = '';
              setLastResult(wav, `${f.name.replace(/\.[^.]+$/, '')}_audio.wav`, outEl.appendChild(document.createElement('div')));
            } catch (e) {
              vid.removeAttribute('src'); vid.load(); revokeLater(url);
              throw new Error(`Could not extract a decodable audio track from "${f.name}" (${e?.message || 'unsupported audio codec'}).`);
            }
            vid.removeAttribute('src'); vid.load(); revokeLater(url); return;
          }

          // Compute transform canvas dimensions
          const rotAng = id === 'video-rotate' ? (parseInt(document.getElementById('k-vro-a')?.value || '90', 10) || 90) : 0;
          let sx = 0, sy = 0, sw = vw, sh = vh, outW = vw, outH = vh;
          if (id === 'video-crop') {
            const ratio = Math.max(0.2, parseFloat(document.getElementById('k-vc-r')?.value || '1') || 1);
            if (vw / vh > ratio) { sw = Math.max(1, Math.round(vh * ratio)); sx = Math.round((vw - sw) / 2); }
            else { sh = Math.max(1, Math.round(vw / ratio)); sy = Math.round((vh - sh) / 2); }
            outW = sw; outH = sh;
          } else if (id === 'video-resize' || id === 'video-compress') {
            outW = Math.max(64, Math.min(3840, parseInt(document.getElementById('k-vr-w')?.value || '480', 10) || 480));
            outH = Math.max(32, Math.round(vh * (outW / vw)));
          }
          const swap = rotAng === 90 || rotAng === 270;
          const cw = swap ? outH : outW;
          const ch = swap ? outW : outH;
          const drawCurrentFrame = (targetCanvas, label) => {
            const ctx = targetCanvas.getContext('2d');
            ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
            ctx.save();
            ctx.translate(targetCanvas.width / 2, targetCanvas.height / 2);
            if (rotAng) ctx.rotate((rotAng * Math.PI) / 180);
            if (vid.readyState >= 2 && vid.videoWidth > 0) {
              ctx.drawImage(vid, sx, sy, sw, sh, -outW / 2, -outH / 2, outW, outH);
            } else {
              ctx.fillStyle = '#09090b'; ctx.fillRect(-outW / 2, -outH / 2, outW, outH);
              ctx.fillStyle = '#a3e635'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
              ctx.fillText(label || f.name, 0, 0);
            }
            ctx.restore();
          };

          const targetFmt = id === 'video-converter' ? (document.getElementById('k-vfmt')?.value || 'video/webm') : '';
          const trimStart = id === 'video-trim' ? Math.max(0, Math.min(dur - 0.05, parseFloat(document.getElementById('k-vt-s')?.value || '0') || 0)) : 0;
          const trimEnd = id === 'video-trim' ? Math.max(trimStart + 0.05, Math.min(dur, parseFloat(document.getElementById('k-vt-e')?.value || String(dur)) || dur)) : dur;

          if (id === 'video-frames' || id === 'video-thumbnails') {
            const zip = new JSZip();
            const fractions = [0.1, 0.35, 0.6, 0.85];
            const thumbs = [];
            const fc = document.createElement('canvas'); fc.width = cw; fc.height = ch;
            for (let k = 0; k < fractions.length; k++) {
              const tStamp = fractions[k] * dur;
              await seekVideoTo(tStamp);
              drawCurrentFrame(fc, `${f.name} (${tStamp.toFixed(2)}s)`);
              const dataUrl = fc.toDataURL('image/png');
              thumbs.push({ url: dataUrl, ts: tStamp });
              zip.file(`frame_${k + 1}_${tStamp.toFixed(2)}s.png`, window.dataUrlToBytes(dataUrl));
            }
            outEl.innerHTML = `<div class="boxy-card p-3 flex flex-wrap gap-2 justify-center" style="background:var(--card-bg)">${thumbs.map((th, k) => `<div class="flex flex-col items-center gap-1"><img src="${th.url}" alt="Frame ${k + 1}" class="h-20 rounded border-2 border-black"/><span class="text-[10px] font-mono">${th.ts.toFixed(2)}s</span></div>`).join('')}</div>`;
            setLastResult(await zip.generateAsync({ type: 'blob' }), `video_frames.zip`, outEl.appendChild(document.createElement('div')));
          } else if (id === 'video-to-gif' || targetFmt === 'image/gif') {
            const span = Math.max(0.1, trimEnd - trimStart);
            const nFrames = vid.readyState >= 2 && vid.videoWidth > 0 ? Math.min(14, Math.max(4, Math.round(span * 5))) : 2;
            const gw = Math.min(480, cw), gh = Math.max(1, Math.round(ch * (gw / Math.max(1, cw))));
            const gifFrames = [];
            for (let k = 0; k < nFrames; k++) {
              const tStamp = trimStart + (nFrames > 1 ? (k / (nFrames - 1)) * span : 0);
              await seekVideoTo(tStamp);
              const fc = document.createElement('canvas'); fc.width = gw; fc.height = gh;
              const fctx = fc.getContext('2d');
              fctx.save();
              fctx.translate(gw / 2, gh / 2);
              if (rotAng) fctx.rotate((rotAng * Math.PI) / 180);
              const gOutW = swap ? gh : gw, gOutH = swap ? gw : gh;
              if (vid.readyState >= 2 && vid.videoWidth > 0) {
                fctx.drawImage(vid, sx, sy, sw, sh, -gOutW / 2, -gOutH / 2, gOutW, gOutH);
              } else {
                fctx.fillStyle = '#09090b'; fctx.fillRect(-gOutW / 2, -gOutH / 2, gOutW, gOutH);
                fctx.fillStyle = '#a3e635'; fctx.font = 'bold 14px monospace'; fctx.textAlign = 'center';
                fctx.fillText(`${f.name} #${k + 1}`, 0, 0);
              }
              fctx.restore();
              gifFrames.push(fc);
            }
            const delayMs = Math.max(60, Math.round((span * 1000) / Math.max(1, gifFrames.length)));
            const gifBlob = MC.encodeAnimatedGif(gifFrames, delayMs);
            if (outEl._kitPreviewUrl) { try { URL.revokeObjectURL(outEl._kitPreviewUrl); } catch (_) {} }
            const gUrl = URL.createObjectURL(gifBlob);
            outEl._kitPreviewUrl = gUrl;
            outEl.innerHTML = `<div class="boxy-card p-3 flex flex-col items-center gap-2" style="background:var(--card-bg)"><img src="${gUrl}" alt="GIF preview" class="max-h-56 rounded border-2 border-black"/><div class="text-xs font-mono opacity-75">${gifFrames.length} frames • ${gw}×${gh}px • ${delayMs}ms/frame</div></div>`;
            setLastResult(gifBlob, 'clip.gif', outEl.appendChild(document.createElement('div')));
          } else if (typeof document.createElement('canvas').captureStream === 'function' && typeof MediaRecorder !== 'undefined') {
            const c = document.createElement('canvas'); c.width = cw; c.height = ch;
            const speed = id === 'video-speed' ? Math.max(0.25, parseFloat(document.getElementById('k-vs-f')?.value || '1.5')) : 1;
            const span = Math.max(0.2, Math.min(4.0, trimEnd - trimStart));
            const nSteps = vid.readyState >= 2 && vid.videoWidth > 0 ? Math.min(20, Math.max(4, Math.round(span * 8))) : 4;
            const stream = c.captureStream(Math.min(30, Math.max(8, Math.round(12 * speed))));
            const rec = new MediaRecorder(stream);
            const chunks = [];
            rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
            const done = new Promise(r => { rec.onstop = () => r(); });
            await seekVideoTo(trimStart);
            drawCurrentFrame(c, f.name);
            rec.start();
            const stepDelay = Math.max(25, Math.min(120, Math.round((span * 1000) / (nSteps * speed))));
            for (let k = 1; k < nSteps; k++) {
              const tStamp = trimStart + (k / (nSteps - 1)) * span;
              await seekVideoTo(tStamp);
              drawCurrentFrame(c, f.name);
              await new Promise(r => setTimeout(r, stepDelay));
            }
            if (rec.state !== 'inactive') rec.stop();
            await done;
            const hasVideo = chunks.length > 0;
            const outBlob = new Blob(hasVideo ? chunks : [await canvasToBlob(c, 'image/png')], { type: hasVideo ? 'video/webm' : 'image/png' });
            const outExt = hasVideo ? 'webm' : 'png';
            outEl.innerHTML = `<div class="text-xs font-mono opacity-75 px-1">${c.width}×${c.height}px • ${nSteps} captured frames • ${id}${id === 'video-speed' ? ` (${speed}x)` : ''}${id === 'video-trim' ? ` (${trimStart.toFixed(1)}s–${trimEnd.toFixed(1)}s)` : ''}${hasVideo ? '' : ' (PNG snapshot fallback)'}</div>`;
            setLastResult(outBlob, `${f.name.replace(/\.[^.]+$/, '')}_${id}.${outExt}`, outEl.appendChild(document.createElement('div')));
          } else {
            const c = document.createElement('canvas'); c.width = cw; c.height = ch;
            await seekVideoTo(trimStart);
            drawCurrentFrame(c, f.name);
            const png = await canvasToBlob(c, 'image/png');
            outEl.innerHTML = `<div class="boxy-card p-3 flex justify-center" style="background:var(--card-bg)"><img src="${c.toDataURL('image/png')}" class="max-h-56 rounded border-2 border-black"/></div>`;
            setLastResult(png, `video_frame.png`, outEl.appendChild(document.createElement('div')));
          }
          vid.removeAttribute('src'); vid.load(); revokeLater(url);
        }
      });
      return;
    }

    // 7. All Audio Processing / Analysis Tools
    let innerAudioCtrl = '';
    if (id === 'audio-trimmer') innerAudioCtrl += `<label>Start (s): <input id="k-at-s" type="number" min="0" step="0.1" value="0" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>End (s): <input id="k-at-e" type="number" min="0.1" step="0.1" value="2" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    else if (id === 'audio-volume') innerAudioCtrl += `<label>Gain (0.1–5.0x): <input id="k-av-g" type="number" min="0.1" max="5" step="0.1" value="1.5" class="w-20 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    else if (id === 'audio-speed' || id === 'audio-tempo') innerAudioCtrl += `<label>Factor (0.5–2.0x): <input id="k-as-f" type="number" min="0.5" max="2.0" step="0.1" value="1.25" class="w-20 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    else if (id === 'audio-pitch') innerAudioCtrl += `<label>Semitones (-12 to +12): <input id="k-ap-s" type="number" min="-12" max="12" value="3" class="w-20 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    else if (id === 'audio-converter') innerAudioCtrl += `<label>Bit Depth: <select id="k-ac-b" class="px-2 py-1 rounded border-2 border-black bg-black/15"><option value="16">16-bit PCM</option><option value="24">24-bit PCM</option><option value="32">32-bit IEEE Float</option></select></label>`;
    else if (id === 'audio-equalizer') innerAudioCtrl += `<label>Low (-12..+12dB): <input id="k-eq-l" type="number" min="-12" max="12" value="4" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>Mid (dB): <input id="k-eq-m" type="number" min="-12" max="12" value="0" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label><label>High (dB): <input id="k-eq-h" type="number" min="-12" max="12" value="3" class="w-16 px-2 py-1 rounded border-2 border-black bg-black/15"/></label>`;
    const controlsHtml = innerAudioCtrl ? `<div class="flex flex-wrap gap-3 text-xs font-bold">${innerAudioCtrl}</div>` : '';

    mountFileTool(container, {
      accept: 'audio/*,.wav,.mp3,.ogg,.m4a,.flac',
      multiple: id === 'audio-joiner',
      buttonLabel: `Process ${tool.name}`,
      controlsHtml,
      onFilesReady: async (files, outEl) => {
        const bytes = await readFileAsBytes(files[0]);
        const dec = await decodeAudioUniversal(bytes);
        const sr = dec.sampleRate;
        let ch = dec.channels;
        const base = files[0].name.replace(/\.[^.]+$/, '');

        if (id === 'audio-inspector') {
          const s0 = ch[0] || new Float32Array(1);
          let peak = 0, sumSq = 0;
          for (let i = 0; i < s0.length; i++) {
            const a = Math.abs(s0[i]);
            if (a > peak) peak = a;
            sumSq += s0[i] * s0[i];
          }
          const rms = Math.sqrt(sumSq / Math.max(1, s0.length));
          const peakDb = peak > 1e-6 ? (20 * Math.log10(peak)).toFixed(1) : '-inf';
          const rmsDb = rms > 1e-6 ? (20 * Math.log10(rms)).toFixed(1) : '-inf';
          const rep = `File: ${files[0].name}\nChannels: ${ch.length}\nSample Rate: ${sr} Hz\nSamples/ch: ${s0.length.toLocaleString()}\nDuration: ${dec.duration.toFixed(3)}s\nPeak: ${peakDb} dBFS | RMS: ${rmsDb} dBFS`;
          const wUrl = renderWaveformDataUrl(s0, `${sr} Hz • ${ch.length}ch`);
          outEl.innerHTML = `<div class="boxy-card p-4 space-y-3" style="background:var(--card-bg)"><img src="${wUrl}" alt="Audio waveform" class="w-full rounded-lg border-2 border-black"/><pre class="text-xs font-mono">${esc(rep)}</pre></div>`;
          setLastResult(new Blob([rep], { type: 'text/plain' }), `${base}_info.txt`, outEl.appendChild(document.createElement('div')));
          return;
        }
        if (id === 'audio-waveform' || id === 'audio-spectrogram') {
          const c = document.createElement('canvas'); c.width = 760; c.height = 280;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, c.width, c.height);
          const s0 = ch[0] || new Float32Array(256);
          const padL = 46, padB = 26, plotW = c.width - padL - 12, plotH = c.height - padB - 14;

          if (id === 'audio-waveform') {
            // Grid lines
            ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1;
            [0.25, 0.5, 0.75].forEach(f => {
              const yy = 10 + f * plotH;
              ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + plotW, yy); ctx.stroke();
            });
            ctx.strokeStyle = '#a3e635'; ctx.lineWidth = 1.8; ctx.beginPath();
            const step = Math.max(1, Math.floor(s0.length / plotW));
            for (let x = 0; x < plotW; x++) {
              const start = Math.min(s0.length - 1, Math.floor((x / plotW) * s0.length));
              let mn = 1, mx = -1;
              for (let j = 0; j < step && start + j < s0.length; j++) {
                const v = s0[start + j];
                if (v < mn) mn = v;
                if (v > mx) mx = v;
              }
              const y1 = 10 + plotH / 2 - mx * (plotH * 0.45);
              const y2 = 10 + plotH / 2 - mn * (plotH * 0.45);
              ctx.moveTo(padL + x, y1);
              ctx.lineTo(padL + x, Math.abs(y2 - y1) < 1 ? y1 + 1.5 : y2);
            }
            ctx.stroke();
            ctx.fillStyle = '#a1a1aa'; ctx.font = '10px monospace';
            ctx.fillText('+1.0', 6, 20); ctx.fillText(' 0.0', 6, 10 + plotH / 2 + 3); ctx.fillText('-1.0', 6, 10 + plotH);
          } else {
            const fftSize = 256;
            const cols = Math.min(120, Math.max(1, Math.ceil(s0.length / fftSize)));
            const cw = plotW / cols, bins = 64, bh = plotH / bins;
            for (let x = 0; x < cols; x++) {
              const start = Math.floor((x / cols) * Math.max(0, s0.length - fftSize));
              const slice = new Float32Array(fftSize);
              slice.set(s0.subarray(start, Math.min(s0.length, start + fftSize)));
              const mag = MC.fftMagnitude(slice);
              for (let b = 0; b < bins; b++) {
                const dbNorm = Math.min(1, Math.log10(1 + mag[b] * 60) / 1.8);
                const r = Math.round(Math.min(255, dbNorm * 320));
                const g = Math.round(Math.max(0, Math.min(255, (dbNorm - 0.35) * 360)));
                const bl = Math.round(Math.min(255, 40 + (1 - Math.abs(dbNorm - 0.35)) * 180));
                ctx.fillStyle = `rgb(${r},${g},${bl})`;
                ctx.fillRect(padL + x * cw, 10 + plotH - (b + 1) * bh, Math.ceil(cw + 0.5), Math.ceil(bh + 0.5));
              }
            }
            ctx.fillStyle = '#a1a1aa'; ctx.font = '10px monospace';
            ctx.fillText(`${Math.round(sr / 2000)}kHz`, 4, 20);
            ctx.fillText(`${Math.round(sr / 4000)}kHz`, 4, 10 + plotH / 2);
            ctx.fillText('0Hz', 10, 10 + plotH);
          }
          // Time axis footer
          ctx.fillStyle = '#e4e4e7'; ctx.font = '10px monospace';
          ctx.fillText('0.00s', padL, c.height - 8);
          ctx.fillText(`${(dec.duration / 2).toFixed(2)}s`, padL + plotW / 2 - 14, c.height - 8);
          ctx.fillText(`${dec.duration.toFixed(2)}s`, padL + plotW - 36, c.height - 8);

          c.className = 'w-full rounded-xl border-2 border-black boxy-shadow';
          if (outEl._kitPreviewUrl) { try { URL.revokeObjectURL(outEl._kitPreviewUrl); } catch (_) {} }
          const origWavUrl = URL.createObjectURL(MC.audioBufferToWavBlob(ch, sr, 16));
          outEl._kitPreviewUrl = origWavUrl;
          outEl.innerHTML = `<div class="boxy-card p-3 space-y-3" style="background:var(--card-bg)"><div id="k-media-canv"></div><audio controls class="w-full" src="${origWavUrl}"></audio></div>`;
          outEl.querySelector('#k-media-canv').appendChild(c);
          setLastResult(await canvasToBlob(c, 'image/png'), `${base}_${id}.png`, outEl.appendChild(document.createElement('div')));
          return;
        }

        if (id === 'audio-trimmer') {
          const maxLen = Math.max(1, ch[0].length);
          const s = Math.min(maxLen - 1, Math.max(0, Math.floor((parseFloat(document.getElementById('k-at-s')?.value || '0') || 0) * sr)));
          const e = Math.min(maxLen, Math.max(s + 1, Math.floor((parseFloat(document.getElementById('k-at-e')?.value || '2') || 2) * sr)));
          ch = ch.map(a => a.slice(s, e));
        } else if (id === 'audio-volume') {
          const g = Math.max(0.05, Math.min(10, parseFloat(document.getElementById('k-av-g')?.value || '1.5') || 1.5));
          ch = ch.map(a => a.map(v => Math.max(-1, Math.min(1, v * g))));
        } else if (id === 'audio-fade') {
          const fadeN = Math.min(Math.floor(ch[0].length * 0.25), Math.round(sr * 0.5));
          ch = ch.map(a => { const b = new Float32Array(a); for (let i = 0; i < fadeN; i++) { b[i] *= i / fadeN; b[b.length - 1 - i] *= i / fadeN; } return b; });
        } else if (id === 'reverse-audio') {
          ch = ch.map(a => new Float32Array(a).reverse());
        } else if (id === 'normalize-audio') {
          let peak = 0; ch.forEach(a => a.forEach(v => { if (Math.abs(v) > peak) peak = Math.abs(v); }));
          const mul = peak > 1e-4 ? 0.98 / peak : 1;
          ch = ch.map(a => a.map(v => v * mul));
        } else if (id === 'remove-silence') {
          const thr = 0.01;
          let st = 0, en = ch[0].length - 1;
          while (st < en && Math.abs(ch[0][st]) < thr) st++;
          while (en > st && Math.abs(ch[0][en]) < thr) en--;
          if (st >= en) { st = 0; en = ch[0].length - 1; }
          ch = ch.map(a => a.slice(st, Math.max(st + 1, en + 1)));
        } else if (id === 'stereo-to-mono') {
          const mono = new Float32Array(ch[0].length);
          for (let i = 0; i < mono.length; i++) mono[i] = ch.reduce((s, a) => s + a[i], 0) / ch.length;
          ch = [mono];
        } else if (id === 'audio-speed') {
          const f = Math.min(4.0, Math.max(0.25, parseFloat(document.getElementById('k-as-f')?.value || '1.25') || 1.25));
          ch = ch.map(a => MC.resampleLinear(a, f));
        } else if (id === 'audio-tempo') {
          const f = Math.min(4.0, Math.max(0.5, parseFloat(document.getElementById('k-as-f')?.value || '1.25') || 1.25));
          ch = ch.map(a => MC.olaTimeStretch(a, f));
        } else if (id === 'audio-pitch') {
          const semi = Math.min(12, Math.max(-12, parseFloat(document.getElementById('k-ap-s')?.value || '3') || 0));
          const ratio = Math.pow(2, semi / 12);
          ch = ch.map(a => MC.olaTimeStretch(MC.resampleLinear(a, ratio), 1 / ratio));
        } else if (id === 'audio-joiner' && files.length > 1) {
          const allDec = [dec];
          for (let k = 1; k < files.length; k++) allDec.push(await decodeAudioUniversal(await readFileAsBytes(files[k])));
          const maxCh = Math.max(1, ...allDec.map(d => d.channels.length));
          const resampledTracks = allDec.map(d => {
            const ratio = d.sampleRate / sr;
            return Array.from({ length: maxCh }, (_, ci) => {
              const srcCh = d.channels[Math.min(ci, d.channels.length - 1)];
              return Math.abs(ratio - 1) > 0.005 ? MC.resampleLinear(srcCh, ratio) : srcCh;
            });
          });
          const totLen = resampledTracks.reduce((s, tr) => s + tr[0].length, 0);
          ch = Array.from({ length: maxCh }, (_, ci) => {
            const merged = new Float32Array(totLen);
            let off = 0;
            resampledTracks.forEach(tr => {
              merged.set(tr[ci], off);
              off += tr[0].length;
            });
            return merged;
          });
        } else if (id === 'audio-equalizer') {
          const low = parseFloat(document.getElementById('k-eq-l')?.value || '4') || 0;
          const mid = parseFloat(document.getElementById('k-eq-m')?.value || '0') || 0;
          const high = parseFloat(document.getElementById('k-eq-h')?.value || '3') || 0;
          ch = ch.map(a => applyBiquadEQ(a, sr, low, mid, high));
        }

        const bits = parseInt(document.getElementById('k-ac-b')?.value || '16', 10);
        const outWav = MC.audioBufferToWavBlob(ch, sr, bits);
        const wUrl = renderWaveformDataUrl(ch[0], `${(ch[0].length / sr).toFixed(2)}s • ${ch.length}ch • ${bits}-bit`);
        outEl.innerHTML = `<div class="boxy-card p-3 space-y-2.5" style="background:var(--card-bg)"><img src="${wUrl}" alt="Processed audio waveform" class="w-full rounded-lg border-2 border-black"/></div>`;
        setLastResult(outWav, `${base}_${id}.wav`, outEl.appendChild(document.createElement('div')));
      }
    });
  }

  window.KitMediaEngine = { mount: mountMediaTool };
})();
