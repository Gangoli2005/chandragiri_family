/**
 * Chandragiri Family — Instagram Reels-Style Camera with Live Filters & Synced Sound
 * - Renders live front/rear camera feed onto a 9:16 <canvas> (720×1280) with real-time filters
 * - 8 filters: Normal, Warm Gold, Vibrant Fest, Soft Beauty, Vintage Retro, Cool Cinema, Classic B&W, Festive Sparkle
 * - Multi-clip pause/resume recording (Tap-to-record OR Press-and-hold) with segmented top progress bar
 * - Synced audio playback + Web Audio merging into MediaRecorder (no silent exports, no CORS muting!)
 * - Preview screen with caption, optional text sticker, Download to Phone & Post to Family Reels
 */
(function () {
  "use strict";

  const FILTERS = [
    { id: "normal", label: "Normal", icon: "✨", css: "none", extra: null },
    { id: "warm-gold", label: "Warm Gold", icon: "🌟", css: "sepia(0.25) saturate(1.35) brightness(1.06) contrast(1.05)", extra: null },
    { id: "vibrant-fest", label: "Vibrant Fest", icon: "🎨", css: "saturate(1.6) contrast(1.12) brightness(1.04)", extra: null },
    { id: "soft-beauty", label: "Soft Beauty", icon: "🌸", css: "brightness(1.08) contrast(0.95) saturate(1.15)", extra: "vignette" },
    { id: "vintage-retro", label: "Vintage", icon: "🎞️", css: "sepia(0.45) contrast(1.15) brightness(0.95) hue-rotate(-10deg)", extra: null },
    { id: "cool-cinema", label: "Cool Cinema", icon: "🎬", css: "contrast(1.18) saturate(0.85) hue-rotate(15deg) brightness(0.98)", extra: null },
    { id: "classic-bw", label: "Classic B&W", icon: "🖤", css: "grayscale(1) contrast(1.25) brightness(1.02)", extra: null },
    { id: "festive-sparkle", label: "Sparkle", icon: "🎇", css: "brightness(1.05) saturate(1.22) contrast(1.04)", extra: "sparkle" },
  ];

  // Gentle synthesized melodies for built-in template sounds (offline-ready!)
  const SYNTH_MELODIES = {
    birthday: [261.6, 261.6, 293.7, 261.6, 349.2, 329.6, 261.6, 261.6, 293.7, 261.6, 392.0, 349.2],
    wedding: [293.7, 329.6, 369.9, 440.0, 392.0, 369.9, 329.6, 293.7, 329.6, 369.9, 329.6, 293.7],
    festival: [261.6, 329.6, 392.0, 523.3, 440.0, 392.0, 329.6, 392.0, 349.2, 329.6, 293.7, 261.6],
    memories: [261.6, 293.7, 329.6, 392.0, 329.6, 293.7, 246.9, 261.6, 329.6, 349.2, 329.6, 261.6],
    carnatic: [261.6, 293.7, 329.6, 349.2, 392.0, 440.0, 493.9, 523.3, 440.0, 392.0, 349.2, 329.6],
  };

  const SPEED_STEPS = [1, 1.5, 2, 0.5];
  const TIMER_STEPS = [0, 3, 10];
  const DUR_STEPS = [15, 30, 60];

  const $ = (id) => document.getElementById(id);

  // Pre-seeded golden bokeh/sparkle particles for the Festive Sparkle filter
  const SPARKLES = Array.from({ length: 28 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    r: 4 + (i % 5) * 3.5,
    speed: 0.04 + (i % 4) * 0.018,
    phase: i * 0.9,
  }));

  const state = {
    isOpen: false,
    facingMode: "user",
    stream: null,
    rafId: null,
    filterIdx: 0,
    speedIdx: 0,
    timerIdx: 0,
    durIdx: 0,
    zoomLevel: 1.0,
    hwZoomCaps: null,
    pinchStartDist: 0,
    pinchStartZoom: 1.0,
    // Pro HD Face Beauty & Skin Retouching
    beautyLevel: 65, // 0..100
    beautySmooth: true,
    beautyGlow: true,
    beautySharp: true,
    comparingRaw: false,
    smoothCanvas: null,
    // Sound attached to camera
    sound: null, // { name, artist, audioUrl, musicTrackId, trimStart, trimEnd, sourceReelId }
    audioCtx: null,
    audioDest: null,
    soundEl: null,
    soundBlobUrl: null,
    soundSourceNode: null,
    micSourceNode: null,
    synthTimer: null,
    synthStep: 0,
    // Preview sound drawer
    previewAudio: null,
    previewSynthTimer: null,
    previewCtx: null,
    // Recording state
    recorder: null,
    recordedChunks: [],
    recordedBlob: null,
    recordedMime: "video/webm",
    recordedUrl: "",
    isRecording: false,
    hasRecordedAny: false,
    isPaused: false,
    elapsedSec: 0,
    segmentMarks: [],
    recTickTimer: null,
    lastTickMs: 0,
    countingDown: false,
    countdownTimer: null,
    // Press-and-hold handling
    pointerDownAt: 0,
    holdStartedRec: false,
    holdTimer: null,
    // Host post handler
    onPostReel: null,
  };

  function fmtSec(s) {
    const n = Math.max(0, Math.floor(s || 0));
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  }

  function currentMaxDur() {
    return DUR_STEPS[state.durIdx];
  }

  function currentSpeed() {
    return SPEED_STEPS[state.speedIdx];
  }

  function currentFilter() {
    return FILTERS[state.filterIdx] || FILTERS[0];
  }

  function pickRecorderMime() {
    if (typeof MediaRecorder === "undefined") return "";
    const candidates = [
      "video/mp4;codecs=avc1,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    for (const m of candidates) {
      try {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
      } catch {}
    }
    return "";
  }

  function buildFilterCarousel() {
    const wrap = $("rcFilterCarousel");
    if (!wrap) return;
    wrap.innerHTML = FILTERS.map((f, idx) => `
      <button type="button" class="rc-filter-chip ${idx === state.filterIdx ? "active" : ""}" data-rc-filter="${idx}">
        <span class="rc-filter-swatch" style="filter:${f.css === "none" ? "none" : f.css};">${f.icon}</span>
        <span>${f.label}</span>
      </button>
    `).join("");
  }

  function updateProgressUI() {
    const max = currentMaxDur();
    const pct = Math.min(100, (state.elapsedSec / max) * 100);
    const fill = $("rcProgressFill");
    if (fill) fill.style.width = `${pct}%`;
    const badge = $("rcTimeBadge");
    if (badge) badge.textContent = `${fmtSec(state.elapsedSec)} / ${fmtSec(max)}`;
    const marksWrap = $("rcSegMarks");
    if (marksWrap) {
      marksWrap.innerHTML = state.segmentMarks
        .map((t) => `<span class="rc-seg-mark" style="left:${Math.min(100, (t / max) * 100)}%;"></span>`)
        .join("");
    }
    const retakeBtn = $("rcRetakeBtn");
    const doneBtn = $("rcDoneBtn");
    if (retakeBtn) retakeBtn.hidden = !state.hasRecordedAny || state.isRecording;
    if (doneBtn) doneBtn.hidden = !state.hasRecordedAny || state.isRecording;
  }

  function updateSoundBanner() {
    const banner = $("rcSoundBanner");
    const nameEl = $("rcSoundName");
    if (!banner || !nameEl) return;
    if (state.sound && (state.sound.name || state.sound.musicTrackId || state.sound.audioUrl)) {
      nameEl.textContent = state.sound.name || "Reel Sound";
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }

  /* ==================== Live Camera Stream & Filtered Canvas Loop ==================== */
  async function startCameraStream() {
    stopCameraStream();
    const video = $("rcSourceVideo");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Camera requires HTTPS Chrome, Safari, or the installed Chandragiri Family App.");
      return false;
    }
    const attempts = [
      // Request crisp Full HD capture first with wider sensor framing!
      { video: { facingMode: state.facingMode, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, audio: true },
      { video: { facingMode: state.facingMode, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true },
      { video: { facingMode: state.facingMode, aspectRatio: { ideal: 4 / 3 } }, audio: true },
      { video: { facingMode: state.facingMode }, audio: true },
      { video: { facingMode: state.facingMode }, audio: false },
    ];
    let stream = null;
    for (const c of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(c);
        if (stream) break;
      } catch {}
    }
    if (!stream) {
      alert("Please allow Camera permission to record a Family Reel!");
      return false;
    }
    state.stream = stream;
    state.hwZoomCaps = null;
    const vTrack = stream.getVideoTracks()[0];
    if (vTrack && typeof vTrack.getCapabilities === "function") {
      try {
        const caps = vTrack.getCapabilities();
        if (caps && caps.zoom && typeof caps.zoom.max === "number" && caps.zoom.max > caps.zoom.min) {
          state.hwZoomCaps = { min: caps.zoom.min, max: caps.zoom.max };
        }
      } catch {}
    }
    setZoom(state.zoomLevel);
    video.srcObject = stream;
    video.muted = true;
    try { await video.play(); } catch {}
    startCanvasLoop();
    return true;
  }

  function setZoom(raw) {
    const z = Math.max(0.85, Math.min(3.0, Number(raw) || 1.0));
    state.zoomLevel = z;
    const slider = $("rcZoomSlider");
    const valEl = $("rcZoomVal");
    if (slider) slider.value = String(z.toFixed(2));
    if (valEl) valEl.textContent = `${z.toFixed(z === 0.85 ? 2 : 1)}x`;
    document.querySelectorAll("[data-rc-zoom]").forEach((b) => {
      b.classList.toggle("active", Math.abs(Number(b.dataset.rcZoom) - z) < 0.08);
    });
    // Use hardware zoom when supported (for zoom >= 1.0)
    if (state.stream && state.hwZoomCaps && z >= 1.0) {
      const vt = state.stream.getVideoTracks()[0];
      if (vt && typeof vt.applyConstraints === "function") {
        const hw = Math.max(state.hwZoomCaps.min, Math.min(state.hwZoomCaps.max, z));
        vt.applyConstraints({ advanced: [{ zoom: hw }] }).catch(() => {});
      }
    }
  }

  function stopCameraStream() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.stream) {
      state.stream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      state.stream = null;
    }
    const video = $("rcSourceVideo");
    if (video) video.srcObject = null;
  }

  function startCanvasLoop() {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    const canvas = $("rcCanvas");
    const video = $("rcSourceVideo");
    if (!canvas || !video) return;
    const ctx = canvas.getContext("2d");
    const cw = canvas.width;
    const ch = canvas.height;

    const renderFrame = (nowMs) => {
      if (!state.isOpen) return;
      ctx.save();
      ctx.fillStyle = "#0b0d10";
      ctx.fillRect(0, 0, cw, ch);

      const filter = currentFilter();
      const bAmt = state.comparingRaw ? 0 : Math.max(0, Math.min(1, state.beautyLevel / 100));
      const filterParts = [];
      if (filter.css && filter.css !== "none") filterParts.push(filter.css);
      if (bAmt > 0 && state.beautyGlow) {
        const bright = (1 + 0.13 * bAmt).toFixed(2);
        const cont = (1 + 0.06 * bAmt).toFixed(2);
        const sat = (1 + 0.11 * bAmt).toFixed(2);
        filterParts.push(`brightness(${bright}) contrast(${cont}) saturate(${sat})`);
      } else if (bAmt > 0 && state.beautySharp) {
        filterParts.push(`contrast(${(1 + 0.06 * bAmt).toFixed(2)})`);
      }
      ctx.filter = filterParts.length ? filterParts.join(" ") : "none";

      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const targetRatio = cw / ch;
        const srcRatio = vw / vh;
        const z = state.zoomLevel || 1.0;

        if (state.facingMode === "user") {
          ctx.translate(cw, 0);
          ctx.scale(-1, 1);
        }

        if (z < 1.0) {
          // Wide-angle fit mode: subtle blurred backdrop fill + uncropped wider frame!
          ctx.save();
          ctx.filter = `blur(18px) brightness(0.55) ${filter.css && filter.css !== "none" ? filter.css : ""}`.trim();
          let bsw = vw, bsh = vh, bsx = 0, bsy = 0;
          if (srcRatio > targetRatio) { bsw = vh * targetRatio; bsx = (vw - bsw) / 2; }
          else { bsh = vw / targetRatio; bsy = (vh - bsh) / 2; }
          ctx.drawImage(video, bsx, bsy, bsw, bsh, 0, 0, cw, ch);
          ctx.restore();

          // Fit wider uncropped subject centered on canvas
          const fitScale = z / 0.85;
          const dw = cw * Math.min(1, fitScale);
          const dh = Math.min(ch, dw / srcRatio);
          const dx = (cw - dw) / 2;
          const dy = (ch - dh) / 2;
          ctx.drawImage(video, 0, 0, vw, vh, dx, dy, dw, dh);
        } else {
          // Software canvas zoom (smooth fallback when hardware zoom isn't active or beyond sensor range)
          const canvasZoom = state.hwZoomCaps ? Math.max(1, z / state.hwZoomCaps.max) : z;
          let baseSw = vw, baseSh = vh;
          if (srcRatio > targetRatio) baseSw = vh * targetRatio;
          else baseSh = vw / targetRatio;
          const sw = baseSw / canvasZoom;
          const sh = baseSh / canvasZoom;
          const sx = (vw - sw) / 2;
          const sy = (vh - sh) / 2;
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch);
        }
      }
      ctx.restore();

      // Multi-pass HD Face Beauty: downsampled soft skin-mask blend + warm glow bloom
      if (bAmt > 0 && video.readyState >= 2) {
        if (state.beautySmooth) {
          if (!state.smoothCanvas) {
            state.smoothCanvas = document.createElement("canvas");
            state.smoothCanvas.width = 180;
            state.smoothCanvas.height = 320;
          }
          const sc = state.smoothCanvas;
          const sctx = sc.getContext("2d");
          sctx.save();
          sctx.filter = `blur(${(2.4 + 2.8 * bAmt).toFixed(1)}px) brightness(${(1.02 + 0.04 * bAmt).toFixed(2)})`;
          sctx.drawImage(canvas, 0, 0, sc.width, sc.height);
          sctx.restore();

          ctx.save();
          // Softly blend downsampled skin blur over pores/blemishes while keeping crisp underlying detail
          ctx.globalAlpha = 0.18 + 0.34 * bAmt;
          ctx.drawImage(sc, 0, 0, cw, ch);
          ctx.restore();
        }
        if (state.beautyGlow) {
          // Anti-dullness soft warm peach/gold radiant highlight bloom (screen blend)
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          const glow = ctx.createRadialGradient(cw / 2, ch * 0.42, cw * 0.08, cw / 2, ch * 0.45, ch * 0.62);
          glow.addColorStop(0, `rgba(255, 232, 205, ${(0.08 + 0.12 * bAmt).toFixed(2)})`);
          glow.addColorStop(0.55, `rgba(253, 212, 165, ${(0.04 + 0.06 * bAmt).toFixed(2)})`);
          glow.addColorStop(1, "rgba(253, 212, 165, 0)");
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, cw, ch);
          ctx.restore();
        }
        if (state.beautySharp) {
          // Subtle clarity overlay keeps eyes, brows, hair & lips crisp & HD-sharp
          ctx.save();
          ctx.globalCompositeOperation = "soft-light";
          ctx.globalAlpha = 0.14 * bAmt;
          ctx.drawImage(canvas, 0, 0, cw, ch);
          ctx.restore();
        }
      }

      // Extra soft beauty warm glow vignette
      if (filter.extra === "vignette") {
        const g = ctx.createRadialGradient(cw / 2, ch * 0.45, cw * 0.25, cw / 2, ch / 2, ch * 0.65);
        g.addColorStop(0, "rgba(255, 244, 214, 0.08)");
        g.addColorStop(1, "rgba(124, 45, 18, 0.28)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, cw, ch);
      }

      // Extra live golden bokeh & sparkle particles baked right into recorded video!
      if (filter.extra === "sparkle") {
        const t = nowMs / 1000;
        ctx.save();
        for (const p of SPARKLES) {
          const px = ((p.x + Math.sin(t * 0.6 + p.phase) * 0.04 + 1) % 1) * cw;
          const py = ((p.y - t * p.speed + 10) % 1) * ch;
          const alpha = 0.28 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.8 + p.phase));
          const grad = ctx.createRadialGradient(px, py, 0, px, py, p.r * 2.2);
          grad.addColorStop(0, `rgba(255, 249, 196, ${alpha.toFixed(2)})`);
          grad.addColorStop(0.5, `rgba(245, 158, 11, ${(alpha * 0.5).toFixed(2)})`);
          grad.addColorStop(1, "rgba(245, 158, 11, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, p.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      state.rafId = requestAnimationFrame(renderFrame);
    };
    state.rafId = requestAnimationFrame(renderFrame);
  }

  /* ==================== Sound Preview Drawer Playback ==================== */
  function stopPreviewSound() {
    if (state.previewAudio) {
      try { state.previewAudio.pause(); } catch {}
      state.previewAudio = null;
    }
    if (state.previewSynthTimer) {
      clearInterval(state.previewSynthTimer);
      state.previewSynthTimer = null;
    }
    const disc = $("reelsSoundDiscLg");
    const btn = $("reelsSoundPreviewBtn");
    if (disc) disc.classList.remove("is-playing");
    if (btn) btn.textContent = "▶️ Preview Sound";
  }

  function startSynthNote(ctx, destNode, freq, vol = 0.16, dur = 0.34) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(destNode);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch {}
  }

  function togglePreviewSound(soundCfg) {
    const disc = $("reelsSoundDiscLg");
    const btn = $("reelsSoundPreviewBtn");
    if (state.previewAudio || state.previewSynthTimer) {
      stopPreviewSound();
      return;
    }
    if (soundCfg && soundCfg.audioUrl) {
      const audio = new Audio(soundCfg.audioUrl);
      audio.crossOrigin = "anonymous";
      audio.loop = true;
      audio.currentTime = Number(soundCfg.trimStart) || 0;
      audio.play().then(() => {
        state.previewAudio = audio;
        if (disc) disc.classList.add("is-playing");
        if (btn) btn.textContent = "⏸ Pause Preview";
      }).catch(() => {
        playPreviewSynth(soundCfg && soundCfg.musicTrackId);
      });
    } else {
      playPreviewSynth(soundCfg && soundCfg.musicTrackId);
    }
  }

  function playPreviewSynth(trackId) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!state.previewCtx) state.previewCtx = new AC();
    if (state.previewCtx.state === "suspended") state.previewCtx.resume().catch(() => {});
    const notes = SYNTH_MELODIES[trackId] || SYNTH_MELODIES.festival;
    let idx = 0;
    startSynthNote(state.previewCtx, state.previewCtx.destination, notes[idx % notes.length], 0.14, 0.36);
    idx++;
    state.previewSynthTimer = setInterval(() => {
      startSynthNote(state.previewCtx, state.previewCtx.destination, notes[idx % notes.length], 0.14, 0.36);
      idx++;
    }, 340);
    const disc = $("reelsSoundDiscLg");
    const btn = $("reelsSoundPreviewBtn");
    if (disc) disc.classList.add("is-playing");
    if (btn) btn.textContent = "⏸ Pause Preview";
  }

  /* ==================== Recording Audio Graph (Synced Sound OR Live Mic) ==================== */
  function teardownRecordingAudio() {
    if (state.synthTimer) {
      clearInterval(state.synthTimer);
      state.synthTimer = null;
    }
    if (state.soundEl) {
      try { state.soundEl.pause(); } catch {}
      state.soundEl = null;
    }
    if (state.soundSourceNode) {
      try { state.soundSourceNode.disconnect(); } catch {}
      state.soundSourceNode = null;
    }
    if (state.micSourceNode) {
      try { state.micSourceNode.disconnect(); } catch {}
      state.micSourceNode = null;
    }
    if (state.soundBlobUrl) {
      try { URL.revokeObjectURL(state.soundBlobUrl); } catch {}
      state.soundBlobUrl = null;
    }
  }

  async function prepareRecordingAudio() {
    teardownRecordingAudio();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!state.audioCtx) state.audioCtx = new AC();
    if (state.audioCtx.state === "suspended") await state.audioCtx.resume().catch(() => {});
    state.audioDest = state.audioCtx.createMediaStreamDestination();

    const hasSound = state.sound && (state.sound.audioUrl || state.sound.musicTrackId);
    if (hasSound) {
      if (state.sound.audioUrl) {
        let srcUrl = state.sound.audioUrl;
        // Fetch to local Blob URL to guarantee CORS never mutes exported canvas audio!
        if (/^https?:\/\//i.test(srcUrl)) {
          try {
            const resp = await fetch(srcUrl);
            if (resp.ok) {
              const blob = await resp.blob();
              state.soundBlobUrl = URL.createObjectURL(blob);
              srcUrl = state.soundBlobUrl;
            }
          } catch {}
        }
        const el = new Audio();
        el.crossOrigin = "anonymous";
        el.src = srcUrl;
        el.loop = true;
        el.preload = "auto";
        el.currentTime = Number(state.sound.trimStart) || 0;
        try {
          const srcNode = state.audioCtx.createMediaElementSource(el);
          const gainNode = state.audioCtx.createGain();
          gainNode.gain.value = 0.95;
          srcNode.connect(gainNode);
          gainNode.connect(state.audioCtx.destination);
          gainNode.connect(state.audioDest);
          state.soundEl = el;
          state.soundSourceNode = srcNode;
        } catch {
          // Fallback to built-in synth if media element couldn't connect
          state.soundEl = null;
        }
      }
    } else if (state.stream) {
      // No pre-loaded sound: record live camera microphone directly into video!
      const micTrack = state.stream.getAudioTracks()[0];
      if (micTrack) {
        try {
          const micNode = state.audioCtx.createMediaStreamSource(new MediaStream([micTrack]));
          micNode.connect(state.audioDest);
          state.micSourceNode = micNode;
        } catch {}
      }
    }
    return state.audioDest.stream.getAudioTracks()[0] || null;
  }

  function startSoundPlayback() {
    if (!state.sound || (!state.sound.audioUrl && !state.sound.musicTrackId)) return;
    if (state.soundEl) {
      state.soundEl.play().catch(() => {});
      return;
    }
    if (state.synthTimer || !state.audioCtx || !state.audioDest) return;
    const notes = SYNTH_MELODIES[state.sound.musicTrackId] || SYNTH_MELODIES.festival;
    const fire = () => {
      if (!state.isRecording || !state.audioCtx || !state.audioDest) return;
      const f = notes[state.synthStep % notes.length];
      state.synthStep++;
      startSynthNote(state.audioCtx, state.audioCtx.destination, f, 0.14, 0.34);
      startSynthNote(state.audioCtx, state.audioDest, f, 0.22, 0.34);
    };
    fire();
    state.synthTimer = setInterval(fire, 340);
  }

  function pauseSoundPlayback() {
    if (state.soundEl) {
      try { state.soundEl.pause(); } catch {}
    }
    if (state.synthTimer) {
      clearInterval(state.synthTimer);
      state.synthTimer = null;
    }
  }

  /* ==================== Multi-Clip Recording Controller ==================== */
  async function beginOrResumeRecording() {
    if (state.elapsedSec >= currentMaxDur()) return;
    const shutter = $("rcShutterBtn");
    const hint = $("rcHint");

    if (!state.recorder) {
      const canvas = $("rcCanvas");
      if (!canvas) return;
      const audioTrack = await prepareRecordingAudio();
      const canvasStream = canvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];
      if (audioTrack) tracks.push(audioTrack);
      const combined = new MediaStream(tracks);
      const mime = pickRecorderMime();
      state.recordedChunks = [];
      state.recordedMime = mime || "video/webm";
      state.recorder = mime
        ? new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 6_000_000 })
        : new MediaRecorder(combined);
      state.recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) state.recordedChunks.push(ev.data);
      };
      state.recorder.onstop = handleRecorderStopped;
      state.recorder.start(200);
    } else if (state.recorder.state === "paused") {
      try { state.recorder.resume(); } catch {}
    }

    state.isRecording = true;
    state.isPaused = false;
    state.hasRecordedAny = true;
    state.lastTickMs = performance.now();
    if (shutter) shutter.classList.add("is-recording");
    if (hint) hint.textContent = "Recording… Tap shutter to pause";
    startSoundPlayback();
    updateProgressUI();

    clearInterval(state.recTickTimer);
    state.recTickTimer = setInterval(() => {
      if (!state.isRecording) return;
      const now = performance.now();
      const delta = (now - state.lastTickMs) / 1000;
      state.lastTickMs = now;
      state.elapsedSec = Math.min(currentMaxDur(), state.elapsedSec + delta);
      updateProgressUI();
      if (state.elapsedSec >= currentMaxDur()) {
        finishRecording();
      }
    }, 80);
  }

  function pauseRecording() {
    if (!state.isRecording || !state.recorder) return;
    state.isRecording = false;
    state.isPaused = true;
    clearInterval(state.recTickTimer);
    pauseSoundPlayback();
    if (state.elapsedSec > 0.2 && state.elapsedSec < currentMaxDur()) {
      state.segmentMarks.push(state.elapsedSec);
    }
    try {
      if (state.recorder.state === "recording") state.recorder.pause();
    } catch {}
    const shutter = $("rcShutterBtn");
    const hint = $("rcHint");
    if (shutter) shutter.classList.remove("is-recording");
    if (hint) hint.textContent = "Paused • Tap shutter to add next clip or Next ➜";
    updateProgressUI();
  }

  function finishRecording() {
    clearInterval(state.recTickTimer);
    pauseSoundPlayback();
    state.isRecording = false;
    state.isPaused = false;
    const shutter = $("rcShutterBtn");
    if (shutter) shutter.classList.remove("is-recording");
    if (state.recorder && state.recorder.state !== "inactive") {
      try { state.recorder.stop(); } catch { handleRecorderStopped(); }
    } else if (state.recordedChunks.length) {
      handleRecorderStopped();
    }
  }

  function handleRecorderStopped() {
    teardownRecordingAudio();
    const mime = (state.recorder && state.recorder.mimeType) || state.recordedMime || "video/webm";
    state.recorder = null;
    if (!state.recordedChunks.length) return;
    if (state.recordedUrl) {
      try { URL.revokeObjectURL(state.recordedUrl); } catch {}
    }
    state.recordedBlob = new Blob(state.recordedChunks, { type: mime });
    state.recordedMime = mime;
    state.recordedUrl = URL.createObjectURL(state.recordedBlob);
    openPreviewScreen();
  }

  function resetRecording() {
    clearInterval(state.recTickTimer);
    clearInterval(state.countdownTimer);
    state.countingDown = false;
    const cd = $("rcCountdown");
    if (cd) cd.hidden = true;
    pauseSoundPlayback();
    if (state.recorder) {
      try {
        state.recorder.onstop = null;
        if (state.recorder.state !== "inactive") state.recorder.stop();
      } catch {}
      state.recorder = null;
    }
    teardownRecordingAudio();
    state.recordedChunks = [];
    state.recordedBlob = null;
    if (state.recordedUrl) {
      try { URL.revokeObjectURL(state.recordedUrl); } catch {}
      state.recordedUrl = "";
    }
    state.isRecording = false;
    state.isPaused = false;
    state.hasRecordedAny = false;
    state.elapsedSec = 0;
    state.segmentMarks = [];
    state.synthStep = 0;
    const shutter = $("rcShutterBtn");
    const hint = $("rcHint");
    const pv = $("rcPreviewScreen");
    if (shutter) shutter.classList.remove("is-recording");
    if (hint) hint.textContent = "Tap to record or hold • Tap again to pause";
    if (pv) pv.hidden = true;
    updateProgressUI();
  }

  function triggerShutterAction() {
    if (state.countingDown) return;
    if (state.isRecording) {
      pauseRecording();
      return;
    }
    const timerSec = TIMER_STEPS[state.timerIdx];
    if (timerSec > 0 && !state.hasRecordedAny) {
      startCountdownAndRecord(timerSec);
    } else {
      beginOrResumeRecording();
    }
  }

  function startCountdownAndRecord(seconds) {
    state.countingDown = true;
    let left = seconds;
    const cd = $("rcCountdown");
    if (cd) {
      cd.textContent = String(left);
      cd.hidden = false;
    }
    clearInterval(state.countdownTimer);
    state.countdownTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.countdownTimer);
        state.countingDown = false;
        if (cd) cd.hidden = true;
        beginOrResumeRecording();
      } else if (cd) {
        cd.textContent = String(left);
      }
    }, 1000);
  }

  /* ==================== Preview, Download & Post Flow ==================== */
  function openPreviewScreen() {
    const pv = $("rcPreviewScreen");
    const pvVid = $("rcPreviewVideo");
    const meta = $("rcPreviewMeta");
    const creatorInput = $("rcCreatorInput");
    if (!pv || !pvVid) return;
    pvVid.src = state.recordedUrl;
    pvVid.playbackRate = currentSpeed();
    pvVid.play().catch(() => {});
    if (meta) {
      const f = currentFilter();
      meta.textContent = `${fmtSec(state.elapsedSec)} • ${f.label}${currentSpeed() !== 1 ? ` • ${currentSpeed()}x` : ""}`;
    }
    if (creatorInput && !creatorInput.value) {
      try { creatorInput.value = localStorage.getItem("cf_caller_name") || ""; } catch {}
    }
    const status = $("rcPreviewStatus");
    if (status) status.hidden = true;
    pv.hidden = false;
  }

  function downloadRecordedVideo() {
    if (!state.recordedBlob) return;
    const ext = state.recordedMime.includes("mp4") ? "mp4" : "webm";
    const a = document.createElement("a");
    a.href = state.recordedUrl;
    a.download = `Chandragiri_Reel_${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function postRecordedReel() {
    if (!state.recordedBlob || typeof state.onPostReel !== "function") return;
    const btn = $("rcPostBtn");
    const status = $("rcPreviewStatus");
    const creator = ($("rcCreatorInput").value || "").trim() || localStorage.getItem("cf_caller_name") || "Family Member";
    const caption = ($("rcCaptionInput").value || "").trim();
    const stickerText = ($("rcStickerInput").value || "").trim();
    try { localStorage.setItem("cf_caller_name", creator); } catch {}
    btn.disabled = true;
    if (status) {
      status.textContent = "⏳ Uploading your Family Reel…";
      status.hidden = false;
    }
    try {
      await state.onPostReel({
        blob: state.recordedBlob,
        mime: state.recordedMime,
        creatorName: creator,
        caption: caption || `New Reel with ${currentFilter().label} filter! 🎉`,
        stickerText,
        durationSec: Math.max(1, Math.round(state.elapsedSec)),
        filterName: currentFilter().label,
        speed: currentSpeed(),
        sound: state.sound ? Object.assign({}, state.sound) : null,
      });
      closeCamera();
    } catch (err) {
      if (status) {
        status.textContent = `⚠️ Upload error: ${(err && err.message) || "Please try again"}`;
        status.hidden = false;
      }
    } finally {
      btn.disabled = false;
    }
  }

  /* ==================== Public Open / Close API ==================== */
  async function openCamera(soundCfg) {
    stopPreviewSound();
    state.sound = soundCfg || null;
    state.isOpen = true;
    resetRecording();
    buildFilterCarousel();
    updateSoundBanner();
    const overlay = $("reelsCameraOverlay");
    if (overlay) overlay.hidden = false;
    const ok = await startCameraStream();
    if (!ok) {
      closeCamera();
    }
  }

  function closeCamera() {
    state.isOpen = false;
    resetRecording();
    stopCameraStream();
    const pvVid = $("rcPreviewVideo");
    if (pvVid) {
      pvVid.pause();
      pvVid.src = "";
    }
    const overlay = $("reelsCameraOverlay");
    if (overlay) overlay.hidden = true;
  }

  function bindEvents() {
    $("rcCloseBtn")?.addEventListener("click", closeCamera);
    $("rcSoundClearBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.isRecording) return;
      state.sound = null;
      updateSoundBanner();
    });
    $("rcFlipBtn")?.addEventListener("click", async () => {
      state.facingMode = state.facingMode === "user" ? "environment" : "user";
      await startCameraStream();
    });
    $("rcSpeedBtn")?.addEventListener("click", () => {
      if (state.isRecording) return;
      state.speedIdx = (state.speedIdx + 1) % SPEED_STEPS.length;
      const el = $("rcSpeedVal");
      if (el) el.textContent = `${currentSpeed()}x`;
    });
    $("rcTimerBtn")?.addEventListener("click", () => {
      if (state.isRecording) return;
      state.timerIdx = (state.timerIdx + 1) % TIMER_STEPS.length;
      const lbl = $("rcTimerLbl");
      if (lbl) lbl.textContent = TIMER_STEPS[state.timerIdx] ? `${TIMER_STEPS[state.timerIdx]}s` : "Off";
    });
    // Pro HD Face Beauty panel + Presets + Toggles + Hold-to-Compare Eye Button
    const setBeautyLevel = (val) => {
      const n = Math.max(0, Math.min(100, Number(val) || 0));
      state.beautyLevel = n;
      const sl = $("rcBeautySlider");
      const pct = $("rcBeautyPct");
      const lbl = $("rcBeautyLbl");
      if (sl) sl.value = String(n);
      if (pct) pct.textContent = `${n}%`;
      if (lbl) lbl.textContent = n === 0 ? "Off" : `HD ${n}%`;
      document.querySelectorAll("[data-beauty-preset]").forEach((b) => {
        b.classList.toggle("active", Math.abs(Number(b.dataset.beautyPreset) - n) <= 2);
      });
    };
    $("rcBeautyBtn")?.addEventListener("click", () => {
      const panel = $("rcBeautyPanel");
      if (panel) panel.hidden = !panel.hidden;
    });
    $("rcBeautyCloseBtn")?.addEventListener("click", () => {
      const panel = $("rcBeautyPanel");
      if (panel) panel.hidden = true;
    });
    $("rcBeautySlider")?.addEventListener("input", (e) => setBeautyLevel(e.target.value));
    document.querySelectorAll("[data-beauty-preset]").forEach((chip) => {
      chip.addEventListener("click", () => setBeautyLevel(chip.dataset.beautyPreset));
    });
    $("rcToggleSmooth")?.addEventListener("click", (e) => {
      state.beautySmooth = !state.beautySmooth;
      e.currentTarget.classList.toggle("active", state.beautySmooth);
    });
    $("rcToggleGlow")?.addEventListener("click", (e) => {
      state.beautyGlow = !state.beautyGlow;
      e.currentTarget.classList.toggle("active", state.beautyGlow);
    });
    $("rcToggleSharp")?.addEventListener("click", (e) => {
      state.beautySharp = !state.beautySharp;
      e.currentTarget.classList.toggle("active", state.beautySharp);
    });
    const cmpBtn = $("rcCompareBtn");
    if (cmpBtn) {
      const startCompare = (e) => {
        e.preventDefault();
        state.comparingRaw = true;
        const b = $("rcCompareBadge");
        if (b) b.hidden = false;
      };
      const endCompare = () => {
        state.comparingRaw = false;
        const b = $("rcCompareBadge");
        if (b) b.hidden = true;
      };
      cmpBtn.addEventListener("pointerdown", startCompare);
      cmpBtn.addEventListener("pointerup", endCompare);
      cmpBtn.addEventListener("pointerleave", endCompare);
      cmpBtn.addEventListener("pointercancel", endCompare);
    }

    $("rcDurBtn")?.addEventListener("click", () => {
      if (state.hasRecordedAny || state.isRecording) return;
      state.durIdx = (state.durIdx + 1) % DUR_STEPS.length;
      const el = $("rcDurVal");
      if (el) el.textContent = `${currentMaxDur()}s`;
      updateProgressUI();
    });
    $("rcFilterCarousel")?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-rc-filter]");
      if (!chip) return;
      state.filterIdx = Number(chip.dataset.rcFilter) || 0;
      document.querySelectorAll("[data-rc-filter]").forEach((b) => b.classList.toggle("active", b === chip));
    });

    // Zoom Quick Pills + Range Slider + Two-Finger Pinch-to-Zoom on canvas
    $("rcZoomBar")?.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-rc-zoom]");
      if (!pill) return;
      setZoom(Number(pill.dataset.rcZoom));
    });
    $("rcZoomSlider")?.addEventListener("input", (e) => {
      setZoom(Number(e.target.value));
    });
    const canvas = $("rcCanvas");
    if (canvas) {
      const touchDist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      canvas.addEventListener("touchstart", (e) => {
        if (e.touches.length === 2) {
          state.pinchStartDist = touchDist(e.touches[0], e.touches[1]);
          state.pinchStartZoom = state.zoomLevel;
        }
      }, { passive: true });
      canvas.addEventListener("touchmove", (e) => {
        if (e.touches.length === 2 && state.pinchStartDist > 10) {
          e.preventDefault();
          const d = touchDist(e.touches[0], e.touches[1]);
          setZoom(state.pinchStartZoom * (d / state.pinchStartDist));
        }
      }, { passive: false });
      canvas.addEventListener("touchend", () => { state.pinchStartDist = 0; }, { passive: true });
    }

    // Shutter: Tap to toggle Start/Pause OR Press-and-Hold to record segment
    const shutter = $("rcShutterBtn");
    if (shutter) {
      shutter.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        state.pointerDownAt = Date.now();
        state.holdStartedRec = false;
        if (!state.isRecording && !state.countingDown) {
          state.holdTimer = setTimeout(() => {
            state.holdStartedRec = true;
            beginOrResumeRecording();
          }, 280);
        }
      });
      const releaseShutter = () => {
        clearTimeout(state.holdTimer);
        if (state.holdStartedRec) {
          state.holdStartedRec = false;
          pauseRecording();
          return;
        }
        if (state.pointerDownAt && Date.now() - state.pointerDownAt < 350) {
          triggerShutterAction();
        }
        state.pointerDownAt = 0;
      };
      shutter.addEventListener("pointerup", releaseShutter);
      shutter.addEventListener("pointercancel", () => {
        clearTimeout(state.holdTimer);
        if (state.holdStartedRec) {
          state.holdStartedRec = false;
          pauseRecording();
        }
        state.pointerDownAt = 0;
      });
    }

    $("rcRetakeBtn")?.addEventListener("click", resetRecording);
    $("rcDoneBtn")?.addEventListener("click", finishRecording);
    $("rcPreviewBackBtn")?.addEventListener("click", () => {
      const pvVid = $("rcPreviewVideo");
      if (pvVid) pvVid.pause();
      resetRecording();
    });
    $("rcStickerInput")?.addEventListener("input", () => {
      const txt = ($("rcStickerInput").value || "").trim();
      const badge = $("rcStickerPreview");
      if (!badge) return;
      badge.textContent = txt;
      badge.hidden = !txt;
    });
    $("rcDownloadBtn")?.addEventListener("click", downloadRecordedVideo);
    $("rcPostBtn")?.addEventListener("click", postRecordedReel);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindEvents);
  else bindEvents();

  window.CF_REELS_CAMERA = {
    open: openCamera,
    close: closeCamera,
    togglePreviewSound,
    stopPreviewSound,
    setPostHandler(fn) { state.onPostReel = fn; },
    getFilters: () => FILTERS.slice(),
  };
})();
