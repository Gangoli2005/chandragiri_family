/**
 * Chandragiri Family — Celebratory Unified Photo Gallery
 * - Auto-aggregates ALL photos across portraits, 6 branches, events, festivals,
 *   chat photos, reel covers & direct cloud uploads (`cf_gallery_uploads_v1`)
 * - 3 Switchable Layouts: Masonry Grid | Scrapbook Polaroid Wall | Timeline Story
 * - Live Search + Category Pill Counts + Heart Reactions (synced in Supabase)
 * - Full-Screen Musical Ken Burns Slideshow
 * - Lightbox Creative Dock: Like, Make Card, Make Reel, Download & WhatsApp!
 */
(function () {
  "use strict";

  const META_UPLOADS_KEY = "cf_gallery_uploads_v1";
  const META_LIKES_KEY = "cf_gallery_likes_v1";

  const STATIC_BRANCH_COVERS = [
    { url: "assets/cover-all-together.jpg", title: "All Together — Chandragiri Family", sub: "Family Group Portrait", cat: "branches", group: "Family Reunions" },
    { url: "assets/family-founders.jpg", title: "Elders Heritage — Founders", sub: "Manikam, Gunasundaramma & Gowramma", cat: "branches", group: "Elders & Heritage" },
    { url: "assets/cover-kalyani-seenu.jpg", title: "Kalyani & Seenu Family", sub: "Jayashankar, Ramcharan", cat: "branches", group: "6 Family Branches" },
    { url: "assets/cover-radha-balaji.jpg", title: "Radha & Balaji Family", sub: "Divyasree, Gangoli", cat: "branches", group: "6 Family Branches" },
    { url: "assets/cover-kanaka-subramanyam.jpg", title: "Kanaka & Subramanyam Family", sub: "Yaswanth, Rakshitha", cat: "branches", group: "6 Family Branches" },
    { url: "assets/cover-venky-kalavathi.jpg", title: "Venkatesh & Kalavathi Family", sub: "Puneeth, Mahi", cat: "branches", group: "6 Family Branches" },
    { url: "assets/cover-nandini-anandh.jpg", title: "Nandhini & Anandh Family", sub: "Dhanush, Madhav", cat: "branches", group: "6 Family Branches" },
    { url: "assets/cover-kumari-ashok.jpg", title: "Kumari & Ashok Family", sub: "Yuvan, Koushal", cat: "branches", group: "6 Family Branches" },
  ];

  const STATIC_EVENT_ASSETS = [
    { url: "assets/hero-banner.jpg", title: "Chandragiri Family Courtyard", sub: "Festive Banner", cat: "festivals", group: "Sankranti & Festivals" },
    { url: "assets/cards/card-birthday.jpg", title: "Birthday Theme Art", sub: "Celebration", cat: "events", group: "Birthdays & Weddings" },
    { url: "assets/cards/card-anniversary.jpg", title: "Anniversary Theme Art", sub: "Celebration", cat: "events", group: "Birthdays & Weddings" },
    { url: "assets/cards/card-festival.jpg", title: "Telugu Festival Art", sub: "Festivals", cat: "festivals", group: "Sankranti & Festivals" },
    { url: "assets/cards/card-welcome.jpg", title: "Family Welcome Art", sub: "Ceremony", cat: "events", group: "Birthdays & Weddings" },
    { url: "assets/cards/bday-1-royal-blue-gold.jpg", title: "Royal Blue & Gold Birthday", sub: "Celebration", cat: "events", group: "Birthdays & Weddings" },
    { url: "assets/cards/bday-2-rose-pink-gold.jpg", title: "Rose Pink & Gold Birthday", sub: "Celebration", cat: "events", group: "Birthdays & Weddings" },
    { url: "assets/cards/bday-3-emerald-gold.jpg", title: "Emerald & Gold Birthday", sub: "Celebration", cat: "events", group: "Birthdays & Weddings" },
    { url: "assets/cards/bday-5-marigold-festive.jpg", title: "Marigold Festive Birthday", sub: "Festival Style", cat: "festivals", group: "Sankranti & Festivals" },
  ];

  const CAT_LABELS = {
    all: "All Memories",
    members: "Family Portraits",
    branches: "6 Branches",
    events: "Birthdays & Weddings",
    festivals: "Festivals",
    uploads: "Uploaded Photos",
  };

  const $ = (id) => document.getElementById(id);
  const state = {
    allPhotos: [],
    filtered: [],
    cat: "all",
    view: "masonry",
    search: "",
    likes: {}, // key -> count
    likedKeys: new Set(),
    lbIdx: 0,
    spotIdx: 0,
    ssIdx: 0,
    ssTimer: null,
    ssMusicOn: true,
    ssCtx: null,
    ssNoteTimer: null,
    sb: null,
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function normKey(url) {
    return String(url || "").trim().replace(/^\.\//, "").replace(/^\/+/, "").split("?")[0].toLowerCase();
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

  function pushUnique(map, item) {
    const u = String((item && item.url) || "").trim();
    if (!u || /^data:image\/svg/i.test(u) || /^blob:/i.test(u)) return;
    const key = normKey(u);
    if (!key || map.has(key)) return;
    map.set(key, {
      key,
      url: u,
      title: String(item.title || "Family Memory"),
      sub: String(item.sub || ""),
      cat: item.cat || "uploads",
      group: item.group || "2027 Shared Memories",
    });
  }

  async function collectAllPhotos() {
    const map = new Map();

    // 1. Synced Member Portraits
    const roster = Array.isArray(window.CF_ROSTER) ? window.CF_ROSTER : [];
    const getPhoto = window.CF_MEMBER_PHOTOS && window.CF_MEMBER_PHOTOS.getPhoto
      ? (id) => window.CF_MEMBER_PHOTOS.getPhoto(id, "")
      : () => "";
    roster.forEach((m) => {
      const p = getPhoto(m.id);
      if (p) pushUnique(map, { url: p, title: `${m.nameEn}${m.nameTe ? ` (${m.nameTe})` : ""}`, sub: m.branch || "Family Member", cat: "members", group: "Family Portraits" });
    });

    // 2. Branch Covers
    STATIC_BRANCH_COVERS.forEach((i) => pushUnique(map, i));

    // 3. Events, Anniversaries & Festivals
    const cal = window.CF_CELEBRATIONS || {};
    (cal.birthdays || []).forEach((b) => { if (b.photoUrl) pushUnique(map, { url: b.photoUrl, title: `🎂 ${b.nameEn}`, sub: "Birthday", cat: "events", group: "Birthdays & Weddings" }); });
    (cal.occasions || []).forEach((o) => { if (o.photoUrl) pushUnique(map, { url: o.photoUrl, title: `💍 ${o.nameEn}`, sub: "Anniversary", cat: "events", group: "Birthdays & Weddings" }); });
    (cal.festivals || []).forEach((f) => { if (f.photoUrl) pushUnique(map, { url: f.photoUrl, title: `🪔 ${f.nameEn}`, sub: "Festival", cat: "festivals", group: "Sankranti & Festivals" }); });
    STATIC_EVENT_ASSETS.forEach((i) => pushUnique(map, i));

    // 4. Supabase Cloud Uploads, Chat Photos, Reel Covers & Likes
    try {
      const sb = getSupabase();
      if (sb) {
        const { data: rows } = await sb
          .from(getCfg().metaTable)
          .select("key,value")
          .in("key", [META_UPLOADS_KEY, META_LIKES_KEY, "cf_chat_messages_v1", "cf_reels_v1", "member_portraits_v1"]);
        (rows || []).forEach((row) => {
          if (row.key === META_LIKES_KEY && row.value && typeof row.value === "object") {
            state.likes = row.value;
          } else if (row.key === META_UPLOADS_KEY && Array.isArray(row.value)) {
            row.value.forEach((u) => {
              if (u && u.url) pushUnique(map, { url: u.url, title: u.caption || "Family Memory", sub: u.branch || "Shared Photo", cat: "uploads", group: "2027 Uploaded Memories" });
            });
          } else if (row.key === "member_portraits_v1" && row.value && typeof row.value === "object") {
            Object.entries(row.value).forEach(([k, v]) => {
              if (v) pushUnique(map, { url: v, title: k.replace(/^(couple|member)-/i, "").replace(/-/g, " "), sub: "Portrait", cat: "members", group: "Family Portraits" });
            });
          } else if (row.key === "cf_chat_messages_v1" && Array.isArray(row.value)) {
            row.value.forEach((m) => {
              if (m && !m.deleted && m.imageUrl) pushUnique(map, { url: m.imageUrl, title: m.text || `Shared by ${m.senderName || "Family"}`, sub: "Chat Memory", cat: "uploads", group: "2027 Uploaded Memories" });
            });
          } else if (row.key === "cf_reels_v1" && Array.isArray(row.value)) {
            row.value.forEach((r) => {
              if (r && r.cover) pushUnique(map, { url: r.cover, title: r.caption || r.creatorName || "Family Reel", sub: "Reel Cover", cat: "uploads", group: "2027 Uploaded Memories" });
            });
          }
        });
      }
    } catch {}

    state.allPhotos = [...map.values()];
    render();
  }

  function cardMarkup(p, idx) {
    const lc = Number(state.likes[p.key] || 0);
    const liked = state.likedKeys.has(p.key);
    return `
      <article class="gal-card" data-gal-idx="${idx}">
        <div class="gal-card-media">
          <img src="${esc(p.url)}" alt="${esc(p.title)}" loading="lazy" />
          <button type="button" class="gal-heart-fab ${liked ? "is-liked" : ""}" data-gal-like="${esc(p.key)}" aria-label="Like photo">
            ${liked ? "❤️" : "🤍"}${lc > 0 ? ` <span>${lc}</span>` : ""}
          </button>
        </div>
        <div class="gal-card-info">
          <strong>${esc(p.title)}</strong>
          <small>${esc(p.sub)}</small>
        </div>
      </article>`;
  }

  function render() {
    const counts = { all: state.allPhotos.length, members: 0, branches: 0, events: 0, festivals: 0, uploads: 0 };
    state.allPhotos.forEach((p) => { if (counts[p.cat] !== undefined) counts[p.cat]++; });
    document.querySelectorAll("[data-gal-cat]").forEach((b) => {
      const c = b.dataset.galCat;
      b.textContent = `${CAT_LABELS[c]} (${counts[c] || 0})`;
      b.classList.toggle("active", c === state.cat);
    });

    const q = state.search.trim().toLowerCase();
    state.filtered = state.allPhotos.filter((p) => {
      if (state.cat !== "all" && p.cat !== state.cat) return false;
      if (q && !`${p.title} ${p.sub} ${p.group}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const grid = $("galGrid");
    const status = $("galStatus");
    grid.className = `gal-grid view-${state.view}`;
    if (!state.filtered.length) {
      grid.innerHTML = "";
      if (status) { status.textContent = "No matching memories found — try another filter or tap + Add Photos!"; status.hidden = false; }
      return;
    }
    if (status) status.hidden = true;

    if (state.view === "timeline") {
      const groups = new Map();
      state.filtered.forEach((p, idx) => {
        if (!groups.has(p.group)) groups.set(p.group, []);
        groups.get(p.group).push({ p, idx });
      });
      grid.innerHTML = [...groups.entries()].map(([name, items]) => `
        <section class="gal-tl-chapter">
          <h2 class="gal-tl-title">📅 ${esc(name)} (${items.length})</h2>
          <div class="gal-tl-row">${items.map(({ p, idx }) => cardMarkup(p, idx)).join("")}</div>
        </section>
      `).join("");
    } else {
      grid.innerHTML = state.filtered.map((p, idx) => cardMarkup(p, idx)).join("");
    }
  }

  async function toggleLike(key) {
    const already = state.likedKeys.has(key);
    if (already) {
      state.likedKeys.delete(key);
      state.likes[key] = Math.max(0, Number(state.likes[key] || 1) - 1);
    } else {
      state.likedKeys.add(key);
      state.likes[key] = Number(state.likes[key] || 0) + 1;
    }
    try { localStorage.setItem("cf_gal_liked_v1", JSON.stringify([...state.likedKeys])); } catch {}
    render();
    const sb = getSupabase();
    if (sb) {
      sb.from(getCfg().metaTable).upsert({ key: META_LIKES_KEY, value: state.likes }, { onConflict: "key" }).catch(() => {});
    }
  }

  function openLightbox(idx) {
    if (!state.filtered.length) return;
    state.lbIdx = ((idx % state.filtered.length) + state.filtered.length) % state.filtered.length;
    const item = state.filtered[state.lbIdx];
    $("galLbImg").src = item.url;
    $("galLbImg").alt = item.title;
    $("galLbDownload").href = item.url;
    $("galLbTitle").textContent = item.title;
    $("galLbSub").textContent = item.sub;
    $("galLbBadge").textContent = CAT_LABELS[item.cat] || "Family Memory";
    $("galLbCounter").textContent = `${state.lbIdx + 1} / ${state.filtered.length}`;
    $("galLightbox").hidden = false;
  }

  /* ==================== Upload New Memory ==================== */
  async function submitUpload() {
    const file = $("galUploadFile").files && $("galUploadFile").files[0];
    const status = $("galUploadStatus");
    const btn = $("galUploadSubmit");
    if (!file) { status.textContent = "⚠️ Pick a photo first!"; status.hidden = false; return; }
    const sb = getSupabase();
    if (!sb) { status.textContent = "⚠️ Cloud storage unavailable right now."; status.hidden = false; return; }
    btn.disabled = true;
    status.textContent = "☁️ Uploading your memory…";
    status.hidden = false;
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `gallery/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await sb.storage.from(getCfg().bucket).upload(path, file, { contentType: file.type || "image/jpeg", upsert: false });
      if (error) throw error;
      const { data } = sb.storage.from(getCfg().bucket).getPublicUrl(path);
      const url = (data && data.publicUrl) || "";
      const { data: existing } = await sb.from(getCfg().metaTable).select("value").eq("key", META_UPLOADS_KEY).maybeSingle();
      const arr = existing && Array.isArray(existing.value) ? existing.value : [];
      arr.unshift({
        url,
        caption: ($("galUploadCaption").value || "").trim() || "Chandragiri Family Memory",
        branch: $("galUploadBranch").value || "All Together",
        ts: Date.now(),
      });
      await sb.from(getCfg().metaTable).upsert({ key: META_UPLOADS_KEY, value: arr.slice(0, 120) }, { onConflict: "key" });
      $("galUploadModal").hidden = true;
      $("galUploadFile").value = "";
      $("galUploadCaption").value = "";
      status.hidden = true;
      collectAllPhotos();
    } catch (err) {
      status.textContent = `❌ Upload failed: ${err.message || "try again"}`;
    } finally {
      btn.disabled = false;
    }
  }

  /* ==================== Musical Ken Burns Slideshow ==================== */
  function startSsMusic() {
    if (!state.ssMusicOn) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!state.ssCtx) state.ssCtx = new AC();
    if (state.ssCtx.state === "suspended") state.ssCtx.resume().catch(() => {});
    const notes = [261.6, 293.7, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7];
    let i = 0;
    const play = () => {
      try {
        const o = state.ssCtx.createOscillator();
        const g = state.ssCtx.createGain();
        o.type = "sine";
        o.frequency.value = notes[i % notes.length];
        g.gain.setValueAtTime(0.001, state.ssCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.08, state.ssCtx.currentTime + 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, state.ssCtx.currentTime + 0.9);
        o.connect(g);
        g.connect(state.ssCtx.destination);
        o.start();
        o.stop(state.ssCtx.currentTime + 0.95);
        i++;
      } catch {}
    };
    play();
    state.ssNoteTimer = setInterval(play, 950);
  }
  function stopSsMusic() {
    if (state.ssNoteTimer) { clearInterval(state.ssNoteTimer); state.ssNoteTimer = null; }
  }
  function openSlideshow() {
    if (!state.filtered.length) return;
    state.ssIdx = 0;
    const box = $("galSlideshow");
    box.hidden = false;
    const show = () => {
      const p = state.filtered[state.ssIdx % state.filtered.length];
      $("galSsImg").src = p.url;
      $("galSsCap").textContent = p.title;
      state.ssIdx++;
    };
    show();
    state.ssTimer = setInterval(show, 4200);
    startSsMusic();
  }
  function closeSlideshow() {
    if (state.ssTimer) { clearInterval(state.ssTimer); state.ssTimer = null; }
    stopSsMusic();
    $("galSlideshow").hidden = true;
  }

  function startSpotlightCycle() {
    const slides = STATIC_BRANCH_COVERS.slice(0, 4);
    setInterval(() => {
      state.spotIdx = (state.spotIdx + 1) % slides.length;
      const s = slides[state.spotIdx];
      if ($("galSpotImg")) $("galSpotImg").src = s.url;
      if ($("galSpotTitle")) $("galSpotTitle").textContent = `📸 ${s.title}`;
      if ($("galSpotSub")) $("galSpotSub").textContent = s.sub;
    }, 5500);
  }

  function init() {
    try {
      const saved = JSON.parse(localStorage.getItem("cf_gal_liked_v1") || "[]");
      if (Array.isArray(saved)) state.likedKeys = new Set(saved);
    } catch {}

    collectAllPhotos();
    startSpotlightCycle();

    $("galRefreshBtn")?.addEventListener("click", collectAllPhotos);
    $("galSearchInput")?.addEventListener("input", (e) => { state.search = e.target.value; render(); });
    $("galFilters")?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-gal-cat]");
      if (b) { state.cat = b.dataset.galCat; render(); }
    });
    document.querySelectorAll("[data-gal-view]").forEach((b) => {
      b.addEventListener("click", () => {
        state.view = b.dataset.galView;
        document.querySelectorAll("[data-gal-view]").forEach((x) => x.classList.toggle("active", x === b));
        render();
      });
    });

    $("galGrid")?.addEventListener("click", (e) => {
      const likeBtn = e.target.closest("[data-gal-like]");
      if (likeBtn) { e.stopPropagation(); toggleLike(likeBtn.dataset.galLike); return; }
      const card = e.target.closest("[data-gal-idx]");
      if (card) openLightbox(Number(card.dataset.galIdx));
    });

    // Lightbox + Creative Dock
    $("galLbClose")?.addEventListener("click", () => { $("galLightbox").hidden = true; });
    $("galLbPrev")?.addEventListener("click", () => openLightbox(state.lbIdx - 1));
    $("galLbNext")?.addEventListener("click", () => openLightbox(state.lbIdx + 1));
    $("galLbLikeBtn")?.addEventListener("click", () => {
      const item = state.filtered[state.lbIdx];
      if (item) toggleLike(item.key);
    });
    $("galLbMakeCardBtn")?.addEventListener("click", () => {
      const item = state.filtered[state.lbIdx];
      location.href = `cards.html?name=${encodeURIComponent((item && item.title) || "")}`;
    });
    $("galLbMakeReelBtn")?.addEventListener("click", () => {
      location.href = "create-video.html";
    });
    $("galLbShareWaBtn")?.addEventListener("click", () => {
      const item = state.filtered[state.lbIdx];
      if (item) window.open(`https://wa.me/?text=${encodeURIComponent(`${item.title} — ${location.origin}/gallery.html`)}`, "_blank", "noopener");
    });

    // Upload Modal
    $("galOpenUploadBtn")?.addEventListener("click", () => { $("galUploadModal").hidden = false; });
    $("galUploadClose")?.addEventListener("click", () => { $("galUploadModal").hidden = true; });
    $("galUploadBackdrop")?.addEventListener("click", () => { $("galUploadModal").hidden = true; });
    $("galUploadSubmit")?.addEventListener("click", submitUpload);

    // Musical Slideshow
    $("galPlaySlideshowBtn")?.addEventListener("click", openSlideshow);
    $("galSsCloseBtn")?.addEventListener("click", closeSlideshow);
    $("galSsMusicBtn")?.addEventListener("click", () => {
      state.ssMusicOn = !state.ssMusicOn;
      $("galSsMusicBtn").textContent = state.ssMusicOn ? "🔊 Music On" : "🔇 Muted";
      if (state.ssMusicOn) startSsMusic();
      else stopSsMusic();
    });

    if (window.CF_MEMBER_PHOTOS && window.CF_MEMBER_PHOTOS.onChange) {
      window.CF_MEMBER_PHOTOS.onChange(collectAllPhotos);
    }

    // Live Supabase Realtime listener across gallery uploads, likes, chat & portraits
    setTimeout(() => {
      const sb = getSupabase();
      if (!sb) return;
      sb.channel("cf-gallery-live-v2")
        .on("postgres_changes", { event: "*", schema: "public", table: getCfg().metaTable }, () => collectAllPhotos())
        .subscribe();
    }, 400);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
