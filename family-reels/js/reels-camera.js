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
    glowSprite: null,
    vignetteSprite: null,
    sparkleSprite: null,
    soundStartOffset: 0,
    pausedElapsed: 0,
    frameCount: 0,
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
      // Crisp 720p @ 30fps native wide capture for zero-lag mobile recording!
      { video: { facingMode: state.facingMode, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: true },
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

  function ensureSprites() {
    if (!state.smoothCanvas) {
      state.smoothCanvas = document.createElement("canvas");
      state.smoothCanvas.width = 180;
      state.smoothCanvas.height = 320;
    }
    if (!state.glowSprite) {
      const c = document.createElement("canvas");
      c.width = 90; c.height = 160;
      const gctx = c.getContext("2d");
      const g = gctx.createRadialGradient(45, 67, 8, 45, 72, 98);
      g.addColorStop(0, "rgba(255, 232, 205, 0.28)");
      g.addColorStop(0.55, "rgba(253, 212, 165, 0.14)");
      g.addColorStop(1, "rgba(253, 212, 165, 0)");
      gctx.fillStyle = g; gctx.fillRect(0, 0, 90, 160);
      state.glowSprite = c;
    }
    if (!state.vignetteSprite) {
      const c = document.createElement("canvas");
      c.width = 90; c.height = 160;
      const vctx = c.getContext("2d");
      const g = vctx.createRadialGradient(45, 72, 22, 45, 80, 102);
      g.addColorStop(0, "rgba(255, 244, 214, 0.08)");
      g.addColorStop(1, "rgba(124, 45, 18, 0.28)");
      vctx.fillStyle = g; vctx.fillRect(0, 0, 90, 160);
      state.vignetteSprite = c;
    }
    if (!state.sparkleSprite) {
      const c = document.createElement("canvas");
      c.width = 48; c.height = 48;
      const sp = c.getContext("2d");
      const g = sp.createRadialGradient(24, 24, 0, 24, 24, 24);
      g.addColorStop(0, "rgba(255, 249, 196, 0.95)");
      g.addColorStop(0.45, "rgba(245, 158, 11, 0.5)");
      g.addColorStop(1, "rgba(245, 158, 11, 0)");
      sp.fillStyle = g; sp.beginPath(); sp.arc(24, 24, 24, 0, Math.PI * 2); sp.fill();
      state.sparkleSprite = c;
    }
  }

  function startCanvasLoop() {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    const canvas = $("rcCanvas");
    const video = $("rcSourceVideo");
    if (!canvas || !video) return;
    ensureSprites();
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.imageSmoothingQuality = "medium";
    const cw = canvas.width;
    const ch = canvas.height;
    const sctx = state.smoothCanvas.getContext("2d");

    const renderFrame = (nowMs) => {
      if (!state.isOpen) return;
      state.frameCount++;

      // Lock elapsed progress directly to the song's audio clock & loop cleanly inside [trimStart, trimEnd]!
      if (state.isRecording && state.soundEl && !state.soundEl.paused) {
        const trimEnd = Number(state.sound && state.sound.trimEnd) || 0;
        if (trimEnd > state.soundStartOffset && state.soundEl.currentTime >= trimEnd) {
          state.soundEl.currentTime = state.soundStartOffset;
        }
        const songElapsed = Math.max(0, state.soundEl.currentTime - state.soundStartOffset);
        state.elapsedSec = Math.min(currentMaxDur(), songElapsed);
        if (state.frameCount % 3 === 0) updateProgressUI();
        if (state.elapsedSec >= currentMaxDur()) {
          finishRecording();
          return;
        }
      }

      ctx.save();
      ctx.fillStyle = "#0b0d10";
      ctx.fillRect(0, 0, cw, ch);

      const filter = currentFilter();
      const bAmt = state.comparingRaw ? 0 : Math.max(0, Math.min(1, state.beautyLevel / 100));
      let cssFilter = filter.css && filter.css !== "none" ? filter.css : "";
      if (bAmt > 0 && state.beautyGlow) {
        cssFilter = `${cssFilter} brightness(${(1 + 0.12 * bAmt).toFixed(2)}) contrast(${(1 + 0.06 * bAmt).toFixed(2)}) saturate(${(1 + 0.1 * bAmt).toFixed(2)})`.trim();
      } else if (bAmt > 0 && state.beautySharp) {
        cssFilter = `${cssFilter} contrast(${(1 + 0.06 * bAmt).toFixed(2)})`.trim();
      }
      ctx.filter = cssFilter || "none";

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
          ctx.save();
          ctx.filter = `blur(10px) brightness(0.55) ${cssFilter}`.trim();
          let bsw = vw, bsh = vh, bsx = 0, bsy = 0;
          if (srcRatio > targetRatio) { bsw = vh * targetRatio; bsx = (vw - bsw) / 2; }
          else { bsh = vw / targetRatio; bsy = (vh - bsh) / 2; }
          ctx.drawImage(video, bsx, bsy, bsw, bsh, 0, 0, cw, ch);
          ctx.restore();

          const fitScale = z / 0.85;
          const dw = cw * Math.min(1, fitScale);
          const dh = Math.min(ch, dw / srcRatio);
          ctx.drawImage(video, 0, 0, vw, vh, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        } else {
          const canvasZoom = state.hwZoomCaps ? Math.max(1, z / state.hwZoomCaps.max) : z;
          let baseSw = vw, baseSh = vh;
          if (srcRatio > targetRatio) baseSw = vh * targetRatio;
          else baseSh = vw / targetRatio;
          const sw = baseSw / canvasZoom;
          const sh = baseSh / canvasZoom;
          ctx.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, cw, ch);
        }
      }
      ctx.restore();

      // Zero-lag GPU-accelerated Beauty Pass: 180×320 blurred buffer + pre-baked glow sprite!
      if (bAmt > 0 && video.readyState >= 2) {
        if (state.beautySmooth) {
          sctx.filter = `blur(${(2.0 + 2.0 * bAmt).toFixed(1)}px)`;
          sctx.drawImage(canvas, 0, 0, 180, 320);
          sctx.filter = "none";
          ctx.save();
          ctx.globalAlpha = 0.25 + 0.1 * bAmt; // Crisp 0.25–0.35 instant skin smoothing
          ctx.drawImage(state.smoothCanvas, 0, 0, cw, ch);
          ctx.restore();
        }
        if (state.beautyGlow && state.glowSprite) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.globalAlpha = 0.45 + 0.55 * bAmt;
          ctx.drawImage(state.glowSprite, 0, 0, cw, ch);
          ctx.restore();
        }
      }

      if (filter.extra === "vignette" && state.vignetteSprite) {
        ctx.drawImage(state.vignetteSprite, 0, 0, cw, ch);
      }

      // Pre-baked sparkle sprites (zero per-frame gradient allocations, locked to audio clock!)
      if (filter.extra === "sparkle" && state.sparkleSprite) {
        const t = state.soundEl && !state.soundEl.paused ? state.soundEl.currentTime : nowMs / 1000;
        ctx.save();
        for (let i = 0; i < SPARKLES.length; i += 2) {
          const p = SPARKLES[i];
          const px = ((p.x + Math.sin(t * 0.6 + p.phase) * 0.04 + 1) % 1) * cw;
          const py = ((p.y - t * p.speed + 10) % 1) * ch;
          const size = p.r * 4.2;
          ctx.globalAlpha = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.8 + p.phase));
          ctx.drawImage(state.sparkleSprite, px - size / 2, py - size / 2, size, size);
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

  /* ==================== Multi-Clip Recording Controller (Audio-Clock Locked!) ==================== */
  async function waitForSongPlaying(audioEl) {
    if (!audioEl) return;
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        audioEl.removeEventListener("playing", finish);
        clearTimeout(t);
        resolve();
      };
      const t = setTimeout(finish, 600);
      audioEl.addEventListener("playing", finish, { once: true });
      audioEl.play().catch(finish);
    });
  }

  async function beginOrResumeRecording() {
    if (state.elapsedSec >= currentMaxDur()) return;
    const shutter = $("rcShutterBtn");
    const hint = $("rcHint");

    if (!state.recorder) {
      const canvas = $("rcCanvas");
      if (!canvas) return;
      const audioTrack = await prepareRecordingAudio();
      state.soundStartOffset = Number(state.sound && state.sound.trimStart) || 0;
      if (state.soundEl) {
        state.soundEl.currentTime = state.soundStartOffset;
        await waitForSongPlaying(state.soundEl); // Wait for audio.onplaying -> exact t = 0 sync!
      }
      const canvasStream = canvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];
      if (audioTrack) tracks.push(audioTrack);
      const combined = new MediaStream(tracks);
      const mime = pickRecorderMime();
      state.recordedChunks = [];
      state.recordedMime = mime || "video/webm";
      state.recorder = mime
        ? new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 3_500_000 })
        : new MediaRecorder(combined);
      state.recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) state.recordedChunks.push(ev.data);
      };
      state.recorder.onstop = handleRecorderStopped;
      state.recorder.start(250);
    } else if (state.recorder.state === "paused") {
      if (state.soundEl) await waitForSongPlaying(state.soundEl);
      try { state.recorder.resume(); } catch {}
    }

    state.isRecording = true;
    state.isPaused = false;
    state.hasRecordedAny = true;
    state.lastTickMs = performance.now();
    if (shutter) shutter.classList.add("is-recording");
    if (hint) hint.textContent = "Recording… Tap shutter to pause";
    if (!state.soundEl) startSoundPlayback();
    updateProgressUI();

    // Fallback progress tick only when no <audio> clock is active
    clearInterval(state.recTickTimer);
    if (!state.soundEl) {
      state.recTickTimer = setInterval(() => {
        if (!state.isRecording) return;
        const now = performance.now();
        state.elapsedSec = Math.min(currentMaxDur(), state.elapsedSec + (now - state.lastTickMs) / 1000);
        state.lastTickMs = now;
        updateProgressUI();
        if (state.elapsedSec >= currentMaxDur()) finishRecording();
      }, 100);
    }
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
      try { if (state.recorder.state === "recording") state.recorder.requestData(); } catch {}
      setTimeout(() => {
        try { if (state.recorder && state.recorder.state !== "inactive") state.recorder.stop(); }
        catch { handleRecorderStopped(); }
      }, 150);
    } else if (state.recordedChunks.length) {
      handleRecorderStopped();
    }
  }

  async function fixRcWebmDuration(blob, durationMs) {
    try {
      const buf = await blob.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const view = new DataView(buf);
      const readId = (pos) => {
        if (pos >= bytes.length) return null;
        const b = bytes[pos];
        let len = 1, mask = 0x80;
        while (len <= 4 && !(b & mask)) { mask >>= 1; len++; }
        if (len > 4 || pos + len > bytes.length) return null;
        let id = 0;
        for (let i = 0; i < len; i++) id = (id << 8) | bytes[pos + i];
        return { id, len };
      };
      const readSize = (pos) => {
        if (pos >= bytes.length) return null;
        const b = bytes[pos];
        let len = 1, mask = 0x80;
        while (len <= 8 && !(b & mask)) { mask >>= 1; len++; }
        if (len > 8 || pos + len > bytes.length) return null;
        let val = b & (mask - 1);
        let allOnes = val === mask - 1;
        for (let i = 1; i < len; i++) {
          val = val * 256 + bytes[pos + i];
          if (bytes[pos + i] !== 0xff) allOnes = false;
        }
        return { val: allOnes ? -1 : val, len };
      };
      let off = 0;
      const limit = Math.min(bytes.length, 65536);
      while (off < limit) {
        const el = readId(off);
        if (!el) break;
        const sz = readSize(off + el.len);
        if (!sz) break;
        const dataStart = off + el.len + sz.len;
        if (el.id === 0x18538067) { off = dataStart; continue; }
        if (el.id === 0x1549a966) {
          const infoEnd = sz.val < 0 ? limit : Math.min(bytes.length, dataStart + sz.val);
          let p = dataStart, timecodeScale = 1000000, durOffset = -1, durLen = 0;
          while (p < infoEnd) {
            const sub = readId(p);
            if (!sub) break;
            const subSz = readSize(p + sub.len);
            if (!subSz || subSz.val < 0) break;
            const subStart = p + sub.len + subSz.len;
            if (sub.id === 0x2ad7b1) {
              let ts = 0;
              for (let i = 0; i < subSz.val; i++) ts = ts * 256 + bytes[subStart + i];
              if (ts > 0) timecodeScale = ts;
            } else if (sub.id === 0x4489) {
              durOffset = subStart; durLen = subSz.val;
            }
            p = subStart + subSz.val;
          }
          const scaledDur = (durationMs * 1000000) / timecodeScale;
          if (durOffset >= 0 && (durLen === 4 || durLen === 8)) {
            if (durLen === 8) view.setFloat64(durOffset, scaledDur, false);
            else view.setFloat32(durOffset, scaledDur, false);
            return new Blob([buf], { type: blob.type });
          }
          if (durOffset < 0 && sz.val >= 0 && sz.val < 120 && sz.len === 1 && sz.val + 11 < 127) {
            const durBytes = new Uint8Array(11);
            durBytes[0] = 0x44; durBytes[1] = 0x89; durBytes[2] = 0x88;
            new DataView(durBytes.buffer).setFloat64(3, scaledDur, false);
            const out = new Uint8Array(bytes.length + 11);
            out.set(bytes.subarray(0, off + el.len), 0);
            out[off + el.len] = 0x80 | (sz.val + 11);
            out.set(bytes.subarray(dataStart, infoEnd), dataStart);
            out.set(durBytes, infoEnd);
            out.set(bytes.subarray(infoEnd), infoEnd + 11);
            return new Blob([out], { type: blob.type });
          }
          break;
        }
        if (sz.val < 0) break;
        off = dataStart + sz.val;
      }
    } catch {}
    return blob;
  }

  async function handleRecorderStopped() {
    teardownRecordingAudio();
    const mime = (state.recorder && state.recorder.mimeType) || state.recordedMime || "video/webm";
    state.recorder = null;
    if (!state.recordedChunks.length) return;
    if (state.recordedUrl) {
      try { URL.revokeObjectURL(state.recordedUrl); } catch {}
    }
    const rawBlob = new Blob(state.recordedChunks, { type: mime });
    const fullMs = Math.max(1000, Math.round((state.elapsedSec || 0) * 1000));
    state.recordedBlob = mime.includes("webm") ? await fixRcWebmDuration(rawBlob, fullMs) : rawBlob;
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

  async function downloadRecordedVideo() {
    if (!state.recordedBlob) return;
    const ext = state.recordedMime.includes("mp4") ? "mp4" : "webm";
    const fname = `Chandragiri_Reel_${Date.now()}.${ext}`;
    if (window.CF_VIDEO_SAVE) {
      await window.CF_VIDEO_SAVE.saveVideoToPhone(state.recordedBlob, fname);
      return;
    }
    const a = document.createElement("a");
    a.href = state.recordedUrl;
    a.download = fname;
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
    $("rcPickMusicBtn")?.addEventListener("click", () => {
      if (state.isRecording) return;
      if (window.CF_REELS_MUSIC_PICKER) {
        window.CF_REELS_MUSIC_PICKER.open((picked) => {
          state.sound = picked;
          updateSoundBanner();
        }, { preferredDur: currentMaxDur() });
      }
    });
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
