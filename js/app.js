/**
 * Chandragiri Family (చంద్రగిరి కుటుంబం) — Main Interactive Controller
 * Clean photo & video family album with real-time Supabase sync & delete support.
 */
(function () {
  const { FAMILY_SECTIONS, EVENT_TAGS, UI_TEXT } = window.CF_DATA;
  const DB = window.CF_DB;

  const state = {
    lang: localStorage.getItem("cf_lang") || "te",
    view: "home",
    activeFamilyId: "all-memories",
    filterType: "all", // "all" | "image" | "video" | "favorites"
    searchQuery: "",
    sortBy: "newest",
    mediaItems: [],
    covers: {},
    objectUrls: new Map(),
    pendingFiles: [],
    currentFilteredIds: [],
    lightboxIndex: -1,
    editingId: null,
  };

  function $(id) {
    return document.getElementById(id);
  }

  function t(key) {
    return (UI_TEXT[state.lang] && UI_TEXT[state.lang][key]) || UI_TEXT.te[key] || key;
  }

  function getFamilyById(id) {
    return FAMILY_SECTIONS.find((f) => f.id === id) || null;
  }

  function getEventTagLabel(tagId) {
    const tag = EVENT_TAGS.find((e) => e.id === tagId);
    if (!tag) return tagId;
    return state.lang === "en" ? tag.labelEn : tag.labelTe;
  }

  function familyTitle(family) {
    if (!family) return "";
    return state.lang === "en" ? family.titleEn : family.titleTe;
  }

  function familySub(family) {
    if (!family) return "";
    return state.lang === "en" ? family.titleTe : family.titleEn;
  }

  function familyDesc(family) {
    if (!family) return "";
    return state.lang === "en" ? family.descEn : family.descTe;
  }

  function familyShort(family) {
    if (!family) return "";
    return state.lang === "en" ? family.shortEn : family.shortTe;
  }

  function toast(message) {
    const box = $("toastContainer");
    if (!box) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getMediaUrl(item, useThumb = false) {
    if (!item) return "";
    if (useThumb && item.remoteThumbUrl) return item.remoteThumbUrl;
    if (item.remoteUrl) return item.remoteUrl;
    const key = item.id + (useThumb && item.thumbBlob ? "_thumb" : "_full");
    if (state.objectUrls.has(key)) return state.objectUrls.get(key);
    const blob = useThumb && item.thumbBlob ? item.thumbBlob : item.blob;
    if (!blob) return "";
    const url = URL.createObjectURL(blob);
    state.objectUrls.set(key, url);
    return url;
  }

  async function resolveItemBlob(item) {
    if (!item) return null;
    if (item.blob) return item.blob;
    if (item.remoteUrl) {
      const resp = await fetch(item.remoteUrl);
      if (!resp.ok) throw new Error("Could not fetch media file.");
      return resp.blob();
    }
    return null;
  }

  function revokeItemUrls(id) {
    ["_full", "_thumb"].forEach((suffix) => {
      const key = id + suffix;
      if (state.objectUrls.has(key)) {
        URL.revokeObjectURL(state.objectUrls.get(key));
        state.objectUrls.delete(key);
      }
    });
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr) return "";
    try {
      const parts = dateStr.split("-");
      if (parts.length !== 3) return dateStr;
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return d.toLocaleDateString(state.lang === "en" ? "en-IN" : "te-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  /* ---------------- Language ---------------- */
  function applyTranslations() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });
    const langBtn = $("langToggleBtn");
    if (langBtn) langBtn.textContent = t("langBtnLabel");
    const searchInput = $("gallerySearchInput");
    if (searchInput) searchInput.placeholder = t("searchPlaceholder");
    const commentName = $("lbCommentName");
    if (commentName) commentName.placeholder = t("commentNamePlaceholder");
    const commentText = $("lbCommentText");
    if (commentText) commentText.placeholder = t("commentTextPlaceholder");

    populateSelectOptions();
    renderAll();
  }

  function populateSelectOptions() {
    ["uploadFamilySelect", "editFamilySelect"].forEach((id) => {
      const sel = $(id);
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = FAMILY_SECTIONS.map(
        (f) => `<option value="${f.id}">${escapeHtml(familyTitle(f))} (${escapeHtml(f.titleEn)})</option>`
      ).join("");
      if (prev && getFamilyById(prev)) sel.value = prev;
    });

    ["uploadEventSelect", "editEventSelect"].forEach((id) => {
      const sel = $(id);
      if (!sel) return;
      const prev = sel.value || "everyday";
      sel.innerHTML = EVENT_TAGS.map(
        (tag) =>
          `<option value="${tag.id}">${escapeHtml(tag.labelTe)} — ${escapeHtml(tag.labelEn)}</option>`
      ).join("");
      sel.value = prev;
    });
  }

  /* ---------------- Data Refresh ---------------- */
  async function loadData() {
    try {
      const [items, covers] = await Promise.all([DB.getAllMedia(), DB.getCovers()]);
      state.mediaItems = items;
      state.covers = covers;
    } catch (err) {
      console.error("Failed to load album data:", err);
      toast(
        state.lang === "en"
          ? "Could not load album data right now."
          : "ఆల్బమ్ సమాచారాన్ని లోడ్ చేయలేకపోయాము."
      );
    }
    renderAll();
  }

  function getFamilyCoverSrc(family) {
    const coverId = state.covers && state.covers[family.id];
    if (coverId) {
      const coverItem = state.mediaItems.find((m) => m.id === coverId && m.type === "image");
      if (coverItem) return getMediaUrl(coverItem, true);
    }
    const latestImg = state.mediaItems.find(
      (m) => m.familyId === family.id && m.type === "image"
    );
    if (latestImg) return getMediaUrl(latestImg, true);
    return family.defaultCover;
  }

  function getFamilyCounts(familyId) {
    const items = state.mediaItems.filter((m) => m.familyId === familyId);
    return {
      total: items.length,
      photos: items.filter((m) => m.type === "image").length,
      videos: items.filter((m) => m.type === "video").length,
    };
  }

  /* ---------------- Automatic Top Celebration Banner ---------------- */
  function getTodayPartsIST() {
    try {
      const params = new URLSearchParams(location.search);
      const testDate = params.get("testDate");
      if (testDate && /^\d{4}-\d{2}-\d{2}$/.test(testDate)) {
        const [y, m, d] = testDate.split("-").map(Number);
        return { year: y, month: m, day: d };
      }
    } catch {
      // ignore
    }
    try {
      const fmt = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      const [y, m, d] = fmt.format(new Date()).split("-").map(Number);
      return { year: y, month: m, day: d };
    } catch {
      const now = new Date();
      return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
    }
  }

  function renderCelebrationBanner() {
    const banner = $("celebrationBanner");
    const cal = window.CF_CELEBRATIONS;
    if (!banner || !cal) return;

    const today = getTodayPartsIST();
    const matchesDate = (entry) =>
      entry &&
      Number(entry.month) === today.month &&
      Number(entry.day) === today.day &&
      (!entry.year || Number(entry.year) === today.year);

    const events = [];
    (cal.birthdays || []).filter(matchesDate).forEach((b) => events.push({ kind: "birthday", entry: b }));
    (cal.festivals || []).filter(matchesDate).forEach((f) => events.push({ kind: "festival", entry: f }));
    (cal.occasions || [])
      .filter(matchesDate)
      .forEach((o) => events.push({ kind: o.kind || "occasion", entry: o }));
    (cal.remembrances || []).filter(matchesDate).forEach((r) => events.push({ kind: "remembrance", entry: r }));

    if (!events.length) {
      banner.hidden = true;
      banner.innerHTML = "";
      return;
    }

    banner.classList.remove("is-festival", "is-occasion", "is-remembrance");
    if (events.every((ev) => ev.kind === "remembrance")) banner.classList.add("is-remembrance");
    else if (events.every((ev) => ev.kind === "festival")) banner.classList.add("is-festival");
    else if (events.every((ev) => ev.kind === "occasion" || ev.kind === "welcome")) banner.classList.add("is-occasion");

    const rowsHtml = events
      .map(({ kind, entry }) => {
        const nameTe = entry.nameTe || entry.nameEn || "";
        const nameEn = entry.nameEn || entry.nameTe || "";
        let icon = "💍";
        let tag = state.lang === "en" ? "ANNIVERSARY" : "పెళ్లి రోజు";
        let main = entry.wishTe || `${nameTe} శుభాకాంక్షలు!`;
        let sub = entry.wishEn || nameEn;

        if (kind === "birthday") {
          icon = "🎂";
          tag = state.lang === "en" ? "BIRTHDAY" : "పుట్టినరోజు";
          main = entry.wishTe || `${nameTe} గారికి పుట్టినరోజు శుభాకాంక్షలు!`;
          sub = entry.wishEn || `Happy Birthday, ${nameEn}!`;
        } else if (kind === "festival") {
          icon = "🪔";
          tag = state.lang === "en" ? "FESTIVAL" : "పండుగ";
          main = entry.wishTe || `అందరికీ ${nameTe} శుభాకాంక్షలు!`;
          sub = entry.wishEn || `Happy ${nameEn}!`;
        } else if (kind === "welcome") {
          icon = "🙏";
          tag = state.lang === "en" ? "WELCOME" : "స్వాగతం";
          main = entry.wishTe || nameTe;
          sub = entry.wishEn || nameEn;
        } else if (kind === "remembrance") {
          icon = "🕯️";
          tag = state.lang === "en" ? "REMEMBRANCE" : "సంస్మరణ";
          main = entry.wishTe || nameTe;
          sub = entry.wishEn || nameEn;
        }

        const primaryText = state.lang === "en" ? sub : main;
        const secondaryText = state.lang === "en" ? main : sub;

        return `
          <div class="celebration-item">
            <span class="celebration-emoji" aria-hidden="true">${icon}</span>
            <span class="celebration-tag">${escapeHtml(tag)}</span>
            <span class="celebration-main">${escapeHtml(primaryText)}</span>
            <span class="celebration-sub">${escapeHtml(secondaryText)}</span>
            <span class="celebration-emoji" aria-hidden="true">${icon}</span>
          </div>
        `;
      })
      .join("");

    const shareLines = events.map(({ kind, entry }) => {
      const icon =
        kind === "birthday"
          ? "🎂"
          : kind === "festival"
          ? "🪔"
          : kind === "welcome"
          ? "🙏"
          : kind === "remembrance"
          ? "🕯️"
          : "💍";
      const te =
        entry.wishTe ||
        (kind === "birthday"
          ? `${entry.nameTe || entry.nameEn} గారికి పుట్టినరోజు శుభాకాంక్షలు!`
          : kind === "festival"
          ? `అందరికీ ${entry.nameTe || entry.nameEn} శుభాకాంక్షలు!`
          : entry.nameTe || entry.nameEn);
      const en =
        entry.wishEn ||
        (kind === "birthday"
          ? `Happy Birthday, ${entry.nameEn || entry.nameTe}!`
          : kind === "festival"
          ? `Happy ${entry.nameEn || entry.nameTe}!`
          : entry.nameEn || entry.nameTe);
      return `${icon} ${te}\n${en}`;
    });
    const shareMessage = `${shareLines.join("\n\n")}\n\n— చంద్రగిరి కుటుంబం (Chandragiri Family)\n${location.origin}${location.pathname}`;
    const waUrl = cal.whatsappChannelUrl || "";

    const waBtnHtml = waUrl
      ? `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
          <button type="button" class="celebration-wa-btn" id="celebrationWaShareBtn" data-wa-url="${escapeHtml(waUrl)}">📲 ${
            state.lang === "en" ? "Copy & Post to WhatsApp Channel" : "WhatsApp ఛానెల్‌లో షేర్ చేయండి"
          }</button>
          <a class="celebration-wa-btn" style="background:rgba(255,248,224,0.16);border-color:rgba(255,232,168,0.6);" href="cards.html">🎨 ${
            state.lang === "en" ? "Choose 5 Cards" : "5 కార్డులు చూడండి"
          }</a>
        </div>`
      : "";

    banner.innerHTML = `<div class="celebration-inner">${rowsHtml}${waBtnHtml}</div>`;
    banner.hidden = false;

    const waBtn = $("celebrationWaShareBtn");
    if (waBtn) {
      waBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(shareMessage);
          toast(
            state.lang === "en"
              ? "Wish copied! Opening WhatsApp Channel — just Paste & Send."
              : "శుభాకాంక్ష కాపీ అయింది! WhatsApp ఛానెల్‌లో Paste చేసి పంపండి."
          );
        } catch {
          // Clipboard blocked — still open channel
          toast(state.lang === "en" ? "Opening WhatsApp Channel..." : "WhatsApp ఛానెల్ తెరుచుకుంటోంది...");
        }
        window.open(waUrl, "_blank", "noopener");
      });
    }
  }

  /* ---------------- Rendering ---------------- */
  function renderAll() {
    renderCelebrationBanner();
    renderStats();
    renderFamilyGrid();
    renderRecentSection();
    renderFooterLinks();
    if (state.view === "gallery") renderGalleryView();
  }

  function renderStats() {
    const photos = state.mediaItems.filter((m) => m.type === "image").length;
    const videos = state.mediaItems.filter((m) => m.type === "video").length;
    $("statFamilies").textContent = String(FAMILY_SECTIONS.length);
    $("statPhotos").textContent = String(photos);
    $("statVideos").textContent = String(videos);
  }

  function renderFamilyGrid() {
    const grid = $("familyGrid");
    if (!grid) return;

    const allTogether = FAMILY_SECTIONS.find((f) => f.id === "all-together");
    const branches = FAMILY_SECTIONS.filter((f) => f.id !== "all-together");

    const buildFeatured = (family) => {
      const counts = getFamilyCounts(family.id);
      const coverSrc = getFamilyCoverSrc(family);
      const metaText =
        state.lang === "en"
          ? `${counts.photos} Photos · ${counts.videos} Videos`
          : `${counts.photos} ఫోటోలు · ${counts.videos} వీడియోలు`;
      return `
        <article class="fam-featured-card">
          <div class="fam-featured-body">
            <span class="fam-featured-eyebrow">✦ ${state.lang === "en" ? "Combined Family Album" : "మన అందరి ఆల్బమ్"} ✦</span>
            <h3 class="fam-featured-title" data-open-family="${family.id}">${escapeHtml(familyTitle(family))}</h3>
            <p class="fam-featured-sub">${escapeHtml(familySub(family))}</p>
            <div class="fam-ornament-line" style="width: 120px; margin: 4px 0 12px;" aria-hidden="true"><span></span>◆<span></span></div>
            <p class="fam-featured-desc">${escapeHtml(familyDesc(family))}</p>
            <div class="fam-featured-meta">${metaText}</div>
            <div class="fam-featured-actions">
              <button type="button" class="btn btn-primary" data-open-family="${family.id}">${escapeHtml(t("viewGallery"))} →</button>
              <button type="button" class="btn btn-outline" data-upload-family="${family.id}">+ ${escapeHtml(t("addHere"))}</button>
            </div>
          </div>
          <div class="fam-featured-media" data-open-family="${family.id}" role="button" tabindex="0" aria-label="${escapeHtml(family.titleEn)}">
            <img src="${coverSrc}" alt="${escapeHtml(family.titleEn)}" loading="lazy" />
          </div>
        </article>
      `;
    };

    const buildBranch = (family) => {
      const counts = getFamilyCounts(family.id);
      const coverSrc = getFamilyCoverSrc(family);
      const chapter = String(family.order).padStart(2, "0");
      const metaText =
        state.lang === "en"
          ? `${counts.photos} Photos · ${counts.videos} Videos`
          : `${counts.photos} ఫోటోలు · ${counts.videos} వీడియోలు`;
      return `
        <article class="fam-branch-card">
          <div class="fam-branch-media" data-open-family="${family.id}" role="button" tabindex="0" aria-label="${escapeHtml(family.titleEn)}">
            <img src="${coverSrc}" alt="${escapeHtml(family.titleEn)}" loading="lazy" />
            <div class="fam-media-sheen"></div>
            <span class="fam-chapter-seal">${chapter}</span>
            <span class="fam-count-badge">${metaText}</span>
          </div>
          <div class="fam-branch-body">
            <h3 class="fam-branch-title" data-open-family="${family.id}">${escapeHtml(familyTitle(family))}</h3>
            <p class="fam-branch-sub">${escapeHtml(familySub(family))}</p>
            <div class="fam-ornament-line" aria-hidden="true"><span></span>◆<span></span></div>
            <p class="fam-branch-desc">${escapeHtml(familyDesc(family))}</p>
            <div class="fam-branch-actions">
              <button type="button" class="btn btn-outline btn-sm" data-open-family="${family.id}">${escapeHtml(t("viewGallery"))}</button>
              <button type="button" class="btn btn-primary btn-sm" data-upload-family="${family.id}">+ ${escapeHtml(t("addHere"))}</button>
            </div>
          </div>
        </article>
      `;
    };

    grid.innerHTML =
      (allTogether ? buildFeatured(allTogether) : "") +
      `<div class="fam-branch-grid">${branches.map(buildBranch).join("")}</div>`;
  }

  function createMediaCardHtml(item) {
    const fam = getFamilyById(item.familyId);
    const thumbSrc = getMediaUrl(item, true);
    const isVideo = item.type === "video";
    const commentCount = Array.isArray(item.comments) ? item.comments.length : 0;

    return `
      <article class="media-card">
        <div class="media-thumb" data-open-lightbox="${item.id}" role="button" tabindex="0" aria-label="${escapeHtml(item.caption || item.fileName)}">
          ${
            isVideo
              ? `<video src="${thumbSrc}" muted preload="metadata" playsinline></video>
                 <div class="play-overlay">
                   <span class="play-circle" aria-hidden="true">▶</span>
                 </div>`
              : `<img src="${thumbSrc}" alt="${escapeHtml(item.caption || item.fileName)}" loading="lazy" />`
          }
          <div class="media-badges">
            ${isVideo ? `<span class="badge badge-video">🎬 Video</span>` : ""}
          </div>
        </div>
        <div class="media-meta">
          <p class="media-caption">${escapeHtml(item.caption || (fam ? familyShort(fam) : "జ్ఞాపకం"))}</p>
          <div class="media-sub">
            ${fam ? `<span class="media-chip">${escapeHtml(familyShort(fam))}</span>` : ""}
            <span>${escapeHtml(getEventTagLabel(item.eventTag))}</span>
            ${item.date ? `<span>• ${escapeHtml(formatDisplayDate(item.date))}</span>` : ""}
          </div>
          <div class="media-footer">
            <span>${item.uploader ? escapeHtml(item.uploader) : "&nbsp;"}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              ${commentCount ? `<span title="Comments">💬 ${commentCount}</span>` : ""}
              <button type="button" class="heart-btn ${item.likedByMe ? "is-liked" : ""}" data-like-id="${item.id}" aria-label="Like memory">
                ${item.likedByMe ? "♥" : "♡"} <span>${item.likes || 0}</span>
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderRecentSection() {
    const sec = $("recentSection");
    const grid = $("recentGrid");
    if (!sec || !grid) return;
    // Show ONLY "All Together" uploads in Recent Memories (individual family uploads stay inside their own section)
    const togetherItems = state.mediaItems.filter((m) => m.familyId === "all-together");
    if (!togetherItems.length) {
      sec.hidden = true;
      grid.innerHTML = "";
      return;
    }
    sec.hidden = false;
    grid.innerHTML = togetherItems.slice(0, 8).map(createMediaCardHtml).join("");
  }

  function renderFooterLinks() {
    const wrap = $("footerFamilyLinks");
    if (!wrap) return;
    wrap.innerHTML = FAMILY_SECTIONS.map(
      (f) => `<button type="button" data-open-family="${f.id}">${escapeHtml(familyShort(f))}</button>`
    ).join("");
  }

  function renderGalleryView() {
    const isAll = state.activeFamilyId === "all-memories";
    const fam = isAll ? null : getFamilyById(state.activeFamilyId);

    $("galleryBannerTitle").textContent = isAll ? t("allMemoriesTitle") : familyTitle(fam);
    $("galleryBannerSub").textContent = isAll ? "Chandragiri Family — All Branches" : familySub(fam);
    $("galleryBannerDesc").textContent = isAll ? t("allMemoriesDesc") : familyDesc(fam);
    $("galleryBannerImg").src = isAll ? "assets/cover-all-together.jpg" : getFamilyCoverSrc(fam);

    const pillStrip = $("familyPillStrip");
    const allPill = `<button type="button" class="family-pill ${isAll ? "is-active" : ""}" data-open-family="all-memories">${escapeHtml(
      state.lang === "en" ? "All Sections" : "అన్ని విభాగాలు"
    )}</button>`;
    pillStrip.innerHTML =
      allPill +
      FAMILY_SECTIONS.map(
        (f) =>
          `<button type="button" class="family-pill ${state.activeFamilyId === f.id ? "is-active" : ""}" data-open-family="${f.id}">${f.order}. ${escapeHtml(
            familyShort(f)
          )}</button>`
      ).join("");

    let items = isAll
      ? state.mediaItems.slice()
      : state.mediaItems.filter((m) => m.familyId === state.activeFamilyId);

    const totalPhotos = items.filter((m) => m.type === "image").length;
    const totalVideos = items.filter((m) => m.type === "video").length;
    $("galleryBannerCounts").innerHTML = `${totalPhotos} ${escapeHtml(t("photoCount"))} · ${totalVideos} ${escapeHtml(
      t("videoCount")
    )}`;

    if (state.filterType === "image") items = items.filter((m) => m.type === "image");
    else if (state.filterType === "video") items = items.filter((m) => m.type === "video");
    else if (state.filterType === "favorites") items = items.filter((m) => m.likedByMe || m.likes > 0);

    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      items = items.filter((m) => {
        const eventTag = getEventTagLabel(m.eventTag).toLowerCase();
        const fObj = getFamilyById(m.familyId);
        const fStr = fObj ? `${fObj.titleTe} ${fObj.titleEn}`.toLowerCase() : "";
        return (
          (m.caption || "").toLowerCase().includes(q) ||
          (m.uploader || "").toLowerCase().includes(q) ||
          (m.fileName || "").toLowerCase().includes(q) ||
          eventTag.includes(q) ||
          fStr.includes(q)
        );
      });
    }

    if (state.sortBy === "oldest") {
      items.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    } else if (state.sortBy === "loved") {
      items.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else {
      items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }

    state.currentFilteredIds = items.map((m) => m.id);

    const grid = $("galleryGrid");
    const empty = $("galleryEmpty");
    if (!items.length) {
      grid.innerHTML = "";
      empty.hidden = false;
    } else {
      empty.hidden = true;
      grid.innerHTML = items.map(createMediaCardHtml).join("");
    }

    document.querySelectorAll("#mediaFilterTabs .filter-tab").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-filter") === state.filterType);
    });
  }

  /* ---------------- Navigation ---------------- */
  function showHome() {
    state.view = "home";
    $("homeView").hidden = false;
    $("galleryView").hidden = true;
    $("navHomeBtn").classList.add("is-active");
    $("navFamiliesBtn").classList.remove("is-active");
    if (location.hash) {
      history.replaceState(null, "", location.pathname + location.search);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    renderAll();
  }

  function openFamilyGallery(familyId) {
    state.view = "gallery";
    state.activeFamilyId = familyId || "all-memories";
    state.filterType = "all";
    $("homeView").hidden = true;
    $("galleryView").hidden = false;
    $("navHomeBtn").classList.remove("is-active");
    $("navFamiliesBtn").classList.add("is-active");
    history.replaceState(null, "", "#" + state.activeFamilyId);
    renderGalleryView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- Modals ---------------- */
  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const el = $(id);
    if (!el) return;
    el.hidden = true;
    if (id === "lightboxModal") {
      const mediaWrap = $("lbMediaContainer");
      if (mediaWrap) mediaWrap.innerHTML = "";
      state.lightboxIndex = -1;
    }
    const anyOpen = Array.from(document.querySelectorAll(".modal-backdrop")).some((m) => !m.hidden);
    if (!anyOpen && !document.body.classList.contains("intro-active")) {
      document.body.style.overflow = "";
    }
  }

  /* ---------------- Upload Flow ---------------- */
  function clearPendingFiles() {
    state.pendingFiles.forEach((pf) => URL.revokeObjectURL(pf.previewUrl));
    state.pendingFiles = [];
    $("uploadPreviews").innerHTML = "";
    $("uploadFileInput").value = "";
  }

  function openUploadModal(presetFamilyId) {
    clearPendingFiles();
    const targetFamily =
      presetFamilyId ||
      (state.view === "gallery" && state.activeFamilyId !== "all-memories"
        ? state.activeFamilyId
        : "all-together");
    $("uploadFamilySelect").value = targetFamily;
    $("uploadDateInput").value = new Date().toISOString().slice(0, 10);
    $("uploadCaptionInput").value = "";
    $("uploadNameInput").value = localStorage.getItem("cf_last_uploader") || "";
    $("uploadEventSelect").value = "everyday";
    openModal("uploadModal");
  }

  function addPendingFiles(fileList) {
    const files = Array.from(fileList || []).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    if (!files.length) return;
    files.forEach((file) => {
      state.pendingFiles.push({
        file,
        previewUrl: URL.createObjectURL(file),
        isVideo: file.type.startsWith("video/"),
      });
    });
    renderPendingPreviews();
  }

  function renderPendingPreviews() {
    $("uploadPreviews").innerHTML = state.pendingFiles
      .map(
        (pf, idx) => `
          <div class="preview-item">
            ${
              pf.isVideo
                ? `<video src="${pf.previewUrl}" muted></video>`
                : `<img src="${pf.previewUrl}" alt="" />`
            }
            <button type="button" class="preview-remove" data-remove-pending="${idx}" aria-label="Remove file">✕</button>
          </div>
        `
      )
      .join("");
  }

  async function handleUploadSubmit() {
    if (!state.pendingFiles.length) {
      toast(
        state.lang === "en"
          ? "Please select at least one photo or video."
          : "దయచేసి కనీసం ఒక ఫోటో లేదా వీడియోను ఎంచుకోండి."
      );
      return;
    }

    const familyId = $("uploadFamilySelect").value;
    const uploader = $("uploadNameInput").value.trim();
    const caption = $("uploadCaptionInput").value.trim();
    const eventTag = $("uploadEventSelect").value;
    const date = $("uploadDateInput").value || new Date().toISOString().slice(0, 10);

    if (uploader) localStorage.setItem("cf_last_uploader", uploader);

    const btn = $("uploadSubmitBtn");
    btn.disabled = true;
    btn.textContent = t("savingText");

    try {
      for (const pf of state.pendingFiles) {
        const type = pf.isVideo ? "video" : "image";
        // Automatically upscale & sharpen low-resolution photos to crisp HD before saving
        const uploadBlob =
          type === "image" && DB.enhanceImageToHD
            ? await DB.enhanceImageToHD(pf.file)
            : pf.file;
        const mimeType = type === "image" && uploadBlob.type ? uploadBlob.type : pf.file.type;
        const thumbBlob = type === "image" ? await DB.createImageThumbnail(uploadBlob) : null;
        await DB.addMedia({
          familyId,
          type,
          mimeType,
          fileName: pf.file.name,
          caption,
          uploader,
          eventTag,
          date,
          isAI: false,
          blob: uploadBlob,
          thumbBlob,
        });
      }
      clearPendingFiles();
      closeModal("uploadModal");
      await loadData();
      toast(t("uploadedToast"));
      openFamilyGallery(familyId);
      if (window.CF_PWA && window.CF_PWA.notifyFamily) {
        const who = (uploader || "").trim() || "A family member";
        const latest = (state.mediaItems || []).find((m) => m.familyId === familyId);
        window.CF_PWA.notifyFamily({
          type: "photo",
          authorName: who,
          title: "📸 New Family Photo!",
          message: `${who} uploaded a new memory to the Chandragiri Family Gallery!`,
          url: "/index.html#familiesSection",
          imageUrl: latest && latest.type === "image" ? (latest.remoteThumbUrl || latest.remoteUrl || "") : "",
        });
      }
    } catch (err) {
      console.error("Upload failed:", err);
      toast(
        state.lang === "en"
          ? "Upload failed: " + (err.message || "Please try again.")
          : "అప్‌లోడ్ కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి."
      );
    } finally {
      btn.disabled = false;
      btn.textContent = t("saveUploadBtn");
    }
  }

  /* ---------------- Lightbox ---------------- */
  function openLightboxById(id) {
    if (state.view === "gallery" && state.currentFilteredIds.includes(id)) {
      state.lightboxIndex = state.currentFilteredIds.indexOf(id);
    } else {
      state.currentFilteredIds = state.mediaItems.map((m) => m.id);
      state.lightboxIndex = state.currentFilteredIds.indexOf(id);
    }
    if (state.lightboxIndex < 0) return;
    renderLightbox();
    openModal("lightboxModal");
  }

  function currentLightboxItem() {
    if (state.lightboxIndex < 0) return null;
    const id = state.currentFilteredIds[state.lightboxIndex];
    return state.mediaItems.find((m) => m.id === id) || null;
  }

  function renderLightbox() {
    const item = currentLightboxItem();
    if (!item) return;

    const fam = getFamilyById(item.familyId);
    const fullSrc = getMediaUrl(item, false);
    const stage = $("lbMediaContainer");

    if (item.type === "video") {
      stage.innerHTML = `<video src="${fullSrc}" controls autoplay playsinline></video>`;
    } else {
      stage.innerHTML = `<img src="${fullSrc}" alt="${escapeHtml(item.caption || item.fileName)}" />`;
    }

    $("lbFamilyBadge").textContent = fam ? familyTitle(fam) : "";
    $("lbCaption").textContent = item.caption || item.fileName || "జ్ఞాపకం";

    const details = [];
    details.push(
      `<div><strong>${state.lang === "en" ? "Occasion" : "సందర్భం"}:</strong> ${escapeHtml(
        getEventTagLabel(item.eventTag)
      )}</div>`
    );
    if (item.date) {
      details.push(
        `<div><strong>${state.lang === "en" ? "Date" : "తేదీ"}:</strong> ${escapeHtml(
          formatDisplayDate(item.date)
        )}</div>`
      );
    }
    if (item.uploader) {
      details.push(
        `<div><strong>${state.lang === "en" ? "Added by" : "జతచేసినవారు"}:</strong> ${escapeHtml(
          item.uploader
        )}</div>`
      );
    }
    $("lbDetails").innerHTML = details.join("");

    $("lbLikeBtn").innerHTML = `${item.likedByMe ? "♥" : "♡"} <span id="lbLikeCount">${
      item.likes || 0
    }</span>`;
    $("lbLikeBtn").style.color = item.likedByMe ? "#b91c1c" : "";

    $("lbCoverBtn").hidden = item.type !== "image";

    const hasNav = state.currentFilteredIds.length > 1;
    $("lbPrevBtn").hidden = !hasNav;
    $("lbNextBtn").hidden = !hasNav;

    const list = $("lbCommentList");
    const comments = Array.isArray(item.comments) ? item.comments : [];
    if (!comments.length) {
      list.innerHTML = `<p style="font-size: 0.84rem; color: var(--ink-muted); margin: 4px 0;">${
        state.lang === "en" ? "Be the first to leave a warm wish." : "మొదటి శుభాకాంక్షను మీరు రాయండి."
      }</p>`;
    } else {
      list.innerHTML = comments
        .map(
          (c) => `
            <div class="comment-item">
              <strong>${escapeHtml(c.name)}</strong>
              <p>${escapeHtml(c.text)}</p>
            </div>
          `
        )
        .join("");
    }

    const savedName = localStorage.getItem("cf_last_uploader") || "";
    if (!$("lbCommentName").value && savedName) $("lbCommentName").value = savedName;
  }

  function stepLightbox(dir) {
    if (state.currentFilteredIds.length <= 1) return;
    const len = state.currentFilteredIds.length;
    state.lightboxIndex = (state.lightboxIndex + dir + len) % len;
    renderLightbox();
  }

  async function toggleLike(id) {
    const item = state.mediaItems.find((m) => m.id === id);
    if (!item) return;
    const likedByMe = !item.likedByMe;
    const likes = Math.max(0, (item.likes || 0) + (likedByMe ? 1 : -1));
    await DB.updateMedia(id, { likedByMe, likes });
    item.likedByMe = likedByMe;
    item.likes = likes;
    renderAll();
    if (!$("lightboxModal").hidden) {
      const active = currentLightboxItem();
      if (active && active.id === id) renderLightbox();
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    const item = currentLightboxItem();
    if (!item) return;
    const name = $("lbCommentName").value.trim();
    const text = $("lbCommentText").value.trim();
    if (!name || !text) return;
    localStorage.setItem("cf_last_uploader", name);

    const comments = Array.isArray(item.comments) ? item.comments.slice() : [];
    comments.push({ name, text, createdAt: Date.now() });
    await DB.updateMedia(item.id, { comments });
    item.comments = comments;
    $("lbCommentText").value = "";
    renderLightbox();
    renderAll();
  }

  /* ---------------- Edit & Delete ---------------- */
  function openEditModal(item) {
    state.editingId = item.id;
    $("editFamilySelect").value = item.familyId;
    $("editEventSelect").value = item.eventTag || "everyday";
    $("editDateInput").value = item.date || "";
    $("editUploaderInput").value = item.uploader || "";
    $("editCaptionInput").value = item.caption || "";
    openModal("editModal");
  }

  async function handleSaveEdit() {
    if (!state.editingId) return;
    const patch = {
      familyId: $("editFamilySelect").value,
      eventTag: $("editEventSelect").value,
      date: $("editDateInput").value,
      uploader: $("editUploaderInput").value.trim(),
      caption: $("editCaptionInput").value.trim(),
    };
    await DB.updateMedia(state.editingId, patch);
    closeModal("editModal");
    await loadData();
    if (!$("lightboxModal").hidden) renderLightbox();
    toast(t("updatedToast"));
  }

  async function handleDeleteCurrent() {
    const item = currentLightboxItem();
    if (!item) return;
    if (!window.confirm(t("deleteConfirm"))) return;
    try {
      await DB.deleteMedia(item.id, item);
      revokeItemUrls(item.id);
      closeModal("lightboxModal");
      await loadData();
      toast(t("deletedToast"));
    } catch (err) {
      console.error("Delete failed:", err);
      toast(
        state.lang === "en"
          ? "Could not delete yet: enable DELETE policy in Supabase (see SUPABASE_SETUP.md)."
          : "తొలగించలేకపోయాము: Supabase లో DELETE అనుమతి ఆన్ చేయండి."
      );
    }
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName || "chandragiri-family-memory";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* ---------------- Share & Backup ---------------- */
  async function openShareModal() {
    const stats = await DB.getStorageStats();
    $("shareItemCount").textContent = String(stats.totalItems);
    $("shareUsedSize").textContent = DB.formatBytes(stats.totalBytes);
    $("shareStatusBox").hidden = true;
    const badge = $("syncModeBadge");
    if (badge) {
      if (stats.cloudEnabled) {
        badge.className = "status-box success";
        badge.textContent = "🟢 Live Family Sync Active — అన్ని మొబైల్స్ & ల్యాప్‌టాప్‌లలో వెంటనే అప్‌డేట్ అవుతుంది";
      } else {
        badge.className = "status-box";
        badge.textContent = "🟡 Local Mode — అన్ని ఫోన్‌లలో సింక్ కావడానికి js/cloud-config.js లో Supabase కీలు జతచేయండి";
      }
    }
    openModal("shareModal");
  }

  async function handleExportBackup(includeVideos) {
    const status = $("shareStatusBox");
    status.hidden = false;
    status.className = "status-box";
    status.textContent = "Preparing backup file...";
    try {
      const { payload, skippedVideos, exportedCount } = await DB.exportBackup({ includeVideos });
      const jsonBlob = new Blob([JSON.stringify(payload)], { type: "application/json" });
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadBlob(jsonBlob, `chandragiri-family-backup-${dateStr}.json`);
      status.classList.add("success");
      status.textContent = `Exported ${exportedCount} item(s).${
        skippedVideos ? ` (${skippedVideos} video(s) skipped to keep the file compact.)` : ""
      }`;
    } catch (err) {
      status.classList.add("error");
      status.textContent = "Backup failed: " + (err.message || err);
    }
  }

  async function handleImportBackup(file) {
    if (!file) return;
    const status = $("shareStatusBox");
    status.hidden = false;
    status.className = "status-box";
    status.textContent = "Importing backup...";
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const count = await DB.importBackup(payload);
      await loadData();
      const stats = await DB.getStorageStats();
      $("shareItemCount").textContent = String(stats.totalItems);
      $("shareUsedSize").textContent = DB.formatBytes(stats.totalBytes);
      status.classList.add("success");
      status.textContent = `Imported ${count} memory item(s) into the album!`;
    } catch (err) {
      status.classList.add("error");
      status.textContent = "Import failed: " + (err.message || "Invalid JSON backup file.");
    }
  }

  /* ---------------- Event Wiring ---------------- */
  function bindEvents() {
    $("brandHomeBtn").addEventListener("click", showHome);
    $("navHomeBtn").addEventListener("click", showHome);
    $("navFamiliesBtn").addEventListener("click", () => {
      if (state.view !== "home") showHome();
      setTimeout(() => {
        $("familiesSection").scrollIntoView({ behavior: "smooth" });
      }, 60);
    });
    $("heroBrowseBtn").addEventListener("click", () => openFamilyGallery("all-memories"));
    $("navShareBtn").addEventListener("click", openShareModal);
    $("backToHomeBtn").addEventListener("click", showHome);
    $("viewAllMemoriesBtn").addEventListener("click", () => openFamilyGallery("all-memories"));

    $("headerUploadBtn").addEventListener("click", () => openUploadModal());
    $("heroUploadBtn").addEventListener("click", () => openUploadModal());
    $("galleryUploadBtn").addEventListener("click", () => openUploadModal());
    $("emptyUploadBtn").addEventListener("click", () => openUploadModal());
    $("mobileUploadFab").addEventListener("click", () => openUploadModal());

    $("langToggleBtn").addEventListener("click", () => {
      state.lang = state.lang === "te" ? "en" : "te";
      localStorage.setItem("cf_lang", state.lang);
      applyTranslations();
    });

    document.addEventListener("click", (e) => {
      const closeTarget = e.target.closest("[data-close-modal]");
      if (closeTarget) {
        closeModal(closeTarget.getAttribute("data-close-modal"));
        return;
      }

      const openFam = e.target.closest("[data-open-family]");
      if (openFam) {
        openFamilyGallery(openFam.getAttribute("data-open-family"));
        return;
      }

      const upFam = e.target.closest("[data-upload-family]");
      if (upFam) {
        e.stopPropagation();
        openUploadModal(upFam.getAttribute("data-upload-family"));
        return;
      }

      const likeBtn = e.target.closest("[data-like-id]");
      if (likeBtn) {
        e.stopPropagation();
        toggleLike(likeBtn.getAttribute("data-like-id"));
        return;
      }

      const lbOpen = e.target.closest("[data-open-lightbox]");
      if (lbOpen) {
        openLightboxById(lbOpen.getAttribute("data-open-lightbox"));
        return;
      }

      const remPending = e.target.closest("[data-remove-pending]");
      if (remPending) {
        const idx = Number(remPending.getAttribute("data-remove-pending"));
        const [removed] = state.pendingFiles.splice(idx, 1);
        if (removed) URL.revokeObjectURL(removed.previewUrl);
        renderPendingPreviews();
        return;
      }

      if (e.target.classList && e.target.classList.contains("modal-backdrop")) {
        closeModal(e.target.id);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        ["lightboxModal", "editModal", "uploadModal", "shareModal"].forEach((id) => {
          if (!$(id).hidden) closeModal(id);
        });
      } else if (!$("lightboxModal").hidden && e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA") {
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
      } else if (e.key === "Enter" && e.target.hasAttribute("data-open-family")) {
        openFamilyGallery(e.target.getAttribute("data-open-family"));
      } else if (e.key === "Enter" && e.target.hasAttribute("data-open-lightbox")) {
        openLightboxById(e.target.getAttribute("data-open-lightbox"));
      }
    });

    $("mediaFilterTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (!btn) return;
      state.filterType = btn.getAttribute("data-filter");
      renderGalleryView();
    });
    $("gallerySearchInput").addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderGalleryView();
    });
    $("gallerySortSelect").addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderGalleryView();
    });

    const dropzone = $("uploadDropzone");
    const fileInput = $("uploadFileInput");
    $("pickFilesBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      fileInput.click();
    });
    dropzone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => addPendingFiles(fileInput.files));
    ["dragenter", "dragover"].forEach((ev) => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropzone.classList.add("is-dragover");
      });
    });
    ["dragleave", "drop"].forEach((ev) => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropzone.classList.remove("is-dragover");
      });
    });
    dropzone.addEventListener("drop", (e) => addPendingFiles(e.dataTransfer.files));
    $("uploadSubmitBtn").addEventListener("click", handleUploadSubmit);

    $("lbPrevBtn").addEventListener("click", () => stepLightbox(-1));
    $("lbNextBtn").addEventListener("click", () => stepLightbox(1));
    $("lbLikeBtn").addEventListener("click", () => {
      const item = currentLightboxItem();
      if (item) toggleLike(item.id);
    });
    $("lbDownloadBtn").addEventListener("click", async () => {
      const item = currentLightboxItem();
      if (!item) return;
      try {
        const blob = await resolveItemBlob(item);
        if (blob) downloadBlob(blob, item.fileName);
      } catch {
        if (item.remoteUrl) window.open(item.remoteUrl, "_blank", "noopener");
      }
    });
    $("lbCoverBtn").addEventListener("click", async () => {
      const item = currentLightboxItem();
      if (!item || item.type !== "image") return;
      await DB.setCover(item.familyId, item.id);
      state.covers[item.familyId] = item.id;
      renderAll();
      toast(t("coverUpdated"));
    });
    $("lbEditBtn").addEventListener("click", () => {
      const item = currentLightboxItem();
      if (item) openEditModal(item);
    });
    $("lbDeleteBtn").addEventListener("click", handleDeleteCurrent);
    $("lbCommentForm").addEventListener("submit", handleAddComment);
    $("editSaveBtn").addEventListener("click", handleSaveEdit);

    $("exportPhotosBtn").addEventListener("click", () => handleExportBackup(false));
    $("exportAllBtn").addEventListener("click", () => handleExportBackup(true));
    $("importBackupBtn").addEventListener("click", () => $("importBackupInput").click());
    $("importBackupInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleImportBackup(file);
      e.target.value = "";
    });
    $("copyPageLinkBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        toast(state.lang === "en" ? "Link copied!" : "లింక్ కాపీ చేయబడింది!");
      } catch {
        toast(location.href);
      }
    });
  }

  /* ---------------- 2-Stage Full-Screen Welcome Intro ---------------- */
  function initWelcomeIntro() {
    const overlay = $("welcomeIntro");
    const titleStage = $("welcomeTitleStage");
    const videoStage = $("welcomeVideoStage");
    const video = $("welcomeVideo");
    const playBtn = $("welcomePlayBtn");
    const muteBtn = $("welcomeMuteBtn");
    const progressFill = $("welcomeProgressFill");
    const errorEnterBtn = $("welcomeErrorEnterBtn");
    const skipBtn = $("welcomeSkipBtn");
    const replayBtn = $("replayWelcomeBtn");

    if (!overlay || !video || !titleStage || !videoStage) {
      document.body.classList.remove("intro-active");
      return;
    }

    let revealed = false;
    let stage2Started = false;
    let titleTimer = null;

    function openMainWebsite() {
      if (revealed) return;
      revealed = true;
      if (titleTimer) {
        clearTimeout(titleTimer);
        titleTimer = null;
      }
      overlay.classList.add("is-leaving");
      document.body.classList.remove("intro-active");
      setTimeout(() => {
        overlay.hidden = true;
        overlay.classList.remove("is-leaving");
        try {
          video.pause();
        } catch {
          // ignore
        }
      }, 680);
    }

    function updateMuteIcon() {
      if (!muteBtn) return;
      muteBtn.textContent = video.muted ? "🔇" : "🔊";
      muteBtn.setAttribute("aria-label", video.muted ? "Unmute sound" : "Mute sound");
    }

    function tryPlayWithSound() {
      video.muted = false;
      updateMuteIcon();
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (playBtn) playBtn.hidden = true;
          })
          .catch(() => {
            // Browser blocked autoplay with sound — show clean bottom Play pill (zero blur)
            if (playBtn) playBtn.hidden = false;
          });
      }
    }

    // Transition from full-screen "చంద్రగిరి కుటుంబం" title -> entire-screen video
    function showVideoStage() {
      if (stage2Started || revealed) return;
      stage2Started = true;
      if (titleTimer) {
        clearTimeout(titleTimer);
        titleTimer = null;
      }

      videoStage.hidden = false;
      requestAnimationFrame(() => {
        videoStage.classList.add("is-visible");
      });
      titleStage.classList.add("is-fading");

      try {
        video.currentTime = 0;
      } catch {
        // ignore if not loaded yet
      }
      tryPlayWithSound();

      setTimeout(() => {
        titleStage.hidden = true;
        titleStage.classList.remove("is-fading");
      }, 720);
    }

    function startIntro() {
      revealed = false;
      stage2Started = false;
      if (titleTimer) {
        clearTimeout(titleTimer);
        titleTimer = null;
      }

      overlay.hidden = false;
      overlay.classList.remove("is-leaving");
      document.body.classList.add("intro-active");

      // Show Stage 1 (entire-screen "చంద్రగిరి కుటుంబం") first
      titleStage.hidden = false;
      titleStage.classList.remove("is-fading");
      videoStage.hidden = true;
      videoStage.classList.remove("is-visible");

      if (progressFill) progressFill.style.width = "0%";
      if (playBtn) playBtn.hidden = true;
      if (errorEnterBtn) errorEnterBtn.hidden = true;

      try {
        video.pause();
        video.currentTime = 0;
      } catch {
        // ignore
      }

      // Hold the full-screen title splash, then glide into the full-screen video
      titleTimer = setTimeout(showVideoStage, 2600);
    }

    // Tapping the title screen advances immediately AND unlocks full Telugu audio autoplay
    titleStage.addEventListener("click", showVideoStage);

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        video.muted = false;
        updateMuteIcon();
        playBtn.hidden = true;
        video.play().catch(() => {
          video.muted = true;
          updateMuteIcon();
          video.play().catch(() => {
            if (errorEnterBtn) errorEnterBtn.hidden = false;
          });
        });
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener("click", () => {
        video.muted = !video.muted;
        updateMuteIcon();
      });
    }

    video.addEventListener("timeupdate", () => {
      if (progressFill && video.duration > 0) {
        const pct = Math.min(100, (video.currentTime / video.duration) * 100);
        progressFill.style.width = pct.toFixed(1) + "%";
      }
    });

    video.addEventListener("ended", () => {
      if (progressFill) progressFill.style.width = "100%";
      openMainWebsite();
    });

    video.addEventListener("error", () => {
      if (playBtn) playBtn.hidden = true;
      if (errorEnterBtn) errorEnterBtn.hidden = false;
    });

    if (errorEnterBtn) errorEnterBtn.addEventListener("click", openMainWebsite);
    if (skipBtn) skipBtn.addEventListener("click", openMainWebsite);
    if (replayBtn) replayBtn.addEventListener("click", startIntro);
    video.addEventListener("click", () => {
      if (video.paused && !revealed && stage2Started) tryPlayWithSound();
    });

    // Only show Welcome Intro on initial visit or manual browser refresh (F5 / pull-to-refresh).
    // Clicking "Home" in any navigation bar sets `cf_skip_intro_once` so it jumps straight to Home!
    let skipOnce = false;
    let isReload = false;
    try {
      skipOnce = sessionStorage.getItem("cf_skip_intro_once") === "1";
      sessionStorage.removeItem("cf_skip_intro_once");
      const nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || null;
      isReload = nav ? nav.type === "reload" : Boolean(performance.navigation && performance.navigation.type === 1);
    } catch {}

    if (skipOnce && !isReload) {
      revealed = true;
      overlay.hidden = true;
      document.body.classList.remove("intro-active");
      try { video.pause(); } catch {}
      return;
    }

    startIntro();
  }

  /* ---------------- Boot ---------------- */
  async function init() {
    bindEvents();
    applyTranslations();
    initWelcomeIntro();
    await loadData();

    if (DB.isCloudEnabled && DB.isCloudEnabled()) {
      let syncTimer = null;
      const scheduleSync = () => {
        if (syncTimer) clearTimeout(syncTimer);
        syncTimer = setTimeout(async () => {
          await loadData();
          if (!$("lightboxModal").hidden) renderLightbox();
        }, 300);
      };
      DB.subscribeChanges(scheduleSync);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") scheduleSync();
      });
    }

    const hash = (location.hash || "").replace("#", "");
    if (hash === "all-memories" || getFamilyById(hash)) {
      openFamilyGallery(hash);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
