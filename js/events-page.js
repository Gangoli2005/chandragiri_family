/**
 * Chandragiri Family — Events & Celebrations Page Controller
 * Preserves 100% of existing events from js/celebrations.js AND js/events.js,
 * syncs member/couple portraits via CF_MEMBER_PHOTOS, supports Add New Event modal,
 * Reminder toggle, Preview Celebration Banner + Spoken Voice Wish, & WhatsApp/SMS!
 */
(function () {
  "use strict";

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const CUSTOM_KEY = "cf_custom_events_v1";
  const REMINDER_KEY = "cf_event_reminders_v1";

  // Couple partner metadata so Anniversary cards show side-by-side duo circular photos!
  const COUPLE_META = {
    "Radha & Balaji": { id: "couple-radha-balaji", p1: { id: "bday-0-Radhamma", name: "Radha" }, p2: { id: "bday-6-Balaji", name: "Balaji" }, cover: "assets/cover-radha-balaji.jpg" },
    "Nandhini & Anandh": { id: "couple-nandini-anandh", p1: { id: "person-nandhini", name: "Nandhini" }, p2: { id: "person-anandh", name: "Anandh" }, cover: "assets/cover-nandini-anandh.jpg" },
    "Kumari & Ashok": { id: "couple-kumari-ashok", p1: { id: "bday-7-Kumari", name: "Kumari" }, p2: { id: "bday-15-Ashok", name: "Ashok" }, cover: "assets/cover-kumari-ashok.jpg" },
    "Venkatesh & Kalavathi": { id: "couple-venky-kalavathi", p1: { id: "bday-9-Venkatesh", name: "Venkatesh" }, p2: { id: "bday-14-Kalavathi", name: "Kalavathi" }, cover: "assets/cover-venky-kalavathi.jpg" },
    "Kalyani & Srinivas": { id: "couple-kalyani-seenu", p1: { id: "person-kalyani", name: "Kalyani" }, p2: { id: "person-seenu", name: "Seenu" }, cover: "assets/cover-kalyani-seenu.jpg" },
  };

  // Shared Supabase helper for instant cross-device Events & Guestbook sync
  let eventsSb = null;
  function getEventsSb() {
    if (eventsSb) return eventsSb;
    const c = window.CF_CLOUD_CONFIG || {};
    if (!c.supabaseUrl || !c.supabaseAnonKey || !window.supabase || typeof window.supabase.createClient !== "function") return null;
    eventsSb = window.supabase.createClient(c.supabaseUrl.trim(), c.supabaseAnonKey.trim());
    return eventsSb;
  }
  function getMetaTable() {
    return ((window.CF_CLOUD_CONFIG || {}).metaTableName || "family_meta").trim();
  }
  async function pushMetaKey(key, value) {
    const sb = getEventsSb();
    if (!sb) return;
    try {
      await sb.from(getMetaTable()).upsert({ key, value }, { onConflict: "key" });
    } catch {}
  }

  function renderWishesFromLocal() {
    const el = document.getElementById("guestbookList");
    if (!el) return;
    const arr = loadJson("cf_family_guestbook_v1", []);
    if (!arr.length) {
      el.innerHTML = `<div class="gb-item"><strong>Chandragiri Family</strong><small>Welcome</small><p style="margin:4px 0 0;">Be the first to leave a warm wish or blessing for our family! 🙏</p></div>`;
      return;
    }
    el.innerHTML = arr.map((w) => `<div class="gb-item"><strong>${w.name}</strong><small>${w.date}</small><p style="margin:4px 0 0;">${w.msg}</p></div>`).join("");
  }

  let eventsRenderCb = null;
  let wishesRenderCb = null;

  async function pullEventsAndWishesFromCloud() {
    const sb = getEventsSb();
    if (!sb) return;
    try {
      const { data: rows } = await sb
        .from(getMetaTable())
        .select("key,value")
        .in("key", [CUSTOM_KEY, "cf_family_guestbook_v1"]);
      let changedEvents = false;
      let changedWishes = false;
      (rows || []).forEach((row) => {
        if (row.key === CUSTOM_KEY && Array.isArray(row.value)) {
          saveJson(CUSTOM_KEY, row.value);
          changedEvents = true;
        } else if (row.key === "cf_family_guestbook_v1" && Array.isArray(row.value)) {
          saveJson("cf_family_guestbook_v1", row.value);
          changedWishes = true;
        }
      });
      if (changedEvents && typeof eventsRenderCb === "function") eventsRenderCb();
      if (changedWishes) {
        if (typeof wishesRenderCb === "function") wishesRenderCb();
        else renderWishesFromLocal();
      }
    } catch {}
  }

  function escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function initials(name) {
    return String(name || "CF")
      .split(/[\s&-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
  }

  function loadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); }
    catch { return fallback; }
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function daysLeft(m, d, year) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let next = year ? new Date(year, m - 1, d) : new Date(now.getFullYear(), m - 1, d);
    if (!year && next < today) next = new Date(now.getFullYear() + 1, m - 1, d);
    return Math.round((next - today) / 86400000);
  }

  function isThisMonth(m, d, year) {
    const now = new Date();
    const dl = daysLeft(m, d, year);
    return dl >= 0 && (dl <= 30 || (m === now.getMonth() + 1 && (!year || year === now.getFullYear())));
  }

  function resolvePhoto(id, nameHint, fallback, kind) {
    if (window.CF_MEMBER_PHOTOS) {
      if (id) {
        const direct = window.CF_MEMBER_PHOTOS.getPhoto(id, "");
        if (direct) return direct;
      }
      const byHint = window.CF_MEMBER_PHOTOS.getByNameHint(nameHint, "", kind);
      if (byHint) return byHint;
    }
    return fallback || "";
  }

  function buildAllEvents() {
    const cal = window.CF_CELEBRATIONS || {};
    const list = [];
    const seen = new Set();

    const pushUnique = (ev) => {
      const k = `${ev.kind}::${String(ev.nameEn || "").toLowerCase().trim()}::${ev.month}-${ev.day}`;
      if (seen.has(k)) return;
      seen.add(k);
      list.push(ev);
    };

    // 1. All 18 preserved birthdays from celebrations.js
    (cal.birthdays || []).forEach((b, idx) => {
      pushUnique({
        uid: `bday-${idx}-${b.nameEn}`,
        kind: "birthday",
        month: b.month,
        day: b.day,
        nameTe: b.nameTe,
        nameEn: b.nameEn,
        message: b.wishEn || `Wishing dear ${b.nameEn} endless joy, great health & bright smiles all year long!`,
        photoId: `bday-${idx}-${b.nameEn}`,
      });
    });

    // 2. All 5 Anniversaries + Special/Welcome Ceremonies from celebrations.js
    (cal.occasions || []).forEach((o, idx) => {
      const isCeremony = o.kind === "welcome";
      const cleanName = String(o.nameEn || "").replace(/\s*Wedding Anniversary\s*$/i, "").trim();
      pushUnique({
        uid: isCeremony ? `cer-${idx}` : `anniv-${idx}`,
        kind: isCeremony ? "ceremony" : "anniversary",
        month: o.month,
        day: o.day,
        nameTe: o.nameTe,
        nameEn: cleanName,
        message: o.wishEn || (isCeremony ? "Celebrating love, unity & blessings of the Chandragiri Family!" : `Celebrating another golden year of love & togetherness for ${cleanName}!`),
        photo: isCeremony ? "assets/cover-all-together.jpg" : "",
      });
    });

    // 3. All Festivals from celebrations.js
    (cal.festivals || []).forEach((f, idx) => {
      pushUnique({
        uid: `fest-${idx}`,
        kind: "festival",
        month: f.month,
        day: f.day,
        year: f.year || null,
        nameTe: f.nameTe,
        nameEn: f.nameEn,
        message: f.wishEn || `May marigold lights, prosperity & joy fill every Chandragiri home!`,
        photo: "assets/hero-banner.jpg",
      });
    });

    // 4. Merge any extra entries from js/events.js (never lose custom edits in events.js!)
    (window.CF_EVENTS || []).forEach((ev, idx) => {
      if (!ev || !ev.date || !/^\d{2}-\d{2}$/.test(ev.date)) return;
      const [m, d] = ev.date.split("-").map(Number);
      const t = String(ev.eventType || "ceremony").toLowerCase();
      pushUnique({
        uid: `cf-ev-${idx}`,
        kind: t === "occasion" ? "anniversary" : t,
        month: m,
        day: d,
        nameTe: ev.name,
        nameEn: ev.name,
        message: ev.customMessage || "Warm wishes from the entire Chandragiri Family!",
        photo: ev.photoUrl || "assets/family-founders.jpg",
      });
    });

    // 5. Respectful Remembrance
    (cal.remembrances || []).forEach((r, idx) => {
      pushUnique({
        uid: `rem-${idx}`,
        kind: "remembrance",
        month: r.month,
        day: r.day,
        nameTe: r.nameTe,
        nameEn: r.nameEn,
        message: r.wishEn || "In loving memory and eternal gratitude.",
        photo: "assets/family-founders.jpg",
      });
    });

    // 6. Custom User-Added Family Events (saved in localStorage)
    loadJson(CUSTOM_KEY, []).forEach((c) => {
      list.push(Object.assign({ isCustom: true }, c));
    });

    return list.map((ev) => ({
      ...ev,
      days: daysLeft(ev.month, ev.day, ev.year),
    }));
  }

  function playMelodyChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const notes = [261.63, 293.66, 329.63, 392.0, 523.25];
      notes.forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = hz;
        const t = ctx.currentTime + i * 0.16;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.6);
      });
    } catch {}
  }

  function speakWish(ev) {
    playMelodyChime();
    if (!("speechSynthesis" in window)) {
      alert("Voice wishes are not supported on this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const line =
      ev.kind === "birthday"
        ? `Wish you many more happy returns of the day, ${ev.nameEn}!`
        : ev.kind === "anniversary"
        ? `Happy wedding anniversary, ${ev.nameEn}! Wishing you both endless love and happiness!`
        : ev.kind === "festival"
        ? `Happy ${ev.nameEn}! Wishing the entire Chandragiri family joy and prosperity!`
        : `Warm wishes for ${ev.nameEn}! ${ev.message || ""}`;
    const u = new SpeechSynthesisUtterance(line);
    u.lang = "en-IN";
    u.rate = 0.94;
    window.speechSynthesis.speak(u);
  }

  function showPreviewBanner(ev) {
    const b = document.getElementById("evLiveBanner");
    if (!b) return;
    b.className = `ev-live-banner ev-live-banner--${ev.kind}`;
    b.innerHTML = `
      <div class="ev-live-copy">
        <strong>${ev.kind === "birthday" ? "🎂 Happy Birthday" : ev.kind === "anniversary" ? "💍 Happy Anniversary" : ev.kind === "festival" ? "🪔 Happy Festival" : "🎊 Celebration"} — ${escapeHtml(ev.nameEn)}!</strong>
        <span>${escapeHtml(ev.nameTe)} • ${escapeHtml(ev.message)}</span>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button type="button" class="ev-live-close" id="evBannerReplayBtn">🔊 Replay Wish</button>
        <button type="button" class="ev-live-close" id="evBannerCloseBtn">✕ Close</button>
      </div>
    `;
    b.hidden = false;
    b.scrollIntoView({ behavior: "smooth", block: "center" });
    b.querySelector("#evBannerReplayBtn").addEventListener("click", () => speakWish(ev));
    b.querySelector("#evBannerCloseBtn").addEventListener("click", () => {
      b.hidden = true;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    });
    speakWish(ev);
  }

  function renderSpotlight(events) {
    const el = document.getElementById("evSpotlight");
    if (!el) return;
    const next = events
      .filter((e) => e.kind !== "remembrance" && e.days >= 0)
      .sort((a, b) => a.days - b.days)[0];
    if (!next) { el.hidden = true; return; }
    el.hidden = false;

    const cdText = next.days === 0 ? "🎉 Today!" : next.days === 1 ? "⏳ Tomorrow!" : `⏳ In ${next.days} Days`;
    const dateStr = `${MONTHS[next.month - 1]} ${next.day}${next.year ? ", " + next.year : ""}`;

    let mediaHtml = "";
    if (next.kind === "anniversary") {
      const meta = COUPLE_META[next.nameEn];
      const p1Pic = meta ? resolvePhoto(meta.p1.id, meta.p1.name, "", "birthday") : "";
      const p2Pic = meta ? resolvePhoto(meta.p2.id, meta.p2.name, "", "birthday") : "";
      mediaHtml = `
        ${p1Pic ? `<img class="ev-spot-photo" src="${escapeHtml(p1Pic)}" alt="" />` : `<span class="ev-spot-photo">${escapeHtml(initials(meta ? meta.p1.name : next.nameEn))}</span>`}
        <span class="ev-spot-duo-heart">❤️</span>
        ${p2Pic ? `<img class="ev-spot-photo" src="${escapeHtml(p2Pic)}" alt="" />` : `<span class="ev-spot-photo">${escapeHtml(initials(meta ? meta.p2.name : next.nameEn))}</span>`}
      `;
    } else {
      const pic = resolvePhoto(next.photoId, next.nameEn, next.photo || "", next.kind);
      mediaHtml = pic
        ? `<img class="ev-spot-photo" src="${escapeHtml(pic)}" alt="${escapeHtml(next.nameEn)}" />`
        : `<span class="ev-spot-photo">${escapeHtml(initials(next.nameEn))}</span>`;
    }

    el.innerHTML = `
      <div class="ev-spot-media">${mediaHtml}</div>
      <div class="ev-spot-body">
        <div class="ev-spot-pills">
          <span class="ev-pill-next">✨ Coming Up Next</span>
          <span class="ev-pill-countdown">${escapeHtml(cdText)} • ${escapeHtml(dateStr)}</span>
        </div>
        <h2>${escapeHtml(next.nameTe)}</h2>
        <div class="ev-spot-sub">${escapeHtml(next.nameEn)}</div>
        <p class="ev-spot-msg">${escapeHtml(next.message)}</p>
      </div>
      <div class="ev-spot-actions">
        <button type="button" class="ev-btn ev-btn--gold" id="evSpotSpeakBtn">🔊 Play Voice &amp; Music</button>
        <a class="ev-btn ev-btn--maroon" href="cards.html">💌 Send Card Now</a>
        <a class="ev-btn ev-btn--ghost" href="reels.html">🎬 Make Reel</a>
        <a class="ev-btn ev-btn--wa" href="chat.html">💬 Wish in Chat</a>
      </div>
    `;
    el.querySelector("#evSpotSpeakBtn").addEventListener("click", () => speakWish(next));
  }

  function cardHtml(ev, reminders) {
    const isRem = ev.kind === "remembrance";
    const isOn = Boolean(reminders[ev.uid]);
    const dateLabel = `${MONTHS[ev.month - 1]} ${ev.day}${ev.year ? ", " + ev.year : ""}`;
    const cdText = ev.days === 0 ? "🎉 Today!" : ev.days === 1 ? "Tomorrow" : ev.days < 0 ? "Past" : `In ${ev.days}d`;
    const typeLabel =
      ev.kind === "birthday" ? "🎂 Birthday" :
      ev.kind === "anniversary" ? "💍 Anniversary" :
      ev.kind === "festival" ? "🪔 Festival" :
      ev.kind === "remembrance" ? "🕯️ Remembrance" : "🎊 Ceremony";

    let bodyVisual = "";
    if (ev.kind === "birthday") {
      const pic = resolvePhoto(ev.photoId, ev.nameEn, ev.photo || "", "birthday");
      bodyVisual = `
        <div class="ev-person-row">
          ${pic ? `<img class="ev-avatar" src="${escapeHtml(pic)}" alt="${escapeHtml(ev.nameEn)}" loading="lazy" />` : `<span class="ev-avatar">${escapeHtml(initials(ev.nameEn))}</span>`}
          <div class="ev-info">
            <h3>${escapeHtml(ev.nameTe)}</h3>
            <span class="ev-en">${escapeHtml(ev.nameEn)}</span>
            <span class="ev-meta">📅 ${escapeHtml(dateLabel)}</span>
          </div>
        </div>`;
    } else if (ev.kind === "anniversary") {
      const meta = COUPLE_META[ev.nameEn];
      const p1Pic = meta ? resolvePhoto(meta.p1.id, meta.p1.name, "", "birthday") : "";
      const p2Pic = meta ? resolvePhoto(meta.p2.id, meta.p2.name, "", "birthday") : "";
      bodyVisual = `
        <div class="ev-person-row">
          <div class="ev-duo-wrap">
            ${p1Pic ? `<img class="ev-avatar" src="${escapeHtml(p1Pic)}" alt="" loading="lazy" />` : `<span class="ev-avatar">${escapeHtml(initials(meta ? meta.p1.name : ev.nameEn))}</span>`}
            <span class="ev-duo-heart">❤️</span>
            ${p2Pic ? `<img class="ev-avatar" src="${escapeHtml(p2Pic)}" alt="" loading="lazy" />` : `<span class="ev-avatar">${escapeHtml(initials(meta ? meta.p2.name : ev.nameEn))}</span>`}
          </div>
          <div class="ev-info">
            <h3>${escapeHtml(ev.nameEn)}</h3>
            <span class="ev-en">${escapeHtml(ev.nameTe)}</span>
            <span class="ev-meta">📅 ${escapeHtml(dateLabel)}</span>
          </div>
        </div>`;
    } else if (ev.kind === "ceremony") {
      bodyVisual = `
        <div class="ev-person-row">
          <img class="ev-cer-thumb" src="${escapeHtml(ev.photo || "assets/cover-all-together.jpg")}" alt="${escapeHtml(ev.nameEn)}" loading="lazy" />
          <div class="ev-info">
            <h3>${escapeHtml(ev.nameTe)}</h3>
            <span class="ev-en">${escapeHtml(ev.nameEn)}</span>
            <span class="ev-meta">📅 ${escapeHtml(dateLabel)}${ev.venue ? ` • 📍 ${escapeHtml(ev.venue)}` : ""}</span>
          </div>
        </div>`;
    } else {
      bodyVisual = `
        <div class="ev-info">
          <h3>${escapeHtml(ev.nameTe)}</h3>
          <span class="ev-en">${escapeHtml(ev.nameEn)}</span>
          <span class="ev-meta">📅 ${escapeHtml(dateLabel)}</span>
        </div>`;
    }

    const wishBtnLabel =
      ev.kind === "birthday" ? "Send Birthday Wish 🎂" :
      ev.kind === "anniversary" ? "Send Blessing 💐" : "Share Wish 💬";
    const wishBtnCls =
      ev.kind === "anniversary" ? "ev-btn ev-btn--rose" :
      ev.kind === "ceremony" ? "ev-btn ev-btn--emerald" : "ev-btn ev-btn--wa";

    return `
      <article class="ev-card ev-card--${ev.kind} ${ev.days === 0 ? "is-today" : ""}">
        <div class="ev-card-accent"></div>
        ${ev.kind === "festival" ? `<span class="ev-fest-corner" aria-hidden="true">🪔</span>` : ""}
        <div class="ev-card-body">
          <div class="ev-card-top">
            <span class="ev-type-badge">${typeLabel}</span>
            <span class="ev-cd-pill">${escapeHtml(cdText)}</span>
          </div>
          ${bodyVisual}
          <p class="ev-greeting">${escapeHtml(ev.message)}</p>
          <div class="ev-actions ev-actions--vivid">
            ${
              isRem
                ? ""
                : `<a class="ev-btn ev-btn--card" href="cards.html">🎨 Create Card</a>
                   <a class="ev-btn ev-btn--reel" href="create-video.html">🎬 Make Reel</a>
                   <a class="ev-btn ev-btn--chat" href="chat.html">💬 Chat Wish</a>
                   <button type="button" class="${wishBtnCls}" data-ev-wish="${escapeHtml(ev.uid)}" title="${wishBtnLabel}">📲</button>
                   <button type="button" class="ev-btn ev-btn--ghost ev-btn--bell ${isOn ? "is-on" : ""}" data-ev-remind="${escapeHtml(ev.uid)}" title="Toggle Reminder">${isOn ? "🔔" : "🔕"}</button>`
            }
            ${ev.isCustom ? `<button type="button" class="ev-btn ev-btn--del" data-ev-del="${escapeHtml(ev.uid)}" title="Delete custom event">🗑️</button>` : ""}
          </div>
        </div>
      </article>`;
  }

  function init() {
    let activeFilter = "all";
    let activeMonth = 0;
    let allEvents = buildAllEvents();

    function render() {
      allEvents = buildAllEvents();
      renderSpotlight(allEvents);
      const reminders = loadJson(REMINDER_KEY, {});
      const filtered = allEvents
        .filter((e) => activeFilter === "all" || e.kind === activeFilter)
        .filter((e) => activeMonth === 0 || Number(e.month) === activeMonth)
        .sort((a, b) => a.days - b.days);

      const thisMonth = filtered.filter((e) => isThisMonth(e.month, e.day, e.year));
      const later = filtered.filter((e) => !isThisMonth(e.month, e.day, e.year));

      const wrap = document.getElementById("evGroupsWrap");
      let html = "";
      if (thisMonth.length) {
        html += `
          <section class="ev-group">
            <h2 class="ev-group-title">✨ Happening Today &amp; This Month <span class="ev-group-count">${thisMonth.length}</span></h2>
            <div class="ev-grid">${thisMonth.map((e) => cardHtml(e, reminders)).join("")}</div>
          </section>`;
      }
      if (later.length) {
        html += `
          <section class="ev-group">
            <h2 class="ev-group-title">📅 Upcoming Months <span class="ev-group-count">${later.length}</span></h2>
            <div class="ev-grid">${later.map((e) => cardHtml(e, reminders)).join("")}</div>
          </section>`;
      }
      wrap.innerHTML = html || `<p style="text-align:center;color:#64748b;padding:24px;">No events in this category yet.</p>`;
    }

    // Filter pills
    document.getElementById("evFilters").addEventListener("click", (e) => {
      const b = e.target.closest("[data-evf]");
      if (!b) return;
      activeFilter = b.dataset.evf;
      document.querySelectorAll("#evFilters .ev-fpill").forEach((p) => p.classList.toggle("active", p === b));
      render();
    });
    const mBar = document.getElementById("evMonthFilters");
    if (mBar) {
      mBar.addEventListener("click", (e) => {
        const b = e.target.closest("[data-evm]");
        if (!b) return;
        activeMonth = Number(b.dataset.evm) || 0;
        mBar.querySelectorAll("[data-evm]").forEach((p) => p.classList.toggle("active", p === b));
        render();
      });
    }

    // Card button delegation
    document.getElementById("evGroupsWrap").addEventListener("click", (e) => {
      const wishBtn = e.target.closest("[data-ev-wish]");
      const prevBtn = e.target.closest("[data-ev-preview]");
      const remBtn = e.target.closest("[data-ev-remind]");
      const delBtn = e.target.closest("[data-ev-del]");

      if (wishBtn && window.CF_WISH_SENDER) {
        const ev = allEvents.find((x) => x.uid === wishBtn.dataset.evWish);
        if (ev) {
          window.CF_WISH_SENDER.open({
            memberId: ev.photoId || ev.nameEn,
            name: ev.nameEn,
            nameTe: ev.nameTe,
            type: ev.kind,
          });
        }
      } else if (prevBtn) {
        const ev = allEvents.find((x) => x.uid === prevBtn.dataset.evPreview);
        if (ev) showPreviewBanner(ev);
      } else if (remBtn) {
        const reminders = loadJson(REMINDER_KEY, {});
        const id = remBtn.dataset.evRemind;
        if (reminders[id]) delete reminders[id];
        else reminders[id] = true;
        saveJson(REMINDER_KEY, reminders);
        render();
      } else if (delBtn) {
        if (!confirm("Delete this custom family event?")) return;
        const custom = loadJson(CUSTOM_KEY, []).filter((c) => c.uid !== delBtn.dataset.evDel);
        saveJson(CUSTOM_KEY, custom);
        pushMetaKey(CUSTOM_KEY, custom);
        render();
      }
    });

    // Add New Family Event Modal
    const modal = document.getElementById("evAddModal");
    document.getElementById("evOpenAddBtn").addEventListener("click", () => { modal.hidden = false; });
    document.getElementById("evCloseAddBtn").addEventListener("click", () => { modal.hidden = true; });
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
    document.getElementById("evAddForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const nameEn = document.getElementById("newEvTitleEn").value.trim();
      const nameTe = document.getElementById("newEvTitleTe").value.trim() || nameEn;
      const kind = document.getElementById("newEvKind").value;
      const dateStr = document.getElementById("newEvDate").value;
      const venue = document.getElementById("newEvVenue").value.trim();
      const message = document.getElementById("newEvMsg").value.trim() || "Warm blessings & joy to the whole Chandragiri Family!";
      if (!nameEn || !dateStr) return;
      const [yy, mm, dd] = dateStr.split("-").map(Number);
      const custom = loadJson(CUSTOM_KEY, []);
      custom.push({
        uid: `custom-${Date.now()}`,
        kind,
        month: mm,
        day: dd,
        year: kind === "ceremony" || kind === "festival" ? yy : null,
        nameEn,
        nameTe,
        venue,
        message,
        photo: "assets/cover-all-together.jpg",
      });
      saveJson(CUSTOM_KEY, custom);
      pushMetaKey(CUSTOM_KEY, custom);
      e.target.reset();
      modal.hidden = true;
      render();
      if (window.CF_PWA && window.CF_PWA.notifyFamily) {
        window.CF_PWA.notifyFamily({
          type: kind === "birthday" ? "birthday" : "event",
          title: kind === "birthday" ? "🎂 New Birthday Added!" : "🎉 New Family Event Added!",
          message: `${nameEn} on ${MONTHS[mm - 1]} ${dd} — Tap to view & send wishes!`,
          url: "/events.html",
        });
      }
    });

    // Guestbook (preserved cleanly!)
    const GB_KEY = "cf_family_guestbook_v1";
    function renderWishes() {
      const arr = loadJson(GB_KEY, []);
      const el = document.getElementById("guestbookList");
      if (!arr.length) {
        el.innerHTML = `<div class="gb-item"><strong>Chandragiri Family</strong><small>Welcome</small><p style="margin:4px 0 0;">Be the first to leave a warm wish or blessing for our family! 🙏</p></div>`;
        return;
      }
      el.innerHTML = arr.map((w) => `<div class="gb-item"><strong>${w.name}</strong><small>${w.date}</small><p style="margin:4px 0 0;">${w.msg}</p></div>`).join("");
    }
    document.getElementById("guestbookForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = escapeHtml(document.getElementById("gbName").value.trim());
      const msg = escapeHtml(document.getElementById("gbMsg").value.trim());
      if (!name || !msg) return;
      const arr = loadJson(GB_KEY, []);
      arr.unshift({ name, msg, date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) });
      const capped = arr.slice(0, 60);
      saveJson(GB_KEY, capped);
      pushMetaKey(GB_KEY, capped);
      document.getElementById("gbMsg").value = "";
      renderWishes();
      if (window.CF_PWA && window.CF_PWA.notifyFamily) {
        window.CF_PWA.notifyFamily({
          type: "wish",
          authorName: name,
          title: "💌 New Family Wish Posted!",
          message: `${name} posted warm wishes in the Chandragiri Family Guestbook!`,
          url: "/events.html#wishes",
        });
      }
    });

    // Mobile navbar toggle
    document.querySelectorAll("[data-cf-menu-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nav = document.getElementById(btn.getAttribute("data-cf-menu-toggle"));
        if (nav) nav.classList.toggle("is-open");
      });
    });

    eventsRenderCb = render;
    wishesRenderCb = renderWishes;
    // Live-update portraits whenever Supabase cloud portraits finish syncing!
    if (window.CF_MEMBER_PHOTOS && window.CF_MEMBER_PHOTOS.onChange) {
      window.CF_MEMBER_PHOTOS.onChange(render);
    }

    // Instant refresh across tabs & when returning to the app
    window.addEventListener("storage", (ev) => {
      if (ev.key === CUSTOM_KEY || ev.key === REMINDER_KEY) render();
      if (ev.key === GB_KEY) renderWishes();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        pullEventsAndWishesFromCloud();
        render();
        renderWishes();
      }
    });

    // Subscribe to Supabase Realtime for portraits, custom events & wishes
    const startEventsRealtime = () => {
      const sb = getEventsSb();
      if (!sb) return;
      pullEventsAndWishesFromCloud();
      sb.channel("cf-events-live-v1")
        .on("postgres_changes", { event: "*", schema: "public", table: getMetaTable() }, (payload) => {
          const k = payload && payload.new && payload.new.key;
          if (!k || k === "member_portraits_v1") { render(); }
          if (!k || k === CUSTOM_KEY || k === GB_KEY) { pullEventsAndWishesFromCloud(); }
        })
        .subscribe();
    };
    setTimeout(startEventsRealtime, 400);

    render();
    renderWishes();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
