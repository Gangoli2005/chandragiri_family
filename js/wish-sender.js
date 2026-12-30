/**
 * Chandragiri Family — Privacy-First 1-Tap WhatsApp & SMS Wish Sender
 *
 * Security & Privacy:
 *   • NO family phone numbers are hardcoded in public source files or GitHub.
 *   • Optional phone numbers entered by the user are stored ONLY inside their own
 *     browser's localStorage (`cf_private_contacts_v1`), never published online.
 *   • Works even without entering a phone number — WhatsApp opens with the wish
 *     pre-filled so you can pick the contact and tap Send in 1 tap!
 */
window.CF_WISH_SENDER = (function () {
  "use strict";

  const CONTACTS_KEY = "cf_private_contacts_v1";
  const DEFAULT_CHANNEL = "https://whatsapp.com/channel/0029VbE6ZuN2kNFpnUvOzC21";
  let modalEl = null;
  let currentOpts = null;

  function loadContacts() {
    try {
      return JSON.parse(localStorage.getItem(CONTACTS_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveContacts(map) {
    try {
      localStorage.setItem(CONTACTS_KEY, JSON.stringify(map));
    } catch {
      // ignore quota errors
    }
  }

  function contactKey(opts) {
    const raw = (opts && (opts.memberId || opts.name || opts.nameEn)) || "";
    return String(raw).toLowerCase().trim().replace(/[^a-z0-9&-]+/g, "-");
  }

  function normalizePhone(raw) {
    const digits = String(raw || "").replace(/\D+/g, "");
    if (!digits) return "";
    // Standard 10-digit Indian mobile number -> prepend 91
    if (digits.length === 10) return "91" + digits;
    // Leading 0 + 10 digits (e.g. 09876543210) -> strip 0 and prepend 91
    if (digits.length === 11 && digits.startsWith("0")) return "91" + digits.slice(1);
    return digits;
  }

  function formatDisplayPhone(digits) {
    if (!digits) return "";
    if (digits.length === 12 && digits.startsWith("91")) {
      return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
    }
    return "+" + digits;
  }

  function buildDefaultWish(opts) {
    const nameEn = (opts && (opts.name || opts.nameEn)) || "Dear Family";
    const nameTe = (opts && opts.nameTe) || nameEn;
    const type = String((opts && opts.type) || "birthday").toLowerCase();

    if (opts && opts.message && opts.useCustomOnly) {
      return String(opts.message).trim();
    }

    if (type === "birthday") {
      return [
        `🎂 ${nameTe} గారికి పుట్టినరోజు శుభాకాంక్షలు!`,
        `Happy Birthday, ${nameEn}! Wishing you endless joy, great health, and wonderful memories all year long!`,
        "",
        "— చంద్రగిరి కుటుంబం (Chandragiri Family)",
      ].join("\n");
    }

    if (type === "anniversary" || type === "occasion" || type === "couple") {
      return [
        `💍 ${nameTe} — పెళ్లి రోజు శుభాకాంక్షలు!`,
        `Happy Wedding Anniversary, ${nameEn}! Wishing you both a lifetime of love, laughter, and togetherness!`,
        "",
        "— చంద్రగిరి కుటుంబం (Chandragiri Family)",
      ].join("\n");
    }

    if (type === "festival") {
      return [
        `🪔 అందరికీ ${nameTe} శుభాకాంక్షలు!`,
        `Happy ${nameEn}! May joy, health, and prosperity fill every Chandragiri home!`,
        "",
        "— చంద్రగిరి కుటుంబం (Chandragiri Family)",
      ].join("\n");
    }

    return [
      `🎉 ${nameTe}`,
      (opts && opts.message) || `Sending warm wishes and blessings from the Chandragiri Family to ${nameEn}!`,
      "",
      "— చంద్రగిరి కుటుంబం (Chandragiri Family)",
    ].join("\n");
  }

  function getChannelUrl() {
    return (window.CF_CELEBRATIONS && window.CF_CELEBRATIONS.whatsappChannelUrl) || DEFAULT_CHANNEL;
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.className = "cf-wish-backdrop";
    modalEl.id = "cfWishSenderModal";
    modalEl.hidden = true;
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.setAttribute("aria-label", "Send WhatsApp or SMS wish");
    modalEl.innerHTML = `
      <div class="cf-wish-panel">
        <button type="button" class="cf-wish-close" id="cfWishCloseBtn" aria-label="Close">✕</button>
        <div class="cf-wish-head">
          <span class="cf-wish-pill" id="cfWishTypePill">💌 Send Family Wish</span>
          <h3 id="cfWishRecipient">Chandragiri Family</h3>
        </div>

        <label class="cf-wish-label" for="cfWishPhoneInput">
          Phone Number (Optional — for WhatsApp / SMS)
        </label>
        <div class="cf-wish-phone-row">
          <input
            type="tel"
            id="cfWishPhoneInput"
            class="cf-wish-input"
            inputmode="tel"
            placeholder="e.g. 98765 43210 or +91 98765 43210"
            autocomplete="tel"
          />
          <button type="button" class="cf-wish-clear-btn" id="cfWishClearPhoneBtn" hidden title="Remove saved number">✕</button>
        </div>
        <label class="cf-wish-save-row">
          <input type="checkbox" id="cfWishSavePhone" checked />
          <span>Save this number privately on my device only (never shared online)</span>
        </label>
        <p class="cf-wish-hint" id="cfWishPhoneHint">Leave blank to pick the contact directly inside WhatsApp.</p>

        <label class="cf-wish-label" for="cfWishMessageInput">Wish Message (తెలుగు + English)</label>
        <textarea id="cfWishMessageInput" class="cf-wish-textarea" rows="5"></textarea>

        <div class="cf-wish-actions">
          <button type="button" class="cf-wish-btn cf-wish-btn--wa" id="cfWishSendWaBtn">💬 Send on WhatsApp</button>
          <button type="button" class="cf-wish-btn cf-wish-btn--sms" id="cfWishSendSmsBtn">📱 Send SMS</button>
        </div>
        <div class="cf-wish-subactions">
          <button type="button" class="cf-wish-link-btn" id="cfWishCopyBtn">📋 Copy Wish</button>
          <a class="cf-wish-link-btn" id="cfWishChannelLink" href="${DEFAULT_CHANNEL}" target="_blank" rel="noopener">📢 Post to Family Channel</a>
        </div>
        <p class="cf-wish-status" id="cfWishStatus" hidden></p>
      </div>
    `;
    document.body.appendChild(modalEl);

    const phoneInput = modalEl.querySelector("#cfWishPhoneInput");
    const saveCheck = modalEl.querySelector("#cfWishSavePhone");
    const clearBtn = modalEl.querySelector("#cfWishClearPhoneBtn");
    const msgInput = modalEl.querySelector("#cfWishMessageInput");
    const statusEl = modalEl.querySelector("#cfWishStatus");

    const showStatus = (text) => {
      statusEl.textContent = text;
      statusEl.hidden = false;
      clearTimeout(statusEl._timer);
      statusEl._timer = setTimeout(() => { statusEl.hidden = true; }, 3500);
    };

    const persistPhoneIfChecked = () => {
      const key = contactKey(currentOpts);
      const digits = normalizePhone(phoneInput.value);
      if (!key) return digits;
      const map = loadContacts();
      if (saveCheck.checked && digits) {
        map[key] = digits;
        saveContacts(map);
        clearBtn.hidden = false;
      }
      return digits;
    };

    const close = () => { modalEl.hidden = true; };
    modalEl.querySelector("#cfWishCloseBtn").addEventListener("click", close);
    modalEl.addEventListener("click", (e) => { if (e.target === modalEl) close(); });

    clearBtn.addEventListener("click", () => {
      const key = contactKey(currentOpts);
      const map = loadContacts();
      if (key && map[key]) {
        delete map[key];
        saveContacts(map);
      }
      phoneInput.value = "";
      clearBtn.hidden = true;
      showStatus("Saved number removed from this device.");
    });

    modalEl.querySelector("#cfWishSendWaBtn").addEventListener("click", () => {
      const text = msgInput.value.trim();
      if (!text) return;
      const digits = persistPhoneIfChecked();
      const encoded = encodeURIComponent(text);
      const url = digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
      window.open(url, "_blank", "noopener");
      if (window.CF_PWA && window.CF_PWA.notifyFamily && currentOpts && currentOpts.name) {
        window.CF_PWA.notifyFamily({
          type: "wish",
          title: "💌 New Family Wish Posted!",
          message: `Someone sent warm celebration wishes to ${currentOpts.name}!`,
          url: "/cards.html",
        });
      }
      showStatus(
        digits
          ? `Opening WhatsApp chat for ${formatDisplayPhone(digits)}...`
          : "Opening WhatsApp — choose the contact and tap Send!"
      );
    });

    modalEl.querySelector("#cfWishSendSmsBtn").addEventListener("click", () => {
      const text = msgInput.value.trim();
      if (!text) return;
      const digits = persistPhoneIfChecked();
      const encoded = encodeURIComponent(text);
      const url = digits ? `sms:+${digits}?body=${encoded}` : `sms:?body=${encoded}`;
      window.location.href = url;
      showStatus(
        digits
          ? `Opening SMS app for ${formatDisplayPhone(digits)}...`
          : "Opening SMS app with your wish ready!"
      );
    });

    modalEl.querySelector("#cfWishCopyBtn").addEventListener("click", async () => {
      const text = msgInput.value.trim();
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        showStatus("✅ Wish copied to clipboard!");
      } catch {
        msgInput.select();
        document.execCommand("copy");
        showStatus("✅ Wish copied!");
      }
    });

    modalEl.querySelector("#cfWishChannelLink").addEventListener("click", async () => {
      const text = msgInput.value.trim();
      if (text) {
        try { await navigator.clipboard.writeText(text); } catch {}
      }
    });

    return modalEl;
  }

  function open(opts) {
    currentOpts = opts || {};
    const m = ensureModal();
    const type = String(currentOpts.type || "birthday").toLowerCase();
    const nameEn = currentOpts.name || currentOpts.nameEn || "Chandragiri Family";
    const nameTe = currentOpts.nameTe || "";

    m.querySelector("#cfWishTypePill").textContent =
      type === "birthday"
        ? "🎂 Birthday Wish • WhatsApp & SMS"
        : type === "anniversary" || type === "occasion" || type === "couple"
        ? "💍 Anniversary Wish • WhatsApp & SMS"
        : type === "festival"
        ? "🪔 Festival Wish • WhatsApp & SMS"
        : "💌 Send Family Wish • WhatsApp & SMS";

    m.querySelector("#cfWishRecipient").textContent = nameTe && nameTe !== nameEn ? `${nameTe} (${nameEn})` : nameEn;
    m.querySelector("#cfWishMessageInput").value = buildDefaultWish(currentOpts);
    m.querySelector("#cfWishChannelLink").href = getChannelUrl();
    m.querySelector("#cfWishStatus").hidden = true;

    const map = loadContacts();
    const key = contactKey(currentOpts);
    const saved = (key && map[key]) || "";
    m.querySelector("#cfWishPhoneInput").value = saved ? formatDisplayPhone(saved) : "";
    m.querySelector("#cfWishClearPhoneBtn").hidden = !saved;
    m.hidden = false;
  }

  return {
    open,
    normalizePhone,
    buildDefaultWish,
    getSavedPhone: (key) => loadContacts()[String(key || "").toLowerCase().trim().replace(/[^a-z0-9&-]+/g, "-")] || "",
  };
})();
