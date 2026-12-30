/**
 * Chandragiri Family Video Maker — 20 Pro Canvas Transitions Engine
 * Renders all 20 zoom, dissolve, directional wipe & stylized transitions
 * directly onto any HTML5 <canvas> (live preview AND 1080p/720p HD export).
 *
 * Uses reusable offscreen scratch canvases so playback stays silky-smooth at 30fps!
 */
window.CF_TRANSITIONS_20 = (function () {
  "use strict";

  const CATEGORIES = [
    {
      id: "zoom",
      label: "Zoom & Scale Effects",
      icon: "🔍",
      items: [
        { id: "zoom-in-dissolve", name: "1. Zoom In Dissolve", desc: "Scale 1.0× → 1.35× cross-fade" },
        { id: "whip-zoom", name: "2. Whip Zoom (Crash)", desc: "Rapid exponential zoom + blur" },
        { id: "ken-burns-cut", name: "3. Ken Burns Continuous", desc: "Slow drift pan & zoom dissolve" },
        { id: "dolly-zoom", name: "4. Dolly Zoom (Vertigo)", desc: "Counter-scaling bg & subject" },
        { id: "zoom-blur-out", name: "5. Zoom Blur Out", desc: "Scale up + blur 0 → 18px fade" },
      ],
    },
    {
      id: "dissolve",
      label: "Smooth Fades & Dissolves",
      icon: "🌫️",
      items: [
        { id: "cross-dissolve", name: "6. Cross Dissolve", desc: "Classic silky alpha fade" },
        { id: "fade-black", name: "7. Fade to Black / White", desc: "Dip through solid black or white" },
        { id: "luma-fade", name: "8. Luma Fade", desc: "Bright highlights dissolve first" },
        { id: "film-burn", name: "9. Film Burn / Light Leak", desc: "Warm golden orange screen flare" },
        { id: "blur-dissolve", name: "10. Blur Dissolve (Focus)", desc: "Pull focus 0 → 20px → 0px" },
      ],
    },
    {
      id: "wipe",
      label: "Directional Slides & Wipes",
      icon: "↔️",
      items: [
        { id: "smooth-push", name: "11. Smooth Slide / Push", desc: "Ease-in-out cubic push slide" },
        { id: "whip-pan", name: "12. Whip Pan (Swish)", desc: "Fast horizontal swipe + blur" },
        { id: "iris-wipe", name: "13. Iris Wipe (Circle)", desc: "Classic shrinking/expanding circle" },
        { id: "spin-zoom", name: "14. Spin / Rotate Zoom", desc: "Rotate ±180° + scale swap" },
        { id: "curtain-wipe", name: "15. Curtain / Split Wipe", desc: "Center stage curtains part open" },
      ],
    },
    {
      id: "stylized",
      label: "Stylized & Dynamic",
      icon: "⚡",
      items: [
        { id: "flash-strobe", name: "16. Flash / White Strobe", desc: "Beat-drop crisp white flash" },
        { id: "glitch-rgb", name: "17. Glitch / RGB Split", desc: "Screen-blended RGB slice static" },
        { id: "pixelate-mosaic", name: "18. Pixelate / Mosaic Out", desc: "Mini-canvas 32×18 block dissolve" },
        { id: "ripple-wave", name: "19. Ripple / Water Wave", desc: "Sine-wave displaced image strips" },
        { id: "vignette-close", name: "20. Vignette Close", desc: "Dark corners sweep in & open" },
      ],
    },
  ];

  const ALL_ITEMS = CATEGORIES.flatMap((c) => c.items);

  // Reusable scratch canvases (allocated lazily, resized only when W/H changes)
  let bufA = null, ctxA = null;
  let bufB = null, ctxB = null;
  let miniC = null, miniCtx = null;

  function ensureBufs(W, H) {
    if (!bufA) {
      bufA = document.createElement("canvas");
      ctxA = bufA.getContext("2d");
      bufB = document.createElement("canvas");
      ctxB = bufB.getContext("2d");
      miniC = document.createElement("canvas");
      miniCtx = miniC.getContext("2d");
    }
    if (bufA.width !== W || bufA.height !== H) {
      bufA.width = W; bufA.height = H;
      bufB.width = W; bufB.height = H;
    }
  }

  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeExp = (t) => (t < 0.5 ? Math.pow(2, 10 * t - 5) / 2 : (2 - Math.pow(2, -10 * t + 5)) / 2);
  const hash = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  function drawScaled(ctx, src, W, H, scale, dx = 0, dy = 0, rot = 0, alpha = 1, blurPx = 0) {
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    if (blurPx > 0.25) {
      try { ctx.filter = `blur(${blurPx.toFixed(1)}px)`; } catch {}
    }
    ctx.translate(W / 2 + dx, H / 2 + dy);
    if (rot) ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.drawImage(src, -W / 2, -H / 2, W, H);
    ctx.restore();
  }

  /**
   * Renders transition `id` at progress `p` (0..1) from `drawFrom(targetCtx)` to `drawTo(targetCtx)`.
   */
  function render(ctx, W, H, id, pRaw, drawFrom, drawTo, opts = {}) {
    const p = clamp01(pRaw);
    const e = easeInOut(p);
    const sc = Math.min(W, H) / 1080;
    const dir = opts.direction || "left"; // left | right | top | bottom
    const fadeColor = opts.fadeColor || "#000000";

    ensureBufs(W, H);
    ctxA.clearRect(0, 0, W, H);
    ctxB.clearRect(0, 0, W, H);
    drawFrom(ctxA);
    drawTo(ctxB);

    ctx.save();
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);

    switch (id) {
      /* -------- Category 1: Zoom & Scale Effects -------- */
      case "zoom-in-dissolve": {
        drawScaled(ctx, bufA, W, H, 1 + 0.35 * e, 0, 0, 0, 1 - e);
        drawScaled(ctx, bufB, W, H, 1.12 - 0.12 * e, 0, 0, 0, e);
        break;
      }
      case "whip-zoom": {
        const ez = easeExp(p);
        const blur = Math.sin(p * Math.PI) * 18 * sc;
        if (p < 0.5) {
          drawScaled(ctx, bufA, W, H, 1 + ez * 1.4, 0, 0, 0, 1, blur);
        } else {
          drawScaled(ctx, bufB, W, H, 2.2 - ez * 1.2, 0, 0, 0, 1, blur);
        }
        break;
      }
      case "ken-burns-cut": {
        drawScaled(ctx, bufA, W, H, 1.08 + 0.07 * e, -24 * e * sc, -12 * e * sc, 0, 1 - e);
        drawScaled(ctx, bufB, W, H, 1.0 + 0.08 * e, (1 - e) * 24 * sc, (1 - e) * 12 * sc, 0, e);
        break;
      }
      case "dolly-zoom": {
        // Background warps opposite direction to centered foreground subject frame!
        const bgScale = 1.4 - 0.4 * e;
        const fgScale = 1.0 + 0.18 * e;
        const src = p < 0.5 ? bufA : bufB;
        const other = p < 0.5 ? bufB : bufA;
        const blend = p < 0.5 ? 0 : (p - 0.5) * 2;
        drawScaled(ctx, bufA, W, H, bgScale, 0, 0, 0, 1 - e, 6 * sc);
        drawScaled(ctx, bufB, W, H, bgScale, 0, 0, 0, e, 6 * sc);
        ctx.save();
        ctx.beginPath();
        const fw = W * 0.62, fh = H * 0.66;
        ctx.rect((W - fw) / 2, (H - fh) / 2, fw, fh);
        ctx.clip();
        drawScaled(ctx, src, W, H, fgScale, 0, 0, 0, 1);
        if (blend > 0) drawScaled(ctx, other, W, H, fgScale, 0, 0, 0, blend * 0.15);
        ctx.restore();
        break;
      }
      case "zoom-blur-out": {
        drawScaled(ctx, bufB, W, H, 1.0, 0, 0, 0, 1);
        drawScaled(ctx, bufA, W, H, 1 + 0.48 * e, 0, 0, 0, 1 - e, 18 * e * sc);
        break;
      }

      /* -------- Category 2: Smooth Fades & Dissolves -------- */
      case "cross-dissolve": {
        drawScaled(ctx, bufA, W, H, 1, 0, 0, 0, 1 - e);
        drawScaled(ctx, bufB, W, H, 1, 0, 0, 0, e);
        break;
      }
      case "fade-black": {
        ctx.fillStyle = fadeColor;
        ctx.fillRect(0, 0, W, H);
        if (p < 0.5) {
          drawScaled(ctx, bufA, W, H, 1, 0, 0, 0, 1 - p * 2);
        } else {
          drawScaled(ctx, bufB, W, H, 1, 0, 0, 0, (p - 0.5) * 2);
        }
        break;
      }
      case "luma-fade": {
        // Fast highlight-first luminance dissolve using downscaled luma mask!
        const lw = 160, lh = Math.max(90, Math.round((160 * H) / W));
        if (miniC.width !== lw || miniC.height !== lh) {
          miniC.width = lw; miniC.height = lh;
        }
        miniCtx.drawImage(bufA, 0, 0, lw, lh);
        const img = miniCtx.getImageData(0, 0, lw, lh);
        const d = img.data;
        const thresh = (1 - e) * 285 - 15;
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          d[i + 3] = lum > thresh ? Math.max(0, Math.min(255, (lum - thresh) * 6)) : 0;
        }
        miniCtx.putImageData(img, 0, 0);

        ctx.drawImage(bufA, 0, 0, W, H);
        // Apply mask onto incoming bufB using destination-in on ctxA reuse
        ctx.save();
        ctx.globalAlpha = e;
        ctx.drawImage(bufB, 0, 0, W, H);
        ctx.restore();
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.45;
        ctx.drawImage(miniC, 0, 0, W, H);
        ctx.restore();
        break;
      }
      case "film-burn": {
        if (p < 0.5) ctx.drawImage(bufA, 0, 0, W, H);
        else ctx.drawImage(bufB, 0, 0, W, H);
        const flare = Math.sin(p * Math.PI);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const cx = W * (0.2 + 0.6 * e);
        const cy = H * (0.3 + 0.35 * Math.sin(p * Math.PI));
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * (0.45 + 0.5 * flare));
        g.addColorStop(0, `rgba(255, 255, 240, ${0.92 * flare})`);
        g.addColorStop(0.32, `rgba(255, 190, 11, ${0.78 * flare})`);
        g.addColorStop(0.68, `rgba(255, 140, 0, ${0.65 * flare})`);
        g.addColorStop(1, "rgba(255, 100, 0, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        break;
      }
      case "blur-dissolve": {
        const bOut = 20 * e * sc;
        const bIn = 20 * (1 - e) * sc;
        drawScaled(ctx, bufA, W, H, 1, 0, 0, 0, 1 - e, bOut);
        drawScaled(ctx, bufB, W, H, 1, 0, 0, 0, e, bIn);
        break;
      }

      /* -------- Category 3: Directional Slides & Wipes -------- */
      case "smooth-push": {
        if (dir === "right") {
          ctx.drawImage(bufA, e * W, 0, W, H);
          ctx.drawImage(bufB, (e - 1) * W, 0, W, H);
        } else if (dir === "top") {
          ctx.drawImage(bufA, 0, -e * H, W, H);
          ctx.drawImage(bufB, 0, (1 - e) * H, W, H);
        } else if (dir === "bottom") {
          ctx.drawImage(bufA, 0, e * H, W, H);
          ctx.drawImage(bufB, 0, (e - 1) * H, W, H);
        } else {
          ctx.drawImage(bufA, -e * W, 0, W, H);
          ctx.drawImage(bufB, (1 - e) * W, 0, W, H);
        }
        break;
      }
      case "whip-pan": {
        const blur = Math.sin(p * Math.PI) * 16 * sc;
        drawScaled(ctx, bufA, W, H, 1.03, -e * W, 0, 0, 1, blur);
        drawScaled(ctx, bufB, W, H, 1.03, (1 - e) * W, 0, 0, 1, blur);
        break;
      }
      case "iris-wipe": {
        const maxR = Math.hypot(W / 2, H / 2) * 1.05;
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.beginPath();
        if (p < 0.5) {
          ctx.arc(W / 2, H / 2, Math.max(0, maxR * (1 - p * 2)), 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(bufA, 0, 0, W, H);
        } else {
          ctx.arc(W / 2, H / 2, Math.max(0, maxR * ((p - 0.5) * 2)), 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(bufB, 0, 0, W, H);
        }
        ctx.restore();
        break;
      }
      case "spin-zoom": {
        if (p < 0.5) {
          const q = p * 2;
          drawScaled(ctx, bufA, W, H, Math.max(0.1, 1 - 0.9 * q), 0, 0, q * Math.PI, 1 - q * 0.4);
        } else {
          const q = (p - 0.5) * 2;
          drawScaled(ctx, bufB, W, H, 0.1 + 0.9 * q, 0, 0, -(1 - q) * Math.PI, 0.6 + 0.4 * q);
        }
        break;
      }
      case "curtain-wipe": {
        // Incoming sits underneath while split halves of outgoing part like curtains!
        ctx.drawImage(bufB, 0, 0, W, H);
        const halfW = W / 2;
        const slide = e * halfW;
        ctx.drawImage(bufA, 0, 0, halfW, H, -slide, 0, halfW, H);
        ctx.drawImage(bufA, halfW, 0, halfW, H, halfW + slide, 0, halfW, H);
        break;
      }

      /* -------- Category 4: Stylized & Dynamic -------- */
      case "flash-strobe": {
        ctx.drawImage(p < 0.5 ? bufA : bufB, 0, 0, W, H);
        const dist = Math.abs(p - 0.5) * 2;
        const flashAlpha = Math.max(0, 1 - dist * 1.45);
        if (flashAlpha > 0.01) {
          ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
        break;
      }
      case "glitch-rgb": {
        const intensity = Math.sin(p * Math.PI);
        const base = p < 0.5 ? bufA : bufB;
        ctx.drawImage(base, 0, 0, W, H);
        const off = intensity * 26 * sc;

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.55 * intensity;
        ctx.drawImage(base, off, 0, W, H);
        ctx.fillStyle = "rgba(255,0,70,0.22)";
        ctx.fillRect(0, 0, W, H);
        ctx.restore();

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.55 * intensity;
        ctx.drawImage(base, -off, 0, W, H);
        ctx.fillStyle = "rgba(0,220,255,0.22)";
        ctx.fillRect(0, 0, W, H);
        ctx.restore();

        // Horizontal slice glitch bands
        const seed = Math.floor(p * 18);
        for (let i = 0; i < 6; i++) {
          const sy = Math.floor(hash(i * 4.1 + seed) * H);
          const sh = Math.max(8, Math.floor((14 + hash(i * 7.3 + seed) * 44) * sc));
          const sx = (hash(i * 9.7 + seed) - 0.5) * 90 * intensity * sc;
          ctx.drawImage(base, 0, sy, W, sh, sx, sy, W, sh);
        }
        break;
      }
      case "pixelate-mosaic": {
        const src = p < 0.5 ? bufA : bufB;
        const amt = Math.sin(p * Math.PI); // peaks at 1.0 at midpoint!
        const mw = Math.max(32, Math.round(W * (1 - amt * 0.965)));
        const mh = Math.max(18, Math.round(H * (1 - amt * 0.965)));
        if (miniC.width !== mw || miniC.height !== mh) {
          miniC.width = mw; miniC.height = mh;
        }
        miniCtx.imageSmoothingEnabled = false;
        miniCtx.drawImage(src, 0, 0, mw, mh);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(miniC, 0, 0, mw, mh, 0, 0, W, H);
        ctx.imageSmoothingEnabled = true;
        break;
      }
      case "ripple-wave": {
        const src = p < 0.5 ? bufA : bufB;
        const amp = Math.sin(p * Math.PI) * 34 * sc;
        const stripH = Math.max(6, Math.round(12 * sc));
        ctx.drawImage(p < 0.5 ? bufB : bufA, 0, 0, W, H);
        for (let y = 0; y < H; y += stripH) {
          const dx = Math.sin(y * 0.025 + p * 10) * amp;
          ctx.drawImage(src, 0, y, W, stripH, dx, y, W, stripH);
        }
        break;
      }
      case "vignette-close": {
        const src = p < 0.5 ? bufA : bufB;
        ctx.drawImage(src, 0, 0, W, H);
        const maxR = Math.hypot(W / 2, H / 2) * 1.15;
        const r = p < 0.5 ? maxR * (1 - p * 2) : maxR * ((p - 0.5) * 2);
        const g = ctx.createRadialGradient(W / 2, H / 2, Math.max(0, r * 0.25), W / 2, H / 2, Math.max(1, r));
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(0,0,0,1)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        break;
      }

      default: {
        drawScaled(ctx, bufA, W, H, 1, 0, 0, 0, 1 - e);
        drawScaled(ctx, bufB, W, H, 1, 0, 0, 0, e);
      }
    }

    ctx.restore();
  }

  return { CATEGORIES, ALL_ITEMS, render };
})();
