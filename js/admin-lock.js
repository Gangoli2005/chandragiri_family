/**
 * Chandragiri Family — Shared Admin Edit Lock Helper
 * Protects Family Tree & Portrait Photos from accidental edits by visitors.
 * - Default: LOCKED (view-only for all family visitors; 📷 edit buttons hidden)
 * - Unlocked via Admin PIN (checked via /api/verify-admin-pin, fallback "1234" offline)
 */
window.CF_ADMIN = (function () {
  "use strict";

  const SESSION_KEY = "cf_admin_unlocked_v1";
  const listeners = new Set();

  function isUnlocked() {
    try { return sessionStorage.getItem(SESSION_KEY) === "1"; }
    catch { return false; }
  }

  function applyBodyClass() {
    const on = isUnlocked();
    if (document.body) document.body.classList.toggle("is-admin-unlocked", on);
    document.querySelectorAll("[data-cf-admin-toggle]").forEach((btn) => {
      btn.textContent = on ? "💾 Save & Lock Admin Mode" : "🔒 Admin Edit Mode";
      btn.classList.toggle("is-unlocked", on);
    });
  }

  function notify() {
    applyBodyClass();
    listeners.forEach((fn) => {
      try { fn(isUnlocked()); } catch {}
    });
  }

  async function unlock() {
    const pin = prompt("Enter Admin PIN to unlock Family Tree photo editing:");
    if (pin === null) return false;
    const clean = pin.trim();
    if (!clean) return false;

    let verified = false;
    try {
      const resp = await fetch("/api/verify-admin-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: clean }),
      });
      if (resp.status === 200) {
        const data = await resp.json();
        verified = Boolean(data && data.ok);
      } else if (resp.status === 401) {
        verified = false;
      } else {
        verified = clean === "1234";
      }
    } catch {
      // Offline / local static server fallback
      verified = clean === "1234";
    }

    if (!verified) {
      alert("❌ Incorrect Admin PIN. Photo editing remains locked.");
      return false;
    }

    try { sessionStorage.setItem(SESSION_KEY, "1"); } catch {}
    notify();
    alert("🔓 Admin Edit Mode Unlocked! Tap 📷 on any photo to update/crop, then tap 'Save & Lock Admin Mode' when finished.");
    return true;
  }

  function lock() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
    notify();
  }

  function toggle() {
    if (isUnlocked()) lock();
    else unlock();
  }

  function onChange(fn) {
    listeners.add(fn);
  }

  function init() {
    applyBodyClass();
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-cf-admin-toggle]")) {
        e.preventDefault();
        toggle();
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  return { isUnlocked, unlock, lock, toggle, onChange };
})();
