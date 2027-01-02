/**
 * Chandragiri Family — Full-Length Videos Hub (Synced Real-Time with Reels!)
 * - Shares Supabase `family_meta` (`cf_reels_v1`) + Realtime Broadcast & postgres_changes
 * - Shows every camera reel, template-created reel & direct video upload with real full duration
 * - Theater player with Play/Pause, seekable scrubber, Mute, Playback Speed, Fullscreen,
 *   Direct Full-File Download (CF_VIDEO_SAVE), WhatsApp Share & Delete
 */
(function () {
  "use strict";

  const META_KEY = "cf_reels_v1";
  const LOCAL_KEY = "cf_reels_cache_v1";
  const LIKED_KEY = "cf_reels_liked_v1";

  const $ = (id) => document.getElementById(id);

  const state = {
    allItems: [],
    likedIds: new Set(),
    cat: "all",
    search: "",
    activeVideo: null,
    sb: null,
    rtChannel: null,
  };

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
    if (state.sb) return state.sb;
    const cfg = getCfg();
    if (!cfg.url || !cfg.key || !window.supabase || typeof window.supabase.createClient !== "function") return null;
    state.sb = window.supabase.createClient(cfg.url, cfg.key);
    return state.sb;
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function fmtDur(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function fmtDate(ts) {
    if (!ts) return "Family Video";
    try {
      return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    } catch {
      return "Family Video";
    }
  }

  function extractInstaCode(url) {
    const m = String(url || "").match(/instagram\.com\/(?:reel|reels|p)\/([a-zA-Z0-9_-]+)/i);
    return m ? m[1] : "";
  }

  function getStoredDurationSec(r) {
    if (Number(r.durationSec) > 0) return Number(r.durationSec);
    const t = r.template || {};
    if (Number(t.trimEnd) > Number(t.trimStart || 0)) return Number(t.trimEnd) - Number(t.trimStart || 0);
    if (Array.isArray(t.slots) && t.slots.length) {
      return t.slots.reduce((sum, v) => sum + (Number(v) || 0), 0);
    }
    return 0;
  }

  function classifyVideo(r) {
    const text = `${r.caption || ""} ${r.filterName || ""} ${(r.template && r.template.name) || ""}`.toLowerCase();
    const isCeleb = /birthday|anniversary|wedding|festival|sankranti|ugadi|diwali|dussehra|ceremony|celebrat|పుట్టినరోజు|పెళ్లి|పండుగ/.test(text);
    const isReel = /^cam_|^tpl_|reel/i.test(String(r.id || "")) || Boolean(r.filterName && r.filterName !== "Direct Upload");
    return { isCeleb, isReel, isUploaded: !isReel };
  }

  function loadLocal() {
    try {
      const liked = JSON.parse(localStorage.getItem(LIKED_KEY) || "[]");
      if (Array.isArray(liked)) state.likedIds = new Set(liked);
    } catch {}
    try {
      const cached = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
      if (Array.isArray(cached)) state.allItems = cached;
    } catch {}
  }

  function saveLocal() {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(state.allItems.slice(0, 80)));
      localStorage.setItem(LIKED_KEY, JSON.stringify([...state.likedIds]));
    } catch {}
  }

  function setSyncPill(text, isErr) {
    const el = $("vidSyncPill");
    if (!el) return;
    el.textContent = text;
    el.style.color = isErr ? "#fecaca" : "#fde68a";
  }

  async function pullFromCloud() {
    const sb = getSupabase();
    if (!sb) {
      setSyncPill("⚠️ Offline Mode", true);
      return;
    }
    try {
      setSyncPill("🔄 Syncing…");
      const { data, error } = await sb.from(getCfg().metaTable).select("value").eq("key", META_KEY).maybeSingle();
      if (error) throw error;
      const rows = data && Array.isArray(data.value) ? data.value : [];
      state.allItems = rows
        .filter((r) => {
          if (!r || !r.id) return false;
          if (r.kind === "video") return /^https:\/\//i.test(String(r.videoUrl || ""));
          return true;
        })
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      saveLocal();
      render();
      setSyncPill("🟢 Live Cloud Synced");
    } catch (err) {
      console.warn("[Videos] pullFromCloud failed:", err);
      setSyncPill("⚠️ Sync Error", true);
    }
  }

  function connectRealtime() {
    const sb = getSupabase();
    if (!sb || state.rtChannel) return;
    const ch = sb.channel("cf-reels-live-v1", { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "reels_updated" }, () => { pullFromCloud(); });
    ch.on(
      "postgres_changes",
      { event: "*", schema: "public", table: getCfg().metaTable, filter: `key=eq.${META_KEY}` },
      () => { pullFromCloud(); }
    );
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") setSyncPill("🟢 Live Cloud Synced");
    });
    state.rtChannel = ch;
  }

  async function pushToCloud(deletedIds = []) {
    const sb = getSupabase();
    if (!sb) throw new Error("Cloud database isn't connected right now");
    let merged;
    if (window.CF_VIDEO_SAVE && window.CF_VIDEO_SAVE.mergeAndSaveCloudReels) {
      merged = await window.CF_VIDEO_SAVE.mergeAndSaveCloudReels(sb, META_KEY, state.allItems, deletedIds);
    } else {
      const clean = state.allItems
        .filter((r) => r && r.id && !String(r.id).startsWith("tpl-") && !(r.kind === "video" && !/^https:\/\//i.test(String(r.videoUrl || ""))))
        .slice(0, 80);
      const up = await sb.from(getCfg().metaTable).upsert({ key: META_KEY, value: clean }, { onConflict: "key" });
      if (up.error) throw up.error;
      merged = clean;
    }
    state.allItems = merged;
    saveLocal();
    if (state.rtChannel) {
      try { state.rtChannel.send({ type: "broadcast", event: "reels_updated", payload: { ts: Date.now() } }); } catch {}
    }
    setSyncPill("🟢 Live Cloud Synced");
  }

  function getPlayableVideos() {
    return state.allItems.filter((r) => r && r.kind === "video" && r.videoUrl && r.showInVideos !== false);
  }

  function getInstaVideos() {
    return state.allItems.filter((r) => r && r.kind === "instagram" && extractInstaCode(r.instaUrl || r.videoUrl));
  }

  function render() {
    const nativeVids = getPlayableVideos();
    const instaVids = getInstaVideos();
    const reelsCount = nativeVids.filter((r) => classifyVideo(r).isReel).length;
    const upCount = nativeVids.filter((r) => classifyVideo(r).isUploaded).length;
    const celCount = nativeVids.filter((r) => classifyVideo(r).isCeleb).length;

    if ($("vcAll")) $("vcAll").textContent = nativeVids.length;
    if ($("vcReels")) $("vcReels").textContent = reelsCount;
    if ($("vcUp")) $("vcUp").textContent = upCount;
    if ($("vcCel")) $("vcCel").textContent = celCount;
    if ($("vcInsta")) $("vcInsta").textContent = instaVids.length;
    if ($("vidInstaTab")) $("vidInstaTab").hidden = instaVids.length === 0;

    const q = state.search.trim().toLowerCase();
    let list = state.cat === "instagram" ? instaVids : nativeVids;
    if (state.cat === "reels") list = list.filter((r) => classifyVideo(r).isReel);
    else if (state.cat === "uploaded") list = list.filter((r) => classifyVideo(r).isUploaded);
    else if (state.cat === "celebration") list = list.filter((r) => classifyVideo(r).isCeleb);

    if (q) {
      list = list.filter((r) => {
        const hay = `${r.caption || ""} ${r.creatorName || ""} ${r.filterName || ""} ${(r.template && r.template.name) || ""}`.toLowerCase();
        return hay.includes(q);
      });
    }

    const grid = $("vidGrid");
    if (!grid) return;

    if (!list.length) {
      grid.innerHTML = `
        <div class="vid-empty">
          <div style="font-size:2.4rem;">🎬</div>
          <h3>No videos here yet</h3>
          <p>Create a reel on the Reels page or tap <strong>＋ Upload Video</strong> above — every video appears here automatically in full length!</p>
        </div>`;
      return;
    }

    grid.innerHTML = list.map((r) => {
      const dur = getStoredDurationSec(r);
      const cls = classifyVideo(r);
      const tag = r.kind === "instagram" ? "Instagram" : cls.isCeleb ? "Celebration" : cls.isReel ? "Reel" : "Uploaded";
      const initials = String(r.creatorName || "F").trim().charAt(0).toUpperCase();
      const liked = state.likedIds.has(r.id);
      return `
        <article class="vid-card" data-vid-id="${esc(r.id)}">
          <div class="vid-thumb" data-open-theater="${esc(r.id)}">
            ${r.kind === "instagram"
              ? `<img src="${esc(r.cover || "assets/hero-banner.jpg")}" alt="" loading="lazy" />`
              : `<video src="${esc(r.videoUrl)}#t=0.2" preload="metadata" muted playsinline crossorigin="anonymous" data-dur-probe="${esc(r.id)}"></video>`}
            <div class="vid-play-overlay"><span class="vid-play-circle" aria-hidden="true">▶</span></div>
            <span class="vid-tag-pill">${tag}</span>
            <span class="vid-dur-pill" data-dur-badge="${esc(r.id)}">${dur > 0 ? fmtDur(dur) : "Full HD"}</span>
          </div>
          <div class="vid-card-body">
            <h3 class="vid-title" data-open-theater="${esc(r.id)}">${esc(r.caption || (r.template && r.template.name) || "Chandragiri Family Video")}</h3>
            <div class="vid-meta-row">
              <span class="vid-avatar" aria-hidden="true">${esc(initials)}</span>
              <div class="vid-meta-copy">
                <strong>${esc(r.creatorName || "Family Member")}</strong>
                <small>${fmtDate(r.createdAt)} • ${liked ? "❤️" : "🤍"} ${Number(r.likes || 0)}</small>
              </div>
            </div>
            <div class="vid-card-actions">
              <button type="button" class="vid-mini-btn vid-mini-btn--play" data-open-theater="${esc(r.id)}">▶️ Watch Full</button>
              ${r.kind === "video" && r.videoUrl
                ? `<button type="button" class="vid-mini-btn" data-save-vid="${esc(r.id)}">⬇️ Save</button>`
                : ""}
              <button type="button" class="vid-mini-btn" data-share-vid="${esc(r.id)}">📤 Share</button>
              <button type="button" class="vid-mini-btn vid-mini-btn--del" data-del-vid="${esc(r.id)}" aria-label="Delete video" title="Delete video">🗑️</button>
            </div>
          </div>
        </article>`;
    }).join("");

    // Auto-populate exact container duration from video metadata for older reels missing durationSec!
    grid.querySelectorAll("video[data-dur-probe]").forEach((v) => {
      const id = v.dataset.durProbe;
      v.addEventListener("loadedmetadata", () => {
        if (Number.isFinite(v.duration) && v.duration > 0) {
          const badge = grid.querySelector(`[data-dur-badge="${CSS.escape(id)}"]`);
          if (badge) badge.textContent = fmtDur(v.duration);
        }
      }, { once: true });
    });
  }

  /* ==================== Full-Length Theater Video Player ==================== */
  function openTheater(id) {
    const item = state.allItems.find((r) => r.id === id);
    if (!item) return;
    state.activeVideo = item;
    $("vtTitle").textContent = item.caption || (item.template && item.template.name) || "Chandragiri Family Video";
    $("vtSub").textContent = `${item.creatorName || "Family Member"} • ${fmtDate(item.createdAt)}`;
    $("vtLikeCount").textContent = Number(item.likes || 0);
    $("vtLikeBtn").classList.toggle("is-liked", state.likedIds.has(item.id));
    const tplBtn = $("vtUseTemplateBtn");
    const tplId = item.templateId || (item.template && item.template.templateId) || "";
    const tplName = item.templateName || (item.template && item.template.name) || "";
    if (tplBtn) {
      if (tplId) {
        tplBtn.textContent = tplName ? `🎬 Use Template • ${tplName}` : "🎬 Use Template";
        tplBtn.hidden = false;
      } else {
        tplBtn.hidden = true;
      }
    }

    const vid = $("vtVideo");
    const ifr = $("vtIframe");
    const bar = $("vtPlayerBar");
    const dlBtn = $("vtDownloadBtn");

    if (item.kind === "instagram") {
      const code = extractInstaCode(item.instaUrl || item.videoUrl);
      vid.pause();
      vid.hidden = true;
      ifr.src = `https://www.instagram.com/reel/${encodeURIComponent(code)}/embed/`;
      ifr.hidden = false;
      bar.hidden = true;
      dlBtn.hidden = true;
    } else {
      ifr.src = "";
      ifr.hidden = true;
      vid.hidden = false;
      bar.hidden = false;
      dlBtn.hidden = false;
      vid.src = item.videoUrl;
      vid.playbackRate = Number($("vtSpeedSelect").value) || 1;
      vid.muted = false;
      $("vtMuteBtn").textContent = "🔊";
      $("vtCurTime").textContent = "00:00";
      $("vtTotTime").textContent = getStoredDurationSec(item) ? fmtDur(getStoredDurationSec(item)) : "00:00";
      $("vtScrubber").value = 0;
      vid.play().then(() => { $("vtPlayBtn").textContent = "⏸"; }).catch(() => { $("vtPlayBtn").textContent = "▶️"; });
    }
    $("vidTheaterModal").hidden = false;
  }

  function closeTheater() {
    const vid = $("vtVideo");
    const ifr = $("vtIframe");
    if (vid) { try { vid.pause(); vid.removeAttribute("src"); vid.load(); } catch {} }
    if (ifr) ifr.src = "";
    state.activeVideo = null;
    $("vidTheaterModal").hidden = true;
  }

  async function downloadFullVideo(item) {
    if (!item || !item.videoUrl) return;
    if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast("⏳ Preparing full video download…");
    try {
      const res = await fetch(item.videoUrl, { mode: "cors" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const ext = (blob.type && blob.type.includes("webm")) || /\.webm(\?|$)/i.test(item.videoUrl) ? "webm" : "mp4";
      const safe = String(item.creatorName || "chandragiri").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24) || "family";
      const fname = `chandragiri-video-${safe}.${ext}`;
      if (window.CF_VIDEO_SAVE) {
        await window.CF_VIDEO_SAVE.saveVideoToPhone(blob, fname);
      } else {
        const u = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = u; a.download = fname;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 2000);
      }
    } catch {
      window.open(item.videoUrl, "_blank", "noopener");
    }
  }

  function shareToWhatsApp(item) {
    if (!item) return;
    const text = `🎬 ${item.caption || "Chandragiri Family Video"}\nBy ${item.creatorName || "Family"}\n${item.videoUrl || location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  async function deleteVideo(id) {
    const item = state.allItems.find((r) => r.id === id);
    if (!item) return;
    if (!confirm(`Delete "${item.caption || "this video"}" from Videos & Reels?`)) return;
    const prev = state.allItems.slice();
    state.allItems = state.allItems.filter((r) => r.id !== id);
    try {
      await pushToCloud([id]);
    } catch (err) {
      state.allItems = prev;
      if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast(`⚠️ Delete failed: ${err.message || "Cloud error"}`, true);
      return;
    }
    // Best-effort cleanup of Supabase Storage object
    try {
      const sb = getSupabase();
      const bucket = getCfg().bucket;
      const marker = `/storage/v1/object/public/${bucket}/`;
      const idx = String(item.videoUrl || "").indexOf(marker);
      if (sb && idx >= 0) {
        const objPath = decodeURIComponent(item.videoUrl.slice(idx + marker.length).split("?")[0]);
        await sb.storage.from(bucket).remove([objPath]);
      }
    } catch {}
    if (state.activeVideo && state.activeVideo.id === id) closeTheater();
    render();
  }

  function probeFileDuration(file) {
    return new Promise((resolve) => {
      const u = URL.createObjectURL(file);
      const v = document.createElement("video");
      v.preload = "metadata";
      let done = false;
      const fin = (val) => {
        if (done) return;
        done = true;
        URL.revokeObjectURL(u);
        resolve(val);
      };
      v.onloadedmetadata = () => fin(Number.isFinite(v.duration) ? Math.round(v.duration) : 0);
      v.onerror = () => fin(0);
      v.src = u;
      setTimeout(() => fin(0), 2500);
    });
  }

  async function handleUpload(e) {
    e.preventDefault();
    const file = $("vidFileInput").files && $("vidFileInput").files[0];
    const creatorName = ($("vidCreatorInput").value || "").trim() || "Family Member";
    const caption = ($("vidCaptionInput").value || "").trim() || "Family Video";
    const st = $("vidUploadStatus");
    const btn = $("vidUploadSubmitBtn");
    if (!file) return;

    const sb = getSupabase();
    if (!sb) {
      st.textContent = "⚠️ Cloud storage isn't connected right now.";
      st.hidden = false;
      return;
    }

    const track = $("vidUploadTrack");
    const fill = $("vidUploadFill");
    btn.disabled = true;
    if (track) track.hidden = false;
    if (fill) fill.style.width = "0%";
    st.textContent = "⏳ Uploading full video to cloud… 0%";
    st.hidden = false;
    try {
      const durSec = await probeFileDuration(file);
      let videoUrl = "";
      if (window.CF_VIDEO_SAVE && window.CF_VIDEO_SAVE.uploadVideoWithProgress) {
        const up = await window.CF_VIDEO_SAVE.uploadVideoWithProgress(file, creatorName, (pct) => {
          if (fill) fill.style.width = `${pct}%`;
          st.textContent = `⏳ Uploading to cloud… ${pct}%`;
        });
        videoUrl = up.publicUrl;
      } else {
        const safeName = creatorName.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 24) || "family";
        const ext = (file.name || "").split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
        const path = `reels/${Date.now()}_${safeName}.${ext}`;
        const { error } = await sb.storage.from(getCfg().bucket).upload(path, file, {
          contentType: file.type || "video/mp4",
          upsert: false,
        });
        if (error) throw error;
        const { data } = sb.storage.from(getCfg().bucket).getPublicUrl(path);
        videoUrl = (data && data.publicUrl) || "";
      }
      if (!/^https:\/\//i.test(videoUrl)) throw new Error("Cloud did not return a permanent https:// URL");

      try { localStorage.setItem("cf_caller_name", creatorName); } catch {}
      const newEntry = {
        id: `vid_${Date.now()}`,
        kind: "video",
        videoUrl,
        creatorName,
        caption,
        filterName: "Direct Upload",
        sourceType: "upload",
        durationSec: durSec,
        likes: 0,
        comments: [],
        createdAt: Date.now(),
      };
      state.allItems.unshift(newEntry);
      await pushToCloud();
      render();
      $("vidUploadForm").reset();
      $("vidUploadModal").hidden = true;
      st.hidden = true;
      if (track) track.hidden = true;
      if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast("✅ Video uploaded & synced to Mobile + Web!");

      fetch("/api/notify-family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "event",
          authorName: creatorName,
          title: `▶️ ${creatorName} uploaded a new Family Video!`,
          message: caption,
          url: "/videos.html?mode=app",
        }),
      }).catch(() => {});
    } catch (err) {
      st.textContent = `⚠️ Upload failed: ${err.message || "Try again"}`;
      if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast(`⚠️ ${err.message || "Upload failed"}`, true);
    } finally {
      btn.disabled = false;
    }
  }

  function bindEvents() {
    loadLocal();
    render();
    pullFromCloud().then(connectRealtime);
    window.addEventListener("load", () => { pullFromCloud(); connectRealtime(); });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") pullFromCloud();
    });
    // Safety net polling so Mobile <-> Web always sync within seconds even if WS drops on cellular
    setInterval(() => {
      if (document.visibilityState === "visible") pullFromCloud();
    }, 15000);

    $("vidRefreshBtn")?.addEventListener("click", () => { pullFromCloud(); });
    $("vidSearchInput")?.addEventListener("input", (e) => { state.search = e.target.value || ""; render(); });
    $("vidFilterBar")?.addEventListener("click", (e) => {
      const p = e.target.closest("[data-vid-cat]");
      if (!p) return;
      state.cat = p.dataset.vidCat;
      document.querySelectorAll("[data-vid-cat]").forEach((b) => b.classList.toggle("active", b === p));
      render();
    });

    $("vidGrid")?.addEventListener("click", (e) => {
      const open = e.target.closest("[data-open-theater]");
      if (open) { openTheater(open.dataset.openTheater); return; }
      const save = e.target.closest("[data-save-vid]");
      if (save) {
        const it = state.allItems.find((r) => r.id === save.dataset.saveVid);
        if (it) downloadFullVideo(it);
        return;
      }
      const sh = e.target.closest("[data-share-vid]");
      if (sh) {
        const it = state.allItems.find((r) => r.id === sh.dataset.shareVid);
        if (it) shareToWhatsApp(it);
        return;
      }
      const del = e.target.closest("[data-del-vid]");
      if (del) deleteVideo(del.dataset.delVid);
    });

    // Theater Video Player Controls
    const vid = $("vtVideo");
    const scrub = $("vtScrubber");
    $("vtCloseBtn")?.addEventListener("click", closeTheater);
    $("vidTheaterBackdrop")?.addEventListener("click", closeTheater);
    $("vtPlayBtn")?.addEventListener("click", () => {
      if (vid.paused) vid.play().catch(() => {});
      else vid.pause();
    });
    vid?.addEventListener("play", () => { $("vtPlayBtn").textContent = "⏸"; });
    vid?.addEventListener("pause", () => { $("vtPlayBtn").textContent = "▶️"; });
    vid?.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(vid.duration) && vid.duration > 0) {
        scrub.max = vid.duration;
        $("vtTotTime").textContent = fmtDur(vid.duration);
      }
    });
    vid?.addEventListener("timeupdate", () => {
      if (!scrub._dragging) {
        scrub.value = vid.currentTime || 0;
        $("vtCurTime").textContent = fmtDur(vid.currentTime || 0);
      }
    });
    scrub?.addEventListener("input", () => {
      scrub._dragging = true;
      $("vtCurTime").textContent = fmtDur(scrub.value);
    });
    scrub?.addEventListener("change", () => {
      scrub._dragging = false;
      try { vid.currentTime = Number(scrub.value) || 0; } catch {}
    });
    $("vtMuteBtn")?.addEventListener("click", () => {
      vid.muted = !vid.muted;
      $("vtMuteBtn").textContent = vid.muted ? "🔇" : "🔊";
    });
    $("vtSpeedSelect")?.addEventListener("change", (e) => {
      vid.playbackRate = Number(e.target.value) || 1;
    });
    $("vtFullBtn")?.addEventListener("click", () => {
      const stage = $("vtStage");
      if (vid.requestFullscreen) vid.requestFullscreen().catch(() => {});
      else if (vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
      else if (stage && stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    });
    $("vtLikeBtn")?.addEventListener("click", async () => {
      const it = state.activeVideo;
      if (!it) return;
      if (state.likedIds.has(it.id)) {
        state.likedIds.delete(it.id);
        it.likes = Math.max(0, Number(it.likes || 0) - 1);
      } else {
        state.likedIds.add(it.id);
        it.likes = Number(it.likes || 0) + 1;
      }
      $("vtLikeCount").textContent = Number(it.likes || 0);
      saveLocal();
      render();
      await pushToCloud();
    });
    $("vtUseTemplateBtn")?.addEventListener("click", () => {
      const it = state.activeVideo;
      if (!it) return;
      const tplId = it.templateId || (it.template && it.template.templateId) || "";
      if (!tplId) return;
      const isApp = document.documentElement.classList.contains("is-installed-app");
      const base = isApp ? "reels.html?mode=app&" : "reels.html?";
      location.href = `${base}remixTpl=${encodeURIComponent(tplId)}&remixReel=${encodeURIComponent(it.id)}`;
    });
    $("vtDownloadBtn")?.addEventListener("click", () => downloadFullVideo(state.activeVideo));
    $("vtShareBtn")?.addEventListener("click", () => shareToWhatsApp(state.activeVideo));
    $("vtDeleteBtn")?.addEventListener("click", () => { if (state.activeVideo) deleteVideo(state.activeVideo.id); });

    // Upload Modal
    $("vidOpenUploadBtn")?.addEventListener("click", () => {
      const saved = localStorage.getItem("cf_caller_name") || "";
      if (saved && !$("vidCreatorInput").value) $("vidCreatorInput").value = saved;
      $("vidUploadModal").hidden = false;
    });
    $("vidUploadCloseBtn")?.addEventListener("click", () => { $("vidUploadModal").hidden = true; });
    $("vidUploadBackdrop")?.addEventListener("click", () => { $("vidUploadModal").hidden = true; });
    $("vidUploadForm")?.addEventListener("submit", handleUpload);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindEvents);
  else bindEvents();
})();
