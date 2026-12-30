/**
 * Chandragiri Family — Roll Call Directory & Interactive Generational Family Tree
 * Preserves 100% of existing family names, branches, birthdays, anniversaries
 * & remembrance entries directly from js/data.js and js/celebrations.js!
 */
(function () {
  "use strict";

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function buildMembersList() {
    const cal = window.CF_CELEBRATIONS || {};
    const sections = (window.CF_DATA && window.CF_DATA.FAMILY_SECTIONS) || [];

    const elders = [
      {
        id: "elder-manikyam",
        group: "elders",
        nameTe: "మాణిక్యం బోయుడు",
        nameEn: "Manikyam Boyudu",
        role: "Grandfather • Family Founder",
        photo: "assets/family-founders.jpg",
        dateLabel: "In Memory: Oct 30",
        month: 10,
        day: 30,
        remembrance: true,
        familyId: "all-together",
        note: "Beloved patriarch and root of the entire Chandragiri Family.",
      },
      {
        id: "elder-gowramma",
        group: "elders",
        nameTe: "గౌరమ్మ",
        nameEn: "Gowramma",
        role: "Grandmother • Co-Founder",
        photo: "assets/family-founders.jpg",
        dateLabel: "Family Elder",
        familyId: "all-together",
        note: "Source of warmth, traditions, and endless blessings for every generation.",
      },
      {
        id: "elder-gunasundaramma",
        group: "elders",
        nameTe: "గుణసుందరమ్మ",
        nameEn: "Gunasundaramma",
        role: "Grandmother • Co-Founder",
        photo: "assets/family-founders.jpg",
        dateLabel: "Family Elder",
        familyId: "all-together",
        note: "Guiding light whose love keeps our entire family united.",
      },
    ];

    // Map all 6 family branches (Couples / Parents) with exact preserved anniversary dates!
    const annivByBranch = {
      "radha-balaji": { month: 3, day: 3, label: "Anniversary: Mar 3" },
      "nandini-anandh": { month: 5, day: 31, label: "Anniversary: May 31" },
      "kumari-ashok": { month: 7, day: 15, label: "Anniversary: Jul 15" },
      "venky-kalavathi": { month: 10, day: 22, label: "Anniversary: Oct 22" },
      "kalyani-seenu": { month: 11, day: 19, label: "Anniversary: Nov 19" },
    };

    const couples = sections
      .filter((s) => !s.featured)
      .map((s) => {
        const ann = annivByBranch[s.id];
        return {
          id: `couple-${s.id}`,
          group: "couples",
          nameTe: s.shortTe || s.titleTe,
          nameEn: s.shortEn || s.titleEn,
          role: "Parents / Family Branch",
          photo: s.defaultCover,
          dateLabel: ann ? ann.label : "Family Branch",
          month: ann ? ann.month : null,
          day: ann ? ann.day : null,
          familyId: s.id,
          note: s.descEn || s.descTe || "",
        };
      });

    // Preserve ALL 18 exact birthday members directly from js/celebrations.js!
    const familyMapGuess = {
      Radhamma: "radha-balaji",
      Balaji: "radha-balaji",
      Kumari: "kumari-ashok",
      Ashok: "kumari-ashok",
      Venkatesh: "venky-kalavathi",
      Kalavathi: "venky-kalavathi",
    };

    const kids = (cal.birthdays || []).map((b, i) => ({
      id: `bday-${i}-${b.nameEn}`,
      group: "kids",
      nameTe: b.nameTe,
      nameEn: b.nameEn,
      role: familyMapGuess[b.nameEn] ? "Family Member" : "Family Member • Youth / Kids",
      photo: "",
      dateLabel: `🎂 ${MONTHS[b.month - 1]} ${b.day}`,
      month: b.month,
      day: b.day,
      familyId: familyMapGuess[b.nameEn] || "all-together",
      note: `Celebrating ${b.nameEn}'s birthday every year on ${MONTHS[b.month - 1]} ${b.day}!`,
    }));

    return { elders, couples, kids, all: [...elders, ...couples, ...kids] };
  }

  function daysUntil(month, day) {
    if (!month || !day) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let next = new Date(now.getFullYear(), month - 1, day);
    if (next < today) next = new Date(now.getFullYear() + 1, month - 1, day);
    return Math.round((next - today) / (1000 * 60 * 60 * 24));
  }

  function initials(name) {
    return String(name || "CF")
      .split(/[\s&-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getMemberPhoto(m) {
    if (window.CF_MEMBER_PHOTOS) {
      return window.CF_MEMBER_PHOTOS.getPhoto(m.id, m.photo || "");
    }
    return m.photo || "";
  }

  function renderRollCall(data) {
    const el = document.getElementById("familyRollCall");
    if (!el) return;

    const chipHtml = (m) => {
      const pic = getMemberPhoto(m);
      return `
      <button type="button" class="cf-member-chip" data-member-id="${escapeHtml(m.id)}">
        ${
          pic
            ? `<img src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />`
            : `<span class="cf-chip-avatar">${escapeHtml(initials(m.nameEn))}</span>`
        }
        <span>${escapeHtml(m.nameTe)} <small style="color:#64748b;font-weight:500;">(${escapeHtml(m.nameEn)})</small></span>
      </button>`;
    };

    el.innerHTML = `
      <div class="cf-rollcall-group">
        <div class="cf-rollcall-label">🙏 Elders / Grandparents (${data.elders.length})</div>
        <div class="cf-name-chips">${data.elders.map(chipHtml).join("")}</div>
      </div>
      <div class="cf-rollcall-group">
        <div class="cf-rollcall-label">💍 Family Branches / Couples (${data.couples.length})</div>
        <div class="cf-name-chips">${data.couples.map(chipHtml).join("")}</div>
      </div>
      <div class="cf-rollcall-group">
        <div class="cf-rollcall-label">🎂 All Birthday Stars (${data.kids.length})</div>
        <div class="cf-name-chips">${data.kids.map(chipHtml).join("")}</div>
      </div>
    `;
  }

  function cardHtml(m) {
    const pic = getMemberPhoto(m);
    const bannerCls = m.remembrance
      ? "cf-mc-banner cf-mc-banner--rem"
      : m.group === "elders"
      ? "cf-mc-banner cf-mc-banner--elder"
      : m.group === "couples"
      ? "cf-mc-banner cf-mc-banner--couple"
      : "cf-mc-banner";

    return `
      <article class="cf-member-card ${m.remembrance ? "is-remembrance" : ""}" data-member-id="${escapeHtml(m.id)}" tabindex="0" role="button">
        <div class="${bannerCls}"></div>
        <div class="cf-mc-avatar-wrap">
          <span class="cf-avatar-editable" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">
            ${
              pic
                ? `<img class="cf-member-photo" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />`
                : `<div class="cf-member-initials">${escapeHtml(initials(m.nameEn))}</div>`
            }
            <button type="button" class="cf-cam-badge" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" aria-label="Add or change photo for ${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
          </span>
        </div>
        <div class="cf-mc-body">
          <h4>${escapeHtml(m.nameTe)}</h4>
          <div class="m-en">${escapeHtml(m.nameEn)}</div>
          <div class="m-role">${escapeHtml(m.role)}</div>
          <span class="m-date">${escapeHtml(m.dateLabel)}</span>
        </div>
        <div class="cf-mc-actions">
          <button type="button" class="cf-mc-btn" data-quick-photos="${escapeHtml(m.familyId || "all-together")}">📸 View Photos</button>
          ${
            m.remembrance
              ? `<a class="cf-mc-btn" href="events.html">🕯️ Tribute</a>`
              : `<button type="button" class="cf-mc-btn cf-mc-btn--wish" data-send-wish="${escapeHtml(m.id)}">💬 Send Wish</button>`
          }
        </div>
      </article>`;
  }

  function renderHomeHighlights(data) {
    const box = document.getElementById("familyHighlightsStrip");
    if (!box) return;

    const upcomingBdays = data.kids
      .map((m) => ({ ...m, d: daysUntil(m.month, m.day) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);

    const bdayHtml = upcomingBdays
      .map((m) => {
        const pic = getMemberPhoto(m);
        return `
        <article class="cf-hl-card cf-hl-card--birthday" data-member-id="${escapeHtml(m.id)}">
          <span class="cf-hl-avatar-wrap" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">
            ${
              pic
                ? `<img class="cf-hl-avatar" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />`
                : `<div class="cf-hl-avatar">${escapeHtml(initials(m.nameEn))}</div>`
            }
            <button type="button" class="cf-cam-badge" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
          </span>
          <div class="cf-hl-info">
            <h4>${escapeHtml(m.nameTe)}</h4>
            <span class="hl-en">${escapeHtml(m.nameEn)}</span>
            <span class="cf-hl-badge">${m.d === 0 ? "🎉 Today!" : `🎂 ${MONTHS[m.month - 1]} ${m.day} • In ${m.d}d`}</span>
          </div>
        </article>`;
      })
      .join("");

    const eldersHtml = data.elders
      .map((m) => {
        const pic = getMemberPhoto(m);
        return `
        <article class="cf-hl-card cf-hl-card--elder" data-member-id="${escapeHtml(m.id)}">
          <span class="cf-hl-avatar-wrap" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">
            <img class="cf-hl-avatar" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />
            <button type="button" class="cf-cam-badge" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
          </span>
          <div class="cf-hl-info">
            <h4>${escapeHtml(m.nameTe)}</h4>
            <span class="hl-en">${escapeHtml(m.nameEn)}</span>
            <span class="cf-hl-badge">${m.remembrance ? "🕯️ In Loving Memory" : "🙏 Family Blessing"}</span>
          </div>
        </article>`;
      })
      .join("");

    const couplesHtml = data.couples
      .map((m) => {
        const pic = getMemberPhoto(m);
        return `
        <article class="cf-hl-card cf-hl-card--couple" data-member-id="${escapeHtml(m.id)}">
          <span class="cf-hl-avatar-wrap" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">
            <img class="cf-hl-duo" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />
            <button type="button" class="cf-cam-badge" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
          </span>
          <div class="cf-hl-info">
            <h4>${escapeHtml(m.nameTe)}</h4>
            <span class="hl-en">${escapeHtml(m.nameEn)}</span>
            <span class="cf-hl-badge">💍 ${escapeHtml(m.dateLabel)}</span>
          </div>
        </article>`;
      })
      .join("");

    box.innerHTML = `
      <div class="cf-hl-block">
        <h3 class="cf-hl-title">🎂 Today's &amp; Upcoming Birthday Photo Cards</h3>
        <div class="cf-hl-grid">${bdayHtml}</div>
      </div>
      <div class="cf-hl-block">
        <h3 class="cf-hl-title">🙏 Our Respected Elders &amp; Founders</h3>
        <div class="cf-hl-grid">${eldersHtml}</div>
      </div>
      <div class="cf-hl-block">
        <h3 class="cf-hl-title">💍 Family Couples &amp; Branches</h3>
        <div class="cf-hl-grid">${couplesHtml}</div>
      </div>
    `;
  }

  function initTree() {
    const data = buildMembersList();
    renderHomeHighlights(data);
    renderRollCall(data);

    const treeContainer = document.getElementById("familyTreeContainer");
    const searchInput = document.getElementById("familyTreeSearch");
    const modal = document.getElementById("memberDetailModal");
    if (!treeContainer) return;

    let activeFilter = "all";

    function renderTree() {
      const q = ((searchInput && searchInput.value) || "").trim().toLowerCase();
      const match = (m) => {
        if (!q) return true;
        return `${m.nameTe} ${m.nameEn} ${m.role} ${m.dateLabel}`.toLowerCase().includes(q);
      };

      if (activeFilter === "upcoming") {
        const up = data.all
          .filter((m) => m.month && m.day && !m.remembrance && match(m))
          .map((m) => ({ ...m, d: daysUntil(m.month, m.day) }))
          .sort((a, b) => a.d - b.d);
        treeContainer.innerHTML = up.length
          ? `<div class="cf-tree-grid">${up.map(cardHtml).join("")}</div>`
          : `<p style="text-align:center;color:#64748b;">No matching upcoming birthdays or anniversaries.</p>`;
        return;
      }

      const showE = activeFilter === "all" || activeFilter === "elders";
      const showC = activeFilter === "all" || activeFilter === "couples";
      const showK = activeFilter === "all" || activeFilter === "kids";

      const eList = showE ? data.elders.filter(match) : [];
      const cList = showC ? data.couples.filter(match) : [];
      const kList = showK ? data.kids.filter(match) : [];

      let html = "";
      if (eList.length) {
        html += `<div class="cf-gen-tier"><span class="cf-gen-tier-label">🙏 Generation 1 — Elders / Grandparents</span><div class="cf-tree-grid">${eList.map(cardHtml).join("")}</div></div>`;
      }
      if (eList.length && cList.length) html += `<div class="cf-tree-connector" aria-hidden="true"></div>`;
      if (cList.length) {
        html += `<div class="cf-gen-tier"><span class="cf-gen-tier-label">💍 Generation 2 — Parents / Couples (6 Family Branches)</span><div class="cf-tree-grid">${cList.map(cardHtml).join("")}</div></div>`;
      }
      if ((eList.length || cList.length) && kList.length) html += `<div class="cf-tree-connector" aria-hidden="true"></div>`;
      if (kList.length) {
        html += `<div class="cf-gen-tier"><span class="cf-gen-tier-label">🎂 Family Birthday Directory — All ${kList.length} Members</span><div class="cf-tree-grid">${kList.map(cardHtml).join("")}</div></div>`;
      }
      treeContainer.innerHTML = html || `<p style="text-align:center;color:#64748b;">No family members found matching "${escapeHtml(q)}".</p>`;
    }

    function openMemberModal(id) {
      const m = data.all.find((x) => x.id === id);
      if (!m || !modal) return;
      const days = m.month && m.day ? daysUntil(m.month, m.day) : null;
      const cdText = m.remembrance
        ? `🕯️ In Loving Memory — ${MONTHS[m.month - 1]} ${m.day}`
        : days === 0
        ? "🎉 Today is the Special Day!"
        : days !== null
        ? `⏳ In ${days} day(s) — ${m.dateLabel}`
        : m.dateLabel;

      document.getElementById("memberModalBody").innerHTML = `
        <span class="cf-avatar-editable" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo" style="margin:0 auto 10px;">
          ${
            getMemberPhoto(m)
              ? `<img class="cf-member-photo" style="width:98px;height:98px;display:block;" src="${escapeHtml(getMemberPhoto(m))}" alt="${escapeHtml(m.nameEn)}" />`
              : `<div class="cf-member-initials" style="width:98px;height:98px;font-size:1.8rem;">${escapeHtml(initials(m.nameEn))}</div>`
          }
          <button type="button" class="cf-cam-badge" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
        </span>
        <h3 style="margin:0;color:#1e293b;font-family:'Noto Sans Telugu','Poppins',sans-serif;">${escapeHtml(m.nameTe)}</h3>
        <p style="margin:2px 0 6px;color:#7c2d12;font-weight:700;">${escapeHtml(m.nameEn)}</p>
        <p style="margin:0;font-size:0.84rem;color:#64748b;">${escapeHtml(m.role)}</p>
        <div class="cf-mm-countdown">${escapeHtml(cdText)}</div>
        ${m.note ? `<p style="margin:0 0 16px;font-size:0.86rem;color:#475569;">${escapeHtml(m.note)}</p>` : ""}
        <div class="cf-mm-actions">
          ${
            m.remembrance
              ? ""
              : `<button type="button" class="btn btn-gold btn-sm" id="mmSendWishBtn">💬 WhatsApp / SMS Wish</button>
                 <a class="btn btn-outline btn-sm" href="cards.html">🎉 Greeting Card</a>`
          }
          <button type="button" class="btn btn-primary btn-sm" id="mmOpenPhotosBtn" data-fam="${escapeHtml(m.familyId || "all-together")}">📸 View Photos</button>
        </div>
      `;
      modal.hidden = false;

      const wb = document.getElementById("mmSendWishBtn");
      if (wb) {
        wb.addEventListener("click", () => {
          if (window.CF_WISH_SENDER) {
            window.CF_WISH_SENDER.open({
              memberId: m.id,
              name: m.nameEn,
              nameTe: m.nameTe,
              type: m.group === "couples" ? "anniversary" : m.group === "kids" ? "birthday" : "custom",
            });
          } else {
            window.location.href = "cards.html";
          }
        });
      }

      const pb = document.getElementById("mmOpenPhotosBtn");
      if (pb) {
        pb.addEventListener("click", () => {
          modal.hidden = true;
          const famId = pb.getAttribute("data-fam");
          const btn = document.querySelector(`[data-open-family="${famId}"]`);
          if (btn) btn.click();
        });
      }
    }

    document.addEventListener("click", (e) => {
      const uploadTrigger = e.target.closest("[data-upload-member]");
      if (uploadTrigger && window.CF_MEMBER_PHOTOS) {
        e.stopPropagation();
        e.preventDefault();
        window.CF_MEMBER_PHOTOS.openPhotoUploader(
          uploadTrigger.getAttribute("data-upload-member"),
          uploadTrigger.getAttribute("data-upload-name")
        );
        return;
      }
      const wishBtn = e.target.closest("[data-send-wish]");
      if (wishBtn) {
        e.stopPropagation();
        const m = data.all.find((x) => x.id === wishBtn.getAttribute("data-send-wish"));
        if (m && window.CF_WISH_SENDER) {
          window.CF_WISH_SENDER.open({
            memberId: m.id,
            name: m.nameEn,
            nameTe: m.nameTe,
            type: m.group === "couples" ? "anniversary" : m.group === "kids" ? "birthday" : "custom",
          });
        } else {
          window.location.href = "cards.html";
        }
        return;
      }
      const quickPhotos = e.target.closest("[data-quick-photos]");
      if (quickPhotos) {
        e.stopPropagation();
        const famId = quickPhotos.getAttribute("data-quick-photos");
        const btn = document.querySelector(`[data-open-family="${famId}"]`);
        if (btn) btn.click();
        return;
      }
      if (e.target.closest(".cf-mc-btn")) return;
      const target = e.target.closest("[data-member-id]");
      if (target) {
        openMemberModal(target.getAttribute("data-member-id"));
        return;
      }
      const fp = e.target.closest(".cf-fpill");
      if (fp) {
        activeFilter = fp.getAttribute("data-tfilter");
        document.querySelectorAll(".cf-fpill").forEach((b) => b.classList.toggle("active", b === fp));
        renderTree();
      }
    });

    if (searchInput) searchInput.addEventListener("input", renderTree);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal || e.target.closest("#closeMemberModalBtn")) {
          modal.hidden = true;
        }
      });
    }

    // Shared mobile menu toggle
    document.querySelectorAll("[data-cf-menu-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nav = document.getElementById(btn.getAttribute("data-cf-menu-toggle"));
        if (nav) nav.classList.toggle("is-open");
      });
    });

    // Add Owner Backup / Export Family Photos Helper at bottom of Family Section
    if (!document.getElementById("cfPhotoBackupBar")) {
      const bar = document.createElement("div");
      bar.id = "cfPhotoBackupBar";
      bar.className = "cf-photo-backup-bar";
      bar.innerHTML = `
        <div>
          <strong>☁️ Cross-Device Family Portrait Sync &amp; Backup</strong>
          <small id="cfPortraitSyncStatus">Checking cloud sync...</small>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="cfSyncNowBtn">☁️ Sync Now</button>
          <button type="button" class="btn btn-gold btn-sm" id="cfExportPhotosBtn">💾 Export Photos (.json)</button>
          <input type="file" id="cfImportPhotosInput" accept="application/json,.json" hidden />
          <button type="button" class="btn btn-outline btn-sm" id="cfImportPhotosBtn">📂 Import Backup</button>
        </div>
      `;
      treeContainer.parentNode.appendChild(bar);
      bar.querySelector("#cfSyncNowBtn").addEventListener("click", () => {
        if (window.CF_MEMBER_PHOTOS) window.CF_MEMBER_PHOTOS.syncWithCloud(false);
      });
      bar.querySelector("#cfExportPhotosBtn").addEventListener("click", () => {
        if (window.CF_MEMBER_PHOTOS) window.CF_MEMBER_PHOTOS.exportJson();
      });
      bar.querySelector("#cfImportPhotosBtn").addEventListener("click", () => {
        bar.querySelector("#cfImportPhotosInput").click();
      });
      bar.querySelector("#cfImportPhotosInput").addEventListener("change", (ev) => {
        const f = ev.target.files && ev.target.files[0];
        ev.target.value = "";
        if (f && window.CF_MEMBER_PHOTOS) window.CF_MEMBER_PHOTOS.importJsonFile(f);
      });
    }

    // Re-render ALL views immediately when ANY member uploads/changes/removes their photo!
    if (window.CF_MEMBER_PHOTOS) {
      window.CF_MEMBER_PHOTOS.onChange(() => {
        renderHomeHighlights(data);
        renderRollCall(data);
        renderTree();
      });
    }

    renderTree();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTree);
  } else {
    initTree();
  }
})();
