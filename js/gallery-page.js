/**
 * Chandragiri Family — Unified Auto-Aggregated Photo Gallery
 * Collects & deduplicates EVERY family photo across the entire project:
 *   1. Family Directory & Member Portraits (CF_MEMBER_PHOTOS + CF_ROSTER)
 *   2. All 6 Family Branches & Group Covers (assets/cover-*.jpg + founders)
 *   3. Events, Birthdays, Anniversaries & Festivals (CF_CELEBRATIONS + CF_EVENTS + assets/cards/*)
 *   4. Shared Family Chat Photos, Reels Covers & Supabase Uploads
 */
(function () {
  "use strict";

  const STATIC_BRANCH_COVERS = [
    { url: "assets/cover-all-together.jpg", title: "All Together — Chandragiri Family", sub: "Family Group Portrait", cat: "branches" },
    { url: "assets/family-founders.jpg", title: "Elders Heritage — Founders", sub: "Manikam, Gunasundaramma & Gowramma", cat: "branches" },
    { url: "assets/cover-kalyani-seenu.jpg", title: "Kalyani & Seenu Family", sub: "Jayashankar, Ramcharan", cat: "branches" },
    { url: "assets/cover-radha-balaji.jpg", title: "Radha & Balaji Family", sub: "Divyasree, Gangoli", cat: "branches" },
    { url: "assets/cover-kanaka-subramanyam.jpg", title: "Kanaka & Subramanyam Family", sub: "Yaswanth, Rakshitha", cat: "branches" },
    { url: "assets/cover-venky-kalavathi.jpg", title: "Venkatesh & Kalavathi Family", sub: "Puneeth, Mahi", cat: "branches" },
    { url: "assets/cover-nandini-anandh.jpg", title: "Nandhini & Anandh Family", sub: "Dhanush, Madhav", cat: "branches" },
    { url: "assets/cover-kumari-ashok.jpg", title: "Kumari & Ashok Family", sub: "Yuvan, Koushal", cat: "branches" },
  ];

  const STATIC_EVENT_ASSETS = [
    { url: "assets/hero-banner.jpg", title: "Chandragiri Family Banner", sub: "Celebration Hero", cat: "events" },
    { url: "assets/cards/card-birthday.jpg", title: "Birthday Theme Card", sub: "Celebration Art", cat: "events" },
    { url: "assets/cards/card-anniversary.jpg", title: "Anniversary Theme Card", sub: "Celebration Art", cat: "events" },
    { url: "assets/cards/card-festival.jpg", title: "Festival Theme Card", sub: "Telugu Festival Art", cat: "events" },
    { url: "assets/cards/card-welcome.jpg", title: "Family Welcome Card", sub: "Special Ceremony", cat: "events" },
    { url: "assets/cards/bday-1-royal-blue-gold.jpg", title: "Royal Blue & Gold Birthday", sub: "Card Design", cat: "events" },
    { url: "assets/cards/bday-2-rose-pink-gold.jpg", title: "Rose Pink & Gold Birthday", sub: "Card Design", cat: "events" },
    { url: "assets/cards/bday-3-emerald-gold.jpg", title: "Emerald & Gold Birthday", sub: "Card Design", cat: "events" },
    { url: "assets/cards/bday-4-purple-lavender.jpg", title: "Purple Lavender Birthday", sub: "Card Design", cat: "events" },
    { url: "assets/cards/bday-5-marigold-festive.jpg", title: "Marigold Festive Birthday", sub: "Card Design", cat: "events" },
  ];

  const CAT_LABELS = {
    all: "All Photos",
    members: "Family Members",
    branches: "6 Branches",
    events: "Events & Festivals",
    uploads: "Uploaded Memories",
  };

  const $ = (id) => document.getElementById(id);
  const state = {
    allPhotos: [],
    filtered: [],
    cat: "all",
    lbIdx: 0,
    touchStartX: 0,
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function normKey(url) {
    return String(url || "").trim().replace(/^\.\//, "").replace(/^\/+/, "").split("?")[0].toLowerCase();
  }

  function pushUnique(map, item) {
    const u = String(item && item.url || "").trim();
    if (!u || /^data:image\/svg/i.test(u)) return;
    const key = normKey(u);
    if (!key || map.has(key)) return;
    map.set(key, {
      url: u,
      title: String(item.title || "Family Photo"),
      sub: String(item.sub || ""),
      cat: item.cat || "uploads",
    });
  }

  function getSupabase() {
    const c = window.CF_CLOUD_CONFIG || {};
    if (!c.supabaseUrl || !c.supabaseAnonKey || !window.supabase || typeof window.supabase.createClient !== "function") return null;
    return window.supabase.createClient(c.supabaseUrl.trim(), c.supabaseAnonKey.trim());
  }

  async function collectAllPhotos() {
    const map = new Map();

    // 1. Uploaded Member Portraits (from Supabase synced CF_MEMBER_PHOTOS + localStorage)
    const roster = Array.isArray(window.CF_ROSTER) ? window.CF_ROSTER : [];
    const getMemberPhoto = window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.getPhoto === "function"
      ? (id) => window.CF_MEMBER_PHOTOS.getPhoto(id, "")
      : () => "";

    roster.forEach((m) => {
      const p = getMemberPhoto(m.id);
      if (p) pushUnique(map, { url: p, title: `${m.nameEn}${m.nameTe ? ` (${m.nameTe})` : ""}`, sub: m.branch || "Family Member", cat: "members" });
    });

    // Also include any extra keys inside `member_portraits_v1`
    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.getAll === "function") {
      try {
        const allMap = window.CF_MEMBER_PHOTOS.getAll() || {};
        Object.entries(allMap).forEach(([k, v]) => {
          if (v) pushUnique(map, { url: v, title: k.replace(/^(couple|member)-/i, "").replace(/-/g, " "), sub: "Member Portrait", cat: "members" });
        });
      } catch {}
    }

    // 2. All 6 Family Branches & Group Portraits
    STATIC_BRANCH_COVERS.forEach((item) => pushUnique(map, item));

    // 3. Events, Birthdays, Anniversaries, Ceremonies & Festivals
    const cal = window.CF_CELEBRATIONS || {};
    (cal.birthdays || []).forEach((b) => {
      if (b.photoUrl) pushUnique(map, { url: b.photoUrl, title: `🎂 ${b.nameEn || b.nameTe}`, sub: "Birthday Celebration", cat: "events" });
    });
    (cal.occasions || []).forEach((o) => {
      if (o.photoUrl) pushUnique(map, { url: o.photoUrl, title: `💍 ${o.nameEn || o.nameTe}`, sub: o.kind === "welcome" ? "Family Ceremony" : "Anniversary", cat: "events" });
    });
    (cal.festivals || []).forEach((f) => {
      if (f.photoUrl) pushUnique(map, { url: f.photoUrl, title: `🪔 ${f.nameEn || f.nameTe}`, sub: "Telugu Festival", cat: "events" });
    });
    (Array.isArray(window.CF_EVENTS) ? window.CF_EVENTS : []).forEach((ev) => {
      if (ev.photoUrl) pushUnique(map, { url: ev.photoUrl, title: ev.name || ev.nameEn || "Family Event", sub: ev.eventType || "Celebration", cat: "events" });
    });
    STATIC_EVENT_ASSETS.forEach((item) => pushUnique(map, item));

    // 4. Shared Chat Photos, Reels Covers & Cloud Uploads (Supabase `family_meta`)
    try {
      const sb = getSupabase();
      const metaTable = ((window.CF_CLOUD_CONFIG || {}).metaTableName || "family_meta").trim();
      if (sb) {
        const { data: rows } = await sb
          .from(metaTable)
          .select("key,value")
          .in("key", ["cf_chat_messages_v1", "cf_reels_v1", "member_portraits_v1"]);
        (rows || []).forEach((row) => {
          if (row.key === "member_portraits_v1" && row.value && typeof row.value === "object") {
            Object.entries(row.value).forEach(([k, v]) => {
              if (v) pushUnique(map, { url: v, title: k.replace(/^(couple|member)-/i, "").replace(/-/g, " "), sub: "Family Portrait", cat: "members" });
            });
          } else if (row.key === "cf_chat_messages_v1" && Array.isArray(row.value)) {
            row.value.forEach((m) => {
              if (!m || m.deleted) return;
              if (m.imageUrl) {
                pushUnique(map, { url: m.imageUrl, title: m.text || `Shared by ${m.senderName || "Family"}`, sub: `Chat Photo • ${m.senderName || "Family"}`, cat: "uploads" });
              }
            });
          } else if (row.key === "cf_reels_v1" && Array.isArray(row.value)) {
            row.value.forEach((r) => {
              if (r && r.cover) {
                pushUnique(map, { url: r.cover, title: r.caption || r.creatorName || "Family Reel", sub: "Reel Cover", cat: "uploads" });
              }
            });
          }
        });
      }
    } catch {}

    // Local cached chat photos fallback
    try {
      const cached = JSON.parse(localStorage.getItem("cf_chat_cache_v1") || "[]");
      (Array.isArray(cached) ? cached : []).forEach((m) => {
        if (m && !m.deleted && m.imageUrl) {
          pushUnique(map, { url: m.imageUrl, title: m.text || `Shared by ${m.senderName || "Family"}`, sub: "Chat Photo", cat: "uploads" });
        }
      });
    } catch {}

    state.allPhotos = [...map.values()];
    updateCountsAndRender();
  }

  function updateCountsAndRender() {
    const counts = { all: state.allPhotos.length, members: 0, branches: 0, events: 0, uploads: 0 };
    state.allPhotos.forEach((p) => { if (counts[p.cat] !== undefined) counts[p.cat]++; });
    document.querySelectorAll("[data-gal-cat]").forEach((btn) => {
      const c = btn.dataset.galCat;
      btn.textContent = `${CAT_LABELS[c]} (${counts[c] || 0})`;
      btn.classList.toggle("active", c === state.cat);
    });

    state.filtered = state.cat === "all" ? state.allPhotos : state.allPhotos.filter((p) => p.cat === state.cat);
    const grid = $("galGrid");
    const status = $("galStatus");
    if (!state.filtered.length) {
      grid.innerHTML = "";
      if (status) { status.textContent = "No photos in this category yet — share photos in Family Chat or upload portraits to see them here!"; status.hidden = false; }
      return;
    }
    if (status) status.hidden = true;
    grid.innerHTML = state.filtered.map((p, idx) => `
      <article class="gal-card" data-gal-idx="${idx}">
        <div class="gal-card-media">
          <img src="${esc(p.url)}" alt="${esc(p.title)}" loading="lazy" />
          <span class="gal-cat-tag">${esc(CAT_LABELS[p.cat] || "Photo")}</span>
        </div>
        <div class="gal-card-info">
          <strong>${esc(p.title)}</strong>
          <small>${esc(p.sub)}</small>
        </div>
      </article>
    `).join("");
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
    $("galLbBadge").textContent = CAT_LABELS[item.cat] || "Family Photo";
    $("galLbCounter").textContent = `${state.lbIdx + 1} / ${state.filtered.length}`;
    $("galLightbox").hidden = false;
  }

  function closeLightbox() {
    $("galLightbox").hidden = true;
  }

  function init() {
    collectAllPhotos();
    $("galRefreshBtn")?.addEventListener("click", collectAllPhotos);
    $("galFilters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-gal-cat]");
      if (!btn) return;
      state.cat = btn.dataset.galCat;
      updateCountsAndRender();
    });
    $("galGrid")?.addEventListener("click", (e) => {
      const card = e.target.closest("[data-gal-idx]");
      if (card) openLightbox(Number(card.dataset.galIdx));
    });
    $("galLbClose")?.addEventListener("click", closeLightbox);
    $("galLbPrev")?.addEventListener("click", () => openLightbox(state.lbIdx - 1));
    $("galLbNext")?.addEventListener("click", () => openLightbox(state.lbIdx + 1));

    // Swipe Left / Right inside lightbox on mobile phones
    const stage = $("galLbStage");
    if (stage) {
      stage.addEventListener("touchstart", (e) => {
        if (e.touches[0]) state.touchStartX = e.touches[0].clientX;
      }, { passive: true });
      stage.addEventListener("touchend", (e) => {
        if (!e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - state.touchStartX;
        if (Math.abs(dx) > 48) {
          openLightbox(dx < 0 ? state.lbIdx + 1 : state.lbIdx - 1);
        }
      }, { passive: true });
    }
    window.addEventListener("keydown", (e) => {
      if ($("galLightbox").hidden) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") openLightbox(state.lbIdx - 1);
      else if (e.key === "ArrowRight") openLightbox(state.lbIdx + 1);
    });

    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.onChange === "function") {
      window.CF_MEMBER_PHOTOS.onChange(collectAllPhotos);
    }

    // Live real-time refresh whenever anyone posts a chat photo, reel cover, or member portrait
    let rtStarted = false;
    const startGalleryRealtime = () => {
      if (rtStarted) return;
      const sb = getSupabase();
      if (!sb) return;
      rtStarted = true;
      const metaTable = ((window.CF_CLOUD_CONFIG || {}).metaTableName || "family_meta").trim();
      const ch = sb.channel("cf-gallery-live-v1");
      ch.on(
        "postgres_changes",
        { event: "*", schema: "public", table: metaTable },
        (payload) => {
          const k = payload && payload.new && payload.new.key;
          if (!k || k === "cf_chat_messages_v1" || k === "cf_reels_v1" || k === "member_portraits_v1") {
            collectAllPhotos();
          }
        }
      );
      ch.subscribe();
    };
    let rtTries = 0;
    const tryRt = () => {
      if (getSupabase()) startGalleryRealtime();
      else if (rtTries < 10) { rtTries++; setTimeout(tryRt, 400); }
    };
    tryRt();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") collectAllPhotos();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
