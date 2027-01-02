/**
 * Chandragiri Family — Permanent Left Navigation Sidebar (Desktop >= 768px)
 * - Strictly hidden on mobile phones (<= 767px) via css/desktop-sidebar.css
 * - Highlights active page, preserves `?mode=app` when active, and includes
 *   the collapsible "Family Branches (6)" dropdown accordion
 */
(function () {
  "use strict";

  function getActiveKey() {
    const p = (location.pathname || "").toLowerCase();
    if (p.endsWith("events.html")) return "events";
    if (p.endsWith("cards.html")) return "cards";
    if (p.endsWith("create-video.html")) return "video";
    if (p.endsWith("reels.html")) return "reels";
    if (p.endsWith("videos.html")) return "videos";
    if (p.endsWith("chat.html")) return "chat";
    if (p.endsWith("call.html")) return "call";
    if (p.endsWith("gallery.html")) return "gallery";
    return "home";
  }

  function mountDesktopSidebar() {
    if (document.getElementById("cfDesktopSidebar")) return;
    const active = getActiveKey();
    const isHome = active === "home";
    if (isHome) document.body.classList.add("cf-desktop-home");
    const isApp = document.documentElement.classList.contains("is-installed-app");
    const q = isApp ? "?mode=app" : "";

    const links = [
      { key: "home", icon: "🏠", label: "Home", href: `index.html${q}` },
      { key: "events", icon: "🎉", label: "Events & Celebrations", href: `events.html${q}` },
      { key: "cards", icon: "💌", label: "Greeting Cards", href: `cards.html${q}` },
      { key: "video", icon: "🎬", label: "Video Maker", href: `create-video.html${q}` },
      { key: "reels", icon: "🎞️", label: "Reels", href: `reels.html${q}` },
      { key: "videos", icon: "▶️", label: "Videos", href: `videos.html${q}` },
      { key: "chat", icon: "💬", label: "Family Chat", href: `chat.html${q}` },
      { key: "call", icon: "📹", label: "Video Call Room", href: `call.html${q}` },
      { key: "gallery", icon: "📸", label: "Photo Gallery", href: `gallery.html${q}` },
    ];

    const aside = document.createElement("aside");
    aside.id = "cfDesktopSidebar";
    aside.className = "cf-dsb";
    aside.setAttribute("aria-label", "Main navigation");
    aside.innerHTML = `
      <a class="cf-dsb-brand" href="index.html${q}">
        <img src="assets/icons/icon-192.png" alt="" class="cf-dsb-logo" />
        <div>
          <strong>Chandragiri Family</strong>
          <small>చంద్రగిరి కుటుంబం</small>
        </div>
      </a>
      <nav class="cf-dsb-nav">
        ${links
          .map(
            (l) => `
          <a class="cf-dsb-link ${active === l.key ? "is-active" : ""}" href="${l.href}">
            <span class="cf-dsb-ico" aria-hidden="true">${l.icon}</span>
            <span>${l.label}</span>
          </a>`
          )
          .join("")}
        <details class="cf-dsb-branches">
          <summary class="cf-dsb-link cf-dsb-branch-sum">
            <span class="cf-dsb-sum-left">
              <span class="cf-dsb-ico" aria-hidden="true">👨‍👩‍👧‍👦</span>
              <span>Family Branches (6)</span>
            </span>
            <span class="cf-dsb-chev" aria-hidden="true">▼</span>
          </summary>
          <div class="cf-dsb-branch-list">
            <button type="button" class="cf-dsb-branch-btn" data-dsb-branch="kalyani-seenu" title="Kalyani & Seenu Family (Jayashankar, Ramcharan)">1. Kalyani &amp; Seenu Family</button>
            <button type="button" class="cf-dsb-branch-btn" data-dsb-branch="radha-balaji" title="Radha & Balaji Family (Divyasree, Gangoli)">2. Radha &amp; Balaji Family</button>
            <button type="button" class="cf-dsb-branch-btn" data-dsb-branch="kanaka-subramanyam" title="Kanaka & Subramanyam Family (Yaswanth, Rakshitha)">3. Kanaka &amp; Subramanyam Family</button>
            <button type="button" class="cf-dsb-branch-btn" data-dsb-branch="venky-kalavathi" title="Venkatesh & Kalavathi Family (Puneeth, Mahi)">4. Venkatesh &amp; Kalavathi Family</button>
            <button type="button" class="cf-dsb-branch-btn" data-dsb-branch="nandini-anandh" title="Nandhini & Anandh Family (Dhanush, Madhav)">5. Nandhini &amp; Anandh Family</button>
            <button type="button" class="cf-dsb-branch-btn" data-dsb-branch="kumari-ashok" title="Kumari & Ashok Family (Yuvan, Koushal)">6. Kumari &amp; Ashok Family</button>
            <button type="button" class="cf-dsb-branch-btn" data-dsb-branch="elders" title="Elders Heritage">🙏 Elders Heritage</button>
          </div>
        </details>
      </nav>
      <div class="cf-dsb-footer">
        <button type="button" class="cf-dsb-foot-btn" data-cf-enable-push>🔔 Turn On Family Alerts</button>
        <button type="button" class="cf-dsb-foot-btn" data-cf-admin-toggle>🔒 Admin Edit Mode</button>
      </div>
    `;
    document.body.prepend(aside);

    aside.addEventListener("click", (e) => {
      const homeLink = e.target.closest('a[href^="index.html"]');
      if (homeLink) {
        try { sessionStorage.setItem("cf_skip_intro_once", "1"); } catch {}
      }
      const b = e.target.closest("[data-dsb-branch]");
      if (!b) return;
      const bid = b.getAttribute("data-dsb-branch");
      const onBranchPage = /(?:branch\.html|\/branch\/)/i.test(location.pathname || "");
      if (onBranchPage && typeof window.CF_OPEN_BRANCH === "function") {
        window.CF_OPEN_BRANCH(bid);
      } else {
        location.href = `branch.html${q}${q ? "&" : "?"}id=${encodeURIComponent(bid)}`;
      }
    });
    // Also guard ANY in-page Home link (headers, footers, cards) so clicking Home never replays intro!
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="index.html"]');
      if (a) {
        try { sessionStorage.setItem("cf_skip_intro_once", "1"); } catch {}
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountDesktopSidebar);
  } else {
    mountDesktopSidebar();
  }
})();
