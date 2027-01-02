/**
 * Chandragiri Family — Unified Home Page Dashboard (Web >= 768px & Mobile <= 767px)
 * - Populates dynamically from CF_CELEBRATIONS, CF_ROSTER, CF_MEMBER_PHOTOS & Supabase
 * - Responsive across laptop widescreen & phone screens via css/desktop-sidebar.css
 * - Live-updates portraits, recent chat photos, and recent reels in real time!
 */
(function () {
  "use strict";

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const BRANCHES = [
    { id: "kalyani-seenu", num: 1, title: "Kalyani & Seenu", te: "కళ్యాణి & శీను", kids: "Jayashankar, Ramcharan", count: 4, cover: "/assets/cover-kalyani-seenu.jpg", coupleIds: ["person-kalyani", "person-seenu"] },
    { id: "radha-balaji", num: 2, title: "Radha & Balaji", te: "రాధమ్మ & బాలాజీ", kids: "Divyasree, Gangoli", count: 4, cover: "/assets/cover-radha-balaji.jpg", coupleIds: ["bday-0-Radhamma", "bday-6-Balaji"] },
    { id: "kanaka-subramanyam", num: 3, title: "Kanaka & Subramanyam", te: "కనక & సుబ్రహ్మణ్యం", kids: "Yaswanth, Rakshitha", count: 4, cover: "/assets/cover-kanaka-subramanyam.jpg", coupleIds: ["person-kanaka", "person-subramanyam"] },
    { id: "venky-kalavathi", num: 4, title: "Venkatesh & Kalavathi", te: "వెంకటేష్ & కళావతి", kids: "Puneeth, Mahi", count: 4, cover: "/assets/cover-venky-kalavathi.jpg", coupleIds: ["bday-9-Venkatesh", "bday-14-Kalavathi"] },
    { id: "nandini-anandh", num: 5, title: "Nandhini & Anandh", te: "నందిని & ఆనంద్", kids: "Dhanush, Madhav", count: 4, cover: "/assets/cover-nandini-anandh.jpg", coupleIds: ["person-nandhini", "person-anandh"] },
    { id: "kumari-ashok", num: 6, title: "Kumari & Ashok", te: "కుమారి & అశోక్", kids: "Yuvan, Koushal", count: 4, cover: "/assets/cover-kumari-ashok.jpg", coupleIds: ["bday-7-Kumari", "bday-15-Ashok"] },
  ];

  function initialsOf(name) {
    const parts = String(name || "C").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || "C").slice(0, 2).toUpperCase();
  }

  function resolveMemberPic(id, name) {
    const mp = window.CF_MEMBER_PHOTOS;
    if (!mp) return "";
    if (typeof mp.resolveMemberPhoto === "function") return mp.resolveMemberPhoto(id, name) || "";
    if (typeof mp.getPhoto === "function") return mp.getPhoto(id, "") || "";
    return "";
  }

  function avatarSpan(id, name, cls) {
    const pic = resolveMemberPic(id, name);
    const init = esc(initialsOf(name));
    if (!pic) {
      return `<span class="${cls}" title="${esc(name)}"><span class="cf-dh-av-fb">${init}</span></span>`;
    }
    return `<span class="${cls}" title="${esc(name)}"><img src="${esc(pic)}" alt="${esc(name)}" loading="lazy" onerror="this.style.display='none';var fb=this.nextElementSibling;if(fb)fb.style.display='grid';" /><span class="cf-dh-av-fb" style="display:none;">${init}</span></span>`;
  }

  const QUICK_CARDS = [
    { icon: "🎉", title: "Events & Celebrations", sub: "Birthdays, anniversaries, Telugu festivals & reminders", href: "events.html", accent: "emerald" },
    { icon: "💌", title: "Greeting Cards", sub: "Luxury gold cutout cards ready for WhatsApp Status", href: "cards.html", accent: "gold" },
    { icon: "🎬", title: "Video Maker", sub: "HD slideshow studio with Telugu songs & 20 transitions", href: "create-video.html", accent: "coral" },
    { icon: "🎞️", title: "Family Reels", sub: "Watch reels, HD beauty camera & 40 beat templates", href: "reels.html", accent: "plum" },
    { icon: "▶️", title: "Family Videos", sub: "Full-length video hub synced automatically with Reels", href: "videos.html", accent: "emerald" },
    { icon: "📸", title: "Photo Gallery", sub: "Every member, branch, celebration & chat memory", href: "gallery.html", accent: "amber" },
    { icon: "💬", title: "Family Chat", sub: "Group messaging, voice notes, photos & video calls", href: "chat.html", accent: "teal" },
    { icon: "📲", title: "Family reels App", sub: "Install standalone Reels app with username login", href: "/family-reels/", accent: "plum", noQuery: true },
  ];

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function daysUntil(month, day, year) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let target = year ? new Date(year, month - 1, day) : new Date(now.getFullYear(), month - 1, day);
    if (!year && target < today) target = new Date(now.getFullYear() + 1, month - 1, day);
    return Math.round((target - today) / 86400000);
  }

  function getUpcomingEvents() {
    const cal = window.CF_CELEBRATIONS || {};
    const list = [];
    (cal.birthdays || []).forEach((b, idx) => {
      const dl = daysUntil(b.month, b.day);
      if (dl >= 0) {
        list.push({
          kind: "birthday",
          emoji: "🎂",
          label: "Birthday",
          title: b.nameEn || b.nameTe,
          te: b.nameTe || "",
          month: b.month,
          day: b.day,
          daysLeft: dl,
          photoId: `bday-${idx}-${b.nameEn}`,
        });
      }
    });
    (cal.occasions || []).forEach((o) => {
      const dl = daysUntil(o.month, o.day);
      if (dl >= 0) {
        list.push({
          kind: o.kind === "welcome" ? "ceremony" : "anniversary",
          emoji: o.kind === "welcome" ? "🎊" : "💍",
          label: o.kind === "welcome" ? "Ceremony" : "Anniversary",
          title: String(o.nameEn || o.nameTe || "").replace(/\s*Wedding Anniversary\s*$/i, "").trim(),
          te: o.nameTe || "",
          month: o.month,
          day: o.day,
          daysLeft: dl,
          photoId: "",
        });
      }
    });
    (cal.festivals || []).forEach((f) => {
      const dl = daysUntil(f.month, f.day, f.year || null);
      if (dl >= 0) {
        list.push({
          kind: "festival",
          emoji: "🪔",
          label: "Festival",
          title: f.nameEn || f.nameTe,
          te: f.nameTe || "",
          month: f.month,
          day: f.day,
          daysLeft: dl,
          photoId: "",
        });
      }
    });
    return list.sort((a, b) => a.daysLeft - b.daysLeft);
  }

  function resolvePhoto(id, nameHint, fallback) {
    if (window.CF_MEMBER_PHOTOS) {
      if (id && typeof window.CF_MEMBER_PHOTOS.getPhoto === "function") {
        const direct = window.CF_MEMBER_PHOTOS.getPhoto(id, "");
        if (direct) return direct;
      }
      if (nameHint && typeof window.CF_MEMBER_PHOTOS.getByNameHint === "function") {
        const hint = window.CF_MEMBER_PHOTOS.getByNameHint(nameHint, "");
        if (hint) return hint;
      }
    }
    return fallback || "";
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return "శుభోదయం • Good Morning";
    if (h < 17) return "శుభ మధ్యాహ్నం • Good Afternoon";
    return "శుభ సాయంత్రం • Good Evening";
  }

  let recentMemories = [
    { url: "assets/cover-all-together.jpg", label: "All Together — Family Portrait", sub: "Chandragiri Family", href: "gallery.html" },
    { url: "assets/family-founders.jpg", label: "Elders Heritage", sub: "Our Founders", href: "gallery.html" },
    { url: "assets/hero-banner.jpg", label: "Festive Courtyard", sub: "Celebrations", href: "gallery.html" },
    { url: "assets/cover-radha-balaji.jpg", label: "Radha & Balaji Branch", sub: "Family Branch", href: "gallery.html" },
  ];

  function renderDashboard() {
    const root = document.getElementById("cfDesktopDashboard");
    if (!root) return;

    const isApp = document.documentElement.classList.contains("is-installed-app");
    const q = isApp ? "?mode=app" : "";
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const upcoming = getUpcomingEvents();
    const todayMatches = upcoming.filter((e) => e.daysLeft === 0);
    const spotlight = todayMatches[0] || upcoming[0] || null;
    const spotlightPhoto = spotlight
      ? resolvePhoto(spotlight.photoId, spotlight.title, spotlight.kind === "festival" ? "assets/cards/card-festival.jpg" : "assets/cover-all-together.jpg")
      : "assets/cover-all-together.jpg";
    const totalMembers = Array.isArray(window.CF_ROSTER) ? window.CF_ROSTER.length : 27;
    const upcomingSlice = upcoming.slice(0, 6);

    root.innerHTML = `
      <!-- 2-Column Widescreen Hero Banner -->
      <div class="cf-dh-hero">
        <div class="cf-dh-hero-left">
          <div class="cf-dh-emblem-row">
            <img src="assets/icons/icon-192.png" alt="Chandragiri Family Emblem" class="cf-dh-emblem" />
            <div>
              <span class="cf-dh-greeting">${esc(getGreeting())}</span>
              <div class="cf-dh-date">📅 ${esc(dateStr)}</div>
            </div>
          </div>
          <h1 class="cf-dh-title">చంద్రగిరి కుటుంబం <span>Chandragiri Family</span></h1>
          <p class="cf-dh-sub">మన జ్ఞాపకాలు • మన ప్రేమ • మన కుటుంబం — Welcome home to every branch, celebration, reel, photo &amp; conversation.</p>
          <div class="cf-dh-hero-stats">
            <div class="cf-dh-stat"><strong>${totalMembers}</strong><span>Family Members</span></div>
            <div class="cf-dh-stat"><strong>6</strong><span>Family Branches</span></div>
            <div class="cf-dh-stat"><strong>${upcoming.filter((e) => e.daysLeft <= 30).length}</strong><span>Events This Month</span></div>
          </div>
          <div class="cf-dh-hero-actions">
            <a class="cf-dh-btn cf-dh-btn--gold" href="gallery.html${q}">📸 Explore Photo Gallery</a>
            <a class="cf-dh-btn cf-dh-btn--ghost" href="#familyTreeSection">🌳 Open Family Tree</a>
          </div>
        </div>

        <div class="cf-dh-hero-spot ${todayMatches.length ? "is-today" : ""}">
          <div class="cf-dh-spot-top">
            <span class="cf-dh-spot-pill">${todayMatches.length ? "🎉 CELEBRATING TODAY!" : "⏳ NEXT CELEBRATION"}</span>
            <span class="cf-dh-spot-count">${spotlight ? (spotlight.daysLeft === 0 ? "Today!" : `In ${spotlight.daysLeft}d`) : "All Year"}</span>
          </div>
          ${spotlight ? `
            <div class="cf-dh-spot-body">
              <img src="${esc(spotlightPhoto)}" alt="${esc(spotlight.title)}" class="cf-dh-spot-img" />
              <div>
                <div class="cf-dh-spot-kind">${spotlight.emoji} ${esc(spotlight.label)}</div>
                <h2>${esc(spotlight.title)}</h2>
                ${spotlight.te ? `<div class="cf-dh-spot-te">${esc(spotlight.te)}</div>` : ""}
                <div class="cf-dh-spot-date">${MONTHS[spotlight.month - 1]} ${spotlight.day}${todayMatches.length > 1 ? ` • +${todayMatches.length - 1} more today` : ""}</div>
              </div>
            </div>
            <div class="cf-dh-spot-actions">
              <a class="cf-dh-btn cf-dh-btn--emerald" href="cards.html${q}">💌 Send Card</a>
              <a class="cf-dh-btn cf-dh-btn--outline" href="events.html${q}">View All Events →</a>
            </div>
          ` : `<p style="margin:0;color:#475569;">Add celebrations in Events to see them spotlighted here.</p>`}
        </div>
      </div>

      <!-- Quick Access Cards (3x2 Widescreen Horizontal Grid — No Singing) -->
      <div class="cf-dh-section">
        <div class="cf-dh-head">
          <div>
            <h2>✨ Quick Access</h2>
            <p>Jump straight into celebrations, memories, reels, or family chat</p>
          </div>
        </div>
        <div class="cf-dh-quick-grid">
          ${QUICK_CARDS.map((c) => `
            <a class="cf-dh-qcard cf-dh-qcard--${c.accent}" href="${c.href}${c.noQuery ? "" : q}">
              <span class="cf-dh-qico" aria-hidden="true">${c.icon}</span>
              <div class="cf-dh-qcopy">
                <strong>${esc(c.title)}</strong>
                <small>${esc(c.sub)}</small>
              </div>
              <span class="cf-dh-qarr" aria-hidden="true">→</span>
            </a>
          `).join("")}
        </div>
      </div>

      <!-- 6 Family Branches Showcase (3x2 Desktop Grid) -->
      <div class="cf-dh-section">
        <div class="cf-dh-head">
          <div>
            <h2>👨‍👩‍👧‍👦 Our 6 Family Branches</h2>
            <p>Rooted in the blessings of Manikam Boyudu, Gunasundaramma &amp; Gowramma</p>
          </div>
          <a class="cf-dh-link" href="#familyTreeSection">View Connected Tree →</a>
        </div>
        <div class="cf-dh-branch-grid">
          ${BRANCHES.map((b) => {
            const roster = Array.isArray(window.CF_ROSTER) ? window.CF_ROSTER : [];
            const members = roster.filter((m) => m.branchId === b.id || m.branch === b.title);
            const heads = b.coupleIds.map((id) => members.find((m) => m.id === id) || { id, nameEn: b.title });
            return `
            <button type="button" class="cf-dh-bcard" data-dh-branch="${b.id}">
              <div class="cf-dh-btop">
                <div class="cf-dh-bdual">
                  ${heads.map((h) => avatarSpan(h.id, h.nameEn, "cf-dh-bav")).join("")}
                </div>
                <div class="cf-dh-bmeta">
                  <span class="cf-dh-bnum">Branch ${b.num}</span>
                  <span class="cf-dh-bcount">${members.length || b.count} members</span>
                </div>
              </div>
              <div class="cf-dh-binfo">
                <strong>${esc(b.title)}</strong>
                <span class="cf-dh-bte">${esc(b.te)}</span>
                <small>Children: ${esc(b.kids)}</small>
              </div>
              <div class="cf-dh-bstack-row">
                <div class="cf-dh-bstack">
                  ${members.map((m) => avatarSpan(m.id, m.nameEn, "cf-dh-bstack-av")).join("")}
                </div>
                <span class="cf-dh-bopen">View →</span>
              </div>
            </button>`;
          }).join("")}
        </div>
      </div>

      <!-- 2-Column Split: Upcoming Celebrations & Recent Memories -->
      <div class="cf-dh-split">
        <div class="cf-dh-panel">
          <div class="cf-dh-panel-head">
            <h3>📅 Upcoming Celebrations</h3>
            <a class="cf-dh-link" href="events.html${q}">All Events →</a>
          </div>
          <div class="cf-dh-evlist">
            ${upcomingSlice.map((e) => {
              const av = resolvePhoto(e.photoId, e.title, "");
              return `
                <a class="cf-dh-evrow" href="events.html${q}">
                  <div class="cf-dh-evav">
                    ${av ? `<img src="${esc(av)}" alt="" />` : `<span>${e.emoji}</span>`}
                  </div>
                  <div class="cf-dh-evinfo">
                    <strong>${esc(e.title)}</strong>
                    <small>${e.emoji} ${esc(e.label)} • ${MONTHS[e.month - 1]} ${e.day}</small>
                  </div>
                  <span class="cf-dh-evbadge ${e.daysLeft === 0 ? "is-today" : ""}">${e.daysLeft === 0 ? "Today!" : `In ${e.daysLeft}d`}</span>
                </a>
              `;
            }).join("")}
          </div>
        </div>

        <div class="cf-dh-panel">
          <div class="cf-dh-panel-head">
            <h3>🖼️ Recent Memories &amp; Reels</h3>
            <a class="cf-dh-link" href="gallery.html${q}">Open Gallery →</a>
          </div>
          <div class="cf-dh-memgrid">
            ${recentMemories.slice(0, 4).map((m) => `
              <a class="cf-dh-memcard" href="${m.href}${q}">
                <img src="${esc(m.url)}" alt="${esc(m.label)}" loading="lazy" />
                <div class="cf-dh-memcap">
                  <strong>${esc(m.label)}</strong>
                  <small>${esc(m.sub)}</small>
                </div>
              </a>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-dh-branch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bid = btn.getAttribute("data-dh-branch");
        if (bid) {
          location.href = `branch.html${q}${q ? "&" : "?"}id=${encodeURIComponent(bid)}`;
        }
      });
    });
  }

  async function refreshRecentFromCloud() {
    const c = window.CF_CLOUD_CONFIG || {};
    if (!c.supabaseUrl || !c.supabaseAnonKey || !window.supabase || typeof window.supabase.createClient !== "function") return;
    try {
      const sb = window.supabase.createClient(c.supabaseUrl.trim(), c.supabaseAnonKey.trim());
      const metaTable = (c.metaTableName || "family_meta").trim();
      const { data: rows } = await sb.from(metaTable).select("key,value").in("key", ["cf_chat_messages_v1", "cf_reels_v1"]);
      const fresh = [];
      (rows || []).forEach((row) => {
        if (row.key === "cf_chat_messages_v1" && Array.isArray(row.value)) {
          row.value.slice().reverse().forEach((m) => {
            if (fresh.length < 4 && m && !m.deleted && m.imageUrl) {
              fresh.push({ url: m.imageUrl, label: m.text || `Photo by ${m.senderName || "Family"}`, sub: "Family Chat", href: "gallery.html" });
            }
          });
        } else if (row.key === "cf_reels_v1" && Array.isArray(row.value)) {
          row.value.forEach((r) => {
            if (fresh.length < 4 && r && r.cover && !/^blob:/i.test(r.cover)) {
              fresh.push({ url: r.cover, label: r.creatorName || "Family Reel", sub: "Reels", href: "reels.html" });
            }
          });
        }
      });
      if (fresh.length) {
        const defaults = [
          { url: "assets/cover-all-together.jpg", label: "All Together — Family Portrait", sub: "Chandragiri Family", href: "gallery.html" },
          { url: "assets/family-founders.jpg", label: "Elders Heritage", sub: "Our Founders", href: "gallery.html" },
          { url: "assets/hero-banner.jpg", label: "Festive Courtyard", sub: "Celebrations", href: "gallery.html" },
          { url: "assets/cover-radha-balaji.jpg", label: "Radha & Balaji Branch", sub: "Family Branch", href: "gallery.html" },
        ];
        const seen = new Set(fresh.map((x) => x.url));
        defaults.forEach((d) => { if (fresh.length < 4 && !seen.has(d.url)) fresh.push(d); });
        recentMemories = fresh.slice(0, 4);
        renderDashboard();
      }
    } catch {}
  }

  function init() {
    if (!document.getElementById("cfDesktopDashboard")) return;
    renderDashboard();
    setTimeout(refreshRecentFromCloud, 350);
    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.onChange === "function") {
      window.CF_MEMBER_PHOTOS.onChange(renderDashboard);
    }
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") { renderDashboard(); refreshRecentFromCloud(); }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
