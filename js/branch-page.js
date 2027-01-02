/**
 * Chandragiri Family — Dedicated Dynamic Family Branch Page
 * Supports both /branch/:branchId and branch.html?id=:branchId
 * Pulls live member portraits, birthdays/anniversaries & cloud branch photos.
 */
(function () {
  "use strict";

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const META_UPLOADS_KEY = "cf_gallery_uploads_v1";

  const BRANCH_DEFS = [
    {
      id: "kalyani-seenu",
      num: 1,
      rosterKey: "Kalyani & Seenu",
      titleEn: "Kalyani & Seenu Family",
      titleTe: "కల్యాణి - శీను కుటుంబం",
      short: "Kalyani & Seenu",
      desc: "Love, joy, and cherished memories together",
      cover: "/assets/cover-kalyani-seenu.jpg",
      coupleIds: ["person-kalyani", "person-seenu"],
    },
    {
      id: "radha-balaji",
      num: 2,
      rosterKey: "Radha & Balaji",
      titleEn: "Radha & Balaji Family",
      titleTe: "రాధమ్మ - బాలాజీ కుటుంబం",
      short: "Radha & Balaji",
      desc: "Happy moments, laughter, and family bonds",
      cover: "/assets/cover-radha-balaji.jpg",
      coupleIds: ["bday-0-Radhamma", "bday-6-Balaji"],
    },
    {
      id: "kanaka-subramanyam",
      num: 3,
      rosterKey: "Kanaka & Subramanyam",
      titleEn: "Kanaka & Subramanyam Family",
      titleTe: "కనక - సుబ్రహ్మణ్యం కుటుంబం",
      short: "Kanaka & Subramanyam",
      desc: "Tradition, blessings, and heartfelt memories",
      cover: "/assets/cover-kanaka-subramanyam.jpg",
      coupleIds: ["person-kanaka", "person-subramanyam"],
    },
    {
      id: "venky-kalavathi",
      num: 4,
      rosterKey: "Venkatesh & Kalavathi",
      titleEn: "Venkatesh & Kalavathi Family",
      titleTe: "వెంకటేష్ - కళావతి కుటుంబం",
      short: "Venkatesh & Kalavathi",
      desc: "Warmth, happiness, and timeless memories",
      cover: "/assets/cover-venky-kalavathi.jpg",
      coupleIds: ["bday-9-Venkatesh", "bday-14-Kalavathi"],
    },
    {
      id: "nandini-anandh",
      num: 5,
      rosterKey: "Nandhini & Anandh",
      titleEn: "Nandhini & Anandh Family",
      titleTe: "నందిని - ఆనంద్ కుటుంబం",
      short: "Nandhini & Anandh",
      desc: "Every smile is a priceless memory",
      cover: "/assets/cover-nandini-anandh.jpg",
      coupleIds: ["person-nandhini", "person-anandh"],
    },
    {
      id: "kumari-ashok",
      num: 6,
      rosterKey: "Kumari & Ashok",
      titleEn: "Kumari & Ashok Family",
      titleTe: "కుమారి - అశోక్ కుటుంబం",
      short: "Kumari & Ashok",
      desc: "Celebrations, journeys, and unforgettable days",
      cover: "/assets/cover-kumari-ashok.jpg",
      coupleIds: ["bday-7-Kumari", "bday-15-Ashok"],
    },
    {
      id: "elders",
      num: 0,
      rosterKey: "Elders",
      titleEn: "Elders Heritage & Founders",
      titleTe: "పెద్దల ఆశీస్సులు — మూల స్తంభాలు",
      short: "🙏 Elders",
      desc: "Our roots, blessings, and timeless family legacy",
      cover: "/assets/family-founders.jpg",
      coupleIds: ["elder-manikyam", "elder-gunasundaramma", "elder-gowramma"],
    },
  ];

  const $ = (id) => document.getElementById(id);

  const state = {
    branchId: "kalyani-seenu",
    cloudUploads: [],
    branchMediaRows: [],
    photos: [],
    lbIdx: 0,
    sb: null,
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
      mediaTable: (c.tableName || "family_media").trim(),
    };
  }

  function getSupabase() {
    if (state.sb) return state.sb;
    const cfg = getCfg();
    if (!cfg.url || !cfg.key || !window.supabase || typeof window.supabase.createClient !== "function") return null;
    state.sb = window.supabase.createClient(cfg.url, cfg.key);
    return state.sb;
  }

  function detectBranchId() {
    const qId = new URLSearchParams(location.search).get("id") || new URLSearchParams(location.search).get("branch");
    if (qId && BRANCH_DEFS.some((b) => b.id === qId)) return qId;
    const m = (location.pathname || "").match(/\/branch\/([a-z0-9-]+)/i);
    if (m && BRANCH_DEFS.some((b) => b.id === m[1])) return m[1];
    return "kalyani-seenu";
  }

  function initialsOf(name) {
    const parts = String(name || "C").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || "C").slice(0, 2).toUpperCase();
  }

  function getPortrait(memberId, nameEn = "") {
    const mp = window.CF_MEMBER_PHOTOS;
    if (!mp) return "";
    if (typeof mp.resolveMemberPhoto === "function") {
      return mp.resolveMemberPhoto(memberId, nameEn) || "";
    }
    if (typeof mp.getPhoto === "function") {
      return mp.getPhoto(memberId, "") || "";
    }
    return "";
  }

  function renderAvatarInner(pic, name) {
    const init = esc(initialsOf(name));
    if (!pic) {
      return `<span class="br-av-fallback">${init}</span>`;
    }
    return `<img src="${esc(pic)}" alt="${esc(name)}" loading="lazy" onerror="this.style.display='none';var fb=this.nextElementSibling;if(fb)fb.style.display='grid';" /><span class="br-av-fallback" style="display:none;">${init}</span>`;
  }

  function findBirthday(member) {
    const cal = window.CF_CELEBRATIONS || {};
    const list = cal.birthdays || [];
    const target = String(member.nameEn || "").toLowerCase();
    const hit = list.find((b) => {
      const en = String(b.nameEn || "").toLowerCase();
      return en === target || en.replace("h", "") === target.replace("h", "") || (target === "koushal" && en === "kowshal");
    });
    return hit ? `${MONTHS[hit.month - 1]} ${hit.day}` : "";
  }

  function findAnniversary(branch) {
    const cal = window.CF_CELEBRATIONS || {};
    const list = cal.anniversaries || [];
    const first = branch.short.split("&")[0].trim().toLowerCase();
    const hit = list.find((a) => String(a.nameEn || "").toLowerCase().includes(first));
    return hit ? `${MONTHS[hit.month - 1]} ${hit.day}` : "";
  }

  function getCurrentBranch() {
    return BRANCH_DEFS.find((b) => b.id === state.branchId) || BRANCH_DEFS[0];
  }

  function getBranchMembers(branch) {
    const roster = window.CF_ROSTER || [];
    return roster.filter((m) => m.branch === branch.rosterKey);
  }

  function renderSwitcher() {
    const wrap = $("brSwitcher");
    if (!wrap) return;
    wrap.innerHTML = BRANCH_DEFS.map(
      (b) => `<button type="button" class="br-sw-pill ${b.id === state.branchId ? "active" : ""}" data-switch-branch="${b.id}">${esc(b.num ? `${b.num}. ${b.short}` : b.short)}</button>`
    ).join("");
  }

  function renderHeroAndMembers() {
    const branch = getCurrentBranch();
    const members = getBranchMembers(branch);
    const isApp = document.documentElement.classList.contains("is-installed-app");
    const q = isApp ? "?mode=app" : "";

    document.title = `${branch.titleEn} — చంద్రగిరి కుటుంబం`;
    $("brHeroCover").src = branch.cover;
    $("brEyebrow").textContent = branch.num ? `Branch ${branch.num} • Chandragiri Family` : "Founders • Generation 1";
    $("brTitleEn").textContent = branch.titleEn;
    $("brTitleTe").textContent = branch.titleTe;
    $("brDesc").textContent = branch.desc;
    $("brCountBadge").textContent = `${members.length} Member${members.length === 1 ? "" : "s"}`;
    $("brCardsLink").href = `cards.html${q}`;
    $("brUploadTitle").textContent = `📸 Add Photo to ${branch.short}`;

    // Overlapping portrait rings
    $("brHeroAvatars").innerHTML = branch.coupleIds
      .map((id) => {
        const m = members.find((x) => x.id === id);
        const name = m ? m.nameEn : "Chandragiri";
        const pic = getPortrait(id, name);
        return `<div class="br-av-ring" title="${esc(name)}">${renderAvatarInner(pic, name)}</div>`;
      })
      .join("");

    const anniv = branch.num ? findAnniversary(branch) : "";
    $("brMembersGrid").innerHTML = members
      .map((m) => {
        const pic = getPortrait(m.id, m.nameEn);
        const bday = findBirthday(m);
        const badge = bday ? `🎂 ${bday}` : anniv && (m.role === "Mother" || m.role === "Father") ? `💍 ${anniv}` : "";
        return `
          <article class="br-mem-card" data-open-member="${esc(m.id)}">
            <div class="br-mem-pic">${renderAvatarInner(pic, m.nameEn)}</div>
            <span class="br-mem-role">${esc(m.role)}</span>
            <strong>${esc(m.nameEn)}</strong>
            <span class="br-mem-te">${esc(m.nameTe)}</span>
            ${badge ? `<span class="br-mem-date">${badge}</span>` : ""}
            <button type="button" class="br-mem-up-btn" data-update-photo="${esc(m.id)}" data-update-name="${esc(m.nameEn)}">📷 Update Photo</button>
          </article>`;
      })
      .join("");
  }

  function renderGallery() {
    const branch = getCurrentBranch();
    const members = getBranchMembers(branch);
    const seen = new Set();
    const photos = [];
    const add = (url, caption) => {
      const clean = String(url || "").trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      photos.push({ url: clean, caption: caption || branch.titleEn });
    };

    // 1. Branch Cover
    add(branch.cover, `${branch.titleEn} — Group Portrait`);
    // 2. Member Portraits
    members.forEach((m) => {
      const p = getPortrait(m.id, m.nameEn);
      if (p) add(p, `${m.nameEn} (${m.nameTe})`);
    });
    // 3. Matching Cloud Uploads (cf_gallery_uploads_v1)
    const keys = [branch.id.toLowerCase(), branch.rosterKey.toLowerCase(), branch.short.toLowerCase(), branch.short.split("&")[0].trim().toLowerCase()];
    state.cloudUploads.forEach((u) => {
      const brStr = String((u && u.branch) || "").toLowerCase();
      if (u && u.url && keys.some((k) => k && brStr.includes(k))) {
        add(u.url, u.caption || `${branch.short} Memory`);
      }
    });
    // 4. Matching family_media rows
    state.branchMediaRows.forEach((r) => {
      if (r && r.type === "image" && r.media_url && r.family_id === branch.id) {
        add(r.media_url, r.caption || `${branch.short} Memory`);
      }
    });

    state.photos = photos;
    $("brGallerySub").textContent = `${photos.length} photo${photos.length === 1 ? "" : "s"} in ${branch.titleEn}`;
    const grid = $("brGalleryGrid");
    if (!photos.length) {
      grid.innerHTML = `<div class="br-empty">No photos yet — tap <strong>＋ Add Photo</strong> to share memories for ${esc(branch.short)}!</div>`;
      return;
    }
    grid.innerHTML = photos
      .map(
        (p, idx) => `
      <div class="br-photo-card" data-open-lb="${idx}">
        <img src="${esc(p.url)}" alt="${esc(p.caption)}" loading="lazy" />
        <div class="br-photo-cap">${esc(p.caption)}</div>
      </div>`
      )
      .join("");
  }

  let activeModalMember = null;
  function openMemberModal(memberId) {
    const branch = getCurrentBranch();
    const m = getBranchMembers(branch).find((x) => x.id === memberId);
    if (!m) return;
    activeModalMember = m;
    const isApp = document.documentElement.classList.contains("is-installed-app");
    const q = isApp ? "?mode=app" : "";
    const pic = getPortrait(m.id, m.nameEn);
    const img = $("brMpImg");
    const init = $("brMpInitials");
    img.onerror = () => {
      img.hidden = true;
      init.textContent = initialsOf(m.nameEn);
      init.hidden = false;
    };
    if (pic) {
      img.src = pic;
      img.hidden = false;
      init.hidden = true;
    } else {
      img.hidden = true;
      init.textContent = initialsOf(m.nameEn);
      init.hidden = false;
    }
    $("brMpNameEn").textContent = m.nameEn;
    $("brMpNameTe").textContent = m.nameTe;
    $("brMpMeta").textContent = `${m.role} • ${branch.titleEn}`;
    const bday = findBirthday(m);
    const anniv = branch.num ? findAnniversary(branch) : "";
    const pills = [];
    if (bday) pills.push(`<span class="br-mem-date">🎂 Birthday: ${bday}</span>`);
    if (anniv && (m.role === "Mother" || m.role === "Father")) pills.push(`<span class="br-mem-date">💍 Anniversary: ${anniv}</span>`);
    $("brMpDates").innerHTML = pills.join("");
    $("brMpCardLink").href = `cards.html${q}`;
    $("brMpChatLink").href = `chat.html${q}`;
    $("brMemberModal").hidden = false;
  }

  function openLightbox(idx) {
    if (!state.photos.length) return;
    state.lbIdx = ((idx % state.photos.length) + state.photos.length) % state.photos.length;
    const p = state.photos[state.lbIdx];
    $("brLbImg").src = p.url;
    $("brLbCap").textContent = `${p.caption} (${state.lbIdx + 1}/${state.photos.length})`;
    $("brLbDl").href = p.url;
    $("brLightbox").hidden = false;
  }

  async function pullBranchCloudData() {
    const sb = getSupabase();
    if (!sb) return;
    try {
      const [metaRes, mediaRes] = await Promise.all([
        sb.from(getCfg().metaTable).select("value").eq("key", META_UPLOADS_KEY).maybeSingle(),
        sb.from(getCfg().mediaTable).select("family_id,type,media_url,caption").eq("type", "image"),
      ]);
      if (metaRes && metaRes.data && Array.isArray(metaRes.data.value)) state.cloudUploads = metaRes.data.value;
      if (mediaRes && Array.isArray(mediaRes.data)) state.branchMediaRows = mediaRes.data;
      renderGallery();
    } catch {}
  }

  async function handleBranchUpload(e) {
    e.preventDefault();
    const files = Array.from(($("brFileInput").files || []));
    const caption = ($("brCaptionInput").value || "").trim();
    const st = $("brUploadStatus");
    const btn = $("brUploadSubmitBtn");
    const branch = getCurrentBranch();
    const sb = getSupabase();
    if (!files.length) return;
    if (!sb) {
      st.textContent = "⚠️ Cloud storage isn't connected right now.";
      st.hidden = false;
      return;
    }

    btn.disabled = true;
    st.textContent = `⏳ Uploading ${files.length} photo(s) to ${branch.short}…`;
    st.hidden = false;
    try {
      const added = [];
      for (const f of files) {
        const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const path = `gallery/${Date.now()}_${branch.id}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
        const { error } = await sb.storage.from(getCfg().bucket).upload(path, f, {
          contentType: f.type || "image/jpeg",
          upsert: false,
        });
        if (error) throw error;
        const { data } = sb.storage.from(getCfg().bucket).getPublicUrl(path);
        if (data && data.publicUrl) {
          added.push({
            url: data.publicUrl,
            caption: caption || `${branch.short} Family Memory`,
            branch: branch.rosterKey,
            ts: Date.now(),
          });
        }
      }
      // Race-free merge into cf_gallery_uploads_v1 (shared with main Photo Gallery!)
      const existing = await sb.from(getCfg().metaTable).select("value").eq("key", META_UPLOADS_KEY).maybeSingle();
      const prev = existing && existing.data && Array.isArray(existing.data.value) ? existing.data.value : [];
      const merged = [...added, ...prev].slice(0, 200);
      const up = await sb.from(getCfg().metaTable).upsert({ key: META_UPLOADS_KEY, value: merged }, { onConflict: "key" });
      if (up.error) throw up.error;

      state.cloudUploads = merged;
      renderGallery();
      $("brUploadForm").reset();
      $("brUploadModal").hidden = true;
      st.hidden = true;
    } catch (err) {
      st.textContent = `⚠️ Upload failed: ${err.message || "Try again"}`;
    } finally {
      btn.disabled = false;
    }
  }

  function switchBranch(bid) {
    if (!BRANCH_DEFS.some((b) => b.id === bid)) return;
    state.branchId = bid;
    const isApp = document.documentElement.classList.contains("is-installed-app");
    try {
      const nextUrl = isApp ? `branch.html?mode=app&id=${encodeURIComponent(bid)}` : `branch.html?id=${encodeURIComponent(bid)}`;
      history.replaceState(null, "", nextUrl);
    } catch {}
    renderSwitcher();
    renderHeroAndMembers();
    renderGallery();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindEvents() {
    state.branchId = detectBranchId();
    renderSwitcher();
    renderHeroAndMembers();
    renderGallery();
    pullBranchCloudData();
    const refreshPortraits = () => {
      renderHeroAndMembers();
      renderGallery();
      if (activeModalMember && !$("brMemberModal").hidden) {
        openMemberModal(activeModalMember.id);
      }
    };
    window.addEventListener("cf:portraits-updated", refreshPortraits);
    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.onChange === "function") {
      window.CF_MEMBER_PHOTOS.onChange(refreshPortraits);
    }

    $("brSwitcher")?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-switch-branch]");
      if (b) switchBranch(b.dataset.switchBranch);
    });
    $("brMembersGrid")?.addEventListener("click", (e) => {
      const upBtn = e.target.closest("[data-update-photo]");
      if (upBtn) {
        e.stopPropagation();
        if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.openPhotoUploader === "function") {
          window.CF_MEMBER_PHOTOS.openPhotoUploader(upBtn.dataset.updatePhoto, upBtn.dataset.updateName, { allowDirect: true });
        } else {
          alert("⏳ Portrait uploader is still loading — please try again in a moment.");
        }
        return;
      }
      const c = e.target.closest("[data-open-member]");
      if (c) openMemberModal(c.dataset.openMember);
    });
    $("brMpPhotoBtn")?.addEventListener("click", () => {
      if (activeModalMember && window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.openPhotoUploader === "function") {
        window.CF_MEMBER_PHOTOS.openPhotoUploader(activeModalMember.id, activeModalMember.nameEn, { allowDirect: true });
      }
    });
    $("brMemberClose")?.addEventListener("click", () => { $("brMemberModal").hidden = true; });
    $("brMemberBackdrop")?.addEventListener("click", () => { $("brMemberModal").hidden = true; });

    $("brGalleryGrid")?.addEventListener("click", (e) => {
      const c = e.target.closest("[data-open-lb]");
      if (c) openLightbox(Number(c.dataset.openLb));
    });
    $("brLbClose")?.addEventListener("click", () => { $("brLightbox").hidden = true; });
    $("brLbPrev")?.addEventListener("click", () => openLightbox(state.lbIdx - 1));
    $("brLbNext")?.addEventListener("click", () => openLightbox(state.lbIdx + 1));

    const openUp = () => { $("brUploadModal").hidden = false; };
    $("brOpenUploadBtn")?.addEventListener("click", openUp);
    $("brOpenUploadBtn2")?.addEventListener("click", openUp);
    $("brUploadClose")?.addEventListener("click", () => { $("brUploadModal").hidden = true; });
    $("brUploadBackdrop")?.addEventListener("click", () => { $("brUploadModal").hidden = true; });
    $("brUploadForm")?.addEventListener("submit", handleBranchUpload);

    // Expose switcher globally so sidebar/drawer clicks stay super snappy right on branch.html
    window.CF_OPEN_BRANCH = switchBranch;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindEvents);
  else bindEvents();
})();
