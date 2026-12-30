/**
 * Chandragiri Family Video Maker — Pro Studio Engine
 * Provides:
 *  - Real-time canvas color grading filters (with 0-100% intensity blending)
 *  - Deterministic animated particle overlays (gold sparkles, marigold/rose petals,
 *    confetti bursts, floating hearts, film grain & light leaks)
 *  - One-click coordinated Theme Styles (filter + effect + frame + font)
 *  - Entrance ("Come In"), In-Frame Ken Burns Motion, and Exit ("Go Out") transforms
 *  - Synchronized on-video Song Lyrics parser, tap-to-sync helper & canvas renderer
 *  - 4K UHD export preset definitions & file-size estimation
 */
window.CF_VIDEO_PRO = (function () {
  "use strict";

  /* ==================== 1. Visual Filters ==================== */
  const FILTERS = [
    { id: "none", label: "None (Original)", icon: "✨", parts: [] },
    {
      id: "warm-golden",
      label: "Warm Golden (Festive)",
      icon: "🌅",
      parts: [
        { fn: "sepia", rest: 0, full: 0.25 },
        { fn: "saturate", rest: 1, full: 1.4 },
        { fn: "brightness", rest: 1, full: 1.05 },
      ],
    },
    {
      id: "vintage",
      label: "Vintage / Retro Memory",
      icon: "🎞️",
      parts: [
        { fn: "sepia", rest: 0, full: 0.55 },
        { fn: "contrast", rest: 1, full: 1.1 },
        { fn: "brightness", rest: 1, full: 0.95 },
      ],
    },
    {
      id: "teal-orange",
      label: "Cinematic Teal & Orange",
      icon: "🎬",
      parts: [
        { fn: "contrast", rest: 1, full: 1.25 },
        { fn: "saturate", rest: 1, full: 1.3 },
        { fn: "hue-rotate", rest: 0, full: -10, unit: "deg" },
      ],
    },
    {
      id: "bw",
      label: "Black & White Classic",
      icon: "🖤",
      parts: [
        { fn: "grayscale", rest: 0, full: 1 },
        { fn: "contrast", rest: 1, full: 1.2 },
      ],
    },
    {
      id: "vibrant",
      label: "Vibrant Celebration",
      icon: "🎉",
      parts: [
        { fn: "saturate", rest: 1, full: 1.6 },
        { fn: "contrast", rest: 1, full: 1.1 },
      ],
    },
    {
      id: "dreamy",
      label: "Soft Dreamy Glow",
      icon: "💫",
      parts: [
        { fn: "brightness", rest: 1, full: 1.12 },
        { fn: "contrast", rest: 1, full: 0.92 },
        { fn: "saturate", rest: 1, full: 1.15 },
      ],
    },
  ];

  function buildFilterString(filterId, intensityPct) {
    const f = FILTERS.find((x) => x.id === filterId);
    const amt = Math.max(0, Math.min(1, (intensityPct == null ? 100 : intensityPct) / 100));
    if (!f || !f.parts.length || amt <= 0.001) return "none";
    return f.parts
      .map((p) => {
        const val = p.rest + (p.full - p.rest) * amt;
        return `${p.fn}(${val.toFixed(3)}${p.unit || ""})`;
      })
      .join(" ");
  }

  /* ==================== 2. Animated Overlay Effects ==================== */
  const EFFECTS = [
    { id: "sparkles", label: "Gold Sparkles / Bokeh", icon: "✨" },
    { id: "petals", label: "Flower Petals (Marigold & Rose)", icon: "🌼" },
    { id: "confetti", label: "Celebration Confetti Burst", icon: "🎊" },
    { id: "hearts", label: "Heart Floaters", icon: "💖" },
    { id: "grain", label: "Film Grain / Light Leak", icon: "🎞️" },
  ];

  // Fast deterministic pseudo-random helper (0..1) so scrubbing & 4K export match frame-for-frame!
  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function drawEffects(ctx, W, H, tSec, activeEffects) {
    if (!activeEffects || !activeEffects.length) return;
    const scale = Math.min(W, H) / 1080;

    if (activeEffects.includes("sparkles")) {
      ctx.save();
      for (let i = 0; i < 34; i++) {
        const x0 = hash(i * 3.1) * W;
        const speed = 18 + hash(i * 7.7) * 32;
        const y = ((hash(i * 5.3) * H - tSec * speed * scale) % (H + 80) + (H + 80)) % (H + 80) - 40;
        const x = x0 + Math.sin(tSec * 1.1 + i) * 26 * scale;
        const r = (4 + hash(i * 2.9) * 14) * scale;
        const pulse = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * 2.4 + i * 1.7));
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255, 244, 196, ${pulse})`);
        g.addColorStop(0.45, `rgba(245, 193, 75, ${pulse * 0.55})`);
        g.addColorStop(1, "rgba(245, 193, 75, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (activeEffects.includes("petals")) {
      ctx.save();
      const palette = ["#F59E0B", "#EA580C", "#FB7185", "#E11D48", "#FACC15"];
      for (let i = 0; i < 28; i++) {
        const fallSpeed = 62 + hash(i * 11.3) * 58;
        const y = ((hash(i * 13.7) * H + tSec * fallSpeed * scale) % (H + 100)) - 50;
        const x =
          (hash(i * 17.1) * W + Math.sin(tSec * 1.6 + i * 2.1) * 52 * scale + W) % W;
        const rot = tSec * (1.2 + hash(i * 4.3) * 1.8) + i;
        const pw = (12 + hash(i * 9.1) * 10) * scale;
        const ph = pw * 0.58;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = palette[i % palette.length];
        ctx.beginPath();
        ctx.ellipse(0, 0, pw, ph, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    if (activeEffects.includes("confetti")) {
      ctx.save();
      const colors = ["#E11D74", "#F59E0B", "#2563EB", "#10B981", "#F43F5E", "#FDE047"];
      for (let i = 0; i < 42; i++) {
        const spd = 95 + hash(i * 6.2) * 90;
        const y = ((hash(i * 2.3) * H + tSec * spd * scale) % (H + 80)) - 40;
        const x = (hash(i * 8.4) * W + Math.sin(tSec * 2.3 + i) * 34 * scale + W) % W;
        const rw = (9 + hash(i * 3.7) * 9) * scale;
        const rh = rw * 0.55;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tSec * 3.2 + i * 1.4);
        ctx.fillStyle = colors[i % colors.length];
        ctx.globalAlpha = 0.88;
        ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
        ctx.restore();
      }
      ctx.restore();
    }

    if (activeEffects.includes("hearts")) {
      ctx.save();
      const colors = ["#F43F5E", "#EC4899", "#FB7185", "#FDA4AF"];
      for (let i = 0; i < 18; i++) {
        const spd = 48 + hash(i * 9.8) * 44;
        const y = ((hash(i * 4.5) * H - tSec * spd * scale) % (H + 90) + (H + 90)) % (H + 90) - 45;
        const x = hash(i * 15.2) * W + Math.sin(tSec * 1.4 + i) * 30 * scale;
        const sz = (14 + hash(i * 5.9) * 14) * scale;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sz / 30, sz / 30);
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.bezierCurveTo(-16, -2, -18, -14, -8, -16);
        ctx.bezierCurveTo(-3, -17, 0, -12, 0, -9);
        ctx.bezierCurveTo(0, -12, 3, -17, 8, -16);
        ctx.bezierCurveTo(18, -14, 16, -2, 0, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    if (activeEffects.includes("grain")) {
      // Warm cinematic light leak sweeping softly across top-left / edge
      ctx.save();
      const leakX = W * (0.18 + 0.14 * Math.sin(tSec * 0.55));
      const lg = ctx.createRadialGradient(leakX, H * 0.2, 0, leakX, H * 0.2, W * 0.52);
      lg.addColorStop(0, "rgba(255, 164, 72, 0.20)");
      lg.addColorStop(0.5, "rgba(220, 72, 52, 0.08)");
      lg.addColorStop(1, "rgba(255, 164, 72, 0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Subtle deterministic film grain speckles
      ctx.save();
      const frameSeed = Math.floor(tSec * 12);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      for (let i = 0; i < 65; i++) {
        const gx = hash(i * 1.9 + frameSeed * 0.7) * W;
        const gy = hash(i * 2.7 + frameSeed * 1.3) * H;
        ctx.fillRect(gx, gy, 2.2 * scale, 2.2 * scale);
      }
      ctx.restore();
    }
  }

  /* ==================== 3. Theme Styles ==================== */
  const THEMES = [
    {
      id: "wedding",
      label: "Telugu Wedding / Shubha Muhurtham",
      icon: "🪔",
      filter: "warm-golden",
      filterIntensity: 90,
      effects: ["petals"],
      frame: "ornate-gold",
      font: '"Noto Serif Telugu", "Cormorant Garamond", Georgia, serif',
      titleColor: "#FFF5D6",
      subColor: "#F6C956",
    },
    {
      id: "birthday",
      label: "Grand Birthday Bash",
      icon: "🎂",
      filter: "vibrant",
      filterIntensity: 90,
      effects: ["confetti"],
      frame: "festive-double",
      font: '"Kaushan Script", "Noto Serif Telugu", sans-serif',
      titleColor: "#FFFFFF",
      subColor: "#FDE047",
    },
    {
      id: "nostalgia",
      label: "Family Nostalgia",
      icon: "🎞️",
      filter: "vintage",
      filterIntensity: 85,
      effects: ["grain"],
      frame: "polaroid",
      font: '"Cormorant Garamond", "Noto Serif Telugu", Georgia, serif',
      titleColor: "#FFF8EB",
      subColor: "#E8C98F",
    },
    {
      id: "devotional",
      label: "Devotional / Traditional",
      icon: "🙏",
      filter: "dreamy",
      filterIntensity: 80,
      effects: ["sparkles"],
      frame: "temple-gold",
      font: '"Noto Serif Telugu", Georgia, serif',
      titleColor: "#FFF3C4",
      subColor: "#F5C14B",
    },
    {
      id: "minimal",
      label: "Clean Modern Minimal",
      icon: "🤍",
      filter: "none",
      filterIntensity: 0,
      effects: [],
      frame: "none",
      font: '"Plus Jakarta Sans", "Noto Sans Telugu", sans-serif',
      titleColor: "#FFFFFF",
      subColor: "#F3E5C2",
    },
  ];

  function drawThemeFrame(ctx, W, H, frameType) {
    if (!frameType || frameType === "none") return;
    const sc = Math.min(W, H) / 1080;
    ctx.save();
    if (frameType === "ornate-gold" || frameType === "temple-gold") {
      ctx.strokeStyle = frameType === "temple-gold" ? "rgba(255, 224, 130, 0.85)" : "rgba(243, 210, 139, 0.78)";
      ctx.lineWidth = 6 * sc;
      ctx.strokeRect(20 * sc, 20 * sc, W - 40 * sc, H - 40 * sc);
      ctx.lineWidth = 2 * sc;
      ctx.strokeRect(34 * sc, 34 * sc, W - 68 * sc, H - 68 * sc);
      // Corner diamonds
      const corners = [
        [34 * sc, 34 * sc],
        [W - 34 * sc, 34 * sc],
        [34 * sc, H - 34 * sc],
        [W - 34 * sc, H - 34 * sc],
      ];
      ctx.fillStyle = "#F5C14B";
      corners.forEach(([cx, cy]) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        const s = 10 * sc;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.restore();
      });
    } else if (frameType === "festive-double") {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
      ctx.lineWidth = 8 * sc;
      ctx.strokeRect(18 * sc, 18 * sc, W - 36 * sc, H - 36 * sc);
      ctx.strokeStyle = "rgba(245, 158, 11, 0.9)";
      ctx.lineWidth = 3 * sc;
      ctx.strokeRect(32 * sc, 32 * sc, W - 64 * sc, H - 64 * sc);
    } else if (frameType === "polaroid") {
      const b = 28 * sc;
      ctx.fillStyle = "#FFFDF8";
      ctx.fillRect(0, 0, W, b);
      ctx.fillRect(0, 0, b, H);
      ctx.fillRect(W - b, 0, b, H);
      ctx.fillRect(0, H - b * 2.1, W, b * 2.1);
    } else {
      ctx.strokeStyle = "rgba(243, 210, 139, 0.5)";
      ctx.lineWidth = 4 * sc;
      ctx.strokeRect(20 * sc, 20 * sc, W - 40 * sc, H - 40 * sc);
    }
    ctx.restore();
  }

  /* ==================== 4. Come & Go Photo Animations ==================== */
  const MOTION_IN = [
    { id: "fade", label: "Fade In" },
    { id: "slide-left", label: "Slide from Left" },
    { id: "slide-right", label: "Slide from Right" },
    { id: "slide-top", label: "Slide from Top" },
    { id: "slide-bottom", label: "Slide from Bottom" },
    { id: "zoom-pop", label: "Zoom Pop-In" },
    { id: "spin-scale", label: "Spin & Scale In" },
  ];

  const KEN_BURNS = [
    { id: "zoom-in", label: "Slow Zoom In" },
    { id: "zoom-out", label: "Slow Zoom Out" },
    { id: "pan-left", label: "Gentle Pan Left" },
    { id: "pan-right", label: "Gentle Pan Right" },
    { id: "none", label: "Still (No Drift)" },
  ];

  const MOTION_OUT = [
    { id: "fade", label: "Cross-Dissolve / Fade" },
    { id: "slide-left", label: "Slide Out Left" },
    { id: "slide-right", label: "Slide Out Right" },
    { id: "slide-up", label: "Slide Out Up" },
    { id: "slide-down", label: "Slide Out Down" },
    { id: "zoom-out", label: "Zoom Out" },
    { id: "wipe", label: "Wipe Transition" },
  ];

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInCubic(t) { return t * t * t; }

  /**
   * Computes transform parameters { tx, ty, scale, rotRad, alpha, wipeProgress }
   * for a slide at localT inside clipLen.
   */
  function computeSlideTransform(motion, localT, clipLen, W, H, hasPrev, hasNext) {
    const enterDur = Math.min(0.65, clipLen * 0.25);
    const exitDur = Math.min(0.6, clipLen * 0.22);
    const prog = Math.max(0, Math.min(1, localT / Math.max(0.1, clipLen)));

    let tx = 0, ty = 0, scale = 1, rotRad = 0, alpha = 1, wipe = 1;

    // 1. In-Frame Ken Burns Motion
    const kb = (motion && motion.kenBurns) || "zoom-in";
    if (kb === "zoom-in") scale *= 1.0 + 0.12 * prog;
    else if (kb === "zoom-out") scale *= 1.13 - 0.12 * prog;
    else if (kb === "pan-left") { scale *= 1.1; tx += (0.04 - 0.08 * prog) * W; }
    else if (kb === "pan-right") { scale *= 1.1; tx += (-0.04 + 0.08 * prog) * W; }

    // 2. Entrance ("Come In")
    if (hasPrev && localT < enterDur) {
      const p = easeOutCubic(Math.max(0, localT / enterDur));
      const mIn = (motion && motion.in) || "fade";
      if (mIn === "fade") alpha *= p;
      else if (mIn === "slide-left") tx += -(1 - p) * W;
      else if (mIn === "slide-right") tx += (1 - p) * W;
      else if (mIn === "slide-top") ty += -(1 - p) * H;
      else if (mIn === "slide-bottom") ty += (1 - p) * H;
      else if (mIn === "zoom-pop") { scale *= 0.65 + 0.35 * p; alpha *= Math.min(1, p * 1.4); }
      else if (mIn === "spin-scale") {
        scale *= 0.4 + 0.6 * p;
        rotRad += (1 - p) * -0.42;
        alpha *= Math.min(1, p * 1.5);
      }
    }

    // 3. Exit ("Go Out")
    if (hasNext && localT > clipLen - exitDur) {
      const q = easeInCubic(Math.max(0, Math.min(1, (localT - (clipLen - exitDur)) / exitDur)));
      const mOut = (motion && motion.out) || "fade";
      if (mOut === "fade") alpha *= 1 - q;
      else if (mOut === "slide-left") tx += -q * W;
      else if (mOut === "slide-right") tx += q * W;
      else if (mOut === "slide-up") ty += -q * H;
      else if (mOut === "slide-down") ty += q * H;
      else if (mOut === "zoom-out") { scale *= 1 + 0.25 * q; alpha *= 1 - q; }
      else if (mOut === "wipe") wipe = 1 - q;
    }

    return { tx, ty, scale, rotRad, alpha, wipe };
  }

  /* ==================== 5. Synchronized Song Lyrics Overlay ==================== */
  function parseLyricsText(raw) {
    const lines = String(raw || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return lines.map((line) => {
      const m = line.match(/^\[(\d{1,2}):(\d{2}(?:\.\d+)?)\]\s*(.*)$/);
      if (m) {
        return { time: Number(m[1]) * 60 + Number(m[2]), text: m[3].trim() };
      }
      return { time: null, text: line };
    });
  }

  function formatTimestampTag(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = Math.floor(s % 60);
    return `[${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}]`;
  }

  function getActiveLyricAt(parsed, tSec, totalDur) {
    if (!parsed || !parsed.length) return null;
    const anyTimed = parsed.some((l) => l.time !== null && !isNaN(l.time));
    if (anyTimed) {
      let best = null;
      let nextTime = totalDur;
      for (let i = 0; i < parsed.length; i++) {
        if (parsed[i].time !== null && parsed[i].time <= tSec) {
          best = parsed[i];
          const nxt = parsed.slice(i + 1).find((x) => x.time !== null);
          nextTime = nxt ? nxt.time : totalDur;
        }
      }
      if (!best) return null;
      const segDur = Math.max(0.8, nextTime - best.time);
      const prog = Math.max(0, Math.min(1, (tSec - best.time) / segDur));
      return { text: best.text, prog };
    }
    // Evenly distribute untimed lyrics across the video duration
    const seg = totalDur / parsed.length;
    const idx = Math.min(parsed.length - 1, Math.floor(tSec / Math.max(0.5, seg)));
    const local = tSec - idx * seg;
    return { text: parsed[idx].text, prog: Math.max(0, Math.min(1, local / Math.max(0.5, seg))) };
  }

  function drawLyricOverlay(ctx, W, H, tSec, totalDur, lyricsCfg) {
    if (!lyricsCfg || !lyricsCfg.enabled || !lyricsCfg.lines || !lyricsCfg.lines.length) return;
    const active = getActiveLyricAt(lyricsCfg.lines, tSec, totalDur);
    if (!active || !active.text) return;

    const sc = Math.min(W, H) / 1080;
    const fontSize = Math.round(44 * sc);
    const fontFamily =
      lyricsCfg.font === "sans"
        ? '"Plus Jakarta Sans", "Noto Sans Telugu", sans-serif'
        : lyricsCfg.font === "script"
        ? '"Kaushan Script", "Noto Serif Telugu", cursive'
        : '"Noto Serif Telugu", "Cormorant Garamond", Georgia, serif';

    let y = H * 0.78;
    if (lyricsCfg.position === "top") y = H * 0.16;
    if (lyricsCfg.position === "center") y = H * 0.5;

    ctx.save();
    // Smooth fade-in/out on each lyric transition
    const alpha = active.prog < 0.1 ? active.prog / 0.1 : active.prog > 0.9 ? (1 - active.prog) / 0.1 : 1;
    ctx.globalAlpha = Math.max(0.15, Math.min(1, alpha));
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const maxW = W - 120 * sc;
    const textWidth = Math.min(maxW, ctx.measureText(active.text).width);
    if (lyricsCfg.bgPill) {
      const padX = 34 * sc;
      const padY = 20 * sc;
      const rx = W / 2 - textWidth / 2 - padX;
      const ry = y - fontSize * 0.55 - padY * 0.5;
      const rw = textWidth + padX * 2;
      const rh = fontSize * 1.1 + padY;
      ctx.fillStyle = "rgba(10, 6, 12, 0.72)";
      ctx.beginPath();
      const rad = rh / 2;
      ctx.roundRect ? ctx.roundRect(rx, ry, rw, rh, rad) : ctx.rect(rx, ry, rw, rh);
      ctx.fill();
      ctx.strokeStyle = "rgba(245, 193, 75, 0.55)";
      ctx.lineWidth = 2.5 * sc;
      ctx.stroke();
    }

    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 12 * sc;
    ctx.fillStyle = lyricsCfg.color || "#FFFFFF";
    ctx.fillText(active.text, W / 2, y, maxW);
    ctx.restore();
  }

  /* ==================== 6. 4K UHD Export Presets ==================== */
  const EXPORT_PRESETS = [
    {
      id: "4k-30",
      label: "4K Ultra HD (3840×2160 • 30fps)",
      width: 3840,
      height: 2160,
      fps: 30,
      bps: 28000000,
      suffix: "4K",
      recommended: true,
    },
    {
      id: "4k-60",
      label: "4K Ultra HD Smooth (3840×2160 • 60fps)",
      width: 3840,
      height: 2160,
      fps: 60,
      bps: 35000000,
      suffix: "4K_60fps",
    },
    {
      id: "1080p-30",
      label: "1080p Full HD (1920×1080 • 30fps — Fast)",
      width: 1920,
      height: 1080,
      fps: 30,
      bps: 10000000,
      suffix: "1080p",
    },
    {
      id: "4k-vertical",
      label: "4K Vertical / Reels (2160×3840 • 30fps)",
      width: 2160,
      height: 3840,
      fps: 30,
      bps: 28000000,
      suffix: "4K_Vertical",
    },
  ];

  function estimateExportMB(presetId, durationSec) {
    const p = EXPORT_PRESETS.find((x) => x.id === presetId) || EXPORT_PRESETS[0];
    // Video bps + ~192 kbps audio overhead
    const bytes = ((p.bps + 192000) / 8) * Math.max(1, durationSec);
    return (bytes / (1024 * 1024)).toFixed(1);
  }

  return {
    FILTERS,
    EFFECTS,
    THEMES,
    MOTION_IN,
    KEN_BURNS,
    MOTION_OUT,
    EXPORT_PRESETS,
    buildFilterString,
    drawEffects,
    drawThemeFrame,
    computeSlideTransform,
    parseLyricsText,
    formatTimestampTag,
    drawLyricOverlay,
    estimateExportMB,
  };
})();
