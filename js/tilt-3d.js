/**
 * Chandragiri Family — Interactive 3D Card Tilt, Glare & Flip Engine
 * - Applies smooth 3D perspective tilt (maxTilt: 10deg) + moving specular glare
 *   across Dashboard, Branch, Event, Gallery, Family & Greeting cards!
 * - Desktop: pointer/mouse move tracking with smooth reset
 * - Mobile: non-blocking touchmove drag + subtle deviceorientation gyroscope tilt
 * - Cards Studio: interactive 180° 3D Flip button + live back-face text/accent sync!
 */
(function () {
  "use strict";

  const MAX_TILT = 10; // degrees
  const SELECTORS = [
    ".cf-dh-qcard",
    ".cf-dh-bcard",
    ".cf-dh-hero-spot",
    ".ev-card",
    ".ev-spot",
    ".gal-card",
    ".cf-mini-card",
    ".cf-spot-card",
    "#lgcCanvasFrame",
  ].join(",");

  const OCCASION_ACCENTS = {
    birthday: ["🎈", "✨", "🎉"],
    anniversary: ["💖", "✨", "💍"],
    festival: ["🪔", "🌼", "✨"],
    ceremony: ["🪷", "✨", "🙏"],
  };

  const bound = new WeakSet();
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ensureGlare(el) {
    if (el.querySelector(":scope > .cf3d-glare")) return;
    const g = document.createElement("span");
    g.className = "cf3d-glare";
    g.setAttribute("aria-hidden", "true");
    el.appendChild(g);
  }

  function applyTilt(el, clientX, clientY) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    const py = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
    const ry = (px - 0.5) * 2 * MAX_TILT;
    const rx = (0.5 - py) * 2 * MAX_TILT;
    el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
    el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--glare-op", "1");
  }

  function resetTilt(el) {
    el.classList.remove("is-tilting");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--glare-op", "0");
  }

  function bindCard(el) {
    if (!el || bound.has(el)) return;
    bound.add(el);
    el.classList.add("cf3d-card");
    ensureGlare(el);
    if (prefersReduced) return;

    // Desktop Mouse Tilt
    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") el.classList.add("is-tilting");
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") applyTilt(el, e.clientX, e.clientY);
    });
    el.addEventListener("pointerleave", () => resetTilt(el));

    // Mobile Touch Drag Tilt — strictly passive, never calls preventDefault(),
    // and only tilts on horizontal gestures so vertical page scrolling stays effortless!
    let startX = 0;
    let startY = 0;
    el.addEventListener("touchstart", (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      startX = t.clientX;
      startY = t.clientY;
    }, { passive: true });
    el.addEventListener("touchmove", (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      const dx = Math.abs(t.clientX - startX);
      const dy = Math.abs(t.clientY - startY);
      if (dy > dx) {
        resetTilt(el);
        return;
      }
      el.classList.add("is-tilting");
      applyTilt(el, t.clientX, t.clientY);
    }, { passive: true });
    el.addEventListener("touchend", () => resetTilt(el), { passive: true });
    el.addEventListener("touchcancel", () => resetTilt(el), { passive: true });
  }

  function scanAndBind() {
    document.querySelectorAll(SELECTORS).forEach(bindCard);
  }

  // Subtle mobile gyroscope parallax on the featured Greeting Card / Spotlight
  function initGyro() {
    if (prefersReduced || !window.DeviceOrientationEvent) return;
    window.addEventListener("deviceorientation", (e) => {
      if (e.gamma == null || e.beta == null) return;
      const target = document.getElementById("lgcCanvasFrame") || document.querySelector(".cf-dh-hero-spot");
      if (!target || target.classList.contains("is-tilting")) return;
      const ry = Math.max(-7, Math.min(7, (e.gamma || 0) * 0.25));
      const rx = Math.max(-7, Math.min(7, ((e.beta || 45) - 45) * 0.22));
      target.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      target.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
    }, { passive: true });
  }

  // Sync Greeting Card 3D Back Face & Floating Accents
  function syncCardBack() {
    const nameEl = document.getElementById("cf3dBackTo");
    const teEl = document.getElementById("cf3dBackTe");
    const msgEl = document.getElementById("cf3dBackMsg");
    if (nameEl) nameEl.textContent = (document.getElementById("lgcNameInput")?.value || "Dear Family").trim();
    if (teEl) teEl.textContent = (document.getElementById("lgcWishTeInput")?.value || "శుభాకాంక్షలు!").trim();
    if (msgEl) msgEl.textContent = (document.getElementById("lgcWishInput")?.value || "May every moment shine with love & joy!").trim();
  }

  function setCardAccents(occ) {
    const pair = OCCASION_ACCENTS[occ] || OCCASION_ACCENTS.birthday;
    const tl = document.getElementById("cf3dAccTL");
    const tr = document.getElementById("cf3dAccTR");
    const br = document.getElementById("cf3dAccBR");
    if (tl) tl.textContent = pair[0];
    if (tr) tr.textContent = pair[1];
    if (br) br.textContent = pair[2];
  }

  function initFlipStage() {
    const btn = document.getElementById("cf3dFlipBtn");
    const inner = document.getElementById("cf3dFlipInner");
    if (!btn || !inner) return;
    btn.addEventListener("click", () => {
      syncCardBack();
      const flipped = inner.classList.toggle("is-flipped");
      btn.classList.toggle("is-flipped", flipped);
      btn.textContent = flipped ? "🔄 Flip to Front (3D)" : "🔄 Flip Card (3D)";
    });
    ["lgcNameInput", "lgcWishTeInput", "lgcWishInput"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", syncCardBack);
    });
    document.querySelectorAll("[data-lgc-occ]").forEach((b) => {
      b.addEventListener("click", () => {
        setCardAccents(b.dataset.lgcOcc);
        setTimeout(syncCardBack, 60);
      });
    });
    syncCardBack();
    setCardAccents("birthday");

    // Pre-load card automatically when opened from a 12:00 AM IST celebration notification tap!
    try {
      const qs = new URLSearchParams(location.search);
      if (qs.get("celebration")) {
        const name = qs.get("name");
        const wish = qs.get("wish");
        const type = qs.get("type");
        if (type && document.querySelector(`[data-lgc-occ="${type}"]`)) {
          document.querySelector(`[data-lgc-occ="${type}"]`).click();
        }
        if (name && document.getElementById("lgcNameInput")) {
          const inp = document.getElementById("lgcNameInput");
          inp.value = name;
          inp.dispatchEvent(new Event("input", { bubbles: true }));
        }
        if (wish && document.getElementById("lgcWishTeInput")) {
          const w = document.getElementById("lgcWishTeInput");
          w.value = wish;
          w.dispatchEvent(new Event("input", { bubbles: true }));
        }
        setTimeout(syncCardBack, 120);
      }
    } catch {}
  }

  function init() {
    scanAndBind();
    initGyro();
    initFlipStage();
    // Watch for dynamically rendered cards (dashboard, events, gallery, tree)
    if ("MutationObserver" in window) {
      let timer = null;
      const obs = new MutationObserver(() => {
        if (timer) return;
        timer = setTimeout(() => {
          timer = null;
          scanAndBind();
        }, 180);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
