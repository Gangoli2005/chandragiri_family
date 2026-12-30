/**
 * Chandragiri Family — Mobile-Only Bottom App Navigation Bar
 * Hidden completely on Laptop/Desktop (> 768px) via css/mobile-only.css!
 * Shown ONLY on mobile phones (<= 768px) for easy thumb-friendly 1-tap navigation.
 */
(function () {
  "use strict";

  function getActiveKey() {
    const p = (location.pathname || "").toLowerCase();
    if (p.endsWith("events.html")) return "events";
    if (p.endsWith("cards.html")) return "cards";
    if (p.endsWith("create-video.html")) return "video";
    if (p.endsWith("sing.html")) return "sing";
    if (location.hash === "#familyTreeSection") return "tree";
    return "home";
  }

  function mount() {
    if (document.getElementById("cfMobileBottomNav")) return;
    const active = getActiveKey();
    const isHome = !/(events|cards|create-video|sing)\.html$/i.test(location.pathname || "");

    const nav = document.createElement("nav");
    nav.id = "cfMobileBottomNav";
    nav.className = "cf-mobile-bottom-nav";
    nav.setAttribute("aria-label", "Mobile navigation");

    const items = [
      { key: "home", icon: "🏠", label: "Home", href: "index.html" },
      { key: "tree", icon: "🌳", label: "Tree", href: isHome ? "#familyTreeSection" : "index.html#familyTreeSection" },
      { key: "events", icon: "📅", label: "Events", href: "events.html" },
      { key: "cards", icon: "🎉", label: "Cards", href: "cards.html" },
      { key: "video", icon: "🎬", label: "Video", href: "create-video.html" },
      { key: "sing", icon: "🎤", label: "Sing", href: "sing.html" },
    ];

    nav.innerHTML = items
      .map(
        (it) => `
      <a class="cf-mbn-item ${active === it.key ? "is-active" : ""}" href="${it.href}" data-mbn-key="${it.key}">
        <span class="cf-mbn-icon" aria-hidden="true">${it.icon}</span>
        <span>${it.label}</span>
      </a>`
      )
      .join("");

    document.body.appendChild(nav);

    nav.addEventListener("click", (e) => {
      const a = e.target.closest("[data-mbn-key]");
      if (!a) return;
      nav.querySelectorAll(".cf-mbn-item").forEach((el) => el.classList.toggle("is-active", el === a));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
