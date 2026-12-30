/**
 * Chandragiri Family — Full-Screen Celebration Spotlight Screen
 * Triggers immediately when opening a push notification or email link containing:
 *   ?celebration=<eventId>&name=<name>&type=<birthday|anniversary|festival|ceremony>&autoplay=true
 * Shows the celebrant's glowing portrait photo FIRST, animated confetti/petals,
 * bilingual Telugu + English wishes, 🔊 Play Wish button, and 💌 Write Your Wish box!
 */
(function () {
  "use strict";

  function escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function findCelebrationDetails(params) {
    const rawId = (params.get("celebration") || "").trim();
    const rawName = (params.get("name") || "").trim();
    const rawType = (params.get("type") || "birthday").toLowerCase();
    const cal = window.CF_CELEBRATIONS || {};

    // Try exact match in birthdays / occasions / festivals by name or slug
    const slug = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const targetSlug = slug(rawName || rawId);

    const bHit = (cal.birthdays || []).find((b, i) => `bday-${i}-${b.nameEn}`.toLowerCase() === rawId.toLowerCase() || slug(b.nameEn) === targetSlug);
    if (bHit) {
      return {
        type: "birthday",
        nameEn: bHit.nameEn,
        nameTe: bHit.nameTe,
        headlineTe: `${bHit.nameTe} గారికి పుట్టినరోజు శుభాకాంక్షలు!`,
        headlineEn: `Happy Birthday, ${bHit.nameEn}!`,
        message: bHit.wishEn || `Wishing dear ${bHit.nameEn} endless joy, great health & bright smiles all year long!`,
      };
    }

    const oHit = (cal.occasions || []).find((o) => slug(o.nameEn).includes(targetSlug) && targetSlug.length >= 3);
    if (oHit) {
      const cleanName = String(oHit.nameEn || "").replace(/\s*Wedding Anniversary\s*$/i, "").trim();
      const isCer = oHit.kind === "welcome";
      return {
        type: isCer ? "ceremony" : "anniversary",
        nameEn: cleanName,
        nameTe: oHit.nameTe,
        headlineTe: oHit.wishTe || oHit.nameTe,
        headlineEn: oHit.wishEn || (isCer ? cleanName : `Happy Wedding Anniversary, ${cleanName}!`),
        message: oHit.wishEn || "Sending warm love and heartfelt blessings from the Chandragiri Family!",
      };
    }

    const fHit = (cal.festivals || []).find((f) => slug(f.nameEn) === targetSlug);
    if (fHit) {
      return {
        type: "festival",
        nameEn: fHit.nameEn,
        nameTe: fHit.nameTe,
        headlineTe: fHit.wishTe || `అందరికీ ${fHit.nameTe} శుభాకాంక్షలు!`,
        headlineEn: fHit.wishEn || `Happy ${fHit.nameEn}!`,
        message: fHit.wishEn || "May marigold lights, prosperity & joy fill every Chandragiri home!",
      };
    }

    const prettyName = rawName || rawId.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "Chandragiri Family";
    return {
      type: rawType,
      nameEn: prettyName,
      nameTe: prettyName,
      headlineTe: rawType === "anniversary" ? `పెళ్లి రోజు శుభాకాంక్షలు — ${prettyName}!` : rawType === "festival" ? `పండుగ శుభాకాంక్షలు — ${prettyName}!` : `పుట్టినరోజు శుభాకాంక్షలు — ${prettyName}!`,
      headlineEn: rawType === "anniversary" ? `Happy Anniversary, ${prettyName}!` : rawType === "festival" ? `Happy ${prettyName}!` : `Happy Birthday, ${prettyName}!`,
      message: "Warmest love and heartfelt blessings from the entire Chandragiri Family! 🎉",
    };
  }

  function resolvePortrait(ev) {
    const fallback = ev.type === "festival" ? "assets/hero-banner.jpg" : "assets/family-founders.jpg";
    if (window.CF_MEMBER_PHOTOS && window.CF_MEMBER_PHOTOS.getByNameHint) {
      return window.CF_MEMBER_PHOTOS.getByNameHint(ev.nameEn, fallback, ev.type);
    }
    return fallback;
  }

  function speakCelebration(ev) {
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const line =
        ev.type === "birthday"
          ? `Wish you many more happy returns of the day, ${ev.nameEn}!`
          : ev.type === "anniversary"
          ? `Happy wedding anniversary, ${ev.nameEn}! Wishing you both a lifetime of love and happiness!`
          : `${ev.headlineEn}. ${ev.message}`;
      const u = new SpeechSynthesisUtterance(line);
      u.lang = "en-IN";
      u.rate = 0.94;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function mount() {
    const params = new URLSearchParams(location.search);
    if (!params.get("celebration")) return;
    const ev = findCelebrationDetails(params);
    const autoplay = params.get("autoplay") === "true";

    const overlay = document.createElement("div");
    overlay.id = "cfCelebrationSpotlight";
    overlay.className = `cf-csp-backdrop cf-csp--${ev.type}`;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");

    const icons = ev.type === "festival" ? ["🪔", "🌼", "✨", "🌺"] : ev.type === "anniversary" ? ["💐", "❤️", "✨", "🌹"] : ["🎉", "✨", "🎂", "🎊"];
    const petals = Array.from({ length: 18 }, (_, i) =>
      `<span class="cf-csp-petal" style="left:${(i * 5.6 + 2) % 98}%;animation-delay:-${(i * 0.45).toFixed(2)}s;animation-duration:${(4.5 + (i % 4) * 1.1).toFixed(1)}s;">${icons[i % icons.length]}</span>`
    ).join("");

    overlay.innerHTML = `
      <div class="cf-csp-sky" aria-hidden="true">${petals}</div>
      <div class="cf-csp-card">
        <button type="button" class="cf-csp-close" id="cfCspCloseBtn" aria-label="Close">✕</button>
        <div class="cf-csp-badge">${ev.type === "birthday" ? "🎂 Birthday Spotlight" : ev.type === "anniversary" ? "💍 Anniversary Spotlight" : ev.type === "festival" ? "🪔 Festival Spotlight" : "🎊 Celebration Spotlight"}</div>
        <div class="cf-csp-photo-ring">
          <img id="cfCspImg" src="${escapeHtml(resolvePortrait(ev))}" alt="${escapeHtml(ev.nameEn)}" />
        </div>
        <h2 class="cf-csp-te">${escapeHtml(ev.headlineTe)}</h2>
        <h3 class="cf-csp-en">${escapeHtml(ev.headlineEn)}</h3>
        <p class="cf-csp-msg">${escapeHtml(ev.message)}</p>

        <div class="cf-csp-actions">
          <button type="button" class="cf-csp-btn cf-csp-btn--gold" id="cfCspSpeakBtn">🔊 Play Wish</button>
          <button type="button" class="cf-csp-btn cf-csp-btn--wa" id="cfCspShareBtn">💬 Send WhatsApp</button>
        </div>

        <form class="cf-csp-form" id="cfCspWishForm">
          <label for="cfCspWishInput">💌 Write Your Wish</label>
          <div class="cf-csp-input-row">
            <input type="text" id="cfCspWishInput" placeholder="Write a loving wish for ${escapeHtml(ev.nameEn)}..." required />
            <button type="submit">Send ✨</button>
          </div>
          <p class="cf-csp-sent" id="cfCspSentMsg" hidden>✅ Your warm wish was posted to the Family Guestbook!</p>
        </form>

        <button type="button" class="cf-csp-continue" id="cfCspContinueBtn">Continue to Chandragiri Family App →</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const close = () => {
      overlay.remove();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
    overlay.querySelector("#cfCspCloseBtn").addEventListener("click", close);
    overlay.querySelector("#cfCspContinueBtn").addEventListener("click", close);
    overlay.querySelector("#cfCspSpeakBtn").addEventListener("click", () => speakCelebration(ev));
    overlay.querySelector("#cfCspShareBtn").addEventListener("click", () => {
      if (window.CF_WISH_SENDER) {
        window.CF_WISH_SENDER.open({ memberId: ev.nameEn, name: ev.nameEn, nameTe: ev.nameTe, type: ev.type });
      }
    });

    overlay.querySelector("#cfCspWishForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = overlay.querySelector("#cfCspWishInput");
      const text = input.value.trim();
      if (!text) return;
      try {
        const KEY = "cf_family_guestbook_v1";
        const arr = JSON.parse(localStorage.getItem(KEY) || "[]");
        arr.unshift({
          name: `Wish for ${ev.nameEn}`,
          msg: escapeHtml(text),
          date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
        });
        localStorage.setItem(KEY, JSON.stringify(arr.slice(0, 60)));
      } catch {}
      input.value = "";
      overlay.querySelector("#cfCspSentMsg").hidden = false;
      if (window.CF_PWA && window.CF_PWA.notifyFamily) {
        window.CF_PWA.notifyFamily({
          type: "wish",
          title: "💌 New Family Wish Posted!",
          message: `Someone sent warm wishes to ${ev.nameEn}!`,
          url: "/events.html#wishes",
        });
      }
    });

    if (window.CF_MEMBER_PHOTOS && window.CF_MEMBER_PHOTOS.onChange) {
      window.CF_MEMBER_PHOTOS.onChange(() => {
        const im = document.getElementById("cfCspImg");
        if (im) im.src = resolvePortrait(ev);
      });
    }

    if (autoplay) {
      setTimeout(() => speakCelebration(ev), 450);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
