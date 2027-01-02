/**
 * Chandragiri Family — 24-Hour Continuous IST Celebration Motion System
 * - Active ALL DAY LONG (00:00:00 – 23:59:59 Asia/Kolkata) strictly on the Home Page!
 * - Never expires after a few seconds or a single view; automatically switches at midnight IST.
 * - Multi-color glowing frames (Gold, Rose, Emerald, Violet, Coral, Sky Cyan).
 * - Mixes multiple same-day celebrations evenly across falling, rising & side-gliding streams.
 */
(function () {
  "use strict";

  const COLORS = ["gold", "rose", "emerald", "violet", "coral", "cyan"];
  let lastDateKey = "";
  let userPaused = false;
  let forcePreview = false;

  function isHomePage() {
    const p = (location.pathname || "").toLowerCase();
    return p === "/" || p.endsWith("/index.html") || p.endsWith("index.html");
  }

  function getTodayIST() {
    try {
      const override = new URLSearchParams(location.search).get("testDate");
      if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) {
        const [, m, d] = override.split("-").map(Number);
        return { dateStr: override, m, d };
      }
    } catch {}
    const dateStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date()); // YYYY-MM-DD strictly in IST (00:00:00 - 23:59:59)
    const [, m, d] = dateStr.split("-").map(Number);
    return { dateStr, m, d };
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

  function getCelebrations(allowFallback) {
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

  function renderContinuousLayer(allowFallback) {
    const layer = ensureLayer();
    const items = getCelebrations(allowFallback);
    if (!items.length || userPaused) {
      layer.hidden = true;
      layer.innerHTML = "";
      return;
    }

    const parts = [];

    // 1. Gentle Swaying Fall (Top -> Bottom, Infinite, 6 Vibrant Colors)
    for (let i = 0; i < 8; i++) {
      const p = items[i % items.length];
      const col = COLORS[i % COLORS.length];
      const left = 4 + ((i * 12.5) % 82);
      const dur = (9 + (i % 3) * 1.8).toFixed(1);
      const delay = (i * 1.25).toFixed(2);
      const shapeCls = i % 2 === 1 ? " is-rounded" : "";
      parts.push(`
        <div class="cfm-fall-item cfm-c-${col}${shapeCls}" style="left:${left}%;--dur:${dur}s;--delay:${delay}s;">
          <img src="${esc(p.photo)}" alt="" />
          <span>${p.emoji} ${esc(p.label)}</span>
        </div>`);
    }

    // Continuous multi-color confetti
    for (let i = 0; i < 20; i++) {
      const col = COLORS[i % COLORS.length];
      const left = ((i * 4.9 + 2) % 96).toFixed(1);
      const dur = (7 + (i % 4) * 1.3).toFixed(1);
      const delay = (i * 0.45).toFixed(2);
      const drift = Math.round(((i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 12)));
      parts.push(`<span class="cfm-confetti cfm-c-${col}" style="left:${left}%;--dur:${dur}s;--delay:${delay}s;--drift:${drift}px;"></span>`);
    }

    // 2. Floating Balloon Rise (Bottom -> Top, Infinite)
    for (let i = 0; i < 6; i++) {
      const p = items[(i + 1) % items.length];
      const col = COLORS[(i + 2) % COLORS.length];
      const left = 6 + ((i * 16) % 80);
      const dur = (10 + (i % 3) * 1.6).toFixed(1);
      const delay = (i * 1.7).toFixed(2);
      parts.push(`
        <div class="cfm-rise-bubble cfm-c-${col}" style="left:${left}%;--dur:${dur}s;--delay:${delay}s;">
          <img src="${esc(p.photo)}" alt="" />
          <span>${esc(p.name)}</span>
        </div>`);
    }

    // 3. Side-Gliding Ribbon Entrances (Left & Right, Infinite)
    const leftCount = Math.min(2, items.length);
    for (let i = 0; i < leftCount; i++) {
      const p = items[i];
      const col = COLORS[i % COLORS.length];
      parts.push(`
        <div class="cfm-glide cfm-glide--left cfm-c-${col}" style="--top:${24 + i * 20}%;--delay:${(0.5 + i * 5.2).toFixed(1)}s;">
          <img src="${esc(p.photo)}" alt="" />
          <div>
            <strong>${p.emoji} ${esc(p.label)}</strong>
            <small>${esc(p.te)}</small>
          </div>
        </div>`);
    }
    for (let i = 0; i < leftCount; i++) {
      const p = items[(i + 1) % items.length];
      const col = COLORS[(i + 3) % COLORS.length];
      parts.push(`
        <div class="cfm-glide cfm-glide--right cfm-c-${col}" style="--top:${32 + i * 20}%;--delay:${(2.5 + i * 5.2).toFixed(1)}s;">
          <img src="${esc(p.photo)}" alt="" />
          <div>
            <strong>${p.emoji} ${esc(p.name)}</strong>
            <small>${esc(p.te)}</small>
          </div>
        </div>`);
    }

    layer.innerHTML = parts.join("");
    layer.hidden = false;
  }

  function updateButton() {
    const btn = document.getElementById("cfCelebrateReplayBtn");
    if (!btn) return;
    const count = getCelebrations(false).length;
    if (count > 0) {
      btn.textContent = userPaused ? `🎉 Resume Celebration (${count})` : `✨ Celebrating (${count}) • Pause`;
    } else {
      btn.textContent = forcePreview && !userPaused ? "✨ Hide Preview" : "🎉 Preview Celebration";
    }
  }

  function mountButton() {
    if (document.getElementById("cfCelebrateReplayBtn")) return;
    const btn = document.createElement("button");
    btn.id = "cfCelebrateReplayBtn";
    btn.type = "button";
    btn.className = "cfm-replay-btn";
    btn.addEventListener("click", () => {
      const hasToday = getCelebrations(false).length > 0;
      if (hasToday) {
        userPaused = !userPaused;
        renderContinuousLayer(false);
      } else {
        forcePreview = !forcePreview;
        userPaused = !forcePreview;
        renderContinuousLayer(forcePreview);
      }
      updateButton();
    });
    document.body.appendChild(btn);
    updateButton();
  }

  function syncForISTDay() {
    if (!isHomePage()) return;
    if (document.body.classList.contains("intro-active")) return;
    const { dateStr } = getTodayIST();
    if (dateStr !== lastDateKey) {
      lastDateKey = dateStr;
      userPaused = false;
      forcePreview = false;
      renderContinuousLayer(false);
      updateButton();
    }
  }

  function init() {
    if (!isHomePage()) return;
    mountButton();
    // Start smoothly as soon as Welcome Intro is dismissed (or immediately if skipped)
    setTimeout(syncForISTDay, 900);
    // Keep checking every 30s so it auto-activates/switches at exact 12:00 AM IST midnight!
    setInterval(syncForISTDay, 30000);
    // Live update portraits as soon as Supabase portraits finish loading
    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.onChange === "function") {
      window.CF_MEMBER_PHOTOS.onChange(() => {
        if (!userPaused && (getCelebrations(false).length > 0 || forcePreview)) {
          renderContinuousLayer(forcePreview);
        }
      });
    }
  }

  window.CF_CELEBRATION_MOTION = {
    play: () => { forcePreview = true; userPaused = false; renderContinuousLayer(true); updateButton(); },
    stop: () => { userPaused = true; renderContinuousLayer(false); updateButton(); },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
