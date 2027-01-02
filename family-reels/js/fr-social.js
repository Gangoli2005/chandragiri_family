/**
 * Family reels — Complete Instagram-Style Social Engine
 * Connected in REAL TIME to the shared Chandragiri Family Supabase project:
 *   • cf_reels_v1            (shared two-way with Main Chandragiri Family app!)
 *   • reels_users_v1         (profiles, privacy, followers, following, requests, saved, reposts)
 *   • reels_stories_v1       (24h stories + permanent Story Archive)
 *   • reels_dms_v1           (1-on-1 DMs: text, media, voice notes, shared reels, emoji reactions)
 *   • reels_notifications_v1 (follow requests, likes, comments, reposts, replies)
 */
window.FR_SOCIAL = (function () {
  "use strict";

  const KEYS = {
    REELS: "cf_reels_v1",
    USERS: "reels_users_v1",
    STORIES: "reels_stories_v1",
    DMS: "reels_dms_v1",
    NOTIFS: "reels_notifications_v1",
  };
  const REACTIONS = ["❤️", "😂", "😮", "😢", "👏", "🔥"];
  const DAY_MS = 24 * 3600 * 1000;
  const $ = (id) => document.getElementById(id);

  const state = {
    tab: "home",
    reelsScope: "foryou", // "foryou" | "following"
    profileSubTab: "posts", // "posts" | "reposts" | "saved"
    viewingUsername: "",
    activeDmUser: "",
    activeReactMsgId: "",
    activeStoryList: [],
    activeStoryIdx: 0,
    storyTimer: null,
    storyProgressStart: 0,
    storyDurMs: 5500,
    pendingShareReelId: "",
    pendingCommentReelId: "",
    homeMuted: true,
    mediaRec: null,
    recChunks: [],
    sb: null,
    realtimeSub: null,
    pollTimer: null,
    users: {},
    reels: [],
    stories: [],
    dms: {},
    notifs: [],
    lastNotifSeen: 0,
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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

  function getSb() {
    if (state.sb) return state.sb;
    const cfg = getCfg();
    if (!cfg.url || !cfg.key || !window.supabase || typeof window.supabase.createClient !== "function") return null;
    state.sb = window.supabase.createClient(cfg.url, cfg.key);
    return state.sb;
  }

  function me() {
    const s = window.FR_AUTH && typeof window.FR_AUTH.getCurrentUser === "function" ? window.FR_AUTH.getCurrentUser() : null;
    if (!s) return null;
    const cloud = state.users[s.username];
    return cloud ? { ...s, ...cloud, username: s.username } : s;
  }

  function initials(name) {
    const p = String(name || "F").trim().split(/\s+/).filter(Boolean);
    return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : (p[0] || "F").slice(0, 2).toUpperCase();
  }

  function avHtml(url, name) {
    const init = esc(initials(name));
    if (!url) return init;
    return `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.remove();" />`;
  }

  function timeAgo(ts) {
    const sec = Math.max(1, Math.floor((Date.now() - Number(ts || Date.now())) / 1000));
    if (sec < 60) return `${sec}s ago`;
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    return `${Math.floor(sec / 86400)}d ago`;
  }

  function ensureArr(v) { return Array.isArray(v) ? v : []; }

  function normalizeUser(u, uname) {
    return {
      username: uname || (u && u.username) || "",
      displayName: (u && u.displayName) || uname || "User",
      bio: (u && u.bio) || "",
      avatarUrl: (u && u.avatarUrl) || "",
      isPrivate: Boolean(u && u.isPrivate),
      followers: ensureArr(u && u.followers),
      following: ensureArr(u && u.following),
      followRequests: ensureArr(u && u.followRequests),
      savedReels: ensureArr(u && u.savedReels),
      savedSongs: ensureArr(u && u.savedSongs),
      reposts: ensureArr(u && u.reposts),
      passwordSalt: u && u.passwordSalt,
      passwordHash: u && u.passwordHash,
      createdAt: (u && u.createdAt) || Date.now(),
    };
  }

  function canViewUser(targetUsername) {
    const cur = me();
    const target = state.users[targetUsername];
    if (!target) return true; // Main Chandragiri Family public reels without reels_users record
    if (!target.isPrivate) return true;
    if (cur && cur.username === targetUsername) return true;
    if (cur && ensureArr(target.followers).includes(cur.username)) return true;
    return false;
  }

  function canViewReel(r) {
    if (!r) return false;
    if (r.creatorUsername && !canViewUser(r.creatorUsername)) return false;
    return true;
  }

  function threadId(a, b) {
    return [a, b].sort().join("__");
  }

  /* ==================== Supabase Cloud Read / Write / Realtime ==================== */
  async function readMeta(key, fallback) {
    const sb = getSb();
    if (!sb) return fallback;
    try {
      const { data } = await sb.from(getCfg().metaTable).select("value").eq("key", key).maybeSingle();
      return data && data.value !== undefined && data.value !== null ? data.value : fallback;
    } catch { return fallback; }
  }

  async function writeMeta(key, value) {
    const sb = getSb();
    if (!sb) return false;
    const { error } = await sb.from(getCfg().metaTable).upsert({ key, value }, { onConflict: "key" });
    if (error) { console.warn("writeMeta error", key, error.message); return false; }
    return true;
  }

  async function uploadFile(folder, blobOrFile, extHint = "jpg") {
    const sb = getSb();
    if (!sb) throw new Error("Cloud not connected");
    const name = String(blobOrFile.name || "");
    const ext = (name.includes(".") ? name.split(".").pop() : extHint).toLowerCase().replace(/[^a-z0-9]/g, "") || extHint;
    const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await sb.storage.from(getCfg().bucket).upload(path, blobOrFile, {
      contentType: blobOrFile.type || (ext === "mp4" ? "video/mp4" : ext === "webm" ? "video/webm" : "image/jpeg"),
      upsert: false,
    });
    if (error) throw error;
    const { data } = sb.storage.from(getCfg().bucket).getPublicUrl(path);
    return (data && data.publicUrl) || "";
  }

  async function pushNotif(to, type, text, extra = {}) {
    const cur = me();
    if (!cur || !to || to === cur.username) return;
    const list = ensureArr(await readMeta(KEYS.NOTIFS, []));
    list.unshift({
      id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      to,
      from: cur.username,
      fromName: cur.displayName,
      fromAvatar: cur.avatarUrl || "",
      type,
      text,
      ts: Date.now(),
      ...extra,
    });
    state.notifs = list.slice(0, 150);
    await writeMeta(KEYS.NOTIFS, state.notifs);
  }

  async function syncAll() {
    const sb = getSb();
    if (!sb) return;
    try {
      const { data: rows } = await sb.from(getCfg().metaTable).select("key,value").in("key", Object.values(KEYS));
      (rows || []).forEach((row) => {
        if (row.key === KEYS.USERS && row.value && typeof row.value === "object") {
          const norm = {};
          Object.keys(row.value).forEach((k) => { norm[k] = normalizeUser(row.value[k], k); });
          state.users = norm;
          const cur = window.FR_AUTH && window.FR_AUTH.getCurrentUser();
          if (cur && norm[cur.username]) {
            try { localStorage.setItem("fr_auth_session_v1", JSON.stringify({ ...cur, ...norm[cur.username] })); } catch {}
          }
        } else if (row.key === KEYS.REELS && Array.isArray(row.value)) {
          state.reels = row.value;
        } else if (row.key === KEYS.STORIES && Array.isArray(row.value)) {
          state.stories = row.value;
        } else if (row.key === KEYS.DMS && row.value && typeof row.value === "object") {
          state.dms = row.value;
        } else if (row.key === KEYS.NOTIFS && Array.isArray(row.value)) {
          state.notifs = row.value;
        }
      });
      updateBadges();
      renderCurrentView();
      if (!$("frDmOverlay").hidden && state.activeDmUser) renderChatMessages();
      if (!$("frDmOverlay").hidden && !state.activeDmUser) renderDmInbox();
    } catch {}
  }

  function startRealtime() {
    const sb = getSb();
    if (!sb || state.realtimeSub) return;
    state.realtimeSub = sb
      .channel("fr-social-live")
      .on("postgres_changes", { event: "*", schema: "public", table: getCfg().metaTable }, (payload) => {
        const key = payload && payload.new && payload.new.key;
        if (Object.values(KEYS).includes(key)) syncAll();
      })
      .subscribe();
    if (!state.pollTimer) {
      state.pollTimer = setInterval(() => {
        if (document.visibilityState === "visible") syncAll();
      }, 15000);
    }
  }

  /* ==================== Tab Switching (5-Tab Instagram Shell) ==================== */
  function setTab(tab) {
    if (tab === "create") {
      if ($("reelsCreateChoiceModal")) $("reelsCreateChoiceModal").hidden = false;
      return;
    }
    state.tab = tab;
    document.body.setAttribute("data-fr-active-tab", tab);
    document.querySelectorAll("[data-fr-nav]").forEach((b) => b.classList.toggle("active", b.dataset.frNav === tab));
    if ($("frHomeView")) $("frHomeView").hidden = tab !== "home";
    if ($("frSearchView")) $("frSearchView").hidden = tab !== "search";
    if ($("frProfileView")) $("frProfileView").hidden = tab !== "profile";
    if (tab !== "home") {
      document.querySelectorAll("#frHomeFeed video").forEach((v) => { try { v.pause(); } catch {} });
    }
    if (tab === "profile") {
      const cur = me();
      if (cur && !state.viewingUsername) state.viewingUsername = cur.username;
    }
    renderCurrentView();
  }

  function updateBadges() {
    const cur = me();
    if (!cur) return;
    const reqCount = ensureArr(cur.followRequests).length;
    const recentNotifs = state.notifs.filter((n) => n.to === cur.username && n.ts > state.lastNotifSeen).length;
    const bellBadge = $("frNotifBadge");
    if (bellBadge) {
      const total = reqCount + recentNotifs;
      bellBadge.textContent = total > 9 ? "9+" : String(total);
      bellBadge.hidden = total <= 0;
    }
    const navAv = $("frBnavAv");
    if (navAv) navAv.innerHTML = avHtml(cur.avatarUrl, cur.displayName);
  }

  function renderCurrentView() {
    if (state.tab === "home") {
      renderStoriesBar();
      renderHomeFeed();
    } else if (state.tab === "search") {
      renderSearch();
    } else if (state.tab === "profile") {
      renderProfile();
    }
  }

  /* ==================== 1. Stories Bar + Creator + Viewer + Archive ==================== */
  function getActiveStoriesGrouped() {
    const cur = me();
    const cutoff = Date.now() - DAY_MS;
    const active = state.stories.filter((s) => Number(s.createdAt) >= cutoff && canViewUser(s.username));
    const map = {};
    active.forEach((s) => {
      if (!map[s.username]) map[s.username] = [];
      map[s.username].push(s);
    });
    Object.keys(map).forEach((u) => map[u].sort((a, b) => a.createdAt - b.createdAt));
    const list = [];
    if (cur && map[cur.username]) {
      list.push({ username: cur.username, items: map[cur.username], isMe: true });
      delete map[cur.username];
    }
    Object.keys(map).forEach((u) => list.push({ username: u, items: map[u], isMe: false }));
    return list;
  }

  function renderStoriesBar() {
    const bar = $("frStoriesBar");
    if (!bar) return;
    const cur = me();
    const groups = getActiveStoriesGrouped();
    const myGroup = groups.find((g) => g.isMe);
    let html = `
      <button type="button" class="fr-story-item" data-story-act="${myGroup ? "view-me" : "add"}">
        <span class="fr-story-ring ${myGroup ? "" : "is-add"}">
          <span class="fr-story-av">${avHtml(cur && cur.avatarUrl, cur ? cur.displayName : "Y")}</span>
          <span class="fr-story-plus" data-story-plus="1">+</span>
        </span>
        <span class="fr-story-name">Your Story</span>
      </button>`;
    groups.filter((g) => !g.isMe).forEach((g) => {
      const u = state.users[g.username] || { displayName: g.items[0].displayName, avatarUrl: g.items[0].avatarUrl };
      const allSeen = cur && g.items.every((it) => ensureArr(it.viewers).includes(cur.username));
      html += `
        <button type="button" class="fr-story-item" data-story-user="${esc(g.username)}">
          <span class="fr-story-ring ${allSeen ? "is-seen" : ""}">
            <span class="fr-story-av">${avHtml(u.avatarUrl, u.displayName)}</span>
          </span>
          <span class="fr-story-name">${esc(u.displayName || g.username)}</span>
        </button>`;
    });
    bar.innerHTML = html;
  }

  function openStoryViewer(items, startIdx = 0) {
    if (!items || !items.length) return;
    state.activeStoryList = items;
    state.activeStoryIdx = Math.max(0, Math.min(startIdx, items.length - 1));
    $("frStoryViewer").hidden = false;
    showActiveStory();
  }

  async function showActiveStory() {
    clearTimeout(state.storyTimer);
    const items = state.activeStoryList;
    const s = items[state.activeStoryIdx];
    if (!s) { closeStoryViewer(); return; }
    const cur = me();
    const isOwner = cur && cur.username === s.username;

    $("frSvBars").innerHTML = items.map((_, i) => `<div class="fr-sv-bar"><i style="width:${i < state.activeStoryIdx ? "100%" : "0"}"></i></div>`).join("");
    const u = state.users[s.username] || s;
    $("frSvAv").innerHTML = avHtml(u.avatarUrl || s.avatarUrl, u.displayName || s.displayName);
    $("frSvName").textContent = u.displayName || s.displayName || s.username;
    $("frSvTime").textContent = timeAgo(s.createdAt);
    $("frSvCaption").textContent = s.caption || "";
    $("frSvDelBtn").hidden = !isOwner;

    const imgEl = $("frSvImg");
    const vidEl = $("frSvVid");
    if (s.mediaType === "video") {
      imgEl.hidden = true;
      vidEl.hidden = false;
      vidEl.src = s.mediaUrl;
      vidEl.play().catch(() => {});
      state.storyDurMs = 15000;
    } else {
      vidEl.pause();
      vidEl.hidden = true;
      imgEl.hidden = false;
      imgEl.src = s.mediaUrl;
      state.storyDurMs = 5500;
    }

    const barEl = $("frSvBars").children[state.activeStoryIdx]?.querySelector("i");
    if (barEl) {
      barEl.style.transition = "none";
      barEl.style.width = "0%";
      requestAnimationFrame(() => {
        barEl.style.transition = `width ${state.storyDurMs}ms linear`;
        barEl.style.width = "100%";
      });
    }

    if (isOwner) {
      $("frSvReplyForm").hidden = true;
      $("frSvViewers").hidden = false;
      $("frSvViewers").textContent = `👁️ ${ensureArr(s.viewers).length} view${ensureArr(s.viewers).length === 1 ? "" : "s"}`;
    } else {
      $("frSvReplyForm").hidden = false;
      $("frSvViewers").hidden = true;
      // Record view
      if (cur && !ensureArr(s.viewers).includes(cur.username)) {
        const target = state.stories.find((x) => x.id === s.id);
        if (target) {
          target.viewers = [...ensureArr(target.viewers), cur.username];
          writeMeta(KEYS.STORIES, state.stories);
        }
      }
    }

    state.storyTimer = setTimeout(() => {
      if (state.activeStoryIdx < items.length - 1) {
        state.activeStoryIdx++;
        showActiveStory();
      } else {
        closeStoryViewer();
      }
    }, state.storyDurMs);
  }

  function closeStoryViewer() {
    clearTimeout(state.storyTimer);
    try { $("frSvVid").pause(); } catch {}
    $("frStoryViewer").hidden = true;
  }

  async function publishStory(e) {
    e.preventDefault();
    const cur = me();
    const file = $("frStoryFile").files && $("frStoryFile").files[0];
    const caption = ($("frStoryCaption").value || "").trim();
    const st = $("frStoryStatus");
    const btn = $("frStorySubmitBtn");
    if (!cur || !file) return;
    btn.disabled = true;
    st.textContent = "⏳ Uploading story…";
    st.hidden = false;
    try {
      const isVid = /^video\//i.test(file.type || "");
      const mediaUrl = await uploadFile("stories", file, isVid ? "mp4" : "jpg");
      if (!mediaUrl) throw new Error("Upload failed");
      const fresh = ensureArr(await readMeta(KEYS.STORIES, []));
      fresh.unshift({
        id: `st_${Date.now()}`,
        username: cur.username,
        displayName: cur.displayName,
        avatarUrl: cur.avatarUrl || "",
        mediaUrl,
        mediaType: isVid ? "video" : "image",
        caption,
        createdAt: Date.now(),
        viewers: [],
      });
      state.stories = fresh.slice(0, 300);
      await writeMeta(KEYS.STORIES, state.stories);
      $("frStoryForm").reset();
      $("frStoryModal").hidden = true;
      st.hidden = true;
      renderStoriesBar();
    } catch (err) {
      st.textContent = `⚠️ ${err.message || "Story upload failed"}`;
    } finally {
      btn.disabled = false;
    }
  }

  function openStoryArchive() {
    const cur = me();
    if (!cur) return;
    const mine = state.stories.filter((s) => s.username === cur.username).sort((a, b) => b.createdAt - a.createdAt);
    $("frArchiveTitle").textContent = `🕒 Story Archive (${mine.length})`;
    const grid = $("frArchiveGrid");
    if (!mine.length) {
      grid.innerHTML = `<p class="fr-empty" style="grid-column:1/-1;">No stories uploaded yet — tap <strong>Your Story (+)</strong> on Home!</p>`;
    } else {
      grid.innerHTML = mine.map((s, idx) => {
        const d = new Date(s.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
        return `
          <button type="button" class="fr-grid-tile" data-arch-idx="${idx}">
            ${s.mediaType === "video" ? `<video src="${esc(s.mediaUrl)}" muted playsinline preload="metadata"></video>` : `<img src="${esc(s.mediaUrl)}" alt="" loading="lazy" />`}
            <span class="fr-grid-stats">${esc(d)}</span>
          </button>`;
      }).join("");
      grid.onclick = (e) => {
        const t = e.target.closest("[data-arch-idx]");
        if (t) openStoryViewer(mine, Number(t.dataset.archIdx));
      };
    }
    $("frArchiveModal").hidden = false;
  }

  /* ==================== 2. Home Social Feed (Reels + Reposts) ==================== */
  function buildHomeFeedItems() {
    const cur = me();
    const aiList = Array.isArray(window.FR_AI_REELS) ? window.FR_AI_REELS : [];
    const mergedReels = [...state.reels, ...aiList.filter((a) => !state.reels.some((r) => r.id === a.id))];
    const visibleReels = mergedReels.filter((r) => canViewReel(r) && (!String(r.id).startsWith("tpl-") || r.isAi));
    const items = visibleReels.map((r) => ({ type: "reel", reel: r, ts: Number(r.createdAt || 0), repostedBy: null }));
    // Add reposted reels from self & followed users
    Object.values(state.users).forEach((u) => {
      if (!canViewUser(u.username)) return;
      if (cur && u.username !== cur.username && !ensureArr(cur.following).includes(u.username) && u.isPrivate) return;
      ensureArr(u.reposts).forEach((rp) => {
        const rId = typeof rp === "string" ? rp : rp.reelId;
        const rTs = typeof rp === "string" ? 0 : (rp.ts || 0);
        const found = state.reels.find((x) => x.id === rId);
        if (found && canViewReel(found)) {
          items.push({ type: "repost", reel: found, ts: rTs || Number(found.createdAt || 0), repostedBy: u });
        }
      });
    });
    return items.sort((a, b) => b.ts - a.ts);
  }

  function renderHomeFeed() {
    const wrap = $("frHomeFeed");
    if (!wrap) return;
    const cur = me();
    const items = buildHomeFeedItems();
    if (!items.length) {
      wrap.innerHTML = `<div class="fr-empty">No reels yet — tap <strong>+</strong> below to record your first reel or follow friends in <strong>Search</strong>!</div>`;
      return;
    }
    wrap.innerHTML = items.slice(0, 40).map((it) => {
      const r = it.reel;
      const author = (r.creatorUsername && state.users[r.creatorUsername]) || null;
      const avUrl = (author && author.avatarUrl) || r.creatorPhoto || "";
      const name = (author && author.displayName) || r.creatorName || "Chandragiri Family";
      const handle = r.creatorUsername ? `@${r.creatorUsername}` : "Main App";
      const likedBy = ensureArr(r.likedBy);
      const isLiked = cur && likedBy.includes(cur.username);
      const likeCount = Math.max(Number(r.likes || 0), likedBy.length);
      const isSaved = cur && ensureArr(cur.savedReels).includes(r.id);
      const isReposted = cur && ensureArr(cur.reposts).some((x) => (typeof x === "string" ? x : x.reelId) === r.id);
      const mediaHtml = r.videoUrl
        ? `<video src="${esc(r.videoUrl)}" ${state.homeMuted ? "muted" : ""} loop playsinline preload="metadata" controls></video>`
        : `<img src="${esc(r.cover || "/assets/cover-all-together.jpg")}" alt="" />`;
      return `
        <article class="fr-post-card" data-home-reel="${esc(r.id)}">
          ${it.repostedBy ? `<div class="fr-repost-banner">🔁 Reposted by @${esc(it.repostedBy.username)}</div>` : ""}
          <div class="fr-post-head">
            <button type="button" class="fr-post-author" data-open-profile="${esc(r.creatorUsername || "")}">
              <span class="fr-av-sm">${avHtml(avUrl, name)}</span>
              <div><strong>${esc(name)}</strong><small>${esc(handle)}</small></div>
            </button>
          </div>
          <div class="fr-post-media">
            ${mediaHtml}
            ${r.videoUrl ? `<button type="button" class="fr-post-mute" data-home-mute="1">${state.homeMuted ? "🔇" : "🔊"}</button>` : ""}
          </div>
          <div class="fr-post-actions">
            <div class="fr-pact-left">
              <button type="button" class="fr-pact-btn ${isLiked ? "is-on" : ""}" data-act="like" data-rid="${esc(r.id)}"><span class="fr-p-ico">${isLiked ? "❤️" : "🤍"}</span></button>
              <button type="button" class="fr-pact-btn" data-act="comment" data-rid="${esc(r.id)}"><span class="fr-p-ico">💬</span><span>${ensureArr(r.comments).length || ""}</span></button>
              <button type="button" class="fr-pact-btn ${isReposted ? "is-reposted" : ""}" data-act="repost" data-rid="${esc(r.id)}"><span class="fr-p-ico">🔁</span></button>
              <button type="button" class="fr-pact-btn" data-act="send" data-rid="${esc(r.id)}"><span class="fr-p-ico">✈️</span></button>
            </div>
            <button type="button" class="fr-pact-btn ${isSaved ? "is-saved" : ""}" data-act="save" data-rid="${esc(r.id)}"><span class="fr-p-ico">${isSaved ? "🔖" : "🏷️"}</span></button>
          </div>
          <div class="fr-post-meta">
            <button type="button" class="fr-liked-by-btn" data-act="likedby" data-rid="${esc(r.id)}">Liked by ${likeCount} ${likeCount === 1 ? "person" : "people"}</button>
            <div class="fr-post-cap"><strong>${esc(name)}</strong>${esc(r.caption || "")}</div>
            <span class="fr-post-time">${timeAgo(r.createdAt)}</span>
          </div>
        </article>`;
    }).join("");
  }

  /* ==================== 3. Social Reel Actions (Like, Liked By, Repost, Save, Send) ==================== */
  async function toggleLike(reelId) {
    const cur = me();
    if (!cur) return;
    const r = state.reels.find((x) => x.id === reelId);
    if (!r) return;
    r.likedBy = ensureArr(r.likedBy);
    if (r.likedBy.includes(cur.username)) {
      r.likedBy = r.likedBy.filter((u) => u !== cur.username);
      r.likes = Math.max(0, Number(r.likes || 1) - 1);
    } else {
      r.likedBy.push(cur.username);
      r.likes = Math.max(Number(r.likes || 0) + 1, r.likedBy.length);
      if (r.creatorUsername) pushNotif(r.creatorUsername, "like", `liked your reel`, { reelId });
    }
    await writeMeta(KEYS.REELS, state.reels);
    renderCurrentView();
  }

  function openLikedBy(reelId) {
    const r = state.reels.find((x) => x.id === reelId);
    const list = r ? ensureArr(r.likedBy) : [];
    const cur = me();
    $("frLikedByList").innerHTML = list.length
      ? list.map((uname) => {
          const u = state.users[uname] || { username: uname, displayName: uname, avatarUrl: "" };
          const btn = cur && cur.username !== uname ? renderFollowBtn(u) : "";
          return `<div class="fr-user-row"><button type="button" class="fr-user-row-main" data-open-profile="${esc(uname)}"><span class="fr-av-sm">${avHtml(u.avatarUrl, u.displayName)}</span><div><strong>${esc(u.displayName)}</strong><small>@${esc(uname)}</small></div></button>${btn}</div>`;
        }).join("")
      : `<p class="fr-empty">No likes yet — be the first to tap ❤️!</p>`;
    $("frLikedByModal").hidden = false;
  }

  async function toggleRepost(reelId) {
    const cur = me();
    if (!cur) return;
    const uRec = state.users[cur.username];
    if (!uRec) return;
    uRec.reposts = ensureArr(uRec.reposts);
    const exists = uRec.reposts.some((x) => (typeof x === "string" ? x : x.reelId) === reelId);
    if (exists) {
      uRec.reposts = uRec.reposts.filter((x) => (typeof x === "string" ? x : x.reelId) !== reelId);
    } else {
      uRec.reposts.unshift({ reelId, ts: Date.now() });
      const r = state.reels.find((x) => x.id === reelId);
      if (r && r.creatorUsername) pushNotif(r.creatorUsername, "repost", "reposted your reel", { reelId });
    }
    await writeMeta(KEYS.USERS, state.users);
    renderCurrentView();
  }

  async function toggleSaveReel(reelId) {
    const cur = me();
    if (!cur || !state.users[cur.username]) return;
    const uRec = state.users[cur.username];
    uRec.savedReels = ensureArr(uRec.savedReels);
    if (uRec.savedReels.includes(reelId)) {
      uRec.savedReels = uRec.savedReels.filter((x) => x !== reelId);
    } else {
      uRec.savedReels.unshift(reelId);
    }
    await writeMeta(KEYS.USERS, state.users);
    renderCurrentView();
  }

  async function saveSongObj(song) {
    const cur = me();
    if (!cur || !state.users[cur.username] || !song) return;
    const uRec = state.users[cur.username];
    uRec.savedSongs = ensureArr(uRec.savedSongs);
    const key = song.audioUrl || song.title || song.name;
    if (!uRec.savedSongs.some((s) => (s.audioUrl || s.title) === key)) {
      uRec.savedSongs.unshift({
        title: song.title || song.name || "Reel Audio",
        artist: song.artist || "Family reels",
        audioUrl: song.audioUrl || "",
        trimStart: Number(song.trimStart) || 0,
        trimEnd: Number(song.trimEnd) || 15,
        ts: Date.now(),
      });
      await writeMeta(KEYS.USERS, state.users);
    }
    if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast("🔖 Song saved to your Profile!");
  }

  function openSendReelSheet(reelId) {
    state.pendingShareReelId = reelId;
    const cur = me();
    const list = Object.values(state.users).filter((u) => !cur || u.username !== cur.username);
    $("frSendList").innerHTML = list.length
      ? list.map((u) => `<div class="fr-user-row"><div class="fr-user-row-main"><span class="fr-av-sm">${avHtml(u.avatarUrl, u.displayName)}</span><div><strong>${esc(u.displayName)}</strong><small>@${esc(u.username)}</small></div></div><button type="button" class="fr-follow-btn" data-send-to="${esc(u.username)}">Send ✈️</button></div>`).join("")
      : `<p class="fr-empty">No other users registered yet.</p>`;
    $("frSendModal").hidden = false;
  }

  async function sendReelToFriend(targetUsername) {
    const cur = me();
    const r = state.reels.find((x) => x.id === state.pendingShareReelId);
    if (!cur || !r || !targetUsername) return;
    await appendDmMessage(targetUsername, {
      sender: cur.username,
      type: "reel",
      reelId: r.id,
      mediaUrl: r.videoUrl || "",
      text: r.caption || `Reel by ${r.creatorName || "Family"}`,
      ts: Date.now(),
      reactions: {},
    });
    $("frSendModal").hidden = true;
    if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast(`✈️ Sent reel to @${targetUsername}!`);
  }

  /* ==================== 4. Search, Follow, Private Accounts & Activity ==================== */
  function renderFollowBtn(targetUser) {
    const cur = me();
    if (!cur || !targetUser || cur.username === targetUser.username) return "";
    const isF = ensureArr(targetUser.followers).includes(cur.username);
    const isReq = ensureArr(targetUser.followRequests).includes(cur.username);
    const label = isF ? "Following" : isReq ? "Requested" : targetUser.isPrivate ? "Request" : "Follow";
    const cls = isF ? "is-following" : isReq ? "is-requested" : "";
    return `<button type="button" class="fr-follow-btn ${cls}" data-follow-user="${esc(targetUser.username)}">${label}</button>`;
  }

  async function toggleFollow(targetUsername) {
    const cur = me();
    if (!cur || !targetUsername || cur.username === targetUsername) return;
    const meRec = state.users[cur.username];
    const tRec = state.users[targetUsername];
    if (!meRec || !tRec) return;

    if (ensureArr(tRec.followers).includes(cur.username)) {
      tRec.followers = tRec.followers.filter((x) => x !== cur.username);
      meRec.following = ensureArr(meRec.following).filter((x) => x !== targetUsername);
    } else if (ensureArr(tRec.followRequests).includes(cur.username)) {
      tRec.followRequests = tRec.followRequests.filter((x) => x !== cur.username);
    } else if (tRec.isPrivate) {
      tRec.followRequests = [...ensureArr(tRec.followRequests), cur.username];
      pushNotif(targetUsername, "follow_request", "requested to follow you");
    } else {
      tRec.followers = [...ensureArr(tRec.followers), cur.username];
      meRec.following = [...ensureArr(meRec.following), targetUsername];
      pushNotif(targetUsername, "follow", "started following you");
    }
    await writeMeta(KEYS.USERS, state.users);
    renderCurrentView();
    if (!$("frLikedByModal").hidden) $("frLikedByModal").hidden = true;
  }

  async function handleFollowRequest(fromUsername, accept) {
    const cur = me();
    if (!cur) return;
    const meRec = state.users[cur.username];
    const fromRec = state.users[fromUsername];
    if (!meRec) return;
    meRec.followRequests = ensureArr(meRec.followRequests).filter((u) => u !== fromUsername);
    if (accept && fromRec) {
      if (!ensureArr(meRec.followers).includes(fromUsername)) meRec.followers.push(fromUsername);
      if (!ensureArr(fromRec.following).includes(cur.username)) fromRec.following.push(cur.username);
      pushNotif(fromUsername, "follow_accept", "accepted your follow request");
    }
    await writeMeta(KEYS.USERS, state.users);
    renderActivityModal();
    updateBadges();
  }

  function renderSearch() {
    const q = String(($("frSearchInput") && $("frSearchInput").value) || "").trim().toLowerCase().replace(/^@/, "");
    const users = Object.values(state.users).filter((u) =>
      !q || u.username.includes(q) || u.displayName.toLowerCase().includes(q)
    );
    $("frSearchUsers").innerHTML = users.length
      ? users.map((u) => `
          <div class="fr-user-row">
            <button type="button" class="fr-user-row-main" data-open-profile="${esc(u.username)}">
              <span class="fr-av-sm">${avHtml(u.avatarUrl, u.displayName)}</span>
              <div>
                <strong>${esc(u.displayName)}${u.isPrivate ? `<span class="fr-priv-badge">🔒 Private</span>` : ""}</strong>
                <small>@${esc(u.username)}</small>
              </div>
            </button>
            ${renderFollowBtn(u)}
          </div>`).join("")
      : `<p class="fr-empty">No users match "${esc(q)}".</p>`;

    const aiList = Array.isArray(window.FR_AI_REELS) ? window.FR_AI_REELS : [];
    const merged = [...state.reels, ...aiList.filter((a) => !state.reels.some((r) => r.id === a.id))];
    const pubReels = merged.filter((r) => (!String(r.id).startsWith("tpl-") || r.isAi) && (!r.creatorUsername || !(state.users[r.creatorUsername] && state.users[r.creatorUsername].isPrivate)));
    $("frTrendingGrid").innerHTML = pubReels.slice(0, 30).map((r) => `
      <button type="button" class="fr-grid-tile ${r.aiMotion ? "fr-ai-tile" : ""}" data-jump-reel="${esc(r.id)}">
        ${r.videoUrl ? `<video src="${esc(r.videoUrl)}" muted playsinline preload="metadata"></video>` : `<img src="${esc(r.cover || "/assets/cover-all-together.jpg")}" alt="" />`}
        <span class="fr-grid-stats">${r.isAi ? "✨ " : "❤️ "}${Math.max(Number(r.likes || 0), ensureArr(r.likedBy).length)}</span>
      </button>`).join("");
  }

  function openUserProfile(username) {
    const cur = me();
    state.viewingUsername = username || (cur ? cur.username : "");
    state.profileSubTab = "posts";
    setTab("profile");
  }

  function renderProfile() {
    const cur = me();
    const targetName = state.viewingUsername || (cur && cur.username) || "";
    const u = state.users[targetName] || (cur && cur.username === targetName ? cur : null);
    if (!u) return;
    const isMe = cur && cur.username === u.username;
    const allowed = isMe || canViewUser(u.username);
    const myReels = state.reels.filter((r) => r.creatorUsername === u.username || (!r.creatorUsername && r.creatorName === u.displayName));

    $("frProfHdrName").textContent = `@${u.username}${u.isPrivate ? " 🔒" : ""}`;
    $("frProfAvIn").innerHTML = avHtml(u.avatarUrl, u.displayName);
    $("frProfReelsCnt").textContent = String(myReels.length);
    $("frProfFollowersCnt").textContent = String(ensureArr(u.followers).length);
    $("frProfFollowingCnt").textContent = String(ensureArr(u.following).length);
    $("frProfDisplayName").textContent = u.displayName;
    $("frProfHandle").textContent = `@${u.username}${u.isPrivate ? " • Private Account" : " • Public Account"}`;
    $("frProfBio").textContent = u.bio || (isMe ? "Tap Edit Profile to add a bio." : "");

    $("frProfBtns").innerHTML = isMe
      ? `<button type="button" class="fr-prof-btn" id="frEditProfBtn">✏️ Edit Profile</button>
         <button type="button" class="fr-prof-btn fr-prof-btn--gold" id="frArchiveBtn">🕒 Story Archive</button>
         <button type="button" class="fr-prof-btn" id="frProfSwitchBtn">⇄ Account</button>`
      : `${renderFollowBtn(u)}<button type="button" class="fr-prof-btn" data-dm-start="${esc(u.username)}">💬 Message</button>`;

    const content = $("frProfContent");
    if (!allowed) {
      $("frProfTabs").hidden = true;
      content.innerHTML = `
        <div class="fr-private-lock">
          <div class="fr-lock-ico">🔒</div>
          <h3>This Account is Private</h3>
          <p>Follow @${esc(u.username)} to see their reels, reposts, and stories.</p>
          ${renderFollowBtn(u)}
        </div>`;
      return;
    }

    $("frProfTabs").hidden = false;
    document.querySelectorAll("[data-prof-tab]").forEach((b) => b.classList.toggle("active", b.dataset.profTab === state.profileSubTab));
    if (state.profileSubTab === "posts") {
      content.innerHTML = myReels.length
        ? `<div class="fr-grid-3">${myReels.map((r) => `<button type="button" class="fr-grid-tile" data-jump-reel="${esc(r.id)}">${r.videoUrl ? `<video src="${esc(r.videoUrl)}" muted playsinline preload="metadata"></video>` : `<img src="${esc(r.cover || "/assets/cover-all-together.jpg")}" alt="" />`}<span class="fr-grid-stats">❤️ ${Math.max(Number(r.likes || 0), ensureArr(r.likedBy).length)}</span></button>`).join("")}</div>`
        : `<p class="fr-empty">No reels posted yet.</p>`;
    } else if (state.profileSubTab === "reposts") {
      const rep = ensureArr(u.reposts).map((rp) => state.reels.find((x) => x.id === (typeof rp === "string" ? rp : rp.reelId))).filter(Boolean);
      content.innerHTML = rep.length
        ? `<div class="fr-grid-3">${rep.map((r) => `<button type="button" class="fr-grid-tile" data-jump-reel="${esc(r.id)}">${r.videoUrl ? `<video src="${esc(r.videoUrl)}" muted playsinline preload="metadata"></video>` : `<img src="${esc(r.cover || "/assets/cover-all-together.jpg")}" alt="" />`}<span class="fr-grid-stats">🔁</span></button>`).join("")}</div>`
        : `<p class="fr-empty">No reposts yet.</p>`;
    } else {
      const savedR = ensureArr(u.savedReels).map((id) => state.reels.find((x) => x.id === id)).filter(Boolean);
      const savedS = ensureArr(u.savedSongs);
      content.innerHTML = `
        <div class="fr-sec-lbl">Saved Reels (${savedR.length})</div>
        ${savedR.length ? `<div class="fr-grid-3">${savedR.map((r) => `<button type="button" class="fr-grid-tile" data-jump-reel="${esc(r.id)}">${r.videoUrl ? `<video src="${esc(r.videoUrl)}" muted playsinline preload="metadata"></video>` : `<img src="${esc(r.cover || "/assets/cover-all-together.jpg")}" alt="" />`}<span class="fr-grid-stats">🔖</span></button>`).join("")}</div>` : `<p class="fr-empty">Bookmark reels with 🔖 to save them here.</p>`}
        <div class="fr-sec-lbl">Saved Songs (${savedS.length})</div>
        <div class="fr-saved-songs">
          ${savedS.length ? savedS.map((s, idx) => `<div class="fr-song-row"><div><strong>🎵 ${esc(s.title)}</strong><small>${esc(s.artist || "Family reels")}</small></div><button type="button" class="fr-follow-btn" data-use-saved-song="${idx}">Use Song</button></div>`).join("") : `<p class="fr-empty">Save songs inside "Use This Sound" to reuse anytime.</p>`}
        </div>`;
    }
  }

  function renderActivityModal() {
    const cur = me();
    if (!cur) return;
    const reqs = ensureArr(cur.followRequests);
    const mine = state.notifs.filter((n) => n.to === cur.username).slice(0, 30);
    $("frActivityList").innerHTML = `
      ${reqs.length ? `<div class="fr-sec-lbl">Follow Requests (${reqs.length})</div>` + reqs.map((un) => {
        const u = state.users[un] || { displayName: un, avatarUrl: "" };
        return `<div class="fr-user-row"><div class="fr-user-row-main"><span class="fr-av-sm">${avHtml(u.avatarUrl, u.displayName)}</span><div><strong>${esc(u.displayName)}</strong><small>@${esc(un)}</small></div></div><div class="fr-req-btns"><button type="button" class="fr-req-accept" data-req-acc="${esc(un)}">Accept</button><button type="button" class="fr-req-decline" data-req-dec="${esc(un)}">Decline</button></div></div>`;
      }).join("") : ""}
      <div class="fr-sec-lbl">Recent Activity</div>
      ${mine.length ? mine.map((n) => `<div class="fr-user-row"><div class="fr-user-row-main"><span class="fr-av-sm">${avHtml(n.fromAvatar, n.fromName)}</span><div><strong>${esc(n.fromName || n.from)}</strong><small>${esc(n.text)} • ${timeAgo(n.ts)}</small></div></div></div>`).join("") : `<p class="fr-empty">You're all caught up!</p>`}`;
  }

  /* ==================== 5. Direct Messages + Voice Notes + Shared Reels + Reactions ==================== */
  async function appendDmMessage(otherUsername, msg) {
    const cur = me();
    if (!cur || !otherUsername) return;
    const tid = threadId(cur.username, otherUsername);
    const fresh = await readMeta(KEYS.DMS, {});
    const box = (fresh && typeof fresh === "object") ? fresh : {};
    if (!box[tid]) box[tid] = { id: tid, participants: [cur.username, otherUsername].sort(), messages: [] };
    const fullMsg = { id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, reactions: {}, ...msg };
    box[tid].messages = [...ensureArr(box[tid].messages), fullMsg].slice(-150);
    state.dms = box;
    await writeMeta(KEYS.DMS, box);
    pushNotif(otherUsername, "dm", msg.type === "reel" ? "sent you a reel" : msg.type === "voice" ? "sent a voice message" : "sent you a message");
  }

  function openDmInbox() {
    state.activeDmUser = "";
    $("frDmOverlay").hidden = false;
    $("frDmInboxPane").hidden = false;
    $("frDmChatPane").hidden = true;
    renderDmInbox();
  }

  function renderDmInbox() {
    const cur = me();
    if (!cur) return;
    const q = String(($("frDmSearch") && $("frDmSearch").value) || "").trim().toLowerCase().replace(/^@/, "");
    const existingThreads = Object.values(state.dms)
      .filter((t) => ensureArr(t.participants).includes(cur.username))
      .sort((a, b) => ((b.messages?.slice(-1)[0]?.ts || 0) - (a.messages?.slice(-1)[0]?.ts || 0)));

    const people = Object.values(state.users).filter((u) => u.username !== cur.username && (!q || u.username.includes(q) || u.displayName.toLowerCase().includes(q)));
    const seen = new Set();
    let html = "";
    existingThreads.forEach((t) => {
      const other = t.participants.find((p) => p !== cur.username);
      if (!other || (q && !other.includes(q))) return;
      seen.add(other);
      const u = state.users[other] || { username: other, displayName: other, avatarUrl: "" };
      const last = (t.messages || []).slice(-1)[0];
      const preview = !last ? "Say hi!" : last.type === "reel" ? "🎞️ Shared a reel" : last.type === "voice" ? "🎤 Voice note" : last.type === "image" ? "📸 Photo" : last.type === "video" ? "🎥 Video" : last.text;
      html += `<button type="button" class="fr-dm-thread-row" data-dm-open="${esc(other)}"><span class="fr-av-sm">${avHtml(u.avatarUrl, u.displayName)}</span><div><strong>${esc(u.displayName)}</strong><small>${esc(preview)}</small></div></button>`;
    });
    people.filter((u) => !seen.has(u.username)).forEach((u) => {
      html += `<button type="button" class="fr-dm-thread-row" data-dm-open="${esc(u.username)}"><span class="fr-av-sm">${avHtml(u.avatarUrl, u.displayName)}</span><div><strong>${esc(u.displayName)}</strong><small>Start chat • @${esc(u.username)}</small></div></button>`;
    });
    $("frDmList").innerHTML = html || `<p class="fr-empty">No contacts yet.</p>`;
  }

  function openChatWith(username) {
    state.activeDmUser = username;
    state.activeReactMsgId = "";
    const u = state.users[username] || { username, displayName: username, avatarUrl: "" };
    $("frDmInboxPane").hidden = true;
    $("frDmChatPane").hidden = false;
    $("frChatAv").innerHTML = avHtml(u.avatarUrl, u.displayName);
    $("frChatName").textContent = u.displayName;
    $("frChatHandle").textContent = `@${username}`;
    $("frDmOverlay").hidden = false;
    renderChatMessages();
  }

  function renderChatMessages() {
    const cur = me();
    const wrap = $("frChatMsgs");
    if (!cur || !state.activeDmUser || !wrap) return;
    const tid = threadId(cur.username, state.activeDmUser);
    const msgs = ensureArr(state.dms[tid] && state.dms[tid].messages);
    wrap.innerHTML = msgs.length
      ? msgs.map((m) => {
          const isMe = m.sender === cur.username;
          const reactMap = m.reactions && typeof m.reactions === "object" ? m.reactions : {};
          const pills = Object.values(reactMap).join(" ");
          let body = "";
          if (m.type === "reel") {
            body = `<button type="button" class="fr-msg-reel-card" data-jump-reel="${esc(m.reelId || "")}">${m.mediaUrl ? `<video src="${esc(m.mediaUrl)}" muted playsinline preload="metadata"></video>` : ""}<div class="fr-msg-reel-cap">▶ ${esc(m.text || "Watch Shared Reel")}</div></button>`;
          } else if (m.type === "image") {
            body = `<img src="${esc(m.mediaUrl)}" class="fr-msg-media" alt="" />`;
          } else if (m.type === "video") {
            body = `<video src="${esc(m.mediaUrl)}" class="fr-msg-media" controls playsinline></video>`;
          } else if (m.type === "voice") {
            body = `<audio src="${esc(m.mediaUrl)}" controls style="max-width:210px;height:34px;"></audio>`;
          } else {
            body = `<div class="fr-msg-bubble">${esc(m.text)}</div>`;
          }
          const bar = state.activeReactMsgId === m.id
            ? `<div class="fr-react-bar">${REACTIONS.map((em) => `<button type="button" data-pick-react="${esc(m.id)}:${em}">${em}</button>`).join("")}</div>`
            : "";
          return `
            <div class="fr-msg-row ${isMe ? "is-me" : ""}" data-msg-id="${esc(m.id)}">
              ${bar}
              <div class="fr-msg-wrap">
                ${body}
                <button type="button" class="fr-react-trigger" data-toggle-react="${esc(m.id)}" title="React">😊</button>
              </div>
              ${pills ? `<span class="fr-react-pills">${pills}</span>` : ""}
            </div>`;
        }).join("")
      : `<p class="fr-empty">Send the first message or share a reel! 💬</p>`;
    wrap.scrollTop = wrap.scrollHeight;
  }

  async function toggleReaction(msgId, emoji) {
    const cur = me();
    if (!cur || !state.activeDmUser) return;
    const tid = threadId(cur.username, state.activeDmUser);
    const msgs = ensureArr(state.dms[tid] && state.dms[tid].messages);
    const m = msgs.find((x) => x.id === msgId);
    if (!m) return;
    m.reactions = m.reactions && typeof m.reactions === "object" ? m.reactions : {};
    if (m.reactions[cur.username] === emoji) delete m.reactions[cur.username];
    else m.reactions[cur.username] = emoji;
    state.activeReactMsgId = "";
    await writeMeta(KEYS.DMS, state.dms);
    renderChatMessages();
  }

  async function sendChatText(e) {
    e.preventDefault();
    const inp = $("frChatInput");
    const txt = (inp.value || "").trim();
    if (!txt || !state.activeDmUser) return;
    inp.value = "";
    const cur = me();
    await appendDmMessage(state.activeDmUser, { sender: cur.username, type: "text", text: txt });
    renderChatMessages();
  }

  async function sendChatMedia(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f || !state.activeDmUser) return;
    const cur = me();
    const isVid = /^video\//i.test(f.type || "");
    const url = await uploadFile("dms", f, isVid ? "mp4" : "jpg");
    if (url) {
      await appendDmMessage(state.activeDmUser, { sender: cur.username, type: isVid ? "video" : "image", mediaUrl: url, text: "" });
      renderChatMessages();
    }
  }

  async function toggleVoiceRecord() {
    const btn = $("frChatMicBtn");
    if (state.mediaRec && state.mediaRec.state === "recording") {
      state.mediaRec.stop();
      btn.classList.remove("is-rec");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      state.recChunks = [];
      const rec = new MediaRecorder(stream);
      state.mediaRec = rec;
      rec.ondataavailable = (ev) => { if (ev.data.size > 0) state.recChunks.push(ev.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(state.recChunks, { type: "audio/webm" });
        const url = await uploadFile("dms", blob, "webm");
        if (url && state.activeDmUser) {
          await appendDmMessage(state.activeDmUser, { sender: me().username, type: "voice", mediaUrl: url, text: "Voice message" });
          renderChatMessages();
        }
      };
      rec.start();
      btn.classList.add("is-rec");
    } catch {
      alert("Microphone permission is needed to record voice notes.");
    }
  }

  function jumpToReel(reelId) {
    $("frDmOverlay").hidden = true;
    $("frArchiveModal").hidden = true;
    setTab("reels");
    const feed = $("reelsFeed");
    if (feed && reelId) {
      setTimeout(() => {
        const slide = feed.querySelector(`[data-reel-id="${reelId}"]`);
        if (slide) slide.scrollIntoView({ behavior: "smooth" });
      }, 120);
    }
  }

  function onAuthChange(user) {
    if (user) {
      state.viewingUsername = user.username;
      setTab("home");
      syncAll();
      startRealtime();
    }
  }

  function init() {
    const cur = me();
    document.body.setAttribute("data-fr-active-tab", cur ? "home" : "reels");

    // 5-Tab Bottom Bar
    document.querySelectorAll("[data-fr-nav]").forEach((btn) => {
      btn.addEventListener("click", () => setTab(btn.dataset.frNav));
    });

    // Stories
    $("frStoriesBar")?.addEventListener("click", (e) => {
      if (e.target.closest("[data-story-plus]") || e.target.closest('[data-story-act="add"]')) {
        $("frStoryModal").hidden = false;
        return;
      }
      if (e.target.closest('[data-story-act="view-me"]')) {
        const mine = getActiveStoriesGrouped().find((g) => g.isMe);
        if (mine) openStoryViewer(mine.items, 0);
        return;
      }
      const uBtn = e.target.closest("[data-story-user]");
      if (uBtn) {
        const g = getActiveStoriesGrouped().find((x) => x.username === uBtn.dataset.storyUser);
        if (g) openStoryViewer(g.items, 0);
      }
    });
    $("frStoryForm")?.addEventListener("submit", publishStory);
    $("frStoryClose")?.addEventListener("click", () => { $("frStoryModal").hidden = true; });
    $("frStoryBackdrop")?.addEventListener("click", () => { $("frStoryModal").hidden = true; });
    $("frSvCloseBtn")?.addEventListener("click", closeStoryViewer);
    $("frSvPrevZone")?.addEventListener("click", () => {
      if (state.activeStoryIdx > 0) { state.activeStoryIdx--; showActiveStory(); }
    });
    $("frSvNextZone")?.addEventListener("click", () => {
      if (state.activeStoryIdx < state.activeStoryList.length - 1) { state.activeStoryIdx++; showActiveStory(); }
      else closeStoryViewer();
    });
    $("frSvDelBtn")?.addEventListener("click", async () => {
      const s = state.activeStoryList[state.activeStoryIdx];
      if (!s) return;
      state.stories = state.stories.filter((x) => x.id !== s.id);
      await writeMeta(KEYS.STORIES, state.stories);
      closeStoryViewer();
      renderStoriesBar();
      if (!$("frArchiveModal").hidden) openStoryArchive();
    });
    $("frSvReplyForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const s = state.activeStoryList[state.activeStoryIdx];
      const inp = $("frSvReplyInput");
      const txt = (inp.value || "").trim();
      if (!s || !txt) return;
      await appendDmMessage(s.username, { sender: me().username, type: "story_reply", text: `Replied to story: ${txt}` });
      inp.value = "";
      if (window.CF_VIDEO_SAVE) window.CF_VIDEO_SAVE.showSaveToast("Reply sent in DM!");
    });
    $("frArchiveClose")?.addEventListener("click", () => { $("frArchiveModal").hidden = true; });
    $("frArchiveBackdrop")?.addEventListener("click", () => { $("frArchiveModal").hidden = true; });

    // Home Feed Delegated Actions
    $("frHomeFeed")?.addEventListener("click", (e) => {
      if (e.target.closest("[data-home-mute]")) {
        state.homeMuted = !state.homeMuted;
        renderHomeFeed();
        return;
      }
      const pBtn = e.target.closest("[data-open-profile]");
      if (pBtn && pBtn.dataset.openProfile) { openUserProfile(pBtn.dataset.openProfile); return; }
      const actBtn = e.target.closest("[data-act]");
      if (!actBtn) return;
      const rid = actBtn.dataset.rid;
      const act = actBtn.dataset.act;
      if (act === "like") toggleLike(rid);
      else if (act === "likedby") openLikedBy(rid);
      else if (act === "repost") toggleRepost(rid);
      else if (act === "save") toggleSaveReel(rid);
      else if (act === "send") openSendReelSheet(rid);
      else if (act === "comment") {
        const trigger = document.querySelector(`[data-comment-reel="${rid}"]`);
        if (trigger) trigger.click();
        else jumpToReel(rid);
      }
    });

    // Search & Profile Delegated Events
    $("frSearchInput")?.addEventListener("input", renderSearch);
    document.body.addEventListener("click", (e) => {
      const fBtn = e.target.closest("[data-follow-user]");
      if (fBtn) { toggleFollow(fBtn.dataset.followUser); return; }
      const pBtn = e.target.closest("[data-open-profile]");
      if (pBtn && pBtn.dataset.openProfile && !e.target.closest("#frHomeFeed")) { openUserProfile(pBtn.dataset.openProfile); return; }
      const jBtn = e.target.closest("[data-jump-reel]");
      if (jBtn) { jumpToReel(jBtn.dataset.jumpReel); return; }
      const dmStart = e.target.closest("[data-dm-start]");
      if (dmStart) { openChatWith(dmStart.dataset.dmStart); return; }
      const sendTo = e.target.closest("[data-send-to]");
      if (sendTo) { sendReelToFriend(sendTo.dataset.sendTo); return; }
      const reqAcc = e.target.closest("[data-req-acc]");
      if (reqAcc) { handleFollowRequest(reqAcc.dataset.reqAcc, true); return; }
      const reqDec = e.target.closest("[data-req-dec]");
      if (reqDec) { handleFollowRequest(reqDec.dataset.reqDec, false); return; }
      const savedSong = e.target.closest("[data-use-saved-song]");
      if (savedSong) {
        const cur = me();
        const s = cur && ensureArr(cur.savedSongs)[Number(savedSong.dataset.useSavedSong)];
        if (s && window.CF_REELS_CAMERA) {
          setTab("reels");
          window.CF_REELS_CAMERA.open({ name: s.title, artist: s.artist, audioUrl: s.audioUrl, trimStart: s.trimStart, trimEnd: s.trimEnd });
        }
        return;
      }
      if (e.target.id === "frEditProfBtn") {
        const cur = me();
        $("frEditDisplay").value = cur.displayName || "";
        $("frEditBio").value = cur.bio || "";
        $("frEditPrivate").checked = Boolean(cur.isPrivate);
        $("frEditProfModal").hidden = false;
      } else if (e.target.id === "frArchiveBtn") {
        openStoryArchive();
      } else if (e.target.id === "frProfSwitchBtn") {
        $("frAccountModal").hidden = false;
      }
    });

    document.querySelectorAll("[data-prof-tab]").forEach((b) => {
      b.addEventListener("click", () => { state.profileSubTab = b.dataset.profTab; renderProfile(); });
    });

    // Edit Profile Save
    $("frEditProfForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const cur = me();
      if (!cur || !state.users[cur.username]) return;
      const rec = state.users[cur.username];
      rec.displayName = ($("frEditDisplay").value || "").trim() || rec.displayName;
      rec.bio = ($("frEditBio").value || "").trim();
      rec.isPrivate = Boolean($("frEditPrivate").checked);
      await writeMeta(KEYS.USERS, state.users);
      if (window.FR_AUTH && typeof window.FR_AUTH.saveSession === "function") window.FR_AUTH.saveSession(rec);
      $("frEditProfModal").hidden = true;
      renderProfile();
    });
    $("frEditProfClose")?.addEventListener("click", () => { $("frEditProfModal").hidden = true; });
    $("frEditProfBackdrop")?.addEventListener("click", () => { $("frEditProfModal").hidden = true; });

    // Top-right Home Header Buttons (Activity + DMs)
    $("frOpenNotifsBtn")?.addEventListener("click", () => {
      state.lastNotifSeen = Date.now();
      renderActivityModal();
      updateBadges();
      $("frActivityModal").hidden = false;
    });
    $("frActivityClose")?.addEventListener("click", () => { $("frActivityModal").hidden = true; });
    $("frActivityBackdrop")?.addEventListener("click", () => { $("frActivityModal").hidden = true; });
    $("frLikedByClose")?.addEventListener("click", () => { $("frLikedByModal").hidden = true; });
    $("frLikedByBackdrop")?.addEventListener("click", () => { $("frLikedByModal").hidden = true; });
    $("frSendClose")?.addEventListener("click", () => { $("frSendModal").hidden = true; });
    $("frSendBackdrop")?.addEventListener("click", () => { $("frSendModal").hidden = true; });

    // Save Song button inside existing Sound Drawer
    $("frSaveSongBtn")?.addEventListener("click", () => {
      saveSongObj({
        title: $("reelsSoundTitle")?.textContent || "Reel Audio",
        artist: $("reelsSoundArtist")?.textContent || "Family reels",
        audioUrl: window.FR_LAST_SOUND_URL || "",
      });
    });

    // Add Story choice inside existing + Create sheet
    $("frChoiceStoryBtn")?.addEventListener("click", () => {
      $("reelsCreateChoiceModal").hidden = true;
      $("frStoryModal").hidden = false;
    });

    // Following | For You scope on Reels tab
    document.querySelectorAll("[data-fr-scope]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.reelsScope = btn.dataset.frScope;
        document.querySelectorAll("[data-fr-scope]").forEach((b) => b.classList.toggle("active", b === btn));
        // Filter visible slides inside #reelsFeed
        const cur = me();
        document.querySelectorAll("#reelsFeed .reel-slide").forEach((sl) => {
          const rid = sl.dataset.reelId;
          const r = state.reels.find((x) => x.id === rid);
          if (!r) return;
          const okPrivacy = canViewReel(r);
          const okScope = state.reelsScope === "foryou" || (cur && (r.creatorUsername === cur.username || ensureArr(cur.following).includes(r.creatorUsername)));
          sl.style.display = okPrivacy && okScope ? "" : "none";
        });
      });
    });

    // DMs & Emoji Reactions
    $("frOpenDmBtn")?.addEventListener("click", openDmInbox);
    $("frDmCloseBtn")?.addEventListener("click", () => { $("frDmOverlay").hidden = true; });
    $("frDmBackBtn")?.addEventListener("click", openDmInbox);
    $("frDmSearch")?.addEventListener("input", renderDmInbox);
    $("frDmList")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dm-open]");
      if (btn) openChatWith(btn.dataset.dmOpen);
    });
    $("frChatForm")?.addEventListener("submit", sendChatText);
    $("frChatMediaInput")?.addEventListener("change", sendChatMedia);
    $("frChatMicBtn")?.addEventListener("click", toggleVoiceRecord);
    $("frChatMsgs")?.addEventListener("click", (e) => {
      const pick = e.target.closest("[data-pick-react]");
      if (pick) {
        const [mid, em] = pick.dataset.pickReact.split(":");
        toggleReaction(mid, em);
        return;
      }
      const tog = e.target.closest("[data-toggle-react]");
      if (tog) {
        const id = tog.dataset.toggleReact;
        state.activeReactMsgId = state.activeReactMsgId === id ? "" : id;
        renderChatMessages();
      }
    });

    if (cur) {
      setTab("home");
      syncAll();
      startRealtime();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  return {
    onAuthChange,
    setTab,
    canViewReel,
    toggleLike,
    toggleRepost,
    toggleSaveReel,
    openSendReelSheet,
    openLikedBy,
    openUserProfile,
    saveSongObj,
    syncAll,
  };
})();
