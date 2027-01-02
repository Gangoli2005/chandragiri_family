/**
 * Chandragiri Family — Multi-Directional Celebration Motion Shower
 * Whenever a celebration is active today (IST) — OR when tapped via the
 * "🎉 Celebrate!" button — launches 4 synchronized GPU-accelerated streams:
 *   1. Falling gold-rimmed portraits & wish pills from TOP
 *   2. Floating glowing balloons/bubbles with photo & name from BOTTOM
 *   3. Gliding portrait + ribbon banner from LEFT
 *   4. Gliding wish card + portrait tile from RIGHT
 * Supports multiple celebrations on the same day by alternating evenly!
 */
(function () {
  "use strict";

  const CONFETTI_COLORS = ["#f0c060", "#fde68a", "#e11d48", "#38bdf8", "#10b981", "#fb923c"];
  let activeTimer = null;

  function getTodayIST() {
    try {
      const override = new URLSearchParams(location.search).get("testDate");
      if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) {
        const [, m, d] = override.split("-").map(Number);
        return { m, d };
      }
    } catch {}
    const str = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const [, m, d] = str.split("-").map(Number);
    return { m, d };
  }

  function resolvePortrait(id, nameHint, fallback) {
    if (window.CF_MEMBER_PHOTOS) {
      if (id && typeof window.CF_MEMBER_PHOTOS.getPhoto === "function") {
        const p = window.CF_MEMBER_PHOTOS.getPhoto(id, "");
        if (p) return p;
      }
      if (nameHint && typeof window.CF_MEMBER_PHOTOS.getByNameHint === "function") {
        const h = window.CF_MEMBER_PHOTOS.getByNameHint(nameHint, "");
        if (h) return h;
      }
    }
    return fallback || "assets/family-founders.jpg";
  }

  function getCelebrationsForShower(allowFallback) {
    const cal = window.CF_CELEBRATIONS || {};
    const { m, d } = getTodayIST();
    const list = [];

    (cal.birthdays || []).forEach((b, idx) => {
      if (Number(b.month) === m && Number(b.day) === d) {
        list.push({
          kind: "birthday",
          emoji: "🎂",
          name: b.nameEn || b.nameTe,
          te: `${b.nameTe || b.nameEn} గారికి పుట్టినరోజు శుభాకాంక్షలు!`,
          label: `Happy Birthday ${b.nameEn || b.nameTe}!`,
          photo: resolvePortrait(`bday-${idx}-${b.nameEn}`, b.nameEn, "assets/family-founders.jpg"),
        });
      }
    });
    (cal.occasions || []).forEach((o) => {
      if (Number(o.month) === m && Number(o.day) === d) {
        const clean = String(o.nameEn || o.nameTe || "Couple").replace(/\s*Wedding Anniversary\s*$/i, "").trim();
        list.push({
          kind: o.kind === "welcome" ? "ceremony" : "anniversary",
          emoji: o.kind === "welcome" ? "🎊" : "💍",
          name: clean,
          te: o.nameTe || "శుభాకాంక్షలు!",
          label: o.kind === "welcome" ? clean : `Happy Anniversary ${clean}!`,
          photo: resolvePortrait("", clean, "assets/cover-all-together.jpg"),
        });
      }
    });
    (cal.festivals || []).forEach((f) => {
      if (Number(f.month) === m && Number(f.day) === d) {
        list.push({
          kind: "festival",
          emoji: "🪔",
          name: f.nameEn || f.nameTe,
          te: `${f.nameTe || f.nameEn} శుభాకాంక్షలు!`,
          label: `Happy ${f.nameEn || f.nameTe}!`,
          photo: f.photoUrl || "assets/cards/card-festival.jpg",
        });
      }
    });

    if (!list.length && allowFallback) {
      const b0 = (cal.birthdays || [])[0] || { nameEn: "Chandragiri Family", nameTe: "చంద్రగిరి కుటుంబం" };
      list.push({
        kind: "ceremony",
        emoji: "🎉",
        name: b0.nameEn,
        te: "చంద్రగిరి కుటుంబ శుభాకాంక్షలు!",
        label: `Celebrating ${b0.nameEn}!`,
        photo: resolvePortrait(`bday-0-${b0.nameEn}`, b0.nameEn, "assets/cover-all-together.jpg"),
      });
    }
    return list;
  }

  function ensureLayer() {
    let layer = document.getElementById("cfCelebrationMotionLayer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "cfCelebrationMotionLayer";
      layer.className = "cfm-layer";
      layer.setAttribute("aria-hidden", "true");
      layer.hidden = true;
      document.body.appendChild(layer);
    }
    return layer;
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function playShower(allowFallback) {
    const items = getCelebrationsForShower(allowFallback);
    if (!items.length) return;
    if (activeTimer) { clearTimeout(activeTimer); activeTimer = null; }

    const layer = ensureLayer();
    const parts = [];

    // 1. Falling Down from Top (alternating all celebrated people!)
    for (let i = 0; i < 8; i++) {
      const p = items[i % items.length];
      const left = 5 + ((i * 12) % 82);
      const dur = 6.2 + (i % 3) * 1.1;
      const delay = (i * 0.45).toFixed(2);
      parts.push(`
        <div class="cfm-fall-item" style="left:${left}%;--dur:${dur}s;--delay:${delay}s;">
          <img src="${esc(p.photo)}" alt="" />
          <span>${p.emoji} ${esc(p.label)}</span>
        </div>`);
    }

    // Confetti bits
    for (let i = 0; i < 28; i++) {
      const left = Math.random() * 96;
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const dur = 4.6 + Math.random() * 2.8;
      const delay = (Math.random() * 2.2).toFixed(2);
      const drift = Math.round((Math.random() - 0.5) * 90);
      parts.push(`<span class="cfm-confetti" style="left:${left}%;background:${color};--dur:${dur}s;--delay:${delay}s;--drift:${drift}px;"></span>`);
    }

    // 2. Floating Upward from Bottom (glowing photo bubbles)
    for (let i = 0; i < 6; i++) {
      const p = items[i % items.length];
      const left = 8 + ((i * 15) % 78);
      const dur = 6.8 + (i % 2) * 1.3;
      const delay = (0.3 + i * 0.55).toFixed(2);
      parts.push(`
        <div class="cfm-rise-bubble" style="left:${left}%;--dur:${dur}s;--delay:${delay}s;">
          <img src="${esc(p.photo)}" alt="" />
          <span>${esc(p.name)}</span>
        </div>`);
    }

    // 3. Gliding In from Left Side
    items.slice(0, 2).forEach((p, idx) => {
      parts.push(`
        <div class="cfm-glide cfm-glide--left" style="--top:${22 + idx * 18}%;--delay:${0.25 + idx * 0.9}s;">
          <img src="${esc(p.photo)}" alt="" />
          <div>
            <strong>${p.emoji} ${esc(p.label)}</strong>
            <small>${esc(p.te)}</small>
          </div>
        </div>`);
    });

    // 4. Gliding In from Right Side
    items.slice(0, 2).forEach((p, idx) => {
      const alt = items[(idx + 1) % items.length] || p;
      parts.push(`
        <div class="cfm-glide cfm-glide--right" style="--top:${30 + idx * 18}%;--delay:${0.5 + idx * 0.9}s;">
          <img src="${esc(alt.photo)}" alt="" />
          <div>
            <strong>${alt.emoji} ${esc(alt.name)}</strong>
            <small>${esc(alt.te)}</small>
          </div>
        </div>`);
    });

    layer.innerHTML = parts.join("");
    layer.hidden = false;

    activeTimer = setTimeout(() => {
      layer.hidden = true;
      layer.innerHTML = "";
    }, 10500);
  }

  function mountButton() {
    if (document.getElementById("cfCelebrateReplayBtn")) return;
    const btn = document.createElement("button");
    btn.id = "cfCelebrateReplayBtn";
    btn.type = "button";
    btn.className = "cfm-replay-btn";
    const todayCount = getCelebrationsForShower(false).length;
    btn.textContent = todayCount > 0 ? `🎉 Celebrate (${todayCount})!` : "🎉 Celebrate!";
    btn.title = "Replay full-screen celebration animation";
    btn.addEventListener("click", () => playShower(true));
    document.body.appendChild(btn);
  }

  function init() {
    mountButton();
    // Auto-play on active celebration days once intro finishes (or immediately on Events/Cards!)
    const startIfActive = () => {
      if (getCelebrationsForShower(false).length > 0 && !document.body.classList.contains("intro-active")) {
        playShower(false);
      }
    };
    setTimeout(startIfActive, 1400);
  }

  window.CF_CELEBRATION_MOTION = { play: () => playShower(true), playIfToday: () => playShower(false) };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
