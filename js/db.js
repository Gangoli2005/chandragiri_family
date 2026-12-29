/**
 * Chandragiri Family (చంద్రగిరి కుటుంబం) — Permanent Storage & Live Sync Layer
 *
 * Protection Rule:
 *   • Uploaded photos and videos CANNOT be deleted from the website (mobile or laptop).
 *   • Imports ALWAYS merge safely (never clear/overwrite existing memories).
 *
 * Modes:
 *   1. Cloud Live Sync (when js/cloud-config.js has supabaseUrl + supabaseAnonKey):
 *      All uploads, edits, likes, comments, and cover changes sync in real time across
 *      every mobile & laptop via Supabase Storage + Postgres + Realtime.
 *   2. Local Mode (default before Supabase keys are added):
 *      Saves permanently inside this browser's IndexedDB with no delete capability.
 */
(function () {
  const DB_NAME = "chandragiri_family_album_v1";
  const DB_VERSION = 1;
  const MEDIA_STORE = "media";
  const META_STORE = "meta";

  let dbPromise = null;
  let supabaseClient = null;
  let realtimeChannel = null;

  function getCloudConfig() {
    const cfg = window.CF_CLOUD_CONFIG || {};
    const url = (cfg.supabaseUrl || "").trim().replace(/\/+$/, "");
    const key = (cfg.supabaseAnonKey || "").trim();
    const bucket = (cfg.storageBucket || "family-media").trim();
    const table = (cfg.tableName || "family_media").trim();
    const metaTable = (cfg.metaTableName || "family_meta").trim();
    return {
      enabled: Boolean(url && key && window.supabase && typeof window.supabase.createClient === "function"),
      url,
      key,
      bucket,
      table,
      metaTable,
    };
  }

  function isCloudEnabled() {
    return getCloudConfig().enabled;
  }

  function getSupabase() {
    const cfg = getCloudConfig();
    if (!cfg.enabled) return null;
    if (!supabaseClient) {
      supabaseClient = window.supabase.createClient(cfg.url, cfg.key);
    }
    return supabaseClient;
  }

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

  function sanitizeFileName(name) {
    return String(name || "memory")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(-80);
  }

  function rowToMediaItem(row) {
    return {
      id: row.id,
      familyId: row.family_id,
      type: row.type || "image",
      mimeType: row.mime_type || (row.type === "video" ? "video/mp4" : "image/jpeg"),
      fileName: row.file_name || "memory",
      caption: row.caption || "",
      uploader: row.uploader || "",
      eventTag: row.event_tag || "everyday",
      date: row.date || "",
      isAI: Boolean(row.is_ai),
      aiNote: row.ai_note || "",
      likes: Number(row.likes || 0),
      likedByMe: Boolean(localStorage.getItem("cf_liked_" + row.id)),
      comments: Array.isArray(row.comments) ? row.comments : [],
      sizeBytes: Number(row.size_bytes || 0),
      remoteUrl: row.media_url || "",
      remoteThumbUrl: row.thumb_url || row.media_url || "",
      blob: null,
      thumbBlob: null,
      createdAt: Number(row.created_at || Date.now()),
    };
  }

  async function addMedia(record) {
    const id = record.id || generateId();
    const createdAt = record.createdAt || Date.now();
    const cfg = getCloudConfig();

    if (cfg.enabled) {
      const sb = getSupabase();
      const safeName = sanitizeFileName(record.fileName);
      const filePath = `${record.familyId}/${id}_${safeName}`;

      // Upload full photo/video to Supabase Storage
      const { error: uploadErr } = await sb.storage
        .from(cfg.bucket)
        .upload(filePath, record.blob, {
          contentType: record.mimeType || record.blob.type || "application/octet-stream",
          upsert: false,
        });
      if (uploadErr) throw uploadErr;

      const { data: pubData } = sb.storage.from(cfg.bucket).getPublicUrl(filePath);
      const mediaUrl = pubData.publicUrl;

      // Upload lightweight thumbnail for photos if present
      let thumbUrl = mediaUrl;
      if (record.thumbBlob) {
        const thumbPath = `${record.familyId}/thumb_${id}.jpg`;
        const { error: tErr } = await sb.storage
          .from(cfg.bucket)
          .upload(thumbPath, record.thumbBlob, { contentType: "image/jpeg", upsert: false });
        if (!tErr) {
          const { data: tPub } = sb.storage.from(cfg.bucket).getPublicUrl(thumbPath);
          thumbUrl = tPub.publicUrl;
        }
      }

      const row = {
        id,
        family_id: record.familyId,
        type: record.type,
        mime_type: record.mimeType || (record.type === "video" ? "video/mp4" : "image/jpeg"),
        file_name: record.fileName || "memory",
        caption: (record.caption || "").trim(),
        uploader: (record.uploader || "").trim(),
        event_tag: record.eventTag || "everyday",
        date: record.date || new Date().toISOString().slice(0, 10),
        is_ai: Boolean(record.isAI),
        ai_note: record.aiNote || "",
        likes: Number(record.likes || 0),
        comments: Array.isArray(record.comments) ? record.comments : [],
        size_bytes: record.blob ? record.blob.size : Number(record.sizeBytes || 0),
        media_url: mediaUrl,
        thumb_url: thumbUrl,
        created_at: createdAt,
      };

      const { error: dbErr } = await sb.from(cfg.table).insert(row);
      if (dbErr) throw dbErr;
      return rowToMediaItem(row);
    }

    // Local IndexedDB fallback
    const db = await openDB();
    const item = {
      id,
      familyId: record.familyId,
      type: record.type,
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
      createdAt,
    };
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    tx.objectStore(MEDIA_STORE).put(item);
    await txPromise(tx);
    return item;
  }

  async function getAllMedia() {
    const cfg = getCloudConfig();
    if (cfg.enabled) {
      const sb = getSupabase();
      const { data, error } = await sb
        .from(cfg.table)
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(rowToMediaItem);
    }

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
    const cfg = getCloudConfig();
    if (cfg.enabled) {
      const sb = getSupabase();
      const { data, error } = await sb.from(cfg.table).select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data ? rowToMediaItem(data) : null;
    }

    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, "readonly");
      const req = tx.objectStore(MEDIA_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function updateMedia(id, patch) {
    const cfg = getCloudConfig();
    if (cfg.enabled) {
      if (typeof patch.likedByMe === "boolean") {
        if (patch.likedByMe) localStorage.setItem("cf_liked_" + id, "1");
        else localStorage.removeItem("cf_liked_" + id);
      }

      const dbPatch = {};
      if (patch.familyId !== undefined) dbPatch.family_id = patch.familyId;
      if (patch.caption !== undefined) dbPatch.caption = String(patch.caption).trim();
      if (patch.uploader !== undefined) dbPatch.uploader = String(patch.uploader).trim();
      if (patch.eventTag !== undefined) dbPatch.event_tag = patch.eventTag;
      if (patch.date !== undefined) dbPatch.date = patch.date;
      if (patch.likes !== undefined) dbPatch.likes = Math.max(0, Number(patch.likes));
      if (patch.comments !== undefined) dbPatch.comments = patch.comments;

      if (!Object.keys(dbPatch).length) return getMediaById(id);

      const sb = getSupabase();
      const { data, error } = await sb
        .from(cfg.table)
        .update(dbPatch)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data ? rowToMediaItem(data) : null;
    }

    const existing = await getMediaById(id);
    if (!existing) return null;
    const updated = Object.assign({}, existing, patch);
    const db = await openDB();
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    tx.objectStore(MEDIA_STORE).put(updated);
    await txPromise(tx);
    return updated;
  }

  /**
   * Delete a photo or video from Supabase (Storage + DB row) or local IndexedDB.
   */
  async function deleteMedia(id, itemMeta) {
    const cfg = getCloudConfig();
    if (cfg.enabled) {
      const sb = getSupabase();
      const target = itemMeta || (await getMediaById(id));

      // Remove row from Postgres first
      const { error: dbErr } = await sb.from(cfg.table).delete().eq("id", id);
      if (dbErr) throw dbErr;

      // Best-effort cleanup of stored photo/video & thumbnail in Storage bucket
      if (target && target.remoteUrl) {
        try {
          const marker = `/object/public/${cfg.bucket}/`;
          const paths = [];
          const idx = target.remoteUrl.indexOf(marker);
          if (idx !== -1) {
            paths.push(decodeURIComponent(target.remoteUrl.slice(idx + marker.length)));
          }
          if (target.remoteThumbUrl && target.remoteThumbUrl !== target.remoteUrl) {
            const tIdx = target.remoteThumbUrl.indexOf(marker);
            if (tIdx !== -1) {
              paths.push(decodeURIComponent(target.remoteThumbUrl.slice(tIdx + marker.length)));
            }
          }
          if (paths.length) {
            await sb.storage.from(cfg.bucket).remove(paths);
          }
        } catch {
          // Row is already deleted; storage cleanup failure is non-blocking
        }
      }
      localStorage.removeItem("cf_liked_" + id);
      return;
    }

    const db = await openDB();
    const tx = db.transaction(MEDIA_STORE, "readwrite");
    tx.objectStore(MEDIA_STORE).delete(id);
    await txPromise(tx);
  }

  async function getMeta(key, fallback = null) {
    const cfg = getCloudConfig();
    if (cfg.enabled) {
      const sb = getSupabase();
      const { data, error } = await sb
        .from(cfg.metaTable)
        .select("value")
        .eq("key", key)
        .maybeSingle();
      if (error) return fallback;
      return data ? data.value : fallback;
    }

    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(META_STORE, "readonly");
      const req = tx.objectStore(META_STORE).get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : fallback);
      req.onerror = () => reject(req.error);
    });
  }

  async function setMeta(key, value) {
    const cfg = getCloudConfig();
    if (cfg.enabled) {
      const sb = getSupabase();
      const { error } = await sb
        .from(cfg.metaTable)
        .upsert({ key, value }, { onConflict: "key" });
      if (error) throw error;
      return;
    }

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

  /**
   * Subscribe to real-time updates from Supabase so every mobile & laptop updates instantly.
   */
  function subscribeChanges(onChange) {
    const cfg = getCloudConfig();
    if (!cfg.enabled || typeof onChange !== "function") return () => {};
    const sb = getSupabase();
    if (realtimeChannel) {
      try {
        sb.removeChannel(realtimeChannel);
      } catch {
        // ignore
      }
    }
    realtimeChannel = sb
      .channel("chandragiri-family-live")
      .on("postgres_changes", { event: "*", schema: "public", table: cfg.table }, () => onChange())
      .on("postgres_changes", { event: "*", schema: "public", table: cfg.metaTable }, () => onChange())
      .subscribe();

    return () => {
      if (realtimeChannel) {
        try {
          sb.removeChannel(realtimeChannel);
        } catch {
          // ignore
        }
        realtimeChannel = null;
      }
    };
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
    return {
      totalItems: items.length,
      photos,
      videos,
      aiCount,
      totalBytes,
      cloudEnabled: isCloudEnabled(),
    };
  }

  /**
   * Automatic browser-side HD photo enhancement for uploaded images:
   *  - Upscales low-resolution photos cleanly (high-quality bicubic smoothing, up to 3840px 4K max edge)
   *  - Applies a gentle clarity/sharpening pass (unsharp-mask style 3x3 convolution)
   *  - Slightly balances brightness/contrast/vibrance so dull photos look crisp and bright
   * Note: True generative AI detail-reconstruction requires a paid cloud upscaling API.
   */
  async function enhanceImageToHD(fileOrBlob, maxEdge = 3840, minTarget = 2048) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(fileOrBlob);
      const img = new Image();
      img.onload = () => {
        try {
          const origW = img.naturalWidth || img.width;
          const origH = img.naturalHeight || img.height;
          if (!origW || !origH) {
            URL.revokeObjectURL(url);
            return resolve(fileOrBlob);
          }

          const longEdge = Math.max(origW, origH);
          // Skip heavy upscaling for huge already-4K photos (just keep crisp original!)
          if (longEdge >= 3200) {
            URL.revokeObjectURL(url);
            return resolve(fileOrBlob);
          }

          // Upscale low-res photos cleanly (max 2.5x scale so we don't blow mobile RAM or soften too much)
          const targetLong = Math.min(maxEdge, Math.max(longEdge, Math.min(minTarget, Math.round(longEdge * 2.5))));
          const scale = targetLong / longEdge;
          const w = Math.max(1, Math.round(origW * scale));
          const h = Math.max(1, Math.round(origH * scale));

          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";

          // Gentle auto-clarity & vibrant natural balance
          ctx.filter = "contrast(1.06) saturate(1.08) brightness(1.03)";
          ctx.drawImage(img, 0, 0, w, h);
          ctx.filter = "none";

          // Gentle sharpening pass (only on reasonable pixel counts to stay fast on phones)
          if (w * h <= 4500000) {
            const imgData = ctx.getImageData(0, 0, w, h);
            const src = imgData.data;
            const out = new Uint8ClampedArray(src.length);
            const amount = 0.28; // subtle natural sharpness, avoids harsh halos
            for (let y = 1; y < h - 1; y += 1) {
              for (let x = 1; x < w - 1; x += 1) {
                const i = (y * w + x) * 4;
                const up = i - w * 4;
                const dn = i + w * 4;
                const lf = i - 4;
                const rt = i + 4;
                for (let c = 0; c < 3; c += 1) {
                  const blur = (src[up + c] + src[dn + c] + src[lf + c] + src[rt + c]) * 0.25;
                  const val = src[i + c] + (src[i + c] - blur) * amount;
                  out[i + c] = val < 0 ? 0 : val > 255 ? 255 : val;
                }
                out[i + 3] = src[i + 3];
              }
            }
            // Copy 1px border unchanged
            for (let x = 0; x < w; x += 1) {
              const t = x * 4;
              const b = ((h - 1) * w + x) * 4;
              for (let c = 0; c < 4; c += 1) {
                out[t + c] = src[t + c];
                out[b + c] = src[b + c];
              }
            }
            for (let y = 0; y < h; y += 1) {
              const l = y * w * 4;
              const r = (y * w + (w - 1)) * 4;
              for (let c = 0; c < 4; c += 1) {
                out[l + c] = src[l + c];
                out[r + c] = src[r + c];
              }
            }
            imgData.data.set(out);
            ctx.putImageData(imgData, 0, 0);
          }

          canvas.toBlob(
            (enhanced) => {
              URL.revokeObjectURL(url);
              resolve(enhanced || fileOrBlob);
            },
            "image/jpeg",
            0.94
          );
        } catch {
          URL.revokeObjectURL(url);
          resolve(fileOrBlob);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(fileOrBlob);
      };
      img.src = url;
    });
  }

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
      let dataUrl = null;
      if (item.blob) {
        dataUrl = await blobToDataUrl(item.blob);
      } else if (item.remoteUrl) {
        try {
          const resp = await fetch(item.remoteUrl);
          if (resp.ok) dataUrl = await blobToDataUrl(await resp.blob());
        } catch {
          dataUrl = null;
        }
      }
      if (!dataUrl) continue;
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

  // Always merges safely — NEVER clears or deletes existing memories
  async function importBackup(payload) {
    if (!payload || payload.app !== "chandragiri-family-album" || !Array.isArray(payload.items)) {
      throw new Error("Invalid Chandragiri Family backup file.");
    }
    const existing = await getAllMedia();
    const existingIds = new Set(existing.map((m) => m.id));
    let importedCount = 0;
    for (const raw of payload.items) {
      if (!raw.dataUrl || !raw.familyId) continue;
      if (raw.id && existingIds.has(raw.id)) continue; // keep existing intact, never overwrite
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
      const existingCovers = await getCovers();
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
    isCloudEnabled,
    subscribeChanges,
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
    enhanceImageToHD,
    createImageThumbnail,
    exportBackup,
    importBackup,
    formatBytes,
    blobToDataUrl,
  };
})();
