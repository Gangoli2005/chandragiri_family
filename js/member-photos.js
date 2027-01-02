/**
 * Chandragiri Family — Cross-Device Member Portrait Photos Store & Circle Cropper
 * - Uploads compressed 300×300 JPEG avatars to Supabase Storage bucket `family-media`
 * - Saves `{ memberId: publicUrl }` map in Supabase Postgres `family_meta` (key: `member_portraits_v1`)
 * - Subscribes to Supabase Realtime so phone <-> laptop updates appear LIVE within 1 second!
 * - Automatically migrates any existing localStorage photos up to Supabase cloud on first load!
 * - Caches locally in localStorage for instant rendering & offline resilience.
 */
window.CF_MEMBER_PHOTOS = (function () {
  "use strict";

  const STORAGE_KEY = "cf_member_photos_v1";
  const META_KEY = "member_portraits_v1";
  const listeners = new Set();
  let cloudCache = {};
  let sbClient = null;
  let realtimeSub = null;
  let cloudReady = false;
  let syncStatusText = "Checking cloud sync...";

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
    if (!cfg.url || !cfg.key || !window.supabase || typeof window.supabase.createClient !== "function") {
      return null;
    }
    if (!sbClient) {
      sbClient = window.supabase.createClient(cfg.url, cfg.key);
    }
    return sbClient;
  }

  function notifyAll(id, url) {
    listeners.forEach((fn) => {
      try { fn(id, url); } catch {}
    });
    updateStatusUI();
  }

  function updateStatusUI() {
    const el = document.getElementById("cfPortraitSyncStatus");
    if (el) el.textContent = syncStatusText;
  }

  function loadLocalOnly() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveLocalMap(map) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore quota error (cloud copy is authoritative)
    }
  }

  function loadMap() {
    return Object.assign(
      {},
      window.CF_PRESET_MEMBER_PHOTOS || {},
      loadLocalOnly(),
      cloudCache || {}
    );
  }

  function getPhoto(memberId, fallbackUrl = "") {
    const map = loadMap();
    return map[memberId] || fallbackUrl || "";
  }

  const COUPLE_BRANCH_ALIASES = [
    { match: ["radha", "balaji"], key: "couple-radha-balaji" },
    { match: ["nandhini", "nandini", "anandh", "anand"], key: "couple-nandini-anandh" },
    { match: ["kumari", "ashok"], key: "couple-kumari-ashok" },
    { match: ["venkatesh", "venky", "kalavathi"], key: "couple-venky-kalavathi" },
    { match: ["kalyani", "srinivas", "seenu"], key: "couple-kalyani-seenu" },
    { match: ["kanaka", "subramanyam"], key: "couple-kanaka-subramanyam" },
  ];

  function resolveCoupleKey(nameEn) {
    const lower = String(nameEn || "").toLowerCase().trim();
    if (!lower) return "";
    const hit = COUPLE_BRANCH_ALIASES.find((entry) => entry.match.some((m) => lower.includes(m)));
    return hit ? hit.key : "";
  }

  function getAll() {
    return Object.assign({}, loadMap());
  }

  function getByNameHint(nameEn, fallbackUrl = "", kind = "") {
    const map = loadMap();
    const lower = String(nameEn || "").toLowerCase().trim();
    if (!lower) return fallbackUrl || "";

    const keys = Object.keys(map).filter((k) => Boolean(map[k]));

    // 1. Anniversaries / couples: match exact couple-<branchId> key first!
    if (kind === "anniversary" || kind === "occasion" || kind === "couple" || lower.includes("&")) {
      const coupleKey = resolveCoupleKey(lower);
      if (coupleKey && map[coupleKey]) return map[coupleKey];
      // Fallback: match individual partner's exact birthday key (never fuzzy substring like radha -> radhamma)
      const parts = lower.split(/[&,\-/]+/).map((p) => p.trim()).filter(Boolean);
      for (const p of parts) {
        const exact = keys.find((k) => {
          const kl = k.toLowerCase();
          return kl.startsWith("bday-") && kl.endsWith(`-${p}`);
        });
        if (exact && map[exact]) return map[exact];
      }
      return fallbackUrl || "";
    }

    // 2. Exact birthday / member key match (e.g. bday-3-Gangoli or elder-gowramma)
    const exactKey = keys.find((k) => {
      const kl = k.toLowerCase();
      return kl === lower || kl.endsWith(`-${lower}`);
    });
    if (exactKey && map[exactKey]) return map[exactKey];

    // 3. Couple alias fallback if caller didn't pass kind
    const coupleKey = resolveCoupleKey(lower);
    if (coupleKey && map[coupleKey]) return map[coupleKey];

    // 4. Safe partial match (only for meaningful tokens >= 3 chars, preferring longer keys)
    if (lower.length >= 3) {
      const partial = keys.find((k) => k.toLowerCase().includes(lower));
      if (partial && map[partial]) return map[partial];
    }

    return fallbackUrl || "";
  }

  function hasCustomPhoto(memberId) {
    const map = loadMap();
    return Boolean(map[memberId] && (map[memberId].startsWith("data:image/") || map[memberId].includes("/avatars/")));
  }

  function onChange(fn) {
    listeners.add(fn);
  }

  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(",");
    const mimeMatch = (parts[0] || "").match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const bin = atob(parts[1] || "");
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function sanitizeId(id) {
    return String(id || "member").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60);
  }

  async function uploadAvatarBlob(memberId, blob) {
    const sb = getSupabase();
    const cfg = getCfg();
    if (!sb) throw new Error("Cloud not ready");
    const safeId = sanitizeId(memberId);
    const filePath = `avatars/${safeId}_${Date.now()}.jpg`;
    const { error: upErr } = await sb.storage
      .from(cfg.bucket)
      .upload(filePath, blob, {
        contentType: "image/jpeg",
        upsert: true,
        cacheControl: "31536000",
      });
    if (upErr) throw upErr;
    const { data: pub } = sb.storage.from(cfg.bucket).getPublicUrl(filePath);
    return pub && pub.publicUrl ? pub.publicUrl : "";
  }

  async function fetchCloudMap() {
    const sb = getSupabase();
    const cfg = getCfg();
    if (!sb) return null;
    const { data, error } = await sb
      .from(cfg.metaTable)
      .select("value")
      .eq("key", META_KEY)
      .maybeSingle();
    if (error) {
      console.warn("Member portraits fetch error:", error.message);
      return null;
    }
    return data && data.value && typeof data.value === "object" ? data.value : {};
  }

  async function writeCloudMap(map) {
    const sb = getSupabase();
    const cfg = getCfg();
    if (!sb) return false;
    const { error } = await sb
      .from(cfg.metaTable)
      .upsert({ key: META_KEY, value: map }, { onConflict: "key" });
    if (error) {
      console.warn("Member portraits upsert error:", error.message);
      return false;
    }
    return true;
  }

  /**
   * Automatically pulls cloud portraits AND migrates any phone-only localStorage
   * data:image/* photos up to Supabase Storage + family_meta so ALL devices see them!
   */
  async function syncWithCloud(forcePushLocal = false) {
    const sb = getSupabase();
    if (!sb) {
      syncStatusText = "⏳ Waiting for cloud connection...";
      updateStatusUI();
      return false;
    }

    syncStatusText = "☁️ Syncing family portraits across all devices...";
    updateStatusUI();

    try {
      const remote = (await fetchCloudMap()) || {};
      const local = loadLocalOnly();
      const merged = Object.assign({}, remote);
      let migratedCount = 0;

      // Check for any local-only base64 photos that haven't been uploaded to cloud yet!
      const localKeys = Object.keys(local);
      for (const id of localKeys) {
        const val = local[id];
        if (!val) continue;
        const alreadyCloud = typeof merged[id] === "string" && merged[id].startsWith("https://");
        if (val.startsWith("data:image/") && (!alreadyCloud || forcePushLocal)) {
          try {
            syncStatusText = `☁️ Uploading ${migratedCount + 1} photo(s) to cloud...`;
            updateStatusUI();
            const pubUrl = await uploadAvatarBlob(id, dataUrlToBlob(val));
            if (pubUrl) {
              merged[id] = pubUrl;
              local[id] = pubUrl; // replace local base64 with fast HTTPS URL!
              migratedCount++;
            }
          } catch (err) {
            console.warn("Failed uploading local avatar", id, err);
          }
        } else if (val.startsWith("https://") && !merged[id]) {
          merged[id] = val;
          migratedCount++;
        }
      }

      if (migratedCount > 0) {
        await writeCloudMap(merged);
      }

      cloudCache = merged;
      cloudReady = true;
      // Keep local mirror clean with public HTTPS URLs so mobile & laptop stay light and identical
      Object.keys(merged).forEach((k) => { local[k] = merged[k]; });
      saveLocalMap(local);

      const total = Object.keys(merged).length;
      syncStatusText = migratedCount > 0
        ? `✅ Uploaded ${migratedCount} photo(s) to cloud! Synced ${total} total across all phones & laptops.`
        : `☁️ Live Sync ON — ${total} portrait photo(s) synced across all devices.`;
      notifyAll("*", "");
      subscribeRealtime();
      return true;
    } catch (err) {
      console.warn("Cloud portrait sync failed:", err);
      syncStatusText = "⚠️ Cloud sync offline — showing cached photos. Tap Sync to retry.";
      updateStatusUI();
      return false;
    }
  }

  function subscribeRealtime() {
    const sb = getSupabase();
    const cfg = getCfg();
    if (!sb || realtimeSub) return;
    realtimeSub = sb
      .channel("cf-member-portraits-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: cfg.metaTable, filter: `key=eq.${META_KEY}` },
        async () => {
          const fresh = await fetchCloudMap();
          if (fresh) {
            cloudCache = fresh;
            saveLocalMap(fresh);
            syncStatusText = `☁️ Live Updated — ${Object.keys(fresh).length} portrait photo(s) synced!`;
            notifyAll("*", "");
          }
        }
      )
      .subscribe();
  }

  async function savePhoto(memberId, dataUrl, displayName) {
    // 1. Update UI & localStorage immediately (instant feedback!)
    const local = loadLocalOnly();
    local[memberId] = dataUrl;
    cloudCache[memberId] = dataUrl;
    saveLocalMap(local);
    notifyAll(memberId, dataUrl);

    // 2. Upload straight to Supabase Storage + family_meta so ALL devices see it!
    const sb = getSupabase();
    if (!sb) {
      syncStatusText = "⚠️ Saved on this device (Supabase not loaded yet).";
      updateStatusUI();
      return true;
    }

    syncStatusText = "☁️ Saving portrait to cloud for all phones & laptops...";
    updateStatusUI();
    try {
      const pubUrl = await uploadAvatarBlob(memberId, dataUrlToBlob(dataUrl));
      const latestRemote = (await fetchCloudMap()) || {};
      latestRemote[memberId] = pubUrl;
      const ok = await writeCloudMap(latestRemote);
      if (ok) {
        cloudCache = latestRemote;
        local[memberId] = pubUrl;
        saveLocalMap(local);
        syncStatusText = `✅ Saved to Cloud! Now visible on every phone & laptop (${Object.keys(latestRemote).length} total).`;
        notifyAll(memberId, pubUrl);
        if (window.CF_PWA && window.CF_PWA.notifyFamily) {
          const niceName = String(displayName || memberId)
            .replace(/^bday-\d+-/i, "")
            .replace(/^couple-/i, "")
            .replace(/^person-/i, "")
            .replace(/^elder-/i, "")
            .replace(/-/g, " ");
          window.CF_PWA.notifyFamily({
            type: "photo",
            authorName: niceName,
            title: "📸 New Family Photo!",
            message: `${niceName}'s photo was just updated on Chandragiri Family!`,
            url: "/index.html#familyTreeSection",
            imageUrl: pubUrl,
          });
        }
        return true;
      }
      throw new Error("DB upsert failed");
    } catch (err) {
      console.warn("Portrait cloud save failed:", err);
      syncStatusText = "⚠️ Saved on this device only — check internet & tap Sync Now.";
      updateStatusUI();
      return true;
    }
  }

  async function removePhoto(memberId) {
    const local = loadLocalOnly();
    delete local[memberId];
    delete cloudCache[memberId];
    saveLocalMap(local);
    notifyAll(memberId, "");

    const sb = getSupabase();
    if (sb) {
      try {
        const latestRemote = (await fetchCloudMap()) || {};
        delete latestRemote[memberId];
        await writeCloudMap(latestRemote);
        cloudCache = latestRemote;
        syncStatusText = `☁️ Photo removed across all devices (${Object.keys(latestRemote).length} remaining).`;
        updateStatusUI();
      } catch {}
    }
  }

  function exportJson() {
    const data = loadMap();
    const count = Object.keys(data).length;
    if (!count) {
      alert("No custom family member photos saved yet. Upload a photo on any family member card first!");
      return;
    }
    const payload = JSON.stringify(
      { exportedAt: new Date().toISOString(), count, photos: data },
      null,
      2
    );
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "chandragiri-family-member-photos.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function importJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const photos = parsed.photos || parsed;
        if (!photos || typeof photos !== "object") throw new Error("Invalid format");
        const local = loadLocalOnly();
        let added = 0;
        Object.keys(photos).forEach((k) => {
          if (typeof photos[k] === "string" && (photos[k].startsWith("data:image/") || photos[k].startsWith("https://"))) {
            local[k] = photos[k];
            added++;
          }
        });
        saveLocalMap(local);
        await syncWithCloud(true);
        alert(`✅ Imported & synced ${added} family member portrait photo(s) to cloud!`);
      } catch {
        alert("Could not read this backup JSON file.");
      }
    };
    reader.readAsText(file);
  }

  /* ==================== Built-In Circle Photo Cropper & Adjuster Modal ==================== */
  let modalEl = null;
  let activeMember = null;
  let activeImg = null;
  let crop = { zoom: 1, panX: 0, panY: 0 };

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.className = "cf-crop-backdrop";
    modalEl.id = "cfMemberCropModal";
    modalEl.hidden = true;
    modalEl.setAttribute("role", "dialog");
    modalEl.setAttribute("aria-modal", "true");
    modalEl.innerHTML = `
      <div class="cf-crop-panel">
        <button type="button" class="cf-crop-close" id="cfCropCloseBtn" aria-label="Close">✕</button>
        <h3>📷 Adjust Profile Photo</h3>
        <p id="cfCropMemberName" class="cf-crop-sub">Drag photo to center face inside the circle</p>
        <div class="cf-crop-circle-wrap" id="cfCropStage">
          <canvas id="cfCropCanvas" width="300" height="300"></canvas>
        </div>
        <div class="cf-crop-slider-row">
          <span>Zoom:</span>
          <input type="range" id="cfCropZoomSlider" min="1" max="3" step="0.05" value="1" />
          <span id="cfCropZoomLabel">1.0×</span>
        </div>
        <div style="margin-bottom:12px;">
          <input type="file" id="cfCropFileInput" accept="image/*" hidden />
          <button type="button" class="cf-crop-pick-btn" id="cfCropPickBtn">📁 Choose Another Photo</button>
        </div>
        <div class="cf-crop-actions">
          <button type="button" class="cf-crop-btn cf-crop-btn--save" id="cfCropSaveBtn">✅ Save Photo</button>
          <button type="button" class="cf-crop-btn" id="cfCropCancelBtn">❌ Cancel</button>
          <button type="button" class="cf-crop-btn cf-crop-btn--del" id="cfCropRemoveBtn" hidden>🗑️ Remove Photo</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    const canvas = modalEl.querySelector("#cfCropCanvas");
    const zoomSlider = modalEl.querySelector("#cfCropZoomSlider");
    const zoomLabel = modalEl.querySelector("#cfCropZoomLabel");
    const fileInput = modalEl.querySelector("#cfCropFileInput");

    const draw = () => {
      const ctx = canvas.getContext("2d");
      const sz = 300;
      ctx.clearRect(0, 0, sz, sz);
      ctx.fillStyle = "#faf4ea";
      ctx.fillRect(0, 0, sz, sz);
      if (!activeImg || !activeImg.naturalWidth) return;
      const iw = activeImg.naturalWidth;
      const ih = activeImg.naturalHeight;
      const scale = Math.max(sz / iw, sz / ih) * crop.zoom;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (sz - dw) / 2 + crop.panX * sz * 0.45;
      const dy = (sz - dh) / 2 + crop.panY * sz * 0.45;
      ctx.drawImage(activeImg, dx, dy, dw, dh);
      zoomSlider.value = String(crop.zoom);
      zoomLabel.textContent = `${crop.zoom.toFixed(1)}×`;
    };
    modalEl._draw = draw;

    let dragging = false, lx = 0, ly = 0;
    const startDrag = (x, y) => { dragging = true; lx = x; ly = y; };
    const moveDrag = (x, y) => {
      if (!dragging) return;
      const rect = canvas.getBoundingClientRect();
      crop.panX = Math.max(-1.2, Math.min(1.2, crop.panX + ((x - lx) / Math.max(1, rect.width)) * 2.2));
      crop.panY = Math.max(-1.2, Math.min(1.2, crop.panY + ((y - ly) / Math.max(1, rect.height)) * 2.2));
      lx = x; ly = y;
      draw();
    };
    canvas.addEventListener("mousedown", (e) => startDrag(e.clientX, e.clientY));
    window.addEventListener("mousemove", (e) => moveDrag(e.clientX, e.clientY));
    window.addEventListener("mouseup", () => { dragging = false; });
    canvas.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    canvas.addEventListener("touchmove", (e) => {
      if (dragging && e.touches.length === 1) {
        e.preventDefault();
        moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: false });
    canvas.addEventListener("touchend", () => { dragging = false; });

    zoomSlider.addEventListener("input", () => { crop.zoom = Number(zoomSlider.value); draw(); });

    const close = () => { modalEl.hidden = true; activeImg = null; };
    modalEl.querySelector("#cfCropCloseBtn").addEventListener("click", close);
    modalEl.querySelector("#cfCropCancelBtn").addEventListener("click", close);
    modalEl.addEventListener("click", (e) => { if (e.target === modalEl) close(); });

    modalEl.querySelector("#cfCropPickBtn").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (f) loadFileIntoCropper(f);
    });

    modalEl.querySelector("#cfCropSaveBtn").addEventListener("click", async () => {
      if (!activeMember || !activeImg) return;
      draw();
      const saveBtn = modalEl.querySelector("#cfCropSaveBtn");
      saveBtn.disabled = true;
      saveBtn.textContent = "⏳ Saving to Cloud...";
      try {
        const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
        await savePhoto(activeMember.id, dataUrl, activeMember.name);
        close();
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "✅ Save Photo";
      }
    });

    modalEl.querySelector("#cfCropRemoveBtn").addEventListener("click", async () => {
      if (!activeMember) return;
      if (!confirm(`Remove custom photo for ${activeMember.name} and reset to initials?`)) return;
      await removePhoto(activeMember.id);
      close();
    });

    return modalEl;
  }

  function loadFileIntoCropper(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        activeImg = img;
        crop = { zoom: 1, panX: 0, panY: 0 };
        ensureModal()._draw();
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function resolveMemberPhoto(memberId, nameEn = "") {
    const direct = getPhoto(memberId, "");
    if (direct) return direct;
    const map = loadMap();
    const keys = Object.keys(map).filter((k) => Boolean(map[k]));
    const clean = String(nameEn || "").toLowerCase().trim();
    if (!clean) return "";
    // Safe exact-token alias matching (handles Venky/Venkey, Yaswanth/Yashwanth, Koushal/Kowshal, Radha/Radhamma)
    const aliases = [clean];
    if (clean === "venkatesh" || clean === "venky" || clean === "venkey") aliases.push("venkatesh", "venky", "venkey");
    if (clean === "yaswanth" || clean === "yashwanth") aliases.push("yaswanth", "yashwanth");
    if (clean === "koushal" || clean === "kowshal") aliases.push("koushal", "kowshal");
    if (clean === "radha" || clean === "radhamma") aliases.push("radhamma", "radha");
    if (clean === "nandhini" || clean === "nandini") aliases.push("nandhini", "nandini");
    if (clean === "anandh" || clean === "anand") aliases.push("anandh", "anand");
    for (const a of aliases) {
      const hit = keys.find((k) => {
        const kl = k.toLowerCase();
        if (kl.startsWith("couple-")) return false;
        return kl === a || kl.endsWith(`-${a}`);
      });
      if (hit && map[hit]) return map[hit];
    }
    return "";
  }

  function openPhotoUploader(memberId, memberName, opts = {}) {
    if (!opts.allowDirect && window.CF_ADMIN && !window.CF_ADMIN.isUnlocked()) {
      alert("🔒 Photo editing is locked. Tap 'Admin Edit Mode' and enter the Admin PIN to update portraits.");
      return;
    }
    activeMember = { id: memberId, name: memberName || "Family Member" };
    const m = ensureModal();
    m.querySelector("#cfCropMemberName").textContent = `${activeMember.name} — Drag to center face inside circle`;
    m.querySelector("#cfCropRemoveBtn").hidden = !hasCustomPhoto(memberId);

    const existing = getPhoto(memberId, "");
    if (existing && (existing.startsWith("data:image/") || existing.includes("/avatars/"))) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        activeImg = img;
        crop = { zoom: 1, panX: 0, panY: 0 };
        m.hidden = false;
        m._draw();
      };
      img.onerror = () => {
        const tmp = document.createElement("input");
        tmp.type = "file"; tmp.accept = "image/*";
        tmp.onchange = () => { if (tmp.files && tmp.files[0]) { m.hidden = false; loadFileIntoCropper(tmp.files[0]); } };
        tmp.click();
      };
      img.src = existing;
      return;
    }

    const tmp = document.createElement("input");
    tmp.type = "file";
    tmp.accept = "image/*";
    tmp.onchange = () => {
      const f = tmp.files && tmp.files[0];
      if (!f) return;
      m.hidden = false;
      loadFileIntoCropper(f);
    };
    tmp.click();
  }

  // Wait briefly for Supabase deferred script, then auto-sync & migrate local photos!
  function bootCloudSync(tries = 0) {
    if (getSupabase()) {
      syncWithCloud(false);
    } else if (tries < 20) {
      setTimeout(() => bootCloudSync(tries + 1), 250);
    } else {
      syncStatusText = "Local mode (Supabase script not loaded).";
      updateStatusUI();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => bootCloudSync(0));
  } else {
    bootCloudSync(0);
  }

  return {
    getAll,
    getPhoto,
    resolveMemberPhoto,
    getByNameHint,
    resolveCoupleKey,
    hasCustomPhoto,
    savePhoto,
    removePhoto,
    onChange,
    syncWithCloud,
    exportJson,
    importJsonFile,
    openPhotoUploader,
  };
})();
