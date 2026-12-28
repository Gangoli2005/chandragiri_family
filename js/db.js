/**
 * Chandragiri Family (చంద్రగిరి కుటుంబం) — Storage Layer (IndexedDB)
 *
 * Works offline right in the browser with generous storage capacity for real photos & videos.
 * Also supports full JSON backup export/import so families can share albums via WhatsApp / Drive.
 *
 * Optional Cloud Sync:
 * To share uploads live across different phones & cities, configure a free Firebase or Supabase
 * backend and wire its upload/list/delete calls behind the window.CF_DB interface below.
 */
(function () {
  const DB_NAME = "chandragiri_family_album_v1";
  const DB_VERSION = 1;
  const MEDIA_STORE = "media";
  const META_STORE = "meta";

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE)) {
          const store = db.createObjectStore(MEDIA_STORE, { keyPath: "id" });
          store.createIndex("familyId", "familyId", { unique: false });
          store.createIndex("createdAt", "createdAt", { unique: false });
        }
        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE, { keyPath: "key" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  function generateId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return "cf_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
  }

  function txPromise(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async function addMedia(record) {
    const db = await openDB();
    const item = {
      id: record.id || generateId(),
      familyId: record.familyId,
      type: record.type, // "image" | "video"
      mimeType: record.mimeType || (record.type === "video" ? "video/mp4" : "image/jpeg"),
      fileName: record.fileName || "memory",
      caption: (record.caption || "").trim(),
      uploader: (record.uploader || "").trim(),
      eventTag: record.eventTag || "everyday",
      date: record.date || new Date().toISOString().slice(0, 10),
      isAI: Boolean(record.isAI),
      aiNote: record.aiNote || "",
      likes: Number(record.likes || 0),
      likedByMe: Boolean(record.likedByMe),
      comments: Array.isArray(record.comments) ? record.comments : [],
      sizeBytes: record.blob ? record.blob.size : Number(record.sizeBytes || 0),
      blob: record.blob,
      thumbBlob: record.thumbBlob || null,
      createdAt: record.createdAt || Date.now(),
    };
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    tx.objectStore(MEDIA_STORE).put(item);
    await txPromise(tx);
    return item;
  }

  async function getAllMedia() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, "readonly");
      const req = tx.objectStore(MEDIA_STORE).getAll();
      req.onsuccess = () => {
        const rows = req.result || [];
        rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function getMediaById(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, "readonly");
      const req = tx.objectStore(MEDIA_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function updateMedia(id, patch) {
    const existing = await getMediaById(id);
    if (!existing) return null;
    const updated = Object.assign({}, existing, patch);
    const db = await openDB();
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    tx.objectStore(MEDIA_STORE).put(updated);
    await txPromise(tx);
    return updated;
  }

  async function deleteMedia(id) {
    const db = await openDB();
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    tx.objectStore(MEDIA_STORE).delete(id);
    await txPromise(tx);
  }

  async function getMeta(key, fallback = null) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(META_STORE, "readonly");
      const req = tx.objectStore(META_STORE).get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : fallback);
      req.onerror = () => reject(req.error);
    });
  }

  async function setMeta(key, value) {
    const db = await openDB();
    const tx = db.transaction(META_STORE, "readwrite");
    tx.objectStore(META_STORE).put({ key, value });
    await txPromise(tx);
  }

  async function getCovers() {
    return (await getMeta("familyCovers", {})) || {};
  }

  async function setCover(familyId, mediaId) {
    const covers = await getCovers();
    covers[familyId] = mediaId;
    await setMeta("familyCovers", covers);
    return covers;
  }

  async function getStorageStats() {
    const items = await getAllMedia();
    let totalBytes = 0;
    let photos = 0;
    let videos = 0;
    let aiCount = 0;
    items.forEach((item) => {
      totalBytes += item.sizeBytes || (item.blob ? item.blob.size : 0);
      if (item.type === "video") videos += 1;
      else photos += 1;
      if (item.isAI) aiCount += 1;
    });
    let quotaInfo = null;
    if (navigator.storage && navigator.storage.estimate) {
      try {
        quotaInfo = await navigator.storage.estimate();
      } catch {
        quotaInfo = null;
      }
    }
    return {
      totalItems: items.length,
      photos,
      videos,
      aiCount,
      totalBytes,
      quotaInfo,
    };
  }

  /**
   * Generate a lightweight thumbnail blob for images so the gallery scrolls smoothly.
   */
  async function createImageThumbnail(fileOrBlob, maxDim = 640) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(fileOrBlob);
      const img = new Image();
      img.onload = () => {
        try {
          const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * ratio));
          const h = Math.max(1, Math.round(img.height * ratio));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(
            (thumb) => {
              URL.revokeObjectURL(url);
              resolve(thumb || null);
            },
            "image/jpeg",
            0.8
          );
        } catch {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function dataUrlToBlob(dataUrl) {
    const res = await fetch(dataUrl);
    return res.blob();
  }

  async function exportBackup({ includeVideos = false } = {}) {
    const items = await getAllMedia();
    const covers = await getCovers();
    const exported = [];
    let skippedVideos = 0;

    for (const item of items) {
      if (item.type === "video" && !includeVideos) {
        skippedVideos += 1;
        continue;
      }
      const dataUrl = item.blob ? await blobToDataUrl(item.blob) : null;
      exported.push({
        id: item.id,
        familyId: item.familyId,
        type: item.type,
        mimeType: item.mimeType,
        fileName: item.fileName,
        caption: item.caption,
        uploader: item.uploader,
        eventTag: item.eventTag,
        date: item.date,
        isAI: item.isAI,
        aiNote: item.aiNote,
        likes: item.likes,
        comments: item.comments,
        createdAt: item.createdAt,
        dataUrl,
      });
    }

    return {
      payload: {
        app: "chandragiri-family-album",
        version: 1,
        exportedAt: new Date().toISOString(),
        covers,
        items: exported,
      },
      skippedVideos,
      exportedCount: exported.length,
    };
  }

  async function importBackup(payload, { merge = true } = {}) {
    if (!payload || payload.app !== "chandragiri-family-album" || !Array.isArray(payload.items)) {
      throw new Error("Invalid Chandragiri Family backup file.");
    }
    const db = await openDB();
    if (!merge) {
      const clearTx = db.transaction(MEDIA_STORE, "readwrite");
      clearTx.objectStore(MEDIA_STORE).clear();
      await txPromise(clearTx);
    }
    let importedCount = 0;
    for (const raw of payload.items) {
      if (!raw.dataUrl || !raw.familyId) continue;
      const blob = await dataUrlToBlob(raw.dataUrl);
      const thumbBlob = raw.type === "image" ? await createImageThumbnail(blob) : null;
      await addMedia({
        id: raw.id || generateId(),
        familyId: raw.familyId,
        type: raw.type || "image",
        mimeType: raw.mimeType || blob.type,
        fileName: raw.fileName || "memory",
        caption: raw.caption || "",
        uploader: raw.uploader || "",
        eventTag: raw.eventTag || "everyday",
        date: raw.date || new Date().toISOString().slice(0, 10),
        isAI: Boolean(raw.isAI),
        aiNote: raw.aiNote || "",
        likes: Number(raw.likes || 0),
        comments: Array.isArray(raw.comments) ? raw.comments : [],
        createdAt: raw.createdAt || Date.now(),
        blob,
        thumbBlob,
      });
      importedCount += 1;
    }
    if (payload.covers && typeof payload.covers === "object") {
      const existingCovers = merge ? await getCovers() : {};
      await setMeta("familyCovers", Object.assign({}, existingCovers, payload.covers));
    }
    return importedCount;
  }

  function formatBytes(bytes) {
    if (!bytes) return "0 KB";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }

  window.CF_DB = {
    openDB,
    addMedia,
    getAllMedia,
    getMediaById,
    updateMedia,
    deleteMedia,
    getCovers,
    setCover,
    getMeta,
    setMeta,
    getStorageStats,
    createImageThumbnail,
    exportBackup,
    importBackup,
    formatBytes,
    blobToDataUrl,
  };
})();
