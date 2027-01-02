/**
 * Chandragiri Family — Luxury Champagne-Gold Card Studio (#DFC798 → #C3A367)
 *  - Vertical 9:16 WhatsApp Status (1080×1920, default) & Standard Landscape (1600×1000)
 *  - Client-side AI Portrait Cutout / Background Removal via MediaPipe Selfie Segmentation
 *    (with graceful soft-feather fallback if offline or CORS-restricted) + soft drop shadow
 *  - 3D glossy metallic gold balloons, heart balloons, rings, diyas, toran garlands & lotus motifs
 *  - Great Vibes / Playfair Display Italic white script headlines + ribbon banners
 *  - One-tap PNG download & direct WhatsApp Share (navigator.share with image file on mobile!)
 */
(function () {
  "use strict";

  const PRESETS = {
    birthday: {
      label: "Birthday",
      headline: "Happy Birthday",
      ribbon: "TO YOU",
      defaultWish: "May your day sparkle with joy, laughter, good health & endless blessings!",
      teDefault: "పుట్టినరోజు శుభాకాంక్షలు!",
    },
    anniversary: {
      label: "Anniversary",
      headline: "Happy Anniversary",
      ribbon: "FOREVER TOGETHER",
      defaultWish: "Celebrating love, grace & another golden year of togetherness!",
      teDefault: "పెళ్లి రోజు శుభాకాంక్షలు!",
    },
    festival: {
      label: "Festival",
      headline: "Happy Sankranti",
      ribbon: "FESTIVE WISHES",
      defaultWish: "May warm lights, prosperity & joyful togetherness fill every home!",
      teDefault: "పండుగ శుభాకాంక్షలు!",
    },
    ceremony: {
      label: "Ceremony",
      headline: "Blessed Wishes",
      ribbon: "ELDERS' BLESSINGS",
      defaultWish: "With heartfelt blessings, love & warmth from every generation of our family.",
      teDefault: "శుభాశీస్సులు!",
    },
  };

  const FESTIVALS = [
    { label: "Happy Sankranti", te: "సంక్రాంతి శుభాకాంక్షలు!" },
    { label: "Happy Ugadi", te: "ఉగాది శుభాకాంక్షలు!" },
    { label: "Happy Diwali", te: "దీపావళి శుభాకాంక్షలు!" },
    { label: "Happy Dussehra", te: "దసరా శుభాకాంక్షలు!" },
    { label: "Happy Vinayaka Chavithi", te: "వినాయక చవితి శుభాకాంక్షలు!" },
  ];

  const $ = (id) => document.getElementById(id);

  const state = {
    occasion: "birthday",
    aspect: "9:16", // "9:16" (1080×1920) | "16:10" (1600×1000)
    memberId: "bday-3-Gangoli",
    name: "Gangoli",
    headline: "Happy Birthday",
    ribbon: "TO YOU",
    wish: PRESETS.birthday.defaultWish,
    wishTe: PRESETS.birthday.teDefault,
    // Photo & AI cutout state
    origImg: null,
    cutoutCanvas: null,
    cutoutKey: "",
    removeBg: true,
    zoom: 1.0,
    posX: 0, // -40..40
    posY: 0, // -40..40
    segmenter: null,
    segLoading: false,
    segPromise: null,
  };

  /* ==================== Fonts Ready & Image Loader ==================== */
  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      if (/^https?:\/\//i.test(src) && !src.startsWith(location.origin)) {
        img.crossOrigin = "anonymous";
      }
      img.onload = () => resolve(img);
      img.onerror = () => {
        // Retry without crossOrigin if remote blocks CORS (still usable without pixel readback)
        if (img.crossOrigin) {
          const img2 = new Image();
          img2.onload = () => resolve(img2);
          img2.onerror = () => resolve(null);
          img2.src = src;
        } else {
          resolve(null);
        }
      };
      img.src = src;
    });
  }

  /* ==================== Client-Side AI Background Removal (MediaPipe) ==================== */
  function setBgStatus(text) {
    const el = $("lgcBgStatus");
    if (el) el.textContent = text;
  }

  function loadMediaPipeScript() {
    if (typeof window.SelfieSegmentation === "function") return Promise.resolve(true);
    return new Promise((resolve) => {
      const existing = document.querySelector('script[data-mp-seg]');
      if (existing) {
        existing.addEventListener("load", () => resolve(true));
        existing.addEventListener("error", () => resolve(false));
        return;
      }
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js";
      s.crossOrigin = "anonymous";
      s.dataset.mpSeg = "1";
      s.onload = () => resolve(typeof window.SelfieSegmentation === "function");
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  async function ensureSegmenter() {
    if (state.segmenter) return state.segmenter;
    if (state.segPromise) return state.segPromise;
    state.segPromise = (async () => {
      setBgStatus("✨ Loading AI background remover…");
      const ok = await loadMediaPipeScript();
      if (!ok) {
        setBgStatus("ℹ️ Offline mode — showing soft blended portrait");
        return null;
      }
      const seg = new window.SelfieSegmentation({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`,
      });
      seg.setOptions({ modelSelection: 0, selfieMode: false });
      state.segmenter = seg;
      return seg;
    })();
    return state.segPromise;
  }

  async function runCutoutForCurrentImage() {
    if (!state.origImg) {
      state.cutoutCanvas = null;
      return;
    }
    const key = state.origImg.src || `img_${state.origImg.naturalWidth}x${state.origImg.naturalHeight}`;
    if (state.cutoutCanvas && state.cutoutKey === key) return;
    if (!state.removeBg) return;

    try {
      const seg = await ensureSegmenter();
      if (!seg) return;
      setBgStatus("✂️ Removing photo background cleanly…");

      const iw = state.origImg.naturalWidth || state.origImg.width;
      const ih = state.origImg.naturalHeight || state.origImg.height;
      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(iw, ih));
      const tw = Math.max(64, Math.round(iw * scale));
      const th = Math.max(64, Math.round(ih * scale));

      const tmp = document.createElement("canvas");
      tmp.width = tw;
      tmp.height = th;
      const tctx = tmp.getContext("2d");
      tctx.drawImage(state.origImg, 0, 0, tw, th);

      const maskCanvas = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("timeout")), 14000);
        seg.onResults((results) => {
          clearTimeout(timer);
          if (!results || !results.segmentationMask) {
            resolve(null);
            return;
          }
          const out = document.createElement("canvas");
          out.width = tw;
          out.height = th;
          const octx = out.getContext("2d");
          octx.clearRect(0, 0, tw, th);
          // Soft edge feather for clean luxury cutout
          try { octx.filter = "blur(1.5px)"; } catch {}
          octx.drawImage(results.segmentationMask, 0, 0, tw, th);
          try { octx.filter = "none"; } catch {}
          octx.globalCompositeOperation = "source-in";
          octx.drawImage(tmp, 0, 0, tw, th);
          octx.globalCompositeOperation = "source-over";
          resolve(out);
        });
        seg.send({ image: tmp }).catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
      });

      if (maskCanvas) {
        state.cutoutCanvas = maskCanvas;
        state.cutoutKey = key;
        setBgStatus("✅ Background removed! Seamless cutout ready.");
        drawCard();
      } else {
        setBgStatus("ℹ️ Using soft-blended portrait (no person detected).");
      }
    } catch {
      setBgStatus("ℹ️ Using soft-blended portrait (cross-origin or slow network).");
      state.cutoutCanvas = null;
    }
  }

  /* ==================== 3D Glossy Metallic Accents Renderer ==================== */
  function drawSparkles(ctx, W, H, seed = 1) {
    ctx.save();
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 73.1 + seed * 19) % 100) / 100;
      const ry = ((i * 41.7 + seed * 11) % 100) / 100;
      // Bias shimmer softly near corners & upper half
      const cornerBias = (rx < 0.25 || rx > 0.72 || ry < 0.3 || ry > 0.8);
      if (!cornerBias && i % 3 !== 0) continue;
      const x = rx * W;
      const y = ry * H;
      const sz = (i % 5 === 0 ? 11 : i % 3 === 0 ? 6 : 3.5) * (Math.min(W, H) / 1000);
      ctx.globalAlpha = 0.28 + (i % 4) * 0.16;
      if (i % 5 === 0) {
        // 4-point luxury star sparkle
        ctx.fillStyle = "#FFFDF5";
        ctx.beginPath();
        ctx.moveTo(x, y - sz * 1.4);
        ctx.quadraticCurveTo(x, y, x + sz * 1.4, y);
        ctx.quadraticCurveTo(x, y, x, y + sz * 1.4);
        ctx.quadraticCurveTo(x, y, x - sz * 1.4, y);
        ctx.quadraticCurveTo(x, y, x, y - sz * 1.4);
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(x, y, 0, x, y, sz * 1.8);
        g.addColorStop(0, "rgba(255,253,240,0.95)");
        g.addColorStop(1, "rgba(255,240,190,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, sz * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawGlossyBalloon(ctx, cx, cy, rx, ry, rotDeg, tone, stringLen) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rotDeg * Math.PI) / 180);

    // Subtle curled metallic ribbon string
    ctx.save();
    ctx.strokeStyle = "rgba(130, 96, 38, 0.55)";
    ctx.lineWidth = Math.max(2, rx * 0.032);
    ctx.beginPath();
    ctx.moveTo(0, ry + rx * 0.08);
    ctx.bezierCurveTo(-rx * 0.28, ry + stringLen * 0.35, rx * 0.28, ry + stringLen * 0.65, -rx * 0.08, ry + stringLen);
    ctx.stroke();
    ctx.restore();

    // Soft cast shadow behind balloon
    ctx.save();
    ctx.shadowColor = "rgba(74, 52, 16, 0.32)";
    ctx.shadowBlur = rx * 0.42;
    ctx.shadowOffsetX = rx * 0.14;
    ctx.shadowOffsetY = ry * 0.18;

    // 3D metallic gradient body
    const g = ctx.createRadialGradient(-rx * 0.32, -ry * 0.36, rx * 0.08, 0, 0, Math.max(rx, ry) * 1.15);
    if (tone === "pearl") {
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.32, "#FFF8EC");
      g.addColorStop(0.68, "#E7D6B6");
      g.addColorStop(1, "#BFA16E");
    } else if (tone === "bronze") {
      g.addColorStop(0, "#FFF0C2");
      g.addColorStop(0.28, "#D4A34C");
      g.addColorStop(0.68, "#9E6D20");
      g.addColorStop(1, "#5C3C0A");
    } else {
      g.addColorStop(0, "#FFFDF2");
      g.addColorStop(0.24, "#F6DE99");
      g.addColorStop(0.58, "#CEA14A");
      g.addColorStop(0.86, "#9A6E1E");
      g.addColorStop(1, "#C99F4F");
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Knot triangle
    ctx.fillStyle = tone === "pearl" ? "#C5A876" : "#8B621A";
    ctx.beginPath();
    ctx.moveTo(-rx * 0.1, ry - rx * 0.02);
    ctx.lineTo(rx * 0.1, ry - rx * 0.02);
    ctx.lineTo(0, ry + rx * 0.14);
    ctx.closePath();
    ctx.fill();

    // Glossy specular window reflection
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.beginPath();
    ctx.ellipse(-rx * 0.36, -ry * 0.34, rx * 0.22, ry * 0.34, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rim backlight bounce
    ctx.save();
    ctx.strokeStyle = "rgba(255, 248, 220, 0.45)";
    ctx.lineWidth = Math.max(1.5, rx * 0.025);
    ctx.beginPath();
    ctx.arc(0, 0, rx * 0.9, 0.4, 1.35);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawHeartBalloon(ctx, cx, cy, sz, rotDeg, tone) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rotDeg * Math.PI) / 180);

    // String
    ctx.strokeStyle = "rgba(130, 96, 38, 0.5)";
    ctx.lineWidth = Math.max(2, sz * 0.022);
    ctx.beginPath();
    ctx.moveTo(0, sz * 0.85);
    ctx.quadraticCurveTo(-sz * 0.2, sz * 1.4, sz * 0.1, sz * 2.1);
    ctx.stroke();

    ctx.shadowColor = "rgba(80, 52, 16, 0.3)";
    ctx.shadowBlur = sz * 0.35;
    ctx.shadowOffsetY = sz * 0.12;
    const g = ctx.createRadialGradient(-sz * 0.25, -sz * 0.3, sz * 0.06, 0, 0, sz * 1.25);
    if (tone === "pearl") {
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.45, "#F9EEDB");
      g.addColorStop(1, "#CBB181");
    } else {
      g.addColorStop(0, "#FFF9DE");
      g.addColorStop(0.32, "#ECC978");
      g.addColorStop(0.75, "#B7852B");
      g.addColorStop(1, "#7B5312");
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, sz * 0.85);
    ctx.bezierCurveTo(-sz * 1.15, sz * 0.2, -sz * 1.15, -sz * 0.8, 0, -sz * 0.22);
    ctx.bezierCurveTo(sz * 1.15, -sz * 0.8, sz * 1.15, sz * 0.2, 0, sz * 0.85);
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Specular shine
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.ellipse(-sz * 0.38, -sz * 0.22, sz * 0.16, sz * 0.24, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawIntertwinedRings(ctx, cx, cy, r) {
    ctx.save();
    ctx.shadowColor = "rgba(92, 62, 16, 0.34)";
    ctx.shadowBlur = r * 0.28;
    const drawRing = (x) => {
      const g = ctx.createLinearGradient(x - r, cy - r, x + r, cy + r);
      g.addColorStop(0, "#FFF6D1");
      g.addColorStop(0.45, "#D9A94E");
      g.addColorStop(1, "#7F5412");
      ctx.strokeStyle = g;
      ctx.lineWidth = r * 0.22;
      ctx.beginPath();
      ctx.arc(x, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    };
    drawRing(cx - r * 0.52);
    drawRing(cx + r * 0.52);
    ctx.restore();
  }

  function drawBrassDiya(ctx, cx, cy, sz) {
    ctx.save();
    ctx.translate(cx, cy);
    // Warm glow halo
    const halo = ctx.createRadialGradient(0, -sz * 0.45, 2, 0, -sz * 0.45, sz * 1.6);
    halo.addColorStop(0, "rgba(255, 240, 170, 0.92)");
    halo.addColorStop(0.45, "rgba(245, 168, 36, 0.32)");
    halo.addColorStop(1, "rgba(245, 168, 36, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -sz * 0.45, sz * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Flame
    ctx.fillStyle = "#FFF7C2";
    ctx.beginPath();
    ctx.moveTo(0, -sz * 0.98);
    ctx.quadraticCurveTo(sz * 0.28, -sz * 0.42, 0, -sz * 0.16);
    ctx.quadraticCurveTo(-sz * 0.28, -sz * 0.42, 0, -sz * 0.98);
    ctx.fill();

    // Brass bowl
    const bg = ctx.createLinearGradient(-sz, -sz * 0.1, sz, sz * 0.55);
    bg.addColorStop(0, "#FFE08A");
    bg.addColorStop(0.5, "#B67919");
    bg.addColorStop(1, "#694106");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-sz * 0.95, -sz * 0.08);
    ctx.quadraticCurveTo(0, sz * 0.14, sz * 0.95, -sz * 0.08);
    ctx.quadraticCurveTo(sz * 0.7, sz * 0.58, 0, sz * 0.58);
    ctx.quadraticCurveTo(-sz * 0.7, sz * 0.58, -sz * 0.95, -sz * 0.08);
    ctx.fill();
    ctx.restore();
  }

  function drawToranGarland(ctx, W, H) {
    ctx.save();
    const count = Math.ceil(W / 92);
    const step = W / count;
    for (let i = 0; i < count; i++) {
      const x = i * step + step / 2;
      // Mango leaf
      ctx.fillStyle = i % 2 === 0 ? "#4C6A2A" : "#5D7D34";
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + step * 0.32, H * 0.045, x, H * 0.095);
      ctx.quadraticCurveTo(x - step * 0.32, H * 0.045, x, 0);
      ctx.fill();
      // Marigold flower
      ctx.fillStyle = i % 2 === 0 ? "#F59E0B" : "#EA580C";
      ctx.beginPath();
      ctx.arc(x, H * 0.024, step * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FDE68A";
      ctx.beginPath();
      ctx.arc(x, H * 0.024, step * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLotusMotif(ctx, cx, cy, sz) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = "rgba(92, 62, 16, 0.28)";
    ctx.shadowBlur = sz * 0.2;
    const petal = (angle, len, w, col) => {
      ctx.save();
      ctx.rotate(angle);
      const g = ctx.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0, col);
      g.addColorStop(1, "#FFF8DC");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(w, -len * 0.55, 0, -len);
      ctx.quadraticCurveTo(-w, -len * 0.55, 0, 0);
      ctx.fill();
      ctx.restore();
    };
    [-1.05, -0.58, 0, 0.58, 1.05].forEach((a, i) => {
      petal(a, sz * (i === 2 ? 1.05 : i === 1 || i === 3 ? 0.92 : 0.75), sz * 0.28, "#C99A3B");
    });
    ctx.restore();
  }

  function drawRibbonBanner(ctx, cx, cy, text, fontSize, maxWidth) {
    ctx.save();
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Poppins", sans-serif`;
    const tracked = String(text || "").toUpperCase().split("").join(" ");
    const tw = Math.min(maxWidth, ctx.measureText(tracked).width + fontSize * 2.2);
    const th = fontSize * 1.95;
    const x = cx - tw / 2;
    const y = cy - th / 2;

    // Subtle shadow
    ctx.shadowColor = "rgba(74, 52, 16, 0.28)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "rgba(255, 253, 248, 0.96)";
    ctx.beginPath();
    ctx.moveTo(x - th * 0.35, y);
    ctx.lineTo(x + tw + th * 0.35, y);
    ctx.lineTo(x + tw + th * 0.06, y + th / 2);
    ctx.lineTo(x + tw + th * 0.35, y + th);
    ctx.lineTo(x - th * 0.35, y + th);
    ctx.lineTo(x - th * 0.06, y + th / 2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = "transparent";

    ctx.fillStyle = "#8C6520";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tracked, cx, cy + 1, tw - fontSize * 0.5);
    ctx.restore();
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, align = "center") {
    ctx.save();
    ctx.textAlign = align;
    ctx.textBaseline = "top";
    const words = String(text || "").split(" ");
    let line = "";
    let curY = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, curY, maxW);
        line = w;
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY, maxW);
    ctx.restore();
  }

  /* ==================== Main Champagne-Gold Card Renderer ==================== */
  function drawCard() {
    const cv = $("lgcCanvas");
    if (!cv) return;
    const isVert = state.aspect === "9:16";
    const W = isVert ? 1080 : 1600;
    const H = isVert ? 1920 : 1000;
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    const frame = $("lgcCanvasFrame");
    if (frame) {
      frame.classList.toggle("is-vertical", isVert);
      frame.classList.toggle("is-landscape", !isVert);
    }

    const ctx = cv.getContext("2d");

    // 1. Warm Champagne-Gold Luxury Gradient (#DFC798 → #C3A367) + Satin Sheen
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#E7D5AE");
    bg.addColorStop(0.38, "#DFC798");
    bg.addColorStop(0.75, "#CFAF74");
    bg.addColorStop(1, "#C3A367");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft bright radial spotlight behind the wishes/balloons
    const spot = ctx.createRadialGradient(W * 0.7, H * 0.28, 40, W * 0.7, H * 0.28, Math.max(W, H) * 0.75);
    spot.addColorStop(0, "rgba(255, 250, 232, 0.45)");
    spot.addColorStop(1, "rgba(255, 240, 200, 0)");
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    // Subtle delicate inner gold border
    ctx.save();
    ctx.strokeStyle = "rgba(255, 250, 234, 0.58)";
    ctx.lineWidth = isVert ? 4 : 3;
    const pad = isVert ? 34 : 28;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    ctx.restore();

    // 2. Event-Specific 3D Glossy Accents
    if (state.occasion === "birthday") {
      if (isVert) {
        drawGlossyBalloon(ctx, W * 0.72, H * 0.16, 128, 152, 8, "gold", 360);
        drawGlossyBalloon(ctx, W * 0.87, H * 0.26, 98, 118, 18, "bronze", 320);
        drawGlossyBalloon(ctx, W * 0.52, H * 0.22, 84, 100, -14, "pearl", 340);
        drawGlossyBalloon(ctx, W * 0.18, H * 0.13, 96, 116, -12, "gold", 300);
        drawGlossyBalloon(ctx, W * 0.36, H * 0.11, 66, 78, -6, "bronze", 260);
      } else {
        drawGlossyBalloon(ctx, W * 0.79, H * 0.28, 112, 134, 10, "gold", 320);
        drawGlossyBalloon(ctx, W * 0.91, H * 0.41, 88, 106, 20, "bronze", 290);
        drawGlossyBalloon(ctx, W * 0.67, H * 0.36, 72, 88, -14, "pearl", 260);
        drawGlossyBalloon(ctx, W * 0.86, H * 0.15, 62, 74, -6, "pearl", 240);
      }
    } else if (state.occasion === "anniversary") {
      if (isVert) {
        drawHeartBalloon(ctx, W * 0.75, H * 0.18, 128, 10, "gold");
        drawHeartBalloon(ctx, W * 0.55, H * 0.15, 96, -12, "pearl");
        drawHeartBalloon(ctx, W * 0.22, H * 0.16, 90, -14, "gold");
        drawIntertwinedRings(ctx, W * 0.72, H * 0.39, 68);
      } else {
        drawHeartBalloon(ctx, W * 0.81, H * 0.27, 110, 12, "gold");
        drawHeartBalloon(ctx, W * 0.68, H * 0.34, 84, -14, "pearl");
        drawIntertwinedRings(ctx, W * 0.8, H * 0.66, 60);
      }
    } else if (state.occasion === "festival") {
      drawToranGarland(ctx, W, H);
      if (isVert) {
        drawBrassDiya(ctx, W * 0.76, H * 0.25, 76);
        drawBrassDiya(ctx, W * 0.24, H * 0.22, 58);
      } else {
        drawBrassDiya(ctx, W * 0.82, H * 0.32, 72);
        drawBrassDiya(ctx, W * 0.9, H * 0.76, 56);
      }
    } else {
      drawToranGarland(ctx, W, H);
      if (isVert) {
        drawLotusMotif(ctx, W * 0.5, H * 0.22, 130);
      } else {
        drawLotusMotif(ctx, W * 0.81, H * 0.28, 118);
      }
    }

    drawSparkles(ctx, W, H, state.occasion.length);

    // 3. Left-Side Transparent Cutout Portrait (with soft luxury drop shadow!)
    const sourceImg = state.removeBg && state.cutoutCanvas ? state.cutoutCanvas : state.origImg;
    if (sourceImg) {
      const iw = sourceImg.naturalWidth || sourceImg.width;
      const ih = sourceImg.naturalHeight || sourceImg.height;
      if (iw && ih) {
        const boxH = isVert ? H * 0.56 : H * 0.88;
        const scale = (boxH / ih) * state.zoom;
        const dw = iw * scale;
        const dh = ih * scale;
        const baseCx = isVert ? W * 0.34 : W * 0.27;
        const baseBottom = isVert ? H * 0.985 : H * 1.0;
        const dx = baseCx - dw / 2 + (state.posX / 100) * W;
        const dy = baseBottom - dh + (state.posY / 100) * H;

        ctx.save();
        if (state.removeBg && state.cutoutCanvas) {
          // True transparent cutout with soft realistic drop shadow behind person!
          ctx.shadowColor = "rgba(68, 46, 14, 0.36)";
          ctx.shadowBlur = 34;
          ctx.shadowOffsetX = 12;
          ctx.shadowOffsetY = 8;
          ctx.drawImage(sourceImg, dx, dy, dw, dh);
        } else {
          // Graceful rounded portrait feather if original background is kept
          const cx = baseCx + (state.posX / 100) * W;
          const cy = baseBottom - dh * 0.5 + (state.posY / 100) * H;
          const rx = Math.min(dw * 0.48, isVert ? W * 0.32 : W * 0.24);
          const ry = Math.min(dh * 0.48, isVert ? H * 0.26 : H * 0.42);
          ctx.shadowColor = "rgba(68, 46, 14, 0.32)";
          ctx.shadowBlur = 28;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.closePath();
          ctx.save();
          ctx.clip();
          ctx.drawImage(sourceImg, dx, dy, dw, dh);
          ctx.restore();
          ctx.strokeStyle = "rgba(255, 250, 232, 0.85)";
          ctx.lineWidth = 6;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 4. Elegant White Script Typography + Ribbon Banner + Wishes
    const tx = isVert ? W * 0.58 : W * 0.58;
    const maxW = isVert ? W * 0.78 : W * 0.52;

    // Gentle bottom contrast veil on vertical mode so white text stays ultra-crisp
    if (isVert) {
      const veil = ctx.createLinearGradient(0, H * 0.54, 0, H);
      veil.addColorStop(0, "rgba(155, 122, 62, 0)");
      veil.addColorStop(1, "rgba(96, 68, 22, 0.42)");
      ctx.fillStyle = veil;
      ctx.fillRect(0, H * 0.54, W, H * 0.46);
    }

    const headY = isVert ? H * 0.49 : H * 0.47;
    const headFontSize = isVert ? 124 : 112;
    ctx.save();
    ctx.font = `400 ${headFontSize}px "Great Vibes", "Playfair Display", Georgia, serif`;
    ctx.fillStyle = "#FFFFFF";
    ctx.shadowColor = "rgba(74, 52, 16, 0.36)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.headline || "Happy Birthday", isVert ? W * 0.5 : tx, headY, isVert ? W * 0.9 : maxW * 1.15);
    ctx.restore();

    // Ribbon banner
    const ribbonY = isVert ? H * 0.58 : H * 0.59;
    drawRibbonBanner(ctx, isVert ? W * 0.5 : tx, ribbonY, state.ribbon || "TO YOU", isVert ? 30 : 26, isVert ? W * 0.7 : maxW);

    // Celebrant / Family Name
    const nameY = isVert ? H * 0.655 : H * 0.69;
    ctx.save();
    ctx.font = `700 ${isVert ? 66 : 58}px "Playfair Display", "Noto Serif Telugu", Georgia, serif`;
    ctx.fillStyle = "#4A2E07";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.name || "Chandragiri Family", isVert ? W * 0.5 : tx, nameY, isVert ? W * 0.84 : maxW);
    ctx.restore();

    // Telugu subtitle wish
    if (state.wishTe) {
      ctx.save();
      ctx.font = `700 ${isVert ? 36 : 30}px "Noto Sans Telugu", sans-serif`;
      ctx.fillStyle = "#FFFDF4";
      ctx.shadowColor = "rgba(74, 52, 16, 0.42)";
      ctx.shadowBlur = 10;
      ctx.textAlign = "center";
      ctx.fillText(state.wishTe, isVert ? W * 0.5 : tx, isVert ? H * 0.725 : H * 0.765, isVert ? W * 0.84 : maxW);
      ctx.restore();
    }

    // Custom wish message
    ctx.save();
    ctx.font = `italic 600 ${isVert ? 30 : 24}px "Playfair Display", "Poppins", sans-serif`;
    ctx.fillStyle = "#FFFDF8";
    ctx.shadowColor = "rgba(68, 46, 14, 0.35)";
    ctx.shadowBlur = 8;
    drawWrappedText(ctx, state.wish, isVert ? W * 0.5 : tx, isVert ? H * 0.765 : H * 0.805, isVert ? W * 0.78 : maxW, isVert ? 42 : 34, "center");
    ctx.restore();

    // Optional user-typed signature only (blank by default for clean card bottom)
    const customSig = ($("lgcSignatureInput")?.value || $("ccSignatureInput")?.value || "").trim();
    if (customSig) {
      ctx.save();
      ctx.font = `700 ${isVert ? 24 : 20}px "Plus Jakarta Sans", "Noto Sans Telugu", sans-serif`;
      ctx.fillStyle = "rgba(255, 250, 232, 0.92)";
      ctx.textAlign = "center";
      ctx.fillText(customSig, isVert ? W * 0.5 : tx, isVert ? H * 0.945 : H * 0.93);
      ctx.restore();
    }
  }

  /* ==================== Download PNG & Share Directly to WhatsApp ==================== */
  async function getCardBlob() {
    const cv = $("lgcCanvas");
    if (!cv) return null;
    drawCard();
    return await new Promise((res) => cv.toBlob(res, "image/png", 1.0));
  }

  async function downloadPng() {
    const blob = await getCardBlob();
    if (!blob) return;
    const safeName = String(state.name || "Family").replace(/[^a-zA-Z0-9]+/g, "_");
    const suffix = state.aspect === "9:16" ? "9x16_Status" : "16x10_Card";
    const fileName = `Chandragiri_${state.occasion}_${safeName}_${suffix}.png`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
  }

  async function shareToWhatsApp() {
    const blob = await getCardBlob();
    if (!blob) return;
    const safeName = String(state.name || "Family").replace(/[^a-zA-Z0-9]+/g, "_");
    const file = new File([blob], `Chandragiri_${state.occasion}_${safeName}.png`, { type: "image/png" });
    const msg = `${state.headline}, ${state.name}! ${state.wishTe ? state.wishTe + " " : ""}${state.wish}`;

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${state.headline} — ${state.name}`, text: msg });
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    // Fallback: download PNG & open WhatsApp with greeting text
    await downloadPng();
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  }

  /* ==================== Load Member Portrait & Apply Preset ==================== */
  async function loadMemberPhoto(memberId) {
    let url = "assets/family-founders.jpg";
    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.getPhoto === "function") {
      url = window.CF_MEMBER_PHOTOS.getPhoto(memberId, url) || url;
    }
    const img = await loadImageSafe(url);
    state.origImg = img;
    state.cutoutCanvas = null;
    state.cutoutKey = "";
    drawCard();
    if (state.removeBg) runCutoutForCurrentImage();
  }

  function applyOccasionPreset(occ) {
    state.occasion = occ;
    const p = PRESETS[occ] || PRESETS.birthday;
    state.headline = p.headline;
    state.ribbon = p.ribbon;
    state.wish = p.defaultWish;
    state.wishTe = p.teDefault;
    $("lgcHeadlineInput").value = state.headline;
    $("lgcRibbonInput").value = state.ribbon;
    $("lgcWishInput").value = state.wish;
    $("lgcWishTeInput").value = state.wishTe;
    $("lgcFestivalRow").hidden = occ !== "festival";
    document.querySelectorAll("[data-lgc-occ]").forEach((b) => b.classList.toggle("active", b.dataset.lgcOcc === occ));
    drawCard();
  }

  function init() {
    if (!$("lgcCanvas")) return;

    // Populate family member dropdown
    const roster = window.CF_ROSTER || [];
    const sel = $("lgcMemberSelect");
    if (sel && roster.length) {
      sel.innerHTML = roster.map((m) => `<option value="${m.id}" ${m.id === state.memberId ? "selected" : ""}>${m.nameEn} (${m.nameTe}) — ${m.branch}</option>`).join("");
    }
    // Populate festival quick-pick dropdown
    const fSel = $("lgcFestivalSelect");
    if (fSel) {
      fSel.innerHTML = FESTIVALS.map((f, i) => `<option value="${i}">${f.label}</option>`).join("");
    }

    // Populate template gallery carousel + category pills
    const GALLERY_TEMPLATES = [
      { id: "tpl-bday-gold", occ: "birthday", emoji: "🎈", title: "Gold Balloons", sub: "Champagne 3D", headline: "Happy Birthday", ribbon: "TO YOU" },
      { id: "tpl-bday-royal", occ: "birthday", emoji: "🎂", title: "Birthday Wishes", sub: "Script + Cutout", headline: "Happy Birthday", ribbon: "BEST WISHES" },
      { id: "tpl-anniv-hearts", occ: "anniversary", emoji: "💛", title: "Gold Hearts", sub: "Pearl & Rings", headline: "Happy Anniversary", ribbon: "FOREVER TOGETHER" },
      { id: "tpl-anniv-bless", occ: "anniversary", emoji: "💍", title: "Golden Years", sub: "Luxury Rings", headline: "Happy Anniversary", ribbon: "WITH LOVE" },
      { id: "tpl-fest-sankranti", occ: "festival", emoji: "🪔", title: "Sankranti Glow", sub: "Diya & Toran", headline: "Happy Sankranti", ribbon: "FESTIVE WISHES", te: "సంక్రాంతి శుభాకాంక్షలు!" },
      { id: "tpl-fest-ugadi", occ: "festival", emoji: "🌸", title: "Ugadi Blessings", sub: "Marigold Arch", headline: "Happy Ugadi", ribbon: "NEW YEAR JOY", te: "ఉగాది శుభాకాంక్షలు!" },
      { id: "tpl-fest-diwali", occ: "festival", emoji: "✨", title: "Diwali Lights", sub: "Warm Brass Diyas", headline: "Happy Diwali", ribbon: "FESTIVAL OF LIGHTS", te: "దీపావళి శుభాకాంక్షలు!" },
      { id: "tpl-cer-lotus", occ: "ceremony", emoji: "🪷", title: "Golden Lotus", sub: "Elders' Blessing", headline: "Blessed Wishes", ribbon: "ELDERS' BLESSINGS", te: "శుభాశీస్సులు!" },
    ];
    let activeCat = "all";
    let activeTplId = "tpl-bday-gold";
    const renderCarousel = () => {
      const box = $("lgcTplCarousel");
      if (!box) return;
      const items = GALLERY_TEMPLATES.filter((t) => activeCat === "all" || t.occ === activeCat);
      box.innerHTML = items.map((t) => `
        <button type="button" class="lgc-tpl-card ${t.id === activeTplId ? "active" : ""}" data-lgc-tpl="${t.id}">
          <span class="lgc-tpl-emoji">${t.emoji}</span>
          <strong>${t.title}</strong>
          <small>${t.sub}</small>
        </button>`).join("");
    };
    renderCarousel();
    const catBar = $("lgcCatScroll");
    if (catBar) {
      catBar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-lgc-cat]");
        if (!b) return;
        activeCat = b.dataset.lgcCat;
        catBar.querySelectorAll("[data-lgc-cat]").forEach((p) => p.classList.toggle("active", p === b));
        renderCarousel();
      });
    }
    const tplBar = $("lgcTplCarousel");
    if (tplBar) {
      tplBar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-lgc-tpl]");
        if (!b) return;
        const tpl = GALLERY_TEMPLATES.find((x) => x.id === b.dataset.lgcTpl);
        if (!tpl) return;
        activeTplId = tpl.id;
        applyOccasionPreset(tpl.occ);
        state.headline = tpl.headline;
        state.ribbon = tpl.ribbon;
        if (tpl.te) state.wishTe = tpl.te;
        $("lgcHeadlineInput").value = state.headline;
        $("lgcRibbonInput").value = state.ribbon;
        $("lgcWishTeInput").value = state.wishTe;
        renderCarousel();
        drawCard();
      });
    }

    // Wire events
    document.querySelectorAll("[data-lgc-ratio]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.aspect = btn.dataset.lgcRatio;
        document.querySelectorAll("[data-lgc-ratio]").forEach((b) => b.classList.toggle("active", b === btn));
        drawCard();
      });
    });
    document.querySelectorAll("[data-lgc-occ]").forEach((btn) => {
      btn.addEventListener("click", () => applyOccasionPreset(btn.dataset.lgcOcc));
    });
    if (fSel) {
      fSel.addEventListener("change", () => {
        const f = FESTIVALS[Number(fSel.value)];
        if (!f) return;
        state.headline = f.label;
        state.wishTe = f.te;
        $("lgcHeadlineInput").value = state.headline;
        $("lgcWishTeInput").value = state.wishTe;
        drawCard();
      });
    }
    if (sel) {
      sel.addEventListener("change", () => {
        const m = roster.find((x) => x.id === sel.value);
        if (m) {
          state.memberId = m.id;
          state.name = m.nameEn;
          $("lgcNameInput").value = m.nameEn;
          loadMemberPhoto(m.id);
        }
      });
    }

    $("lgcNameInput").addEventListener("input", (e) => { state.name = e.target.value; drawCard(); });
    $("lgcHeadlineInput").addEventListener("input", (e) => { state.headline = e.target.value; drawCard(); });
    $("lgcRibbonInput").addEventListener("input", (e) => { state.ribbon = e.target.value; drawCard(); });
    $("lgcWishTeInput").addEventListener("input", (e) => { state.wishTe = e.target.value; drawCard(); });
    $("lgcWishInput").addEventListener("input", (e) => { state.wish = e.target.value; drawCard(); });

    $("lgcUploadBtn").addEventListener("click", () => $("lgcFileInput").click());
    $("lgcFileInput").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      const url = URL.createObjectURL(f);
      const img = await loadImageSafe(url);
      if (!img) return;
      state.origImg = img;
      state.cutoutCanvas = null;
      state.cutoutKey = "";
      drawCard();
      if (state.removeBg) runCutoutForCurrentImage();
    });

    $("lgcBgToggleBtn").addEventListener("click", async () => {
      state.removeBg = !state.removeBg;
      const btn = $("lgcBgToggleBtn");
      btn.textContent = state.removeBg ? "✨ Remove Background (ON)" : "🖼️ Keep Original Photo";
      btn.classList.toggle("is-orig", !state.removeBg);
      if (state.removeBg) {
        await runCutoutForCurrentImage();
      } else {
        setBgStatus("Original background shown (soft portrait frame).");
      }
      drawCard();
    });

    $("lgcZoom").addEventListener("input", (e) => {
      state.zoom = Number(e.target.value);
      $("lgcZoomVal").textContent = `${state.zoom.toFixed(1)}×`;
      drawCard();
    });
    $("lgcPosX").addEventListener("input", (e) => {
      state.posX = Number(e.target.value);
      $("lgcPosXVal").textContent = `${state.posX}%`;
      drawCard();
    });
    $("lgcPosY").addEventListener("input", (e) => {
      state.posY = Number(e.target.value);
      $("lgcPosYVal").textContent = `${state.posY}%`;
      drawCard();
    });

    $("lgcDownloadBtn").addEventListener("click", downloadPng);
    $("lgcShareWaBtn").addEventListener("click", shareToWhatsApp);

    // Ensure Great Vibes & Playfair Display fonts render crisp on canvas!
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => drawCard());
    }

    loadMemberPhoto(state.memberId);

    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.onChange === "function") {
      window.CF_MEMBER_PHOTOS.onChange(() => {
        if (state.memberId) loadMemberPhoto(state.memberId);
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
