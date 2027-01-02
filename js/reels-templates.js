/**
 * Chandragiri Family — 40 Built-In Animated Photo-to-Video Reels Templates
 * Categories: Birthday (10), Wedding & Anniversary (10), Telugu Festivals (10), Memories & Beat-Sync (10)
 * Rich canvas animations: Ken Burns Zoom In, Zoom Out Reveal, Pan Left/Right/Diagonal,
 * Beat-Drop Pulse Zoom, Spin/Tilt Sway, Split-Screen Collage, Polaroid/Gold Frame Drop-In,
 * Cross-Dissolve / White Flash / Push Transitions, and live Particle Overlays!
 */
(function () {
  "use strict";

  const TEMPLATES = [
    // ==================== BIRTHDAY (10) ====================
    { id: "bday-01", name: "Golden Birthday Pop", cat: "birthday", emoji: "🎂", slots: 4, duration: 15, motion: "kenburns-in", transition: "cross-dissolve", particle: "confetti", filter: "saturate(1.22) brightness(1.06)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#9d174d,#d97706)" },
    { id: "bday-02", name: "Confetti Beat Drop", cat: "birthday", emoji: "🎉", slots: 6, duration: 18, motion: "beat-pulse", transition: "white-flash", particle: "confetti", filter: "contrast(1.12) saturate(1.3)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#db2777,#7c3aed)" },
    { id: "bday-03", name: "Balloon Zoom Reveal", cat: "birthday", emoji: "🎈", slots: 5, duration: 18, motion: "zoom-out", transition: "push-up", particle: "sparkles", filter: "brightness(1.08) saturate(1.18)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#2563eb,#ec4899)" },
    { id: "bday-04", name: "Polaroid Cake Story", cat: "birthday", emoji: "🍰", slots: 5, duration: 20, motion: "polaroid", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.14) brightness(1.06)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#b45309,#f43f5e)" },
    { id: "bday-05", name: "Twin Party Collage", cat: "birthday", emoji: "🥳", slots: 6, duration: 18, motion: "collage-2", transition: "push-left", particle: "confetti", filter: "saturate(1.28)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#0891b2,#f59e0b)" },
    { id: "bday-06", name: "Candlelight Glow", cat: "birthday", emoji: "🕯️", slots: 4, duration: 16, motion: "pan-diag", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.22) brightness(1.05)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#78350f,#fbbf24)" },
    { id: "bday-07", name: "Happy Spin Reels", cat: "birthday", emoji: "🎁", slots: 6, duration: 18, motion: "spin-tilt", transition: "white-flash", particle: "confetti", filter: "contrast(1.1) saturate(1.25)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#be123c,#f59e0b)" },
    { id: "bday-08", name: "Kids Joy Montage", cat: "birthday", emoji: "🧁", slots: 8, duration: 24, motion: "beat-pulse", transition: "push-right", particle: "confetti", filter: "brightness(1.08) saturate(1.3)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#0ea5e9,#10b981)" },
    { id: "bday-09", name: "Royal Milestone Gold", cat: "birthday", emoji: "👑", slots: 5, duration: 20, motion: "kenburns-in", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.18) contrast(1.08) saturate(1.15)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#451a03,#d97706)" },
    { id: "bday-10", name: "Birthday Wishes Slide", cat: "birthday", emoji: "💖", slots: 6, duration: 20, motion: "pan-left", transition: "push-down", particle: "petals", filter: "brightness(1.06) saturate(1.18)", defaultTrack: "birthday", grad: "linear-gradient(135deg,#9f1239,#fb7185)" },

    // ==================== WEDDING & ANNIVERSARY (10) ====================
    { id: "wed-01", name: "Shubha Muhurtham", cat: "wedding", emoji: "💍", slots: 6, duration: 24, motion: "kenburns-in", transition: "cross-dissolve", particle: "petals", filter: "sepia(0.24) saturate(1.28) brightness(1.05)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#7c2d12,#d97706)" },
    { id: "wed-02", name: "Rose Petals Romance", cat: "wedding", emoji: "🌹", slots: 5, duration: 20, motion: "zoom-out", transition: "cross-dissolve", particle: "petals", filter: "brightness(1.06) saturate(1.2)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#881337,#e11d48)" },
    { id: "wed-03", name: "Royal Pelli Frame", cat: "wedding", emoji: "👰", slots: 6, duration: 24, motion: "polaroid", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.2) contrast(1.08)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#701a75,#d97706)" },
    { id: "wed-04", name: "Anniversary Duet", cat: "wedding", emoji: "💕", slots: 6, duration: 20, motion: "collage-2", transition: "white-flash", particle: "petals", filter: "brightness(1.06) saturate(1.15)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#9d174d,#fb7185)" },
    { id: "wed-05", name: "Mangalyam Sparkle", cat: "wedding", emoji: "✨", slots: 4, duration: 16, motion: "pan-diag", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.28) saturate(1.3) brightness(1.06)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#92400e,#fbbf24)" },
    { id: "wed-06", name: "Forever Couple Sway", cat: "wedding", emoji: "💑", slots: 5, duration: 20, motion: "spin-tilt", transition: "cross-dissolve", particle: "petals", filter: "brightness(1.07) contrast(1.04)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#be185d,#b45309)" },
    { id: "wed-07", name: "Silver Jubilee Film", cat: "wedding", emoji: "🥂", slots: 8, duration: 28, motion: "pan-right", transition: "push-left", particle: "sparkles", filter: "sepia(0.18) contrast(1.1)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#334155,#d97706)" },
    { id: "wed-08", name: "Golden Vows Beat", cat: "wedding", emoji: "💛", slots: 6, duration: 20, motion: "beat-pulse", transition: "white-flash", particle: "sparkles", filter: "saturate(1.22) brightness(1.05)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#713f12,#eab308)" },
    { id: "wed-09", name: "Blessings & Garlands", cat: "wedding", emoji: "🌸", slots: 5, duration: 20, motion: "kenburns-in", transition: "push-up", particle: "marigold", filter: "sepia(0.18) saturate(1.26)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#9a3412,#f472b6)" },
    { id: "wed-10", name: "Mandapam Cinema", cat: "wedding", emoji: "🎊", slots: 8, duration: 30, motion: "pan-left", transition: "cross-dissolve", particle: "petals", filter: "contrast(1.12) saturate(1.2)", defaultTrack: "wedding", grad: "linear-gradient(135deg,#7c2d12,#be185d)" },

    // ==================== TELUGU FESTIVALS (10) ====================
    { id: "fest-01", name: "Sankranti Muggu Joy", cat: "festival", emoji: "🪁", slots: 6, duration: 20, motion: "kenburns-in", transition: "push-up", particle: "marigold", filter: "saturate(1.38) brightness(1.05)", defaultTrack: "festival", grad: "linear-gradient(135deg,#c2410c,#f59e0b)" },
    { id: "fest-02", name: "Diwali Diya Glow", cat: "festival", emoji: "🪔", slots: 5, duration: 18, motion: "zoom-out", transition: "cross-dissolve", particle: "sparkles", filter: "contrast(1.14) saturate(1.3) brightness(1.06)", defaultTrack: "festival", grad: "linear-gradient(135deg,#451a03,#ea580c)" },
    { id: "fest-03", name: "Ugadi Pachadi Colors", cat: "festival", emoji: "🌿", slots: 6, duration: 20, motion: "pan-diag", transition: "push-left", particle: "marigold", filter: "saturate(1.32) brightness(1.06)", defaultTrack: "festival", grad: "linear-gradient(135deg,#15803d,#d97706)" },
    { id: "fest-04", name: "Dussehra Shakti Beat", cat: "festival", emoji: "🔥", slots: 6, duration: 18, motion: "beat-pulse", transition: "white-flash", particle: "sparkles", filter: "contrast(1.18) saturate(1.35)", defaultTrack: "festival", grad: "linear-gradient(135deg,#991b1b,#f59e0b)" },
    { id: "fest-05", name: "Vinayaka Chavithi", cat: "festival", emoji: "🙏", slots: 5, duration: 20, motion: "polaroid", transition: "cross-dissolve", particle: "marigold", filter: "sepia(0.18) saturate(1.25)", defaultTrack: "carnatic", grad: "linear-gradient(135deg,#9a3412,#fbbf24)" },
    { id: "fest-06", name: "Temple Bell Montage", cat: "festival", emoji: "🔔", slots: 6, duration: 22, motion: "pan-right", transition: "cross-dissolve", particle: "petals", filter: "sepia(0.24) contrast(1.08)", defaultTrack: "carnatic", grad: "linear-gradient(135deg,#7c2d12,#0f4c5c)" },
    { id: "fest-07", name: "Bathukamma Blooms", cat: "festival", emoji: "🌼", slots: 6, duration: 20, motion: "spin-tilt", transition: "push-right", particle: "petals", filter: "saturate(1.42) brightness(1.05)", defaultTrack: "festival", grad: "linear-gradient(135deg,#be123c,#eab308)" },
    { id: "fest-08", name: "Pongal Harvest Split", cat: "festival", emoji: "🌾", slots: 6, duration: 18, motion: "collage-2", transition: "push-down", particle: "marigold", filter: "saturate(1.3)", defaultTrack: "festival", grad: "linear-gradient(135deg,#a16207,#16a34a)" },
    { id: "fest-09", name: "Festival Lights Flash", cat: "festival", emoji: "✨", slots: 8, duration: 24, motion: "beat-pulse", transition: "white-flash", particle: "sparkles", filter: "contrast(1.16) brightness(1.08)", defaultTrack: "festival", grad: "linear-gradient(135deg,#1e3a8a,#f59e0b)" },
    { id: "fest-10", name: "Varalakshmi Blessings", cat: "festival", emoji: "🪷", slots: 5, duration: 20, motion: "kenburns-in", transition: "cross-dissolve", particle: "marigold", filter: "sepia(0.2) saturate(1.22) brightness(1.06)", defaultTrack: "carnatic", grad: "linear-gradient(135deg,#831843,#d97706)" },

    // ==================== FAMILY MEMORIES & TRENDING BEAT-SYNC (10) ====================
    { id: "mem-01", name: "Trending Beat Cut", cat: "memories", emoji: "⚡", slots: 8, duration: 16, motion: "beat-pulse", transition: "white-flash", particle: "none", filter: "contrast(1.18) saturate(1.22)", defaultTrack: "festival", grad: "linear-gradient(135deg,#0f172a,#ef4444)" },
    { id: "mem-02", name: "Warm Family Reunion", cat: "memories", emoji: "👨‍👩‍👧‍👦", slots: 6, duration: 22, motion: "kenburns-in", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.14) brightness(1.06)", defaultTrack: "memories", grad: "linear-gradient(135deg,#0f4c5c,#d97706)" },
    { id: "mem-03", name: "Vintage Film Roll", cat: "memories", emoji: "🎞️", slots: 6, duration: 24, motion: "pan-left", transition: "push-left", particle: "none", filter: "sepia(0.45) contrast(1.12)", defaultTrack: "memories", grad: "linear-gradient(135deg,#292524,#b45309)" },
    { id: "mem-04", name: "Polaroid Scrapbook", cat: "memories", emoji: "📷", slots: 5, duration: 20, motion: "polaroid", transition: "cross-dissolve", particle: "sparkles", filter: "brightness(1.04) saturate(1.12)", defaultTrack: "memories", grad: "linear-gradient(135deg,#1e3a5f,#d97706)" },
    { id: "mem-05", name: "Cinematic Zoom Out", cat: "memories", emoji: "🎬", slots: 5, duration: 18, motion: "zoom-out", transition: "white-flash", particle: "none", filter: "contrast(1.2) saturate(0.92)", defaultTrack: "memories", grad: "linear-gradient(135deg,#0f172a,#0284c7)" },
    { id: "mem-06", name: "Duo Collage Memories", cat: "memories", emoji: "🖼️", slots: 6, duration: 20, motion: "collage-2", transition: "push-up", particle: "sparkles", filter: "saturate(1.16) brightness(1.04)", defaultTrack: "memories", grad: "linear-gradient(135deg,#065f46,#d97706)" },
    { id: "mem-07", name: "Classic B&W Tribute", cat: "memories", emoji: "🖤", slots: 5, duration: 22, motion: "kenburns-in", transition: "cross-dissolve", particle: "none", filter: "grayscale(1) contrast(1.25)", defaultTrack: "memories", grad: "linear-gradient(135deg,#111827,#475569)" },
    { id: "mem-08", name: "Road Trip Sway", cat: "memories", emoji: "🚗", slots: 6, duration: 18, motion: "spin-tilt", transition: "push-right", particle: "none", filter: "contrast(1.14) saturate(1.28)", defaultTrack: "festival", grad: "linear-gradient(135deg,#0369a1,#10b981)" },
    { id: "mem-09", name: "Golden Hour Drift", cat: "memories", emoji: "🌅", slots: 5, duration: 20, motion: "pan-diag", transition: "cross-dissolve", particle: "sparkles", filter: "sepia(0.24) saturate(1.26) brightness(1.06)", defaultTrack: "memories", grad: "linear-gradient(135deg,#9a3412,#ec4899)" },
    { id: "mem-10", name: "Speed Flash Recap", cat: "memories", emoji: "🔥", slots: 8, duration: 15, motion: "beat-pulse", transition: "white-flash", particle: "confetti", filter: "contrast(1.15) saturate(1.3)", defaultTrack: "festival", grad: "linear-gradient(135deg,#4c1d95,#f97316)" },
  ];

  const MOTION_LABELS = {
    "kenburns-in": "Ken Burns Zoom",
    "zoom-out": "Zoom Out Reveal",
    "pan-left": "Pan Left",
    "pan-right": "Pan Right",
    "pan-diag": "3D Diagonal Drift",
    "beat-pulse": "Beat-Drop Pulse",
    "spin-tilt": "Spin / Tilt Sway",
    "collage-2": "Split Collage",
    "polaroid": "Gold Polaroid",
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
    photos: [], // array of { img: Image, url: string }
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

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  const SAMPLE_PHOTOS = [
    "assets/cover-all-together.jpg",
    "assets/hero-banner.jpg",
    "assets/cover-radha-balaji.jpg",
    "assets/cover-kalyani-seenu.jpg",
    "assets/cover-venky-kalavathi.jpg",
    "assets/cover-nandini-anandh.jpg",
    "assets/cover-kumari-ashok.jpg",
    "assets/family-founders.jpg",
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
      const particleSym = t.particle === "confetti" ? "🎉" : t.particle === "petals" ? "🌸" : t.particle === "sparkles" ? "✨" : "";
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
    if (!row || !state.activeTpl) return;
    const need = state.activeTpl.slots;
    if (lbl) lbl.textContent = `Selected ${state.photos.length} / ${need} Photos`;
    const boxes = [];
    for (let i = 0; i < need; i++) {
      const p = state.photos[i];
      boxes.push(p ? `<div class="rt-slot-box"><img src="${p.url}" alt="" /></div>` : `<div class="rt-slot-box">${i + 1}</div>`);
    }
    row.innerHTML = boxes.join("");
  }

  /* ==================== Canvas Rendering Engine (10 Motions + 6 Transitions + 4 Particles) ==================== */
  function drawCoverImg(ctx, img, dx, dy, dw, dh, zoom, panX, panY) {
    if (!img || !img.naturalWidth) return;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const ir = iw / ih, dr = dw / dh;
    let bw = iw, bh = ih;
    if (ir > dr) bw = ih * dr;
    else bh = iw / dr;
    const sw = bw / zoom, sh = bh / zoom;
    const maxOX = (iw - sw) / 2, maxOY = (ih - sh) / 2;
    const sx = Math.max(0, Math.min(iw - sw, maxOX + panX * maxOX));
    const sy = Math.max(0, Math.min(ih - sh, maxOY + panY * maxOY));
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function drawSlide(ctx, img, nextImg, tpl, cw, ch, localP, globalT) {
    ctx.save();
    ctx.filter = tpl.filter && tpl.filter !== "none" ? tpl.filter : "none";
    const m = tpl.motion;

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
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.15, 0, 0);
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
      drawCoverImg(ctx, img, -cw * 0.39, -ch * 0.33, cw * 0.78, ch * 0.58, 1.05 + localP * 0.08, 0, 0);
      ctx.fillStyle = "#7c2d12";
      ctx.font = "700 28px Poppins, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(tpl.name, 0, ch * 0.31);
      ctx.restore();
    } else if (m === "collage-2" && nextImg) {
      drawCoverImg(ctx, img, 0, 0, cw, ch / 2 - 4, 1.06 + localP * 0.12, -0.3 + localP * 0.6, 0);
      drawCoverImg(ctx, nextImg, 0, ch / 2 + 4, cw, ch / 2 - 4, 1.18 - localP * 0.12, 0.3 - localP * 0.6, 0);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(0, ch / 2 - 4, cw, 8);
    } else {
      let zoom = 1.0, px = 0, py = 0, rot = 0;
      if (m === "kenburns-in") { zoom = 1.0 + 0.25 * localP; px = -0.25 + 0.5 * localP; }
      else if (m === "zoom-out") { zoom = 1.3 - 0.3 * localP; }
      else if (m === "pan-left") { zoom = 1.2; px = 0.7 - 1.4 * localP; }
      else if (m === "pan-right") { zoom = 1.2; px = -0.7 + 1.4 * localP; }
      else if (m === "pan-diag") { zoom = 1.24; px = -0.6 + 1.2 * localP; py = -0.6 + 1.2 * localP; }
      else if (m === "beat-pulse") { const beat = Math.abs(Math.sin(globalT * Math.PI * 1.9)); zoom = 1.06 + 0.16 * beat; }
      else if (m === "spin-tilt") { zoom = 1.18 + 0.08 * localP; rot = Math.sin(localP * Math.PI * 2) * (4 * Math.PI / 180); }

      if (rot) {
        ctx.translate(cw / 2, ch / 2);
        ctx.rotate(rot);
        drawCoverImg(ctx, img, -cw / 2, -ch / 2, cw, ch, zoom, px, py);
      } else {
        drawCoverImg(ctx, img, 0, 0, cw, ch, zoom, px, py);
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
      }
    }
    ctx.restore();
  }

  function renderFrameAt(elapsedSec) {
    const cv = $("rtCanvas");
    const tpl = state.activeTpl;
    if (!cv || !tpl) return;
    const ctx = cv.getContext("2d");
    const cw = cv.width, ch = cv.height;
    const photos = state.photos;
    const count = Math.max(1, photos.length || tpl.slots);
    const perSlide = tpl.duration / count;
    const idx = Math.floor((elapsedSec % tpl.duration) / perSlide);
    const localT = (elapsedSec % tpl.duration) - idx * perSlide;
    const localP = Math.min(1, localT / perSlide);
    const transDur = Math.min(0.45, perSlide * 0.28);

    const img = photos.length ? photos[idx % photos.length].img : null;
    const nextImg = photos.length > 1 ? photos[(idx + 1) % photos.length].img : null;

    ctx.clearRect(0, 0, cw, ch);
    drawSlide(ctx, img, nextImg, tpl, cw, ch, localP, elapsedSec);

    // Smooth transitions at the end of each slide
    if (nextImg && localT > perSlide - transDur) {
      const tp = (localT - (perSlide - transDur)) / transDur;
      if (tpl.transition === "white-flash") {
        ctx.fillStyle = `rgba(255,255,255,${Math.sin(tp * Math.PI) * 0.85})`;
        ctx.fillRect(0, 0, cw, ch);
      } else if (tpl.transition === "cross-dissolve") {
        ctx.save(); ctx.globalAlpha = tp; drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, elapsedSec); ctx.restore();
      } else if (tpl.transition === "push-left") {
        ctx.save(); ctx.translate(cw * (1 - tp), 0); drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, elapsedSec); ctx.restore();
      } else if (tpl.transition === "push-right") {
        ctx.save(); ctx.translate(-cw * (1 - tp), 0); drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, elapsedSec); ctx.restore();
      } else if (tpl.transition === "push-up") {
        ctx.save(); ctx.translate(0, ch * (1 - tp)); drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, elapsedSec); ctx.restore();
      } else if (tpl.transition === "push-down") {
        ctx.save(); ctx.translate(0, -ch * (1 - tp)); drawSlide(ctx, nextImg, img, tpl, cw, ch, 0, elapsedSec); ctx.restore();
      }
    }

    drawParticles(ctx, tpl.particle, cw, ch, elapsedSec);
  }

  /* ==================== Audio Playback & Video Export ==================== */
  function stopAudio() {
    if (state.audioEl) { try { state.audioEl.pause(); } catch {} state.audioEl = null; }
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
      if (tEnd > tStart) {
        el.ontimeupdate = () => {
          if (el.currentTime >= tEnd) { el.currentTime = tStart; el.play().catch(() => {}); }
        };
      }
      try {
        const src = state.audioCtx.createMediaElementSource(el);
        const g = state.audioCtx.createGain();
        g.gain.value = 0.9;
        src.connect(g);
        g.connect(state.audioCtx.destination);
        if (forExport && state.audioDest) g.connect(state.audioDest);
        el.play().catch(() => {});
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

  async function renderAndExportBlob() {
    const tpl = state.activeTpl;
    const cv = $("rtCanvas");
    const status = $("rtStatus");
    if (!tpl || !cv) throw new Error("No template selected");
    if (!state.photos.length) throw new Error(`Please add at least 1 photo (recommended ${tpl.slots})!`);
    stopPreview();

    const audioTrack = await startAudio(true);
    const stream = cv.captureStream(30);
    const tracks = [...stream.getVideoTracks()];
    if (audioTrack) tracks.push(audioTrack);
    const combined = new MediaStream(tracks);
    const mime = ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
      .find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";

    return new Promise((resolve, reject) => {
      const chunks = [];
      let rec;
      try {
        rec = mime ? new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 4_500_000 }) : new MediaRecorder(combined);
      } catch (err) { stopAudio(); return reject(err); }
      rec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
      rec.onerror = (ev) => { stopAudio(); reject(ev.error || new Error("Export error")); };
      rec.onstop = () => {
        stopAudio();
        const usedMime = rec.mimeType || mime || "video/webm";
        resolve({ blob: new Blob(chunks, { type: usedMime }), mime: usedMime });
      };
      rec.start(200);
      const t0 = performance.now();
      const total = tpl.duration;
      const tick = setInterval(() => {
        const elapsed = (performance.now() - t0) / 1000;
        renderFrameAt(Math.min(total, elapsed));
        if (status) {
          status.textContent = `⏳ Creating Reel… ${Math.min(100, Math.round((elapsed / total) * 100))}%`;
          status.hidden = false;
        }
        if (elapsed >= total) {
          clearInterval(tick);
          setTimeout(() => { try { if (rec.state !== "inactive") rec.stop(); } catch {} }, 120);
        }
      }, 33);
    });
  }

  function openStudio(tplId) {
    const tpl = TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    stopPreview();
    state.activeTpl = tpl;
    state.photos = [];
    state.trackId = tpl.defaultTrack || "festival";
    state.customAudioUrl = "";
    state.elapsed = 0;
    $("rtStudioName").textContent = `${tpl.emoji} ${tpl.name}`;
    $("rtStudioMeta").textContent = `${tpl.slots} Photos • ${tpl.duration}s • ${MOTION_LABELS[tpl.motion] || tpl.motion}`;
    $("rtMusicSelect").value = state.trackId;
    $("rtStatus").textContent = "▶️ Live sample preview playing! Tap '+ Add Photos' to drop in your own photos.";
    $("rtStatus").hidden = false;
    $("rtStudioModal").hidden = false;

    // Auto-load real sample photos so user immediately sees & hears the full beat-synced preview!
    const need = Math.min(tpl.slots, 6);
    Promise.all(
      Array.from({ length: need }, (_, i) => new Promise((resolve) => {
        const url = SAMPLE_PHOTOS[i % SAMPLE_PHOTOS.length];
        const img = new Image();
        img.onload = () => resolve({ url, img, isSample: true });
        img.onerror = () => resolve(null);
        img.src = url;
      }))
    ).then((loaded) => {
      if (state.activeTpl !== tpl) return;
      if (state.photos.length === 0) {
        state.photos = loaded.filter(Boolean);
        renderSlots();
        startPreview();
      }
    });
  }

  function closeStudio() {
    stopPreview();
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
      if (state.playing) startAudio(false);
    });
    $("rtOpenMusicPickerBtn")?.addEventListener("click", () => {
      if (window.CF_REELS_MUSIC_PICKER) {
        window.CF_REELS_MUSIC_PICKER.open((picked) => {
          state.trimStart = Number(picked.trimStart) || 0;
          state.trimEnd = Number(picked.trimEnd) || 0;
          if (picked.audioUrl) {
            state.customAudioUrl = picked.audioUrl;
            state.customAudioName = picked.name;
          } else {
            state.customAudioUrl = "";
            state.trackId = picked.musicTrackId || state.trackId;
            const sel = $("rtMusicSelect");
            if (sel) sel.value = state.trackId;
          }
          const rng = state.trimEnd > state.trimStart ? ` (${Math.floor(state.trimStart / 60)}:${String(Math.floor(state.trimStart % 60)).padStart(2, "0")}–${Math.floor(state.trimEnd / 60)}:${String(Math.floor(state.trimEnd % 60)).padStart(2, "0")})` : "";
          $("rtStatus").textContent = `🎵 Selected: ${picked.name}${rng}`;
          $("rtStatus").hidden = false;
          if (state.playing) startAudio(false);
        }, { preferredDur: state.activeTpl ? state.activeTpl.duration : 18 });
      }
    });
    $("rtCustomAudioInput")?.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      state.customAudioUrl = URL.createObjectURL(f);
      state.customAudioName = f.name;
      $("rtStatus").textContent = `🎵 Custom audio loaded: ${f.name}`;
      $("rtStatus").hidden = false;
    });
    $("rtPhotoInput")?.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length || !state.activeTpl) return;
      const loaded = await Promise.all(files.slice(0, state.activeTpl.slots).map((f) => new Promise((res) => {
        const url = URL.createObjectURL(f);
        const img = new Image();
        img.onload = () => res({ img, url });
        img.onerror = () => res(null);
        img.src = url;
      })));
      stopPreview();
      state.elapsed = 0;
      state.photos = loaded.filter(Boolean);
      renderSlots();
      renderFrameAt(0);
      if (state.photos.length) {
        $("rtStatus").textContent = `✅ Loaded ${state.photos.length} photo(s) — live preview playing on the left!`;
        $("rtStatus").hidden = false;
        startPreview();
      }
    });
    $("rtDownloadBtn")?.addEventListener("click", async () => {
      const dl = $("rtDownloadBtn"), po = $("rtPostBtn"), st = $("rtStatus");
      dl.disabled = true; po.disabled = true;
      try {
        const { blob, mime } = await renderAndExportBlob();
        const ext = mime.includes("mp4") ? "mp4" : "webm";
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `Chandragiri_${state.activeTpl.id}.${ext}`;
        document.body.appendChild(a); a.click(); a.remove();
        st.textContent = "✅ Downloaded HD Reel!"; st.hidden = false;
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
        const { blob, mime } = await renderAndExportBlob();
        if (typeof state.onPostReel === "function") {
          const creator = localStorage.getItem("cf_caller_name") || "Family Member";
          const caption = ($("rtCaptionInput").value || "").trim() || `${state.activeTpl.emoji} ${state.activeTpl.name} Reel!`;
          await state.onPostReel({
            blob,
            mime,
            creatorName: creator,
            caption,
            durationSec: state.activeTpl.duration,
            filterName: state.activeTpl.name,
            speed: 1,
            sound: { name: state.activeTpl.name, musicTrackId: state.trackId, artist: creator },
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
