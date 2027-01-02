/**
 * Chandragiri Family — Aesthetic Watercolor Scrapbook & Smart 3-Card Generator
 * Automatically renders 3 completely distinct card designs tailored to EACH person:
 *   1. Aesthetic Watercolor Scrapbook (matches reference: tilted -11° Polaroid photo,
 *      watercolor peach/blush wash, glitter speckles, corner squiggles, eucalyptus leaves,
 *      hand-drawn gold sketch heart & tilted handwritten script!)
 *   2. Editorial Left-Side Cutout + Luxury Gold & Florals (4:3 Split Layout)
 *   3. Modern Arch Spotlight Frame (9:16 WhatsApp Status Vertical)
 *
 * Auto-adapts palette, decorations & Telugu blessings for:
 *   Kids | Young Adult | Couple / Anniversary | Elders | Festival
 */
(function () {
  "use strict";

  const KIDS_NAMES = ["yuvan", "koushal", "kowshal", "mahi", "puneeth", "dhanush", "madhav", "rakshitha"];
  const ELDER_NAMES = ["manikam", "gunasundaramma", "gowramma", "radhamma", "balaji", "venkatesh", "kalavathi", "kalyani", "seenu", "kanaka", "subramanyam", "nandhini", "anandh", "kumari", "ashok"];

  const PERSON_THEMES = {
    young: {
      label: "Blush Botanical (Young Adult)",
      bg1: "#fdf3ee",
      bg2: "#f8e2d8",
      splash1: "#f6cdb9",
      splash2: "#ea9c7d",
      border: "#fbdce2",
      ink: "#3a2520",
      sub: "#74554b",
      squiggle: "#9c7b67",
      leafDark: "#3e624d",
      leafLight: "#7fa088",
      gold: "#c89652",
      glitter: "#d98c66",
      accentIcons: ["✨", "🌿", "🤍"],
      defaultHeadline: "Happy Birthday",
      defaultSub: "I wish you a very happy life",
      defaultTe: "జన్మదిన శుభాకాంక్షలు!",
      defaultWish: "May your days bloom with joy, success, laughter & bright dreams!",
    },
    kids: {
      label: "Playful Pastel (Kids)",
      bg1: "#eff8ff",
      bg2: "#fff1e6",
      splash1: "#bae6fd",
      splash2: "#fdba74",
      border: "#fde68a",
      ink: "#1e3a5f",
      sub: "#475569",
      squiggle: "#f59e0b",
      leafDark: "#38bdf8",
      leafLight: "#fb7185",
      gold: "#f59e0b",
      glitter: "#f472b6",
      accentIcons: ["🎈", "⭐", "🎉"],
      defaultHeadline: "Happy Birthday",
      defaultSub: "Have a super fun magical day!",
      defaultTe: "చిన్నారి పుట్టినరోజు శుభాకాంక్షలు!",
      defaultWish: "Lots of cake, giggles, surprises & bright adventures all year long!",
    },
    couple: {
      label: "Romantic Rose-Gold (Couple)",
      bg1: "#fdf2f4",
      bg2: "#f5e1e4",
      splash1: "#f9c6cf",
      splash2: "#e898a7",
      border: "#f7d4dc",
      ink: "#5c162e",
      sub: "#7d4558",
      squiggle: "#b77b84",
      leafDark: "#5f7a61",
      leafLight: "#9ab09c",
      gold: "#d4962a",
      glitter: "#e19ca9",
      accentIcons: ["💍", "❤️", "💐"],
      defaultHeadline: "Happy Anniversary",
      defaultSub: "Forever love & golden memories",
      defaultTe: "వివాహ వార్షికోత్సవ శుభాకాంక్షలు!",
      defaultWish: "Wishing you endless love, warmth & joyful togetherness forever!",
    },
    elders: {
      label: "Royal Sandalwood & Lotus (Elders)",
      bg1: "#fcf6e8",
      bg2: "#efe0c2",
      splash1: "#ead0a2",
      splash2: "#cfa360",
      border: "#e5c37e",
      ink: "#4a1b12",
      sub: "#6e4724",
      squiggle: "#a9772d",
      leafDark: "#4e6d4b",
      leafLight: "#c8963e",
      gold: "#c8962a",
      glitter: "#d9a23b",
      accentIcons: ["🪔", "🪷", "🙏"],
      defaultHeadline: "Blessed Wishes",
      defaultSub: "With heartfelt respect & love",
      defaultTe: "శతమానం భవతి — ఆయురారోగ్య ఐశ్వర్యాలతో...",
      defaultWish: "With endless gratitude and blessings from every generation of our family.",
    },
    festival: {
      label: "Festive Marigold (Festival)",
      bg1: "#fff6e5",
      bg2: "#fde1b5",
      splash1: "#fcd38d",
      splash2: "#f59e0b",
      border: "#fbbf24",
      ink: "#6d250f",
      sub: "#92400e",
      squiggle: "#b45309",
      leafDark: "#2f6b3c",
      leafLight: "#7cb342",
      gold: "#d97706",
      glitter: "#f59e0b",
      accentIcons: ["🪔", "🌼", "✨"],
      defaultHeadline: "Happy Sankranti",
      defaultSub: "Joy, light & prosperity to all",
      defaultTe: "సంక్రాంతి శుభాకాంక్షలు!",
      defaultWish: "May warm lights, harmony & abundance fill every corner of your home!",
    },
  };

  const $ = (id) => document.getElementById(id);

  const state = {
    personType: "young",
    memberId: "",
    name: "Divyasree",
    headline: PERSON_THEMES.young.defaultHeadline,
    subLine: PERSON_THEMES.young.defaultSub,
    teWish: PERSON_THEMES.young.defaultTe,
    wishMsg: PERSON_THEMES.young.defaultWish,
    signature: "",
    origImg: null,
    cutoutCanvas: null,
    removeBg: false,
  };

  function getTheme() {
    return PERSON_THEMES[state.personType] || PERSON_THEMES.young;
  }

  function detectPersonType(member) {
    if (!member) return "young";
    const en = String(member.nameEn || "").toLowerCase();
    const role = String(member.role || "").toLowerCase();
    if (role.includes("grand")) return "elders";
    if (KIDS_NAMES.some((k) => en.includes(k))) return "kids";
    if (ELDER_NAMES.some((e) => en.includes(e))) return "elders";
    return "young";
  }

  function loadImg(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      if (/^https?:\/\//i.test(src) && !src.startsWith(location.origin)) {
        img.crossOrigin = "anonymous";
      }
      img.onload = () => resolve(img);
      img.onerror = () => {
        if (img.crossOrigin) {
          const i2 = new Image();
          i2.onload = () => resolve(i2);
          i2.onerror = () => resolve(null);
          i2.src = src;
        } else {
          resolve(null);
        }
      };
      img.src = src;
    });
  }

  function makeSoftCutout(img) {
    const s = 540;
    const c = document.createElement("canvas");
    c.width = s;
    c.height = s;
    const ctx = c.getContext("2d");
    const r = s / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 6, 0, Math.PI * 2);
    ctx.clip();
    const sc = Math.max(s / img.width, s / img.height);
    const dw = img.width * sc;
    const dh = img.height * sc;
    ctx.drawImage(img, (s - dw) / 2, (s - dh) / 4, dw, dh);
    ctx.restore();
    return c;
  }

  async function applyBgToggle() {
    if (!state.origImg || !state.removeBg) {
      state.cutoutCanvas = null;
      renderAllThree();
      return;
    }
    try {
      const work = new Promise((res) => setTimeout(() => res(makeSoftCutout(state.origImg)), 50));
      const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 8000));
      state.cutoutCanvas = await Promise.race([work, timeout]);
    } catch {
      state.cutoutCanvas = makeSoftCutout(state.origImg);
    }
    renderAllThree();
  }

  function activePhoto() {
    return state.removeBg && state.cutoutCanvas ? state.cutoutCanvas : state.origImg;
  }

  function drawSquiggle(ctx, x, y, len, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const px = x + (len / steps) * i;
      const py = y + Math.sin(i * 1.9) * 14;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawEucalyptusBranch(ctx, x, y, angle, scale, dark, light) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.strokeStyle = dark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(30, 120, -10, 290);
    ctx.stroke();

    const leaves = [
      { lx: -24, ly: 50, rx: 32, ry: 52, rot: -0.6, col: light },
      { lx: 30, ly: 76, rx: 30, ry: 48, rot: 0.7, col: dark },
      { lx: -26, ly: 120, rx: 36, ry: 56, rot: -0.7, col: dark },
      { lx: 32, ly: 150, rx: 34, ry: 52, rot: 0.65, col: light },
      { lx: -20, ly: 196, rx: 30, ry: 48, rot: -0.5, col: light },
      { lx: 22, ly: 225, rx: 28, ry: 44, rot: 0.55, col: dark },
      { lx: -6, ly: 282, rx: 24, ry: 42, rot: -0.1, col: light },
    ];
    leaves.forEach((lf) => {
      ctx.save();
      ctx.translate(lf.lx, lf.ly);
      ctx.rotate(lf.rot);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = lf.col;
      ctx.beginPath();
      ctx.ellipse(0, 0, lf.rx, lf.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -lf.ry * 0.8);
      ctx.lineTo(0, lf.ry * 0.8);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  function drawSketchHeart(ctx, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.78;
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      const s = size * (1 + k * 0.05);
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.55, -s, 0, -s * 0.25);
      ctx.bezierCurveTo(s * 0.55, -s, s, -s * 0.35, 0, s * 0.35);
      ctx.stroke();
      ctx.rotate(0.06);
    }
    ctx.restore();
  }

  function drawPhotoCover(ctx, img, x, y, w, h, fallbackInitial, ink) {
    if (img) {
      const sw = img.width || 400;
      const sh = img.height || 400;
      const sc = Math.max(w / sw, h / sh);
      const dw = sw * sc;
      const dh = sh * sc;
      ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 4, dw, dh);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.48)";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = ink;
      ctx.font = `700 ${Math.round(w * 0.38)}px 'Playfair Display', serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(fallbackInitial, x + w / 2, y + h / 2);
      ctx.textBaseline = "alphabetic";
    }
  }

  function wrapLines(ctx, text, x, y, maxW, lh, maxLines) {
    const words = String(text || "").split(/\s+/);
    let line = "";
    let count = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y);
        line = words[i];
        y += lh;
        count++;
        if (maxLines && count >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, y);
  }

  /* ==================== FORMAT 1: Aesthetic Watercolor Scrapbook (Reference Match!) ==================== */
  function drawScrapbookCard() {
    const c = $("ccCanvas1");
    if (!c) return;
    const W = 1080;
    const H = 1350;
    const ctx = c.getContext("2d");
    const t = getTheme();

    // Soft blush/cream watercolor wash base
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, t.bg1);
    bg.addColorStop(1, t.bg2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft watercolor circle splash behind photo (matches reference composition!)
    const sp = ctx.createRadialGradient(340, 740, 40, 380, 680, 390);
    sp.addColorStop(0, t.splash2);
    sp.addColorStop(0.55, t.splash1);
    sp.addColorStop(1, "rgba(255,255,255,0)");
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = sp;
    ctx.beginPath();
    ctx.arc(380, 660, 370, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Organic fine gold/terracotta glitter speckles curving bottom-left
    ctx.save();
    for (let i = 0; i < 260; i++) {
      const a = 0.65 * Math.PI + (i / 260) * 0.7 * Math.PI;
      const rad = 240 + Math.random() * 145;
      const gx = 370 + Math.cos(a) * rad + (Math.random() - 0.5) * 32;
      const gy = 690 + Math.sin(a) * rad + (Math.random() - 0.5) * 32;
      ctx.globalAlpha = 0.25 + Math.random() * 0.55;
      ctx.fillStyle = i % 3 === 0 ? t.gold : t.glitter;
      ctx.beginPath();
      ctx.arc(gx, gy, 1.8 + Math.random() * 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Hand-drawn brown squiggle strokes (top-left & bottom-right)
    drawSquiggle(ctx, -10, 95, 220, t.squiggle);
    drawSquiggle(ctx, W - 245, H - 150, 260, t.squiggle);

    // Painterly eucalyptus botanical leaves (top-right & bottom-left)
    drawEucalyptusBranch(ctx, W - 40, -10, 0.25, 1.25, t.leafDark, t.leafLight);
    drawEucalyptusBranch(ctx, 20, H - 20, -2.55, 1.18, t.leafDark, t.leafLight);

    // Tilted Polaroid / Square Frame (-11 deg!)
    ctx.save();
    ctx.translate(W * 0.49, H * 0.46);
    ctx.rotate(-0.19); // ~ -11 deg
    ctx.shadowColor = "rgba(92, 22, 46, 0.16)";
    ctx.shadowBlur = 38;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = t.border;
    ctx.fillRect(-300, -300, 600, 600);
    ctx.restore();

    ctx.save();
    ctx.translate(W * 0.49, H * 0.46);
    ctx.rotate(-0.19);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-282, -282, 564, 564);
    ctx.beginPath();
    ctx.rect(-268, -268, 536, 536);
    ctx.clip();
    drawPhotoCover(ctx, activePhoto(), -268, -268, 536, 536, (state.name || "C").charAt(0).toUpperCase(), t.ink);
    ctx.restore();

    // Hand-drawn gold sketch heart beside bottom-right of Polaroid
    drawSketchHeart(ctx, 845, 760, 118, t.gold);

    // Tilted Handwritten Script Headline above photo
    ctx.save();
    ctx.translate(455, 220);
    ctx.rotate(-0.19);
    ctx.textAlign = "center";
    ctx.fillStyle = t.ink;
    ctx.font = "700 108px 'Caveat', 'Playfair Display', cursive";
    ctx.fillText(state.headline || t.defaultHeadline, 0, 0);
    ctx.restore();

    // Tilted Handwritten Wishes + Name + Telugu below photo
    ctx.save();
    ctx.translate(615, 1005);
    ctx.rotate(-0.17);
    ctx.textAlign = "center";
    ctx.fillStyle = t.ink;
    ctx.font = "600 66px 'Caveat', cursive";
    ctx.fillText(state.subLine || t.defaultSub, 0, 0);
    ctx.fillStyle = t.sub;
    ctx.font = "700 44px 'Playfair Display', 'Noto Sans Telugu', serif";
    ctx.fillText(state.name || "", 0, 66);
    ctx.restore();

    // Clean Telugu Wish anchored gracefully at bottom (optional custom signature only if typed)
    const customSig = String(state.signature || "").trim();
    ctx.textAlign = "center";
    ctx.fillStyle = t.ink;
    ctx.font = "700 34px 'Noto Sans Telugu', sans-serif";
    ctx.fillText(state.teWish || t.defaultTe, W / 2, customSig ? H - 96 : H - 72);
    if (customSig) {
      ctx.fillStyle = t.sub;
      ctx.font = "600 24px 'Plus Jakarta Sans', 'Noto Sans Telugu', sans-serif";
      ctx.fillText(customSig, W / 2, H - 48);
    }
  }

  /* ==================== FORMAT 2: Left-Side Cutout + Luxury Gold & Florals (4:3) ==================== */
  function drawEditorialSplitCard() {
    const c = $("ccCanvas2");
    if (!c) return;
    const W = 1200;
    const H = 900;
    const ctx = c.getContext("2d");
    const t = getTheme();

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, t.bg2);
    bg.addColorStop(1, t.bg1);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle luxury border
    ctx.strokeStyle = t.gold;
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, W - 76, H - 76);

    // Botanical / Gold accent top-right
    drawEucalyptusBranch(ctx, W - 30, -10, 0.35, 0.95, t.leafDark, t.leafLight);
    ctx.font = "62px serif";
    ctx.textAlign = "right";
    ctx.fillText(t.accentIcons[0], W - 74, 128);
    ctx.font = "44px serif";
    ctx.fillText(t.accentIcons[2], W - 150, 178);

    // Left-side Cutout Portrait with Soft Gold Halo
    const r = 240;
    const cx = 310;
    const cy = H / 2;
    ctx.save();
    ctx.shadowColor = "rgba(92, 22, 46, 0.25)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = t.gold;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    drawPhotoCover(ctx, activePhoto(), cx - r, cy - r, r * 2, r * 2, (state.name || "C").charAt(0).toUpperCase(), t.ink);
    ctx.restore();

    // Right Editorial Text Column
    const tx = 605;
    const maxW = W - tx - 72;
    ctx.textAlign = "left";
    ctx.fillStyle = t.ink;
    ctx.font = "800 66px 'Playfair Display', Georgia, serif";
    ctx.fillText(state.headline || t.defaultHeadline, tx, 276);

    ctx.fillStyle = t.gold;
    ctx.font = "700 54px 'Playfair Display', 'Noto Sans Telugu', serif";
    ctx.fillText(state.name || "", tx, 356);

    ctx.fillStyle = t.gold;
    ctx.fillRect(tx, 386, 130, 4);

    ctx.fillStyle = t.ink;
    ctx.font = "700 34px 'Noto Sans Telugu', sans-serif";
    wrapLines(ctx, state.teWish || t.defaultTe, tx, 456, maxW, 46, 2);

    ctx.fillStyle = t.sub;
    ctx.font = "500 26px 'Plus Jakarta Sans', sans-serif";
    wrapLines(ctx, state.wishMsg || t.defaultWish, tx, 552, maxW, 38, 4);

    const customSig = String(state.signature || "").trim();
    if (customSig) {
      ctx.fillStyle = t.ink;
      ctx.font = "italic 600 28px 'Playfair Display', 'Noto Sans Telugu', serif";
      ctx.fillText(customSig, tx, H - 96);
    }
  }

  /* ==================== FORMAT 3: Modern Arch Spotlight (9:16 WhatsApp Status) ==================== */
  function drawArchStatusCard() {
    const c = $("ccCanvas3");
    if (!c) return;
    const W = 1080;
    const H = 1920;
    const ctx = c.getContext("2d");
    const t = getTheme();

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, t.bg1);
    bg.addColorStop(0.55, t.bg2);
    bg.addColorStop(1, t.splash1);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft Bokeh Light Rays
    ctx.save();
    for (let i = 0; i < 24; i++) {
      ctx.globalAlpha = 0.14 + Math.random() * 0.16;
      ctx.fillStyle = i % 2 === 0 ? "#ffffff" : t.gold;
      ctx.beginPath();
      ctx.arc(Math.random() * W, Math.random() * H, 28 + Math.random() * 90, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Tall Gold-Rimmed Arch Frame
    const ax = W * 0.16;
    const aw = W * 0.68;
    const ay = 240;
    const ah = 920;
    const ar = aw / 2;

    const archPath = (pad) => {
      ctx.beginPath();
      ctx.arc(ax + ar, ay + ar, ar + pad, Math.PI, 0, false);
      ctx.lineTo(ax + aw + pad, ay + ah + pad);
      ctx.lineTo(ax - pad, ay + ah + pad);
      ctx.closePath();
    };

    ctx.save();
    ctx.shadowColor = "rgba(92,22,46,0.22)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = t.gold;
    archPath(14);
    ctx.fill();
    ctx.restore();

    ctx.save();
    archPath(0);
    ctx.clip();
    drawPhotoCover(ctx, activePhoto(), ax, ay, aw, ah, (state.name || "C").charAt(0).toUpperCase(), t.ink);
    ctx.restore();

    // Decorative corner icons
    ctx.font = "84px serif";
    ctx.textAlign = "left";
    ctx.fillText(t.accentIcons[0], 66, 170);
    ctx.textAlign = "right";
    ctx.fillText(t.accentIcons[1], W - 66, 170);

    // Bold Modern Typography Below Arch
    ctx.textAlign = "center";
    ctx.fillStyle = t.ink;
    ctx.font = "800 92px 'Playfair Display', Georgia, serif";
    ctx.fillText(state.headline || t.defaultHeadline, W / 2, 1300);

    ctx.fillStyle = t.gold;
    ctx.font = "700 74px 'Playfair Display', 'Noto Sans Telugu', serif";
    ctx.fillText(state.name || "", W / 2, 1404);

    ctx.fillStyle = t.ink;
    ctx.font = "700 44px 'Noto Sans Telugu', sans-serif";
    wrapLines(ctx, state.teWish || t.defaultTe, W / 2, 1506, W - 150, 58, 2);

    ctx.fillStyle = t.sub;
    ctx.font = "500 32px 'Plus Jakarta Sans', sans-serif";
    wrapLines(ctx, state.wishMsg || t.defaultWish, W / 2, 1630, W - 170, 44, 3);

    const customSig = String(state.signature || "").trim();
    if (customSig) {
      ctx.fillStyle = t.ink;
      ctx.font = "italic 600 36px 'Playfair Display', 'Noto Sans Telugu', serif";
      ctx.fillText(customSig, W / 2, H - 104);
    }
  }

  function renderAllThree() {
    drawScrapbookCard();
    drawEditorialSplitCard();
    drawArchStatusCard();
    const tag = $("ccPaletteTag");
    if (tag) tag.textContent = `Theme: ${getTheme().label}`;
  }

  function applyThemeDefaults(type) {
    state.personType = type;
    const t = getTheme();
    state.headline = t.defaultHeadline;
    state.subLine = t.defaultSub;
    state.teWish = t.defaultTe;
    state.wishMsg = t.defaultWish;
    if ($("ccHeadlineInput")) $("ccHeadlineInput").value = state.headline;
    if ($("ccTeInput")) $("ccTeInput").value = state.teWish;
    if ($("ccWishInput")) $("ccWishInput").value = state.wishMsg;
    document.querySelectorAll("[data-cc-ptype]").forEach((b) => b.classList.toggle("active", b.dataset.ccPtype === type));
    renderAllThree();
  }

  function setStatus(msg) {
    const el = $("ccStatus");
    if (el) el.textContent = msg;
  }

  function getCanvasBySlot(slot) {
    return $(slot === "1" ? "ccCanvas1" : slot === "2" ? "ccCanvas2" : "ccCanvas3");
  }

  function downloadSlot(slot) {
    const c = getCanvasBySlot(slot);
    if (!c) return;
    try {
      const a = document.createElement("a");
      a.download = `Chandragiri_Card_${slot}_${(state.name || "family").replace(/[^a-z0-9]+/gi, "_")}.png`;
      a.href = c.toDataURL("image/png");
      a.click();
      setStatus(`✅ Card ${slot} downloaded as PNG!`);
    } catch {
      setStatus("⚠️ Please upload the photo directly from your device to export.");
    }
  }

  async function shareSlotWa(slot) {
    const c = getCanvasBySlot(slot);
    if (!c) return;
    try {
      const blob = await new Promise((res) => c.toBlob(res, "image/png"));
      if (blob) {
        const file = new File([blob], `Chandragiri_Card_${slot}.png`, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: state.headline, text: `${state.teWish} — ${state.name}`, files: [file] });
          setStatus("✅ Shared to WhatsApp!");
          return;
        }
      }
    } catch {}
    downloadSlot(slot);
    window.open(`https://wa.me/?text=${encodeURIComponent(`${state.headline} ${state.name}! ${state.teWish}`)}`, "_blank", "noopener");
  }

  function makeReelSlot(slot) {
    const c = getCanvasBySlot(slot);
    if (!c) return;
    try {
      sessionStorage.setItem("cf_card_reel_image", JSON.stringify({
        dataUrl: c.toDataURL("image/jpeg", 0.9),
        name: state.name,
        title: `${state.headline} ${state.name}`,
        event: state.personType === "couple" ? "anniversary" : state.personType === "festival" ? "festival" : "birthday",
      }));
    } catch {}
    const suffix = document.documentElement.classList.contains("is-installed-app") ? "?mode=app&fromCard=1" : "?fromCard=1";
    location.href = `create-video.html${suffix}`;
  }

  function populateMembers() {
    const sel = $("ccMemberSelect");
    if (!sel) return;
    const roster = Array.isArray(window.CF_ROSTER) ? window.CF_ROSTER : [];
    sel.innerHTML = `<option value="">— Pick a Chandragiri Family member —</option>` +
      roster.map((m) => `<option value="${m.id}">${m.nameEn}${m.nameTe ? ` (${m.nameTe})` : ""} • ${m.branch || ""}</option>`).join("");
  }

  async function onPickMember(id) {
    if (!id) return;
    const roster = Array.isArray(window.CF_ROSTER) ? window.CF_ROSTER : [];
    const m = roster.find((x) => x.id === id);
    if (m) {
      state.memberId = id;
      state.name = m.nameEn;
      if ($("ccNameInput")) $("ccNameInput").value = m.nameEn;
      const autoType = detectPersonType(m);
      applyThemeDefaults(autoType);
    }
    const url = window.CF_MEMBER_PHOTOS && window.CF_MEMBER_PHOTOS.getPhoto
      ? window.CF_MEMBER_PHOTOS.getPhoto(id, "")
      : "";
    state.origImg = url ? await loadImg(url) : null;
    state.cutoutCanvas = null;
    if (state.removeBg && state.origImg) await applyBgToggle();
    else renderAllThree();
  }

  function init() {
    populateMembers();

    // Check URL query from 12:00 AM IST notification tap
    try {
      const qs = new URLSearchParams(location.search);
      if (qs.get("type") === "anniversary") applyThemeDefaults("couple");
      else if (qs.get("type") === "festival") applyThemeDefaults("festival");
      else if (qs.get("type") === "ceremony") applyThemeDefaults("elders");
      if (qs.get("name")) state.name = qs.get("name");
      if (qs.get("wish")) state.teWish = qs.get("wish");
    } catch {}

    if ($("ccNameInput")) $("ccNameInput").value = state.name;
    if ($("ccHeadlineInput")) $("ccHeadlineInput").value = state.headline;
    if ($("ccTeInput")) $("ccTeInput").value = state.teWish;
    if ($("ccWishInput")) $("ccWishInput").value = state.wishMsg;

    $("ccMemberSelect").addEventListener("change", (e) => onPickMember(e.target.value));
    document.querySelectorAll("[data-cc-ptype]").forEach((btn) => {
      btn.addEventListener("click", () => applyThemeDefaults(btn.dataset.ccPtype));
    });

    $("ccUploadBtn").addEventListener("click", () => $("ccFileInput").click());
    $("ccFileInput").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      state.origImg = await loadImg(URL.createObjectURL(f));
      state.cutoutCanvas = null;
      if (state.removeBg) await applyBgToggle();
      else renderAllThree();
      setStatus("📸 Photo updated across all 3 card designs!");
    });

    $("ccBgToggleBtn").addEventListener("click", async () => {
      state.removeBg = !state.removeBg;
      const b = $("ccBgToggleBtn");
      b.classList.toggle("is-on", state.removeBg);
      b.textContent = state.removeBg ? "✨ Cutout ON" : "✂️ Soft Cutout";
      await applyBgToggle();
    });

    $("ccNameInput").addEventListener("input", (e) => { state.name = e.target.value; renderAllThree(); });
    $("ccHeadlineInput").addEventListener("input", (e) => { state.headline = e.target.value; renderAllThree(); });
    $("ccTeInput").addEventListener("input", (e) => { state.teWish = e.target.value; renderAllThree(); });
    $("ccWishInput").addEventListener("input", (e) => { state.wishMsg = e.target.value; renderAllThree(); });
    if ($("ccSignatureInput")) {
      $("ccSignatureInput").addEventListener("input", (e) => { state.signature = e.target.value; renderAllThree(); });
    }

    document.querySelectorAll("[data-cc-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [act, slot] = btn.dataset.ccAct.split(":");
        if (act === "edit") {
          $("ccToolbar").scrollIntoView({ behavior: "smooth", block: "start" });
          $("ccNameInput").focus();
        } else if (act === "dl") downloadSlot(slot);
        else if (act === "wa") shareSlotWa(slot);
        else if (act === "reel") makeReelSlot(slot);
      });
    });

    // Wait for handwritten Caveat & Playfair fonts so canvas text looks razor sharp
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(renderAllThree);
    }
    renderAllThree();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
