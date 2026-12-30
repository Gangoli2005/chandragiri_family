/**
 * Chandragiri Family — Shared Member Portrait Photos Store & Circle Cropper Modal
 * - Saves compressed 300×300 JPEG portrait photos per member in localStorage
 * - Also reads pre-configured window.CF_PRESET_MEMBER_PHOTOS (if saved in repo)
 * - Syncs automatically across Home, Family Tree, Member Modal & Celebration Cards
 * - Includes Export / Import JSON backup helper for the site owner
 */
window.CF_MEMBER_PHOTOS = (function () {
  "use strict";

  const STORAGE_KEY = "cf_member_photos_v1";
  const listeners = new Set();

  function loadMap() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return Object.assign({}, window.CF_PRESET_MEMBER_PHOTOS || {}, saved);
    } catch {
      return Object.assign({}, window.CF_PRESET_MEMBER_PHOTOS || {});
    }
  }

  function loadLocalOnly() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function getPhoto(memberId, fallbackUrl = "") {
    const map = loadMap();
    return map[memberId] || fallbackUrl || "";
  }

  function getByNameHint(nameEn, fallbackUrl = "") {
    const map = loadMap();
    const lower = String(nameEn || "").toLowerCase().trim();
    const key = Object.keys(map).find((k) => k.toLowerCase().endsWith(`-${lower}`) || k.toLowerCase().includes(lower));
    return (key && map[key]) || fallbackUrl || "";
  }

  function hasCustomPhoto(memberId) {
    const local = loadLocalOnly();
    return Boolean(local[memberId]);
  }

  function savePhoto(memberId, dataUrl) {
    try {
      const local = loadLocalOnly();
      local[memberId] = dataUrl;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(local));
      listeners.forEach((fn) => fn(memberId, dataUrl));
      return true;
    } catch {
      alert("Could not save photo (browser storage may be full). Try exporting a backup or removing old photos.");
      return false;
    }
  }

  function removePhoto(memberId) {
    try {
      const local = loadLocalOnly();
      delete local[memberId];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(local));
      listeners.forEach((fn) => fn(memberId, ""));
    } catch {
      // ignore
    }
  }

  function onChange(fn) {
    listeners.add(fn);
  }

  function exportJson() {
    const data = loadMap();
    const count = Object.keys(data).length;
    if (!count) {
      alert("No custom family member photos saved yet. Upload a photo on any family member card first!");
      return;
    }
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        note: "Chandragiri Family member portrait photos backup. You can place this map in window.CF_PRESET_MEMBER_PHOTOS to make photos permanent for all visitors.",
        count,
        photos: data,
      },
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

  function importJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const photos = parsed.photos || parsed;
        if (!photos || typeof photos !== "object") throw new Error("Invalid format");
        const local = loadLocalOnly();
        let added = 0;
        Object.keys(photos).forEach((k) => {
          if (typeof photos[k] === "string" && photos[k].startsWith("data:image/")) {
            local[k] = photos[k];
            added++;
          }
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(local));
        listeners.forEach((fn) => fn("*", ""));
        alert(`✅ Imported ${added} family member portrait photo(s)!`);
      } catch {
        alert("Could not read this backup JSON file. Make sure it was exported from Backup / Export Family Photos.");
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

    // Drag to pan (mouse + touch)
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

    zoomSlider.addEventListener("input", () => {
      crop.zoom = Number(zoomSlider.value);
      draw();
    });

    const close = () => { modalEl.hidden = true; activeImg = null; };
    modalEl.querySelector("#cfCropCloseBtn").addEventListener("click", close);
    modalEl.querySelector("#cfCropCancelBtn").addEventListener("click", close);
    modalEl.addEventListener("click", (e) => { if (e.target === modalEl) close(); });

    modalEl.querySelector("#cfCropPickBtn").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      loadFileIntoCropper(f);
    });

    modalEl.querySelector("#cfCropSaveBtn").addEventListener("click", () => {
      if (!activeMember || !activeImg) return;
      draw();
      const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
      if (savePhoto(activeMember.id, dataUrl)) {
        close();
      }
    });

    modalEl.querySelector("#cfCropRemoveBtn").addEventListener("click", () => {
      if (!activeMember) return;
      if (!confirm(`Remove custom photo for ${activeMember.name} and reset to initials?`)) return;
      removePhoto(activeMember.id);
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

  function openPhotoUploader(memberId, memberName) {
    activeMember = { id: memberId, name: memberName || "Family Member" };
    const m = ensureModal();
    m.querySelector("#cfCropMemberName").textContent = `${activeMember.name} — Drag to center face inside circle`;
    m.querySelector("#cfCropRemoveBtn").hidden = !hasCustomPhoto(memberId);

    const existing = getPhoto(memberId, "");
    if (existing && existing.startsWith("data:image/")) {
      const img = new Image();
      img.onload = () => {
        activeImg = img;
        crop = { zoom: 1, panX: 0, panY: 0 };
        m.hidden = false;
        m._draw();
      };
      img.src = existing;
      return;
    }

    // Trigger native file picker directly for effortless 1-tap upload!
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

  return {
    getPhoto,
    getByNameHint,
    hasCustomPhoto,
    savePhoto,
    removePhoto,
    onChange,
    exportJson,
    importJsonFile,
    openPhotoUploader,
  };
})();
