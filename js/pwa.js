/**
 * Chandragiri Family — PWA Install Prompt, iPhone Guide & Native Share Helper
 * - Registers sw.js for fast loading & offline support
 * - Captures `beforeinstallprompt` for 1-tap native Android / Chrome installation
 * - Shows a friendly visual guide modal on iPhone / iPad Safari
 * - Provides Web Share API (`navigator.share`) for WhatsApp sharing with fallback
 */
window.CF_PWA = (function () {
  "use strict";

  const APP_URL = "https://chandragirifamily.vercel.app/";
  const BANNER_DISMISS_KEY = "cf_pwa_banner_dismissed_v1";
  let deferredPrompt = null;
  let iosModalEl = null;

  function isStandalone() {
    return (
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true
    );
  }

  function isIOS() {
    const ua = navigator.userAgent || "";
    return /iphone|ipad|ipod/i.test(ua) && !window.MSStream;
  }

  function updateInstallButtons() {
    const hide = isStandalone();
    document.querySelectorAll("[data-cf-install-app]").forEach((btn) => {
      btn.hidden = hide;
    });
    const banner = document.getElementById("cfInstallBanner");
    if (banner && hide) banner.hidden = true;
  }

  function ensureIosGuideModal() {
    if (iosModalEl) return iosModalEl;
    iosModalEl = document.createElement("div");
    iosModalEl.id = "cfIosInstallModal";
    iosModalEl.className = "cf-pwa-modal-backdrop";
    iosModalEl.hidden = true;
    iosModalEl.setAttribute("role", "dialog");
    iosModalEl.setAttribute("aria-modal", "true");
    iosModalEl.setAttribute("aria-label", "Install Chandragiri Family App");
    iosModalEl.innerHTML = `
      <div class="cf-pwa-modal">
        <button type="button" class="cf-pwa-close" id="cfIosCloseBtn" aria-label="Close">✕</button>
        <img src="assets/icons/icon-192.png" alt="Chandragiri Family icon" class="cf-pwa-app-icon" />
        <h3>Install Chandragiri Family App</h3>
        <p class="cf-pwa-sub" id="cfInstallGuideSub">Add our family portal to your Home Screen so it opens full-screen like a real app!</p>
        <div class="cf-pwa-steps" id="cfInstallGuideSteps">
          <div class="cf-pwa-step"><span>1</span><div>Tap the <strong>Share icon (⬆️)</strong> at the bottom of Safari.</div></div>
          <div class="cf-pwa-step"><span>2</span><div>Scroll down and tap <strong>"Add to Home Screen"</strong>.</div></div>
          <div class="cf-pwa-step"><span>3</span><div>Tap <strong>"Add"</strong> in the top right — done! 🎉</div></div>
        </div>
        <button type="button" class="cf-pwa-ok-btn" id="cfIosOkBtn">Got It!</button>
      </div>
    `;
    document.body.appendChild(iosModalEl);
    const close = () => { iosModalEl.hidden = true; };
    iosModalEl.querySelector("#cfIosCloseBtn").addEventListener("click", close);
    iosModalEl.querySelector("#cfIosOkBtn").addEventListener("click", close);
    iosModalEl.addEventListener("click", (e) => { if (e.target === iosModalEl) close(); });
    return iosModalEl;
  }

  async function triggerInstall() {
    if (isStandalone()) {
      alert("Chandragiri Family App is already installed on your phone! 🎉");
      return;
    }
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch {}
      deferredPrompt = null;
      updateInstallButtons();
      return;
    }
    const modal = ensureIosGuideModal();
    const stepsEl = modal.querySelector("#cfInstallGuideSteps");
    const subEl = modal.querySelector("#cfInstallGuideSub");
    if (isIOS()) {
      subEl.textContent = "On iPhone / iPad Safari, add our app in 3 quick taps:";
      stepsEl.innerHTML = `
        <div class="cf-pwa-step"><span>1</span><div>Tap the <strong>Share icon (⬆️)</strong> at the bottom of Safari.</div></div>
        <div class="cf-pwa-step"><span>2</span><div>Scroll down and tap <strong>"Add to Home Screen"</strong>.</div></div>
        <div class="cf-pwa-step"><span>3</span><div>Tap <strong>"Add"</strong> at the top right — launches full-screen! 🎉</div></div>
      `;
    } else {
      subEl.textContent = "Install Chandragiri Family on your Android phone or browser:";
      stepsEl.innerHTML = `
        <div class="cf-pwa-step"><span>1</span><div>Open browser menu <strong>(⋮ three dots)</strong> at the top right.</div></div>
        <div class="cf-pwa-step"><span>2</span><div>Tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.</div></div>
        <div class="cf-pwa-step"><span>3</span><div>Confirm <strong>"Install"</strong> — opens just like a native app! 🎉</div></div>
      `;
    }
    modal.hidden = false;
  }

  async function shareApp(customText, customUrl) {
    const shareData = {
      title: "Chandragiri Family (చంద్రగిరి కుటుంబం)",
      text:
        customText ||
        "చంద్రగిరి కుటుంబం (Chandragiri Family) App — Photos, Family Tree, Events, Greeting Cards, Video Maker & Singing Studio!",
      url: customUrl || APP_URL,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return true;
      } catch (err) {
        if (err && err.name === "AbortError") return false;
      }
    }
    const full = `${shareData.text}\n${shareData.url}`;
    try {
      await navigator.clipboard.writeText(full);
    } catch {}
    window.open(`https://wa.me/?text=${encodeURIComponent(full)}`, "_blank", "noopener");
    return true;
  }

  function mountMobileInstallBanner() {
    if (isStandalone() || localStorage.getItem(BANNER_DISMISS_KEY)) return;
    if (document.getElementById("cfInstallBanner")) return;
    const b = document.createElement("div");
    b.id = "cfInstallBanner";
    b.className = "cf-install-banner";
    b.innerHTML = `
      <img src="assets/icons/icon-192.png" alt="" class="cf-ib-icon" />
      <div class="cf-ib-copy">
        <strong>Chandragiri Family App</strong>
        <span>Install on Home Screen for full-screen access</span>
      </div>
      <button type="button" class="cf-ib-btn" data-cf-install-app>📲 Install</button>
      <button type="button" class="cf-ib-close" id="cfIbCloseBtn" aria-label="Dismiss">✕</button>
    `;
    document.body.appendChild(b);
    b.querySelector("#cfIbCloseBtn").addEventListener("click", () => {
      b.hidden = true;
      try { localStorage.setItem(BANNER_DISMISS_KEY, "1"); } catch {}
    });
  }

  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  function init() {
    registerSW();
    mountMobileInstallBanner();
    updateInstallButtons();

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPrompt = e;
      updateInstallButtons();
      const banner = document.getElementById("cfInstallBanner");
      if (banner && !localStorage.getItem(BANNER_DISMISS_KEY)) banner.hidden = false;
    });

    window.addEventListener("appinstalled", () => {
      deferredPrompt = null;
      updateInstallButtons();
    });

    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-cf-install-app]")) {
        e.preventDefault();
        triggerInstall();
      }
      if (e.target.closest("[data-cf-share-app]")) {
        e.preventDefault();
        shareApp();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return {
    triggerInstall,
    shareApp,
    isStandalone,
  };
})();
