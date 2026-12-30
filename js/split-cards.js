/**
 * Chandragiri Family — Trendy Occasion-Specific Split Celebration Cards
 * Preserves ALL existing birthdays, anniversaries, festivals & ceremonies from js/celebrations.js!
 *  - Birthday:    Left 45% vibrant photo + balloons/confetti, Right 55% wishes + Voice Wish + Download PNG
 *  - Anniversary: Romantic rose-gold arched photo + gold-divided serif blessings + Download PNG
 *  - Festival:    Marigold, deep maroon & temple-gold Indian arch/toran card + Download PNG
 *  - Ceremony:    Royal ivory, emerald & gold invitation blessing card + Download PNG
 */
(function () {
  "use strict";

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const COUPLE_PHOTOS = {
    "Radha & Balaji": "assets/cover-radha-balaji.jpg",
    "Nandhini & Anandh": "assets/cover-nandini-anandh.jpg",
    "Kumari & Ashok": "assets/cover-kumari-ashok.jpg",
    "Venkatesh & Kalavathi": "assets/cover-venky-kalavathi.jpg",
    "Kalyani & Srinivas": "assets/cover-kalyani-seenu.jpg",
  };

  function buildCards() {
    const cal = window.CF_CELEBRATIONS || {};
    const list = [];

    const lookupPhoto = (nameEn, fallback, kind, exactId) => {
      if (window.CF_MEMBER_PHOTOS) {
        if (exactId) {
          const direct = window.CF_MEMBER_PHOTOS.getPhoto(exactId, "");
          if (direct) return direct;
        }
        return window.CF_MEMBER_PHOTOS.getByNameHint(nameEn, fallback, kind);
      }
      return fallback;
    };

    const COUPLE_BRANCH_IDS = {
      "Radha & Balaji": "couple-radha-balaji",
      "Nandhini & Anandh": "couple-nandini-anandh",
      "Kumari & Ashok": "couple-kumari-ashok",
      "Venkatesh & Kalavathi": "couple-venky-kalavathi",
      "Kalyani & Srinivas": "couple-kalyani-seenu",
    };

    (cal.birthdays || []).forEach((b, idx) => {
      list.push({
        type: "birthday",
        title: `Happy Birthday, ${b.nameEn}!`,
        titleTe: `${b.nameTe} గారికి పుట్టినరోజు శుభాకాంక్షలు!`,
        name: b.nameEn,
        date: `${MONTHS[b.month - 1]} ${b.day}`,
        badge: "🎂 Birthday Celebration",
        photo: lookupPhoto(b.nameEn, "assets/family-founders.jpg", "birthday", `bday-${idx}-${b.nameEn}`),
        message: `Wishing dear ${b.nameEn} endless laughter, bright health, and wonderful memories all year long!`,
      });
    });

    (cal.occasions || [])
      .filter((o) => o.kind !== "welcome")
      .forEach((o) => {
        const cleanCouple = String(o.nameEn || "").replace(/\s*Wedding Anniversary\s*$/i, "").trim();
        list.push({
          type: "anniversary",
          title: "Happy Wedding Anniversary",
          titleTe: o.nameTe,
          name: cleanCouple,
          date: `${MONTHS[o.month - 1]} ${o.day}`,
          badge: "💍 Years of Togetherness",
          photo: lookupPhoto(
            cleanCouple,
            COUPLE_PHOTOS[cleanCouple] || "assets/cover-all-together.jpg",
            "anniversary",
            COUPLE_BRANCH_IDS[cleanCouple] || ""
          ),
          message: o.wishEn || `Celebrating love, grace, and another golden year together for ${cleanCouple}!`,
        });
      });

    (cal.festivals || []).slice(0, 4).forEach((f) => {
      list.push({
        type: "festival",
        title: f.wishEn || `Happy ${f.nameEn}!`,
        titleTe: f.wishTe || `శుభ ${f.nameTe}!`,
        name: f.nameEn,
        date: `${MONTHS[f.month - 1]} ${f.day}${f.year ? ", " + f.year : ""}`,
        badge: "🪔 Festival Wishes",
        photo: "assets/hero-banner.jpg",
        message: "May marigold lights, prosperity, and joyful togetherness fill every Chandragiri home!",
      });
    });

    (cal.occasions || [])
      .filter((o) => o.kind === "welcome")
      .forEach((c) => {
        list.push({
          type: "ceremony",
          title: c.nameEn,
          titleTe: c.nameTe,
          name: "Chandragiri Family",
          date: `${MONTHS[c.month - 1]} ${c.day}`,
          badge: "🎊 Royal Family Milestone",
          photo: "assets/cover-all-together.jpg",
          message: c.wishEn || "Heartfelt blessings and honor to every generation of the Chandragiri Family.",
        });
      });

    return list;
  }

  function escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function speakWish(card) {
    if (!("speechSynthesis" in window)) {
      alert("Voice wishes are not supported on this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(
      card.type === "birthday"
        ? `Wish you many more happy returns of the day, ${card.name}!`
        : card.type === "anniversary"
        ? `Happy wedding anniversary, ${card.name}!`
        : `${card.title}. ${card.message}`
    );
    u.lang = "en-IN";
    u.rate = 0.94;
    window.speechSynthesis.speak(u);
  }

  function downloadSplitCardPng(card) {
    const W = 1200, H = 700;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");

    const draw = (img) => {
      // Theme backgrounds
      if (card.type === "birthday") {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#fff1f2"); g.addColorStop(1, "#fef3c7");
        ctx.fillStyle = g;
      } else if (card.type === "anniversary") {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#fff5f5"); g.addColorStop(1, "#fdf2f8");
        ctx.fillStyle = g;
      } else if (card.type === "festival") {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#7c2d12"); g.addColorStop(1, "#9a3412");
        ctx.fillStyle = g;
      } else {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#fffdf9"); g.addColorStop(1, "#ecfdf5");
        ctx.fillStyle = g;
      }
      ctx.fillRect(0, 0, W, H);

      // Left Photo Panel (45%)
      const px = 38, py = 38, pw = 500, ph = H - 76;
      ctx.save();
      ctx.beginPath();
      if (card.type === "anniversary") {
        ctx.roundRect(px, py, pw, ph, [250, 250, 28, 28]);
      } else {
        ctx.roundRect(px, py, pw, ph, 26);
      }
      ctx.clip();
      if (img && img.naturalWidth) {
        const s = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
        const sw = pw / s, sh = ph / s;
        ctx.drawImage(img, (img.naturalWidth - sw) / 2, Math.max(0, (img.naturalHeight - sh) * 0.15), sw, sh, px, py, pw, ph);
      } else {
        ctx.fillStyle = "#d97706";
        ctx.fillRect(px, py, pw, ph);
      }
      ctx.restore();

      // Decorative Gold Frame
      ctx.strokeStyle = card.type === "ceremony" ? "#059669" : "#d97706";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, card.type === "anniversary" ? [250, 250, 28, 28] : 26);
      ctx.stroke();

      // Gold Divider on Right
      const rx = 595, rw = W - rx - 48;
      const darkBg = card.type === "festival";
      ctx.fillStyle = darkBg ? "#fde68a" : "#7c2d12";
      ctx.font = '700 22px "Poppins", sans-serif';
      ctx.fillText(card.badge.toUpperCase(), rx, 130);

      ctx.fillStyle = darkBg ? "#ffffff" : "#1e293b";
      ctx.font = '700 44px "Noto Serif Telugu", "Poppins", Georgia, serif';
      ctx.fillText(card.title.slice(0, 28), rx, 208, rw);

      ctx.fillStyle = darkBg ? "#fcd34d" : "#b45309";
      ctx.font = '700 32px "Noto Sans Telugu", "Poppins", sans-serif';
      ctx.fillText(card.titleTe.slice(0, 32), rx, 268, rw);

      // Gold divider line
      ctx.fillStyle = "#d97706";
      ctx.fillRect(rx, 306, 160, 4);

      ctx.fillStyle = darkBg ? "#fef3c7" : "#475569";
      ctx.font = '500 24px "Poppins", sans-serif';
      const words = card.message.split(" ");
      let line = "", y = 368;
      for (const w of words) {
        const t = line ? `${line} ${w}` : w;
        if (ctx.measureText(t).width > rw && line) {
          ctx.fillText(line, rx, y); y += 36; line = w;
        } else line = t;
      }
      if (line) ctx.fillText(line, rx, y);

      // Date Pill + Family signature
      ctx.fillStyle = darkBg ? "rgba(255,255,255,0.18)" : "#fef3c7";
      ctx.beginPath();
      ctx.roundRect(rx, 520, 220, 48, 24);
      ctx.fill();
      ctx.fillStyle = darkBg ? "#fff" : "#7c2d12";
      ctx.font = '700 22px "Poppins", sans-serif';
      ctx.fillText(`📅 ${card.date}`, rx + 24, 552);

      ctx.fillStyle = darkBg ? "#fde68a" : "#7c2d12";
      ctx.font = '700 22px "Noto Sans Telugu", sans-serif';
      ctx.fillText("— చంద్రగిరి కుటుంబం (Chandragiri Family)", rx, 622);

      const a = document.createElement("a");
      a.download = `chandragiri-${card.type}-${card.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      a.href = cv.toDataURL("image/png");
      a.click();
    };

    const img = new Image();
    if (!String(card.photo || "").startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => draw(img);
    img.onerror = () => draw(null);
    img.src = card.photo;
  }

  function init() {
    const grid = document.getElementById("splitCardsGrid");
    if (!grid) return;
    const cards = buildCards();
    let activeFilter = "all";

    function render() {
      const list = cards.filter((c) => activeFilter === "all" || c.type === activeFilter);
      grid.innerHTML = list
        .map((c, idx) => {
          const origIdx = cards.indexOf(c);
          return `
            <article class="sp-card sp-card--${c.type}">
              <div class="sp-left">
                <img src="${escapeHtml(c.photo)}" alt="${escapeHtml(c.name)}" loading="lazy" />
                <span class="sp-photo-badge">${escapeHtml(c.type === "birthday" ? "🎂 Happy Birthday" : c.type === "anniversary" ? "💍 Love Forever" : c.type === "festival" ? "🪔 శుభ పండుగ" : "🎊 Royal Blessing")}</span>
              </div>
              <div class="sp-right">
                <span class="sp-type-pill">${escapeHtml(c.badge)}</span>
                <h3>${escapeHtml(c.title)}</h3>
                <div class="sp-te">${escapeHtml(c.titleTe)}</div>
                <div class="sp-divider"></div>
                <p>${escapeHtml(c.message)}</p>
                <span class="sp-date">📅 ${escapeHtml(c.date)}</span>
                <div class="sp-actions">
                  ${c.type === "birthday" ? `<button type="button" class="btn btn-gold sp-btn" data-sp-speak="${origIdx}">🔊 Play Voice Wish</button>` : ""}
                  <button type="button" class="btn btn-wa sp-btn" data-sp-wish="${origIdx}">💬 WhatsApp / SMS</button>
                  <button type="button" class="btn btn-primary sp-btn" data-sp-dl="${origIdx}">⬇️ Download Card</button>
                </div>
              </div>
            </article>`;
        })
        .join("");
    }

    document.getElementById("splitFilterBar").addEventListener("click", (e) => {
      const b = e.target.closest("[data-spf]");
      if (!b) return;
      activeFilter = b.getAttribute("data-spf");
      document.querySelectorAll("#splitFilterBar .sp-fpill").forEach((x) => x.classList.toggle("active", x === b));
      render();
    });

    grid.addEventListener("click", (e) => {
      const sp = e.target.closest("[data-sp-speak]");
      const ws = e.target.closest("[data-sp-wish]");
      const dl = e.target.closest("[data-sp-dl]");
      if (sp) speakWish(cards[Number(sp.getAttribute("data-sp-speak"))]);
      if (ws && window.CF_WISH_SENDER) {
        const c = cards[Number(ws.getAttribute("data-sp-wish"))];
        if (c) {
          window.CF_WISH_SENDER.open({
            memberId: c.name,
            name: c.name,
            nameTe: c.titleTe,
            type: c.type,
            message: `${c.titleTe}\n${c.title}\n${c.message}\n\n— చంద్రగిరి కుటుంబం (Chandragiri Family)`,
            useCustomOnly: true,
          });
        }
      }
      if (dl) downloadSplitCardPng(cards[Number(dl.getAttribute("data-sp-dl"))]);
    });

    if (window.CF_MEMBER_PHOTOS && window.CF_MEMBER_PHOTOS.onChange) {
      window.CF_MEMBER_PHOTOS.onChange(() => {
        cards.length = 0;
        buildCards().forEach((c) => cards.push(c));
        render();
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
