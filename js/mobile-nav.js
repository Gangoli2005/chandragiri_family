/**
 * Chandragiri Family — Native Mobile App Chrome (Strictly Mobile-Only <= 768px!)
 * - Compact 56px Top Mobile App Header ("Chandragiri Family" + "📲 Install App" + "⋯ More" drawer)
 * - Fixed 64px Bottom Tab Bar with 5 exact crisp tabs:
 *     1. 🏠 Home   2. 👨‍👩‍👧‍👦 Family   3. 🎉 Events   4. 🎬 Video   5. 🎤 Singing
 * - Completely hidden (`display: none !important`) on Laptop / Desktop (>= 769px)!
 */
(function () {
  "use strict";

  function getActiveKey() {
    const p = (location.pathname || "").toLowerCase();
    if (p.endsWith("events.html")) return "events";
    if (p.endsWith("create-video.html")) return "video";
    if (p.endsWith("reels.html")) return "reels";
    if (p.endsWith("videos.html")) return "videos";
    if (p.endsWith("gallery.html")) return "gallery";
    if (p.endsWith("cards.html")) return "cards";
    if (p.endsWith("chat.html")) return "chat";
    if (p.endsWith("call.html")) return "call";
    if (location.hash === "#familyTreeSection") return "family";
    return "home";
  }

  function mount() {
    if (document.getElementById("cfMobileBottomNav")) return;
    const active = getActiveKey();
    const isHome = !/(events|cards|create-video|gallery|call|chat|reels|videos)\.html$/i.test(location.pathname || "");

    // 1. Compact Mobile-Only Top App Bar (56px) + More Drawer
    const topBar = document.createElement("div");
    topBar.id = "cfMobileAppHeader";
    topBar.className = "cf-mobile-app-header";
    topBar.innerHTML = `
      <a href="index.html" class="cf-mah-brand">
        <img src="assets/icons/icon-192.png" alt="" class="cf-mah-icon" />
        <span>Chandragiri Family</span>
      </a>
      <div class="cf-mah-actions">
        <button type="button" class="cf-mah-install-btn" data-cf-install-app>📲 Install App</button>
        <button type="button" class="cf-mah-more-btn" id="cfMobileMoreBtn" aria-label="More options">⋯</button>
      </div>
    `;
    document.body.prepend(topBar);

    const drawer = document.createElement("div");
    drawer.id = "cfMobileMoreDrawer";
    drawer.className = "cf-mobile-drawer-backdrop";
    drawer.hidden = true;
    drawer.innerHTML = `
      <div class="cf-mobile-drawer">
        <div class="cf-md-head">
          <strong>చంద్రగిరి కుటుంబం</strong>
          <button type="button" class="cf-md-close" id="cfMobileMoreClose" aria-label="Close">✕</button>
        </div>
        ${isHome ? `<button type="button" class="cf-md-link cf-md-link--upload" id="cfMdUploadBtn">➕ Upload Photo / Video</button>` : ""}
        <a class="cf-md-link" href="chat.html">💬 Family Chat &amp; Calls</a>
        <a class="cf-md-link" href="reels.html">🎞️ Family Reels &amp; Templates</a>
        <a class="cf-md-link" href="videos.html">▶️ Family Videos (Full Length)</a>
        <a class="cf-md-link" href="call.html">📹 Family Video Call</a>
        <a class="cf-md-link" href="cards.html">🎉 Greeting Cards &amp; Wishes</a>
        <a class="cf-md-link" href="gallery.html">📸 Family Photo Gallery</a>
        <a class="cf-md-link" href="${isHome ? "#familyTreeSection" : "index.html#familyTreeSection"}">🌳 Connected Family Tree</a>
        <details class="cf-md-branches">
          <summary class="cf-md-link cf-md-branch-sum">
            <span>👨‍👩‍👧‍👦 Family Branches (6)</span>
            <span class="cf-md-chev" aria-hidden="true">▼</span>
          </summary>
          <div class="cf-md-branch-list">
            <button type="button" class="cf-md-branch-btn" data-md-branch="kalyani-seenu">1. Kalyani &amp; Seenu Family <span>Jayashankar, Ramcharan</span></button>
            <button type="button" class="cf-md-branch-btn" data-md-branch="radha-balaji">2. Radha &amp; Balaji Family <span>Divyasree, Gangoli</span></button>
            <button type="button" class="cf-md-branch-btn" data-md-branch="kanaka-subramanyam">3. Kanaka &amp; Subramanyam Family <span>Yaswanth, Rakshitha</span></button>
            <button type="button" class="cf-md-branch-btn" data-md-branch="venky-kalavathi">4. Venkatesh &amp; Kalavathi Family <span>Puneeth, Mahi</span></button>
            <button type="button" class="cf-md-branch-btn" data-md-branch="nandini-anandh">5. Nandhini &amp; Anandh Family <span>Dhanush, Madhav</span></button>
            <button type="button" class="cf-md-branch-btn" data-md-branch="kumari-ashok">6. Kumari &amp; Ashok Family <span>Yuvan, Koushal</span></button>
            <button type="button" class="cf-md-branch-btn" data-md-branch="elders">🙏 Elders Heritage <span>Manikam, Gunasundaramma, Gowramma</span></button>
          </div>
        </details>
        <button type="button" class="cf-md-link" data-cf-enable-push>🔔 Turn On Family Alerts</button>
        <button type="button" class="cf-md-link" data-cf-test-midnight>🧪 Test Midnight Email &amp; Push Alert</button>
        <button type="button" class="cf-md-link" data-cf-share-app>📤 Share App to WhatsApp</button>
        <button type="button" class="cf-md-link cf-md-link--accent" data-cf-install-app>📲 Install App on Home Screen</button>
        <a class="cf-md-link cf-md-link--accent" href="/family-reels/">🎞️ Install Family reels App</a>
      </div>
    `;
    document.body.appendChild(drawer);

    const closeDrawer = () => { drawer.hidden = true; };
    topBar.querySelector("#cfMobileMoreBtn").addEventListener("click", () => { drawer.hidden = false; });
    drawer.querySelector("#cfMobileMoreClose").addEventListener("click", closeDrawer);
    const mdUpload = drawer.querySelector("#cfMdUploadBtn");
    if (mdUpload) {
      mdUpload.addEventListener("click", () => {
        closeDrawer();
        const orig = document.getElementById("headerUploadBtn");
        if (orig) orig.click();
      });
    }
    drawer.addEventListener("click", (e) => {
      const brBtn = e.target.closest("[data-md-branch]");
      if (brBtn) {
        const bid = brBtn.getAttribute("data-md-branch");
        closeDrawer();
        const onBranchPage = /(?:branch\.html|\/branch\/)/i.test(location.pathname || "");
        if (onBranchPage && typeof window.CF_OPEN_BRANCH === "function") {
          window.CF_OPEN_BRANCH(bid);
        } else {
          location.href = `branch.html?id=${encodeURIComponent(bid)}`;
        }
        return;
      }
      if (e.target === drawer || e.target.closest("a.cf-md-link") || e.target.closest("button.cf-md-link")) {
        closeDrawer();
      }
    });

    // 2. Fixed 64px Bottom Navigation Bar (5 exact tabs!)
    const nav = document.createElement("nav");
    nav.id = "cfMobileBottomNav";
    nav.className = "cf-mobile-bottom-nav";
    nav.setAttribute("aria-label", "Mobile app navigation");

    const items = [
      { key: "home", icon: "🏠", label: "Home", href: "index.html" },
      { key: "family", icon: "👨‍👩‍👧‍👦", label: "Family", href: isHome ? "#familyTreeSection" : "index.html#familyTreeSection" },
      { key: "events", icon: "🎉", label: "Events", href: "events.html" },
      { key: "video", icon: "🎬", label: "Video", href: "create-video.html" },
      { key: "reels", icon: "🎞️", label: "Reels", href: "reels.html" },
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
      if (a.getAttribute("href") && a.getAttribute("href").startsWith("index.html")) {
        try { sessionStorage.setItem("cf_skip_intro_once", "1"); } catch {}
      }
      nav.querySelectorAll(".cf-mbn-item").forEach((el) => el.classList.toggle("is-active", el === a));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
