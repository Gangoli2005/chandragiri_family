/**
 * Chandragiri Family Reels Feed — Vertical Snap Scroll + Instagram Embeds + "Use Template"
 * - Syncs all reels, likes, comments & reusable templates in Supabase `family_meta` (`cf_reels_v1`)
 * - Uploads direct family videos to Supabase Storage `family-media/reels/...`
 * - Supports pasting any public Instagram Reel URL (official embed player)
 * - Every family reel saves beat-synced slot durations + music track + style as a reusable template!
 */
(function () {
  "use strict";

  const META_KEY = "cf_reels_v1";
  const LOCAL_KEY = "cf_reels_cache_v1";
  const LIKED_KEY = "cf_reels_liked_v1";

  const BASE_STARTER = [
    {
      id: "tpl-birthday-beat",
      kind: "template-card",
      creatorName: "Chandragiri Family",
      caption: "🎂 Grand Birthday Beat Template! Tap Use Template to drop in 4 photos & make your reel in 10 seconds!",
      cover: "assets/hero-banner.jpg",
      likes: 12,
      comments: [{ author: "Gangoli", text: "Loved using this for birthdays! 🥳" }],
      createdAt: Date.now() - 86400000 * 3,
      template: {
        name: "Birthday Beat Sync",
        creatorName: "Chandragiri Family",
        musicTrackId: "birthday",
        musicName: "Birthday Celebration Tune",
        styleId: "birthday",
        slots: [1.5, 2.0, 1.5, 2.5],
      },
    },
    {
      id: "tpl-wedding-petals",
      kind: "template-card",
      creatorName: "Radha & Balaji",
      caption: "💍 Golden Wedding & Anniversary Reel Template — falling flower petals & Shubha Muhurtham music!",
      cover: "assets/cover-radha-balaji.jpg",
      likes: 9,
      comments: [],
      createdAt: Date.now() - 86400000 * 2,
      template: {
        name: "Wedding Golden Petals",
        creatorName: "Radha & Balaji",
        musicTrackId: "wedding",
        musicName: "Shubha Muhurtham (Wedding)",
        styleId: "wedding",
        slots: [2.0, 2.5, 2.0, 3.0],
      },
    },
    {
      id: "tpl-festival-folk",
      kind: "template-card",
      creatorName: "Chandragiri Family",
      caption: "🪔 Festive Sankranti & Family Reunion Reel Template — add your group photos & publish!",
      cover: "assets/cover-all-together.jpg",
      likes: 15,
      comments: [],
      createdAt: Date.now() - 86400000,
      template: {
        name: "Festival Sparkle Beat",
        creatorName: "Chandragiri Family",
        musicTrackId: "festival",
        musicName: "Festive Temple Folk",
        styleId: "festival",
        slots: [1.5, 1.5, 2.0, 2.0],
      },
    },
  ];
  const getStarterReels = () => [...(Array.isArray(window.FR_AI_REELS) ? window.FR_AI_REELS : []), ...BASE_STARTER];

  const $ = (id) => document.getElementById(id);

  const state = {
    reels: [],
    likedIds: new Set(),
    muted: true,
    activeCommentReelId: null,
    activeSoundCfg: null,
    sb: null,
    observer: null,
  };

  function getSoundConfig(r) {
    const tpl = r.template || {};
    const audioUrl = tpl.audioUrl || (r.kind === "video" && r.videoUrl ? r.videoUrl : "");
    const name = tpl.musicName || (r.kind === "instagram" ? "Instagram Reel Audio" : `Original Audio · ${r.creatorName || "Family"}`);
    const artist = tpl.artist || r.creatorName || "Chandragiri Family";
    return {
      sourceReelId: r.id,
      name,
      artist,
      audioUrl,
      musicTrackId: tpl.musicTrackId || "festival",
      trimStart: Number(tpl.trimStart) || 0,
      trimEnd: Number(tpl.trimEnd) || 0,
    };
  }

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

  function extractInstaCode(url) {
    const m = String(url || "").match(/instagram\.com\/(?:reel|reels|p)\/([a-zA-Z0-9_-]+)/i);
    return m ? m[1] : "";
  }

  function loadLocal() {
    try {
      const liked = JSON.parse(localStorage.getItem(LIKED_KEY) || "[]");
      if (Array.isArray(liked)) state.likedIds = new Set(liked);
    } catch {}
    try {
      const cached = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
      const byId = new Map();
      [...(Array.isArray(cached) ? cached : []), ...getStarterReels()].forEach((r) => { if (r && r.id) byId.set(r.id, r); });
      state.reels = [...byId.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } catch {
      state.reels = getStarterReels();
    }
  }

  function saveLocal() {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(state.reels.slice(0, 60)));
      localStorage.setItem(LIKED_KEY, JSON.stringify([...state.likedIds]));
    } catch {}
  }

  async function pullFromCloud() {
    const sb = getSupabase();
    if (!sb) return;
    try {
      const { data, error } = await sb.from(getCfg().metaTable).select("value").eq("key", META_KEY).maybeSingle();
      if (error) throw error;
      if (data && Array.isArray(data.value)) {
        // Strictly reject temporary local `blob:` URLs or non-https URLs so every device plays permanent cloud videos!
        const validCloud = data.value.filter((r) => {
          if (!r || !r.id) return false;
          if (r.kind === "video") return /^https:\/\//i.test(String(r.videoUrl || ""));
          return true;
        });
        const byId = new Map();
        [...validCloud, ...getStarterReels()].forEach((r) => { if (r && r.id) byId.set(r.id, r); });
        state.reels = [...byId.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        saveLocal();
        renderFeed();
      }
    } catch (err) {
      console.warn("[Reels] pullFromCloud failed:", err);
    }
  }

  function connectRealtimeReels() {
    const sb = getSupabase();
    if (!sb || state.rtChannel) return;
    const ch = sb.channel("cf-reels-live-v1", { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "reels_updated" }, () => { pullFromCloud(); });
    ch.on(
      "postgres_changes",
      { event: "*", schema: "public", table: getCfg().metaTable, filter: `key=eq.${META_KEY}` },
      () => { pullFromCloud(); }
    );
    ch.subscribe();
    state.rtChannel = ch;
  }

  async function pushToCloud(deletedIds = []) {
    const sb = getSupabase();
    if (!sb) throw new Error("Cloud database isn't connected right now");
    let merged;
    if (window.CF_VIDEO_SAVE && window.CF_VIDEO_SAVE.mergeAndSaveCloudReels) {
      merged = await window.CF_VIDEO_SAVE.mergeAndSaveCloudReels(sb, META_KEY, state.reels, deletedIds);
    } else {
      const onlyCloud = state.reels
        .filter((r) => !String(r.id).startsWith("tpl-") && !(r.kind === "video" && !/^https:\/\//i.test(String(r.videoUrl || ""))))
        .slice(0, 80);
      const up = await sb.from(getCfg().metaTable).upsert({ key: META_KEY, value: onlyCloud }, { onConflict: "key" });
      if (up.error) throw up.error;
      merged = onlyCloud;
    }
    const byId = new Map();
    [...merged, ...STARTER_REELS].forEach((r) => { if (r && r.id) byId.set(r.id, r); });
    state.reels = [...byId.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    saveLocal();
    if (state.rtChannel) {
      try { state.rtChannel.send({ type: "broadcast", event: "reels_updated", payload: { ts: Date.now() } }); } catch {}
    }
  }

  function renderFeed() {
    const feed = $("reelsFeed");
    if (state.observer) {
      state.observer.disconnect();
      state.observer = null;
    }

    feed.innerHTML = state.reels.filter((r) => {
      if (!r || r.showInReels === false) return false;
      if (window.FR_SOCIAL && typeof window.FR_SOCIAL.canViewReel === "function") {
        return window.FR_SOCIAL.canViewReel(r);
      }
      return true;
    }).map((r) => {
      const isLiked = state.likedIds.has(r.id);
      const likeCount = Number(r.likes || 0) + (isLiked && !r._likedSeeded ? 0 : 0);
      const commentCount = Array.isArray(r.comments) ? r.comments.length : 0;
      const tplId = r.templateId || (r.template && r.template.templateId) || "";
      const tplLabel = r.templateName || (r.template && r.template.name) || "";
      const canTemplate = r.kind !== "instagram" && (Boolean(tplId) || (r.template && Array.isArray(r.template.slots) && r.template.slots.length > 0));
      const tplBtnText = tplId && tplLabel
        ? `🎬 Use Template • ${tplLabel}`
        : `🎬 Use Template (${(r.template && r.template.slots ? r.template.slots.length : 5)} slots)`;

      let mediaHtml = "";
      if (r.kind === "instagram" && r.instaCode) {
        mediaHtml = `
          <div class="reel-insta-wrap">
            <iframe src="https://www.instagram.com/reel/${esc(r.instaCode)}/embed/" allowfullscreen loading="lazy" scrolling="no" title="Instagram Reel"></iframe>
          </div>`;
      } else if (r.kind === "video" && r.videoUrl) {
        const spd = Number(r.speed) && Number(r.speed) !== 1 ? ` data-reel-speed="${Number(r.speed)}"` : "";
        mediaHtml = `
          <video class="reel-media-video" src="${esc(r.videoUrl)}"${spd} loop playsinline webkit-playsinline="true" crossorigin="anonymous" ${state.muted ? "muted" : ""} preload="metadata"></video>
          <div class="reel-vid-loader" hidden></div>
          <div class="reel-vid-error" hidden>
            <span>⚠️ Video couldn't load</span>
            <button type="button" class="reel-vid-retry" data-retry-vid>🔄 Tap to Retry</button>
          </div>
          <div class="reel-tap-state" hidden aria-hidden="true"></div>
          <button type="button" class="reel-mute-pill" data-toggle-mute aria-label="Mute or Unmute">${state.muted ? "🔇" : "🔊"}</button>`;
      } else {
        const slots = (r.template && r.template.slots) || [1.5, 2, 1.5, 2.5];
        const motCls = r.aiMotion ? `fr-ai-mot fr-ai-mot--${esc(r.aiMotion)}` : "";
        mediaHtml = `
          <div class="reel-template-showcase ${motCls}">
            ${r.cover ? `<img src="${esc(r.cover)}" alt="" class="fr-ai-bg-img" />` : ""}
            <div class="fr-ai-shimmer" aria-hidden="true"></div>
            <div class="reel-ts-content">
              ${r.aiBadge ? `<span class="fr-ai-pill">✨ ${esc(r.aiBadge)}</span>` : ""}
              <h3>${r.aiBadge ? "" : "✨ "}${esc((r.template && r.template.name) || "Family Reel Template")}</h3>
              <p>${slots.length} timed photo/video slots • ${esc((r.template && r.template.musicName) || "Celebration Music")}</p>
              <div class="reel-slot-chips">
                ${slots.map((s, idx) => `<span class="reel-slot-chip">Slot ${idx + 1}: ${s}s</span>`).join("")}
              </div>
            </div>
          </div>`;
      }

      const sound = getSoundConfig(r);
      const authUser = window.FR_AUTH && typeof window.FR_AUTH.getCurrentUser === "function" ? window.FR_AUTH.getCurrentUser() : null;
      const canDelete = !String(r.id).startsWith("tpl-") && (!r.creatorUsername || !authUser || authUser.username === r.creatorUsername);
      const avInner = r.creatorPhoto
        ? `<img src="${esc(r.creatorPhoto)}" alt="" loading="lazy" onerror="this.remove();" />`
        : esc(String(r.creatorName || "F").charAt(0).toUpperCase());
      return `
        <article class="reel-slide" data-reel-id="${esc(r.id)}">
          ${mediaHtml}
          ${r.stickerText ? `<div class="reel-sticker-overlay">${esc(r.stickerText)}</div>` : ""}
          <div class="reel-vignette"></div>
          <div class="reel-info-left">
            ${canTemplate ? `<button type="button" class="reel-use-template-btn" data-use-template="${esc(r.id)}">${esc(tplBtnText)}</button>` : ""}
            <div class="reel-creator-row" style="cursor:pointer;" onclick="if('${esc(r.creatorUsername || "")}')window.FR_SOCIAL&&window.FR_SOCIAL.openUserProfile('${esc(r.creatorUsername || "")}')">
              <div class="reel-creator-av">${avInner}</div>
              <span class="reel-creator-name">${esc(r.creatorName || "Chandragiri Family")}</span>
              ${r.creatorUsername ? `<span class="reel-creator-handle">@${esc(r.creatorUsername)}</span>` : ""}
              <span class="reel-source-tag">${r.kind === "instagram" ? "Instagram" : r.kind === "video" ? "Family Reel" : "Template"}</span>
            </div>
            ${r.caption ? `<p class="reel-caption">${esc(r.caption)}</p>` : ""}
            ${r.templateCredit ? `<span class="reel-template-credit">✨ Template by ${esc(r.templateCredit)}</span>` : ""}
            <button type="button" class="reel-sound-pill" data-open-sound="${esc(r.id)}" aria-label="Use this sound">
              <span class="reel-sound-disc-sm">♪</span>
              <span class="reel-marquee"><span class="reel-sound-label">${esc(sound.name)} — ${esc(sound.artist)} &nbsp;&nbsp;•&nbsp;&nbsp; ${esc(sound.name)} — ${esc(sound.artist)}</span></span>
            </button>
          </div>
          <div class="reel-actions-right">
            <div class="reel-av-follow">
              <div class="reel-creator-av reel-creator-av--lg">${avInner}</div>
              <span class="reel-av-plus" aria-hidden="true">+</span>
            </div>
            <button type="button" class="reel-act-btn ${isLiked ? "is-liked" : ""}" data-like-reel="${esc(r.id)}">
              <span class="reel-act-icon">${isLiked ? "❤️" : "🤍"}</span>
              <span data-likedby-reel="${esc(r.id)}" title="See who liked">${Math.max(0, likeCount)}</span>
            </button>
            <button type="button" class="reel-act-btn" data-comment-reel="${esc(r.id)}">
              <span class="reel-act-icon">💬</span>
              <span>${commentCount}</span>
            </button>
            <button type="button" class="reel-act-btn" data-share-reel="${esc(r.id)}">
              <span class="reel-act-icon">↗️</span>
              <span>Share</span>
            </button>
            <button type="button" class="reel-act-btn" onclick="window.FR_SOCIAL&&window.FR_SOCIAL.toggleRepost('${esc(r.id)}')" title="Repost">
              <span class="reel-act-icon">🔁</span>
              <span>Repost</span>
            </button>
            <button type="button" class="reel-act-btn" onclick="window.FR_SOCIAL&&window.FR_SOCIAL.openSendReelSheet('${esc(r.id)}')" title="Send to Friend">
              <span class="reel-act-icon">✈️</span>
              <span>Send</span>
            </button>
            <button type="button" class="reel-act-btn" onclick="window.FR_SOCIAL&&window.FR_SOCIAL.toggleSaveReel('${esc(r.id)}')" title="Save Reel">
              <span class="reel-act-icon">🔖</span>
              <span>Save</span>
            </button>
            ${r.kind === "video" && r.videoUrl ? `
            <button type="button" class="reel-act-btn" data-download-reel="${esc(r.videoUrl)}" data-reel-creator="${esc(r.creatorName || "chandragiri")}" title="Download Full Reel">
              <span class="reel-act-icon">⬇️</span>
              <span>Save</span>
            </button>` : ""}
            ${canDelete ? `
            <button type="button" class="reel-act-btn reel-act-btn--del" data-delete-reel="${esc(r.id)}" title="Delete Reel">
              <span class="reel-act-icon">🗑️</span>
              <span>Delete</span>
            </button>` : ""}
            <button type="button" class="reel-disc-rail-btn" data-open-sound="${esc(r.id)}" aria-label="Reel Sound">
              <span class="reel-disc-rail-inner">💿</span>
            </button>
          </div>
        </article>`;
    }).join("");

    // Attach buffering spinner + error retry handlers on every video
    const slides = [...feed.querySelectorAll(".reel-slide")];
    slides.forEach((slide) => {
      const vid = slide.querySelector("video.reel-media-video");
      const loader = slide.querySelector(".reel-vid-loader");
      const errBox = slide.querySelector(".reel-vid-error");
      if (!vid) return;
      vid.addEventListener("waiting", () => { if (loader) loader.hidden = false; });
      vid.addEventListener("canplay", () => { if (loader) loader.hidden = true; if (errBox) errBox.hidden = true; });
      vid.addEventListener("playing", () => { if (loader) loader.hidden = true; if (errBox) errBox.hidden = true; });
      vid.addEventListener("error", () => { if (loader) loader.hidden = true; if (errBox) errBox.hidden = false; });
      const retry = slide.querySelector("[data-retry-vid]");
      if (retry) {
        retry.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (errBox) errBox.hidden = true;
          if (loader) loader.hidden = false;
          vid.load();
          vid.play().catch(() => {});
        });
      }
    });

    // Smart Preloading (i and i + 1) & Auto-Play / Pause off-screen reels cleanly
    if ("IntersectionObserver" in window) {
      state.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            const vid = en.target.querySelector("video.reel-media-video");
            if (!vid) return;
            const idx = slides.indexOf(en.target);
            if (en.isIntersecting && en.intersectionRatio >= 0.6) {
              vid.preload = "auto";
              vid.muted = state.muted;
              const spd = Number(vid.dataset.reelSpeed) || 1;
              if (spd > 0) vid.playbackRate = spd;
              vid.play().catch(() => {});
              // Warm preload next reel (i + 1)
              const nextVid = slides[idx + 1] && slides[idx + 1].querySelector("video.reel-media-video");
              if (nextVid) nextVid.preload = "auto";
            } else {
              vid.pause();
              if (idx > 1) vid.preload = "none";
            }
          });
        },
        { threshold: [0.6] }
      );
      slides.forEach((s) => state.observer.observe(s));
    }
  }

  function toggleMuteAll() {
    state.muted = !state.muted;
    document.querySelectorAll("video.reel-media-video").forEach((v) => { v.muted = state.muted; });
    document.querySelectorAll("[data-toggle-mute]").forEach((b) => { b.textContent = state.muted ? "🔇" : "🔊"; });
  }

  function useTemplate(reelId) {
    // Stay INSIDE the Reels Page — open the In-Page Template Studio with exact templateId & songData!
    const r = state.reels.find((x) => x.id === reelId);
    if (window.CF_REELS_TEMPLATES && typeof window.CF_REELS_TEMPLATES.openStudio === "function") {
      pauseFeedVideos();
      const list = typeof window.CF_REELS_TEMPLATES.list === "function" ? window.CF_REELS_TEMPLATES.list() : [];
      const exactTplId = (r && (r.templateId || (r.template && r.template.templateId))) || reelId;
      const catHint = (r && (r.styleId || (r.template && r.template.styleId))) || "birthday";
      const match = list.find((t) => t.id === exactTplId) || list.find((t) => t.cat === catHint) || list[0];
      if (match) {
        const songData = (r && r.songData) || (r && r.template && {
          songTitle: r.template.musicName,
          artist: r.template.artist || r.creatorName,
          audioUrl: r.template.audioUrl || r.videoUrl || "",
          musicTrackId: r.template.musicTrackId || match.defaultTrack || "festival",
          trimStart: Number(r.template.trimStart) || 0,
          trimEnd: Number(r.template.trimEnd) || match.duration,
        }) || null;
        document.querySelectorAll("[data-reels-mode]").forEach((b) => b.classList.toggle("active", b.dataset.reelsMode === "templates"));
        window.CF_REELS_TEMPLATES.openStudio(match.id, {
          songData,
          creditName: (r && (r.templateName || (r.template && r.template.name))) || match.name,
          promptPhotos: true,
        });
        return;
      }
    }
    const tv = $("rtGalleryView");
    if (tv) {
      pauseFeedVideos();
      tv.hidden = false;
      document.querySelectorAll("[data-reels-mode]").forEach((b) => b.classList.toggle("active", b.dataset.reelsMode === "templates"));
    }
  }

  async function postUploadedReel() {
    const btn = $("reelsPostVideoBtn");
    const status = $("reelsUploadStatus");
    const file = $("reelVideoInput").files && $("reelVideoInput").files[0];
    const creator = ($("reelCreatorInput").value || "").trim() || localStorage.getItem("cf_caller_name") || "Family Member";
    const caption = ($("reelCaptionInput").value || "").trim();
    const musicTrackId = $("reelMusicSelect").value || "festival";

    if (!file) {
      status.textContent = "⚠️ Please pick a video file first!";
      status.hidden = false;
      return;
    }
    try { localStorage.setItem("cf_caller_name", creator); } catch {}
    btn.disabled = true;
    status.textContent = "⏳ Uploading your Family Reel…";
    status.hidden = false;

    const sb = getSupabase();
    if (!sb) {
      status.textContent = "⚠️ Cloud storage isn't connected right now. Please check internet & try again.";
      btn.disabled = false;
      return;
    }
    const safeUser = creator.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || "family";
    let videoUrl = "";
    try {
      if (window.CF_VIDEO_SAVE && window.CF_VIDEO_SAVE.uploadVideoWithProgress) {
        const up = await window.CF_VIDEO_SAVE.uploadVideoWithProgress(file, creator, (pct) => {
          status.textContent = `⏳ Uploading Family Reel to cloud… ${pct}%`;
        });
        videoUrl = up.publicUrl;
      } else {
        const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
        const path = `reels/${Date.now()}_${safeUser}.${ext}`;
        const { error } = await sb.storage.from(getCfg().bucket).upload(path, file, {
          contentType: file.type || "video/mp4",
          upsert: false,
        });
        if (error) throw error;
        const { data } = sb.storage.from(getCfg().bucket).getPublicUrl(path);
        videoUrl = (data && data.publicUrl) || "";
      }
      if (!/^https:\/\//i.test(videoUrl)) throw new Error("Cloud did not return a permanent https:// URL");
    } catch (err) {
      status.textContent = `❌ Upload failed (${err.message || "try a smaller video"}). Please try again.`;
      if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast(`❌ ${err.message || "Upload failed"}`, true);
      btn.disabled = false;
      return;
    }

    const trackNames = {
      birthday: "Birthday Celebration Tune",
      wedding: "Shubha Muhurtham (Wedding)",
      festival: "Festive Temple Folk",
      memories: "Sweet Family Melody",
      carnatic: "Carnatic Celebration Flute",
    };

    const u = window.FR_AUTH && typeof window.FR_AUTH.getCurrentUser === "function" ? window.FR_AUTH.getCurrentUser() : null;
    const newReel = {
      id: `reel_${Date.now()}`,
      kind: "video",
      videoUrl,
      creatorName: (u && u.displayName) || creator,
      creatorUsername: (u && u.username) || "",
      creatorPhoto: (u && u.avatarUrl) || "",
      sourceApp: "family-reels",
      showInReels: true,
      showInVideos: true,
      caption: caption || "New Family Reel! 🎉",
      likes: 0,
      comments: [],
      createdAt: Date.now(),
      template: {
        name: `${creator}'s Reel Template`,
        creatorName: creator,
        musicTrackId,
        musicName: trackNames[musicTrackId] || "Celebration Tune",
        artist: creator,
        audioUrl: videoUrl,
        trimStart: 0,
        trimEnd: 24,
        styleId: musicTrackId === "carnatic" ? "festival" : musicTrackId,
        slots: [1.5, 2.0, 1.5, 2.5],
      },
    };

    state.reels.unshift(newReel);
    try {
      await pushToCloud();
    } catch (err) {
      status.textContent = `❌ Cloud save failed: ${err.message || "Check internet & retry"}`;
      status.hidden = false;
      btn.disabled = false;
      if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast(`❌ ${err.message || "Cloud save failed"}`, true);
      return;
    }
    renderFeed();
    if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast("✅ Family Reel synced to Mobile + Web!");
    $("reelsUploadModal").hidden = true;
    btn.disabled = false;
    status.hidden = true;
    $("reelsFeed").scrollTo({ top: 0, behavior: "smooth" });
    fetch("/api/notify-family", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "event",
        authorName: creator,
        title: `🎞️ ${creator} posted a new Family Reel!`,
        message: caption || "Tap to watch & try the template!",
        url: "/reels.html?mode=app",
      }),
    }).catch(() => {});
  }

  async function postInstagramReel() {
    const url = ($("instaUrlInput").value || "").trim();
    const creator = ($("instaCreatorInput").value || "").trim() || localStorage.getItem("cf_caller_name") || "Family Member";
    const caption = ($("instaCaptionInput").value || "").trim();
    const status = $("reelsUploadStatus");
    const code = extractInstaCode(url);
    if (!code) {
      status.textContent = "⚠️ Paste a valid public Instagram Reel URL (instagram.com/reel/...).";
      status.hidden = false;
      return;
    }
    const u = window.FR_AUTH && typeof window.FR_AUTH.getCurrentUser === "function" ? window.FR_AUTH.getCurrentUser() : null;
    const newReel = {
      id: `ig_${code}_${Date.now()}`,
      kind: "instagram",
      instaUrl: url,
      instaCode: code,
      creatorName: (u && u.displayName) || creator,
      creatorUsername: (u && u.username) || "",
      creatorPhoto: (u && u.avatarUrl) || "",
      sourceApp: "family-reels",
      showInReels: true,
      showInVideos: true,
      caption: caption || "Shared from Instagram 📸",
      likes: 0,
      comments: [],
      createdAt: Date.now(),
    };
    state.reels.unshift(newReel);
    try {
      await pushToCloud();
    } catch (err) {
      status.textContent = `❌ Cloud save failed: ${err.message || "Check internet & retry"}`;
      status.hidden = false;
      if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast(`❌ ${err.message || "Cloud save failed"}`, true);
      return;
    }
    renderFeed();
    if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast("✅ Instagram Reel synced to Mobile + Web!");
    $("instaUrlInput").value = "";
    $("instaCaptionInput").value = "";
    $("reelsUploadModal").hidden = true;
    status.hidden = true;
    $("reelsFeed").scrollTo({ top: 0, behavior: "smooth" });
  }

  function pauseFeedVideos() {
    document.querySelectorAll("video.reel-media-video").forEach((v) => { try { v.pause(); } catch {} });
  }

  function openSoundDrawer(reelId) {
    const r = state.reels.find((x) => x.id === reelId);
    if (!r) return;
    pauseFeedVideos();
    const sound = getSoundConfig(r);
    state.activeSoundCfg = sound;
    window.FR_LAST_SOUND_URL = sound.audioUrl || "";
    if (window.CF_REELS_CAMERA) window.CF_REELS_CAMERA.stopPreviewSound();
    $("reelsSoundTitle").textContent = sound.name;
    $("reelsSoundArtist").textContent = `${sound.artist}${sound.audioUrl ? " • Synced Audio" : " • Built-in Melody"}`;
    $("reelsSoundModal").hidden = false;
  }

  function closeSoundDrawer() {
    if (window.CF_REELS_CAMERA) window.CF_REELS_CAMERA.stopPreviewSound();
    $("reelsSoundModal").hidden = true;
  }

  async function postCameraReel({
    blob, mime, creatorName, caption, stickerText, durationSec, filterName, speed, sound,
    templateId, templateName, slotCount, slotDurations, styleId, songData, showInReels, showInVideos,
  }) {
    const sb = getSupabase();
    if (!sb) {
      throw new Error("Cloud storage isn't connected right now. Please check your internet and try again.");
    }
    let videoUrl = "";
    if (window.CF_VIDEO_SAVE && window.CF_VIDEO_SAVE.uploadVideoWithProgress) {
      const up = await window.CF_VIDEO_SAVE.uploadVideoWithProgress(blob, creatorName, (pct) => {
        window.CF_VIDEO_SAVE.showSaveToast(`⏳ Uploading Reel to cloud… ${pct}%`);
      });
      videoUrl = up.publicUrl;
    } else {
      const safeUser = String(creatorName || "family").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || "family";
      const ext = String(mime || "").includes("mp4") ? "mp4" : "webm";
      const path = `reels/${Date.now()}_${safeUser}.${ext}`;
      const { error } = await sb.storage.from(getCfg().bucket).upload(path, blob, {
        contentType: mime || "video/webm",
        upsert: false,
      });
      if (error) {
        throw new Error(`Video upload failed (${error.message || "try a shorter clip"}).`);
      }
      const { data } = sb.storage.from(getCfg().bucket).getPublicUrl(path);
      videoUrl = (data && data.publicUrl) || "";
    }
    if (!/^https:\/\//i.test(videoUrl)) {
      throw new Error("Could not get permanent https:// video URL from cloud storage.");
    }

    const soundMeta = sound || {};
    const sd = songData || {
      songTitle: soundMeta.name || `Original Audio · ${creatorName}`,
      artist: soundMeta.artist || creatorName,
      audioUrl: /^https:\/\//i.test(String(soundMeta.audioUrl || "")) ? soundMeta.audioUrl : videoUrl,
      musicTrackId: soundMeta.musicTrackId || "festival",
      trimStart: Number(soundMeta.trimStart) || 0,
      trimEnd: Number(soundMeta.trimEnd) || durationSec || 15,
    };
    const finalDur = Math.max(0, Math.round(Number(durationSec) || 0));
    const finalSlots = Array.isArray(slotDurations) && slotDurations.length ? slotDurations : [1.5, 2.0, 1.5, 2.5];
    const u = window.FR_AUTH && typeof window.FR_AUTH.getCurrentUser === "function" ? window.FR_AUTH.getCurrentUser() : null;
    const finalName = (u && u.displayName) || creatorName;
    const newReel = {
      id: templateId ? `tplreel_${Date.now()}` : `cam_${Date.now()}`,
      kind: "video",
      videoUrl,
      creatorName: finalName,
      creatorUsername: (u && u.username) || "",
      creatorPhoto: (u && u.avatarUrl) || "",
      sourceApp: "family-reels",
      caption,
      stickerText: stickerText || "",
      speed: Number(speed) || 1,
      filterName: filterName || "Normal",
      duration: finalDur,
      durationSec: finalDur,
      templateId: templateId || "",
      templateName: templateName || "",
      slotCount: Number(slotCount) || finalSlots.length,
      slotDurations: finalSlots,
      songData: { ...sd, audioUrl: sd.audioUrl || videoUrl },
      showInReels: showInReels !== false,
      showInVideos: showInVideos !== false,
      styleId: styleId || "festival",
      likes: 0,
      comments: [],
      createdAt: Date.now(),
      template: {
        templateId: templateId || "",
        name: templateName || soundMeta.name || `${creatorName}'s Original Reel`,
        creatorName,
        musicTrackId: sd.musicTrackId || "festival",
        musicName: sd.songTitle || `Original Audio · ${creatorName}`,
        artist: sd.artist || creatorName,
        audioUrl: sd.audioUrl || videoUrl,
        trimStart: Number(sd.trimStart) || 0,
        trimEnd: Number(sd.trimEnd) || finalDur || 15,
        styleId: styleId || "festival",
        slots: finalSlots,
      },
    };
    state.reels.unshift(newReel);
    try {
      await pushToCloud();
    } catch (err) {
      if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast(`❌ ${err.message || "Cloud save failed"}`, true);
      throw err;
    }
    renderFeed();
    if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast("✅ Reel published & synced to Mobile + Web!");
    $("reelsFeed").scrollTo({ top: 0, behavior: "smooth" });
    fetch("/api/notify-family", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "event",
        authorName: creatorName,
        title: `🎥 ${creatorName} recorded a new Family Reel!`,
        message: caption || "Tap to watch & try this sound!",
        url: "/reels.html?mode=app",
      }),
    }).catch(() => {});
  }

  function openComments(reelId) {
    state.activeCommentReelId = reelId;
    const r = state.reels.find((x) => x.id === reelId);
    const list = (r && Array.isArray(r.comments)) ? r.comments : [];
    $("reelsCommentsList").innerHTML = list.length
      ? list.map((c) => `<div class="reels-comment-item"><strong>${esc(c.author || "Family")}</strong>${esc(c.text)}</div>`).join("")
      : `<p style="text-align:center;color:#64748b;font-size:.86rem;">No comments yet — be the first! 💬</p>`;
    $("reelsCommentsModal").hidden = false;
  }

  function init() {
    loadLocal();
    const savedName = localStorage.getItem("cf_caller_name") || "";
    if (savedName) {
      $("reelCreatorInput").value = savedName;
      $("instaCreatorInput").value = savedName;
    }
    renderFeed();

    let tries = 0;
    const sync = () => {
      if (getSupabase()) {
        pullFromCloud();
        connectRealtimeReels();
      } else if (tries < 12) {
        tries++;
        setTimeout(sync, 300);
      }
    };
    sync();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") pullFromCloud();
    });
    // Support deep-link remix from Videos Page: reels.html?remixTpl=<templateId>&remixReel=<reelId>
    const qParams = new URLSearchParams(location.search);
    const remixTpl = qParams.get("remixTpl");
    const remixReelId = qParams.get("remixReel");
    if (remixTpl && window.CF_REELS_TEMPLATES && typeof window.CF_REELS_TEMPLATES.openStudio === "function") {
      setTimeout(() => {
        const srcReel = remixReelId ? state.reels.find((x) => x.id === remixReelId) : null;
        const songData = (srcReel && srcReel.songData) || (srcReel && srcReel.template && {
          songTitle: srcReel.template.musicName,
          artist: srcReel.template.artist || srcReel.creatorName,
          audioUrl: srcReel.template.audioUrl || srcReel.videoUrl || "",
          musicTrackId: srcReel.template.musicTrackId || "festival",
          trimStart: Number(srcReel.template.trimStart) || 0,
          trimEnd: Number(srcReel.template.trimEnd) || 18,
        }) || null;
        window.CF_REELS_TEMPLATES.openStudio(remixTpl, { songData, promptPhotos: true });
      }, 280);
    }
    // Safety net polling so Mobile <-> Web stay in sync even if cellular WS drops
    setInterval(() => {
      if (document.visibilityState === "visible") pullFromCloud();
    }, 15000);

    // Top-right Create (+) button opens choice sheet ("Record with Camera" vs "Upload from Gallery")
    $("reelsOpenUploadBtn").addEventListener("click", () => { $("reelsCreateChoiceModal").hidden = false; });
    $("reelsCreateChoiceClose")?.addEventListener("click", () => { $("reelsCreateChoiceModal").hidden = true; });
    $("reelsCreateChoiceBackdrop")?.addEventListener("click", () => { $("reelsCreateChoiceModal").hidden = true; });
    $("reelsChoiceUploadBtn")?.addEventListener("click", () => {
      $("reelsCreateChoiceModal").hidden = true;
      $("reelsUploadModal").hidden = false;
    });
    $("reelsChoiceCameraBtn")?.addEventListener("click", () => {
      $("reelsCreateChoiceModal").hidden = true;
      pauseFeedVideos();
      if (window.CF_REELS_CAMERA) window.CF_REELS_CAMERA.open(null);
    });

    // Sound Preview Drawer ("Use This Sound")
    $("reelsSoundClose")?.addEventListener("click", closeSoundDrawer);
    $("reelsSoundBackdrop")?.addEventListener("click", closeSoundDrawer);
    $("reelsSoundPreviewBtn")?.addEventListener("click", () => {
      if (window.CF_REELS_CAMERA && state.activeSoundCfg) {
        window.CF_REELS_CAMERA.togglePreviewSound(state.activeSoundCfg);
      }
    });
    $("reelsUseSoundBtn")?.addEventListener("click", () => {
      const cfg = state.activeSoundCfg;
      closeSoundDrawer();
      if (window.CF_REELS_CAMERA) window.CF_REELS_CAMERA.open(cfg);
    });
    if (window.CF_REELS_CAMERA) {
      window.CF_REELS_CAMERA.setPostHandler(postCameraReel);
    }
    if (window.CF_REELS_TEMPLATES) {
      window.CF_REELS_TEMPLATES.setPostHandler(async (payload) => {
        await postCameraReel(payload);
        // Switch straight back to For You feed to watch the newly posted reel!
        const tv = $("rtGalleryView");
        if (tv) tv.hidden = true;
        document.querySelectorAll("[data-reels-mode]").forEach((b) => b.classList.toggle("active", b.dataset.reelsMode === "feed"));
      });
    }

    // Top Mode Switcher Strip (For You / Templates (40) / Camera)
    $("reelsModeStrip")?.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-reels-mode]");
      if (!tab) return;
      const mode = tab.dataset.reelsMode;
      if (mode === "camera") {
        pauseFeedVideos();
        if (window.CF_REELS_CAMERA) window.CF_REELS_CAMERA.open(null);
        return;
      }
      document.querySelectorAll("[data-reels-mode]").forEach((b) => b.classList.toggle("active", b === tab));
      const tv = $("rtGalleryView");
      if (mode === "templates") {
        pauseFeedVideos();
        if (tv) tv.hidden = false;
      } else {
        if (tv) tv.hidden = true;
      }
    });

    let pendingDeleteReelId = null;
    const closeDelModal = () => { pendingDeleteReelId = null; $("reelsDeleteModal").hidden = true; };
    $("reelsDeleteClose")?.addEventListener("click", closeDelModal);
    $("reelsDeleteCancelBtn")?.addEventListener("click", closeDelModal);
    $("reelsDeleteBackdrop")?.addEventListener("click", closeDelModal);
    $("reelsDeleteConfirmBtn")?.addEventListener("click", async () => {
      if (!pendingDeleteReelId) return;
      const targetId = pendingDeleteReelId;
      const target = state.reels.find((x) => x.id === targetId);
      closeDelModal();
      // Remove uploaded video file from Supabase Storage to save space
      const sb = getSupabase();
      const bucket = getCfg().bucket;
      if (sb && target && target.videoUrl) {
        const marker = `/storage/v1/object/public/${bucket}/`;
        const idx = String(target.videoUrl).indexOf(marker);
        if (idx !== -1) {
          const path = decodeURIComponent(String(target.videoUrl).slice(idx + marker.length).split("?")[0]);
          if (path) await sb.storage.from(bucket).remove([path]).catch(() => {});
        }
      }
      state.reels = state.reels.filter((x) => x.id !== targetId);
      state.likedIds.delete(targetId);
      saveLocal();
      await pushToCloud([targetId]);
      renderFeed();
    });

    $("reelsUploadClose").addEventListener("click", () => { $("reelsUploadModal").hidden = true; });
    $("reelsUploadBackdrop").addEventListener("click", () => { $("reelsUploadModal").hidden = true; });
    document.querySelectorAll("[data-utab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const isVid = btn.dataset.utab === "video";
        document.querySelectorAll("[data-utab]").forEach((b) => b.classList.toggle("active", b === btn));
        $("reelsPaneVideo").hidden = !isVid;
        $("reelsPaneInsta").hidden = isVid;
        $("reelsUploadStatus").hidden = true;
      });
    });
    $("reelsPostVideoBtn").addEventListener("click", postUploadedReel);
    $("reelsPostInstaBtn").addEventListener("click", postInstagramReel);

    $("reelsCommentsClose").addEventListener("click", () => { $("reelsCommentsModal").hidden = true; });
    $("reelsCommentsBackdrop").addEventListener("click", () => { $("reelsCommentsModal").hidden = true; });
    $("reelsCommentForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const txt = ($("reelsCommentInput").value || "").trim();
      if (!txt || !state.activeCommentReelId) return;
      const r = state.reels.find((x) => x.id === state.activeCommentReelId);
      if (!r) return;
      if (!Array.isArray(r.comments)) r.comments = [];
      const u = window.FR_AUTH && typeof window.FR_AUTH.getCurrentUser === "function" ? window.FR_AUTH.getCurrentUser() : null;
      const author = u ? `${u.displayName} (@${u.username})` : (localStorage.getItem("cf_caller_name") || "Family");
      r.comments.push({ author, text: txt, ts: Date.now() });
      $("reelsCommentInput").value = "";
      saveLocal();
      pushToCloud();
      openComments(r.id);
      renderFeed();
    });

    let lastTapAt = 0;
    let tapTimer = null;
    function spawnHeartBurst(slide, clientX, clientY) {
      const rect = slide.getBoundingClientRect();
      const h = document.createElement("span");
      h.className = "reel-heart-burst";
      h.textContent = "❤️";
      h.style.left = `${(clientX || rect.left + rect.width / 2) - rect.left}px`;
      h.style.top = `${(clientY || rect.top + rect.height / 2) - rect.top}px`;
      slide.appendChild(h);
      setTimeout(() => h.remove(), 900);
    }

    $("reelsGlobalMuteBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMuteAll();
    });

    async function downloadFullReelFromFeed(btn) {
      const url = btn.dataset.downloadReel;
      if (!url || btn.disabled) return;
      const lbl = btn.querySelector("span:last-child");
      const origLbl = lbl ? lbl.textContent : "Save";
      btn.disabled = true;
      if (lbl) lbl.textContent = "Saving…";
      try {
        const res = await fetch(url, { mode: "cors" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const ext = (blob.type && blob.type.includes("webm")) || /\.webm(\?|$)/i.test(url) ? "webm" : "mp4";
        const safeName = String(btn.dataset.reelCreator || "chandragiri")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 24) || "reel";
        const fname = `chandragiri-reel-${safeName}.${ext}`;
        if (window.CF_VIDEO_SAVE) {
          const saved = await window.CF_VIDEO_SAVE.saveVideoToPhone(blob, fname);
          if (lbl) lbl.textContent = saved && saved.cancelled ? origLbl : "Saved!";
        } else {
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = blobUrl;
          a.download = fname;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
          if (lbl) lbl.textContent = "Saved!";
        }
        setTimeout(() => { if (lbl) lbl.textContent = origLbl; }, 2200);
      } catch (err) {
        console.warn("[Reels Feed] Direct blob download fallback:", err);
        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener";
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (lbl) lbl.textContent = origLbl;
      } finally {
        btn.disabled = false;
      }
    }

    $("reelsFeed").addEventListener("click", (e) => {
      const dlBtn = e.target.closest("[data-download-reel]");
      if (dlBtn) {
        e.stopPropagation();
        downloadFullReelFromFeed(dlBtn);
        return;
      }
      if (e.target.closest("[data-toggle-mute]")) {
        toggleMuteAll();
        return;
      }
      if (e.target.matches("video.reel-media-video")) {
        const vid = e.target;
        const slide = vid.closest(".reel-slide");
        const now = Date.now();
        if (now - lastTapAt < 290) {
          clearTimeout(tapTimer);
          lastTapAt = 0;
          if (slide) {
            spawnHeartBurst(slide, e.clientX, e.clientY);
            const rid = slide.dataset.reelId;
            const r = state.reels.find((x) => x.id === rid);
            if (r && !state.likedIds.has(rid)) {
              state.likedIds.add(rid);
              r.likes = Number(r.likes || 0) + 1;
              saveLocal();
              pushToCloud();
              const lb = slide.querySelector("[data-like-reel]");
              if (lb) {
                lb.classList.add("is-liked");
                lb.innerHTML = `<span class="reel-act-icon">❤️</span><span>${Math.max(0, r.likes)}</span>`;
              }
            }
          }
          return;
        }
        lastTapAt = now;
        tapTimer = setTimeout(() => {
          const indicator = slide && slide.querySelector(".reel-tap-state");
          if (vid.paused) {
            vid.play().catch(() => {});
            if (indicator) { indicator.textContent = "▶️"; indicator.hidden = false; setTimeout(() => { indicator.hidden = true; }, 520); }
          } else {
            vid.pause();
            if (indicator) { indicator.textContent = "⏸️"; indicator.hidden = false; setTimeout(() => { indicator.hidden = true; }, 650); }
          }
        }, 260);
        return;
      }
      const soundBtn = e.target.closest("[data-open-sound]");
      if (soundBtn) {
        openSoundDrawer(soundBtn.dataset.openSound);
        return;
      }
      const tplBtn = e.target.closest("[data-use-template]");
      if (tplBtn) {
        useTemplate(tplBtn.dataset.useTemplate);
        return;
      }
      const likedByBtn = e.target.closest("[data-likedby-reel]");
      if (likedByBtn && window.FR_SOCIAL && typeof window.FR_SOCIAL.openLikedBy === "function") {
        e.stopPropagation();
        window.FR_SOCIAL.openLikedBy(likedByBtn.dataset.likedbyReel);
        return;
      }
      const likeBtn = e.target.closest("[data-like-reel]");
      if (likeBtn) {
        const id = likeBtn.dataset.likeReel;
        const r = state.reels.find((x) => x.id === id);
        if (!r) return;
        const authUser = window.FR_AUTH && typeof window.FR_AUTH.getCurrentUser === "function" ? window.FR_AUTH.getCurrentUser() : null;
        if (!Array.isArray(r.likedBy)) r.likedBy = [];
        if (state.likedIds.has(id) || (authUser && r.likedBy.includes(authUser.username))) {
          state.likedIds.delete(id);
          if (authUser) r.likedBy = r.likedBy.filter((u) => u !== authUser.username);
          r.likes = Math.max(0, Number(r.likes || 0) - 1);
        } else {
          state.likedIds.add(id);
          if (authUser && !r.likedBy.includes(authUser.username)) r.likedBy.push(authUser.username);
          r.likes = Math.max(Number(r.likes || 0) + 1, r.likedBy.length);
        }
        saveLocal();
        pushToCloud();
        if (window.FR_SOCIAL && typeof window.FR_SOCIAL.syncAll === "function") window.FR_SOCIAL.syncAll();
        renderFeed();
        return;
      }
      const delBtn = e.target.closest("[data-delete-reel]");
      if (delBtn) {
        pendingDeleteReelId = delBtn.dataset.deleteReel;
        $("reelsDeleteModal").hidden = false;
        return;
      }
      const cBtn = e.target.closest("[data-comment-reel]");
      if (cBtn) { openComments(cBtn.dataset.commentReel); return; }
      const sBtn = e.target.closest("[data-share-reel]");
      if (sBtn) {
        const id = sBtn.dataset.shareReel;
        const shareUrl = `${location.origin}/reels.html?id=${encodeURIComponent(id)}`;
        if (navigator.share) {
          navigator.share({ title: "Chandragiri Family Reel", url: shareUrl }).catch(() => {});
        } else {
          window.open(`https://wa.me/?text=${encodeURIComponent("Watch this Chandragiri Family Reel! " + shareUrl)}`, "_blank", "noopener");
        }
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
