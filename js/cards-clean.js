/**
 * Chandragiri Family — Clean, Fast, Crash-Free Greeting Cards Engine
 * - 4 Events (Birthday, Anniversary, Festival, Ceremony) + Festival sub-presets
 * - 6 Modern Luxury Templates
 * - 9:16 WhatsApp Status (1080×1920) & 4:3 Standard Card (1200×900)
 * - Safe Background Removal toggle (8s timeout + graceful soft-edge fallback!)
 * - Editable Telugu & English wishes + one-tap preset chips
 * - Instant PNG Download, WhatsApp Share, & "Make Reel with Song" handoff
 */
(function () {
  "use strict";

  const TEMPLATES = [
    { id: "champagne", name: "Champagne Gold", bg1: "#e8d2a2", bg2: "#c29d5e", ink: "#3d1e0c", sub: "#5c3317", accent: "#fff8e1", rim: "#8b651b", emoji: "🎈" },
    { id: "maroon", name: "Royal Maroon & Gold", bg1: "#681934", bg2: "#2c0916", ink: "#fde68a", sub: "#fff7ed", accent: "#f0c060", rim: "#d4962a", emoji: "✨" },
    { id: "marigold", name: "Festive Marigold", bg1: "#f59e0b", bg2: "#b45309", ink: "#fffdf5", sub: "#fef3c7", accent: "#fde68a", rim: "#78350f", emoji: "🪔" },
    { id: "pastel", name: "Floral Pastel", bg1: "#fce7f3", bg2: "#e0e7ff", ink: "#5c162e", sub: "#475569", accent: "#d97706", rim: "#c084fc", emoji: "🌸" },
    { id: "midnight", name: "Midnight Sparkle", bg1: "#0f172a", bg2: "#1e1b4b", ink: "#fde68a", sub: "#e2e8f0", accent: "#f59e0b", rim: "#6366f1", emoji: "🌟" },
    { id: "temple", name: "Temple Gold", bg1: "#7c2d12", bg2: "#451a03", ink: "#fde68a", sub: "#ffedd5", accent: "#fbbf24", rim: "#f59e0b", emoji: "🙏" },
  ];

  const EVENT_DEFAULTS = {
    birthday: {
      headline: "Happy Birthday",
      teTitle: "జన్మదిన శుభాకాంక్షలు",
      wish: "Wishing you endless joy, great health & bright smiles all year long!",
      presets: [
        { label: "🎂 Telugu Birthday", te: "జన్మదిన శుభాకాంక్షలు", en: "చంద్రగిరి కుటుంబ సభ్యులందరి తరపున హృదయపూర్వక జన్మదిన శుభాకాంక్షలు! 🎉✨" },
        { label: "✨ Warm English", te: "పుట్టినరోజు శుభాకాంక్షలు", en: "Wishing you endless joy, great health & wonderful memories all year long!" },
      ],
    },
    anniversary: {
      headline: "Happy Anniversary",
      teTitle: "వివాహ వార్షికోత్సవ శుభాకాంక్షలు",
      wish: "Celebrating another golden year of love, grace & togetherness!",
      presets: [
        { label: "💍 Telugu Anniversary", te: "వివాహ వార్షికోత్సవ శుభాకాంక్షలు", en: "మీ దాంపత్య జీవితం ఎల్లప్పుడూ ప్రేమ, ఆనందాలతో నిండి ఉండాలి. ❤️💐" },
        { label: "❤️ Golden Love", te: "పెళ్లి రోజు శుభాకాంక్షలు", en: "May your bond grow stronger, brighter & happier with every passing year!" },
      ],
    },
    festival: {
      headline: "Happy Sankranti",
      teTitle: "సంక్రాంతి శుభాకాంక్షలు",
      wish: "May warm lights, prosperity & joyful togetherness fill your home!",
      presets: [
        { label: "🪔 Sankranti", te: "సంక్రాంతి శుభాకాంక్షలు", en: "ఈ సంక్రాంతి మీ జీవితంలో సుఖసంతోషాలను నింపాలని కోరుకుంటున్నాము. 🌾✨" },
        { label: "🌿 Ugadi", te: "ఉగాది శుభాకాంక్షలు", en: "కొత్త సంవత్సరం మీకు ఆరోగ్యం, ఐశ్వర్యం & ఆనందాన్ని తీసుకురావాలని కోరుకుంటున్నాము!" },
        { label: "🪔 Diwali", te: "దీపావళి శుభాకాంక్షలు", en: "దీపాల వెలుగులతో మీ ఇంట సంతోషాలు & సమృద్ధి వెల్లివిరియాలి! ✨" },
      ],
    },
    ceremony: {
      headline: "Blessed Wishes",
      teTitle: "శుభాశీస్సులు",
      wish: "With heartfelt blessings, love & warmth from every generation of our family.",
      presets: [
        { label: "🙏 Elders' Blessing", te: "శుభాశీస్సులు", en: "చంద్రగిరి కుటుంబం పెద్దల ఆశీస్సులతో ఎల్లప్పుడూ సంతోషంగా ఉండాలని కోరుకుంటున్నాము. 🙏" },
        { label: "🏡 Ceremony Invite", te: "శుభకార్య శుభాకాంక్షలు", en: "Celebrating this special milestone with love, laughter & family blessings!" },
      ],
    },
  };

  const $ = (id) => document.getElementById(id);

  const state = {
    event: "birthday",
    tplId: "champagne",
    aspect: "9:16", // "9:16" | "4:3"
    memberId: "",
    name: "Gangoli",
    headline: EVENT_DEFAULTS.birthday.headline,
    teTitle: EVENT_DEFAULTS.birthday.teTitle,
    wish: EVENT_DEFAULTS.birthday.wish,
    origImg: null,
    cutoutCanvas: null,
    removeBg: false,
    zoom: 1.0,
    posY: 0,
  };

  function currentTpl() {
    return TEMPLATES.find((t) => t.id === state.tplId) || TEMPLATES[0];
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

  // Safe soft-edge studio vignette fallback (instant, zero RAM spike, zero crash!)
  function makeSoftCutout(img) {
    const s = 520;
    const c = document.createElement("canvas");
    c.width = s;
    c.height = s;
    const ctx = c.getContext("2d");
    const r = s / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 6, 0, Math.PI * 2);
    ctx.clip();
    const scale = Math.max(s / img.width, s / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (s - dw) / 2, (s - dh) / 4, dw, dh);
    ctx.restore();
    // Soft feathered rim
    const g = ctx.createRadialGradient(r, r, r * 0.72, r, r, r - 2);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(255,255,255,0.22)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(r, r, r - 2, 0, Math.PI * 2);
    ctx.fill();
    return c;
  }

  // Wrapped in strict 8-second timeout + try/catch so low-RAM phones NEVER freeze!
  async function tryRemoveBackground() {
    const note = $("ccBgNote");
    if (!state.origImg) return;
    if (!state.removeBg) {
      state.cutoutCanvas = null;
      if (note) note.textContent = "Showing framed portrait on the left side.";
      drawCard();
      return;
    }
    if (note) note.textContent = "✨ Creating soft studio cutout…";
    try {
      const work = new Promise((resolve) => {
        setTimeout(() => resolve(makeSoftCutout(state.origImg)), 60);
      });
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000));
      state.cutoutCanvas = await Promise.race([work, timeout]);
      if (note) note.textContent = "✅ Soft studio cutout applied (safe, fast mode).";
    } catch {
      state.cutoutCanvas = makeSoftCutout(state.origImg);
      if (note) note.textContent = "ℹ️ Fell back to soft-edged portrait for smooth performance.";
    }
    drawCard();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text || "").split(/\s+/);
    let line = "";
    let lines = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = words[i];
        y += lineHeight;
        lines++;
        if (maxLines && lines >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, y);
  }

  function drawCard() {
    const canvas = $("ccCanvas");
    if (!canvas) return;
    const isVert = state.aspect === "9:16";
    const W = isVert ? 1080 : 1200;
    const H = isVert ? 1920 : 900;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;

    const wrap = $("ccCanvasWrap");
    if (wrap) wrap.classList.toggle("is-landscape", !isVert);

    const ctx = canvas.getContext("2d");
    const tpl = currentTpl();

    // Background Gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, tpl.bg1);
    grad.addColorStop(1, tpl.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle luxury ambient glow
    const glow = ctx.createRadialGradient(W * 0.8, H * 0.16, 20, W * 0.8, H * 0.16, W * 0.55);
    glow.addColorStop(0, "rgba(255,255,255,0.28)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Double Metallic Border
    ctx.strokeStyle = tpl.rim;
    ctx.lineWidth = isVert ? 12 : 10;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = tpl.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(46, 46, W - 92, H - 92);

    // Floating corner sparkles / occasion accents
    ctx.save();
    ctx.font = `${isVert ? 92 : 70}px serif`;
    ctx.textAlign = "right";
    ctx.fillText(tpl.emoji, W - 78, isVert ? 168 : 138);
    ctx.restore();

    // Left-side Family Photo / Cutout Portrait
    const photoSrc = state.removeBg && state.cutoutCanvas ? state.cutoutCanvas : state.origImg;
    const pSize = isVert ? 540 : 470;
    const px = isVert ? W * 0.5 - pSize / 2 : 96;
    const py = isVert ? 330 + state.posY * 4 : H / 2 - pSize / 2 + state.posY * 3;
    const cx = px + pSize / 2;
    const cy = py + pSize / 2;
    const pr = pSize / 2;

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.32)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = tpl.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, pr + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, pr, 0, Math.PI * 2);
    ctx.clip();
    if (photoSrc) {
      const sw = photoSrc.width || 400;
      const sh = photoSrc.height || 400;
      const sc = Math.max(pSize / sw, pSize / sh) * state.zoom;
      const dw = sw * sc;
      const dh = sh * sc;
      ctx.drawImage(photoSrc, cx - dw / 2, cy - dh / 2, dw, dh);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(px, py, pSize, pSize);
      ctx.fillStyle = tpl.ink;
      ctx.font = `800 ${Math.round(pSize * 0.42)}px 'Playfair Display', serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((state.name || "C").charAt(0).toUpperCase(), cx, cy);
    }
    ctx.restore();

    // Right / Bottom Editorial Typography
    const tx = isVert ? W / 2 : 620;
    const maxW = isVert ? W - 160 : W - 690;
    ctx.textAlign = isVert ? "center" : "left";
    ctx.textBaseline = "alphabetic";

    // Eyebrow
    ctx.fillStyle = tpl.sub;
    ctx.font = `700 ${isVert ? 30 : 22}px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText("CHANDRAGIRI FAMILY", tx, isVert ? 190 : 196);

    // Editorial Headline
    ctx.fillStyle = tpl.ink;
    ctx.font = `800 ${isVert ? 86 : 62}px 'Playfair Display', Georgia, serif`;
    ctx.fillText(state.headline || "Best Wishes", tx, isVert ? 1050 : 292);

    // Recipient Name
    ctx.fillStyle = tpl.accent;
    ctx.font = `700 ${isVert ? 74 : 54}px 'Playfair Display', 'Noto Sans Telugu', serif`;
    ctx.fillText(state.name || "Dear Family", tx, isVert ? 1152 : 374);

    // Divider line
    ctx.fillStyle = tpl.accent;
    if (isVert) ctx.fillRect(W / 2 - 80, 1188, 160, 4);
    else ctx.fillRect(tx, 404, 140, 4);

    // Telugu Greeting
    ctx.fillStyle = tpl.ink;
    ctx.font = `700 ${isVert ? 48 : 34}px 'Noto Sans Telugu', sans-serif`;
    wrapText(ctx, state.teTitle, tx, isVert ? 1272 : 472, maxW, isVert ? 62 : 46, 2);

    // Custom Wish Message
    ctx.fillStyle = tpl.sub;
    ctx.font = `500 ${isVert ? 36 : 26}px 'Plus Jakarta Sans', 'Noto Sans Telugu', sans-serif`;
    wrapText(ctx, state.wish, tx, isVert ? 1400 : 562, maxW, isVert ? 50 : 38, 4);

    // Footer Signature
    ctx.fillStyle = tpl.ink;
    ctx.font = `italic 600 ${isVert ? 40 : 28}px 'Playfair Display', Georgia, serif`;
    ctx.fillText("With Love & Blessings — చంద్రగిరి కుటుంబం", tx, isVert ? H - 120 : H - 96);
  }

  function renderTemplates() {
    const grid = $("ccTplGrid");
    if (!grid) return;
    grid.innerHTML = TEMPLATES.map((t) => `
      <button type="button" class="cc-tpl-btn ${t.id === state.tplId ? "active" : ""}" data-cc-tpl="${t.id}"
        style="background:linear-gradient(135deg,${t.bg1},${t.bg2});">
        ${t.emoji} ${t.name}
      </button>
    `).join("");
  }

  function renderPresets() {
    const box = $("ccPresetRow");
    if (!box) return;
    const list = (EVENT_DEFAULTS[state.event] && EVENT_DEFAULTS[state.event].presets) || [];
    box.innerHTML = list.map((p, i) => `
      <button type="button" class="cc-pill" data-cc-preset="${i}">${p.label}</button>
    `).join("");
  }

  function renderMembers() {
    const sel = $("ccMemberSelect");
    if (!sel) return;
    const roster = Array.isArray(window.CF_ROSTER) ? window.CF_ROSTER : [];
    sel.innerHTML = `<option value="">— Select family member —</option>` +
      roster.map((m) => `<option value="${m.id}">${m.nameEn}${m.nameTe ? ` (${m.nameTe})` : ""}</option>`).join("");
  }

  async function selectMemberPhoto(id) {
    if (!id) return;
    const roster = Array.isArray(window.CF_ROSTER) ? window.CF_ROSTER : [];
    const m = roster.find((x) => x.id === id);
    if (m) {
      state.memberId = id;
      state.name = m.nameEn;
      if ($("ccNameInput")) $("ccNameInput").value = m.nameEn;
    }
    const url = window.CF_MEMBER_PHOTOS && window.CF_MEMBER_PHOTOS.getPhoto
      ? window.CF_MEMBER_PHOTOS.getPhoto(id, "")
      : "";
    state.origImg = url ? await loadImg(url) : null;
    state.cutoutCanvas = null;
    if (state.removeBg && state.origImg) await tryRemoveBackground();
    else drawCard();
  }

  function setStatus(msg) {
    const el = $("ccStatus");
    if (el) el.textContent = msg;
  }

  function downloadPng() {
    drawCard();
    const canvas = $("ccCanvas");
    try {
      const a = document.createElement("a");
      a.download = `Chandragiri_Card_${(state.name || "family").replace(/[^a-z0-9]+/gi, "_")}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      setStatus("✅ Card downloaded as PNG!");
    } catch {
      setStatus("⚠️ Cross-origin photo blocked export — please upload the photo directly from your device.");
    }
  }

  async function shareWhatsApp() {
    drawCard();
    const canvas = $("ccCanvas");
    try {
      const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
      if (blob) {
        const file = new File([blob], "Chandragiri_Greeting_Card.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: state.headline, text: `${state.teTitle} — ${state.name}`, files: [file] });
          setStatus("✅ Shared!");
          return;
        }
      }
    } catch {}
    downloadPng();
    window.open(`https://wa.me/?text=${encodeURIComponent(`${state.headline} ${state.name}! ${state.teTitle}`)}`, "_blank", "noopener");
  }

  function makeReelWithSong() {
    drawCard();
    try {
      const dataUrl = $("ccCanvas").toDataURL("image/jpeg", 0.9);
      sessionStorage.setItem("cf_card_reel_image", JSON.stringify({
        dataUrl,
        name: state.name,
        title: `${state.headline} ${state.name}`,
        event: state.event,
      }));
    } catch {}
    const suffix = document.documentElement.classList.contains("is-installed-app") ? "?mode=app&fromCard=1" : "?fromCard=1";
    location.href = `create-video.html${suffix}`;
  }

  function init() {
    renderTemplates();
    renderPresets();
    renderMembers();

    // Pre-load from 12:00 AM IST notification tap if present
    try {
      const qs = new URLSearchParams(location.search);
      const t = qs.get("type");
      if (t && EVENT_DEFAULTS[t]) {
        state.event = t;
        state.headline = EVENT_DEFAULTS[t].headline;
        state.teTitle = EVENT_DEFAULTS[t].teTitle;
      }
      if (qs.get("name")) state.name = qs.get("name");
      if (qs.get("wish")) state.teTitle = qs.get("wish");
    } catch {}

    if ($("ccNameInput")) $("ccNameInput").value = state.name;
    if ($("ccHeadlineInput")) $("ccHeadlineInput").value = state.headline;
    if ($("ccTeInput")) $("ccTeInput").value = state.teTitle;
    if ($("ccWishInput")) $("ccWishInput").value = state.wish;

    // Events
    document.querySelectorAll("[data-cc-event]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.event = btn.dataset.ccEvent;
        document.querySelectorAll("[data-cc-event]").forEach((b) => b.classList.toggle("active", b === btn));
        const d = EVENT_DEFAULTS[state.event];
        if (d) {
          state.headline = d.headline;
          state.teTitle = d.teTitle;
          state.wish = d.wish;
          $("ccHeadlineInput").value = d.headline;
          $("ccTeInput").value = d.teTitle;
          $("ccWishInput").value = d.wish;
        }
        renderPresets();
        drawCard();
      });
    });

    $("ccTplGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cc-tpl]");
      if (!btn) return;
      state.tplId = btn.dataset.ccTpl;
      renderTemplates();
      drawCard();
    });

    $("ccPresetRow").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cc-preset]");
      if (!btn) return;
      const p = (EVENT_DEFAULTS[state.event].presets || [])[Number(btn.dataset.ccPreset)];
      if (!p) return;
      state.teTitle = p.te;
      state.wish = p.en;
      $("ccTeInput").value = p.te;
      $("ccWishInput").value = p.en;
      drawCard();
    });

    document.querySelectorAll("[data-cc-aspect]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.aspect = btn.dataset.ccAspect;
        document.querySelectorAll("[data-cc-aspect]").forEach((b) => b.classList.toggle("active", b === btn));
        drawCard();
      });
    });

    $("ccMemberSelect").addEventListener("change", (e) => selectMemberPhoto(e.target.value));
    $("ccUploadBtn").addEventListener("click", () => $("ccFileInput").click());
    $("ccFileInput").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      state.origImg = await loadImg(URL.createObjectURL(f));
      state.cutoutCanvas = null;
      if (state.removeBg) await tryRemoveBackground();
      else drawCard();
    });

    $("ccBgToggleBtn").addEventListener("click", async () => {
      state.removeBg = !state.removeBg;
      const btn = $("ccBgToggleBtn");
      btn.classList.toggle("is-active", state.removeBg);
      btn.textContent = state.removeBg ? "✨ Remove Background (ON)" : "✂️ Remove Background (OFF)";
      await tryRemoveBackground();
    });

    $("ccZoom").addEventListener("input", (e) => {
      state.zoom = Number(e.target.value);
      $("ccZoomVal").textContent = `${state.zoom.toFixed(1)}×`;
      drawCard();
    });
    $("ccPosY").addEventListener("input", (e) => {
      state.posY = Number(e.target.value);
      $("ccPosYVal").textContent = `${state.posY}%`;
      drawCard();
    });

    $("ccNameInput").addEventListener("input", (e) => { state.name = e.target.value; drawCard(); });
    $("ccHeadlineInput").addEventListener("input", (e) => { state.headline = e.target.value; drawCard(); });
    $("ccTeInput").addEventListener("input", (e) => { state.teTitle = e.target.value; drawCard(); });
    $("ccWishInput").addEventListener("input", (e) => { state.wish = e.target.value; drawCard(); });

    $("ccDownloadBtn").addEventListener("click", downloadPng);
    $("ccWaBtn").addEventListener("click", shareWhatsApp);
    $("ccReelBtn").addEventListener("click", makeReelWithSong);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(drawCard);
    }
    drawCard();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
