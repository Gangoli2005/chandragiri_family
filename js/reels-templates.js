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
    "assets/cards/bday-1-royal-blue-gold.jpg",
    "assets/cover-kalyani-seenu.jpg",
    "assets/cards/bday-2-rose-pink-gold.jpg",
    "assets/cover-venky-kalavathi.jpg",
    "assets/cards/card-festival.jpg",
    "assets/cover-nandini-anandh.jpg",
    "assets/cards/bday-3-emerald-gold.jpg",
    "assets/cover-kumari-ashok.jpg",
    "assets/cards/card-anniversary.jpg",
    "assets/cover-kanaka-subramanyam.jpg",
    "assets/cards/bday-4-purple-lavender.jpg",
    "assets/family-founders.jpg",
    "assets/cards/bday-5-marigold-festive.jpg",
    "assets/cards/card-birthday.jpg",
    "assets/cards/card-welcome.jpg",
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
    } else if (m === "split-dual" && nextImg) {
      const slide = Math.min(1, localP * 2.5);
      drawCoverImg(ctx, img, (1 - slide) * -cw * 0.4, 0, cw, ch / 2 - 4, 1.1, 0, 0);
      drawCoverImg(ctx, nextImg, (1 - slide) * cw * 0.4, ch / 2 + 4, cw, ch / 2 - 4, 1.1, 0, 0);
      ctx.fillStyle = "#fde68a"; ctx.fillRect(0, ch / 2 - 4, cw, 8);
    } else if (m === "cube-spin" || m === "page-flip") {
      const angle = Math.min(Math.PI, Math.max(0, (localP - 0.6) / 0.4) * Math.PI);
      const sx = Math.max(0.08, Math.abs(Math.cos(angle)));
      const show = angle > Math.PI / 2 && nextImg ? nextImg : img;
      ctx.translate(cw / 2, ch / 2); ctx.scale(sx, 1);
      drawCoverImg(ctx, show, -cw / 2, -ch / 2, cw, ch, 1.08, 0, 0);
    } else if (m === "iris-wipe") {
      drawCoverImg(ctx, nextImg || img, 0, 0, cw, ch, 1.08, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.arc(cw / 2, ch / 2, Math.hypot(cw, ch) * 0.55 * Math.min(1, localP * 1.4), 0, Math.PI * 2); ctx.clip();
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.06 + localP * 0.12, 0, 0); ctx.restore();
    } else if (m === "film-strip") {
      const offY = -ch * 0.15 + localP * ch * 0.3;
      ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, cw, ch);
      drawCoverImg(ctx, img, 56, offY + 40, cw - 112, ch * 0.48, 1.06, 0, 0);
      drawCoverImg(ctx, nextImg || img, 56, offY + ch * 0.54, cw - 112, ch * 0.48, 1.06, 0, 0);
      ctx.fillStyle = "#f59e0b";
      for (let y = 16; y < ch; y += 54) { ctx.fillRect(14, y, 24, 30); ctx.fillRect(cw - 38, y, 24, 30); }
    } else if (m === "mirror-duo") {
      drawCoverImg(ctx, img, 0, 0, cw, ch * 0.55, 1.08 + localP * 0.08, -0.2 + localP * 0.4, 0);
      ctx.save(); ctx.translate(0, ch); ctx.scale(1, -0.82); ctx.globalAlpha = 0.6;
      drawCoverImg(ctx, img, 0, 0, cw, ch * 0.55, 1.08 + localP * 0.08, -0.2 + localP * 0.4, 0); ctx.restore();
    } else if (m === "royal-arch" || m === "toran-reveal" || m === "floral-wreath") {
      ctx.fillStyle = "#2b0d1b"; ctx.fillRect(0, 0, cw, ch);
      ctx.save(); ctx.beginPath(); ctx.arc(cw / 2, ch * 0.34, cw * 0.38, Math.PI, 0); ctx.lineTo(cw * 0.88, ch * 0.84); ctx.lineTo(cw * 0.12, ch * 0.84); ctx.closePath();
      ctx.lineWidth = 10; ctx.strokeStyle = "#f0c060"; ctx.stroke(); ctx.clip();
      drawCoverImg(ctx, img, cw * 0.12, ch * 0.1, cw * 0.76, ch * 0.76, 1.18 - 0.14 * localP, 0, 0); ctx.restore();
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
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.06 + localP * 0.1, 0, 0.12 - localP * 0.24);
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
      drawCoverImg(ctx, nextImg || img, 0, 0, cw, ch, 1.06, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0);
      for (let y = 0; y <= ch; y += 64) ctx.lineTo(Math.max(0, cw - waveX + Math.sin(y * 0.012 + globalT * 3) * 48), y);
      ctx.lineTo(0, ch); ctx.closePath(); ctx.clip();
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.12 - 0.06 * localP, 0, 0); ctx.restore();
    } else if (m === "candle-glow") {
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.08 + 0.08 * localP, 0, -0.08 + 0.16 * localP);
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
      drawCoverImg(ctx, img, cw * 0.13, ch / 2 - cw * 0.37, cw * 0.74, cw * 0.74, 1.08 + localP * 0.1, 0, 0); ctx.restore();
    } else if (m === "collage-2x2" || m === "mosaic-zoom") {
      const cells = [[0, 0], [cw / 2, 0], [0, ch / 2], [cw / 2, ch / 2]];
      cells.forEach(([x, y], i) => { const src = (state.photos[i] && state.photos[i].img) || img; drawCoverImg(ctx, src, x + 4, y + 4, cw / 2 - 8, ch / 2 - 8, 1.06 + localP * 0.1, 0, 0); });
    } else if (m === "couple-merge" && nextImg) {
      const p = Math.min(1, localP * 2);
      drawCoverImg(ctx, img, -cw * 0.25 * (1 - p), 0, cw / 2 - 3, ch, 1.1, 0, 0);
      drawCoverImg(ctx, nextImg, cw / 2 + 3 + cw * 0.25 * (1 - p), 0, cw / 2 - 3, ch, 1.1, 0, 0);
    } else if (m === "stack-3panel") {
      for (let i = 0; i < 3; i++) { const src = (state.photos[i] && state.photos[i].img) || img; drawCoverImg(ctx, src, 0, (ch / 3) * i + 3, cw, ch / 3 - 6, 1.06 + localP * 0.08, (i % 2 ? -0.2 : 0.2) * localP, 0); }
    } else if (m === "velvet-curtain") {
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.16 - 0.14 * localP, 0, 0);
      const open = Math.min(1, localP * 2.2) * (cw / 2);
      ctx.fillStyle = "#4a0f22"; ctx.fillRect(0, 0, cw / 2 - open, ch); ctx.fillRect(cw / 2 + open, 0, cw / 2 - open, ch);
    } else if (m === "sepia-bloom") {
      ctx.filter = `sepia(${Math.max(0, 1 - localP * 1.4).toFixed(2)}) saturate(${(0.8 + localP * 0.5).toFixed(2)})`;
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.04 + 0.16 * localP, 0, 0);
    } else if (m === "rgb-glitch") {
      const shift = Math.sin(globalT * 28) * 10;
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.12, 0, 0);
      ctx.globalAlpha = 0.28; drawCoverImg(ctx, img, shift, 0, cw, ch, 1.12, 0, 0); ctx.globalAlpha = 1;
    } else if (m === "neon-pulse") {
      drawCoverImg(ctx, img, 0, 0, cw, ch, 1.08 + 0.1 * localP, 0, 0);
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
        drawCoverImg(ctx, img, -cw / 2, -ch / 2, cw, ch, zoom, px, py);
      } else {
        drawCoverImg(ctx, img, 0, 0, cw, ch, zoom, px, py);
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
