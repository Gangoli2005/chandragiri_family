/**
 * Chandragiri Family — 40 Built-In Animated Photo-to-Video Reels Templates
 * Categories: Birthday (10), Wedding & Anniversary (10), Telugu Festivals (10), Memories & Beat-Sync (10)
 * Rich canvas animations: Ken Burns Zoom In, Zoom Out Reveal, Pan Left/Right/Diagonal,
 * Beat-Drop Pulse Zoom, Spin/Tilt Sway, Split-Screen Collage, Polaroid/Gold Frame Drop-In,
 * Cross-Dissolve / White Flash / Push Transitions, and live Particle Overlays!
 */
(function () {
  "use strict";

  const TEMPLATES_40 = [
    // ==================== CATEGORY A: TRENDING BEAT-SYNC & DYNAMIC MOTION (1–10) ====================
    { id: "tr-01", name: "Beat-Drop Velocity Punch", cat: "memories", emoji: "⚡", slots: 6, duration: 15, motion: "beat-punch", transition: "white-flash", particle: "none", filter: "contrast(1.2) saturate(1.26)", defaultTrack: "festival", grad: "linear-gradient(135deg,#0f172a,#ef4444)" },
    { id: "tr-02", name: "3D Cube Spin Transition", cat: "memories", emoji: "🧊", slots: 6, duration: 18, motion: "cube-spin", transition: "white-flash", particle: "sparkles", filter: "contrast(1.12) saturate(1.2)", defaultTrack: "festival", grad: "linear-gradient(135deg,#1e1b4b,#38bdf8)" },
    { id: "tr-03", name: "Elastic Bounce Zoom-Out", cat: "memories", emoji: "🎯", slots: 5, duration: 15, motion: "elastic-out", transition: "cross-dissolve", particle: "none", filter: "contrast(1.14) saturate(1.18)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#312e81,#ec4899)" },
    { id: "tr-04", name: "Whip-Pan Motion Blur", cat: "memories", emoji: "💨", slots: 6, duration: 16, motion: "whip-pan", transition: "push-left", particle: "none", filter: "contrast(1.16) saturate(1.24)", defaultTrack: "festival", grad: "linear-gradient(135deg,#0f4c5c,#f97316)" },
    { id: "tr-05", name: "Rhythmic Pendulum Tilt", cat: "memories", emoji: "🕰️", slots: 5, duration: 18, motion: "pendulum-tilt", transition: "cross-dissolve", particle: "sparkles", filter: "brightness(1.06) saturate(1.18)", defaultTrack: "memories", grad: "linear-gradient(135deg,#334155,#f59e0b)" },
    { id: "tr-06", name: "Glitch & RGB Split Flash", cat: "memories", emoji: "📺", slots: 8, duration: 14, motion: "rgb-glitch", transition: "white-flash", particle: "none", filter: "contrast(1.28) saturate(1.35)", defaultTrack: "festival", grad: "linear-gradient(135deg,#020617,#e11d48)" },
    { id: "tr-07", name: "Spiral Vortex Zoom", cat: "memories", emoji: "🌀", slots: 6, duration: 18, motion: "spiral-zoom", transition: "white-flash", particle: "sparkles", filter: "contrast(1.14) saturate(1.25)", defaultTrack: "festival", grad: "linear-gradient(135deg,#4c1d95,#06b6d4)" },
    { id: "tr-08", name: "Split-Screen Dual Slide", cat: "memories", emoji: "◫", slots: 6, duration: 18, motion: "split-dual", transition: "push-up", particle: "none", filter: "contrast(1.1) saturate(1.2)", defaultTrack: "memories", grad: "linear-gradient(135deg,#065f46,#eab308)" },
    { id: "tr-09", name: "Heartbeat Double-Pulse", cat: "memories", emoji: "💓", slots: 5, duration: 15, motion: "heartbeat", transition: "cross-dissolve", particle: "hearts", filter: "brightness(1.06) saturate(1.22)", defaultTrack: "memories", grad: "linear-gradient(135deg,#881337,#fb7185)" },
    { id: "tr-10", name: "Film Strip Reel Scroll", cat: "memories", emoji: "🎞️", slots: 6, duration: 20, motion: "film-strip", transition: "push-down", particle: "none", filter: "sepia(0.28) contrast(1.15)", defaultTrack: "memories", grad: "linear-gradient(135deg,#292524,#d97706)" },

    // ==================== CATEGORY B: BIRTHDAY & MILESTONE CELEBRATIONS (11–20) ====================
    { id: "bd-11", name: "Golden Confetti Ken Burns", cat: "birthday", emoji: "🎂", slots: 5, duration: 18, motion: "kenburns-in", transition: "cross-dissolve", particle: "confetti", filter: "saturate(1.22) brightness(1.06)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#9d174d,#d97706)" },
    { id: "bd-12", name: "3D Polaroid Drop-In", cat: "birthday", emoji: "📷", slots: 5, duration: 20, motion: "polaroid", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.12) brightness(1.06)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#b45309,#f43f5e)" },
    { id: "bd-13", name: "Neon Glow Frame Pulse", cat: "birthday", emoji: "💜", slots: 6, duration: 18, motion: "neon-pulse", transition: "white-flash", particle: "sparkles", filter: "contrast(1.15) saturate(1.3)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#581c87,#ec4899)" },
    { id: "bd-14", name: "Balloon Rise Reveal", cat: "birthday", emoji: "🎈", slots: 5, duration: 18, motion: "balloon-rise", transition: "push-up", particle: "balloons", filter: "brightness(1.08) saturate(1.22)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#2563eb,#f472b6)" },
    { id: "bd-15", name: "Spotlight Iris Wipe", cat: "birthday", emoji: "🔦", slots: 5, duration: 18, motion: "iris-wipe", transition: "cross-dissolve", particle: "sparkles", filter: "contrast(1.14) saturate(1.2)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#0f172a,#f59e0b)" },
    { id: "bd-16", name: "Scrapbook Page Flip", cat: "birthday", emoji: "📖", slots: 6, duration: 20, motion: "page-flip", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.16) brightness(1.05)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#78350f,#fb7185)" },
    { id: "bd-17", name: "Sparkler Bokeh Zoom", cat: "birthday", emoji: "✨", slots: 5, duration: 18, motion: "pan-diag", transition: "cross-dissolve", particle: "sparkles", filter: "brightness(1.08) saturate(1.25)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#451a03,#fbbf24)" },
    { id: "bd-18", name: "Collage Grid Pop-In", cat: "birthday", emoji: "🧩", slots: 4, duration: 16, motion: "collage-2x2", transition: "white-flash", particle: "confetti", filter: "saturate(1.24)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#0891b2,#f59e0b)" },
    { id: "bd-19", name: "Starburst Flash Cut", cat: "birthday", emoji: "🌟", slots: 6, duration: 16, motion: "starburst", transition: "white-flash", particle: "sparkles", filter: "contrast(1.15) saturate(1.28)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#be123c,#eab308)" },
    { id: "bd-20", name: "Velvet Curtain Reveal", cat: "birthday", emoji: "🎭", slots: 5, duration: 20, motion: "velvet-curtain", transition: "cross-dissolve", particle: "sparkles", filter: "contrast(1.1) saturate(1.2)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#5c162e,#d4962a)" },

    // ==================== CATEGORY C: WEDDING & ANNIVERSARY ROMANCE (21–30) ====================
    { id: "wd-21", name: "Rose Petal Drift Dissolve", cat: "wedding", emoji: "🌹", slots: 6, duration: 22, motion: "kenburns-in", transition: "cross-dissolve", particle: "petals", filter: "brightness(1.06) saturate(1.22)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#881337,#e11d48)" },
    { id: "wd-22", name: "Golden Ring Light Leak", cat: "wedding", emoji: "💍", slots: 5, duration: 20, motion: "light-leak", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.22) saturate(1.26)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#7c2d12,#f59e0b)" },
    { id: "wd-23", name: "Floating Heart Bokeh", cat: "wedding", emoji: "💕", slots: 5, duration: 20, motion: "pan-diag", transition: "cross-dissolve", particle: "hearts", filter: "brightness(1.08) saturate(1.2)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#9d174d,#fb7185)" },
    { id: "wd-24", name: "Royal Arch Frame Zoom", cat: "wedding", emoji: "👑", slots: 5, duration: 20, motion: "royal-arch", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.18) contrast(1.08)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#5c162e,#d4962a)" },
    { id: "wd-25", name: "Silk Ribbon Wave Wipe", cat: "wedding", emoji: "🎀", slots: 6, duration: 22, motion: "silk-wave", transition: "push-left", particle: "petals", filter: "sepia(0.15) brightness(1.06)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#9a3412,#f9a8d4)" },
    { id: "wd-26", name: "Mirror Reflection Duo", cat: "wedding", emoji: "🪞", slots: 5, duration: 20, motion: "mirror-duo", transition: "cross-dissolve", particle: "sparkles", filter: "contrast(1.08) saturate(1.18)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#1e3a5f,#d97706)" },
    { id: "wd-27", name: "Vintage Sepia-to-Color", cat: "wedding", emoji: "🕊️", slots: 5, duration: 22, motion: "sepia-bloom", transition: "cross-dissolve", particle: "sparkles", filter: "contrast(1.06)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#44403c,#d4962a)" },
    { id: "wd-28", name: "Side-by-Side Couple Merge", cat: "wedding", emoji: "💑", slots: 6, duration: 20, motion: "couple-merge", transition: "white-flash", particle: "hearts", filter: "brightness(1.06) saturate(1.2)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#be185d,#b45309)" },
    { id: "wd-29", name: "Candlelight Warmth Shimmer", cat: "wedding", emoji: "🕯️", slots: 5, duration: 20, motion: "candle-glow", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.24) brightness(1.07)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#78350f,#fbbf24)" },
    { id: "wd-30", name: "Floral Wreath Zoom-Out", cat: "wedding", emoji: "💐", slots: 5, duration: 20, motion: "floral-wreath", transition: "cross-dissolve", particle: "petals", filter: "brightness(1.06) saturate(1.24)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#065f46,#f472b6)" },

    // ==================== CATEGORY D: TELUGU FESTIVALS & FAMILY HERITAGE (31–40) ====================
    { id: "fs-31", name: "Marigold Garland Shower", cat: "festival", emoji: "🌼", slots: 6, duration: 20, motion: "kenburns-in", transition: "push-up", particle: "marigold", filter: "saturate(1.36) brightness(1.05)", defaultTrack: "festival", grad: "linear-gradient(135deg,#c2410c,#f59e0b)" },
    { id: "fs-32", name: "Glowing Diya Light Sweep", cat: "festival", emoji: "🪔", slots: 5, duration: 18, motion: "diya-sweep", transition: "cross-dissolve", particle: "sparkles", filter: "contrast(1.14) saturate(1.3)", defaultTrack: "festival", grad: "linear-gradient(135deg,#451a03,#ea580c)" },
    { id: "fs-33", name: "Temple Gold Mandala Spin", cat: "festival", emoji: "🪷", slots: 5, duration: 22, motion: "mandala-spin", transition: "cross-dissolve", particle: "marigold", filter: "sepia(0.2) saturate(1.26)", defaultTrack: "carnatic", grad: "linear-gradient(135deg,#7c2d12,#d4962a)" },
    { id: "fs-34", name: "Sankranti Kite & Sky Glide", cat: "festival", emoji: "🪁", slots: 6, duration: 20, motion: "pan-diag", transition: "push-up", particle: "kites", filter: "saturate(1.32) brightness(1.08)", defaultTrack: "festival", grad: "linear-gradient(135deg,#0284c7,#f59e0b)" },
    { id: "fs-35", name: "Royal Ivory Editorial", cat: "festival", emoji: "📜", slots: 5, duration: 20, motion: "ivory-editorial", transition: "push-left", particle: "sparkles", filter: "sepia(0.14) contrast(1.08)", defaultTrack: "carnatic", grad: "linear-gradient(135deg,#5c162e,#ead0a2)" },
    { id: "fs-36", name: "3-Generation Stack Panels", cat: "festival", emoji: "👨‍👩‍👧‍👦", slots: 6, duration: 22, motion: "stack-3panel", transition: "push-down", particle: "sparkles", filter: "saturate(1.18) brightness(1.05)", defaultTrack: "memories", grad: "linear-gradient(135deg,#0f4c5c,#d97706)" },
    { id: "fs-37", name: "Sunrise Golden Hour Pan", cat: "festival", emoji: "🌅", slots: 5, duration: 20, motion: "golden-hour", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.22) saturate(1.28)", defaultTrack: "carnatic", grad: "linear-gradient(135deg,#9a3412,#fde047)" },
    { id: "fs-38", name: "Traditional Toran Reveal", cat: "festival", emoji: "🌿", slots: 5, duration: 20, motion: "toran-reveal", transition: "cross-dissolve", particle: "marigold", filter: "saturate(1.3) brightness(1.06)", defaultTrack: "festival", grad: "linear-gradient(135deg,#15803d,#f59e0b)" },
    { id: "fs-39", name: "Fireworks Celebration Burst", cat: "festival", emoji: "🎆", slots: 6, duration: 18, motion: "beat-punch", transition: "white-flash", particle: "fireworks", filter: "contrast(1.18) saturate(1.34)", defaultTrack: "festival", grad: "linear-gradient(135deg,#0f172a,#d97706)" },
    { id: "fs-40", name: "Grand Finale Mosaic Zoom", cat: "festival", emoji: "🖼️", slots: 6, duration: 20, motion: "mosaic-zoom", transition: "white-flash", particle: "sparkles", filter: "contrast(1.12) saturate(1.22)", defaultTrack: "festival", grad: "linear-gradient(135deg,#3b0764,#f59e0b)" },
  ];
  const TEMPLATES = TEMPLATES_40;

  const MOTION_LABELS = {
    "beat-punch": "Velocity Beat Punch",
    "cube-spin": "3D Cube Spin",
    "elastic-out": "Elastic Zoom-Out",
    "whip-pan": "Whip-Pan Blur",
    "pendulum-tilt": "Pendulum Tilt",
    "rgb-glitch": "RGB Glitch Flash",
    "spiral-zoom": "Spiral Vortex Zoom",
    "split-dual": "Dual Split Slide",
    "heartbeat": "Heartbeat Pulse",
    "film-strip": "Film Strip Scroll",
    "kenburns-in": "Ken Burns Zoom",
    "polaroid": "3D Polaroid Drop",
    "neon-pulse": "Neon Glow Pulse",
    "balloon-rise": "Balloon Rise",
    "iris-wipe": "Spotlight Iris",
    "page-flip": "Scrapbook Page Flip",
    "pan-diag": "Sparkler Bokeh Pan",
    "collage-2x2": "2×2 Collage Pop",
    "starburst": "Starburst Flash",
    "velvet-curtain": "Velvet Curtain",
    "light-leak": "Golden Light Leak",
    "royal-arch": "Royal Arch Frame",
    "silk-wave": "Silk Wave Wipe",
    "mirror-duo": "Mirror Reflection",
    "sepia-bloom": "Sepia-to-Color",
    "couple-merge": "Couple Merge",
    "candle-glow": "Candlelight Glow",
    "floral-wreath": "Floral Wreath",
    "diya-sweep": "Diya Light Sweep",
    "mandala-spin": "Gold Mandala Spin",
    "ivory-editorial": "Ivory Editorial",
    "stack-3panel": "3-Panel Stack",
    "golden-hour": "Golden Hour Pan",
    "toran-reveal": "Toran Frame Reveal",
    "mosaic-zoom": "Mosaic Finale",
  };

  const SYNTH_MELODIES = {
    birthday: [261.6, 261.6, 293.7, 261.6, 349.2, 329.6, 261.6, 261.6, 293.7, 261.6, 392.0, 349.2],
    wedding: [293.7, 329.6, 369.9, 440.0, 392.0, 369.9, 329.6, 293.7, 329.6, 369.9, 329.6, 293.7],
    festival: [261.6, 329.6, 392.0, 523.3, 440.0, 392.0, 329.6, 392.0, 349.2, 329.6, 293.7, 261.6],
    memories: [261.6, 293.7, 329.6, 392.0, 329.6, 293.7, 246.9, 261.6, 329.6, 349.2, 329.6, 261.6],
    carnatic: [261.6, 293.7, 329.6, 349.2, 392.0, 440.0, 493.9, 523.3, 440.0, 392.0, 349.2, 329.6],
  };

  const PARTICLES = Array.from({ length: 30 }, (_, i) => ({
    x: ((i * 67) % 100) / 100,
    y: ((i * 39) % 100) / 100,
    r: 5 + (i % 5) * 3,
    spd: 0.06 + (i % 4) * 0.03,
    phase: i * 0.7,
    hue: (i * 47) % 360,
  }));

  const $ = (id) => document.getElementById(id);

  const state = {
    cat: "all",
    activeTpl: null,
    photos: [], // fixed-length array (tpl.slots) of photo entries or null
    replaceSlotIdx: -1,
    frameSlotIdx: -1,
    dragSrcIdx: -1,
    trackId: "festival",
    customAudioUrl: "",
    customAudioName: "",
    trimStart: 0,
    trimEnd: 0,
    playing: false,
    rafId: null,
    startMs: 0,
    elapsed: 0,
    // Audio playback
    audioCtx: null,
    audioDest: null,
    audioEl: null,
    synthTimer: null,
    synthStep: 0,
    onPostReel: null,
  };

  function makePhotoEntry(img, url, isSample = false) {
    return { img, url, isSample: Boolean(isSample), offsetX: 0, offsetY: 0, zoom: 1, fitMode: false };
  }

  function activePhotos() {
    return state.photos.filter((p) => p && p.img);
  }

  function ensureSlotLength(len) {
    const out = new Array(len).fill(null);
    for (let i = 0; i < Math.min(len, state.photos.length); i++) out[i] = state.photos[i] || null;
    state.photos = out;
  }

  function hasSlotGaps() {
    let seenEmpty = false;
    for (const p of state.photos) {
      if (!p) seenEmpty = true;
      else if (seenEmpty) return true;
    }
    return false;
  }

  function hasCustomFrame(p) {
    return Boolean(p && (p.fitMode || Math.abs(p.offsetX || 0) > 0 || Math.abs(p.offsetY || 0) > 0 || (p.zoom || 1) > 1.01));
  }

  function flashStatus(msg) {
    const st = $("rtStatus");
    if (!st) return;
    st.textContent = msg;
    st.hidden = false;
  }

  function refreshLivePreview() {
    if (!state.activeTpl) return;
    const filled = activePhotos();
    if (!filled.length) {
      stopPreview();
      state.elapsed = 0;
      renderFrameAt(0);
    } else if (state.playing) {
      renderFrameAt(state.elapsed);
    } else {
      renderFrameAt(state.elapsed);
    }
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  const SAMPLE_PHOTOS = [
    "/assets/cover-all-together.jpg",
    "/assets/hero-banner.jpg",
    "/assets/cover-radha-balaji.jpg",
    "/assets/cards/bday-1-royal-blue-gold.jpg",
    "/assets/cover-kalyani-seenu.jpg",
    "/assets/cards/bday-2-rose-pink-gold.jpg",
    "/assets/cover-venky-kalavathi.jpg",
    "/assets/cards/card-festival.jpg",
    "/assets/cover-nandini-anandh.jpg",
    "/assets/cards/bday-3-emerald-gold.jpg",
    "/assets/cover-kumari-ashok.jpg",
    "/assets/cards/card-anniversary.jpg",
    "/assets/cover-kanaka-subramanyam.jpg",
    "/assets/cards/bday-4-purple-lavender.jpg",
    "/assets/family-founders.jpg",
    "/assets/cards/bday-5-marigold-festive.jpg",
    "/assets/cards/card-birthday.jpg",
    "/assets/cards/card-welcome.jpg",
  ];

  let previewObs = null;

  function renderGallery() {
    const grid = $("rtGrid");
    if (!grid) return;
    if (previewObs) { previewObs.disconnect(); previewObs = null; }
    const list = state.cat === "all" ? TEMPLATES : TEMPLATES.filter((t) => t.cat === state.cat);
    grid.innerHTML = list.map((t, idx) => {
      const p1 = SAMPLE_PHOTOS[idx % SAMPLE_PHOTOS.length];
      const p2 = SAMPLE_PHOTOS[(idx + 2) % SAMPLE_PHOTOS.length];
      const motionCls = `rt-mot-${t.motion || "zoom-in"}`;
      const particleMap = {
        confetti: "🎉",
        petals: "🌸",
        sparkles: "✨",
        marigold: "🌼",
        hearts: "❤️",
        balloons: "🎈",
        kites: "🪁",
        fireworks: "🎆",
      };
      const particleSym = particleMap[t.particle] || "";
      return `
      <article class="rt-card" data-rt-open="${t.id}">
        <div class="rt-thumb rt-thumb--live ${motionCls}">
          <div class="rt-thumb-bg" style="background:${t.grad};"></div>
          <img class="rt-live-img rt-live-img--a" src="${p1}" alt="" loading="lazy" style="filter:${t.filter || "none"};" />
          <img class="rt-live-img rt-live-img--b" src="${p2}" alt="" loading="lazy" style="filter:${t.filter || "none"};" />
          ${t.transition === "white-flash" ? `<span class="rt-live-flash" aria-hidden="true"></span>` : ""}
          ${particleSym ? `<span class="rt-live-pt rt-live-pt--1" aria-hidden="true">${particleSym}</span><span class="rt-live-pt rt-live-pt--2" aria-hidden="true">${particleSym}</span><span class="rt-live-pt rt-live-pt--3" aria-hidden="true">${particleSym}</span>` : ""}
          <span class="rt-preview-pill">▶ Preview</span>
          <span class="rt-thumb-motion">${MOTION_LABELS[t.motion] || t.motion}</span>
        </div>
        <div class="rt-card-body">
          <strong>${t.emoji} ${esc(t.name)}</strong>
          <small>${t.slots} Photos • ${t.duration}s</small>
          <button type="button" class="rt-use-btn" data-rt-open="${t.id}">Use Template</button>
        </div>
      </article>`;
    }).join("");

    // Viewport-aware throttling: animate only visible cards for silky 60fps scrolling!
    if ("IntersectionObserver" in window) {
      previewObs = new IntersectionObserver((entries) => {
        entries.forEach((en) => en.target.classList.toggle("is-inview", en.isIntersecting));
      }, { rootMargin: "80px 0px", threshold: 0.1 });
      grid.querySelectorAll(".rt-thumb--live").forEach((el) => previewObs.observe(el));
    } else {
      grid.querySelectorAll(".rt-thumb--live").forEach((el) => el.classList.add("is-inview"));
    }
  }

  function renderSlots() {
    const row = $("rtSlotsRow");
    const lbl = $("rtSlotCountLbl");
    const compactBtn = $("rtCompactSlotsBtn");
    if (!row || !state.activeTpl) return;
    const need = state.activeTpl.slots;
    ensureSlotLength(need);
    const filledCount = activePhotos().length;
    if (lbl) lbl.textContent = `Selected ${filledCount} / ${need} Photos`;
    if (compactBtn) compactBtn.hidden = !hasSlotGaps();

    const boxes = [];
    for (let i = 0; i < need; i++) {
      const p = state.photos[i];
      if (p && p.url) {
        const ox = Math.max(-50, Math.min(50, Number(p.offsetX) || 0));
        const oy = Math.max(-50, Math.min(50, Number(p.offsetY) || 0));
        const z = Math.max(1, Math.min(2, Number(p.zoom) || 1));
        const framed = hasCustomFrame(p);
        const bgHtml = p.fitMode ? `<img class="rt-slot-blur-bg" src="${p.url}" alt="" aria-hidden="true" />` : "";
        const imgStyle = p.fitMode
          ? `object-fit:contain;transform:translate(${(ox * 0.4).toFixed(1)}%,${(oy * 0.4).toFixed(1)}%) scale(${z.toFixed(2)});`
          : `object-fit:cover;object-position:${(50 + ox).toFixed(1)}% ${(50 + oy).toFixed(1)}%;transform:scale(${z.toFixed(2)});`;
        boxes.push(`
          <div class="rt-slot-box is-filled" data-slot-idx="${i}" draggable="true">
            <div class="rt-slot-thumb" data-rt-drag-handle="${i}">
              ${bgHtml}
              <img class="rt-slot-main-img" src="${p.url}" alt="Slot ${i + 1}" style="${imgStyle}" draggable="false" />
              <span class="rt-slot-num">${i + 1}</span>
              ${framed ? `<span class="rt-slot-framed-dot" title="Custom framing applied">●</span>` : ""}
              <button type="button" class="rt-slot-del" data-rt-remove="${i}" aria-label="Remove photo from slot ${i + 1}" title="Remove photo">✕</button>
            </div>
            <div class="rt-slot-actions">
              <button type="button" class="rt-slot-act" data-rt-swap="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="Move slot ${i + 1} left" title="Move earlier">◀</button>
              <button type="button" class="rt-slot-act rt-slot-act--frame${framed ? " is-active" : ""}" data-rt-frame="${i}" aria-label="Adjust framing for slot ${i + 1}" title="Adjust position & zoom">✥</button>
              <button type="button" class="rt-slot-act" data-rt-swap="${i}" data-dir="1" ${i === need - 1 ? "disabled" : ""} aria-label="Move slot ${i + 1} right" title="Move later">▶</button>
            </div>
          </div>`);
      } else {
        boxes.push(`
          <button type="button" class="rt-slot-box rt-slot-empty" data-slot-idx="${i}" data-rt-add-slot="${i}" aria-label="Add photo to slot ${i + 1}">
            <span class="rt-slot-num rt-slot-num--empty">${i + 1}</span>
            <span class="rt-slot-plus">＋</span>
            <small>Add Photo</small>
          </button>`);
      }
    }
    row.innerHTML = boxes.join("");
  }

  function swapSlots(idxA, idxB) {
    if (!state.activeTpl) return;
    if (idxA < 0 || idxB < 0 || idxA >= state.photos.length || idxB >= state.photos.length || idxA === idxB) return;
    const tmp = state.photos[idxA];
    state.photos[idxA] = state.photos[idxB];
    state.photos[idxB] = tmp;
    renderSlots();
    refreshLivePreview();
    flashStatus(`⇄ Swapped Slot ${idxA + 1} ↔ Slot ${idxB + 1} — preview updated!`);
  }

  function moveSlotTo(fromIdx, toIdx) {
    if (!state.activeTpl) return;
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= state.photos.length || toIdx >= state.photos.length || fromIdx === toIdx) return;
    const item = state.photos[fromIdx];
    if (!item) return;
    // Swap positions cleanly so both filled and empty target slots behave intuitively
    state.photos[fromIdx] = state.photos[toIdx];
    state.photos[toIdx] = item;
    renderSlots();
    refreshLivePreview();
    flashStatus(`↕ Moved Slot ${fromIdx + 1} → Slot ${toIdx + 1} — preview updated!`);
  }

  function removeSlot(idx) {
    if (!state.activeTpl || idx < 0 || idx >= state.photos.length) return;
    const old = state.photos[idx];
    if (!old) return;
    if (old.url && old.url.startsWith("blob:")) {
      try { URL.revokeObjectURL(old.url); } catch {}
    }
    state.photos[idx] = null;
    if (state.frameSlotIdx === idx) closeFrameModal();
    renderSlots();
    refreshLivePreview();
    const rem = activePhotos().length;
    flashStatus(rem ? `🗑️ Removed photo from Slot ${idx + 1}. Tap it to add another or press Shift Gaps.` : "🗑️ All slots cleared. Tap '+ Add Photos' to add your photos.");
  }

  function compactSlots() {
    if (!state.activeTpl) return;
    const filled = activePhotos();
    const need = state.activeTpl.slots;
    state.photos = new Array(need).fill(null);
    filled.forEach((p, i) => { if (i < need) state.photos[i] = p; });
    renderSlots();
    refreshLivePreview();
    flashStatus("✅ Shifted remaining photos to close empty gaps!");
  }

  /* ==================== Canvas Rendering Engine (Framing + Motions + Transitions + Particles) ==================== */
  function drawCoverImg(ctx, img, dx, dy, dw, dh, zoom, panX, panY, frame) {
    if (!img || !img.naturalWidth) return;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const ox = frame ? Math.max(-50, Math.min(50, Number(frame.offsetX) || 0)) : 0;
    const oy = frame ? Math.max(-50, Math.min(50, Number(frame.offsetY) || 0)) : 0;
    const fz = frame ? Math.max(1, Math.min(2, Number(frame.zoom) || 1)) : 1;
    const fitMode = Boolean(frame && frame.fitMode);

    if (fitMode) {
      // Blurred full-bleed background + crisp centered uncropped foreground photo
      ctx.save();
      ctx.beginPath();
      ctx.rect(dx, dy, dw, dh);
      ctx.clip();
      const prevFilter = ctx.filter || "none";
      ctx.filter = prevFilter === "none" ? "blur(22px) brightness(0.58)" : `${prevFilter} blur(22px) brightness(0.58)`;
      const irBg = iw / ih, drBg = dw / dh;
      let bwBg = iw, bhBg = ih;
      if (irBg > drBg) bwBg = ih * drBg;
      else bhBg = iw / drBg;
      ctx.drawImage(img, (iw - bwBg) / 2, (ih - bhBg) / 2, bwBg, bhBg, dx - 16, dy - 16, dw + 32, dh + 32);
      ctx.filter = prevFilter;

      // Foreground contain fit scaled by user zoom and gentle motion zoom
      const animScale = Math.min(1.18, Math.max(0.95, 1 + (zoom - 1) * 0.25));
      const scale = Math.min(dw / iw, dh / ih) * fz * animScale;
      const rw = iw * scale, rh = ih * scale;
      const shiftX = (ox / 50) * (dw * 0.22) + panX * (dw * 0.02);
      const shiftY = (oy / 50) * (dh * 0.22) + panY * (dh * 0.02);
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 24;
      ctx.drawImage(img, dx + (dw - rw) / 2 + shiftX, dy + (dh - rh) / 2 + shiftY, rw, rh);
      ctx.restore();
      return;
    }

    const totalZoom = Math.max(1, zoom * fz);
    const ir = iw / ih, dr = dw / dh;
    let bw = iw, bh = ih;
    if (ir > dr) bw = ih * dr;
    else bh = iw / dr;
    const sw = bw / totalZoom, sh = bh / totalZoom;
    const maxOX = (iw - sw) / 2, maxOY = (ih - sh) / 2;
    const userBiasX = ox / 50; // -1..+1
    const userBiasY = oy / 50; // -1..+1
    // When user customizes position, prioritize user bias with subtle animation pan
    const biasX = Math.max(-1, Math.min(1, userBiasX + panX * (Math.abs(ox) > 0 ? 0.3 : 1)));
    const biasY = Math.max(-1, Math.min(1, userBiasY + panY * (Math.abs(oy) > 0 ? 0.3 : 1)));
    const sx = Math.max(0, Math.min(iw - sw, maxOX + biasX * maxOX));
    const sy = Math.max(0, Math.min(ih - sh, maxOY + biasY * maxOY));
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function drawSlide(ctx, img, nextImg, tpl, cw, ch, localP, globalT, curPhoto, nextPhoto) {
    ctx.save();
    ctx.filter = tpl.filter && tpl.filter !== "none" ? tpl.filter : "none";
    const m = tpl.motion;
    const filled = activePhotos();
    const f0 = curPhoto || null;
    const f1 = nextPhoto || null;

    if (!img) {
      const g = ctx.createLinearGradient(0, 0, cw, ch);
      g.addColorStop(0, "#0f4c5c"); g.addColorStop(1, "#d97706");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "700 42px Poppins, sans-serif";
      ctx.fillText(tpl.emoji + " " + tpl.name, cw / 2, ch / 2 - 20);
      ctx.font = "600 28px Poppins, sans-serif";
      ctx.fillStyle = "#fde68a";
      ctx.fillText(`Tap "+ Add Photos" (${tpl.slots} slots)`, cw / 2, ch / 2 + 34);
      ctx.restore();
      return;
    }

    if (m === "polaroid") {
      ctx.save();
      ctx.filter = "blur(20px) brightness(0.5)";
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.15, 0, 0, null);
      ctx.restore();
      const drop = Math.min(1, localP * 4);
      const scale = 0.85 + 0.15 * drop;
      const rot = (1 - drop) * -0.14 + Math.sin(globalT * 1.4) * 0.025;
      ctx.save();
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate(rot);
      ctx.scale(scale, scale);
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 32;
      ctx.fillStyle = "#fffdf9";
      ctx.fillRect(-cw * 0.42, -ch * 0.36, cw * 0.84, ch * 0.72);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 4;
      ctx.strokeRect(-cw * 0.42, -ch * 0.36, cw * 0.84, ch * 0.72);
      drawCoverImg(ctx, img, -cw * 0.39, -ch * 0.33, cw * 0.78, ch * 0.58, 1.05 + localP * 0.08, 0, 0, f0);
      ctx.fillStyle = "#7c2d12";
      ctx.font = "700 28px Poppins, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(tpl.name, 0, ch * 0.31);
      ctx.restore();
    } else if (m === "split-dual" && nextImg) {
      const slide = Math.min(1, localP * 2.5);
      drawCoverImg(ctx, img, (1 - slide) * -cw * 0.4, 0, cw, ch / 2 - 4, 1.1, 0, 0, f0);
      drawCoverImg(ctx, nextImg, (1 - slide) * cw * 0.4, ch / 2 + 4, cw, ch / 2 - 4, 1.1, 0, 0, f1);
      ctx.fillStyle = "#fde68a"; ctx.fillRect(0, ch / 2 - 4, cw, 8);
    } else if (m === "cube-spin" || m === "page-flip") {
      const angle = Math.min(Math.PI, Math.max(0, (localP - 0.6) / 0.4) * Math.PI);
      const sx = Math.max(0.08, Math.abs(Math.cos(angle)));
      const useNext = angle > Math.PI / 2 && nextImg;
      ctx.translate(cw / 2, ch / 2); ctx.scale(sx, 1);
      drawCoverImg(ctx, useNext ? nextImg : img, -cw / 2, -ch / 2, cw, ch, 1.08, 0, 0, useNext ? f1 : f0);
    } else if (m === "iris-wipe") {
      drawCoverImg(ctx, nextImg || img, 0, 0, cw, ch, 1.08, 0, 0, f1 || f0);
      ctx.save(); ctx.beginPath(); ctx.arc(cw / 2, ch / 2, Math.hypot(cw, ch) * 0.55 * Math.min(1, localP * 1.4), 0, Math.PI * 2); ctx.clip();
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.06 + localP * 0.12, 0, 0, f0); ctx.restore();
    } else if (m === "film-strip") {
      const offY = -ch * 0.15 + localP * ch * 0.3;
      ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, cw, ch);
      drawCoverImg(ctx, img, 56, offY + 40, cw - 112, ch * 0.48, 1.06, 0, 0, f0);
      drawCoverImg(ctx, nextImg || img, 56, offY + ch * 0.54, cw - 112, ch * 0.48, 1.06, 0, 0, f1 || f0);
      ctx.fillStyle = "#f59e0b";
      for (let y = 16; y < ch; y += 54) { ctx.fillRect(14, y, 24, 30); ctx.fillRect(cw - 38, y, 24, 30); }
    } else if (m === "mirror-duo") {
      drawCoverImg(ctx, img, 0, 0, cw, ch * 0.55, 1.08 + localP * 0.08, -0.2 + localP * 0.4, 0, f0);
      ctx.save(); ctx.translate(0, ch); ctx.scale(1, -0.82); ctx.globalAlpha = 0.6;
      drawCoverImg(ctx, img, 0, 0, cw, ch * 0.55, 1.08 + localP * 0.08, -0.2 + localP * 0.4, 0, f0); ctx.restore();
    } else if (m === "royal-arch" || m === "toran-reveal" || m === "floral-wreath") {
      ctx.fillStyle = "#2b0d1b"; ctx.fillRect(0, 0, cw, ch);
      ctx.save(); ctx.beginPath(); ctx.arc(cw / 2, ch * 0.34, cw * 0.38, Math.PI, 0); ctx.lineTo(cw * 0.88, ch * 0.84); ctx.lineTo(cw * 0.12, ch * 0.84); ctx.closePath();
      ctx.lineWidth = 10; ctx.strokeStyle = "#f0c060"; ctx.stroke(); ctx.clip();
      drawCoverImg(ctx, img, cw * 0.12, ch * 0.1, cw * 0.76, ch * 0.76, 1.18 - 0.14 * localP, 0, 0, f0); ctx.restore();
      if (m === "toran-reveal") { ctx.fillStyle = "#15803d"; for (let x = 20; x < cw; x += 68) { ctx.beginPath(); ctx.ellipse(x, 42, 24, 42, 0, 0, Math.PI * 2); ctx.fill(); } }
      if (m === "floral-wreath") {
        ctx.save(); ctx.translate(cw / 2, ch * 0.48);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 + globalT * 0.25;
          const rx = Math.cos(a) * cw * 0.41, ry = Math.sin(a) * ch * 0.36;
          ctx.fillStyle = i % 2 ? "#f472b6" : "#fde68a";
          ctx.beginPath(); ctx.arc(rx, ry, 14, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    } else if (m === "balloon-rise") {
      const lift = (1 - Math.min(1, localP * 1.4)) * ch * 0.22;
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.06 + localP * 0.1, 0, 0.12 - localP * 0.24, f0);
      const rg = ctx.createLinearGradient(0, ch * 0.7, 0, ch);
      rg.addColorStop(0, "rgba(244,114,182,0)"); rg.addColorStop(1, "rgba(244,114,182,0.28)");
      ctx.fillStyle = rg; ctx.fillRect(0, ch * 0.7, cw, ch * 0.3);
      ctx.save(); ctx.globalAlpha = 0.24;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = ["#f472b6", "#fbbf24", "#60a5fa", "#a78bfa"][i];
        ctx.beginPath(); ctx.ellipse(cw * (0.18 + i * 0.22), ch * 0.85 - lift - i * 35, 36, 46, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (m === "silk-wave") {
      const waveX = cw * (1 - Math.min(1, localP * 1.35));
      drawCoverImg(ctx, nextImg || img, 0, 0, cw, ch, 1.06, 0, 0, f1 || f0);
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0);
      for (let y = 0; y <= ch; y += 64) ctx.lineTo(Math.max(0, cw - waveX + Math.sin(y * 0.012 + globalT * 3) * 48), y);
      ctx.lineTo(0, ch); ctx.closePath(); ctx.clip();
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.12 - 0.06 * localP, 0, 0, f0); ctx.restore();
    } else if (m === "candle-glow") {
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.08 + 0.08 * localP, 0, -0.08 + 0.16 * localP, f0);
      const flick = 0.28 + Math.sin(globalT * 7) * 0.08 + Math.sin(globalT * 13) * 0.04;
      const cg = ctx.createRadialGradient(cw / 2, ch * 0.78, 30, cw / 2, ch * 0.78, ch * 0.65);
      cg.addColorStop(0, `rgba(253,224,71,${flick.toFixed(2)})`);
      cg.addColorStop(0.45, `rgba(245,158,11,${(flick * 0.5).toFixed(2)})`);
      cg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = cg; ctx.fillRect(0, 0, cw, ch);
    } else if (m === "mandala-spin") {
      ctx.fillStyle = "#1a0d12"; ctx.fillRect(0, 0, cw, ch);
      ctx.save(); ctx.translate(cw / 2, ch / 2); ctx.rotate(globalT * 0.4); ctx.strokeStyle = "rgba(240,192,96,0.32)"; ctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.ellipse(0, -210, 42, 120, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(cw / 2, ch / 2, cw * 0.37, 0, Math.PI * 2); ctx.clip();
      drawCoverImg(ctx, img, cw * 0.13, ch / 2 - cw * 0.37, cw * 0.74, cw * 0.74, 1.08 + localP * 0.1, 0, 0, f0); ctx.restore();
    } else if (m === "collage-2x2" || m === "mosaic-zoom") {
      const cells = [[0, 0], [cw / 2, 0], [0, ch / 2], [cw / 2, ch / 2]];
      cells.forEach(([x, y], i) => {
        const entry = filled[i] || f0;
        const src = entry ? entry.img : img;
        drawCoverImg(ctx, src, x + 4, y + 4, cw / 2 - 8, ch / 2 - 8, 1.06 + localP * 0.1, 0, 0, entry);
      });
    } else if (m === "couple-merge" && nextImg) {
      const p = Math.min(1, localP * 2);
      drawCoverImg(ctx, img, -cw * 0.25 * (1 - p), 0, cw / 2 - 3, ch, 1.1, 0, 0, f0);
      drawCoverImg(ctx, nextImg, cw / 2 + 3 + cw * 0.25 * (1 - p), 0, cw / 2 - 3, ch, 1.1, 0, 0, f1);
    } else if (m === "stack-3panel") {
      for (let i = 0; i < 3; i++) {
        const entry = filled[i] || f0;
        const src = entry ? entry.img : img;
        drawCoverImg(ctx, src, 0, (ch / 3) * i + 3, cw, ch / 3 - 6, 1.06 + localP * 0.08, (i % 2 ? -0.2 : 0.2) * localP, 0, entry);
      }
    } else if (m === "velvet-curtain") {
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.16 - 0.14 * localP, 0, 0, f0);
      const open = Math.min(1, localP * 2.2) * (cw / 2);
      ctx.fillStyle = "#4a0f22"; ctx.fillRect(0, 0, cw / 2 - open, ch); ctx.fillRect(cw / 2 + open, 0, cw / 2 - open, ch);
    } else if (m === "sepia-bloom") {
      ctx.filter = `sepia(${Math.max(0, 1 - localP * 1.4).toFixed(2)}) saturate(${(0.8 + localP * 0.5).toFixed(2)})`;
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.04 + 0.16 * localP, 0, 0, f0);
    } else if (m === "rgb-glitch") {
      const shift = Math.sin(globalT * 28) * 10;
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.12, 0, 0, f0);
      ctx.globalAlpha = 0.28; drawCoverImg(ctx, img, shift, 0, cw, ch, 1.12, 0, 0, f0); ctx.globalAlpha = 1;
    } else if (m === "neon-pulse") {
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.08 + 0.1 * localP, 0, 0, f0);
      ctx.strokeStyle = `hsl(${(globalT * 90) % 360},95%,62%)`; ctx.lineWidth = 14 + Math.sin(globalT * 8) * 5; ctx.strokeRect(18, 18, cw - 36, ch - 36);
    } else {
      let zoom = 1.0, px = 0, py = 0, rot = 0;
      if (m === "kenburns-in" || m === "ivory-editorial") { zoom = 1.0 + 0.25 * localP; px = -0.25 + 0.5 * localP; }
      else if (m === "elastic-out") { zoom = 1.38 - 0.36 * Math.sin(Math.min(1, localP * 1.4) * Math.PI * 0.65); }
      else if (m === "whip-pan") { zoom = 1.24; px = -0.9 + 1.8 * Math.min(1, localP * 1.8); }
      else if (m === "pendulum-tilt") { zoom = 1.2; rot = Math.sin(globalT * 2.1) * (6 * Math.PI / 180); }
      else if (m === "spiral-zoom") { zoom = 1.05 + 0.32 * localP; rot = localP * (12 * Math.PI / 180); }
      else if (m === "beat-punch") { const beat = Math.abs(Math.sin(globalT * Math.PI * 2.2)); zoom = 1.02 + 0.3 * Math.pow(beat, 3); }
      else if (m === "heartbeat") { const p = (globalT * 1.4) % 1; zoom = 1.05 + (p < 0.12 || (p > 0.2 && p < 0.32) ? 0.16 : 0); }
      else if (m === "pan-diag") { zoom = 1.24; px = -0.6 + 1.2 * localP; py = -0.6 + 1.2 * localP; }
      else { zoom = 1.12 + 0.14 * localP; }

      if (rot) {
        ctx.translate(cw / 2, ch / 2);
        ctx.rotate(rot);
        drawCoverImg(ctx, img, -cw / 2, -ch / 2, cw, ch, zoom, px, py, f0);
      } else {
        drawCoverImg(ctx, img, 0, 0, cw, ch, zoom, px, py, f0);
      }
      if (m === "light-leak" || m === "golden-hour" || m === "diya-sweep" || m === "starburst") {
        const g = ctx.createRadialGradient(cw * localP, ch * 0.3, 20, cw * localP, ch * 0.3, cw * 0.65);
        g.addColorStop(0, "rgba(253,230,138,0.45)"); g.addColorStop(1, "rgba(245,158,11,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
      }
    }
    ctx.restore();
  }

  function drawParticles(ctx, type, cw, ch, t) {
    if (!type || type === "none") return;
    ctx.save();
    for (const p of PARTICLES) {
      const px = ((p.x + Math.sin(t * 0.9 + p.phase) * 0.05 + 1) % 1) * cw;
      const py = ((type === "sparkles" ? p.y - t * p.spd : p.y + t * p.spd) + 20) % 1 * ch;
      if (type === "sparkles") {
        const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + p.phase));
        const g = ctx.createRadialGradient(px, py, 0, px, py, p.r * 2.4);
        g.addColorStop(0, `rgba(255,250,205,${a.toFixed(2)})`);
        g.addColorStop(1, "rgba(245,158,11,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, p.r * 2.4, 0, Math.PI * 2); ctx.fill();
      } else if (type === "petals") {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 1.6 + p.phase);
        ctx.fillStyle = p.phase % 2 > 1 ? "rgba(244,63,94,0.78)" : "rgba(251,113,133,0.75)";
        ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.2, p.r * 0.65, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (type === "marigold") {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 1.2 + p.phase);
        ctx.fillStyle = p.phase % 2 > 1 ? "rgba(245,158,11,0.86)" : "rgba(234,88,12,0.82)";
        ctx.beginPath(); ctx.arc(0, 0, p.r * 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (type === "confetti") {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 3 + p.phase);
        ctx.fillStyle = `hsla(${p.hue},90%,60%,0.88)`;
        ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
        ctx.restore();
      } else if (type === "hearts") {
        const hy = ((p.y - t * p.spd * 1.1) + 20) % 1 * ch;
        const s = p.r * 1.05;
        ctx.save();
        ctx.translate(px, hy);
        ctx.scale(1, 1);
        ctx.fillStyle = p.phase % 2 > 1 ? "rgba(244,63,94,0.82)" : "rgba(251,113,133,0.78)";
        ctx.shadowColor = "rgba(244,63,94,0.45)";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.bezierCurveTo(-s, -s * 0.35, -s * 1.05, -s * 1.15, 0, -s * 0.45);
        ctx.bezierCurveTo(s * 1.05, -s * 1.15, s, -s * 0.35, 0, s * 0.4);
        ctx.fill();
        ctx.restore();
      } else if (type === "balloons") {
        const by = ((p.y - t * p.spd * 0.9) + 20) % 1 * ch;
        const br = p.r * 1.35;
        ctx.save();
        ctx.translate(px, by);
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, br * 1.15); ctx.quadraticCurveTo(6, br * 1.8, -2, br * 2.5); ctx.stroke();
        ctx.fillStyle = `hsla(${p.hue},85%,62%,0.82)`;
        ctx.beginPath(); ctx.ellipse(0, 0, br * 0.85, br * 1.15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.beginPath(); ctx.ellipse(-br * 0.28, -br * 0.38, br * 0.2, br * 0.32, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (type === "kites") {
        const kx = ((p.x + t * p.spd * 0.65) + 10) % 1 * cw;
        const ky = ((p.y - t * p.spd * 0.45 + Math.sin(t * 1.4 + p.phase) * 0.04) + 20) % 1 * ch;
        const ks = p.r * 1.5;
        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(Math.sin(t * 1.8 + p.phase) * 0.22 - 0.15);
        ctx.fillStyle = `hsla(${p.hue},92%,56%,0.88)`;
        ctx.beginPath(); ctx.moveTo(0, -ks); ctx.lineTo(ks * 0.78, 0); ctx.lineTo(0, ks); ctx.lineTo(-ks * 0.78, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#fde68a";
        ctx.beginPath(); ctx.moveTo(0, ks); ctx.lineTo(ks * 0.28, ks * 1.38); ctx.lineTo(-ks * 0.28, ks * 1.38); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (type === "fireworks") {
        const idx = Math.floor(p.phase * 10);
        if (idx % 4 !== 0) continue;
        const cycle = (t * 0.8 + p.phase) % 1;
        const cx = p.x * cw, cy = (0.12 + p.y * 0.55) * ch;
        const maxR = 45 + p.r * 8;
        const alpha = Math.max(0, 1 - cycle);
        ctx.save();
        ctx.translate(cx, cy);
        for (let ray = 0; ray < 10; ray++) {
          const ang = (ray / 10) * Math.PI * 2;
          const dist = cycle * maxR;
          ctx.fillStyle = `hsla(${(p.hue + ray * 18) % 360},98%,66%,${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, Math.max(1.5, 4.5 * alpha), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function renderFrameAt(elapsedSec, totalDurOverride, targetCanvas) {
    const cv = targetCanvas || $("rtCanvas");
    const tpl = state.activeTpl;
    if (!cv || !tpl) return;
    const ctx = cv.getContext("2d");
    const cw = cv.width, ch = cv.height;
    const photos = activePhotos();
    const count = Math.max(1, photos.length || tpl.slots);
    const totalDur = Math.max(0.5, Number(totalDurOverride) || Number(tpl.duration) || 15);
    const safeElapsed = Math.max(0, elapsedSec);
    const wrapped = totalDurOverride ? Math.min(totalDur - 0.001, safeElapsed) : (safeElapsed % totalDur);
    const perSlide = totalDur / count;
    const idx = Math.min(count - 1, Math.floor(wrapped / perSlide));
    const localT = wrapped - idx * perSlide;
    const localP = Math.min(1, localT / perSlide);
    const transDur = Math.min(0.45, perSlide * 0.28);

    const curPhoto = photos.length ? photos[idx % photos.length] : null;
    const nextPhoto = photos.length > 1 ? photos[(idx + 1) % photos.length] : null;
    const img = curPhoto ? curPhoto.img : null;
    const nextImg = nextPhoto ? nextPhoto.img : null;

    ctx.clearRect(0, 0, cw, ch);
    drawSlide(ctx, img, nextImg, tpl, cw, ch, localP, safeElapsed, curPhoto, nextPhoto);

    // Smooth transitions at the end of each slide
    if (nextImg && localT > perSlide - transDur && (!totalDurOverride || idx < count - 1)) {
      const tp = (localT - (perSlide - transDur)) / transDur;
      if (tpl.transition === "white-flash") {
        ctx.fillStyle = `rgba(255,255,255,${Math.sin(tp * Math.PI) * 0.85})`;
        ctx.fillRect(0, 0, cw, ch);
      } else if (tpl.transition === "cross-dissolve") {
        ctx.save(); ctx.globalAlpha = tp; drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, safeElapsed, nextPhoto, curPhoto); ctx.restore();
      } else if (tpl.transition === "push-left") {
        ctx.save(); ctx.translate(cw * (1 - tp), 0); drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, safeElapsed, nextPhoto, curPhoto); ctx.restore();
      } else if (tpl.transition === "push-right") {
        ctx.save(); ctx.translate(-cw * (1 - tp), 0); drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, safeElapsed, nextPhoto, curPhoto); ctx.restore();
      } else if (tpl.transition === "push-up") {
        ctx.save(); ctx.translate(0, ch * (1 - tp)); drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, safeElapsed, nextPhoto, curPhoto); ctx.restore();
      } else if (tpl.transition === "push-down") {
        ctx.save(); ctx.translate(0, -ch * (1 - tp)); drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, safeElapsed, nextPhoto, curPhoto); ctx.restore();
      }
    }

    drawParticles(ctx, tpl.particle, cw, ch, safeElapsed);
  }

  /* ==================== Photo Framing Popover (Pan X / Pan Y / Zoom / Fit Full Photo) ==================== */
  function renderFramePreview() {
    const idx = state.frameSlotIdx;
    const p = state.photos[idx];
    const cv = $("rtFramePreviewCanvas");
    if (!p || !p.img || !cv) return;
    const ctx = cv.getContext("2d");
    const cw = cv.width, ch = cv.height;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = "#0e0b14";
    ctx.fillRect(0, 0, cw, ch);
    drawCoverImg(ctx, p.img, 0, 0, cw, ch, 1, 0, 0, p);

    // Sync slider numeric readouts
    const sx = $("rtFrameX"), sy = $("rtFrameY"), sz = $("rtFrameZoom"), sf = $("rtFrameFitToggle");
    if (sx) sx.value = Math.round(p.offsetX || 0);
    if (sy) sy.value = Math.round(p.offsetY || 0);
    if (sz) sz.value = Number(p.zoom || 1).toFixed(2);
    if (sf) sf.checked = Boolean(p.fitMode);
    if ($("rtFrameXVal")) $("rtFrameXVal").textContent = `${Math.round(p.offsetX || 0)}%`;
    if ($("rtFrameYVal")) $("rtFrameYVal").textContent = `${Math.round(p.offsetY || 0)}%`;
    if ($("rtFrameZoomVal")) $("rtFrameZoomVal").textContent = `${Number(p.zoom || 1).toFixed(2)}×`;
  }

  function openFrameModal(idx) {
    const p = state.photos[idx];
    if (!p || !p.img) return;
    state.frameSlotIdx = idx;
    if ($("rtFrameTitle")) $("rtFrameTitle").textContent = `✥ Frame Photo — Slot ${idx + 1}`;
    const modal = $("rtFrameModal");
    if (modal) modal.hidden = false;
    renderFramePreview();
  }

  function closeFrameModal() {
    state.frameSlotIdx = -1;
    const modal = $("rtFrameModal");
    if (modal) modal.hidden = true;
    renderSlots();
    refreshLivePreview();
  }

  function jumpMainPreviewToSlot(idx) {
    const tpl = state.activeTpl;
    if (!tpl) return;
    const filled = activePhotos();
    const target = state.photos[idx];
    const pos = filled.indexOf(target);
    if (pos >= 0 && filled.length) {
      const perSlide = tpl.duration / filled.length;
      state.elapsed = pos * perSlide + perSlide * 0.2;
      renderFrameAt(state.elapsed);
    }
  }

  /* ==================== Audio Playback & Full-Length Video Export ==================== */
  function fmtMMSS(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function computeTemplateTotalDurationMs(tpl, activeCount) {
    const count = Math.max(1, Number(activeCount) || 1);
    const slotCount = Math.max(1, Number(tpl && tpl.slots) || count);
    const tplSec = Math.max(5, Number(tpl && tpl.duration) || 18);
    // Exact per-slot share summed across all active slots (e.g., 6 slots * 3000ms = 18000ms)
    const perSlotMs = Math.round((tplSec * 1000) / slotCount);
    const slotSumMs = count * perSlotMs;
    const trimWindowMs =
      state.customAudioUrl && Number(state.trimEnd) > Number(state.trimStart) + 0.5
        ? Math.round((Number(state.trimEnd) - Number(state.trimStart)) * 1000)
        : 0;
    const totalDurationMs = trimWindowMs >= 3000 ? trimWindowMs : Math.max(3000, slotSumMs);
    return { totalDurationMs, perSlotMs, slotSumMs, trimWindowMs };
  }

  async function fixWebmDuration(blob, durationMs) {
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
        if (el.id === 0x18538067) { off = dataStart; continue; } // Segment
        if (el.id === 0x1549a966) { // Info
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

  function showRtExportProgress(elapsedMs, totalDurationMs, slideIdx, slideCount, note) {
    const modal = $("rtExportProgressModal");
    if (modal) modal.hidden = false;
    const clampedMs = Math.max(0, Math.min(totalDurationMs, elapsedMs));
    const pct = Math.min(100, Math.round((clampedMs / Math.max(1, totalDurationMs)) * 100));
    const timeTxt = `Exporting Video: ${fmtMMSS(clampedMs)} / ${fmtMMSS(totalDurationMs)} (${pct}%)`;
    if ($("rtExportTimeLbl")) $("rtExportTimeLbl").textContent = timeTxt;
    if ($("rtExportSlideLbl")) $("rtExportSlideLbl").textContent = note || `Rendering Photo ${slideIdx} of ${slideCount}…`;
    if ($("rtExportFill")) $("rtExportFill").style.width = `${pct}%`;
    const st = $("rtStatus");
    if (st) { st.textContent = `⏳ ${timeTxt}`; st.hidden = false; }
  }

  function hideRtExportProgress() {
    const modal = $("rtExportProgressModal");
    if (modal) modal.hidden = true;
  }

  function stopAudio() {
    if (state.audioEl) {
      try { state.audioEl.ontimeupdate = null; state.audioEl.onended = null; state.audioEl.pause(); } catch {}
      state.audioEl = null;
    }
    if (state.synthTimer) { clearInterval(state.synthTimer); state.synthTimer = null; }
  }

  async function startAudio(forExport) {
    stopAudio();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!state.audioCtx) state.audioCtx = new AC();
    if (state.audioCtx.state === "suspended") await state.audioCtx.resume().catch(() => {});
    if (forExport) state.audioDest = state.audioCtx.createMediaStreamDestination();

    if (state.customAudioUrl) {
      let srcUrl = state.customAudioUrl;
      if (/^https?:\/\//i.test(srcUrl)) {
        try {
          const r = await fetch(srcUrl);
          if (r.ok) srcUrl = URL.createObjectURL(await r.blob());
        } catch {}
      }
      const el = new Audio(srcUrl);
      el.crossOrigin = "anonymous";
      const tStart = Math.max(0, Number(state.trimStart) || 0);
      const tEnd = Number(state.trimEnd) || 0;
      el.currentTime = tStart;
      el.loop = !(tEnd > tStart);
      const loopBack = () => {
        if (state.audioEl !== el) return;
        try { el.currentTime = tStart; el.play().catch(() => {}); } catch {}
      };
      if (tEnd > tStart) {
        el.ontimeupdate = () => { if (el.currentTime >= tEnd) loopBack(); };
      }
      // Never let a short song ending stop export — always loop smoothly until master clock finishes
      el.onended = loopBack;
      try {
        const src = state.audioCtx.createMediaElementSource(el);
        const g = state.audioCtx.createGain();
        g.gain.value = 0.9;
        src.connect(g);
        g.connect(state.audioCtx.destination);
        if (forExport && state.audioDest) g.connect(state.audioDest);
        await el.play().catch(() => {});
        state.audioEl = el;
        return forExport && state.audioDest ? state.audioDest.stream.getAudioTracks()[0] : null;
      } catch {}
    }
    const notes = SYNTH_MELODIES[state.trackId] || SYNTH_MELODIES.festival;
    const playOne = () => {
      try {
        const osc = state.audioCtx.createOscillator();
        const g = state.audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.value = notes[state.synthStep % notes.length];
        state.synthStep++;
        const now = state.audioCtx.currentTime;
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(g);
        g.connect(state.audioCtx.destination);
        if (forExport && state.audioDest) g.connect(state.audioDest);
        osc.start(now);
        osc.stop(now + 0.36);
      } catch {}
    };
    playOne();
    state.synthTimer = setInterval(playOne, 340);
    return forExport && state.audioDest ? state.audioDest.stream.getAudioTracks()[0] : null;
  }

  function startPreview() {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.playing = true;
    state.startMs = performance.now() - state.elapsed * 1000;
    startAudio(false);
    const btn = $("rtPreviewPlayBtn");
    if (btn) btn.textContent = "⏸ Pause";
    const loop = (now) => {
      if (!state.playing) return;
      state.elapsed = (now - state.startMs) / 1000;
      renderFrameAt(state.elapsed);
      state.rafId = requestAnimationFrame(loop);
    };
    state.rafId = requestAnimationFrame(loop);
  }

  function stopPreview() {
    state.playing = false;
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    stopAudio();
    const btn = $("rtPreviewPlayBtn");
    if (btn) btn.textContent = "▶️ Play";
  }

  async function probeRtBlobDuration(blob) {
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

  async function renderTemplateAudioOffline(totalDurationSec, sampleRate) {
    const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineAC) return null;
    const totalSamples = Math.max(1024, Math.ceil(totalDurationSec * sampleRate));
    const off = new OfflineAC(2, totalSamples, sampleRate);

    // 1. Try decoding custom / trimmed song first
    if (state.customAudioUrl) {
      try {
        const resp = await fetch(state.customAudioUrl);
        if (resp.ok) {
          const arr = await resp.arrayBuffer();
          const decoded = await off.decodeAudioData(arr);
          const clipStart = Math.max(0, Math.min(decoded.duration - 0.5, Number(state.trimStart) || 0));
          const clipEndRaw = Number(state.trimEnd) || decoded.duration;
          const clipEnd = Math.max(clipStart + 0.5, Math.min(decoded.duration, clipEndRaw));
          const src = off.createBufferSource();
          src.buffer = decoded;
          src.loop = true;
          src.loopStart = clipStart;
          src.loopEnd = clipEnd;
          const g = off.createGain();
          g.gain.setValueAtTime(0.9, 0);
          if (totalDurationSec > 1.2) {
            g.gain.setValueAtTime(0.9, Math.max(0.1, totalDurationSec - 1.0));
            g.gain.linearRampToValueAtTime(0.0001, totalDurationSec);
          }
          src.connect(g);
          g.connect(off.destination);
          src.start(0, clipStart);
          return await off.startRendering();
        }
      } catch (err) {
        console.warn("[ReelsTemplate Export] Custom audio offline decode fallback to synth:", err);
      }
    }

    // 2. Render built-in celebration melody offline for the EXACT full timeline duration
    const notes = SYNTH_MELODIES[state.trackId] || SYNTH_MELODIES.festival;
    const stepSec = 0.34;
    let step = 0;
    for (let t = 0; t < totalDurationSec - 0.05; t += stepSec) {
      const osc = off.createOscillator();
      const g = off.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(notes[step % notes.length], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, Math.min(totalDurationSec, t + stepSec * 0.96));
      osc.connect(g);
      g.connect(off.destination);
      osc.start(t);
      osc.stop(Math.min(totalDurationSec, t + stepSec));
      step++;
    }
    return await off.startRendering();
  }

  async function pickRtVideoConfig(W, H, fps, bitrate) {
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

  async function pickRtAudioConfig() {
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

  /**
   * Primary Engine: Genuine Fast-Start H.264/AAC .MP4 via WebCodecs + Mp4Muxer!
   * Guarantees 100% exact duration in Android Gallery, Google Photos, Samsung Gallery, iPhone & WhatsApp.
   */
  async function exportTemplateViaWebCodecsMp4(totalDurationMs, filled) {
    if (typeof window.Mp4Muxer === "undefined") return null;
    const W = 720, H = 1280, fps = 30, bitrate = 4_000_000;
    const vCfg = await pickRtVideoConfig(W, H, fps, bitrate);
    const aCfg = await pickRtAudioConfig();
    if (!vCfg || !aCfg) return null;

    const totalSec = totalDurationMs / 1000;
    const totalFrames = Math.max(1, Math.ceil(totalSec * fps));
    showRtExportProgress(0, totalDurationMs, 1, filled.length, "Preparing full-length audio…");
    const renderedAudio = await renderTemplateAudioOffline(totalSec, aCfg.sampleRate);
    if (!renderedAudio) return null;

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = W;
    exportCanvas.height = H;
    const pvCanvas = $("rtCanvas");
    const pvCtx = pvCanvas ? pvCanvas.getContext("2d") : null;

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
      error: (e) => { fatalErr = e; console.error("[ReelsTemplate MP4 VideoEncoder]", e); },
    });
    const audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (e) => { fatalErr = e; console.error("[ReelsTemplate MP4 AudioEncoder]", e); },
    });
    videoEncoder.configure(vCfg);
    audioEncoder.configure(aCfg);

    try {
      const durationUs = Math.round(1000000 / fps);
      for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
        if (fatalErr) break;
        const currentTime = Math.min(totalSec - 0.001, frameIdx / fps);
        renderFrameAt(currentTime, totalSec, exportCanvas);
        if (pvCtx && pvCanvas && frameIdx % 2 === 0) {
          pvCtx.drawImage(exportCanvas, 0, 0, pvCanvas.width, pvCanvas.height);
        }
        const vf = new VideoFrame(exportCanvas, { timestamp: frameIdx * durationUs, duration: durationUs });
        videoEncoder.encode(vf, { keyFrame: frameIdx % fps === 0 });
        vf.close();
        while (videoEncoder.encodeQueueSize > 8 && !fatalErr) {
          await new Promise((r) => setTimeout(r, 6));
        }
        if (frameIdx % 4 === 0 || frameIdx === totalFrames - 1) {
          const curMs = Math.round(currentTime * 1000);
          const slideIdx = Math.min(filled.length, Math.floor((curMs / Math.max(1, totalDurationMs)) * filled.length) + 1);
          showRtExportProgress(curMs, totalDurationMs, slideIdx, filled.length, `Encoding MP4 Photo ${slideIdx} of ${filled.length}…`);
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      if (fatalErr) throw fatalErr;

      showRtExportProgress(totalDurationMs, totalDurationMs, filled.length, filled.length, "Muxing full audio & MP4 header…");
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
        if (audioEncoder.encodeQueueSize > 20) await new Promise((r) => setTimeout(r, 4));
      }
      if (fatalErr) throw fatalErr;

      await videoEncoder.flush();
      await audioEncoder.flush();
      muxer.finalize();
      try { videoEncoder.close(); } catch {}
      try { audioEncoder.close(); } catch {}

      const blob = new Blob([target.buffer], { type: "video/mp4" });
      return { blob, mime: "video/mp4", durationMs: totalDurationMs, engine: "webcodecs-mp4" };
    } catch (err) {
      console.warn("[ReelsTemplate] WebCodecs MP4 fallback triggered:", err);
      try { videoEncoder.close(); } catch {}
      try { audioEncoder.close(); } catch {}
      return null;
    }
  }

  async function renderAndExportBlob() {
    const tpl = state.activeTpl;
    const cv = $("rtCanvas");
    if (!tpl || !cv) throw new Error("No template selected");
    const filled = activePhotos();
    if (!filled.length) throw new Error(`Please add at least 1 photo (recommended ${tpl.slots})!`);
    stopPreview();

    const { totalDurationMs, perSlotMs, slotSumMs, trimWindowMs } = computeTemplateTotalDurationMs(tpl, filled.length);
    const totalSec = totalDurationMs / 1000;
    console.info("[ReelsTemplate Export] Starting", {
      templateId: tpl.id,
      activeSlides: filled.length,
      perSlotMs,
      slotSumMs,
      trimWindowMs,
      totalDurationMs,
      hasMp4Muxer: typeof window.Mp4Muxer !== "undefined",
      hasVideoEncoder: typeof VideoEncoder !== "undefined",
    });

    // Keep screen awake during full export so Android/iOS never dims or throttles 30fps rendering
    const releaseWakeLock = window.CF_VIDEO_SAVE
      ? await window.CF_VIDEO_SAVE.acquireWakeLock()
      : async () => {};

    try {
      // ENGINE 1 (Primary): True Fast-Start H.264/AAC .MP4 (Gallery-perfect full duration!)
      const mp4Res = await exportTemplateViaWebCodecsMp4(totalDurationMs, filled);
      if (mp4Res && mp4Res.blob) {
        const actualSec = await probeRtBlobDuration(mp4Res.blob);
        console.info("[ReelsTemplate Export] Engine 1 MP4 Ready", {
          expectedSec: totalSec,
          actualSec,
          sizeMB: (mp4Res.blob.size / (1024 * 1024)).toFixed(2),
        });
        if (!(actualSec > 0 && actualSec < totalSec * 0.6)) {
          showRtExportProgress(totalDurationMs, totalDurationMs, filled.length, filled.length, `✅ Full ${fmtMMSS(totalDurationMs)} MP4 Ready!`);
          setTimeout(hideRtExportProgress, 450);
          return mp4Res;
        }
        console.warn("[ReelsTemplate Export] MP4 looked truncated, running MediaRecorder fallback!");
      }

      // ENGINE 2 (Fallback): Wake-lock + Hybrid setInterval(30fps) & rAF + Native MP4/WebM Duration patch
      showRtExportProgress(0, totalDurationMs, 1, filled.length, "Starting audio & recorder…");
      const audioTrack = await startAudio(true);

      // Draw frame 0 BEFORE starting captureStream so the first frame is crisp and never black
      renderFrameAt(0, totalSec);
      const stream = cv.captureStream(30);
      const videoTrack = stream.getVideoTracks()[0] || null;
      const tracks = videoTrack ? [videoTrack] : [];
      if (audioTrack) tracks.push(audioTrack);
      const combined = new MediaStream(tracks);

      // Prefer native video/mp4 when supported cleanly by the device; otherwise patched WebM
      const mime = window.CF_VIDEO_SAVE
        ? window.CF_VIDEO_SAVE.pickBestRecorderMime()
        : [
            "video/mp4;codecs=avc1,mp4a.40.2",
            "video/mp4",
            "video/webm;codecs=vp9,opus",
            "video/webm;codecs=vp8,opus",
            "video/webm",
          ].find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";

      return await new Promise((resolve, reject) => {
        const chunks = [];
        let rec;
        let stopped = false;
        let rafId = 0;
        let pumpId = 0;
        try {
          rec = mime
            ? new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 4_500_000, audioBitsPerSecond: 128_000 })
            : new MediaRecorder(combined);
        } catch (err) {
          stopAudio();
          hideRtExportProgress();
          return reject(err);
        }

        const cleanupTimers = () => {
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          if (pumpId) { clearInterval(pumpId); pumpId = 0; }
        };

        rec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        rec.onerror = (ev) => {
          stopped = true;
          cleanupTimers();
          stopAudio();
          hideRtExportProgress();
          reject(ev.error || new Error("Export error"));
        };
        rec.onstop = async () => {
          cleanupTimers();
          stopAudio();
          try {
            const usedMime = rec.mimeType || mime || "video/webm";
            const rawBlob = new Blob(chunks, { type: usedMime });
            const fixFn = window.CF_VIDEO_SAVE ? window.CF_VIDEO_SAVE.fixWebmDuration : fixWebmDuration;
            const finalBlob = usedMime.includes("webm") ? await fixFn(rawBlob, totalDurationMs) : rawBlob;
            showRtExportProgress(totalDurationMs, totalDurationMs, filled.length, filled.length, "✅ Finalizing full video…");
            console.info("[ReelsTemplate Export] Done (Engine 2)", {
              totalDurationMs,
              bytes: finalBlob.size,
              mime: usedMime,
            });
            setTimeout(hideRtExportProgress, 450);
            resolve({ blob: finalBlob, mime: usedMime, durationMs: totalDurationMs, engine: "mediarecorder-hybrid-30fps" });
          } catch (err) {
            hideRtExportProgress();
            reject(err);
          }
        };

        // Reset playback clock to 0 at the EXACT moment mediaRecorder.start(250) begins
        let elapsedMs = 0;
        let lastDrawMs = -1;
        rec.start(250);
        const exportStartTime = performance.now();

        const stopCleanly = () => {
          if (stopped) return;
          stopped = true;
          cleanupTimers();
          renderFrameAt(totalSec, totalSec);
          if (videoTrack && typeof videoTrack.requestFrame === "function") {
            try { videoTrack.requestFrame(); } catch {}
          }
          showRtExportProgress(totalDurationMs, totalDurationMs, filled.length, filled.length, "Finalizing & saving file…");
          try { if (rec.state === "recording") rec.requestData(); } catch {}
          setTimeout(() => {
            try { if (rec.state !== "inactive") rec.stop(); } catch {}
          }, 200);
        };

        const pumpFrame = () => {
          if (stopped) return;
          elapsedMs = Math.max(0, performance.now() - exportStartTime);
          // Avoid duplicate draws closer than 16ms when both setInterval and rAF fire
          if (lastDrawMs >= 0 && elapsedMs - lastDrawMs < 16 && elapsedMs < totalDurationMs) return;
          lastDrawMs = elapsedMs;
          const clampedMs = Math.min(totalDurationMs, elapsedMs);
          renderFrameAt(clampedMs / 1000, totalSec);
          if (videoTrack && typeof videoTrack.requestFrame === "function") {
            try { videoTrack.requestFrame(); } catch {}
          }
          const slideIdx = Math.min(filled.length, Math.floor((clampedMs / Math.max(1, totalDurationMs)) * filled.length) + 1);
          showRtExportProgress(clampedMs, totalDurationMs, slideIdx, filled.length);
          if (elapsedMs >= totalDurationMs) stopCleanly();
        };

        const stepRaf = () => {
          if (stopped) return;
          pumpFrame();
          if (!stopped) rafId = requestAnimationFrame(stepRaf);
        };

        // Hybrid 30fps setInterval + requestAnimationFrame pump so frames keep flowing even if mobile throttles rAF
        pumpId = setInterval(pumpFrame, Math.round(1000 / 30));
        rafId = requestAnimationFrame(stepRaf);
      });
    } finally {
      await releaseWakeLock();
    }
  }

  function updateHeaderSongLabel(label) {
    const el = $("rtHeaderSongLbl");
    if (!el) return;
    const trackNames = {
      birthday: "Birthday Tune",
      wedding: "Wedding Tune",
      festival: "Festive Folk",
      memories: "Family Melody",
      carnatic: "Carnatic Flute",
    };
    const txt = label || state.customAudioName || trackNames[state.trackId] || "Song";
    el.textContent = String(txt).slice(0, 18);
  }

  function openStudio(tplId, remixOpts) {
    const tpl = TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    stopPreview();
    closeFrameModal();
    state.activeTpl = tpl;
    state.photos = new Array(tpl.slots).fill(null);
    state.replaceSlotIdx = -1;
    state.dragSrcIdx = -1;
    const song = (remixOpts && remixOpts.songData) || null;
    state.trackId = (song && song.musicTrackId) || tpl.defaultTrack || "festival";
    state.customAudioUrl = (song && /^https:\/\//i.test(String(song.audioUrl || ""))) ? song.audioUrl : "";
    state.customAudioName = (song && (song.songTitle || song.name)) || "";
    state.trimStart = (song && Number(song.trimStart)) || 0;
    state.trimEnd = (song && Number(song.trimEnd)) || 0;
    state.elapsed = 0;
    $("rtStudioName").textContent = `${tpl.emoji} ${tpl.name}`;
    $("rtStudioMeta").textContent = `${tpl.slots} Photos • ${tpl.duration}s • ${MOTION_LABELS[tpl.motion] || tpl.motion}`;
    $("rtMusicSelect").value = state.trackId;
    updateHeaderSongLabel(state.customAudioName);
    const cap = $("rtCaptionInput");
    if (cap) {
      cap.value = remixOpts && remixOpts.promptPhotos ? `Template: ${tpl.name}` : "";
    }
    $("rtStatus").textContent = remixOpts && remixOpts.promptPhotos
      ? `🎬 Remixing "${tpl.name}" with synced song! Tap '+ Add / Replace Photos' to choose your own photos.`
      : "▶️ Live sample preview playing! Tap '+ Add / Replace Photos' to drop in your own photos.";
    $("rtStatus").hidden = false;
    $("rtStudioModal").hidden = false;
    document.body.classList.add("cf-rt-studio-open");
    renderSlots();

    // Auto-load real sample photos so user immediately sees & hears the full beat-synced preview!
    const need = Math.min(tpl.slots, 6);
    Promise.all(
      Array.from({ length: need }, (_, i) => new Promise((resolve) => {
        const url = SAMPLE_PHOTOS[i % SAMPLE_PHOTOS.length];
        const img = new Image();
        img.onload = () => resolve(makePhotoEntry(img, url, true));
        img.onerror = () => resolve(null);
        img.src = url;
      }))
    ).then((loaded) => {
      if (state.activeTpl !== tpl) return;
      if (activePhotos().length === 0) {
        const next = new Array(tpl.slots).fill(null);
        loaded.filter(Boolean).forEach((entry, i) => { if (i < tpl.slots) next[i] = entry; });
        state.photos = next;
        renderSlots();
        startPreview();
      }
    });
  }

  function closeStudio() {
    closeFrameModal();
    stopPreview();
    document.body.classList.remove("cf-rt-studio-open");
    $("rtStudioModal").hidden = true;
  }

  function bindEvents() {
    renderGallery();
    $("rtCatBar")?.addEventListener("click", (e) => {
      const p = e.target.closest("[data-rt-cat]");
      if (!p) return;
      state.cat = p.dataset.rtCat;
      document.querySelectorAll("[data-rt-cat]").forEach((b) => b.classList.toggle("active", b === p));
      renderGallery();
    });
    $("rtGrid")?.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-rt-open]");
      if (trigger) openStudio(trigger.dataset.rtOpen);
    });
    $("rtStudioCloseBtn")?.addEventListener("click", closeStudio);
    $("rtPreviewPlayBtn")?.addEventListener("click", () => {
      if (state.playing) stopPreview();
      else startPreview();
    });
    $("rtMusicSelect")?.addEventListener("change", (e) => {
      state.trackId = e.target.value;
      state.customAudioUrl = "";
      state.customAudioName = "";
      updateHeaderSongLabel();
      if (state.playing) startAudio(false);
    });
    const openTplMusicPicker = () => {
      if (window.CF_REELS_MUSIC_PICKER) {
        window.CF_REELS_MUSIC_PICKER.open((picked) => {
          state.trimStart = Number(picked.trimStart) || 0;
          state.trimEnd = Number(picked.trimEnd) || 0;
          if (picked.audioUrl) {
            state.customAudioUrl = picked.audioUrl;
            state.customAudioName = picked.name;
          } else {
            state.customAudioUrl = "";
            state.customAudioName = picked.name || "";
            state.trackId = picked.musicTrackId || state.trackId;
            const sel = $("rtMusicSelect");
            if (sel) sel.value = state.trackId;
          }
          updateHeaderSongLabel(picked.name);
          const rng = state.trimEnd > state.trimStart ? ` (${Math.floor(state.trimStart / 60)}:${String(Math.floor(state.trimStart % 60)).padStart(2, "0")}–${Math.floor(state.trimEnd / 60)}:${String(Math.floor(state.trimEnd % 60)).padStart(2, "0")})` : "";
          $("rtStatus").textContent = `🎵 Selected: ${picked.name}${rng}`;
          $("rtStatus").hidden = false;
          if (state.playing) startAudio(false);
        }, { preferredDur: state.activeTpl ? state.activeTpl.duration : 18 });
      }
    };
    $("rtOpenMusicPickerBtn")?.addEventListener("click", openTplMusicPicker);
    $("rtHeaderSongBtn")?.addEventListener("click", openTplMusicPicker);
    $("rtCustomAudioInput")?.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      state.customAudioUrl = URL.createObjectURL(f);
      state.customAudioName = f.name;
      updateHeaderSongLabel(f.name);
      $("rtStatus").textContent = `🎵 Custom audio loaded: ${f.name}`;
      $("rtStatus").hidden = false;
    });
    $("rtCompactSlotsBtn")?.addEventListener("click", compactSlots);

    // Slot card click controls: Remove (✕), Swap (◀ / ▶), Adjust Framing (✥), Empty (+ Add Photo)
    const slotsRow = $("rtSlotsRow");
    if (slotsRow) {
      slotsRow.addEventListener("click", (e) => {
        const rm = e.target.closest("[data-rt-remove]");
        if (rm) { e.stopPropagation(); removeSlot(Number(rm.dataset.rtRemove)); return; }
        const sw = e.target.closest("[data-rt-swap]");
        if (sw) {
          e.stopPropagation();
          const idx = Number(sw.dataset.rtSwap);
          const dir = Number(sw.dataset.dir);
          swapSlots(idx, idx + dir);
          return;
        }
        const fr = e.target.closest("[data-rt-frame]");
        if (fr) { e.stopPropagation(); openFrameModal(Number(fr.dataset.rtFrame)); return; }
        const add = e.target.closest("[data-rt-add-slot]");
        if (add) {
          state.replaceSlotIdx = Number(add.dataset.rtAddSlot);
          const inp = $("rtSingleSlotInput");
          if (inp) { inp.value = ""; inp.click(); }
        }
      });

      // Desktop HTML5 Drag-and-Drop reordering
      slotsRow.addEventListener("dragstart", (e) => {
        const card = e.target.closest("[data-slot-idx].is-filled");
        if (!card) return;
        state.dragSrcIdx = Number(card.dataset.slotIdx);
        card.classList.add("is-dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", String(state.dragSrcIdx));
        }
      });
      slotsRow.addEventListener("dragover", (e) => {
        const target = e.target.closest("[data-slot-idx]");
        if (!target || state.dragSrcIdx < 0) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        slotsRow.querySelectorAll(".is-drag-over").forEach((el) => { if (el !== target) el.classList.remove("is-drag-over"); });
        if (Number(target.dataset.slotIdx) !== state.dragSrcIdx) target.classList.add("is-drag-over");
      });
      slotsRow.addEventListener("dragleave", (e) => {
        const target = e.target.closest("[data-slot-idx]");
        if (target && !target.contains(e.relatedTarget)) target.classList.remove("is-drag-over");
      });
      slotsRow.addEventListener("drop", (e) => {
        const target = e.target.closest("[data-slot-idx]");
        if (!target) return;
        e.preventDefault();
        const fromIdx = state.dragSrcIdx >= 0 ? state.dragSrcIdx : Number(e.dataTransfer?.getData("text/plain"));
        const toIdx = Number(target.dataset.slotIdx);
        slotsRow.querySelectorAll(".is-drag-over, .is-dragging").forEach((el) => el.classList.remove("is-drag-over", "is-dragging"));
        state.dragSrcIdx = -1;
        if (Number.isInteger(fromIdx) && Number.isInteger(toIdx) && fromIdx !== toIdx) moveSlotTo(fromIdx, toIdx);
      });
      slotsRow.addEventListener("dragend", () => {
        state.dragSrcIdx = -1;
        slotsRow.querySelectorAll(".is-drag-over, .is-dragging").forEach((el) => el.classList.remove("is-drag-over", "is-dragging"));
      });

      // Mobile touch drag-and-drop reordering on thumbnail area (with 12px threshold)
      let touchDrag = null;
      slotsRow.addEventListener("touchstart", (e) => {
        if (e.target.closest("button")) return;
        const handle = e.target.closest("[data-rt-drag-handle]");
        if (!handle || !e.touches || !e.touches[0]) return;
        touchDrag = {
          fromIdx: Number(handle.dataset.rtDragHandle),
          startX: e.touches[0].clientX,
          startY: e.touches[0].clientY,
          active: false,
          overIdx: -1,
        };
      }, { passive: true });
      slotsRow.addEventListener("touchmove", (e) => {
        if (!touchDrag || !e.touches || !e.touches[0]) return;
        const tx = e.touches[0].clientX, ty = e.touches[0].clientY;
        if (!touchDrag.active) {
          if (Math.hypot(tx - touchDrag.startX, ty - touchDrag.startY) < 12) return;
          // Only hijack horizontal drags so vertical scrolling remains smooth
          if (Math.abs(tx - touchDrag.startX) < Math.abs(ty - touchDrag.startY)) { touchDrag = null; return; }
          touchDrag.active = true;
          const srcCard = slotsRow.querySelector(`[data-slot-idx="${touchDrag.fromIdx}"]`);
          if (srcCard) srcCard.classList.add("is-dragging");
        }
        e.preventDefault();
        const el = document.elementFromPoint(tx, ty);
        const target = el && el.closest("[data-slot-idx]");
        slotsRow.querySelectorAll(".is-drag-over").forEach((n) => n.classList.remove("is-drag-over"));
        if (target && slotsRow.contains(target)) {
          const idx = Number(target.dataset.slotIdx);
          if (idx !== touchDrag.fromIdx) {
            target.classList.add("is-drag-over");
            touchDrag.overIdx = idx;
          }
        }
      }, { passive: false });
      const endTouchDrag = () => {
        if (!touchDrag) return;
        const { fromIdx, overIdx, active } = touchDrag;
        touchDrag = null;
        slotsRow.querySelectorAll(".is-drag-over, .is-dragging").forEach((n) => n.classList.remove("is-drag-over", "is-dragging"));
        if (active && overIdx >= 0 && overIdx !== fromIdx) moveSlotTo(fromIdx, overIdx);
      };
      slotsRow.addEventListener("touchend", endTouchDrag);
      slotsRow.addEventListener("touchcancel", endTouchDrag);
    }

    // Framing popover controls (Pan X / Pan Y / Zoom / Fit Full Photo + drag-to-pan on 9:16 stage)
    const applyFrameChange = (updateFn) => {
      const p = state.photos[state.frameSlotIdx];
      if (!p) return;
      updateFn(p);
      renderFramePreview();
      jumpMainPreviewToSlot(state.frameSlotIdx);
    };
    $("rtFrameX")?.addEventListener("input", (e) => applyFrameChange((p) => { p.offsetX = Number(e.target.value) || 0; }));
    $("rtFrameY")?.addEventListener("input", (e) => applyFrameChange((p) => { p.offsetY = Number(e.target.value) || 0; }));
    $("rtFrameZoom")?.addEventListener("input", (e) => applyFrameChange((p) => { p.zoom = Number(e.target.value) || 1; }));
    $("rtFrameFitToggle")?.addEventListener("change", (e) => applyFrameChange((p) => { p.fitMode = Boolean(e.target.checked); }));
    $("rtFrameResetBtn")?.addEventListener("click", () => applyFrameChange((p) => { p.offsetX = 0; p.offsetY = 0; p.zoom = 1; p.fitMode = false; }));
    $("rtFrameCloseBtn")?.addEventListener("click", closeFrameModal);
    $("rtFrameDoneBtn")?.addEventListener("click", closeFrameModal);
    $("rtFrameBackdrop")?.addEventListener("click", closeFrameModal);

    // Interactive mouse/touch drag right inside the 9:16 crop preview box
    const stage = $("rtFrameStage");
    if (stage) {
      let dragStart = null;
      stage.addEventListener("pointerdown", (e) => {
        const p = state.photos[state.frameSlotIdx];
        if (!p) return;
        dragStart = { x: e.clientX, y: e.clientY, ox: Number(p.offsetX) || 0, oy: Number(p.offsetY) || 0 };
        stage.classList.add("is-grabbing");
        try { stage.setPointerCapture(e.pointerId); } catch {}
      });
      stage.addEventListener("pointermove", (e) => {
        if (!dragStart) return;
        const rect = stage.getBoundingClientRect();
        const dx = ((e.clientX - dragStart.x) / Math.max(1, rect.width)) * 100;
        const dy = ((e.clientY - dragStart.y) / Math.max(1, rect.height)) * 100;
        // Dragging photo right moves crop focus left (natural feel)
        applyFrameChange((p) => {
          p.offsetX = Math.max(-50, Math.min(50, dragStart.ox - dx * (p.fitMode ? -1 : 1)));
          p.offsetY = Math.max(-50, Math.min(50, dragStart.oy - dy * (p.fitMode ? -1 : 1)));
        });
      });
      const endGrab = () => { dragStart = null; stage.classList.remove("is-grabbing"); };
      stage.addEventListener("pointerup", endGrab);
      stage.addEventListener("pointercancel", endGrab);
    }

    $("rtSingleSlotInput")?.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      const targetIdx = state.replaceSlotIdx;
      state.replaceSlotIdx = -1;
      if (!f || !state.activeTpl || targetIdx < 0 || targetIdx >= state.activeTpl.slots) return;
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = () => {
        ensureSlotLength(state.activeTpl.slots);
        state.photos[targetIdx] = makePhotoEntry(img, url, false);
        renderSlots();
        jumpMainPreviewToSlot(targetIdx);
        flashStatus(`✅ Added photo to Slot ${targetIdx + 1}! Tap ✥ to adjust framing.`);
        if (!state.playing) startPreview();
      };
      img.src = url;
    });

    $("rtPhotoInput")?.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = "";
      if (!files.length || !state.activeTpl) return;
      const need = state.activeTpl.slots;
      const loaded = (await Promise.all(files.slice(0, need).map((f) => new Promise((res) => {
        const url = URL.createObjectURL(f);
        const img = new Image();
        img.onload = () => res(makePhotoEntry(img, url, false));
        img.onerror = () => res(null);
        img.src = url;
      })))).filter(Boolean);
      if (!loaded.length) return;

      ensureSlotLength(need);
      const onlySamples = activePhotos().every((p) => p.isSample);
      if (onlySamples) {
        state.photos = new Array(need).fill(null);
        loaded.forEach((entry, i) => { if (i < need) state.photos[i] = entry; });
      } else {
        // Fill empty slots first, then overwrite from the start if user selects more than remaining gaps
        let nextFree = 0;
        for (const entry of loaded) {
          const emptyIdx = state.photos.indexOf(null);
          if (emptyIdx >= 0) state.photos[emptyIdx] = entry;
          else {
            state.photos[nextFree % need] = entry;
            nextFree++;
          }
        }
      }
      stopPreview();
      state.elapsed = 0;
      renderSlots();
      renderFrameAt(0);
      const totalFilled = activePhotos().length;
      if (totalFilled) {
        flashStatus(`✅ ${totalFilled} / ${need} photo(s) ready — drag to reorder or tap ✥ to frame!`);
        startPreview();
      }
    });
    $("rtDownloadBtn")?.addEventListener("click", async () => {
      const dl = $("rtDownloadBtn"), po = $("rtPostBtn"), st = $("rtStatus");
      dl.disabled = true; po.disabled = true;
      try {
        const { blob, mime, durationMs } = await renderAndExportBlob();
        const ext = mime.includes("mp4") ? "mp4" : "webm";
        const probedSec = await probeRtBlobDuration(blob);
        const secs = Math.max(1, Math.round(probedSec > 0 ? probedSec : (durationMs || state.activeTpl.duration * 1000) / 1000));
        const fname = `Chandragiri_${state.activeTpl.id}_${secs}s.${ext}`;
        if (window.CF_VIDEO_SAVE) {
          const saved = await window.CF_VIDEO_SAVE.saveVideoToPhone(blob, fname);
          st.textContent = saved && saved.cancelled
            ? "Save cancelled — tap Download anytime to save."
            : `✅ Full ${fmtMMSS(secs * 1000)} ${ext.toUpperCase()} Reel Saved!`;
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = fname;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
          st.textContent = `✅ Downloaded Full ${fmtMMSS(secs * 1000)} ${ext.toUpperCase()} Reel!`;
        }
        st.hidden = false;
      } catch (err) {
        st.textContent = `⚠️ ${err.message || "Export failed"}`; st.hidden = false;
      } finally {
        dl.disabled = false; po.disabled = false;
      }
    });
    $("rtPostBtn")?.addEventListener("click", async () => {
      const dl = $("rtDownloadBtn"), po = $("rtPostBtn"), st = $("rtStatus");
      dl.disabled = true; po.disabled = true;
      try {
        const tpl = state.activeTpl;
        const { blob, mime, durationMs } = await renderAndExportBlob();
        const secs = Math.max(1, Math.round((durationMs || tpl.duration * 1000) / 1000));
        const filledCount = Math.max(1, activePhotos().length || tpl.slots);
        const perSlotSec = Number((secs / filledCount).toFixed(2));
        const slotDurations = Array.from({ length: filledCount }, () => perSlotSec);
        if (typeof state.onPostReel === "function") {
          const creator = localStorage.getItem("cf_caller_name") || "Family Member";
          const rawCap = ($("rtCaptionInput").value || "").trim();
          const caption = rawCap || `${tpl.emoji} ${tpl.name} Reel!`;
          const safeAudioUrl = /^https:\/\//i.test(String(state.customAudioUrl || "")) ? state.customAudioUrl : "";
          const songTitle = state.customAudioName || ($("rtHeaderSongLbl") && $("rtHeaderSongLbl").textContent) || tpl.name;
          await state.onPostReel({
            blob,
            mime,
            creatorName: creator,
            caption,
            durationSec: secs,
            filterName: tpl.name,
            speed: 1,
            templateId: tpl.id,
            templateName: tpl.name,
            slotCount: tpl.slots,
            slotDurations,
            styleId: tpl.cat || "memories",
            showInReels: true,
            showInVideos: true,
            songData: {
              songTitle,
              artist: creator,
              audioUrl: safeAudioUrl,
              musicTrackId: state.trackId || tpl.defaultTrack || "festival",
              trimStart: Number(state.trimStart) || 0,
              trimEnd: Number(state.trimEnd) || secs,
            },
            sound: {
              name: songTitle,
              musicTrackId: state.trackId || tpl.defaultTrack || "festival",
              artist: creator,
              audioUrl: safeAudioUrl,
              trimStart: Number(state.trimStart) || 0,
              trimEnd: Number(state.trimEnd) || secs,
            },
          });
          closeStudio();
        }
      } catch (err) {
        st.textContent = `⚠️ ${err.message || "Post failed"}`; st.hidden = false;
      } finally {
        dl.disabled = false; po.disabled = false;
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindEvents);
  else bindEvents();

  window.CF_REELS_TEMPLATES = {
    list: () => TEMPLATES.slice(),
    openStudio,
    setPostHandler(fn) { state.onPostReel = fn; },
  };
})();
