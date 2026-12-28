/**
 * Chandragiri Family (చంద్రగిరి కుటుంబం) — Main Interactive Controller
 */
(function () {
  const {
    FAMILY_SECTIONS,
    EVENT_TAGS,
    TELUGU_BLESSINGS,
    STUDIO_FILTERS,
    STUDIO_FRAMES,
    AI_PROMPT_STYLES,
    UI_TEXT,
  } = window.CF_DATA;
  const DB = window.CF_DB;
  const AI = window.CF_AI;

  // App state
  const state = {
    lang: localStorage.getItem("cf_lang") || "te",
    view: "home", // "home" | "gallery"
    activeFamilyId: "all-memories", // family id or "all-memories"
    filterType: "all", // "all" | "image" | "video" | "ai" | "favorites"
    searchQuery: "",
    sortBy: "newest",
    mediaItems: [],
    covers: {},
    objectUrls: new Map(), // key: id + '_full' | id + '_thumb'
    pendingFiles: [], // [{ file, previewUrl, isVideo }]
    currentFilteredIds: [],
    lightboxIndex: -1,
    editingId: null,
    // Studio state
    studio: {
      tab: "instant",
      sourceImage: null,
      sourceLabel: "",
      filterId: "original",
      brightness: 100,
      contrast: 100,
      saturate: 100,
      vignette: 20,
      frame: "gold",
      text: "చంద్రగిరి కుటుంబ శుభాకాంక్షలు",
      subText: "",
      textPos: "bottom",
      textSize: 100,
      genStyleId: "oil-painting",
      genBlob: null,
      genPreviewUrl: "",
    },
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
    setTimeout(() => {
      el.remove();
    }, 3200);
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
    renderStudioChips();
    renderAll();
  }

  function populateSelectOptions() {
    const familySelectIds = [
      "uploadFamilySelect",
      "studioFamilySelect",
      "genFamilySelect",
      "editFamilySelect",
    ];
    familySelectIds.forEach((id) => {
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
      console.error("Failed to load IndexedDB data:", err);
      toast("Storage could not be opened in this browser.");
    }
    renderAll();
  }

  function getFamilyCoverSrc(family) {
    const coverId = state.covers && state.covers[family.id];
    if (coverId) {
      const coverItem = state.mediaItems.find((m) => m.id === coverId && m.type === "image");
      if (coverItem) return getMediaUrl(coverItem, true);
    }
    // Automatically show the latest uploaded photo if user hasn't picked a manual cover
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

  /* ---------------- Rendering ---------------- */
  function renderAll() {
    renderStats();
    renderFamilyGrid();
    renderRecentSection();
    renderFooterLinks();
    if (state.view === "gallery") {
      renderGalleryView();
    }
  }

  function renderStats() {
    const photos = state.mediaItems.filter((m) => m.type === "image").length;
    const videos = state.mediaItems.filter((m) => m.type === "video").length;
    const ai = state.mediaItems.filter((m) => m.isAI).length;
    $("statFamilies").textContent = String(FAMILY_SECTIONS.length);
    $("statPhotos").textContent = String(photos);
    $("statVideos").textContent = String(videos);
    $("statAi").textContent = String(ai);
  }

  function renderFamilyGrid() {
    const grid = $("familyGrid");
    if (!grid) return;

    const cards = FAMILY_SECTIONS.map((family) => {
      const counts = getFamilyCounts(family.id);
      const coverSrc = getFamilyCoverSrc(family);
      const chapter = String(family.order).padStart(2, "0");
      const metaText =
        state.lang === "en"
          ? `${counts.photos} Photos · ${counts.videos} Videos`
          : `${counts.photos} ఫోటోలు · ${counts.videos} వీడియోలు`;
      return `
        <article class="family-card ${family.featured ? "featured" : ""}">
          <div class="family-card-media" data-open-family="${family.id}" role="button" tabindex="0" aria-label="${escapeHtml(family.titleEn)}">
            <img src="${coverSrc}" alt="${escapeHtml(family.titleEn)}" loading="lazy" />
            <button type="button" class="card-quick-add" data-upload-family="${family.id}" title="${escapeHtml(t("addHere"))}" aria-label="${escapeHtml(t("addHere"))}">+</button>
          </div>
          <div class="family-card-body" data-open-family="${family.id}">
            <span class="family-chapter">${chapter}</span>
            <h3 class="family-card-title">${escapeHtml(familyTitle(family))}</h3>
            <p class="family-card-sub">${escapeHtml(familySub(family))}</p>
            <div class="family-card-meta">${metaText}</div>
          </div>
        </article>
      `;
    }).join("");

    // Symmetrical 8th editorial tile so the 4 × 2 desktop grid is perfectly balanced
    const quickTile = `
      <aside class="album-action-tile" aria-label="Quick upload and AI Studio">
        <div class="tile-icon-ring" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </div>
        <h3>${state.lang === "en" ? "Add a Memory" : "కొత్త జ్ఞాపకం జతచేయండి"}</h3>
        <p>${
          state.lang === "en"
            ? "Upload photos, videos, or design a Telugu greeting card."
            : "ఫోటోలు, వీడియోలు లేదా తెలుగు శుభాకాంక్ష కార్డు జతచేయండి."
        }</p>
        <div class="tile-btn-row">
          <button type="button" class="btn btn-primary btn-sm" data-upload-family="all-together">+ ${escapeHtml(
            t("uploadBtn")
          )}</button>
          <button type="button" class="btn btn-outline btn-sm" data-open-studio-quick="1">${escapeHtml(
            t("navStudio")
          )}</button>
        </div>
      </aside>
    `;

    grid.innerHTML = cards + quickTile;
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
            ${item.isAI ? `<span class="badge badge-ai">✨ AI</span>` : ""}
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
    if (!state.mediaItems.length) {
      sec.hidden = true;
      return;
    }
    sec.hidden = false;
    const recent = state.mediaItems.slice(0, 8);
    grid.innerHTML = recent.map(createMediaCardHtml).join("");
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
    $("galleryBannerImg").src = isAll
      ? "assets/cover-all-together.jpg"
      : getFamilyCoverSrc(fam);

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

    // Filter media items
    let items = isAll
      ? state.mediaItems.slice()
      : state.mediaItems.filter((m) => m.familyId === state.activeFamilyId);

    const totalPhotos = items.filter((m) => m.type === "image").length;
    const totalVideos = items.filter((m) => m.type === "video").length;
    $("galleryBannerCounts").innerHTML = `📷 ${totalPhotos} ${escapeHtml(t("photoCount"))} &nbsp;•&nbsp; 🎬 ${totalVideos} ${escapeHtml(t("videoCount"))}`;

    if (state.filterType === "image") items = items.filter((m) => m.type === "image");
    else if (state.filterType === "video") items = items.filter((m) => m.type === "video");
    else if (state.filterType === "ai") items = items.filter((m) => m.isAI);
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
      // Stop any playing video
      const mediaWrap = $("lbMediaContainer");
      if (mediaWrap) mediaWrap.innerHTML = "";
      state.lightboxIndex = -1;
    }
    const anyOpen = Array.from(document.querySelectorAll(".modal-backdrop")).some((m) => !m.hidden);
    if (!anyOpen) document.body.style.overflow = "";
  }

  /* ---------------- Upload Flow ---------------- */
  function clearPendingFiles() {
    state.pendingFiles.forEach((pf) => URL.revokeObjectURL(pf.previewUrl));
    state.pendingFiles = [];
    $("uploadPreviews").innerHTML = "";
    $("uploadFileInput").value = "";
    $("uploadAiOptionRow").hidden = true;
    $("uploadOpenInAiCheckbox").checked = false;
    updateUploadSubmitLabel();
  }

  function updateUploadSubmitLabel() {
    const btn = $("uploadSubmitBtn");
    if (!btn) return;
    btn.textContent = $("uploadOpenInAiCheckbox").checked
      ? t("openAiFlowBtn")
      : t("saveUploadBtn");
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
    const wrap = $("uploadPreviews");
    wrap.innerHTML = state.pendingFiles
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

    // Show optional AI creation toggle when exactly a photo (or at least 1 photo) is selected
    const hasPhoto = state.pendingFiles.some((pf) => !pf.isVideo);
    $("uploadAiOptionRow").hidden = !hasPhoto;
    if (!hasPhoto) $("uploadOpenInAiCheckbox").checked = false;
    updateUploadSubmitLabel();
  }

  async function handleUploadSubmit() {
    if (!state.pendingFiles.length) {
      toast(state.lang === "en" ? "Please select at least one photo or video." : "దయచేసి కనీసం ఒక ఫోటో లేదా వీడియోను ఎంచుకోండి.");
      return;
    }

    const familyId = $("uploadFamilySelect").value;
    const uploader = $("uploadNameInput").value.trim();
    const caption = $("uploadCaptionInput").value.trim();
    const eventTag = $("uploadEventSelect").value;
    const date = $("uploadDateInput").value || new Date().toISOString().slice(0, 10);

    if (uploader) localStorage.setItem("cf_last_uploader", uploader);

    // Optional handoff to AI Creation Studio for first photo
    if ($("uploadOpenInAiCheckbox").checked) {
      const firstPhoto = state.pendingFiles.find((pf) => !pf.isVideo);
      if (firstPhoto) {
        const fileCopy = firstPhoto.file;
        closeModal("uploadModal");
        openStudioWithBlob(fileCopy, { familyId, uploader, caption });
        return;
      }
    }

    const btn = $("uploadSubmitBtn");
    btn.disabled = true;
    btn.textContent = t("savingText");

    try {
      for (const pf of state.pendingFiles) {
        const type = pf.isVideo ? "video" : "image";
        const thumbBlob = type === "image" ? await DB.createImageThumbnail(pf.file) : null;
        await DB.addMedia({
          familyId,
          type,
          mimeType: pf.file.type,
          fileName: pf.file.name,
          caption,
          uploader,
          eventTag,
          date,
          isAI: false,
          blob: pf.file,
          thumbBlob,
        });
      }
      clearPendingFiles();
      closeModal("uploadModal");
      await loadData();
      toast(t("uploadedToast"));
      openFamilyGallery(familyId);
    } catch (err) {
      console.error("Upload failed:", err);
      toast(state.lang === "en" ? "Could not save file. Storage may be full." : "ఫైల్ సేవ్ కాలేదు. స్టోరేజ్ నిండిపోయిందేమో చూడండి.");
    } finally {
      btn.disabled = false;
      updateUploadSubmitLabel();
    }
  }

  /* ---------------- Lightbox ---------------- */
  function openLightboxById(id) {
    // Build navigation list from current view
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
    details.push(`<div><strong>${state.lang === "en" ? "Occasion" : "సందర్భం"}:</strong> ${escapeHtml(getEventTagLabel(item.eventTag))}</div>`);
    if (item.date) details.push(`<div><strong>${state.lang === "en" ? "Date" : "తేదీ"}:</strong> ${escapeHtml(formatDisplayDate(item.date))}</div>`);
    if (item.uploader) details.push(`<div><strong>${state.lang === "en" ? "Added by" : "జతచేసినవారు"}:</strong> ${escapeHtml(item.uploader)}</div>`);
    if (item.isAI) details.push(`<div style="color: #8c6216;"><strong>✨ AI Creation</strong> ${item.aiNote ? "— " + escapeHtml(item.aiNote) : ""}</div>`);
    $("lbDetails").innerHTML = details.join("");

    $("lbLikeCount").textContent = String(item.likes || 0);
    $("lbLikeBtn").innerHTML = `${item.likedByMe ? "♥" : "♡"} <span id="lbLikeCount">${item.likes || 0}</span>`;
    $("lbLikeBtn").style.color = item.likedByMe ? "#b91c1c" : "";

    // Cover & AI studio buttons only apply to images
    $("lbCoverBtn").hidden = item.type !== "image";
    $("lbAiBtn").hidden = item.type !== "image";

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

  /* Deletion is permanently disabled to protect all family uploads across every device. */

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

  /* ---------------- AI Creative Studio ---------------- */
  function renderStudioChips() {
    const fWrap = $("studioFilterChips");
    if (fWrap) {
      fWrap.innerHTML = STUDIO_FILTERS.map(
        (f) =>
          `<button type="button" class="choice-chip ${state.studio.filterId === f.id ? "is-active" : ""}" data-studio-filter="${f.id}">${escapeHtml(
            state.lang === "en" ? f.labelEn : f.labelTe
          )}</button>`
      ).join("");
    }

    const frWrap = $("studioFrameChips");
    if (frWrap) {
      frWrap.innerHTML = STUDIO_FRAMES.map(
        (fr) =>
          `<button type="button" class="choice-chip ${state.studio.frame === fr.id ? "is-active" : ""}" data-studio-frame="${fr.id}">${escapeHtml(
            state.lang === "en" ? fr.labelEn : fr.labelTe
          )}</button>`
      ).join("");
    }

    const bWrap = $("studioBlessingChips");
    if (bWrap) {
      bWrap.innerHTML = TELUGU_BLESSINGS.map(
        (msg) => `<button type="button" class="choice-chip" data-blessing="${escapeHtml(msg)}">${escapeHtml(msg)}</button>`
      ).join("");
    }

    const gWrap = $("genStyleChips");
    if (gWrap) {
      gWrap.innerHTML = AI_PROMPT_STYLES.map(
        (st) =>
          `<button type="button" class="choice-chip ${state.studio.genStyleId === st.id ? "is-active" : ""}" data-gen-style="${st.id}">${escapeHtml(
            state.lang === "en" ? st.labelEn : st.labelTe
          )}</button>`
      ).join("");
    }
  }

  function renderStudioPreview() {
    const canvas = $("studioCanvas");
    if (!canvas) return;
    const filterObj = STUDIO_FILTERS.find((f) => f.id === state.studio.filterId) || STUDIO_FILTERS[0];
    AI.renderStudioCanvas(canvas, state.studio.sourceImage, {
      filterCss: filterObj.css,
      brightness: state.studio.brightness,
      contrast: state.studio.contrast,
      saturate: state.studio.saturate,
      vignette: state.studio.vignette,
      frame: state.studio.frame,
      text: state.studio.text,
      subText: state.studio.subText,
      textPosition: state.studio.textPos,
      textPositionOverride: state.studio.textPos !== "center",
      textSize: state.studio.textSize,
    });
  }

  function switchStudioTab(tabName) {
    state.studio.tab = tabName;
    $("studioInstantPane").hidden = tabName !== "instant";
    $("studioGenPane").hidden = tabName !== "generative";
    $("studioInstantFooter").hidden = tabName !== "instant";
    document.querySelectorAll("[data-studio-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-studio-tab") === tabName);
    });
    if (tabName === "instant") renderStudioPreview();
  }

  function loadBlobIntoStudio(blob, label) {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      state.studio.sourceImage = img;
      state.studio.sourceLabel = label || "Photo";
      URL.revokeObjectURL(url);
      renderStudioPreview();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      toast("Could not load selected image.");
    };
    img.src = url;
  }

  function openStudioModal(opts) {
    const o = opts || {};
    const targetFam =
      o.familyId ||
      (state.view === "gallery" && state.activeFamilyId !== "all-memories"
        ? state.activeFamilyId
        : "all-together");
    $("studioFamilySelect").value = targetFam;
    $("genFamilySelect").value = targetFam;
    $("studioUploaderInput").value = o.uploader || localStorage.getItem("cf_last_uploader") || "";
    if (typeof o.caption === "string" && o.caption) {
      state.studio.text = o.caption;
    }
    $("studioTextInput").value = state.studio.text;
    $("studioSubTextInput").value = state.studio.subText;
    $("studioBrightness").value = state.studio.brightness;
    $("studioContrast").value = state.studio.contrast;
    $("studioSaturate").value = state.studio.saturate;
    $("studioVignette").value = state.studio.vignette;
    $("studioTextSize").value = state.studio.textSize;
    $("studioTextPos").value = state.studio.textPos;
    $("genApiKeyInput").value = AI.getSavedGeminiKey();
    $("genModelInput").value = AI.getSavedGeminiModel();

    renderStudioChips();
    switchStudioTab("instant");
    openModal("studioModal");
    renderStudioPreview();
  }

  function openStudioWithBlob(blob, meta) {
    openStudioModal(meta);
    loadBlobIntoStudio(blob, meta && meta.caption);
  }

  async function saveStudioCanvasToAlbum() {
    const canvas = $("studioCanvas");
    const blob = await AI.canvasToBlob(canvas, "image/jpeg", 0.92);
    if (!blob) return;
    const familyId = $("studioFamilySelect").value;
    const uploader = $("studioUploaderInput").value.trim();
    if (uploader) localStorage.setItem("cf_last_uploader", uploader);
    const caption = ($("studioTextInput").value || "").trim() || "చంద్రగిరి కుటుంబ AI సృష్టి";
    const filterObj = STUDIO_FILTERS.find((f) => f.id === state.studio.filterId);
    const frameObj = STUDIO_FRAMES.find((fr) => fr.id === state.studio.frame);
    const thumbBlob = await DB.createImageThumbnail(blob);

    await DB.addMedia({
      familyId,
      type: "image",
      mimeType: "image/jpeg",
      fileName: "chandragiri-ai-card-" + Date.now() + ".jpg",
      caption,
      uploader,
      eventTag: "ai-art",
      date: new Date().toISOString().slice(0, 10),
      isAI: true,
      aiNote: `Instant Studio (${filterObj ? filterObj.labelEn : "Style"} • ${frameObj ? frameObj.labelEn : "Frame"})`,
      blob,
      thumbBlob,
    });

    closeModal("studioModal");
    await loadData();
    toast(t("uploadedToast"));
    openFamilyGallery(familyId);
  }

  async function handleGenerativeAiRun() {
    const apiKey = $("genApiKeyInput").value.trim();
    const model = $("genModelInput").value.trim() || AI.DEFAULT_GEMINI_MODEL;
    const rawPrompt = $("genPromptInput").value.trim();
    const statusBox = $("genStatusBox");
    const styleObj = AI_PROMPT_STYLES.find((s) => s.id === state.studio.genStyleId);
    const sourceFile = $("genSourceInput").files && $("genSourceInput").files[0];

    statusBox.hidden = false;
    statusBox.className = "status-box";

    if (!apiKey) {
      statusBox.classList.add("error");
      statusBox.textContent =
        "Please enter your Google Gemini API key first (or use the free Instant Studio tab).";
      return;
    }
    if (!rawPrompt && !sourceFile) {
      statusBox.classList.add("error");
      statusBox.textContent = "Please write a prompt or choose a reference photo.";
      return;
    }

    AI.saveGeminiKey(apiKey);
    AI.saveGeminiModel(model);

    const fullPrompt = [
      rawPrompt || "Transform this family photograph gracefully",
      styleObj ? styleObj.promptSuffix : "",
    ]
      .filter(Boolean)
      .join(" ");

    const runBtn = $("genRunBtn");
    runBtn.disabled = true;
    statusBox.textContent = "Generating AI artwork via Gemini API...";

    try {
      const blob = await AI.generateWithGemini({
        apiKey,
        model,
        prompt: fullPrompt,
        sourceBlob: sourceFile || null,
      });
      if (state.studio.genPreviewUrl) URL.revokeObjectURL(state.studio.genPreviewUrl);
      state.studio.genBlob = blob;
      state.studio.genPreviewUrl = URL.createObjectURL(blob);

      $("genPreviewPlaceholder").hidden = true;
      const img = $("genResultImg");
      img.src = state.studio.genPreviewUrl;
      img.hidden = false;
      $("genApplyToCardBtn").hidden = false;
      $("genSaveToAlbumBtn").hidden = false;

      statusBox.classList.add("success");
      statusBox.textContent = "AI creation ready! Save it to your family album or open in the frame studio.";
    } catch (err) {
      statusBox.classList.add("error");
      statusBox.textContent = err && err.message ? err.message : "AI generation failed.";
    } finally {
      runBtn.disabled = false;
    }
  }

  async function saveGenerativeImageToAlbum() {
    if (!state.studio.genBlob) return;
    const familyId = $("genFamilySelect").value;
    const uploader = localStorage.getItem("cf_last_uploader") || "";
    const promptText = $("genPromptInput").value.trim();
    const thumbBlob = await DB.createImageThumbnail(state.studio.genBlob);

    await DB.addMedia({
      familyId,
      type: "image",
      mimeType: state.studio.genBlob.type || "image/png",
      fileName: "chandragiri-gemini-ai-" + Date.now() + ".png",
      caption: promptText.slice(0, 140) || "చంద్రగిరి కుటుంబ AI సృష్టి",
      uploader,
      eventTag: "ai-art",
      date: new Date().toISOString().slice(0, 10),
      isAI: true,
      aiNote: "Generated with Gemini AI",
      blob: state.studio.genBlob,
      thumbBlob,
    });

    closeModal("studioModal");
    await loadData();
    toast(t("uploadedToast"));
    openFamilyGallery(familyId);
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
        badge.textContent = "🟢 Live Family Sync Active — అన్ని మొబైల్స్ & ల్యాప్‌టాప్‌లలో ఆటోమేటిక్ అప్‌డేట్ • తొలగింపు బ్లాక్ చేయబడింది";
      } else {
        badge.className = "status-box";
        badge.textContent = "🟡 Local Mode (ఈ బ్రౌజర్‌లో మాత్రమే) — అన్ని ఫోన్‌లలో సింక్ కావడానికి js/cloud-config.js లో Supabase కీలు జతచేయండి (తొలగింపు ఎప్పటికీ బ్లాక్ చేయబడింది).";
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
      const count = await DB.importBackup(payload, { merge: true });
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
    // Header & hero nav
    $("brandHomeBtn").addEventListener("click", showHome);
    $("navHomeBtn").addEventListener("click", showHome);
    $("navFamiliesBtn").addEventListener("click", () => {
      if (state.view !== "home") showHome();
      setTimeout(() => {
        $("familiesSection").scrollIntoView({ behavior: "smooth" });
      }, 60);
    });
    $("heroBrowseBtn").addEventListener("click", () => {
      openFamilyGallery("all-memories");
    });
    $("navStudioBtn").addEventListener("click", () => openStudioModal());
    $("heroStudioBtn").addEventListener("click", () => openStudioModal());
    $("promoStudioBtn").addEventListener("click", () => openStudioModal());
    $("galleryStudioBtn").addEventListener("click", () => openStudioModal());
    $("navShareBtn").addEventListener("click", openShareModal);
    $("backToHomeBtn").addEventListener("click", showHome);
    $("viewAllMemoriesBtn").addEventListener("click", () => openFamilyGallery("all-memories"));

    // Upload triggers
    $("headerUploadBtn").addEventListener("click", () => openUploadModal());
    $("heroUploadBtn").addEventListener("click", () => openUploadModal());
    $("galleryUploadBtn").addEventListener("click", () => openUploadModal());
    $("emptyUploadBtn").addEventListener("click", () => openUploadModal());
    $("mobileUploadFab").addEventListener("click", () => openUploadModal());

    // Language toggle
    $("langToggleBtn").addEventListener("click", () => {
      state.lang = state.lang === "te" ? "en" : "te";
      localStorage.setItem("cf_lang", state.lang);
      applyTranslations();
    });

    // Global delegated clicks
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

      const openStudioQuick = e.target.closest("[data-open-studio-quick]");
      if (openStudioQuick) {
        openStudioModal();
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

      const studioTab = e.target.closest("[data-studio-tab]");
      if (studioTab) {
        switchStudioTab(studioTab.getAttribute("data-studio-tab"));
        return;
      }

      const sFilter = e.target.closest("[data-studio-filter]");
      if (sFilter) {
        state.studio.filterId = sFilter.getAttribute("data-studio-filter");
        renderStudioChips();
        renderStudioPreview();
        return;
      }

      const sFrame = e.target.closest("[data-studio-frame]");
      if (sFrame) {
        state.studio.frame = sFrame.getAttribute("data-studio-frame");
        renderStudioChips();
        renderStudioPreview();
        return;
      }

      const blessing = e.target.closest("[data-blessing]");
      if (blessing) {
        state.studio.text = blessing.getAttribute("data-blessing");
        $("studioTextInput").value = state.studio.text;
        renderStudioPreview();
        return;
      }

      const gStyle = e.target.closest("[data-gen-style]");
      if (gStyle) {
        state.studio.genStyleId = gStyle.getAttribute("data-gen-style");
        renderStudioChips();
        return;
      }

      // Close modal on backdrop click
      if (e.target.classList && e.target.classList.contains("modal-backdrop")) {
        closeModal(e.target.id);
      }
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        ["lightboxModal", "editModal", "uploadModal", "studioModal", "shareModal"].forEach((id) => {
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

    // Gallery filters/search/sort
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

    // Upload dropzone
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
    $("uploadOpenInAiCheckbox").addEventListener("change", updateUploadSubmitLabel);
    $("uploadSubmitBtn").addEventListener("click", handleUploadSubmit);

    // Lightbox actions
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
    $("lbAiBtn").addEventListener("click", async () => {
      const item = currentLightboxItem();
      if (!item || item.type !== "image") return;
      try {
        const blob = await resolveItemBlob(item);
        if (!blob) return;
        closeModal("lightboxModal");
        openStudioWithBlob(blob, {
          familyId: item.familyId,
          uploader: item.uploader,
          caption: item.caption,
        });
      } catch {
        toast(state.lang === "en" ? "Could not load photo into AI Studio." : "ఫోటోను AI స్టూడియోలో తెరవలేకపోయాము.");
      }
    });
    $("lbEditBtn").addEventListener("click", () => {
      const item = currentLightboxItem();
      if (item) openEditModal(item);
    });
    $("lbCommentForm").addEventListener("submit", handleAddComment);
    $("editSaveBtn").addEventListener("click", handleSaveEdit);

    // Studio Instant controls
    $("studioPickPhotoBtn").addEventListener("click", () => $("studioPhotoInput").click());
    $("studioPhotoInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) loadBlobIntoStudio(file, file.name);
    });
    $("studioClearPhotoBtn").addEventListener("click", () => {
      state.studio.sourceImage = null;
      state.studio.sourceLabel = "";
      $("studioPhotoInput").value = "";
      renderStudioPreview();
    });
    $("studioDownloadBtn").addEventListener("click", async () => {
      const blob = await AI.canvasToBlob($("studioCanvas"), "image/png", 0.95);
      if (blob) downloadBlob(blob, "chandragiri-family-greeting.png");
    });
    $("studioSaveToAlbumBtn").addEventListener("click", saveStudioCanvasToAlbum);

    [
      ["studioBrightness", "brightness", "studioBrightnessVal"],
      ["studioContrast", "contrast", "studioContrastVal"],
      ["studioSaturate", "saturate", "studioSaturateVal"],
      ["studioVignette", "vignette", "studioVignetteVal"],
    ].forEach(([id, key, labelId]) => {
      $(id).addEventListener("input", (e) => {
        state.studio[key] = Number(e.target.value);
        $(labelId).textContent = state.studio[key] + "%";
        renderStudioPreview();
      });
    });
    $("studioTextInput").addEventListener("input", (e) => {
      state.studio.text = e.target.value;
      renderStudioPreview();
    });
    $("studioSubTextInput").addEventListener("input", (e) => {
      state.studio.subText = e.target.value;
      renderStudioPreview();
    });
    $("studioTextPos").addEventListener("change", (e) => {
      state.studio.textPos = e.target.value;
      renderStudioPreview();
    });
    $("studioTextSize").addEventListener("input", (e) => {
      state.studio.textSize = Number(e.target.value);
      renderStudioPreview();
    });

    // Generative AI controls
    $("genSaveKeyBtn").addEventListener("click", () => {
      AI.saveGeminiKey($("genApiKeyInput").value);
      AI.saveGeminiModel($("genModelInput").value);
      toast(state.lang === "en" ? "Gemini API key saved locally in this browser." : "API కీ మీ బ్రౌజర్‌లో సేవ్ చేయబడింది.");
    });
    $("genRunBtn").addEventListener("click", handleGenerativeAiRun);
    $("genApplyToCardBtn").addEventListener("click", () => {
      if (!state.studio.genBlob) return;
      switchStudioTab("instant");
      loadBlobIntoStudio(state.studio.genBlob, "Gemini AI");
    });
    $("genSaveToAlbumBtn").addEventListener("click", saveGenerativeImageToAlbum);

    // Share / Backup controls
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

  /* ---------------- Welcome Video Intro Gate ---------------- */
  function initWelcomeIntro() {
    const overlay = $("welcomeIntro");
    const video = $("welcomeVideo");
    const playBtn = $("welcomePlayBtn");
    const muteBtn = $("welcomeMuteBtn");
    const progressFill = $("welcomeProgressFill");
    const errorEnterBtn = $("welcomeErrorEnterBtn");
    const replayBtn = $("replayWelcomeBtn");

    if (!overlay || !video) {
      document.body.classList.remove("intro-active");
      return;
    }

    let revealed = false;

    function openMainWebsite() {
      if (revealed) return;
      revealed = true;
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
            // Browser blocked autoplay with sound — show clear Play button so Telugu audio is heard
            if (playBtn) playBtn.hidden = false;
          });
      }
    }

    function startIntro() {
      revealed = false;
      overlay.hidden = false;
      overlay.classList.remove("is-leaving");
      document.body.classList.add("intro-active");
      if (progressFill) progressFill.style.width = "0%";
      if (errorEnterBtn) errorEnterBtn.hidden = true;
      try {
        video.currentTime = 0;
      } catch {
        // ignore if not ready yet
      }
      tryPlayWithSound();
    }

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        video.muted = false;
        updateMuteIcon();
        playBtn.hidden = true;
        video.play().catch(() => {
          // If still blocked, fallback to muted so user can proceed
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

    // Main website opens automatically ONLY after the welcome video finishes
    video.addEventListener("ended", () => {
      if (progressFill) progressFill.style.width = "100%";
      openMainWebsite();
    });

    // Safety fallback if the video file fails to load on a device
    video.addEventListener("error", () => {
      if (playBtn) playBtn.hidden = true;
      if (errorEnterBtn) errorEnterBtn.hidden = false;
    });

    if (errorEnterBtn) {
      errorEnterBtn.addEventListener("click", openMainWebsite);
    }

    if (replayBtn) {
      replayBtn.addEventListener("click", startIntro);
    }

    // Also allow tapping directly on the video element to start/pause if play button was hidden
    video.addEventListener("click", () => {
      if (video.paused && !revealed) {
        tryPlayWithSound();
      }
    });

    // Begin on initial page load
    startIntro();
  }

  /* ---------------- Boot ---------------- */
  async function init() {
    bindEvents();
    applyTranslations();
    initWelcomeIntro();
    await loadData();

    // Real-time cloud sync so every phone & laptop sees every upload/edit/like/comment live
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

    // Handle direct hash link like #kalyani-seenu
    const hash = (location.hash || "").replace("#", "");
    if (hash === "all-memories" || getFamilyById(hash)) {
      openFamilyGallery(hash);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
