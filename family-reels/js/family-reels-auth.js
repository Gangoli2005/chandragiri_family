/**
 * Family reels — Username & Password Auth (Zero Email Required!)
 * - Stores user accounts in shared Supabase `family_meta` under key `reels_users_v1`
 * - Hashes passwords client-side with Web Crypto SHA-256 + per-user random salt
 * - Validates unique lowercase @username across the cloud database
 * - Optional circular avatar upload to shared Supabase Storage `family-media`
 * - Persistent session in `localStorage` (`fr_auth_session_v1`)
 * - Live top-left profile chip with Switch Account / Logout modal
 */
window.FR_AUTH = (function () {
  "use strict";

  const SESSION_KEY = "fr_auth_session_v1";
  const USERS_META_KEY = "reels_users_v1";
  let sbClient = null;
  let pendingAvatarBlob = null;
  let pendingAvatarDataUrl = "";
  const $ = (id) => document.getElementById(id);

  function getCfg() {
    const c = window.CF_CLOUD_CONFIG || {};
    return {
      url: (c.supabaseUrl || "").trim().replace(/\/+$/, ""),
      key: (c.supabaseAnonKey || "").trim(),
      bucket: (c.storageBucket || "family-media").trim(),
      metaTable: (c.metaTableName || "family_meta").trim(),
    };
  }

  function getSupabase() {
    const cfg = getCfg();
    if (!cfg.url || !cfg.key || !window.supabase || typeof window.supabase.createClient !== "function") return null;
    if (!sbClient) sbClient = window.supabase.createClient(cfg.url, cfg.key);
    return sbClient;
  }

  function normalizeUsername(raw) {
    return String(raw || "").trim().toLowerCase().replace(/^@+/, "").replace(/[^a-z0-9._-]/g, "");
  }

  function initialsOf(name) {
    const parts = String(name || "F").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || "F").slice(0, 2).toUpperCase();
  }

  function toHex(buf) {
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function randomSaltHex() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return toHex(arr);
  }

  async function hashPassword(password, saltHex) {
    const enc = new TextEncoder().encode(`${saltHex}:${password}`);
    const digest = await crypto.subtle.digest("SHA-256", enc);
    return toHex(digest);
  }

  function loadSession() {
    try {
      const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (raw && raw.username && raw.displayName) return raw;
    } catch {}
    return null;
  }

  function saveSession(user) {
    const safe = {
      username: user.username,
      displayName: user.displayName,
      bio: user.bio || "",
      avatarUrl: user.avatarUrl || "",
      isPrivate: Boolean(user.isPrivate),
      followers: Array.isArray(user.followers) ? user.followers : [],
      following: Array.isArray(user.following) ? user.following : [],
      followRequests: Array.isArray(user.followRequests) ? user.followRequests : [],
      savedReels: Array.isArray(user.savedReels) ? user.savedReels : [],
      savedSongs: Array.isArray(user.savedSongs) ? user.savedSongs : [],
      reposts: Array.isArray(user.reposts) ? user.reposts : [],
      createdAt: user.createdAt || Date.now(),
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(safe));
      localStorage.setItem("cf_caller_name", safe.displayName);
      localStorage.setItem("fr_username", safe.username);
    } catch {}
    applySessionUI(safe);
    prefillCreatorInputs(safe);
    if (window.FR_SOCIAL && typeof window.FR_SOCIAL.onAuthChange === "function") {
      window.FR_SOCIAL.onAuthChange(safe);
    }
    return safe;
  }

  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch {}
    applySessionUI(null);
    if (window.FR_SOCIAL && typeof window.FR_SOCIAL.onAuthChange === "function") {
      window.FR_SOCIAL.onAuthChange(null);
    }
  }

  function getCurrentUser() {
    return loadSession();
  }

  function prefillCreatorInputs(user) {
    if (!user) return;
    ["reelCreatorInput", "instaCreatorInput", "rcCreatorInput"].forEach((id) => {
      const el = $(id);
      if (el) el.value = user.displayName;
    });
  }

  function setAvatarContent(el, url, name) {
    if (!el) return;
    const init = initialsOf(name);
    if (!url) {
      el.innerHTML = init;
      return;
    }
    el.innerHTML = `<img src="${String(url).replace(/"/g, "&quot;")}" alt="" onerror="this.remove();" />`;
    const img = el.querySelector("img");
    if (img) {
      img.addEventListener("error", () => { el.textContent = init; }, { once: true });
    }
  }

  function applySessionUI(user) {
    const overlay = $("frAuthOverlay");
    const chip = $("frProfileChip");
    if (!user) {
      if (overlay) overlay.hidden = false;
      if (chip) chip.hidden = true;
      return;
    }
    if (overlay) overlay.hidden = true;
    if (chip) {
      chip.hidden = false;
      setAvatarContent($("frChipAv"), user.avatarUrl, user.displayName);
      if ($("frChipName")) $("frChipName").textContent = `@${user.username}`;
    }
    setAvatarContent($("frAcctAv"), user.avatarUrl, user.displayName);
    if ($("frAcctName")) $("frAcctName").textContent = user.displayName;
    if ($("frAcctHandle")) $("frAcctHandle").textContent = `@${user.username}`;
    prefillCreatorInputs(user);
  }

  function showAuthMsg(text, isOk = false) {
    const el = $("frAuthMsg");
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("is-ok", Boolean(isOk));
    el.hidden = !text;
  }

  async function fetchUsersMap() {
    const sb = getSupabase();
    if (!sb) throw new Error("Cloud connection unavailable. Check your internet and try again.");
    const { data, error } = await sb.from(getCfg().metaTable).select("value").eq("key", USERS_META_KEY).maybeSingle();
    if (error) throw new Error(error.message || "Could not reach user directory.");
    return (data && data.value && typeof data.value === "object") ? data.value : {};
  }

  async function saveUsersMap(map) {
    const sb = getSupabase();
    if (!sb) throw new Error("Cloud connection unavailable.");
    const { error } = await sb.from(getCfg().metaTable).upsert({ key: USERS_META_KEY, value: map }, { onConflict: "key" });
    if (error) throw new Error(error.message || "Could not save account.");
  }

  async function compressAvatarFile(file) {
    return new Promise((resolve) => {
      const img = new Image();
      const src = URL.createObjectURL(file);
      img.onload = () => {
        const s = 220;
        const c = document.createElement("canvas");
        c.width = s;
        c.height = s;
        const ctx = c.getContext("2d");
        const sc = Math.max(s / img.width, s / img.height);
        const dw = img.width * sc;
        const dh = img.height * sc;
        ctx.drawImage(img, (s - dw) / 2, (s - dh) / 4, dw, dh);
        URL.revokeObjectURL(src);
        const dataUrl = c.toDataURL("image/jpeg", 0.84);
        c.toBlob((blob) => resolve({ blob, dataUrl }), "image/jpeg", 0.84);
      };
      img.onerror = () => { URL.revokeObjectURL(src); resolve(null); };
      img.src = src;
    });
  }

  async function uploadAvatar(username, blob) {
    const sb = getSupabase();
    if (!sb || !blob) return "";
    const path = `avatars/reels_user_${username}_${Date.now()}.jpg`;
    const { error } = await sb.storage.from(getCfg().bucket).upload(path, blob, {
      contentType: "image/jpeg",
      upsert: true,
      cacheControl: "31536000",
    });
    if (error) return "";
    const { data } = sb.storage.from(getCfg().bucket).getPublicUrl(path);
    return (data && data.publicUrl) || "";
  }

  function switchTab(tab) {
    const isReg = tab === "register";
    document.querySelectorAll("[data-fr-tab]").forEach((b) => b.classList.toggle("active", b.dataset.frTab === tab));
    if ($("frLoginForm")) $("frLoginForm").hidden = isReg;
    if ($("frRegisterForm")) $("frRegisterForm").hidden = !isReg;
    showAuthMsg("");
  }

  async function handleLogin(e) {
    e.preventDefault();
    const username = normalizeUsername($("frLoginUser").value);
    const password = String($("frLoginPass").value || "");
    const btn = $("frLoginSubmit");
    if (!username || !password) {
      showAuthMsg("Enter both your @username and password.");
      return;
    }
    btn.disabled = true;
    showAuthMsg("Signing you in…", true);
    try {
      const users = await fetchUsersMap();
      const rec = users[username];
      if (!rec || !rec.passwordHash || !rec.passwordSalt) {
        showAuthMsg(`Account "@${username}" not found. Switch to Create Account to register!`);
        return;
      }
      const calc = await hashPassword(password, rec.passwordSalt);
      if (calc !== rec.passwordHash) {
        showAuthMsg("Incorrect password. Please try again.");
        return;
      }
      saveSession(rec);
      $("frLoginForm").reset();
      showAuthMsg("");
    } catch (err) {
      showAuthMsg(err.message || "Sign-in failed. Please retry.");
    } finally {
      btn.disabled = false;
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    const displayName = String($("frRegName").value || "").trim();
    const username = normalizeUsername($("frRegUser").value);
    const password = String($("frRegPass").value || "");
    const btn = $("frRegSubmit");

    if (displayName.length < 2) {
      showAuthMsg("Please enter your full display name.");
      return;
    }
    if (username.length < 3 || username.length > 24) {
      showAuthMsg("Username must be 3–24 characters (letters, numbers, dot, underscore).");
      return;
    }
    if (password.length < 4) {
      showAuthMsg("Password must be at least 4 characters.");
      return;
    }

    btn.disabled = true;
    showAuthMsg("Creating your Family reels account…", true);
    try {
      const users = await fetchUsersMap();
      if (users[username]) {
        showAuthMsg(`Username "@${username}" is already taken. Try another handle!`);
        return;
      }
      let avatarUrl = "";
      if (pendingAvatarBlob) {
        avatarUrl = await uploadAvatar(username, pendingAvatarBlob);
      }
      const salt = randomSaltHex();
      const hash = await hashPassword(password, salt);
      const record = {
        username,
        displayName,
        bio: "",
        avatarUrl,
        isPrivate: false,
        followers: [],
        following: [],
        followRequests: [],
        savedReels: [],
        savedSongs: [],
        reposts: [],
        passwordSalt: salt,
        passwordHash: hash,
        createdAt: Date.now(),
      };
      users[username] = record;
      await saveUsersMap(users);
      pendingAvatarBlob = null;
      pendingAvatarDataUrl = "";
      saveSession(record);
      $("frRegisterForm").reset();
      setAvatarContent($("frRegAvPreview"), "", "F");
      showAuthMsg("");
    } catch (err) {
      showAuthMsg(err.message || "Registration failed. Please retry.");
    } finally {
      btn.disabled = false;
    }
  }

  function init() {
    document.querySelectorAll("[data-fr-tab]").forEach((b) => {
      b.addEventListener("click", () => switchTab(b.dataset.frTab));
    });

    // Show / Hide password toggles
    document.querySelectorAll("[data-fr-eye]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = $(btn.dataset.frEye);
        if (!inp) return;
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        btn.textContent = show ? "🙈" : "👁️";
      });
    });

    // Live initials preview on Display Name input
    $("frRegName")?.addEventListener("input", (e) => {
      if (!pendingAvatarDataUrl) {
        setAvatarContent($("frRegAvPreview"), "", e.target.value || "F");
      }
    });

    // Live lowercase handle formatting
    $("frRegUser")?.addEventListener("input", (e) => {
      const clean = normalizeUsername(e.target.value);
      if (e.target.value !== clean) e.target.value = clean;
    });

    // Optional Avatar Upload
    $("frRegAvatarInput")?.addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const res = await compressAvatarFile(f);
      if (res) {
        pendingAvatarBlob = res.blob;
        pendingAvatarDataUrl = res.dataUrl;
        setAvatarContent($("frRegAvPreview"), res.dataUrl, $("frRegName").value || "F");
      }
    });

    $("frLoginForm")?.addEventListener("submit", handleLogin);
    $("frRegisterForm")?.addEventListener("submit", handleRegister);

    // Top-left Profile Chip & Account Modal
    $("frProfileChip")?.addEventListener("click", () => { $("frAccountModal").hidden = false; });
    $("frAcctClose")?.addEventListener("click", () => { $("frAccountModal").hidden = true; });
    $("frAcctBackdrop")?.addEventListener("click", () => { $("frAccountModal").hidden = true; });
    $("frSwitchBtn")?.addEventListener("click", () => {
      $("frAccountModal").hidden = true;
      clearSession();
      switchTab("login");
    });
    $("frLogoutBtn")?.addEventListener("click", () => {
      $("frAccountModal").hidden = true;
      clearSession();
      switchTab("login");
    });

    // Boot session check
    const existing = loadSession();
    applySessionUI(existing);
    if (!existing) switchTab("login");

    // 1-Tap Standalone PWA Install Prompt ("Install Family reels App")
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
    let deferredPrompt = null;
    const setInstallVisible = (show) => {
      ["frInstallBtnAuth", "frInstallBtnSheet"].forEach((id) => {
        const b = $(id);
        if (b) b.hidden = !show || isStandalone;
      });
    };
    if (!isStandalone) setInstallVisible(true);
    window.addEventListener("beforeinstallprompt", (ev) => {
      ev.preventDefault();
      deferredPrompt = ev;
      setInstallVisible(true);
    });
    window.addEventListener("appinstalled", () => {
      deferredPrompt = null;
      setInstallVisible(false);
    });
    const runInstall = async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch {}
        deferredPrompt = null;
        return;
      }
      if (isIOS) {
        alert('To install "Family reels" on iPhone/iPad:\n1. Tap the Share button (↑)\n2. Tap "Add to Home Screen"');
      } else {
        alert('To install "Family reels":\nOpen your browser menu (⋮) and tap "Install app" or "Add to Home screen".');
      }
    };
    $("frInstallBtnAuth")?.addEventListener("click", runInstall);
    $("frInstallBtnSheet")?.addEventListener("click", runInstall);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  return {
    getCurrentUser,
    saveSession,
    fetchUsersMap,
    saveUsersMap,
    logout: clearSession,
    prefillCreatorInputs,
    normalizeUsername,
  };
})();
