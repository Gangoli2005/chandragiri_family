/**
 * Automatic Date-Triggered Hero Celebration Mode + Web Speech API Voice Wishes
 * Enhances the EXISTING hero banner cleanly without replacing it from scratch.
 * - Matches visitor's local date (MM-DD) against window.CF_EVENTS
 * - Supports multiple celebrants side-by-side / mini-carousel
 * - Speaks natural voice wishes using window.speechSynthesis (auto + 1st tap + speaker button)
 * - Launches lightweight CSS confetti & balloons + highlights matching family card
 * - Adds a subtle "Preview Celebration" test toggle in the bottom-left corner
 */
(function () {
  const FALLBACK_PHOTO = "assets/family-founders.jpg";
  let activeEvents = [];
  let previewMode = false;
  let previewSetIndex = 0;
  let activeSlide = 0;
  let firstTapBound = false;
  let hasAutoSpokenThisSession = false;
  let isSpeaking = false;

  const PREVIEW_PRESETS = [
    {
      label: "Birthday",
      events: [
        window.CF_EVENTS && window.CF_EVENTS[0]
          ? window.CF_EVENTS[0]
          : {
              name: "Gangoli",
              eventType: "birthday",
              date: getLocalMMDD(),
              photoUrl: FALLBACK_PHOTO,
              customMessage: "Wishing you endless joy, bright success, and wonderful memories all year long!",
              familyId: "all-together",
            },
      ],
    },
    {
      label: "Double Birthday",
      events: [
        {
          name: "Ashok",
          eventType: "birthday",
          date: "11-14",
          photoUrl: "assets/cover-kumari-ashok.jpg",
          customMessage: "Many more happy returns of the day filled with health and laughter!",
          familyId: "kumari-ashok",
        },
        {
          name: "Ramcharan",
          eventType: "birthday",
          date: "11-14",
          photoUrl: FALLBACK_PHOTO,
          customMessage: "May all your dreams come true today and always!",
          familyId: "all-together",
        },
      ],
    },
    {
      label: "Anniversary",
      events: [
        {
          name: "Radha & Balaji",
          eventType: "anniversary",
          date: "03-03",
          photoUrl: "assets/cover-radha-balaji.jpg",
          customMessage: "Celebrating another beautiful year of love, laughter, and togetherness!",
          familyId: "radha-balaji",
        },
      ],
    },
    {
      label: "Festival",
      events: [
        {
          name: "Sankranti",
          eventType: "festival",
          date: "01-15",
          photoUrl: "assets/hero-banner.jpg",
          customMessage: "May this harvest festival fill every home with happiness, health, and prosperity!",
          familyId: "all-together",
        },
      ],
    },
  ];

  function getLocalMMDD() {
    try {
      const params = new URLSearchParams(location.search);
      const td = params.get("testDate");
      if (td && /^\d{4}-\d{2}-\d{2}$/.test(td)) {
        return td.slice(5, 10);
      }
      if (td && /^\d{2}-\d{2}$/.test(td)) {
        return td;
      }
    } catch {
      // ignore
    }
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    return `${mm}-${dd}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeType(t) {
    const k = String(t || "birthday").toLowerCase();
    if (k === "anniversary" || k === "occasion") return "anniversary";
    if (k === "ceremony") return "ceremony";
    if (k === "festival") return "festival";
    return "birthday";
  }

  function eventEmoji(type) {
    if (type === "anniversary") return "💍";
    if (type === "ceremony") return "✨";
    if (type === "festival") return "🪔";
    return "🎂";
  }

  function eventBadgeLabel(type) {
    if (type === "anniversary") return "Wedding Anniversary";
    if (type === "ceremony") return "Special Ceremony";
    if (type === "festival") return "Festival Wishes";
    return "Birthday Celebration";
  }

  function eventHeadline(ev) {
    const type = normalizeType(ev.eventType);
    const name = ev.name || "Dear Family";
    if (type === "anniversary") return `Happy Anniversary, ${name}!`;
    if (type === "ceremony") return `Warm Wishes — ${name}!`;
    if (type === "festival") return `Happy ${name}!`;
    return `Happy Birthday, ${name}!`;
  }

  function buildSpokenLine(ev) {
    const type = normalizeType(ev.eventType);
    const name = ev.name || "our dear family";
    if (type === "anniversary") {
      return `Happy wedding anniversary, ${name}! Wishing you both a lifetime of love, joy, and togetherness!`;
    }
    if (type === "ceremony") {
      return `Warmest wishes and heartfelt blessings to ${name} on this special ceremony!`;
    }
    if (type === "festival") {
      return `Happy ${name}! Wishing everyone in the Chandragiri family happiness, health, and prosperity!`;
    }
    return `Wish you many more happy returns of the day, ${name}!`;
  }

  function findTodayEvents() {
    const mmdd = getLocalMMDD();
    const list = [];
    const seen = new Set();

    const addUnique = (ev) => {
      if (!ev || !ev.name) return;
      const key = `${normalizeType(ev.eventType)}::${ev.name.toLowerCase().trim()}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push({
        name: ev.name,
        eventType: normalizeType(ev.eventType),
        date: ev.date || mmdd,
        photoUrl: ev.photoUrl || FALLBACK_PHOTO,
        customMessage: ev.customMessage || "",
        familyId: ev.familyId || "",
      });
    };

    // 1. Primary editable config: js/events.js
    (window.CF_EVENTS || []).forEach((ev) => {
      if (ev && String(ev.date || "").trim() === mmdd) addUnique(ev);
    });

    // 2. Also seamlessly include matching birthdays/festivals/anniversaries from js/celebrations.js
    const cal = window.CF_CELEBRATIONS;
    if (cal) {
      const [mNum, dNum] = mmdd.split("-").map(Number);
      const yr = new Date().getFullYear();
      const matchCal = (e) =>
        e && Number(e.month) === mNum && Number(e.day) === dNum && (!e.year || Number(e.year) === yr);

      (cal.birthdays || []).filter(matchCal).forEach((b) =>
        addUnique({
          name: b.nameEn || b.nameTe,
          eventType: "birthday",
          date: mmdd,
          photoUrl: FALLBACK_PHOTO,
          customMessage: b.wishEn || "Sending love, blessings, and warmest birthday wishes from the whole family!",
        })
      );
      (cal.festivals || []).filter(matchCal).forEach((f) =>
        addUnique({
          name: f.nameEn || f.nameTe,
          eventType: "festival",
          date: mmdd,
          photoUrl: "assets/hero-banner.jpg",
          customMessage: f.wishEn || "May this joyful festival fill every home with happiness and prosperity!",
          familyId: "all-together",
        })
      );
      (cal.occasions || [])
        .filter((o) => matchCal(o) && o.kind !== "welcome")
        .forEach((o) =>
          addUnique({
            name: String(o.nameEn || o.nameTe || "").replace(/\s*Wedding Anniversary\s*$/i, "").trim(),
            eventType: "anniversary",
            date: mmdd,
            photoUrl: FALLBACK_PHOTO,
            customMessage: o.wishEn || "Celebrating love, laughter, and another wonderful year together!",
          })
        );
    }

    return list;
  }

  /* ---------------- Web Speech API Voice Wishes ---------------- */
  function pickWarmVoice() {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const preferredPatterns = [
      /en[-_]IN/i,
      /Google UK English Female/i,
      /Microsoft Aria/i,
      /Microsoft Neerja/i,
      /Microsoft Heera/i,
      /Samantha/i,
      /Karen/i,
      /Zira/i,
      /Google US English/i,
      /^en/i,
    ];
    for (const pat of preferredPatterns) {
      const match = voices.find((v) => pat.test(v.lang) || pat.test(v.name));
      if (match) return match;
    }
    return voices[0];
  }

  function updateSpeakButtons() {
    const btn = document.getElementById("heroSpeakBtn");
    if (!btn) return;
    btn.classList.toggle("is-speaking", isSpeaking);
    btn.innerHTML = isSpeaking
      ? `<span class="speak-wave" aria-hidden="true"><span></span><span></span><span></span></span> Stop Wishes`
      : `🔊 Play Wishes`;
    btn.setAttribute("aria-pressed", isSpeaking ? "true" : "false");
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    isSpeaking = false;
    updateSpeakButtons();
  }

  function speakCelebrationWishes(events, force = false) {
    if (!("speechSynthesis" in window) || !events || !events.length) return;
    if (isSpeaking && force) {
      stopSpeaking();
      return;
    }

    const sessionKey = `cf_voice_spoken_${getLocalMMDD()}`;
    if (!force) {
      if (hasAutoSpokenThisSession || sessionStorage.getItem(sessionKey) === "1") return;
    }

    const lines = events.map(buildSpokenLine).join("  ");
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(lines);
      const voice = pickWarmVoice();
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang || "en-IN";
      } else {
        utter.lang = "en-IN";
      }
      utter.rate = 0.94;
      utter.pitch = 1.04;
      utter.volume = 1.0;

      utter.onstart = () => {
        isSpeaking = true;
        hasAutoSpokenThisSession = true;
        try {
          if (!previewMode) sessionStorage.setItem(sessionKey, "1");
        } catch {
          // ignore
        }
        updateSpeakButtons();
      };
      utter.onend = () => {
        isSpeaking = false;
        updateSpeakButtons();
      };
      utter.onerror = () => {
        isSpeaking = false;
        updateSpeakButtons();
      };

      window.speechSynthesis.speak(utter);
    } catch {
      isSpeaking = false;
      updateSpeakButtons();
    }
  }

  function bindFirstInteractionSpeech() {
    if (firstTapBound) return;
    firstTapBound = true;
    const handler = (e) => {
      // Skip if user clicked the Play Wishes button itself (handled directly)
      if (e.target && e.target.closest && (e.target.closest("#heroSpeakBtn") || e.target.closest("#previewCelebrationBtn"))) {
        return;
      }
      // Wait if the welcome video overlay is still covering the screen
      if (document.body.classList.contains("intro-active")) return;
      if (activeEvents.length && !hasAutoSpokenThisSession) {
        speakCelebrationWishes(activeEvents, false);
        document.removeEventListener("click", handler);
      }
    };
    document.addEventListener("click", handler);
  }

  /* ---------------- Site-Wide Lightweight Confetti & Floating Balloons ---------------- */
  function clearFestiveSky() {
    const existing = document.getElementById("festiveSky");
    if (existing) existing.remove();
  }

  function mountFestiveSky(primaryType) {
    clearFestiveSky();
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const sky = document.createElement("div");
    sky.id = "festiveSky";
    sky.className = "festive-sky";
    sky.setAttribute("aria-hidden", "true");

    const palettes = {
      birthday: ["#E11D74", "#F59E0B", "#2563EB", "#10B981", "#D4A017", "#F43F5E"],
      anniversary: ["#9E2A47", "#D4A017", "#F9A8D4", "#F5D08A", "#BE123C"],
      ceremony: ["#D4A017", "#B45309", "#FDE68A", "#9E1B1B", "#FFF1C1"],
      festival: ["#EA580C", "#FBBF24", "#DC2626", "#F59E0B", "#16A34A"],
    };
    const colors = palettes[primaryType] || palettes.birthday;

    // 28 crisp falling confetti petals
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      const left = Math.random() * 100;
      const delay = Math.random() * 6;
      const dur = 5.5 + Math.random() * 4.5;
      const size = 7 + Math.random() * 7;
      piece.style.cssText = `
        left: ${left.toFixed(1)}%;
        width: ${size.toFixed(1)}px;
        height: ${(size * 1.45).toFixed(1)}px;
        background: ${colors[i % colors.length]};
        animation-duration: ${dur.toFixed(2)}s;
        animation-delay: -${delay.toFixed(2)}s;
      `;
      sky.appendChild(piece);
    }

    // 6 translucent floating balloons along outer edges (gentle, never blocks text!)
    const balloonSlots = [4, 12, 86, 93, 22, 76];
    for (let i = 0; i < balloonSlots.length; i++) {
      const b = document.createElement("span");
      b.className = "festive-balloon";
      const color = colors[i % colors.length];
      b.style.cssText = `
        left: ${balloonSlots[i]}%;
        background: radial-gradient(circle at 34% 28%, rgba(255,255,255,0.65), ${color} 68%);
        animation-duration: ${(12 + (i % 3) * 3.5).toFixed(1)}s;
        animation-delay: -${(i * 2.4).toFixed(1)}s;
      `;
      sky.appendChild(b);
    }

    document.body.appendChild(sky);
  }

  /* ---------------- Family Card Celebratory Highlight ---------------- */
  function clearFamilyCardHighlights() {
    document.querySelectorAll(".is-celebrating-card").forEach((el) => {
      el.classList.remove("is-celebrating-card");
      const badge = el.querySelector(".celebrating-card-badge");
      if (badge) badge.remove();
    });
  }

  function applyFamilyCardHighlights(events) {
    clearFamilyCardHighlights();
    if (!events || !events.length) return;

    const cards = document.querySelectorAll(".fam-branch-card, .fam-featured-card");
    cards.forEach((card) => {
      const openBtn = card.querySelector("[data-open-family]");
      const cardFamId = openBtn ? openBtn.getAttribute("data-open-family") : "";
      const cardText = (card.textContent || "").toLowerCase();

      const matched = events.find((ev) => {
        if (ev.familyId && cardFamId && ev.familyId === cardFamId) return true;
        const parts = String(ev.name || "")
          .toLowerCase()
          .split(/[&,/\-\s]+/)
          .filter((p) => p.length >= 4);
        return parts.some((p) => cardText.includes(p));
      });

      if (matched) {
        card.classList.add("is-celebrating-card");
        const badge = document.createElement("span");
        badge.className = "celebrating-card-badge";
        badge.textContent = `${eventEmoji(matched.eventType)} Today's Celebration!`;
        card.appendChild(badge);
      }
    });
  }

  /* ---------------- Enhance Existing Hero Banner (Non-Destructive!) ---------------- */
  function renderHeroCelebration(events) {
    const hero = document.querySelector(".hero");
    const existingPanel = document.getElementById("heroCelebrationOverlay");
    if (existingPanel) existingPanel.remove();

    if (!hero) return;
    hero.classList.remove(
      "is-celebrating",
      "is-celebrating--birthday",
      "is-celebrating--anniversary",
      "is-celebrating--ceremony",
      "is-celebrating--festival"
    );
    clearFestiveSky();
    clearFamilyCardHighlights();
    activeEvents = events || [];

    if (!activeEvents.length) {
      return; // Leave existing hero banner 100% untouched!
    }

    const primaryType = normalizeType(activeEvents[0].eventType);
    hero.classList.add("is-celebrating", `is-celebrating--${primaryType}`);

    const multi = activeEvents.length > 1;
    activeSlide = Math.min(activeSlide, activeEvents.length - 1);

    const cardsHtml = activeEvents
      .map((ev, idx) => {
        const type = normalizeType(ev.eventType);
        const photo = ev.photoUrl || FALLBACK_PHOTO;
        return `
          <div class="hc-card ${idx === activeSlide ? "is-active" : ""}" data-hc-idx="${idx}">
            <div class="hc-photo-frame">
              <img src="${escapeHtml(photo)}" alt="${escapeHtml(ev.name)}" onerror="this.src='${FALLBACK_PHOTO}'" />
            </div>
            <div class="hc-copy">
              <span class="hc-pill">${eventEmoji(type)} ${escapeHtml(eventBadgeLabel(type))}</span>
              <h2 class="hc-headline">${escapeHtml(eventHeadline(ev))}</h2>
              ${ev.customMessage ? `<p class="hc-message">${escapeHtml(ev.customMessage)}</p>` : ""}
            </div>
          </div>
        `;
      })
      .join("");

    const navHtml = multi
      ? `<div class="hc-nav" aria-label="Switch celebrant">
          <button type="button" class="hc-nav-btn" id="hcPrevBtn" aria-label="Previous celebrant">‹</button>
          <div class="hc-dots">
            ${activeEvents
              .map(
                (_, i) =>
                  `<button type="button" class="hc-dot ${i === activeSlide ? "is-active" : ""}" data-hc-dot="${i}" aria-label="Celebrant ${i + 1}"></button>`
              )
              .join("")}
          </div>
          <button type="button" class="hc-nav-btn" id="hcNextBtn" aria-label="Next celebrant">›</button>
        </div>`
      : "";

    const panel = document.createElement("div");
    panel.id = "heroCelebrationOverlay";
    panel.className = `hero-celebration-panel ${multi ? "is-multi" : ""}`;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", "Today's family celebration spotlight");
    panel.innerHTML = `
      <div class="hc-list">${cardsHtml}</div>
      <div class="hc-controls">
        ${navHtml}
        <button type="button" class="hc-speak-btn" id="heroSpeakBtn" aria-pressed="false">🔊 Play Wishes</button>
        ${
          previewMode
            ? `<button type="button" class="hc-next-preset-btn" id="hcNextPresetBtn">Next Sample →</button>`
            : ""
        }
      </div>
    `;

    // Append inside existing hero structure without replacing any original elements!
    hero.appendChild(panel);

    document.getElementById("heroSpeakBtn").addEventListener("click", () => {
      speakCelebrationWishes(activeEvents, true);
    });

    const prevBtn = document.getElementById("hcPrevBtn");
    const nextBtn = document.getElementById("hcNextBtn");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        activeSlide = (activeSlide - 1 + activeEvents.length) % activeEvents.length;
        syncCarousel();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        activeSlide = (activeSlide + 1) % activeEvents.length;
        syncCarousel();
      });
    }
    panel.querySelectorAll("[data-hc-dot]").forEach((dot) => {
      dot.addEventListener("click", () => {
        activeSlide = Number(dot.getAttribute("data-hc-dot"));
        syncCarousel();
      });
    });

    const nextPresetBtn = document.getElementById("hcNextPresetBtn");
    if (nextPresetBtn) {
      nextPresetBtn.addEventListener("click", () => {
        previewSetIndex = (previewSetIndex + 1) % PREVIEW_PRESETS.length;
        activeSlide = 0;
        const preset = PREVIEW_PRESETS[previewSetIndex];
        renderHeroCelebration(preset.events);
        updatePreviewToggleButton();
      });
    }

    mountFestiveSky(primaryType);
    applyFamilyCardHighlights(activeEvents);
    updateSpeakButtons();
  }

  function syncCarousel() {
    document.querySelectorAll(".hc-card").forEach((c) => {
      c.classList.toggle("is-active", Number(c.getAttribute("data-hc-idx")) === activeSlide);
    });
    document.querySelectorAll(".hc-dot").forEach((d) => {
      d.classList.toggle("is-active", Number(d.getAttribute("data-hc-dot")) === activeSlide);
    });
  }

  /* ---------------- Small Corner "Preview Celebration" Button ---------------- */
  function updatePreviewToggleButton() {
    const btn = document.getElementById("previewCelebrationBtn");
    if (!btn) return;
    if (previewMode) {
      const label = PREVIEW_PRESETS[previewSetIndex].label;
      btn.classList.add("is-on");
      btn.textContent = `✕ Exit Preview (${label})`;
    } else {
      btn.classList.remove("is-on");
      btn.textContent = "🎉 Preview Celebration";
    }
  }

  function mountPreviewButton() {
    if (document.getElementById("previewCelebrationBtn")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "previewCelebrationBtn";
    btn.className = "preview-celebration-btn";
    btn.textContent = "🎉 Preview Celebration";
    btn.title = "Test hero celebration banner, confetti & spoken voice wishes";
    btn.addEventListener("click", () => {
      previewMode = !previewMode;
      activeSlide = 0;
      if (previewMode) {
        const preset = PREVIEW_PRESETS[previewSetIndex];
        renderHeroCelebration(preset.events);
        // Smooth scroll up to the hero banner so user sees it right away!
        const heroEl = document.querySelector(".hero-section");
        if (heroEl) heroEl.scrollIntoView({ behavior: "smooth", block: "start" });
        // Trigger voice greeting immediately since clicking Preview is a user gesture!
        speakCelebrationWishes(preset.events, true);
      } else {
        stopSpeaking();
        renderHeroCelebration(findTodayEvents());
      }
      updatePreviewToggleButton();
    });
    document.body.appendChild(btn);
  }

  function initCelebrationMode() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }

    const todayEvents = findTodayEvents();
    mountPreviewButton();
    renderHeroCelebration(todayEvents);
    bindFirstInteractionSpeech();

    // Re-apply card highlights once Supabase finishes rendering family cards
    const grid = document.getElementById("familyGrid");
    if (grid && "MutationObserver" in window) {
      const obs = new MutationObserver(() => {
        if (activeEvents.length) applyFamilyCardHighlights(activeEvents);
      });
      obs.observe(grid, { childList: true });
    }

    // Attempt auto-speak once welcome intro clears (and immediately if no intro)
    if (todayEvents.length) {
      const tryAutoSpeak = () => {
        if (!document.body.classList.contains("intro-active")) {
          speakCelebrationWishes(todayEvents, false);
          return true;
        }
        return false;
      };
      if (!tryAutoSpeak()) {
        const bodyObs = new MutationObserver(() => {
          if (tryAutoSpeak()) bodyObs.disconnect();
        });
        bodyObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      }
    }
  }

  window.CF_CELEBRATION_MODE = {
    refresh: () => renderHeroCelebration(previewMode ? PREVIEW_PRESETS[previewSetIndex].events : findTodayEvents()),
    triggerPreview: (idx = 0) => {
      previewMode = true;
      previewSetIndex = idx % PREVIEW_PRESETS.length;
      activeSlide = 0;
      renderHeroCelebration(PREVIEW_PRESETS[previewSetIndex].events);
      updatePreviewToggleButton();
    },
    speakNow: () => speakCelebrationWishes(activeEvents, true),
    stop: stopSpeaking,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCelebrationMode);
  } else {
    initCelebrationMode();
  }
})();
