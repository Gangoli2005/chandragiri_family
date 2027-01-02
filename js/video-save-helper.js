/**
 * Chandragiri Family — Universal Mobile Video Save, Wake Lock & Duration Fix Helper
 * Exposed globally as `window.CF_VIDEO_SAVE`.
 * Works offline & online across:
 *   - Capacitor Android APK (@capacitor/filesystem / @capacitor-community/media)
 *   - Mobile Chrome / iOS Safari (navigator.share({ files }) native Save/Share sheet)
 *   - Desktop browsers (<a download> with delayed ObjectURL revoke)
 */
(function () {
  "use strict";

  function isMobileDevice() {
    return /android|iphone|ipad|ipod/i.test(navigator.userAgent || "") ||
      (window.matchMedia && window.matchMedia("(max-width: 767px)").matches);
  }

  function showSaveToast(message, isError) {
    try {
      let el = document.getElementById("cfVideoSaveToast");
      if (!el) {
        el = document.createElement("div");
        el.id = "cfVideoSaveToast";
        el.setAttribute("role", "status");
        el.setAttribute("aria-live", "polite");
        el.style.cssText = [
          "position:fixed",
          "left:50%",
          "bottom:calc(84px + env(safe-area-inset-bottom, 0px))",
          "transform:translateX(-50%)",
          "z-index:99999",
          "max-width:92vw",
          "padding:11px 18px",
          "border-radius:999px",
          "font-family:Poppins,'Noto Sans Telugu',system-ui,sans-serif",
          "font-size:0.82rem",
          "font-weight:700",
          "color:#fff",
          "box-shadow:0 10px 28px rgba(0,0,0,0.45)",
          "border:1.5px solid rgba(253,230,138,0.65)",
          "text-align:center",
          "pointer-events:none",
          "transition:opacity 0.25s ease",
        ].join(";");
        document.body.appendChild(el);
      }
      el.style.background = isError ? "#991b1b" : "linear-gradient(135deg,#0f4c5c,#15803d)";
      el.textContent = message;
      el.style.opacity = "1";
      el.hidden = false;
      clearTimeout(el._cfTimer);
      el._cfTimer = setTimeout(() => {
        el.style.opacity = "0";
        setTimeout(() => { el.hidden = true; }, 260);
      }, 3400);
    } catch {}
  }

  /**
   * Keep the phone screen awake during video recording / export so the browser
   * never dims or throttles the 30fps <canvas> render pipeline.
   */
  async function acquireWakeLock() {
    let sentinel = null;
    try {
      if (navigator.wakeLock && typeof navigator.wakeLock.request === "function") {
        sentinel = await navigator.wakeLock.request("screen");
      }
    } catch {}
    return async function releaseWakeLock() {
      if (!sentinel) return;
      try { await sentinel.release(); } catch {}
      sentinel = null;
    };
  }

  /**
   * Pure-JS EBML Duration patcher (ys-fix-webm-duration / fix-webm-duration equivalent)
   * ensuring Android Gallery, Google Photos & VLC display the true full video length.
   */
  async function fixWebmDuration(blob, durationMs) {
    if (!blob || !Number.isFinite(durationMs) || durationMs <= 0) return blob;
    try {
      const buf = await blob.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const view = new DataView(buf);
      const readId = (pos) => {
        if (pos >= bytes.length) return null;
        const b = bytes[pos];
        let len = 1, mask = 0x80;
        while (len <= 4 && !(b & mask)) { mask >>= 1; len++; }
        if (len > 4 || pos + len > bytes.length) return null;
        let id = 0;
        for (let i = 0; i < len; i++) id = (id << 8) | bytes[pos + i];
        return { id, len };
      };
      const readSize = (pos) => {
        if (pos >= bytes.length) return null;
        const b = bytes[pos];
        let len = 1, mask = 0x80;
        while (len <= 8 && !(b & mask)) { mask >>= 1; len++; }
        if (len > 8 || pos + len > bytes.length) return null;
        let val = b & (mask - 1);
        let allOnes = val === mask - 1;
        for (let i = 1; i < len; i++) {
          val = val * 256 + bytes[pos + i];
          if (bytes[pos + i] !== 0xff) allOnes = false;
        }
        return { val: allOnes ? -1 : val, len };
      };

      let off = 0;
      const limit = Math.min(bytes.length, 65536);
      while (off < limit) {
        const el = readId(off);
        if (!el) break;
        const sz = readSize(off + el.len);
        if (!sz) break;
        const dataStart = off + el.len + sz.len;
        if (el.id === 0x18538067) { off = dataStart; continue; } // Segment
        if (el.id === 0x1549a966) { // Info
          const infoEnd = sz.val < 0 ? limit : Math.min(bytes.length, dataStart + sz.val);
          let p = dataStart, timecodeScale = 1000000, durOffset = -1, durLen = 0;
          while (p < infoEnd) {
            const sub = readId(p);
            if (!sub) break;
            const subSz = readSize(p + sub.len);
            if (!subSz || subSz.val < 0) break;
            const subStart = p + sub.len + subSz.len;
            if (sub.id === 0x2ad7b1) {
              let ts = 0;
              for (let i = 0; i < subSz.val; i++) ts = ts * 256 + bytes[subStart + i];
              if (ts > 0) timecodeScale = ts;
            } else if (sub.id === 0x4489) {
              durOffset = subStart;
              durLen = subSz.val;
            }
            p = subStart + subSz.val;
          }
          const scaledDur = (durationMs * 1000000) / timecodeScale;
          if (durOffset >= 0 && (durLen === 4 || durLen === 8)) {
            if (durLen === 8) view.setFloat64(durOffset, scaledDur, false);
            else view.setFloat32(durOffset, scaledDur, false);
            return new Blob([buf], { type: blob.type || "video/webm" });
          }
          if (durOffset < 0 && sz.val >= 0 && sz.val < 120 && sz.len === 1 && sz.val + 11 < 127) {
            const durBytes = new Uint8Array(11);
            durBytes[0] = 0x44; durBytes[1] = 0x89; durBytes[2] = 0x88;
            new DataView(durBytes.buffer).setFloat64(3, scaledDur, false);
            const out = new Uint8Array(bytes.length + 11);
            out.set(bytes.subarray(0, off + el.len), 0);
            out[off + el.len] = 0x80 | (sz.val + 11);
            out.set(bytes.subarray(dataStart, infoEnd), dataStart);
            out.set(durBytes, infoEnd);
            out.set(bytes.subarray(infoEnd), infoEnd + 11);
            return new Blob([out], { type: blob.type || "video/webm" });
          }
          break;
        }
        if (sz.val < 0) break;
        off = dataStart + sz.val;
      }
    } catch {}
    return blob;
  }

  function pickBestRecorderMime() {
    if (typeof MediaRecorder === "undefined") return "";
    // Prefer native MP4 when supported so Android Gallery & iOS Photos play full duration seamlessly
    const candidates = [
      "video/mp4;codecs=avc1,mp4a.40.2",
      "video/mp4;codecs=h264,aac",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    for (const m of candidates) {
      try {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
      } catch {}
    }
    return "";
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || "");
        const idx = res.indexOf(",");
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(reader.error || new Error("Base64 conversion failed"));
      reader.readAsDataURL(blob);
    });
  }

  function triggerAnchorDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Delay ObjectURL revoke so mobile Chrome / WebView finishes streaming the full file!
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch {}
    }, 2000);
  }

  /**
   * Universal Mobile Video Save Handler:
   *   1. Capacitor Android APK -> @capacitor/filesystem / @capacitor-community/media
   *   2. Mobile Chrome / Safari -> navigator.share({ files }) native Save/Photos sheet
   *   3. Fallback -> <a download> with 2000ms delayed ObjectURL revoke
   */
  async function saveVideoToPhone(blob, rawFilename, opts = {}) {
    if (!blob) throw new Error("No video file to save");
    const mime = blob.type || "video/mp4";
    const ext = mime.includes("webm") ? "webm" : "mp4";
    const cleanBase = String(rawFilename || "Chandragiri_Family_Video")
      .replace(/\.(mp4|webm|mov)$/i, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .slice(0, 48) || "Chandragiri_Family_Video";
    const filename = `${cleanBase}.${ext}`;

    // 1. Capacitor / Native Android APK
    try {
      const Cap = window.Capacitor;
      const isNative = Cap && typeof Cap.isNativePlatform === "function" && Cap.isNativePlatform();
      if (isNative) {
        const plugins = Cap.Plugins || {};
        const b64 = await blobToBase64(blob);
        if (plugins.Filesystem && typeof plugins.Filesystem.writeFile === "function") {
          const path = `Download/ChandragiriFamily/${filename}`;
          let written = null;
          for (const dir of ["EXTERNAL_STORAGE", "DOCUMENTS", "CACHE"]) {
            try {
              written = await plugins.Filesystem.writeFile({
                path: dir === "EXTERNAL_STORAGE" ? path : `ChandragiriFamily/${filename}`,
                data: b64,
                directory: dir,
                recursive: true,
              });
              if (written) break;
            } catch {}
          }
          if (written && plugins.Media && typeof plugins.Media.saveVideo === "function" && written.uri) {
            try { await plugins.Media.saveVideo({ path: written.uri }); } catch {}
          }
          if (written) {
            showSaveToast("✅ Full Video Saved to Downloads/Gallery!");
            return { ok: true, method: "capacitor-filesystem", filename };
          }
        }
      }
    } catch (err) {
      console.warn("[CF_VIDEO_SAVE] Capacitor save fallback:", err);
    }

    // 2. Mobile Chrome / Safari native Share / Save to Photos / Files sheet
    if (isMobileDevice() && !opts.skipShareSheet && typeof navigator.share === "function") {
      try {
        const file = new File([blob], filename, { type: mime });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Chandragiri Family Video",
            text: "Full-length Chandragiri Family video",
          });
          showSaveToast("✅ Full Video Saved / Shared!");
          return { ok: true, method: "web-share", filename };
        }
      } catch (err) {
        // If user closed share sheet intentionally, don't force an extra duplicate download
        if (err && err.name === "AbortError") {
          return { ok: false, cancelled: true, method: "web-share-cancelled", filename };
        }
        console.warn("[CF_VIDEO_SAVE] navigator.share fallback:", err);
      }
    }

    // 3. Universal browser download fallback (2s delayed revoke for full WebView write!)
    triggerAnchorDownload(blob, filename);
    if (!opts.silent) showSaveToast(`✅ Downloading Full Video (${filename})`);
    return { ok: true, method: "anchor-download", filename };
  }

  window.CF_VIDEO_SAVE = {
    acquireWakeLock,
    fixWebmDuration,
    pickBestRecorderMime,
    saveVideoToPhone,
    showSaveToast,
  };
})();
