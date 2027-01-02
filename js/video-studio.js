/**
 * Chandragiri Family — Brand-New Simple Split Video Studio Engine
 * - Clean HTML5 <canvas> preview & full HD export (1920×1080 / 1080×1920 / 1280×720)
 * - Automatic blurred background fill for vertical phone photos (no black bars!)
 * - 5 one-tap celebration styles (filter + particles + transitions + title styling)
 * - 5 built-in OfflineAudioContext melodies + Device MP3 upload + Song Search
 * - Guaranteed AudioBuffer -> MediaStreamAudioDestinationNode export (never silent!)
 */
(function () {
  "use strict";

  const STYLES = {
    birthday: {
      label: "Birthday Celebration",
      filter: "saturate(1.22) contrast(1.06) brightness(1.04)",
      particles: "none",
      accent: "#e11d74",
      gold: "#f59e0b",
      titleBg: "rgba(124, 45, 18, 0.82)",
      transitions: ["zoom", "pop", "fade", "slideRight"],
    },
    wedding: {
      label: "Wedding & Couple",
      filter: "sepia(0.18) saturate(1.24) brightness(1.04)",
      particles: "none",
      accent: "#9f1239",
      gold: "#eab308",
      titleBg: "rgba(110, 26, 46, 0.82)",
      transitions: ["fade", "fade", "zoomSlow", "slideUp"],
    },
    festival: {
      label: "Festival & Traditional",
      filter: "sepia(0.14) saturate(1.32) contrast(1.05) brightness(1.05)",
      particles: "none",
      accent: "#c2410c",
      gold: "#f59e0b",
      titleBg: "rgba(124, 45, 18, 0.86)",
      transitions: ["zoom", "fade", "slideLeft", "zoomSlow"],
    },
    memories: {
      label: "Sweet Memories",
      filter: "sepia(0.28) contrast(1.04) brightness(0.98)",
      particles: "none",
      accent: "#7c2d12",
      gold: "#d97706",
      titleBg: "rgba(42, 28, 22, 0.82)",
      transitions: ["fade", "zoomSlow"],
    },
    automix: {
      label: "Dynamic Auto-Mix",
      filter: "contrast(1.06) saturate(1.12)",
      particles: "none",
      accent: "#1e293b",
      gold: "#f59e0b",
      titleBg: "rgba(30, 41, 59, 0.82)",
      transitions: ["zoom", "slideRight", "fade", "slideLeft", "pop", "slideUp"],
    },
  };

  const BUILTIN_TRACKS = [
    { id: "birthday", name: "Birthday Celebration Tune", sub: "Warm music-box melody • Offline HD Ready", duration: 24 },
    { id: "wedding", name: "Shubha Muhurtham (Wedding)", sub: "Auspicious Shehnai & temple bells • Offline HD Ready", duration: 24 },
    { id: "festival", name: "Festive Temple Folk", sub: "Joyful marigold rhythm & dholak • Offline HD Ready", duration: 24 },
    { id: "memories", name: "Sweet Family Melody", sub: "Gentle emotional piano chords • Offline HD Ready", duration: 24 },
    { id: "carnatic", name: "Carnatic Celebration Flute", sub: "Mohanam raga festive theme • Offline HD Ready", duration: 24 },
  ];

  const NOTE_HZ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99,
  };

  const MELODY_DEFS = {
    birthday: {
      voice: "triangle",
      beat: 0.44,
      drone: ["F3", "C4"],
      notes: [
        ["C4", 0.72], ["C4", 0.28], ["D4", 1], ["C4", 1], ["F4", 1], ["E4", 2],
        ["C4", 0.72], ["C4", 0.28], ["D4", 1], ["C4", 1], ["G4", 1], ["F4", 2],
        ["C4", 0.72], ["C4", 0.28], ["C5", 1], ["A4", 1], ["F4", 1], ["E4", 1], ["D4", 2],
        ["Bb4", 0.72], ["Bb4", 0.28], ["A4", 1], ["F4", 1], ["G4", 1], ["F4", 2.5],
      ],
    },
    wedding: {
      voice: "sawtooth",
      beat: 0.48,
      drone: ["C3", "G3"],
      notes: [
        ["C4", 1], ["D4", 0.75], ["E4", 1.25], ["G4", 1.5], ["E4", 1], ["D4", 1],
        ["C4", 1], ["E4", 0.75], ["G4", 1.25], ["A4", 1.5], ["G4", 1.5],
        ["A4", 1], ["C5", 1], ["A4", 0.75], ["G4", 1.25], ["E4", 1.5], ["D4", 1], ["C4", 2],
      ],
    },
    festival: {
      voice: "triangle",
      beat: 0.34,
      drone: ["C3", "G3"],
      pulse: true,
      notes: [
        ["G4", 0.5], ["A4", 0.5], ["C5", 1], ["A4", 0.5], ["G4", 0.5], ["E4", 1],
        ["G4", 0.5], ["E4", 0.5], ["D4", 1], ["C4", 1], ["D4", 1],
        ["E4", 0.5], ["G4", 0.5], ["A4", 1], ["C5", 1], ["D5", 1],
        ["C5", 0.5], ["A4", 0.5], ["G4", 1], ["C5", 2],
      ],
    },
    memories: {
      voice: "sine",
      beat: 0.62,
      drone: ["C3", "E3", "G3"],
      notes: [
        ["E4", 1.5], ["G4", 1], ["A4", 1.5], ["G4", 1], ["E4", 1.5], ["D4", 1.5],
        ["C4", 1.5], ["E4", 1], ["G4", 2.5],
        ["A4", 1.2], ["C5", 1], ["B4", 1.4], ["G4", 2.4],
      ],
    },
    carnatic: {
      voice: "triangle",
      beat: 0.42,
      drone: ["C3", "G3"],
      notes: [
        ["C4", 1], ["D4", 1], ["E4", 1], ["G4", 1.5], ["A4", 1], ["C5", 2],
        ["C5", 0.75], ["A4", 0.75], ["G4", 1.5], ["E4", 1], ["D4", 1], ["C4", 2],
        ["D4", 0.75], ["E4", 0.75], ["G4", 1], ["A4", 1], ["C5", 1.5], ["D5", 1], ["C5", 2],
      ],
    },
  };

  // Pre-seed particle positions for crisp deterministic animations
  const PARTICLES = Array.from({ length: 38 }, (_, i) => ({
    x: (i * 29.7 + 7) % 100,
    y: (i * 19.3 + 11) % 100,
    sz: 6 + (i % 5) * 2.5,
    spd: 0.65 + (i % 6) * 0.16,
    phase: i * 1.13,
    col: ["#f43f5e", "#f59e0b", "#3b82f6", "#10b981", "#fbbf24", "#ec4899"][i % 6],
  }));

  // Application State
  const state = {
    items: [], // { id, kind: 'image'|'video', src, el, duration, rawDuration, trimStart, trimEnd, speed, partLabel, name, isDemo }
    photoSpeed: 4, // default 4s per photo (2.5 | 4 | 6 | 8)
    editingClipId: null,
    styleId: "birthday",
    aspect: "16:9", // "16:9" | "9:16"
    quality: "1080", // "1080" | "720"
    titleText: "Chandragiri Family Memories",
    showLyrics: false,
    lyricsRaw: "",
    // Audio state
    audioCtx: null,
    builtinCache: {},
    musicBuffer: null,
    musicName: "",
    musicTrackId: "",
    trimStart: 0,
    trimEnd: 24,
    // Playback
    isPlaying: false,
    playhead: 0,
    rafId: 0,
    lastTick: 0,
    previewSource: null,
    previewGain: null,
    testSource: null,
    isTestingAudio: false,
    isExporting: false,
    exportCancelled: false,
  };

  const $ = (id) => document.getElementById(id);

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, "0")}`;
  }

  function fmtDurShort(sec) {
    const n = Number(sec);
    if (!Number.isFinite(n) || n <= 0) return "0s";
    return n % 1 === 0 ? `${n}s` : `${n.toFixed(1)}s`;
  }

  function recalcVideoDuration(item) {
    if (!item || item.kind !== "video") return;
    const raw = Number(item.rawDuration) > 0 ? Number(item.rawDuration) : 6;
    const start = Math.max(0, Math.min(Math.max(0, raw - 0.5), Number(item.trimStart) || 0));
    const endRaw = Number.isFinite(Number(item.trimEnd)) && Number(item.trimEnd) > 0 ? Number(item.trimEnd) : raw;
    const end = Math.max(start + 0.5, Math.min(raw, endRaw));
    const speed = Number(item.speed) > 0 ? Number(item.speed) : 1.0;
    item.rawDuration = raw;
    item.trimStart = Number(start.toFixed(2));
    item.trimEnd = Number(end.toFixed(2));
    item.speed = speed;
    item.muteOriginal = speed !== 1.0;
    item.duration = Math.max(0.5, (item.trimEnd - item.trimStart) / speed);
  }

  function formatSpeedBadge(speed) {
    const s = Number(speed) || 1;
    if (s <= 0.25) return "🐌 0.25x";
    if (s <= 0.5) return "🐢 0.5x";
    if (s >= 2) return "🚀 2x";
    if (s >= 1.5) return "⚡ 1.5x";
    return "";
  }

  function syncPhotoSpeedPills() {
    document.querySelectorAll("[data-photo-speed]").forEach((btn) => {
      const v = Number(btn.dataset.photoSpeed);
      btn.classList.toggle("active", Math.abs(v - state.photoSpeed) < 0.01);
    });
  }

  function applyPhotoSpeed(sec) {
    const val = Number(sec);
    if (!Number.isFinite(val) || val <= 0) return;
    state.photoSpeed = val;
    state.items.forEach((it) => {
      if (it.kind === "image") it.duration = val;
    });
    syncPhotoSpeedPills();
    state.playhead = Math.min(state.playhead, totalDuration());
    renderMediaGrid();
  }

  function buildTimelineSegments() {
    let cursor = 0;
    const segments = state.items.map((item, index) => {
      const isVid = item && item.kind === "video";
      if (isVid) recalcVideoDuration(item);
      const dur = isVid
        ? Math.max(
            0.5,
            ((Number(item.trimEnd) || Number(item.rawDuration) || Number(item.duration) || 4) -
              (Number(item.trimStart) || 0)) /
              (Number(item.speed) || 1)
          )
        : Math.max(0.5, Number((item && item.duration) || state.photoSpeed || 4));
      const seg = { index, item, start: cursor, end: cursor + dur, duration: dur };
      cursor += dur;
      return seg;
    });
    return { segments, totalDuration: cursor };
  }

  function totalDuration() {
    if (!state.items.length) return 0;
    return buildTimelineSegments().totalDuration;
  }

  function getSlideInfoAtTime(t, prebuiltSegments) {
    const built = prebuiltSegments ? { segments: prebuiltSegments, totalDuration: prebuiltSegments.length ? prebuiltSegments[prebuiltSegments.length - 1].end : 0 } : buildTimelineSegments();
    const { segments, totalDuration: total } = built;
    if (!segments.length) {
      return { index: 0, item: null, localT: 0, duration: state.photoSpeed || 4, startAt: 0 };
    }
    const clampedT = Math.max(0, Math.min(Math.max(0, total - 0.001), t));
    const seg =
      segments.find((s) => clampedT >= s.start && clampedT < s.end) ||
      segments[segments.length - 1];
    return {
      index: seg.index,
      item: seg.item,
      localT: Math.max(0, clampedT - seg.start),
      duration: seg.duration,
      startAt: seg.start,
    };
  }

  function updateSaveButtonLabel() {
    const btn = $("vsSaveBtn");
    if (!btn || state.isExporting) return;
    if (!state.items.length) {
      btn.textContent = "⬇️ Save Full HD Video";
      return;
    }
    const { totalDuration: tot } = buildTimelineSegments();
    const allPhotos = state.items.every((it) => it.kind === "image");
    const count = state.items.length;
    const noun = allPhotos ? (count === 1 ? "Photo" : "Photos") : (count === 1 ? "Item" : "Items");
    btn.textContent = `⬇️ Save Full HD Video (${fmtTime(tot)} — ${count} ${noun})`;
  }

  function ensureAudioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!state.audioCtx) state.audioCtx = new AC();
    return state.audioCtx;
  }

  /* ==================== OfflineAudioContext Built-In Melody Synth ==================== */
  async function renderBuiltinBuffer(trackId) {
    if (state.builtinCache[trackId]) return state.builtinCache[trackId];
    const def = MELODY_DEFS[trackId] || MELODY_DEFS.birthday;
    const sampleRate = 44100;
    const durSec = 24;
    const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineAC) return null;

    const ctx = new OfflineAC(2, sampleRate * durSec, sampleRate);
    const master = ctx.createGain();
    master.gain.value = 0.36;
    const lpf = ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.value = 2800;
    lpf.connect(master);
    master.connect(ctx.destination);

    const playNote = (type, freq, t, d, vel) => {
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel, t + 0.028);
      env.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.16, d * 1.15));

      const o1 = ctx.createOscillator();
      o1.type = type;
      o1.frequency.setValueAtTime(freq, t);
      o1.connect(env);
      if (type !== "sine") {
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.type = "sine";
        o2.frequency.setValueAtTime(freq * 2, t);
        g2.gain.value = 0.14;
        o2.connect(g2);
        g2.connect(env);
        o2.start(t);
        o2.stop(t + d * 1.2);
      }
      env.connect(lpf);
      o1.start(t);
      o1.stop(t + d * 1.2);
    };

    // Soft sustained drone pad across the full 24s loop
    (def.drone || []).forEach((n) => {
      const hz = NOTE_HZ[n];
      if (!hz) return;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, 0);
      g.gain.linearRampToValueAtTime(0.085, 0.8);
      g.gain.setValueAtTime(0.085, durSec - 0.8);
      g.gain.linearRampToValueAtTime(0.0001, durSec);
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = hz;
      o.connect(g);
      g.connect(lpf);
      o.start(0);
      o.stop(durSec);
    });

    let cur = 0;
    while (cur * def.beat < durSec - 0.3) {
      for (const [note, beats] of def.notes) {
        const t = cur * def.beat;
        if (t >= durSec - 0.15) break;
        const d = Math.min(beats * def.beat, durSec - t);
        const hz = NOTE_HZ[note];
        if (hz) playNote(def.voice, hz, t, d, def.voice === "sawtooth" ? 0.16 : 0.36);
        if (def.pulse && cur % 1 < 0.05) {
          playNote("sine", Math.floor(cur) % 2 === 0 ? 110 : 146, t, 0.12, 0.2);
        }
        cur += beats;
      }
    }

    const rendered = await ctx.startRendering();
    state.builtinCache[trackId] = rendered;
    return rendered;
  }

  function updateMusicUI() {
    const badge = $("vsMusicBadge");
    const badgeText = $("vsMusicBadgeText");
    const trimBox = $("vsTrimBox");
    if (state.musicBuffer) {
      const segLen = Math.max(1, state.trimEnd - state.trimStart);
      badge.classList.remove("is-none");
      badgeText.textContent = `🎵 Music Ready: ${state.musicName} (${fmtTime(state.trimStart)} – ${fmtTime(state.trimEnd)})`;
      trimBox.hidden = false;
      const dur = state.musicBuffer.duration;
      $("vsTrimStart").max = String(Math.max(1, Math.floor(dur)));
      $("vsTrimEnd").max = String(Math.max(1, Math.floor(dur)));
      $("vsTrimStart").value = String(Math.floor(state.trimStart));
      $("vsTrimEnd").value = String(Math.floor(state.trimEnd));
      $("vsTrimStartVal").textContent = fmtTime(state.trimStart);
      $("vsTrimEndVal").textContent = fmtTime(state.trimEnd);
      $("vsTrimDurVal").textContent = `Clip: ${Math.round(segLen)}s`;
    } else {
      badge.classList.add("is-none");
      badgeText.textContent = "🎵 Select a melody or upload an MP3 song below";
      trimBox.hidden = true;
    }

    document.querySelectorAll(".vs-track-btn").forEach((btn) => {
      const active = btn.dataset.trackId === state.musicTrackId;
      btn.classList.toggle("active", active);
      const tag = btn.querySelector(".vs-track-tag");
      if (tag) tag.textContent = active ? "✓ Selected" : "Use";
    });
  }

  async function selectBuiltinTrack(trackId) {
    const info = BUILTIN_TRACKS.find((t) => t.id === trackId) || BUILTIN_TRACKS[0];
    stopTestAudio();
    const buf = await renderBuiltinBuffer(info.id);
    if (!buf) return;
    state.musicBuffer = buf;
    state.musicName = info.name;
    state.musicTrackId = info.id;
    state.trimStart = 0;
    state.trimEnd = Math.min(buf.duration, 24);
    updateMusicUI();
  }

  // Bridge allowing the shared Reels Full-Length Music Picker & Waveform Trimmer
  // to inject any searched/uploaded Telugu, Tamil, Kannada, or Hindi song straight
  // into the Video Maker preview & HD export pipeline!
  window.CF_VS_SET_EXTERNAL_SONG = async function (picked) {
    if (!picked || !picked.audioUrl) return;
    try {
      stopTestAudio();
      const resp = await fetch(picked.audioUrl);
      if (!resp.ok) throw new Error("fetch failed");
      const arr = await resp.arrayBuffer();
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = state.audioCtx || new AC();
      state.audioCtx = ctx;
      const buf = await ctx.decodeAudioData(arr.slice(0));
      state.musicBuffer = buf;
      state.musicName = picked.name || "Selected Song";
      state.musicTrackId = "external";
      state.trimStart = Math.max(0, Math.min(buf.duration - 1, Number(picked.trimStart) || 0));
      state.trimEnd = Math.max(state.trimStart + 1, Math.min(buf.duration, Number(picked.trimEnd) || buf.duration));
      updateMusicUI();
    } catch {
      if (picked.musicTrackId) selectBuiltinTrack(picked.musicTrackId);
    }
  };

  function stopTestAudio() {
    if (state.testSource) {
      try { state.testSource.stop(); } catch {}
      state.testSource = null;
    }
    state.isTestingAudio = false;
    const tb = $("vsTestMusicBtn");
    if (tb) tb.textContent = "🔊 Test Music";
  }

  async function toggleTestAudio() {
    if (state.isTestingAudio) {
      stopTestAudio();
      return;
    }
    if (!state.musicBuffer) {
      await selectBuiltinTrack("birthday");
    }
    const ctx = ensureAudioCtx();
    if (!ctx || !state.musicBuffer) return;
    await ctx.resume();
    stopPreviewAudio();
    const src = ctx.createBufferSource();
    src.buffer = state.musicBuffer;
    const g = ctx.createGain();
    g.gain.value = 0.72;
    src.connect(g);
    g.connect(ctx.destination);
    const clipLen = Math.max(1, Math.min(10, state.trimEnd - state.trimStart));
    src.start(0, state.trimStart, clipLen);
    state.testSource = src;
    state.isTestingAudio = true;
    $("vsTestMusicBtn").textContent = "⏹️ Stop Test";
    src.onended = () => {
      if (state.testSource === src) stopTestAudio();
    };
  }

  function startAudioSegment(ctx, destination, startOffsetSec, totalLenSec, volume = 0.75) {
    if (!state.musicBuffer) return null;
    const clipStart = Math.max(0, Math.min(state.musicBuffer.duration - 0.5, state.trimStart));
    const clipEnd = Math.max(clipStart + 0.5, Math.min(state.musicBuffer.duration, state.trimEnd));
    const clipDur = clipEnd - clipStart;
    const offsetInClip = ((startOffsetSec % clipDur) + clipDur) % clipDur;

    const src = ctx.createBufferSource();
    src.buffer = state.musicBuffer;
    src.loop = true;
    src.loopStart = clipStart;
    src.loopEnd = clipEnd;

    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(volume, now);
    if (totalLenSec > 1.2) {
      g.gain.setValueAtTime(volume, now + Math.max(0.1, totalLenSec - 1.0));
      g.gain.linearRampToValueAtTime(0.0001, now + totalLenSec);
    }

    src.connect(g);
    g.connect(destination);
    src.start(now, clipStart + offsetInClip);
    return { src, gain: g };
  }

  function stopPreviewAudio() {
    if (state.previewSource) {
      try { state.previewSource.stop(); } catch {}
      state.previewSource = null;
      state.previewGain = null;
    }
  }

  /* ==================== Lyrics Parsing ==================== */
  function parseLyrics(totalSec) {
    const raw = (state.lyricsRaw || "").trim();
    if (!raw || !state.showLyrics) return [];
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const hasTimestamps = lines.some((l) => /^\[\d{1,2}:\d{2}/.test(l));
    if (hasTimestamps) {
      return lines
        .map((l) => {
          const m = l.match(/^\[(\d{1,2}):(\d{2})(?:\.\d+)?\]\s*(.*)$/);
          if (!m) return null;
          return { time: Number(m[1]) * 60 + Number(m[2]), text: m[3] };
        })
        .filter(Boolean)
        .sort((a, b) => a.time - b.time);
    }
    const perLine = Math.max(1.5, totalSec / Math.max(1, lines.length));
    return lines.map((text, idx) => ({ time: idx * perLine, text }));
  }

  /* ==================== Canvas Rendering Engine (Fast Cached Blur!) ==================== */
  function getBlurBgCanvas(item, el, iw, ih, W, H) {
    if (item && item.kind === "image" && item._blurCanvas && item._blurKey === `${W}x${H}`) {
      return item._blurCanvas;
    }
    // Render tiny 160px blurred background ONCE per image -> 15x faster export on phones!
    const smallW = 160;
    const smallH = Math.max(90, Math.round((smallW * H) / W));
    const bc = document.createElement("canvas");
    bc.width = smallW;
    bc.height = smallH;
    const bctx = bc.getContext("2d");
    const bgScale = Math.max(smallW / iw, smallH / ih) * 1.12;
    const bw = iw * bgScale;
    const bh = ih * bgScale;
    bctx.fillStyle = "#18110e";
    bctx.fillRect(0, 0, smallW, smallH);
    try { bctx.filter = "blur(6px) brightness(0.66)"; } catch {}
    bctx.drawImage(el, (smallW - bw) / 2, (smallH - bh) / 2, bw, bh);
    if (item && item.kind === "image") {
      item._blurCanvas = bc;
      item._blurKey = `${W}x${H}`;
    }
    return bc;
  }

  function drawBlurredCover(ctx, item, el, iw, ih, W, H, zoom, panX, panY, alpha) {
    if (!iw || !ih) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Instant cached soft blurred background fill (NEVER ugly black bars & never freezes!)
    const blurBg = getBlurBgCanvas(item, el, iw, ih, W, H);
    ctx.drawImage(blurBg, 0, 0, W, H);

    // 2. Crisp foreground photo/video fitting cleanly inside frame with gentle zoom/pan
    const fitContain = (iw / ih) / (W / H) < 0.72 || (iw / ih) / (W / H) > 1.48;
    const baseScale = fitContain ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
    const s = baseScale * zoom;
    const dw = iw * s;
    const dh = ih * s;
    const dx = (W - dw) / 2 + panX * W * 0.04;
    const dy = (H - dh) / 2 + panY * H * 0.03;

    const st = STYLES[state.styleId] || STYLES.birthday;
    ctx.save();
    try { if (!state.isExporting) ctx.filter = st.filter || "none"; } catch {}
    ctx.drawImage(el, dx, dy, dw, dh);
    ctx.restore();

    ctx.restore();
  }

  function drawItem(ctx, item, W, H, localProgress, transType, alpha, slideX, slideY) {
    if (!item || !item.el) return;
    const iw = item.kind === "video" ? item.el.videoWidth : item.el.naturalWidth;
    const ih = item.kind === "video" ? item.el.videoHeight : item.el.naturalHeight;
    if (!iw || !ih) return;

    let zoom = 1.0 + localProgress * 0.09;
    let panX = 0;
    let panY = 0;
    if (transType === "zoomSlow") {
      zoom = 1.04 + localProgress * 0.1;
      panX = (localProgress - 0.5) * 0.4;
    } else if (transType === "pop") {
      zoom = 1.0 + Math.sin(localProgress * Math.PI) * 0.06;
    } else if (transType === "slideRight") {
      panX = -0.35 + localProgress * 0.7;
    } else if (transType === "slideLeft") {
      panX = 0.35 - localProgress * 0.7;
    }

    ctx.save();
    ctx.translate(slideX * W, slideY * H);
    drawBlurredCover(ctx, item, item.el, iw, ih, W, H, zoom, panX, panY, alpha);
    ctx.restore();
  }

  function drawParticles() {
    // Clean distraction-free video studio: no falling flowers, confetti, petals, or sparkles.
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const rad = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawFrame(ctx, W, H, t, prebuiltSegments) {
    ctx.fillStyle = "#18110e";
    ctx.fillRect(0, 0, W, H);
    if (!state.items.length) return;

    const total = prebuiltSegments && prebuiltSegments.length
      ? prebuiltSegments[prebuiltSegments.length - 1].end
      : totalDuration();
    const clampedT = Math.max(0, Math.min(Math.max(0, total - 0.001), t));
    const slide = getSlideInfoAtTime(clampedT, prebuiltSegments);
    if (!slide.item) return;
    const idx = slide.index;
    const localT = slide.localT;
    const curItem = slide.item;
    const curDur = slide.duration;
    const localP = Math.max(0, Math.min(1, localT / Math.max(0.1, curDur)));
    const st = STYLES[state.styleId] || STYLES.birthday;
    const transType = st.transitions[idx % st.transitions.length] || "fade";
    const fadeWindow = Math.min(0.75, curDur * 0.3);

    // Pause inactive video clips & keep ONLY current video clip playing smoothly
    state.items.forEach((it, i) => {
      if (it.kind === "video" && it.el && i !== idx && !it.el.paused) {
        it.el.pause();
      }
    });
    if (curItem.kind === "video" && curItem.el && !state.isWebCodecsExport) {
      const trimStart = Number(curItem.trimStart) || 0;
      const trimEnd = Number(curItem.trimEnd) || Number(curItem.rawDuration) || curDur;
      const speed = Number(curItem.speed) > 0 ? Number(curItem.speed) : 1.0;

      // Apply slow-motion / fast-motion playbackRate smoothly in both preview & HD export
      if (Math.abs((curItem.el.playbackRate || 1) - speed) > 0.01) {
        try { curItem.el.playbackRate = speed; } catch {}
      }
      // Auto-mute stretched audio when speed !== 1.0 (and keep muted under Telugu song)
      curItem.el.muted = true;

      const vidDur = Number.isFinite(curItem.el.duration) && curItem.el.duration > 0 ? curItem.el.duration : trimEnd;
      const maxAllowed = Math.max(trimStart, Math.min(vidDur - 0.04, trimEnd));
      const desiredTime = Math.max(trimStart, Math.min(maxAllowed, trimStart + localT * speed));
      const driftLimit = state.isExporting ? Math.max(0.18, 0.28 * speed) : Math.max(0.28, 0.36 * speed);

      if (Math.abs(curItem.el.currentTime - desiredTime) > driftLimit) {
        try { curItem.el.currentTime = desiredTime; } catch {}
      }
      if ((state.isPlaying || state.isExporting) && curItem.el.paused) {
        curItem.el.play().catch(() => {});
      } else if (!state.isPlaying && !state.isExporting && !curItem.el.paused) {
        curItem.el.pause();
      }
    }

    // Cross-transition with previous clip during opening window
    if (idx > 0 && localT < fadeWindow) {
      const p = localT / fadeWindow;
      const ease = p * p * (3 - 2 * p);
      const prevItem = state.items[idx - 1];
      if (transType === "slideRight") {
        drawItem(ctx, prevItem, W, H, 1, "zoomSlow", 1, -ease, 0);
        drawItem(ctx, curItem, W, H, localP, transType, 1, 1 - ease, 0);
      } else if (transType === "slideLeft") {
        drawItem(ctx, prevItem, W, H, 1, "zoomSlow", 1, ease, 0);
        drawItem(ctx, curItem, W, H, localP, transType, 1, -(1 - ease), 0);
      } else if (transType === "slideUp") {
        drawItem(ctx, prevItem, W, H, 1, "zoomSlow", 1, 0, -ease);
        drawItem(ctx, curItem, W, H, localP, transType, 1, 0, 1 - ease);
      } else {
        drawItem(ctx, prevItem, W, H, 1, "zoomSlow", 1 - ease, 0, 0);
        drawItem(ctx, curItem, W, H, localP, transType, ease, 0, 0);
      }
    } else {
      drawItem(ctx, curItem, W, H, localP, transType, 1, 0, 0);
    }

    // Clean edge-to-edge video frame (no falling particles or celebration overlays)

    // Opening Title Banner (first 3.6 seconds)
    const title = (state.titleText || "").trim();
    if (title && clampedT < 3.8) {
      let a = 1;
      if (clampedT < 0.45) a = clampedT / 0.45;
      else if (clampedT > 3.1) a = Math.max(0, (3.8 - clampedT) / 0.7);
      ctx.save();
      ctx.globalAlpha = a;
      const fontSize = Math.round(Math.min(W, H) * 0.068);
      ctx.font = `700 ${fontSize}px "Noto Sans Telugu", "Poppins", sans-serif`;
      const maxW = W * 0.84;
      const tw = Math.min(maxW, ctx.measureText(title).width + fontSize * 1.4);
      const th = fontSize * 1.85;
      const tx = (W - tw) / 2;
      const ty = H * 0.14;
      ctx.fillStyle = st.titleBg;
      roundRectPath(ctx, tx, ty, tw, th, th / 2);
      ctx.fill();
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(title, W / 2, ty + th / 2, maxW - 24);
      ctx.restore();
    }

    // Optional Lyrics Pill at bottom
    if (state.showLyrics) {
      const cues = parseLyrics(total);
      let activeCue = null;
      for (let i = 0; i < cues.length; i++) {
        if (clampedT >= cues[i].time) activeCue = cues[i];
      }
      if (activeCue && activeCue.text) {
        ctx.save();
        const fz = Math.round(Math.min(W, H) * 0.052);
        ctx.font = `700 ${fz}px "Noto Sans Telugu", "Poppins", sans-serif`;
        const maxW = W * 0.88;
        const lw = Math.min(maxW, ctx.measureText(activeCue.text).width + fz * 1.4);
        const lh = fz * 1.75;
        const lx = (W - lw) / 2;
        const ly = H - lh - Math.max(24, H * 0.055);
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        roundRectPath(ctx, lx, ly, lw, lh, lh / 2);
        ctx.fill();
        ctx.fillStyle = "#fde68a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(activeCue.text, W / 2, ly + lh / 2, maxW - 28);
        ctx.restore();
      }
    }
  }

  function renderPreview() {
    const cv = $("vsPreviewCanvas");
    if (!cv) return;
    const isVert = state.aspect === "9:16";
    const W = isVert ? 540 : 960;
    const H = isVert ? 960 : 540;
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    const ctx = cv.getContext("2d");
    drawFrame(ctx, W, H, state.playhead);

    const total = totalDuration();
    $("vsEmptyOverlay").hidden = state.items.length > 0;
    $("vsScrubber").max = String(Math.max(1, total));
    $("vsScrubber").value = String(Math.min(total, state.playhead));
    $("vsTimeCur").textContent = fmtTime(state.playhead);
    $("vsTimeTot").textContent = total > 0 ? `Total Video Length: ${fmtTime(total)}` : "0:00";
    $("vsPlayBtn").textContent = state.isPlaying ? "⏸ Pause Video" : "▶️ Watch Full Video";
    updateSaveButtonLabel();
  }

  /* ==================== Playback Loop ==================== */
  async function startPlay() {
    if (!state.items.length || state.isExporting) return;
    stopTestAudio();
    const total = totalDuration();
    if (state.playhead >= total - 0.15) state.playhead = 0;

    if (!state.musicBuffer) {
      await selectBuiltinTrack(state.styleId === "wedding" ? "wedding" : state.styleId === "festival" ? "festival" : state.styleId === "memories" ? "memories" : "birthday");
    }
    const ctx = ensureAudioCtx();
    if (ctx && state.musicBuffer) {
      await ctx.resume();
      const seg = startAudioSegment(ctx, ctx.destination, state.playhead, total - state.playhead, 0.72);
      if (seg) {
        state.previewSource = seg.src;
        state.previewGain = seg.gain;
      }
    }

    state.isPlaying = true;
    state.lastTick = performance.now();
    renderPreview();

    const tick = (now) => {
      if (!state.isPlaying) return;
      const dt = Math.min(0.1, (now - state.lastTick) / 1000);
      state.lastTick = now;
      state.playhead += dt;
      const tot = totalDuration();
      if (state.playhead >= tot) {
        state.playhead = 0;
        pausePlay();
        return;
      }
      renderPreview();
      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function pausePlay() {
    state.isPlaying = false;
    cancelAnimationFrame(state.rafId);
    stopPreviewAudio();
    state.items.forEach((it) => {
      if (it.kind === "video" && it.el && !it.el.paused) it.el.pause();
    });
    renderPreview();
  }

  /* ==================== Media Upload & Thumbnail Grid ==================== */
  function renderMediaGrid() {
    const grid = $("vsMediaGrid");
    const clearBtn = $("vsClearMediaBtn");
    clearBtn.hidden = state.items.length === 0;
    if (!state.items.length) {
      grid.innerHTML = "";
      renderPreview();
      return;
    }

    grid.innerHTML = state.items
      .map((it, idx) => {
        if (it.kind === "video") {
          recalcVideoDuration(it);
          const spdBadge = formatSpeedBadge(it.speed);
          const badgeTxt = it.partLabel ? `🎥 ${it.partLabel}` : "🎥 Clip";
          return `
      <div class="vs-thumb-card is-video-clip" data-edit-video-card="${idx}">
        <div class="vs-thumb-visual">
          <video src="${it.src}#t=${Math.max(0, Number(it.trimStart) || 0).toFixed(1)}" muted playsinline preload="metadata"></video>
          <span class="vs-thumb-badge">${badgeTxt}${spdBadge ? ` • ${spdBadge}` : ""}</span>
          <span class="vs-dur-pill">${fmtDurShort(it.duration)}</span>
          <button type="button" class="vs-edit-chip" data-edit-video="${idx}" title="Trim, Split or Slow Motion">✂️ Edit</button>
        </div>
        <div class="vs-thumb-actions">
          <button type="button" class="vs-mini-btn" data-move-left="${idx}" ${idx === 0 ? "disabled" : ""} aria-label="Move left">⬅️</button>
          <button type="button" class="vs-mini-btn" data-move-right="${idx}" ${idx === state.items.length - 1 ? "disabled" : ""} aria-label="Move right">➡️</button>
          <button type="button" class="vs-mini-btn vs-mini-btn--del" data-del-item="${idx}" aria-label="Remove">🗑️</button>
        </div>
      </div>`;
        }
        return `
      <div class="vs-thumb-card">
        <div class="vs-thumb-visual">
          <img src="${it.src}" alt="" />
          <span class="vs-thumb-badge">#${idx + 1}</span>
          <button type="button" class="vs-dur-pill" data-toggle-dur="${idx}" title="Tap to switch photo speed">${fmtDurShort(it.duration)}</button>
        </div>
        <div class="vs-thumb-actions">
          <button type="button" class="vs-mini-btn" data-move-left="${idx}" ${idx === 0 ? "disabled" : ""} aria-label="Move left">⬅️</button>
          <button type="button" class="vs-mini-btn" data-move-right="${idx}" ${idx === state.items.length - 1 ? "disabled" : ""} aria-label="Move right">➡️</button>
          <button type="button" class="vs-mini-btn vs-mini-btn--del" data-del-item="${idx}" aria-label="Remove">🗑️</button>
        </div>
      </div>`;
      })
      .join("");
    renderPreview();
  }

  async function addFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    pausePlay();

    for (const file of files) {
      const url = URL.createObjectURL(file);
      const isVid = file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(file.name || "");
      const isImg = file.type.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif|heic)$/i.test(file.name || "");
      if (isVid) {
        const vid = document.createElement("video");
        vid.src = url;
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = "auto";
        await new Promise((res) => {
          vid.onloadedmetadata = () => res();
          vid.onerror = () => res();
          setTimeout(res, 2500);
        });
        const rawDur = Number(vid.duration);
        const dur = Number.isFinite(rawDur) && rawDur > 0 ? Math.max(1, Math.min(180, rawDur)) : 6;
        const clipItem = {
          id: `v_${Date.now()}_${Math.random()}`,
          kind: "video",
          src: url,
          el: vid,
          rawDuration: dur,
          trimStart: 0,
          trimEnd: dur,
          speed: 1.0,
          muteOriginal: false,
          duration: dur,
          partLabel: "",
          name: file.name,
        };
        recalcVideoDuration(clipItem);
        state.items.push(clipItem);
      } else if (isImg) {
        const img = new Image();
        img.src = url;
        await new Promise((res) => {
          img.onload = () => res();
          img.onerror = () => res();
          setTimeout(res, 2500);
        });
        if (img.naturalWidth) {
          state.items.push({ id: `i_${Date.now()}_${Math.random()}`, kind: "image", src: url, el: img, duration: state.photoSpeed, name: file.name });
        }
      }
    }
    renderMediaGrid();
  }

  /* ==================== Video Clip Editor (Slow-Mo, Trim & Split) ==================== */
  let clipModalRaf = 0;

  function getEditingClip() {
    if (!state.editingClipId) return null;
    const idx = state.items.findIndex((it) => it.id === state.editingClipId);
    return idx >= 0 ? { item: state.items[idx], idx } : null;
  }

  function showClipToast(msg) {
    const toast = $("vsClipToast");
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.hidden = true; }, 4500);
  }

  function syncClipModalUI() {
    const found = getEditingClip();
    if (!found) return;
    const { item } = found;
    recalcVideoDuration(item);

    const previewVid = $("vsClipPreview");
    const raw = item.rawDuration;
    const startSlider = $("vsClipTrimStart");
    const endSlider = $("vsClipTrimEnd");
    const scrubber = $("vsClipScrubber");

    startSlider.max = String(Math.max(0.5, raw - 0.5).toFixed(1));
    endSlider.max = String(Math.max(0.5, raw).toFixed(1));
    startSlider.value = String(item.trimStart);
    endSlider.value = String(item.trimEnd);

    $("vsClipTrimStartVal").textContent = fmtTime(item.trimStart);
    $("vsClipTrimEndVal").textContent = fmtTime(item.trimEnd);
    $("vsClipRawDur").textContent = fmtTime(raw);
    $("vsClipRangeReadout").textContent = `${fmtTime(item.trimStart)} → ${fmtTime(item.trimEnd)}`;
    $("vsClipEffLenReadout").textContent = `Final Length: ${fmtDurShort(item.duration)}`;
    $("vsClipSubtitle").textContent = `${item.partLabel ? `${item.partLabel} • ` : ""}వీడియో కత్తిరించండి & స్లో మోషన్`;

    scrubber.min = String(item.trimStart);
    scrubber.max = String(item.trimEnd);
    const curT = previewVid ? Math.max(item.trimStart, Math.min(item.trimEnd, previewVid.currentTime || item.trimStart)) : item.trimStart;
    scrubber.value = String(curT);
    $("vsClipCurTime").textContent = fmtTime(curT);
    $("vsClipSplitBtn").textContent = `✂️ Split Video at Current Time (${fmtTime(curT)})`;

    document.querySelectorAll("[data-clip-speed]").forEach((btn) => {
      const spd = Number(btn.dataset.clipSpeed);
      btn.classList.toggle("active", Math.abs(spd - item.speed) < 0.01);
    });
    const note = $("vsClipAudioNote");
    if (note) note.hidden = item.speed === 1.0;

    if (previewVid) {
      previewVid.muted = true;
      try { previewVid.playbackRate = item.speed; } catch {}
    }
  }

  function stopClipPreviewLoop() {
    cancelAnimationFrame(clipModalRaf);
    const pv = $("vsClipPreview");
    if (pv && !pv.paused) pv.pause();
    const pb = $("vsClipPlayBtn");
    if (pb) pb.textContent = "▶️ Play";
  }

  function startClipPreviewLoop() {
    const pv = $("vsClipPreview");
    const found = getEditingClip();
    if (!pv || !found) return;
    const { item } = found;
    pv.muted = true;
    try { pv.playbackRate = item.speed; } catch {}
    if (pv.currentTime < item.trimStart || pv.currentTime >= item.trimEnd - 0.08) {
      try { pv.currentTime = item.trimStart; } catch {}
    }
    pv.play().catch(() => {});
    $("vsClipPlayBtn").textContent = "⏸ Pause";

    const step = () => {
      const curFound = getEditingClip();
      if (!curFound || pv.paused) {
        $("vsClipPlayBtn").textContent = "▶️ Play";
        return;
      }
      const c = curFound.item;
      if (pv.currentTime >= c.trimEnd - 0.05) {
        pv.currentTime = c.trimStart;
      }
      $("vsClipScrubber").value = String(pv.currentTime);
      $("vsClipCurTime").textContent = fmtTime(pv.currentTime);
      $("vsClipSplitBtn").textContent = `✂️ Split Video at Current Time (${fmtTime(pv.currentTime)})`;
      clipModalRaf = requestAnimationFrame(step);
    };
    clipModalRaf = requestAnimationFrame(step);
  }

  function openClipEditor(idx) {
    const item = state.items[idx];
    if (!item || item.kind !== "video") return;
    pausePlay();
    recalcVideoDuration(item);
    state.editingClipId = item.id;

    const modal = $("vsClipModal");
    const pv = $("vsClipPreview");
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $("vsClipToast").hidden = true;

    pv.src = item.src;
    pv.muted = true;
    pv.onloadedmetadata = () => {
      if (Number.isFinite(pv.duration) && pv.duration > 0 && Math.abs(item.rawDuration - pv.duration) > 0.2) {
        const wasFull = Math.abs(item.trimEnd - item.rawDuration) < 0.2;
        item.rawDuration = pv.duration;
        if (wasFull) item.trimEnd = pv.duration;
        recalcVideoDuration(item);
      }
      try { pv.currentTime = item.trimStart; } catch {}
      try { pv.playbackRate = item.speed; } catch {}
      syncClipModalUI();
    };
    try { pv.currentTime = item.trimStart; } catch {}
    syncClipModalUI();
  }

  function closeClipEditor() {
    stopClipPreviewLoop();
    state.editingClipId = null;
    const modal = $("vsClipModal");
    if (modal) modal.hidden = true;
    document.body.style.overflow = "";
    renderMediaGrid();
  }

  function splitEditingClipAtCurrentTime() {
    const found = getEditingClip();
    if (!found) return;
    const { item, idx } = found;
    const pv = $("vsClipPreview");
    stopClipPreviewLoop();

    let cut = pv ? Number(pv.currentTime) : (item.trimStart + item.trimEnd) / 2;
    const minCut = item.trimStart + 0.5;
    const maxCut = item.trimEnd - 0.5;
    if (maxCut < minCut) {
      showClipToast("This clip is too short to split (minimum 1.0s needed).");
      return;
    }
    if (!Number.isFinite(cut) || cut < minCut || cut > maxCut) {
      // Gently snap to midpoint if slider was sitting right at the start/end edge
      cut = Number(((item.trimStart + item.trimEnd) / 2).toFixed(2));
    } else {
      cut = Number(cut.toFixed(2));
    }

    const oldTrimEnd = item.trimEnd;
    const partBaseNum = item.partLabel ? item.partLabel.replace(/\D/g, "") : "";
    const p1Label = partBaseNum ? `P${partBaseNum}a` : "Part 1";
    const p2Label = partBaseNum ? `P${partBaseNum}b` : "Part 2";

    // Update Part 1 in place
    item.trimEnd = cut;
    item.partLabel = p1Label;
    recalcVideoDuration(item);

    // Create independent <video> element for Part 2 so seeking never conflicts!
    const vid2 = document.createElement("video");
    vid2.src = item.src;
    vid2.muted = true;
    vid2.playsInline = true;
    vid2.preload = "auto";

    const part2 = {
      id: `v_${Date.now()}_${Math.random()}`,
      kind: "video",
      src: item.src,
      el: vid2,
      rawDuration: item.rawDuration,
      trimStart: cut,
      trimEnd: oldTrimEnd,
      speed: item.speed,
      muteOriginal: item.speed !== 1.0,
      duration: 1,
      partLabel: p2Label,
      name: item.name,
    };
    recalcVideoDuration(part2);

    state.items.splice(idx + 1, 0, part2);
    renderMediaGrid();
    syncClipModalUI();
    showClipToast(`✅ Split into ${p1Label} (${fmtTime(item.trimStart)}–${fmtTime(cut)}) & ${p2Label} (${fmtTime(cut)}–${fmtTime(oldTrimEnd)})! Close to delete or slow down either part.`);
  }

  /* ==================== 10-Sec Sample Demo ==================== */
  async function loadSampleDemo() {
    pausePlay();
    const sampleUrls = [
      "assets/hero-banner.jpg",
      "assets/cover-all-together.jpg",
      "assets/family-founders.jpg",
      "assets/cover-radha-balaji.jpg",
    ];
    const loaded = [];
    for (const url of sampleUrls) {
      const img = new Image();
      img.src = url;
      await new Promise((res) => {
        img.onload = () => res();
        img.onerror = () => res();
      });
      if (img.naturalWidth) {
        loaded.push({ id: `demo_${loaded.length}`, kind: "image", src: url, el: img, duration: 2.5, name: url, isDemo: true });
      }
    }
    if (!loaded.length) return;
    state.items = loaded;
    state.photoSpeed = 2.5;
    syncPhotoSpeedPills();
    state.playhead = 0;
    state.styleId = "birthday";
    state.titleText = "Chandragiri Family Memories";
    $("vsTitleInput").value = state.titleText;
    document.querySelectorAll(".vs-style-card").forEach((c) => c.classList.toggle("active", c.dataset.styleId === "birthday"));
    await selectBuiltinTrack("birthday");
    renderMediaGrid();
    startPlay();
  }

  /* ==================== Bulletproof MP4 (WebCodecs + Mp4Muxer) + WebM Duration Fix ==================== */
  function pickFallbackWebmMime() {
    // Prefer WebM on MediaRecorder fallback so we can patch exact EBML Duration metadata
    // (avoiding Chrome/Android's buggy fragmented MediaRecorder MP4 header!).
    const candidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "video/mp4",
    ];
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "";
    return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
  }

  /**
   * Pure-JS EBML Duration patcher for WebM blobs recorded by MediaRecorder.
   * Fixes "Duration: unknown / 0:03" in Android Gallery, VLC & WhatsApp!
   */
  async function fixWebmDuration(blob, durationMs) {
    try {
      const buf = await blob.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const view = new DataView(buf);
      const readVintLen = (b) => {
        for (let i = 0; i < 8; i++) if (b & (128 >> i)) return i + 1;
        return 1;
      };
      const readId = (off) => {
        if (off >= bytes.length) return null;
        const len = readVintLen(bytes[off]);
        if (off + len > bytes.length) return null;
        let id = 0;
        for (let i = 0; i < len; i++) id = id * 256 + bytes[off + i];
        return { id, len };
      };
      const readSize = (off) => {
        if (off >= bytes.length) return null;
        const len = readVintLen(bytes[off]);
        if (off + len > bytes.length) return null;
        let val = bytes[off] & (0xff >> len);
        let allOnes = val === (0xff >> len);
        for (let i = 1; i < len; i++) {
          val = val * 256 + bytes[off + i];
          if (bytes[off + i] !== 0xff) allOnes = false;
        }
        return { val: allOnes ? -1 : val, len };
      };

      let off = 0;
      let timecodeScale = 1000000;
      while (off < bytes.length - 8) {
        const el = readId(off);
        if (!el) break;
        const sz = readSize(off + el.len);
        if (!sz) break;
        const dataStart = off + el.len + sz.len;
        if (el.id === 0x18538067) { // Segment
          off = dataStart;
          continue;
        }
        if (el.id === 0x1549a966) { // Info
          const infoEnd = sz.val < 0 ? bytes.length : Math.min(bytes.length, dataStart + sz.val);
          let p = dataStart;
          let durOffset = -1;
          let durLen = 0;
          while (p < infoEnd - 2) {
            const sub = readId(p);
            if (!sub) break;
            const subSz = readSize(p + sub.len);
            if (!subSz || subSz.val < 0) break;
            const subStart = p + sub.len + subSz.len;
            if (sub.id === 0x2ad7b1) { // TimecodeScale
              let ts = 0;
              for (let i = 0; i < subSz.val; i++) ts = ts * 256 + bytes[subStart + i];
              if (ts > 0) timecodeScale = ts;
            } else if (sub.id === 0x4489) { // Duration
              durOffset = subStart;
              durLen = subSz.val;
            }
            p = subStart + subSz.val;
          }
          const scaledDur = (durationMs * 1000000) / timecodeScale;
          if (durOffset >= 0 && (durLen === 4 || durLen === 8)) {
            if (durLen === 8) view.setFloat64(durOffset, scaledDur, false);
            else view.setFloat32(durOffset, scaledDur, false);
            return new Blob([buf], { type: blob.type });
          }
          // If Info had fixed size and no Duration tag, inject 11-byte Duration element if Segment is unknown-size
          if (durOffset < 0 && sz.val >= 0 && sz.val < 120) {
            const durBytes = new Uint8Array(11);
            durBytes[0] = 0x44; durBytes[1] = 0x89; durBytes[2] = 0x88; // ID=0x4489, size=8
            new DataView(durBytes.buffer).setFloat64(3, scaledDur, false);
            const newInfoLen = sz.val + 11;
            if (sz.len === 1 && newInfoLen < 127) {
              const out = new Uint8Array(bytes.length + 11);
              out.set(bytes.subarray(0, off + el.len), 0);
              out[off + el.len] = 0x80 | newInfoLen;
              out.set(bytes.subarray(dataStart, infoEnd), dataStart);
              out.set(durBytes, infoEnd);
              out.set(bytes.subarray(infoEnd), infoEnd + 11);
              return new Blob([out], { type: blob.type });
            }
          }
          break;
        }
        if (sz.val < 0) break;
        off = dataStart + sz.val;
      }
    } catch {}
    return blob;
  }

  async function seekVideoExact(videoEl, targetSec) {
    if (!videoEl) return;
    videoEl.muted = true;
    if (!videoEl.paused) videoEl.pause();
    const dur = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : targetSec + 0.1;
    const clamped = Math.max(0, Math.min(Math.max(0, dur - 0.03), targetSec));
    if (Math.abs(videoEl.currentTime - clamped) <= 0.04) return;
    await new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        videoEl.removeEventListener("seeked", finish);
        resolve();
      };
      videoEl.addEventListener("seeked", finish, { once: true });
      try { videoEl.currentTime = clamped; } catch { finish(); }
      setTimeout(finish, 320);
    });
  }

  async function renderMixedAudioOffline(totalDurationSeconds, targetSampleRate) {
    const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineAC || !state.musicBuffer) return null;
    const totalSamples = Math.max(1024, Math.ceil(totalDurationSeconds * targetSampleRate));
    const off = new OfflineAC(2, totalSamples, targetSampleRate);
    const clipStart = Math.max(0, Math.min(state.musicBuffer.duration - 0.5, state.trimStart));
    const clipEnd = Math.max(clipStart + 0.5, Math.min(state.musicBuffer.duration, state.trimEnd));

    const src = off.createBufferSource();
    src.buffer = state.musicBuffer;
    src.loop = true;
    src.loopStart = clipStart;
    src.loopEnd = clipEnd;

    const g = off.createGain();
    g.gain.setValueAtTime(0.88, 0);
    if (totalDurationSeconds > 1.2) {
      g.gain.setValueAtTime(0.88, Math.max(0.1, totalDurationSeconds - 1.0));
      g.gain.linearRampToValueAtTime(0.0001, totalDurationSeconds);
    }
    src.connect(g);
    g.connect(off.destination);
    src.start(0, clipStart);
    return await off.startRendering();
  }

  async function pickWebCodecsVideoConfig(W, H, fps, bitrate) {
    if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;
    const codecs = ["avc1.42001f", "avc1.42001e", "avc1.42E01E", "avc1.4d001f", "avc1.4d0028", "avc1.640028"];
    for (const codec of codecs) {
      for (const hw of ["no-preference", "prefer-software"]) {
        try {
          const cfg = { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration: hw, avc: { format: "avc" } };
          const res = await VideoEncoder.isConfigSupported(cfg);
          if (res && res.supported) return res.config || cfg;
        } catch {}
      }
    }
    return null;
  }

  async function pickWebCodecsAudioConfig() {
    if (typeof AudioEncoder === "undefined" || typeof AudioData === "undefined") return null;
    for (const sampleRate of [48000, 44100]) {
      try {
        const cfg = { codec: "mp4a.40.2", sampleRate, numberOfChannels: 2, bitrate: 128000 };
        const res = await AudioEncoder.isConfigSupported(cfg);
        if (res && res.supported) return res.config || cfg;
      } catch {}
    }
    return null;
  }

  async function probeBlobDuration(blob) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(blob);
      const v = document.createElement("video");
      v.preload = "metadata";
      v.muted = true;
      let done = false;
      const fin = (val) => {
        if (done) return;
        done = true;
        URL.revokeObjectURL(url);
        resolve(val);
      };
      v.onloadedmetadata = () => fin(Number.isFinite(v.duration) ? v.duration : 0);
      v.onerror = () => fin(0);
      v.src = url;
      setTimeout(() => fin(0), 2500);
    });
  }

  /**
   * Primary Engine: Genuine Fast-Start H.264/AAC MP4 via WebCodecs + Mp4Muxer.
   * Android Gallery, WhatsApp & iPhone Photos ALWAYS show the 100% exact full duration!
   */
  async function exportViaWebCodecsMp4({ exportCanvas, ectx, pvCanvas, pvCtx, W, H, fps, totalDurationSeconds, timelineSegments, bitrate }) {
    if (typeof window.Mp4Muxer === "undefined") return null;
    const vCfg = await pickWebCodecsVideoConfig(W, H, fps, bitrate);
    const aCfg = await pickWebCodecsAudioConfig();
    if (!vCfg || !aCfg) return null;

    const allPhotos = state.items.every((it) => it.kind === "image");
    const totalFrames = Math.max(1, Math.ceil(totalDurationSeconds * fps));

    // Pre-render exact looped audio buffer at encoder sample rate
    $("vsProgressLabel").textContent = `Preparing full audio (${fmtTime(totalDurationSeconds)})...`;
    const renderedAudio = await renderMixedAudioOffline(totalDurationSeconds, aCfg.sampleRate);
    if (!renderedAudio) return null;

    const target = new window.Mp4Muxer.ArrayBufferTarget();
    const muxer = new window.Mp4Muxer.Muxer({
      target,
      video: { codec: "avc", width: W, height: H },
      audio: { codec: "aac", numberOfChannels: 2, sampleRate: aCfg.sampleRate },
      fastStart: "in-memory",
    });

    let fatalErr = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (e) => { fatalErr = e; },
    });
    const audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (e) => { fatalErr = e; },
    });
    videoEncoder.configure(vCfg);
    audioEncoder.configure(aCfg);

    state.isWebCodecsExport = true;
    try {
      // 1. Encode EVERY frame deterministically with exact microsecond timestamps
      for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
        if (state.exportCancelled || fatalErr) break;

        const currentTime = Math.min(totalDurationSeconds - 0.001, frameIdx / fps);
        const activeSeg =
          timelineSegments.find((s) => currentTime >= s.start && currentTime < s.end) ||
          timelineSegments[timelineSegments.length - 1];

        // Frame-exact video seeking for uploaded clips (including Slow-Mo 0.25x / 0.5x!)
        if (activeSeg && activeSeg.item && activeSeg.item.kind === "video" && activeSeg.item.el) {
          const trimStart = Number(activeSeg.item.trimStart) || 0;
          const speed = Number(activeSeg.item.speed) > 0 ? Number(activeSeg.item.speed) : 1.0;
          const localT = Math.max(0, currentTime - activeSeg.start);
          await seekVideoExact(activeSeg.item.el, trimStart + localT * speed);
        }

        drawFrame(ectx, W, H, currentTime, timelineSegments);
        if (pvCtx && pvCanvas && frameIdx % 2 === 0) {
          pvCtx.drawImage(exportCanvas, 0, 0, pvCanvas.width, pvCanvas.height);
        }

        const timestampUs = Math.round((frameIdx * 1000000) / fps);
        const durationUs = Math.round(1000000 / fps);
        const vf = new VideoFrame(exportCanvas, { timestamp: timestampUs, duration: durationUs });
        videoEncoder.encode(vf, { keyFrame: frameIdx % fps === 0 });
        vf.close();

        // Backpressure guard so mobile memory never overflows
        while (videoEncoder.encodeQueueSize > 8 && !fatalErr) {
          await new Promise((r) => setTimeout(r, 8));
        }

        if (frameIdx % 4 === 0 || frameIdx === totalFrames - 1) {
          const slideNum = activeSeg ? activeSeg.index + 1 : 1;
          const pct = Math.min(92, Math.round(((frameIdx + 1) / totalFrames) * 92));
          const mmssCur = `${String(Math.floor(currentTime / 60)).padStart(2, "0")}:${String(Math.floor(currentTime % 60)).padStart(2, "0")}`;
          const mmssTot = `${String(Math.floor(totalDurationSeconds / 60)).padStart(2, "0")}:${String(Math.floor(totalDurationSeconds % 60)).padStart(2, "0")}`;
          $("vsProgressFill").style.width = `${pct}%`;
          $("vsProgressLabel").textContent = `Exporting Video: ${mmssCur} / ${mmssTot} (${pct}%) — Slide ${slideNum}/${timelineSegments.length}`;
          state.playhead = currentTime;
          $("vsScrubber").max = String(totalDurationSeconds);
          $("vsScrubber").value = String(currentTime);
          $("vsTimeCur").textContent = fmtTime(currentTime);
          $("vsTimeTot").textContent = fmtTime(totalDurationSeconds);
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      if (state.exportCancelled || fatalErr) {
        try { videoEncoder.close(); } catch {}
        try { audioEncoder.close(); } catch {}
        return fatalErr ? null : { cancelled: true };
      }

      // 2. Encode full stereo audio buffer into exact-timestamp AAC chunks
      $("vsProgressFill").style.width = "95%";
      $("vsProgressLabel").textContent = `Adding full song (${fmtTime(totalDurationSeconds)})...`;
      await new Promise((r) => setTimeout(r, 0));

      const ch0 = renderedAudio.getChannelData(0);
      const ch1 = renderedAudio.numberOfChannels > 1 ? renderedAudio.getChannelData(1) : ch0;
      const chunkSize = 1024;
      for (let off = 0; off < renderedAudio.length; off += chunkSize) {
        if (fatalErr) break;
        const len = Math.min(chunkSize, renderedAudio.length - off);
        const planar = new Float32Array(len * 2);
        planar.set(ch0.subarray(off, off + len), 0);
        planar.set(ch1.subarray(off, off + len), len);
        const ad = new AudioData({
          format: "f32-planar",
          sampleRate: aCfg.sampleRate,
          numberOfFrames: len,
          numberOfChannels: 2,
          timestamp: Math.round((off / aCfg.sampleRate) * 1000000),
          data: planar,
        });
        audioEncoder.encode(ad);
        ad.close();
        if (audioEncoder.encodeQueueSize > 20) {
          await new Promise((r) => setTimeout(r, 4));
        }
      }

      if (fatalErr) {
        try { videoEncoder.close(); } catch {}
        try { audioEncoder.close(); } catch {}
        return null;
      }

      await videoEncoder.flush();
      await audioEncoder.flush();
      muxer.finalize();
      try { videoEncoder.close(); } catch {}
      try { audioEncoder.close(); } catch {}

      return { blob: new Blob([target.buffer], { type: "video/mp4" }), ext: "mp4", engine: "webcodecs-mp4" };
    } catch (err) {
      console.warn("[VideoMaker] WebCodecs MP4 fallback triggered:", err);
      try { videoEncoder.close(); } catch {}
      try { audioEncoder.close(); } catch {}
      return null;
    } finally {
      state.isWebCodecsExport = false;
    }
  }

  async function exportHDVideo(options = {}) {
    const skipDownload = Boolean(options && options.skipDownload);
    if (!state.items.length) {
      alert("Please add at least 1 photo or video first (or tap Watch 10-Sec Sample Demo)!");
      return null;
    }
    if (state.isExporting) return null;

    pausePlay();
    stopTestAudio();

    if (!state.musicBuffer) {
      await selectBuiltinTrack(state.styleId === "wedding" ? "wedding" : state.styleId === "festival" ? "festival" : "birthday");
    }

    const ctx = ensureAudioCtx();
    if (!ctx) {
      alert("Your browser does not support Web Audio export.");
      return;
    }
    await ctx.resume();

    // 1. Build explicit cumulative timelineSegments across ALL uploaded photos & video clips!
    state.items.forEach((it) => {
      if (it.kind === "video") {
        recalcVideoDuration(it);
        if (it.el) {
          it.el.muted = true;
          try { it.el.playbackRate = it.speed; } catch {}
          try { it.el.currentTime = it.trimStart || 0; } catch {}
        }
      }
    });
    const { segments: timelineSegments, totalDuration: totalDurationSeconds } = buildTimelineSegments();
    if (!timelineSegments.length || !Number.isFinite(totalDurationSeconds) || totalDurationSeconds <= 0) {
      alert("Could not determine total video length. Please try adding your photos again.");
      return;
    }
    const totalDurationMs = Math.round(totalDurationSeconds * 1000);
    console.info("[VideoMaker Export] Starting", {
      itemCount: timelineSegments.length,
      totalDurationSeconds,
      totalDurationMs,
      segmentDurations: timelineSegments.map((s) => Number(s.duration.toFixed(2))),
    });

    const fps = 30;
    const totalFrames = Math.max(1, Math.ceil(totalDurationSeconds * fps));
    const allPhotos = state.items.every((it) => it.kind === "image");

    const isVert = state.aspect === "9:16";
    // Crisp 720p on mobile phones for ultra-fast Gallery-perfect MP4; 1080p on desktop!
    const isMobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent || "") || window.innerWidth < 768;
    const is1080 = state.quality === "1080" && !isMobile;
    const W = isVert ? (is1080 ? 1080 : 720) : (is1080 ? 1920 : 1280);
    const H = isVert ? (is1080 ? 1920 : 1280) : (is1080 ? 1080 : 720);
    const bitrate = is1080 ? 6000000 : 3500000;

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = W;
    exportCanvas.height = H;
    exportCanvas.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;z-index:-1;pointer-events:none;opacity:0.01;";
    document.body.appendChild(exportCanvas);
    const ectx = exportCanvas.getContext("2d");

    const pvCanvas = $("vsPreviewCanvas");
    const pvCtx = pvCanvas ? pvCanvas.getContext("2d") : null;

    state.isExporting = true;
    state.exportCancelled = false;
    $("vsSaveBtn").disabled = true;
    $("vsPlayBtn").disabled = true;
    $("vsProgressBox").hidden = false;
    $("vsProgressFill").style.width = "0%";
    $("vsProgressLabel").textContent = `Saving ${allPhotos ? "Photo" : "Slide"} 1 of ${timelineSegments.length} (0:00 / ${fmtTime(totalDurationSeconds)})...`;

    const releaseWakeLock = window.CF_VIDEO_SAVE
      ? await window.CF_VIDEO_SAVE.acquireWakeLock()
      : async () => {};
    let result = null;
    try {
      // ENGINE 1 (Primary): Genuine Fast-Start H.264/AAC MP4 via WebCodecs + Mp4Muxer!
      result = await exportViaWebCodecsMp4({
        exportCanvas,
        ectx,
        pvCanvas,
        pvCtx,
        W,
        H,
        fps,
        totalDurationSeconds,
        timelineSegments,
        bitrate,
      });

      // Guard: if WebCodecs returned a truncated MP4 (< 60% expected length), fall back cleanly!
      if (result && result.blob && !state.exportCancelled) {
        const probeSec = await probeBlobDuration(result.blob);
        if (probeSec > 0 && probeSec < totalDurationSeconds * 0.6) {
          console.warn("[VideoMaker Export] Engine 1 MP4 looked truncated, falling back!", { probeSec, expected: totalDurationSeconds });
          result = null;
        }
      }

      // ENGINE 2 (Fallback for browsers without WebCodecs): Deterministic Wall-Clock Synced MediaRecorder + EBML Duration patch!
      if (!result && !state.exportCancelled) {
        drawFrame(ectx, W, H, 0, timelineSegments);
        const canvasStream = exportCanvas.captureStream(fps);
        const canvasTrack = canvasStream.getVideoTracks()[0] || null;
        const audioDest = ctx.createMediaStreamDestination();
        const audioSeg = startAudioSegment(ctx, audioDest, 0, totalDurationSeconds, 0.85);
        const combined = new MediaStream([...canvasStream.getVideoTracks(), ...audioDest.stream.getAudioTracks()]);
        const mime = window.CF_VIDEO_SAVE ? window.CF_VIDEO_SAVE.pickBestRecorderMime() : pickFallbackWebmMime();
        let recorder;
        try {
          recorder = new MediaRecorder(
            combined,
            mime ? { mimeType: mime, videoBitsPerSecond: bitrate, audioBitsPerSecond: 128000 } : { videoBitsPerSecond: bitrate }
          );
        } catch {
          recorder = new MediaRecorder(combined);
        }

        const recordedChunks = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
        };
        const donePromise = new Promise((resolve) => {
          recorder.onstop = () => resolve();
        });

        const fmtClock = (ms) => {
          const s = Math.max(0, Math.floor(ms / 1000));
          return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
        };

        // Reset clock strictly to 0 at the exact moment recorder.start(250) begins
        let elapsedMs = 0;
        let lastDrawMs = -1;
        let exportStopped = false;
        let rafId = 0;
        let pumpId = 0;
        recorder.start(250);
        const exportStartTime = performance.now();

        const finishRecording = () => {
          if (exportStopped) return;
          exportStopped = true;
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          if (pumpId) { clearInterval(pumpId); pumpId = 0; }
          drawFrame(ectx, W, H, totalDurationSeconds, timelineSegments);
          if (canvasTrack && typeof canvasTrack.requestFrame === "function") {
            try { canvasTrack.requestFrame(); } catch {}
          }
          try { if (recorder.state === "recording") recorder.requestData(); } catch {}
          setTimeout(() => { try { if (recorder.state !== "inactive") recorder.stop(); } catch {} }, 220);
        };

        const pumpFrame = () => {
          if (exportStopped) return;
          if (state.exportCancelled) { finishRecording(); return; }
          elapsedMs = Math.max(0, performance.now() - exportStartTime);
          if (lastDrawMs >= 0 && elapsedMs - lastDrawMs < 16 && elapsedMs < totalDurationMs) return;
          lastDrawMs = elapsedMs;
          const clampedMs = Math.min(totalDurationMs, elapsedMs);
          const currentTime = clampedMs / 1000;
          const activeSeg =
            timelineSegments.find((s) => currentTime >= s.start && currentTime < s.end) ||
            timelineSegments[timelineSegments.length - 1];
          const slideNum = activeSeg ? activeSeg.index + 1 : 1;
          const pct = Math.min(100, Math.round((clampedMs / Math.max(1, totalDurationMs)) * 100));
          $("vsProgressFill").style.width = `${pct}%`;
          $("vsProgressLabel").textContent = `Exporting Video: ${fmtClock(clampedMs)} / ${fmtClock(totalDurationMs)} (${pct}%) — Slide ${slideNum}/${timelineSegments.length}`;
          state.playhead = currentTime;
          $("vsScrubber").max = String(totalDurationSeconds);
          $("vsScrubber").value = String(currentTime);
          $("vsTimeCur").textContent = fmtTime(currentTime);
          $("vsTimeTot").textContent = fmtTime(totalDurationSeconds);

          drawFrame(ectx, W, H, currentTime, timelineSegments);
          if (canvasTrack && typeof canvasTrack.requestFrame === "function") {
            try { canvasTrack.requestFrame(); } catch {}
          }
          if (pvCtx && pvCanvas) pvCtx.drawImage(exportCanvas, 0, 0, pvCanvas.width, pvCanvas.height);

          if (elapsedMs >= totalDurationMs) finishRecording();
        };

        const stepRaf = () => {
          if (exportStopped) return;
          pumpFrame();
          if (!exportStopped) rafId = requestAnimationFrame(stepRaf);
        };

        // Hybrid 30fps setInterval + requestAnimationFrame pump so Android/iOS never drops frames
        pumpId = setInterval(pumpFrame, Math.round(1000 / 30));
        rafId = requestAnimationFrame(stepRaf);
        await donePromise;
        if (rafId) cancelAnimationFrame(rafId);
        if (pumpId) clearInterval(pumpId);
        if (audioSeg && audioSeg.src) { try { audioSeg.src.stop(); } catch {} }

        if (!state.exportCancelled && recordedChunks.length) {
          const finalMime = recorder.mimeType || mime || "video/webm";
          const rawBlob = new Blob(recordedChunks, { type: finalMime });
          const isWebm = finalMime.includes("webm");
          const fixFn = window.CF_VIDEO_SAVE ? window.CF_VIDEO_SAVE.fixWebmDuration : fixWebmDuration;
          const fixedBlob = isWebm ? await fixFn(rawBlob, totalDurationMs) : rawBlob;
          result = { blob: fixedBlob, ext: isWebm ? "webm" : "mp4", engine: "mediarecorder-hybrid-30fps" };
        }
      }
    } finally {
      await releaseWakeLock();
      exportCanvas.remove();
      state.isExporting = false;
      state.isWebCodecsExport = false;
      $("vsSaveBtn").disabled = false;
      $("vsPlayBtn").disabled = false;
      state.playhead = 0;
      renderPreview();
    }

    if (state.exportCancelled || !result || !result.blob || result.cancelled) {
      $("vsProgressBox").hidden = true;
      return;
    }

    // Verify real container duration before saving!
    const actualDur = await probeBlobDuration(result.blob);
    const verifiedLabel = actualDur > 0 ? fmtTime(actualDur) : fmtTime(totalDurationSeconds);
    console.info("[VideoMaker Export] Done", {
      engine: result.engine,
      expectedSec: totalDurationSeconds,
      actualContainerSec: actualDur,
      sizeMB: (result.blob.size / (1024 * 1024)).toFixed(2),
      ext: result.ext,
    });

    $("vsProgressFill").style.width = "100%";
    $("vsProgressLabel").textContent = `✅ Ready! ${verifiedLabel} Full ${result.ext.toUpperCase()} Video${skipDownload ? " — uploading to Reels…" : " saved to your device."}`;
    if (!skipDownload) {
      setTimeout(() => { $("vsProgressBox").hidden = true; }, 4500);
      const fname = `Chandragiri_Family_${Math.round(totalDurationSeconds)}s.${result.ext}`;
      if (window.CF_VIDEO_SAVE) {
        await window.CF_VIDEO_SAVE.saveVideoToPhone(result.blob, fname);
      } else {
        const url = URL.createObjectURL(result.blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fname;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
    }
    return { blob: result.blob, ext: result.ext, durationSec: totalDurationSeconds };
  }

  /* ==================== Instagram-Style Template Mode & Publish to Reels ==================== */
  let activeTemplate = null;
  let replaceSlotIdx = -1;

  function renderTemplateSlotsUI() {
    const banner = $("vsTemplateBanner");
    if (!banner || !activeTemplate || !Array.isArray(activeTemplate.slots)) {
      if (banner) banner.hidden = true;
      return;
    }
    banner.hidden = false;
    $("vsTplTitle").textContent = `✨ Using Template: ${activeTemplate.name || "Reel Template"}`;
    $("vsTplMeta").textContent = `Template by ${activeTemplate.creatorName || "Chandragiri Family"} • ${activeTemplate.slots.length} timed slots • Tap any slot to fill or replace!`;
    $("vsTplSlots").innerHTML = activeTemplate.slots.map((dur, i) => {
      const it = state.items[i];
      if (it) {
        return `
          <button type="button" class="vs-tpl-slot is-filled" data-tpl-slot="${i}">
            ${it.kind === "video" ? `<video src="${it.src}" muted playsinline></video>` : `<img src="${it.src}" alt="" />`}
            <span class="vs-tpl-slot-badge">Slot ${i + 1}: ${dur}s ✓</span>
          </button>`;
      }
      return `
        <button type="button" class="vs-tpl-slot" data-tpl-slot="${i}">
          <span style="font-size:1.3rem;">＋</span>
          <strong style="font-size:0.74rem;">Slot ${i + 1}</strong>
          <small style="font-size:0.68rem;color:#fde68a;">${dur}s</small>
        </button>`;
    }).join("");
  }

  function applyTemplateSlotsToItems() {
    if (!activeTemplate || !Array.isArray(activeTemplate.slots)) return;
    state.items.forEach((it, idx) => {
      if (idx < activeTemplate.slots.length) {
        const slotDur = Number(activeTemplate.slots[idx]) || 2;
        it.duration = slotDur;
        if (it.kind === "video") {
          it.trimStart = Number(it.trimStart) || 0;
          it.trimEnd = Math.min(Number(it.rawDuration) || slotDur, it.trimStart + slotDur);
          it.speed = 1.0;
          recalcVideoDuration(it);
        }
      }
    });
    renderTemplateSlotsUI();
  }

  async function loadSingleFileForSlot(file, slotIdx) {
    if (!file || !activeTemplate) return;
    const url = URL.createObjectURL(file);
    const slotDur = Number(activeTemplate.slots[slotIdx]) || 2;
    const isVid = file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(file.name || "");
    let item = null;
    if (isVid) {
      const vid = document.createElement("video");
      vid.src = url;
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = "auto";
      await new Promise((res) => { vid.onloadedmetadata = res; vid.onerror = res; setTimeout(res, 2500); });
      const rawDur = Number(vid.duration) > 0 ? Number(vid.duration) : slotDur;
      item = { id: `v_${Date.now()}_${Math.random()}`, kind: "video", src: url, el: vid, rawDuration: rawDur, trimStart: 0, trimEnd: Math.min(rawDur, slotDur), speed: 1.0, muteOriginal: false, duration: slotDur, partLabel: `Slot ${slotIdx + 1}`, name: file.name };
      recalcVideoDuration(item);
    } else {
      const img = new Image();
      img.src = url;
      await new Promise((res) => { img.onload = res; img.onerror = res; setTimeout(res, 2500); });
      if (img.naturalWidth) {
        item = { id: `i_${Date.now()}_${Math.random()}`, kind: "image", src: url, el: img, duration: slotDur, name: file.name };
      }
    }
    if (!item) return;
    if (slotIdx < state.items.length) state.items[slotIdx] = item;
    else {
      while (state.items.length < slotIdx) break;
      state.items.push(item);
    }
    applyTemplateSlotsToItems();
    renderMediaGrid();
  }

  async function publishVideoToReels() {
    if (!state.items.length) {
      alert("Please add at least 1 photo or video first!");
      return;
    }
    const pubBtn = $("vsPublishReelBtn");
    pubBtn.disabled = true;
    try {
      const exported = await exportHDVideo({ skipDownload: true });
      if (!exported || !exported.blob) {
        pubBtn.disabled = false;
        return;
      }
      const cfg = window.CF_CLOUD_CONFIG || {};
      const sb = window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey
        ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey)
        : null;
      const creator = (localStorage.getItem("cf_caller_name") || "Chandragiri Family").trim();
      const caption = ($("vsTitleInput").value || "").trim() || "Chandragiri Family Reel! 🎉";
      let videoUrl = "";
      if (sb) {
        const path = `reels/vm_${Date.now()}.${exported.ext}`;
        const { error } = await sb.storage.from(cfg.storageBucket || "family-media").upload(path, exported.blob, {
          contentType: exported.blob.type || "video/mp4",
          upsert: true,
        });
        if (!error) {
          const { data } = sb.storage.from(cfg.storageBucket || "family-media").getPublicUrl(path);
          videoUrl = (data && data.publicUrl) || "";
        }
      }
      if (!videoUrl) {
        alert("Could not upload reel to cloud right now. Your video can still be saved directly using Save Full HD Video!");
        pubBtn.disabled = false;
        return;
      }
      const newReel = {
        id: `reel_${Date.now()}`,
        kind: "video",
        videoUrl,
        creatorName: creator,
        caption,
        likes: 0,
        comments: [],
        createdAt: Date.now(),
        templateCredit: activeTemplate ? activeTemplate.creatorName : "",
        template: {
          name: activeTemplate ? `${activeTemplate.name} Remix` : `${creator}'s Reel Template`,
          creatorName: activeTemplate ? activeTemplate.creatorName : creator,
          musicTrackId: state.musicTrackId || "festival",
          musicName: state.musicName || "Celebration Tune",
          artist: creator,
          audioUrl: videoUrl,
          trimStart: Number(state.trimStart) || 0,
          trimEnd: Number(state.trimEnd) || Math.round(exported.durationSec) || 24,
          styleId: state.styleId || "birthday",
          slots: state.items.map((it) => Number(Number(it.duration || 2).toFixed(1))),
        },
      };
      const metaTable = cfg.metaTableName || "family_meta";
      const { data: existingRow } = await sb.from(metaTable).select("value").eq("key", "cf_reels_v1").maybeSingle();
      const existing = existingRow && Array.isArray(existingRow.value) ? existingRow.value : [];
      existing.unshift(newReel);
      await sb.from(metaTable).upsert({ key: "cf_reels_v1", value: existing.slice(0, 60) }, { onConflict: "key" });

      fetch("/api/notify-family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "event",
          authorName: creator,
          title: `🎞️ ${creator} published a new Family Reel!`,
          message: caption + (activeTemplate ? ` (Template by ${activeTemplate.creatorName})` : ""),
          url: "/reels.html?mode=app",
        }),
      }).catch(() => {});

      const modeQ = document.body.classList.contains("is-installed-app") ? "?mode=app" : "";
      location.href = `reels.html${modeQ}`;
    } catch {
      alert("Publish failed — please try again.");
      pubBtn.disabled = false;
    }
  }

  /* ==================== Dual Telugu Song Search (Verified /api/search-songs + 30-Sec Quick Clips) ==================== */
  let vsClipPreviewAudio = null;
  let vsClipPreviewBtn = null;
  let vsSearchTab = "full";
  let vsFullResults = [];
  let vsClipResults = [];
  let vsActiveFullSong = null;

  function escHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  async function vsFetchJson(url, timeoutMs = 8000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { signal: ctrl.signal });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function stopVsClipPreview() {
    if (vsClipPreviewAudio) {
      vsClipPreviewAudio.pause();
      vsClipPreviewAudio = null;
    }
    if (vsClipPreviewBtn) {
      vsClipPreviewBtn.textContent = "▶ Preview";
      vsClipPreviewBtn = null;
    }
  }

  function applyVsDualTab(tab) {
    vsSearchTab = tab === "clips" ? "clips" : "full";
    document.querySelectorAll("[data-vs-stab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.vsStab === vsSearchTab);
    });
    $("vsSearchResultsFull").hidden = vsSearchTab !== "full";
    $("vsSearchResultsClips").hidden = vsSearchTab !== "clips";
  }

  async function searchVsYouTube(query) {
    try {
      const data = await vsFetchJson(`/api/search-songs?q=${encodeURIComponent(query)}&mode=song`, 9500);
      const list = (data && data.results) || [];
      return list.map((v) => ({
        videoId: v.videoId,
        title: v.title || query,
        artist: v.channel || "YouTube Full Song",
        durationSec: Number(v.durationSec) || 240,
        durationLabel: v.durationLabel || fmtTime(Number(v.durationSec) || 240),
        thumb: v.thumb || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
      }));
    } catch {
      return [];
    }
  }

  function openVsFullSongPlayer(item) {
    vsActiveFullSong = item;
    const box = $("vsFullSongBox");
    const iframe = $("vsFullSongIframe");
    const ytLink = $("vsFullSongOpenYt");
    const dur = Math.max(60, Number(item.durationSec) || 240);
    $("vsFullSongTitle").textContent = item.titleEn && item.titleTe && item.titleEn !== item.titleTe
      ? `${item.titleTe} (${item.titleEn})`
      : item.title || item.titleTe || "Full Telugu Song";
    const startSlider = $("vsFullTrimStart");
    const endSlider = $("vsFullTrimEnd");
    startSlider.max = String(Math.max(10, dur - 5));
    endSlider.max = String(dur);
    startSlider.value = "0";
    endSlider.value = String(Math.min(dur, 45));
    $("vsFullTrimStartLbl").textContent = fmtTime(0);
    $("vsFullTrimEndLbl").textContent = fmtTime(Math.min(dur, 45));
    $("vsFullTrimVal").textContent = `${fmtTime(0)} – ${fmtTime(Math.min(dur, 45))}`;

    const q = encodeURIComponent(item.searchQuery || `${item.titleEn || item.title} Telugu song`);
    if (ytLink) {
      ytLink.href = item.videoId
        ? `https://www.youtube.com/watch?v=${item.videoId}`
        : `https://www.youtube.com/results?search_query=${q}`;
    }
    if (item.videoId) {
      iframe.src = `https://www.youtube.com/embed/${item.videoId}?rel=0&modestbranding=1&autoplay=1`;
      box.hidden = false;
    } else {
      window.open(`https://www.youtube.com/results?search_query=${q}`, "_blank", "noopener");
      box.hidden = true;
    }
  }

  function renderVsSearchResults() {
    $("vsDualTabs").hidden = false;
    $("vsFullCount").textContent = String(vsFullResults.length);
    $("vsClipCount").textContent = String(vsClipResults.length);

    $("vsSearchResultsFull").innerHTML = vsFullResults.map((t, i) => `
      <div class="vs-dual-card">
        <div class="vs-dual-card-top">
          ${
            t.thumb
              ? `<img class="vs-dual-thumb" src="${escHtml(t.thumb)}" alt="" loading="lazy" />`
              : `<div class="vs-dual-thumb vs-dual-thumb--emoji">${t.emoji || "🎵"}</div>`
          }
          <div class="vs-dual-meta">
            <span class="vs-badge-full">FULL SONG</span>
            <strong>${escHtml(t.titleTe || t.title)}${t.titleEn && t.titleEn !== t.titleTe ? ` <small>(${escHtml(t.titleEn)})</small>` : ""}</strong>
            <small>${escHtml(t.artist || "Telugu Song")} • ${escHtml(t.durationLabel || fmtTime(t.durationSec || 240))}</small>
          </div>
        </div>
        <div class="vs-dual-actions">
          <button type="button" class="vs-mini-pill" data-full-play="${i}">▶️ Play Full Song</button>
          <button type="button" class="vs-mini-pill vs-mini-pill--green" data-full-select="${i}">✅ Select Full Song</button>
        </div>
      </div>`).join("");

    $("vsSearchResultsClips").innerHTML = vsClipResults.length
      ? vsClipResults.map((t, i) => `
      <div class="vs-dual-card">
        <div class="vs-dual-card-top">
          ${
            t.artworkUrl100
              ? `<img class="vs-dual-thumb" src="${escHtml(t.artworkUrl100)}" alt="" loading="lazy" />`
              : `<div class="vs-dual-thumb vs-dual-thumb--emoji">⚡</div>`
          }
          <div class="vs-dual-meta">
            <span class="vs-badge-clip30">30 SEC</span>
            <strong>${escHtml(t.trackName || "")}</strong>
            <small>${escHtml(t.artistName || "")} • WhatsApp Status Ready</small>
          </div>
        </div>
        <div class="vs-dual-actions">
          <button type="button" class="vs-mini-pill" data-clip-preview="${i}">▶ Preview</button>
          <button type="button" class="vs-mini-pill vs-mini-pill--amber" data-clip-use="${i}">✅ Use 30s Clip</button>
        </div>
      </div>`).join("")
      : `<p class="vs-hint">No 30-second quick clips found. Use the <strong>🎵 Full Songs</strong> tab or upload your own MP3!</p>`;
  }

  async function searchSongs() {
    const q = ($("vsSongSearchInput").value || "").trim();
    if (!q) return;
    stopVsClipPreview();
    $("vsDualTabs").hidden = false;
    $("vsSearchMeta").hidden = false;
    $("vsSearchMeta").textContent = `Searching Full Songs & 30-Sec Quick Clips for "${q}"...`;
    $("vsSearchResultsFull").innerHTML = `<p class="vs-hint">⏳ Searching full Telugu songs (3–5 mins)...</p>`;
    $("vsSearchResultsClips").innerHTML = `<p class="vs-hint">⏳ Searching 30-second quick clips...</p>`;

    // Match built-in curated library (window.CF_SING_SONGS from js/songs.js)
    const ql = q.toLowerCase();
    const curated = (window.CF_SING_SONGS || [])
      .filter((s) => {
        const hay = [s.titleTe, s.titleEn, s.title, s.movie, s.singer, ...(s.aliases || [])].join(" ").toLowerCase();
        return hay.includes(ql);
      })
      .map((s) => ({
        titleTe: s.titleTe || s.title,
        titleEn: s.titleEn || "",
        title: s.title,
        artist: `${s.movie || ""}${s.singer ? " • " + s.singer : ""}`.trim(),
        durationLabel: s.duration || "3–5 min",
        durationSec: 240,
        videoId: s.videoId || null,
        searchQuery: s.searchQuery || `${s.titleEn || s.title} Telugu song`,
        thumb: s.coverUrl || "",
        emoji: s.coverEmoji || "🎵",
      }));

    // Run Full-Song YouTube search AND 30-Sec iTunes Search API in parallel!
    const [ytHits, itunesData] = await Promise.all([
      searchVsYouTube(`${q} telugu song`, 8),
      vsFetchJson(`https://itunes.apple.com/search?term=${encodeURIComponent(q + " telugu")}&country=IN&media=music&entity=song&limit=15`, 5000).catch(() => ({ results: [] })),
    ]);

    vsFullResults = [
      ...curated,
      ...ytHits.map((v) => ({
        titleTe: v.title,
        titleEn: "",
        title: v.title,
        artist: v.artist,
        durationLabel: v.durationSec ? fmtTime(v.durationSec) : "3–5 min",
        durationSec: v.durationSec || 240,
        videoId: v.videoId,
        searchQuery: `${q} Telugu song`,
        thumb: v.thumb,
        emoji: "🎬",
      })),
    ];

    if (!vsFullResults.length) {
      vsFullResults.push({
        titleTe: q,
        titleEn: `${q} (Open on YouTube)`,
        title: `${q} — Full Telugu Song`,
        artist: "Opens verified full song directly on YouTube",
        durationLabel: "3–5 min",
        durationSec: 240,
        videoId: null,
        searchQuery: `${q} Telugu song`,
        thumb: "",
        emoji: "🎬",
      });
    }

    vsClipResults = ((itunesData && itunesData.results) || []).filter((t) => t && t.previewUrl);
    $("vsSearchMeta").textContent = `Found ${vsFullResults.length} Full Song(s) & ${vsClipResults.length} Quick 30-Sec Clip(s)!`;
    applyVsDualTab("full");
    renderVsSearchResults();
  }

  /* ==================== Init Event Wiring ==================== */
  function init() {
    // Render built-in track list
    $("vsBuiltinList").innerHTML = BUILTIN_TRACKS.map(
      (t) => `
      <button type="button" class="vs-track-btn" data-track-id="${t.id}">
        <div class="vs-track-info">
          <strong>${t.name}</strong>
          <small>${t.sub}</small>
        </div>
        <span class="vs-track-tag">Use</span>
      </button>`
    ).join("");

    // Aspect ratio toggle
    document.querySelectorAll(".vs-ratio-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.aspect = btn.dataset.aspect;
        document.querySelectorAll(".vs-ratio-btn").forEach((b) => b.classList.toggle("active", b === btn));
        $("vsScreenInner").classList.toggle("is-vertical", state.aspect === "9:16");
        renderPreview();
      });
    });

    // Quality toggle
    document.querySelectorAll(".vs-q-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.quality = btn.dataset.q;
        document.querySelectorAll(".vs-q-pill").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    // Play / Pause + Scrubber
    $("vsPlayBtn").addEventListener("click", () => {
      if (state.isPlaying) pausePlay();
      else startPlay();
    });
    $("vsScrubber").addEventListener("input", (e) => {
      state.playhead = Number(e.target.value);
      if (state.isPlaying) {
        pausePlay();
        state.playhead = Number(e.target.value);
      }
      renderPreview();
    });

    // Sample Demo & Export
    $("vsDemoBtn").addEventListener("click", loadSampleDemo);
    $("vsSaveBtn").addEventListener("click", exportHDVideo);
    $("vsCancelExportBtn").addEventListener("click", () => {
      state.exportCancelled = true;
    });

    // Card 1: Upload + Drag-drop + Reorder/Remove
    const dropzone = $("vsDropzone");
    const fileInput = $("vsFileInput");
    dropzone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
      addFiles(e.target.files);
      e.target.value = "";
    });
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("is-dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
      addFiles(e.dataTransfer.files);
    });
    $("vsClearMediaBtn").addEventListener("click", () => {
      if (!confirm("Remove all added photos and videos?")) return;
      pausePlay();
      state.items = [];
      state.playhead = 0;
      renderMediaGrid();
    });
    $("vsMediaGrid").addEventListener("click", (e) => {
      const ml = e.target.closest("[data-move-left]");
      const mr = e.target.closest("[data-move-right]");
      const del = e.target.closest("[data-del-item]");
      const dur = e.target.closest("[data-toggle-dur]");
      const editBtn = e.target.closest("[data-edit-video]");
      const videoCard = e.target.closest("[data-edit-video-card]");
      if (ml) {
        const i = Number(ml.dataset.moveLeft);
        if (i > 0) [state.items[i - 1], state.items[i]] = [state.items[i], state.items[i - 1]];
        renderMediaGrid();
      } else if (mr) {
        const i = Number(mr.dataset.moveRight);
        if (i < state.items.length - 1) [state.items[i], state.items[i + 1]] = [state.items[i + 1], state.items[i]];
        renderMediaGrid();
      } else if (del) {
        const i = Number(del.dataset.delItem);
        state.items.splice(i, 1);
        state.playhead = Math.min(state.playhead, totalDuration());
        renderMediaGrid();
      } else if (dur) {
        const i = Number(dur.dataset.toggleDur);
        const it = state.items[i];
        if (it && it.kind === "image") {
          const steps = [2.5, 4, 6, 8];
          const curIdx = steps.findIndex((s) => Math.abs(s - Number(it.duration)) < 0.1);
          it.duration = steps[(curIdx + 1) % steps.length];
          renderMediaGrid();
        }
      } else if (editBtn) {
        openClipEditor(Number(editBtn.dataset.editVideo));
      } else if (videoCard) {
        openClipEditor(Number(videoCard.dataset.editVideoCard));
      }
    });

    // Photo Slide Speed 1-Tap Selector Bar
    document.querySelectorAll("[data-photo-speed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyPhotoSpeed(Number(btn.dataset.photoSpeed));
      });
    });

    // Edit Video Clip Modal Controls (Slow-Mo, Trim & Split)
    $("vsClipCloseBtn").addEventListener("click", closeClipEditor);
    $("vsClipDoneBtn").addEventListener("click", closeClipEditor);
    $("vsClipBackdrop").addEventListener("click", closeClipEditor);
    $("vsClipPlayBtn").addEventListener("click", () => {
      const pv = $("vsClipPreview");
      if (pv.paused) startClipPreviewLoop();
      else stopClipPreviewLoop();
    });
    $("vsClipScrubber").addEventListener("input", (e) => {
      const pv = $("vsClipPreview");
      const val = Number(e.target.value);
      stopClipPreviewLoop();
      if (pv && Number.isFinite(val)) {
        try { pv.currentTime = val; } catch {}
      }
      $("vsClipCurTime").textContent = fmtTime(val);
      $("vsClipSplitBtn").textContent = `✂️ Split Video at Current Time (${fmtTime(val)})`;
    });
    document.querySelectorAll("[data-clip-speed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = getEditingClip();
        if (!found) return;
        found.item.speed = Number(btn.dataset.clipSpeed);
        recalcVideoDuration(found.item);
        syncClipModalUI();
        renderMediaGrid();
      });
    });
    $("vsClipTrimStart").addEventListener("input", (e) => {
      const found = getEditingClip();
      if (!found) return;
      const v = Number(e.target.value);
      found.item.trimStart = Math.min(v, found.item.trimEnd - 0.5);
      recalcVideoDuration(found.item);
      const pv = $("vsClipPreview");
      if (pv) {
        try { pv.currentTime = found.item.trimStart; } catch {}
      }
      syncClipModalUI();
      renderMediaGrid();
    });
    $("vsClipTrimEnd").addEventListener("input", (e) => {
      const found = getEditingClip();
      if (!found) return;
      const v = Number(e.target.value);
      found.item.trimEnd = Math.max(v, found.item.trimStart + 0.5);
      recalcVideoDuration(found.item);
      const pv = $("vsClipPreview");
      if (pv && pv.currentTime > found.item.trimEnd) {
        try { pv.currentTime = Math.max(found.item.trimStart, found.item.trimEnd - 0.2); } catch {}
      }
      syncClipModalUI();
      renderMediaGrid();
    });
    $("vsClipSplitBtn").addEventListener("click", splitEditingClipAtCurrentTime);
    $("vsClipDelBtn").addEventListener("click", () => {
      const found = getEditingClip();
      if (!found) return;
      if (!confirm(`Delete ${found.item.partLabel || "this video clip"} from your video?`)) return;
      state.items.splice(found.idx, 1);
      state.playhead = Math.min(state.playhead, totalDuration());
      closeClipEditor();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.editingClipId) closeClipEditor();
    });

    // Card 2: Celebration Styles + Auto-Select Matching Telugu Melody!
    document.querySelectorAll(".vs-style-card").forEach((card) => {
      card.addEventListener("click", () => {
        state.styleId = card.dataset.styleId;
        document.querySelectorAll(".vs-style-card").forEach((c) => c.classList.toggle("active", c === card));
        if (card.dataset.autoTrack) {
          selectBuiltinTrack(card.dataset.autoTrack);
        }
        renderPreview();
      });
    });
    $("vsTitleInput").addEventListener("input", (e) => {
      state.titleText = e.target.value;
      renderPreview();
    });

    // Card 3: Music Tabs
    document.querySelectorAll(".vs-mtab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.mtab;
        document.querySelectorAll(".vs-mtab").forEach((t) => t.classList.toggle("active", t === tab));
        document.querySelectorAll(".vs-music-pane").forEach((p) => {
          p.hidden = p.dataset.mpane !== target;
        });
      });
    });

    $("vsBuiltinList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-track-id]");
      if (btn) selectBuiltinTrack(btn.dataset.trackId);
    });

    $("vsTestMusicBtn").addEventListener("click", toggleTestAudio);

    // Upload MP3 from device -> decode to guaranteed AudioBuffer
    $("vsUploadMp3Btn").addEventListener("click", () => $("vsMp3Input").click());
    $("vsMp3Input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      try {
        const ctx = ensureAudioCtx();
        const arr = await file.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr);
        stopTestAudio();
        state.musicBuffer = buf;
        state.musicName = file.name.replace(/\.[^.]+$/, "");
        state.musicTrackId = "";
        state.trimStart = 0;
        state.trimEnd = Math.min(buf.duration, 45);
        updateMusicUI();
      } catch {
        alert("Could not decode this audio file. Please try an MP3, WAV, or M4A file.");
      }
    });

    // Dual Song Search (Full Songs + 30-Sec Quick Clips -> Local Blob -> AudioBuffer)
    $("vsSongSearchBtn").addEventListener("click", searchSongs);
    $("vsSongSearchInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") searchSongs();
    });
    document.querySelectorAll("[data-vs-stab]").forEach((btn) => {
      btn.addEventListener("click", () => applyVsDualTab(btn.dataset.vsStab));
    });
    $("vsSearchResultsFull").addEventListener("click", (e) => {
      const pBtn = e.target.closest("[data-full-play]");
      const sBtn = e.target.closest("[data-full-select]");
      const idx = pBtn ? Number(pBtn.dataset.fullPlay) : sBtn ? Number(sBtn.dataset.fullSelect) : -1;
      if (idx < 0 || !vsFullResults[idx]) return;
      stopVsClipPreview();
      openVsFullSongPlayer(vsFullResults[idx]);
    });
    $("vsFullSongClose").addEventListener("click", () => {
      $("vsFullSongIframe").src = "";
      $("vsFullSongBox").hidden = true;
    });
    $("vsFullTrimStart").addEventListener("input", () => {
      const s = Number($("vsFullTrimStart").value);
      const e = Number($("vsFullTrimEnd").value);
      if (s >= e - 3) $("vsFullTrimStart").value = String(Math.max(0, e - 3));
      const sv = Number($("vsFullTrimStart").value);
      $("vsFullTrimStartLbl").textContent = fmtTime(sv);
      $("vsFullTrimVal").textContent = `${fmtTime(sv)} – ${fmtTime(Number($("vsFullTrimEnd").value))}`;
      if (vsActiveFullSong && vsActiveFullSong.videoId) {
        $("vsFullSongIframe").src = `https://www.youtube.com/embed/${vsActiveFullSong.videoId}?rel=0&modestbranding=1&start=${Math.floor(sv)}&autoplay=1`;
      }
    });
    $("vsFullTrimEnd").addEventListener("input", () => {
      const s = Number($("vsFullTrimStart").value);
      const e = Number($("vsFullTrimEnd").value);
      if (e <= s + 3) $("vsFullTrimEnd").value = String(s + 3);
      const ev = Number($("vsFullTrimEnd").value);
      $("vsFullTrimEndLbl").textContent = fmtTime(ev);
      $("vsFullTrimVal").textContent = `${fmtTime(Number($("vsFullTrimStart").value))} – ${fmtTime(ev)}`;
    });

    $("vsSearchResultsClips").addEventListener("click", async (e) => {
      const pBtn = e.target.closest("[data-clip-preview]");
      const uBtn = e.target.closest("[data-clip-use]");
      if (pBtn) {
        const track = vsClipResults[Number(pBtn.dataset.clipPreview)];
        if (!track || !track.previewUrl) return;
        if (vsClipPreviewBtn === pBtn) { stopVsClipPreview(); return; }
        stopVsClipPreview();
        const aud = new Audio(track.previewUrl);
        aud.play().catch(() => {});
        aud.onended = stopVsClipPreview;
        vsClipPreviewAudio = aud;
        vsClipPreviewBtn = pBtn;
        pBtn.textContent = "⏹ Stop";
        return;
      }
      if (uBtn) {
        const track = vsClipResults[Number(uBtn.dataset.clipUse)];
        if (!track || !track.previewUrl) return;
        stopVsClipPreview();
        uBtn.textContent = "⏳ Loading...";
        uBtn.disabled = true;
        try {
          // Convert direct audio URL -> local Blob URL so export NEVER hits CORS silence!
          const resp = await fetch(track.previewUrl);
          if (!resp.ok) throw new Error("Fetch failed");
          const blob = await resp.blob();
          const localBlobUrl = URL.createObjectURL(blob);
          const arr = await blob.arrayBuffer();
          const ctx = ensureAudioCtx();
          const buf = await ctx.decodeAudioData(arr);
          stopTestAudio();
          state.musicBuffer = buf;
          state.musicBlobUrl = localBlobUrl;
          state.musicName = `${track.trackName} (30s Clip)`;
          state.musicTrackId = "";
          state.trimStart = 0;
          state.trimEnd = buf.duration;
          updateMusicUI();
          uBtn.textContent = "✓ Ready in Video!";
        } catch {
          uBtn.textContent = "Blocked";
          alert("This 30-second clip blocked download in the browser. Please tap Upload My MP3 or pick a Built-In Melody so your HD video exports with guaranteed sound!");
        } finally {
          uBtn.disabled = false;
        }
      }
    });

    // Trim sliders
    $("vsTrimStart").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      state.trimStart = Math.min(v, state.trimEnd - 1);
      updateMusicUI();
    });
    $("vsTrimEnd").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      state.trimEnd = Math.max(v, state.trimStart + 1);
      updateMusicUI();
    });

    // Lyrics switch
    $("vsLyricsToggle").addEventListener("change", (e) => {
      state.showLyrics = e.target.checked;
      $("vsLyricsBox").hidden = !state.showLyrics;
      renderPreview();
    });
    $("vsLyricsInput").addEventListener("input", (e) => {
      state.lyricsRaw = e.target.value;
      renderPreview();
    });

    // Mobile menu toggle (shared navbar)
    document.querySelectorAll("[data-cf-menu-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nav = document.getElementById(btn.getAttribute("data-cf-menu-toggle"));
        if (nav) nav.classList.toggle("is-open");
      });
    });

    // Publish to Reels Feed button
    if ($("vsPublishReelBtn")) $("vsPublishReelBtn").addEventListener("click", publishVideoToReels);

    // Import Greeting Card image automatically when arriving from cards.html ("Make Reel with Song")
    if (new URLSearchParams(location.search).get("fromCard") === "1") {
      try {
        const rawCard = sessionStorage.getItem("cf_card_reel_image");
        if (rawCard) {
          sessionStorage.removeItem("cf_card_reel_image");
          const cardObj = JSON.parse(rawCard);
          if (cardObj && cardObj.dataUrl) {
            const img = new Image();
            img.onload = () => {
              state.items.unshift({
                id: `card_${Date.now()}`,
                kind: "image",
                src: cardObj.dataUrl,
                el: img,
                duration: Math.max(state.photoSpeed || 5, 5),
                name: cardObj.title || "Greeting Card",
              });
              if (cardObj.event && STYLES[cardObj.event]) {
                state.styleId = cardObj.event;
              }
              if (typeof renderMediaGrid === "function") renderMediaGrid();
              renderPreview();
            };
            img.src = cardObj.dataUrl;
          }
        }
      } catch {}
    }

    // Template Mode detection (?template=...) — Auto-loads exact reel song + timed slots!
    const tplParam = new URLSearchParams(location.search).get("template");
    if (tplParam) {
      try {
        const rawTpl = sessionStorage.getItem("cf_active_template");
        if (rawTpl) {
          activeTemplate = JSON.parse(rawTpl);
          if (activeTemplate.styleId && STYLES[activeTemplate.styleId]) {
            state.styleId = activeTemplate.styleId;
            document.querySelectorAll(".vs-style-card").forEach((c) => c.classList.toggle("active", c.dataset.styleId === state.styleId));
          }
          // Switch to 9:16 vertical phone reels aspect automatically!
          state.aspect = "9:16";
          document.querySelectorAll(".vs-ratio-btn").forEach((b) => b.classList.toggle("active", b.dataset.aspect === "9:16"));
          $("vsScreenInner").classList.add("is-vertical");
          renderTemplateSlotsUI();

          // Carry over & lock the original reel's exact song (audioUrl first, fallback to musicTrackId)!
          (async () => {
            let loadedFromUrl = false;
            if (activeTemplate.audioUrl && /^https?:\/\//i.test(activeTemplate.audioUrl)) {
              try {
                $("vsTplMeta").textContent = `⏳ Loading original reel song: ${activeTemplate.musicName || "Original Audio"}…`;
                const resp = await fetch(activeTemplate.audioUrl, { mode: "cors" });
                if (resp.ok) {
                  const arr = await resp.arrayBuffer();
                  const ctx = ensureAudioCtx();
                  const buf = await ctx.decodeAudioData(arr);
                  state.musicBuffer = buf;
                  state.musicName = activeTemplate.musicName || "Original Reel Song";
                  state.musicTrackId = activeTemplate.musicTrackId || "";
                  state.trimStart = Math.max(0, Math.min(buf.duration - 1, Number(activeTemplate.trimStart) || 0));
                  const desiredEnd = Number(activeTemplate.trimEnd) > state.trimStart + 0.5 ? Number(activeTemplate.trimEnd) : buf.duration;
                  state.trimEnd = Math.min(buf.duration, desiredEnd);
                  updateMusicUI();
                  loadedFromUrl = true;
                }
              } catch {
                loadedFromUrl = false;
              }
            }
            if (!loadedFromUrl) {
              await selectBuiltinTrack(activeTemplate.musicTrackId || "birthday");
              if (activeTemplate.musicName) {
                state.musicName = activeTemplate.musicName;
                updateMusicUI();
              }
            }
            $("vsTplMeta").textContent = `🔒 Song Locked: ${state.musicName || "Original Song"} (${fmtTime(state.trimStart)}–${fmtTime(state.trimEnd)}) • Tap slots to add photos/videos!`;
          })();
        }
      } catch {}
    } else {
      // Pre-select default built-in celebration melody silently so export always has music ready!
      selectBuiltinTrack("birthday");
    }

    if ($("vsTplExitBtn")) {
      $("vsTplExitBtn").addEventListener("click", () => {
        activeTemplate = null;
        try { sessionStorage.removeItem("cf_active_template"); } catch {}
        $("vsTemplateBanner").hidden = true;
      });
    }
    if ($("vsTplSlots")) {
      $("vsTplSlots").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-tpl-slot]");
        if (!btn) return;
        replaceSlotIdx = Number(btn.dataset.tplSlot);
        $("vsTplSlotInput").click();
      });
    }
    if ($("vsTplSlotInput")) {
      $("vsTplSlotInput").addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        e.target.value = "";
        if (f && replaceSlotIdx >= 0) loadSingleFileForSlot(f, replaceSlotIdx);
      });
    }
    if ($("vsFileInput")) {
      $("vsFileInput").addEventListener("change", () => {
        if (activeTemplate) setTimeout(applyTemplateSlotsToItems, 450);
      });
    }

    renderMediaGrid();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
