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
        "చంద్రగిరి కుటుంబం (Chandragiri Family) App — Photos, Family Tree, Events, Greeting Cards, Video Maker, Reels & Family Chat!",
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

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = atob(base64);
    const out = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i++) out[i] = rawData.charCodeAt(i);
    return out;
  }

  function updatePushBadges(isActive) {
    document.querySelectorAll("[data-cf-enable-push]").forEach((b) => {
      if (isActive) {
        if (b.classList.contains("cf-atb-icon-btn")) {
          b.textContent = "🔔";
          b.classList.add("is-alerts-active");
          b.title = "Family Alerts Active — You'll be notified when anyone posts!";
        } else {
          b.textContent = "🔔 Family Alerts Active";
          b.style.background = "#ecfdf5";
          b.style.borderColor = "#10b981";
          b.style.color = "#065f46";
          b.title = "You'll be notified whenever anyone posts or on celebration days!";
        }
      }
    });
    const statusPill = document.getElementById("cfPushStatusBadge");
    if (statusPill) {
      statusPill.hidden = !isActive;
    }
  }

  async function checkExistingPushState() {
    if (!("serviceWorker" in navigator) || !("Notification" in window) || Notification.permission !== "granted") {
      return;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) updatePushBadges(true);
    } catch {}
  }

  /**
   * Non-blocking fire-and-forget broadcast trigger called whenever a family member
   * uploads a photo, adds a birthday/event, posts a wish, or saves a singing recording!
   */
  function notifyFamily(payload) {
    if (!payload || !payload.title) return;
    try {
      fetch("/api/notify-family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }

  async function subscribeToPush() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      alert("Push notifications are not supported in this browser. On iPhone, install the app to your Home Screen first (iOS 16.4+)!");
      return false;
    }

    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      alert("Please allow notifications in your browser settings to receive 12:00 AM birthday & festival alerts.");
      return false;
    }

    try {
      const cfgResp = await fetch("/api/push-config");
      const cfg = await cfgResp.json();
      if (!cfg || !cfg.publicKey) {
        alert("Push keys aren't configured yet in Vercel. Please add VAPID_PUBLIC_KEY & VAPID_PRIVATE_KEY (see SETUP_NOTIFICATIONS.md).");
        return false;
      }

      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(cfg.publicKey),
        }));

      const saveResp = await fetch("/api/save-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          label: /iphone|ipad/i.test(navigator.userAgent)
            ? "iPhone / iPad"
            : /android/i.test(navigator.userAgent)
            ? "Android Phone"
            : "Laptop / Desktop",
        }),
      });
      const saved = await saveResp.json();
      if (!saveResp.ok || !saved.ok) throw new Error(saved.error || "Save failed");

      updatePushBadges(true);
      alert(`✅ Family Alerts Active! You'll be notified whenever anyone posts! (${saved.totalSubscribers} device(s) subscribed)`);
      return true;
    } catch (err) {
      alert(`Could not enable push alerts: ${err.message}`);
      return false;
    }
  }

  async function testMidnightAlert() {
    const pin = prompt("Enter your Admin PIN (or CRON_SECRET) to send a test 12:00 AM email & push alert:");
    if (pin === null) return;
    try {
      const resp = await fetch(`/api/midnight-celebration-alert?test=1&pin=${encodeURIComponent(pin.trim())}`, {
        method: "POST",
        headers: { "x-admin-pin": pin.trim() },
      });
      const data = await resp.json();
      if (!resp.ok) {
        alert(`❌ ${data.error || "Unauthorized"}`);
        return;
      }
      const emailMsg = data.email && data.email.sent
        ? `Email sent via ${data.email.provider}`
        : `Email not sent (${(data.email && (data.email.error || data.email.reason)) || "not configured"})`;
      const pushMsg = data.push && !data.push.skipped
        ? `Push sent: ${data.push.sent}/${data.push.total || 0}`
        : `Push not sent (${(data.push && (data.push.error || data.push.reason)) || "not configured"})`;
      alert(`🧪 Test Result (${data.dateIST}):\n• ${emailMsg}\n• ${pushMsg}`);
    } catch (err) {
      alert(`Test request failed: ${err.message}`);
    }
  }

  function init() {
    registerSW();
    // Auto-check for newly deployed Vercel versions on focus & reload cleanly when SW updates!
    if ("serviceWorker" in navigator) {
      const hadController = !!navigator.serviceWorker.controller;
      let swReloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController || swReloading) return;
        swReloading = true;
        location.reload();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          navigator.serviceWorker.getRegistration().then((reg) => {
            if (reg) reg.update().catch(() => {});
          }).catch(() => {});
        }
      });
    }
    mountMobileInstallBanner();
    updateInstallButtons();
    checkExistingPushState();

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
      if (e.target.closest("[data-cf-enable-push]")) {
        e.preventDefault();
        subscribeToPush();
      }
      if (e.target.closest("[data-cf-test-midnight]")) {
        e.preventDefault();
        testMidnightAlert();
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
    subscribeToPush,
    testMidnightAlert,
    notifyFamily,
    isStandalone,
  };
})();
