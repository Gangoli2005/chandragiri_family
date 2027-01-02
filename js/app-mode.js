/**
 * Chandragiri Family — Strict Installed Mobile App Mode Detector & Chrome
 * Activates ONLY when:
 *   1. Launched as installed PWA (`display-mode: standalone` or `navigator.standalone === true`), OR
 *   2. URL contains `?mode=app`, OR
 *   3. Already navigated inside an active app-mode session (`sessionStorage`).
 *
 * Normal website visitors in desktop or mobile browsers see ZERO changes!
 */
(function () {
  "use strict";

  const SESSION_KEY = "cf_app_mode";

  function detectAppMode() {
    try {
      const urlHasApp = new URLSearchParams(location.search).get("mode") === "app";
      const standalone =
        (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
        window.navigator.standalone === true;
      if (urlHasApp || standalone) {
        sessionStorage.setItem(SESSION_KEY, "1");
        return true;
      }
      return sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      return false;
    }
  }

  const IS_APP = detectAppMode();
  if (!IS_APP) return;

  // Apply immediately on <html> so there's zero flash of the browser theme
  document.documentElement.classList.add("is-installed-app");

  function getPageInfo() {
    const p = (location.pathname || "").toLowerCase();
    if (p.endsWith("events.html")) return { key: "events", title: "Events & Celebrations", isSub: true };
    if (p.endsWith("cards.html")) return { key: "cards", title: "Greeting Cards", isSub: true };
    if (p.endsWith("chat.html")) return { key: "chat", title: "Family Chat", isSub: true };
    if (p.endsWith("reels.html")) return { key: "reels", title: "Family Reels", isSub: true };
    if (p.endsWith("videos.html")) return { key: "videos", title: "Family Videos", isSub: true };
    if (p.endsWith("branch.html") || p.includes("/branch/")) return { key: "branch", title: "Family Branch", isSub: true };
    if (p.endsWith("create-video.html")) return { key: "video", title: "Video Maker", isSub: true };
    if (p.endsWith("call.html")) return { key: "call", title: "Family Video Call", isSub: true };
    if (p.endsWith("gallery.html")) return { key: "gallery", title: "Photo Gallery", isSub: true };
    if (location.hash === "#familyTreeSection") return { key: "family", title: "Chandragiri Family", isSub: false };
    return { key: "home", title: "Chandragiri Family", isSub: false };
  }

  function mountAppChrome() {
    document.body.classList.add("is-installed-app");
    if (document.getElementById("cfAppTopBar")) return;

    const info = getPageInfo();
    const isHome = !/(events|cards|create-video|gallery|call|chat|reels|videos|branch)\.html$/i.test(location.pathname || "") && !/\/branch\//i.test(location.pathname || "");

    // 1. Sleek 58px Deep Royal Emerald Native App Top Bar with ☰ Hamburger Drawer!
    const top = document.createElement("header");
    top.id = "cfAppTopBar";
    top.className = "cf-app-topbar";
    top.innerHTML = `
      <div class="cf-atb-left">
        <button type="button" class="cf-atb-icon-btn" id="cfAppMenuBtn" aria-label="Open menu">☰</button>
        ${
          info.isSub
            ? `<button type="button" class="cf-atb-icon-btn" id="cfAppBackBtn" aria-label="Back">←</button>`
            : ``
        }
        <div class="cf-atb-text">
          <strong class="cf-atb-title">${info.title}</strong>
          ${info.isSub ? "" : `<span class="cf-atb-sub">చంద్రగిరి కుటుంబం</span>`}
        </div>
      </div>
      <div class="cf-atb-right">
        <button type="button" class="cf-atb-icon-btn" data-cf-enable-push aria-label="Turn on family alerts" title="Family Alerts">🔔</button>
      </div>
    `;
    document.body.prepend(top);

    // Smooth Slide-Out Left App Navigation Drawer (No Singing page!)
    const drawerWrap = document.createElement("div");
    drawerWrap.id = "cfAppDrawerWrap";
    drawerWrap.className = "cf-app-drawer-backdrop";
    drawerWrap.hidden = true;
    drawerWrap.innerHTML = `
      <aside class="cf-app-drawer" aria-label="App menu">
        <div class="cf-ad-head">
          <img src="assets/icons/icon-192.png" alt="" class="cf-ad-logo" />
          <div>
            <strong>Chandragiri Family</strong>
            <span>చంద్రగిరి కుటుంబం</span>
          </div>
          <button type="button" class="cf-ad-close" id="cfAppDrawerClose" aria-label="Close menu">✕</button>
        </div>
        <nav class="cf-ad-links">
          <a class="cf-ad-link ${info.key === "home" ? "is-active" : ""}" href="index.html?mode=app">🏠 Home (Family Tree)</a>
          <a class="cf-ad-link ${info.key === "events" ? "is-active" : ""}" href="events.html?mode=app">🎉 Events &amp; Celebrations</a>
          <a class="cf-ad-link cf-ad-link--highlight ${info.key === "cards" ? "is-active" : ""}" href="cards.html?mode=app">💌 Greeting Cards &amp; Wishes</a>
          <a class="cf-ad-link ${info.key === "video" ? "is-active" : ""}" href="create-video.html?mode=app">🎬 Video Maker</a>
          <a class="cf-ad-link ${info.key === "reels" ? "is-active" : ""}" href="reels.html?mode=app">🎞️ Family Reels</a>
          <a class="cf-ad-link ${info.key === "videos" ? "is-active" : ""}" href="videos.html?mode=app">▶️ Videos</a>
          <a class="cf-ad-link ${info.key === "chat" ? "is-active" : ""}" href="chat.html?mode=app">💬 Family Chat &amp; Calls</a>
          <a class="cf-ad-link ${info.key === "call" ? "is-active" : ""}" href="call.html?mode=app">📹 Video Call Room</a>
          <a class="cf-ad-link ${info.key === "gallery" ? "is-active" : ""}" href="gallery.html?mode=app">📸 Photo Gallery</a>
          <a class="cf-ad-link cf-ad-link--highlight" href="/family-reels/">📲 Install Family reels App</a>
          <details class="cf-ad-branches">
            <summary class="cf-ad-link cf-ad-branch-summary">
              <span>👨‍👩‍👧‍👦 Family Branches (6)</span>
              <span class="cf-ad-chevron" aria-hidden="true">▼</span>
            </summary>
            <div class="cf-ad-branch-list">
              <button type="button" class="cf-ad-branch-btn" data-open-branch="kalyani-seenu">1. Kalyani &amp; Seenu Family <span>Jayashankar, Ramcharan</span></button>
              <button type="button" class="cf-ad-branch-btn" data-open-branch="radha-balaji">2. Radha &amp; Balaji Family <span>Divyasree, Gangoli</span></button>
              <button type="button" class="cf-ad-branch-btn" data-open-branch="kanaka-subramanyam">3. Kanaka &amp; Subramanyam Family <span>Yaswanth, Rakshitha</span></button>
              <button type="button" class="cf-ad-branch-btn" data-open-branch="venky-kalavathi">4. Venkatesh &amp; Kalavathi Family <span>Puneeth, Mahi</span></button>
              <button type="button" class="cf-ad-branch-btn" data-open-branch="nandini-anandh">5. Nandhini &amp; Anandh Family <span>Dhanush, Madhav</span></button>
              <button type="button" class="cf-ad-branch-btn" data-open-branch="kumari-ashok">6. Kumari &amp; Ashok Family <span>Yuvan, Koushal</span></button>
              <button type="button" class="cf-ad-branch-btn" data-open-branch="elders">🙏 Elders Heritage <span>Manikam, Gunasundaramma, Gowramma</span></button>
            </div>
          </details>
        </nav>
        <div class="cf-ad-footer">
          <button type="button" class="cf-ad-admin-btn" data-cf-admin-toggle>🔒 Admin Edit Mode</button>
        </div>
      </aside>
    `;
    document.body.appendChild(drawerWrap);

    let prevBodyOverflow = "";
    const openDrawer = () => {
      prevBodyOverflow = document.body.style.overflow || "";
      document.body.style.overflow = "hidden";
      drawerWrap.hidden = false;
      requestAnimationFrame(() => drawerWrap.classList.add("is-open"));
    };
    const closeDrawer = () => {
      drawerWrap.classList.remove("is-open");
      document.body.style.overflow = prevBodyOverflow;
      setTimeout(() => { drawerWrap.hidden = true; }, 220);
    };
    top.querySelector("#cfAppMenuBtn").addEventListener("click", openDrawer);
    drawerWrap.querySelector("#cfAppDrawerClose").addEventListener("click", closeDrawer);
    drawerWrap.addEventListener("click", (e) => {
      const homeLink = e.target.closest('a[href^="index.html"]');
      if (homeLink) {
        try { sessionStorage.setItem("cf_skip_intro_once", "1"); } catch {}
      }
      const brBtn = e.target.closest("[data-open-branch]");
      if (brBtn) {
        const bid = brBtn.getAttribute("data-open-branch");
        closeDrawer();
        const onBranchPage = /(?:branch\.html|\/branch\/)/i.test(location.pathname || "");
        if (onBranchPage && typeof window.CF_OPEN_BRANCH === "function") {
          window.CF_OPEN_BRANCH(bid);
        } else {
          location.href = `branch.html?mode=app&id=${encodeURIComponent(bid)}`;
        }
        return;
      }
      if (e.target === drawerWrap || e.target.closest("a.cf-ad-link")) closeDrawer();
    });

    const backBtn = top.querySelector("#cfAppBackBtn");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        if (history.length > 1) history.back();
        else {
          try { sessionStorage.setItem("cf_skip_intro_once", "1"); } catch {}
          location.href = "index.html?mode=app";
        }
      });
    }

    // 2. Fixed 64px Bottom Native App Tab Bar (5 Exact Balanced Tabs: Home | Chat | Cards | Video | Reels)
    const tabbar = document.createElement("nav");
    tabbar.id = "cfAppTabBar";
    tabbar.className = "cf-app-tabbar";
    tabbar.setAttribute("aria-label", "App navigation");

    const tabs = [
      { key: "home", icon: "🏠", label: "Home", href: "index.html?mode=app" },
      { key: "chat", icon: "💬", label: "Chat", href: "chat.html?mode=app" },
      { key: "cards", icon: "💌", label: "Cards", href: "cards.html?mode=app" },
      { key: "video", icon: "🎬", label: "Video", href: "create-video.html?mode=app" },
      { key: "reels", icon: "🎞️", label: "Reels", href: "reels.html?mode=app" },
    ];

    tabbar.innerHTML = tabs
      .map(
        (t) => `
      <a class="cf-atab-item ${info.key === t.key ? "is-active" : ""}" href="${t.href}" data-atab="${t.key}">
        <span class="cf-atab-icon" aria-hidden="true">${t.icon}</span>
        <span class="cf-atab-label">${t.label}</span>
      </a>`
      )
      .join("");
    document.body.appendChild(tabbar);
    tabbar.addEventListener("click", (e) => {
      const homeTab = e.target.closest('a[href^="index.html"]');
      if (homeTab) {
        try { sessionStorage.setItem("cf_skip_intro_once", "1"); } catch {}
      }
    });

    tabbar.addEventListener("click", (e) => {
      const a = e.target.closest("[data-atab]");
      if (!a) return;
      tabbar.querySelectorAll(".cf-atab-item").forEach((el) => el.classList.toggle("is-active", el === a));
    });

    // Update theme-color meta to match Royal Emerald inside the installed app!
    let tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute("content", "#0F4C5C");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAppChrome);
  } else {
    mountAppChrome();
  }
})();
