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

  function shortRoleTag(m) {
    if (m.remembrance) return "🕯️ Elder • Memory";
    if (m.group === "elders") return "🙏 Elder";
    if (m.group === "couples") return "💍 Couple";
    return m.dateLabel || "🎂 Youth";
  }

  function compactCardHtml(m) {
    const pic = getMemberPhoto(m);
    const cls = m.remembrance
      ? "cf-mini-card is-rem"
      : m.group === "elders"
      ? "cf-mini-card is-elder"
      : m.group === "couples"
      ? "cf-mini-card is-couple"
      : "cf-mini-card";

    return `
      <article class="${cls}" data-member-id="${escapeHtml(m.id)}" tabindex="0" role="button">
        <span class="cf-mini-avatar-wrap" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">
          ${
            pic
              ? `<img class="cf-mini-avatar" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />`
              : `<span class="cf-mini-avatar cf-mini-initials">${escapeHtml(initials(m.nameEn))}</span>`
          }
          <button type="button" class="cf-mini-cam" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" aria-label="Upload photo for ${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
        </span>
        <div class="cf-mini-info">
          <strong class="cf-mini-te">${escapeHtml(m.nameTe)}</strong>
          <span class="cf-mini-en">${escapeHtml(m.nameEn)}</span>
          <span class="cf-mini-tag">${escapeHtml(shortRoleTag(m))}</span>
        </div>
      </article>`;
  }

  function renderRollCall(data) {
    const el = document.getElementById("familyRollCall");
    if (!el) return;

    el.innerHTML = `
      <div class="cf-rollcall-group">
        <div class="cf-rollcall-label">🙏 Elders (${data.elders.length})</div>
        <div class="cf-mini-grid">${data.elders.map(compactCardHtml).join("")}</div>
      </div>
      <div class="cf-rollcall-group">
        <div class="cf-rollcall-label">💍 Couples &amp; Branches (${data.couples.length})</div>
        <div class="cf-mini-grid">${data.couples.map(compactCardHtml).join("")}</div>
      </div>
      <div class="cf-rollcall-group">
        <div class="cf-rollcall-label">🎂 All Family Members (${data.kids.length})</div>
        <div class="cf-mini-grid">${data.kids.map(compactCardHtml).join("")}</div>
      </div>
    `;
  }

  function cardHtml(m) {
    return compactCardHtml(m);
  }

  function renderHomeHighlights(data) {
    const box = document.getElementById("familyHighlightsStrip");
    if (!box) return;

    const nextBday = data.kids
      .map((m) => ({ ...m, d: daysUntil(m.month, m.day) }))
      .sort((a, b) => a.d - b.d)[0];

    const elderSpot = data.elders[0];

    const nextCouple = data.couples
      .filter((m) => m.month && m.day)
      .map((m) => ({ ...m, d: daysUntil(m.month, m.day) }))
      .sort((a, b) => a.d - b.d)[0] || data.couples[0];

    const spotCard = (m, theme, badgeText, actionHtml) => {
      if (!m) return "";
      const pic = getMemberPhoto(m);
      return `
        <article class="cf-spot-card cf-spot-card--${theme}" data-member-id="${escapeHtml(m.id)}" tabindex="0" role="button">
          <span class="cf-spot-avatar-wrap" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">
            ${
              pic
                ? `<img class="cf-spot-avatar" src="${escapeHtml(pic)}" alt="${escapeHtml(m.nameEn)}" loading="lazy" />`
                : `<span class="cf-spot-avatar cf-spot-initials">${escapeHtml(initials(m.nameEn))}</span>`
            }
            <button type="button" class="cf-mini-cam cf-spot-cam" data-upload-member="${escapeHtml(m.id)}" data-upload-name="${escapeHtml(m.nameEn)}" title="Add / Change Photo">📷</button>
          </span>
          <div class="cf-spot-info">
            <span class="cf-spot-badge">${escapeHtml(badgeText)}</span>
            <h4>${escapeHtml(m.nameTe)}</h4>
            <span class="cf-spot-en">${escapeHtml(m.nameEn)}</span>
            ${actionHtml}
          </div>
        </article>`;
    };

    box.innerHTML = `
      <div class="cf-spot-row">
        ${
          nextBday
            ? spotCard(
                nextBday,
                "birthday",
                nextBday.d === 0 ? "🎂 Birthday Today!" : `🎂 Next Birthday • In ${nextBday.d}d`,
                `<button type="button" class="cf-spot-link" data-send-wish="${escapeHtml(nextBday.id)}">💬 Send Wish →</button>`
              )
            : ""
        }
        ${
          elderSpot
            ? spotCard(
                elderSpot,
                "elder",
                "🙏 Elders & Founders",
                `<a class="cf-spot-link" href="#familyTreeSection" onclick="event.stopPropagation();">View Family →</a>`
              )
            : ""
        }
        ${
          nextCouple
            ? spotCard(
                nextCouple,
                "couple",
                nextCouple.d === 0 ? "💍 Anniversary Today!" : `💍 ${nextCouple.dateLabel}`,
                `<button type="button" class="cf-spot-link" data-send-wish="${escapeHtml(nextCouple.id)}">💬 Send Wish →</button>`
              )
            : ""
        }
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
          ? `<div class="cf-mini-grid">${up.map(cardHtml).join("")}</div>`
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
        html += `<div class="cf-gen-tier"><span class="cf-gen-tier-label">🙏 Generation 1 — Elders / Grandparents</span><div class="cf-mini-grid">${eList.map(cardHtml).join("")}</div></div>`;
      }
      if (eList.length && cList.length) html += `<div class="cf-tree-connector" aria-hidden="true"></div>`;
      if (cList.length) {
        html += `<div class="cf-gen-tier"><span class="cf-gen-tier-label">💍 Generation 2 — Parents / Couples (6 Family Branches)</span><div class="cf-mini-grid">${cList.map(cardHtml).join("")}</div></div>`;
      }
      if ((eList.length || cList.length) && kList.length) html += `<div class="cf-tree-connector" aria-hidden="true"></div>`;
      if (kList.length) {
        html += `<div class="cf-gen-tier"><span class="cf-gen-tier-label">🎂 Family Birthday Directory — All ${kList.length} Members</span><div class="cf-mini-grid">${kList.map(cardHtml).join("")}</div></div>`;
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
