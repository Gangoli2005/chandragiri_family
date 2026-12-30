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

  // Background Instrumental Synth — plays EXACTLY 10 seconds per event type, then stops!
  const MUSIC_VOL = 0.27; // Soft background volume (~27%)
  const DUCK_VOL = 0.09; // Gently fades down while voice greeting speaks
  const MAX_MUSIC_SEC = 10.0; // Strictly stops after 10 seconds!
  let audioCtx = null;
  let masterGain = null;
  let musicStopTimer = null;
  let isMusicPlaying = false;
  let musicPausedByUser = false;

  const NOTE_HZ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08, B3: 246.94,
    C4: 261.63, Db4: 277.18, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33,
  };

  // 4 distinct 10-second celebration melodies (one unique tune per event type!)
  const EVENT_MELODIES = {
    birthday: {
      voice: "triangle",
      beatSec: 0.44,
      notes: [
        ["C4", 0.72], ["C4", 0.28], ["D4", 1], ["C4", 1], ["F4", 1], ["E4", 2],
        ["C4", 0.72], ["C4", 0.28], ["D4", 1], ["C4", 1], ["G4", 1], ["F4", 2],
        ["C4", 0.72], ["C4", 0.28], ["C5", 1], ["A4", 1], ["F4", 1], ["E4", 1], ["D4", 2],
      ],
      drone: ["F3", "C4"],
    },
    anniversary: {
      voice: "sine",
      beatSec: 0.58,
      notes: [
        ["E4", 1.2], ["G4", 0.8], ["A4", 1.6], ["G4", 0.8], ["E4", 1.2], ["D4", 1.6],
        ["C4", 1.2], ["E4", 0.8], ["G4", 2.0],
        ["A4", 1.2], ["C5", 0.8], ["B4", 1.4], ["G4", 2.2],
      ],
      drone: ["C3", "E3", "G3"],
    },
    festival: {
      voice: "triangle",
      beatSec: 0.36,
      notes: [
        ["G4", 0.5], ["A4", 0.5], ["C5", 1], ["A4", 0.5], ["G4", 0.5], ["E4", 1],
        ["G4", 0.5], ["E4", 0.5], ["D4", 1], ["C4", 1], ["D4", 1],
        ["E4", 0.5], ["G4", 0.5], ["A4", 1], ["C5", 1], ["D5", 1],
        ["C5", 0.5], ["A4", 0.5], ["G4", 1], ["C5", 2],
      ],
      drone: ["C3", "G3"],
      pulse: true,
    },
    ceremony: {
      voice: "sawtooth",
      beatSec: 0.44,
      notes: [
        ["C4", 0.75], ["Db4", 0.75], ["E4", 1.2], ["F4", 0.8], ["G4", 1.5],
        ["Ab4", 0.75], ["G4", 0.75], ["F4", 0.75], ["E4", 1.5],
        ["E4", 0.75], ["F4", 0.75], ["G4", 0.75], ["B4", 1.2], ["C5", 2.2],
      ],
      drone: ["C3", "G3"],
    },
  };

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
    {
      label: "Ceremony",
      events: [
        {
          name: "Chandragiri Family Special Day",
          eventType: "ceremony",
          date: "12-30",
          photoUrl: FALLBACK_PHOTO,
          customMessage: "Honoring our beloved family bond with blessings, gratitude, and warm togetherness!",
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

  /* ---------------- Soft Music-Box Instrumental Melody (Web Audio API) ---------------- */
  function ensureAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 2600;
      masterGain = audioCtx.createGain();
      masterGain.gain.value = isSpeaking ? DUCK_VOL : MUSIC_VOL;
      filter.connect(masterGain);
      masterGain.connect(audioCtx.destination);
      audioCtx._cfBus = filter;
    }
    return audioCtx;
  }

  let musicStartAt = 0;

  function setMusicDucking(ducked) {
    if (!audioCtx || !masterGain || !isMusicPlaying) return;
    try {
      const now = audioCtx.currentTime;
      if (musicStartAt && now >= musicStartAt + MAX_MUSIC_SEC - 1.05) return;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(ducked ? DUCK_VOL : MUSIC_VOL, now + 0.35);
      if (musicStartAt) {
        const hardEnd = musicStartAt + MAX_MUSIC_SEC;
        masterGain.gain.setValueAtTime(ducked ? DUCK_VOL : MUSIC_VOL, Math.max(now + 0.36, hardEnd - 1.0));
        masterGain.gain.linearRampToValueAtTime(0.0001, hardEnd);
      }
    } catch {
      // ignore
    }
  }

  function playEventNote(ctx, type, freq, startTime, durationSec, velocity) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(velocity, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.16, durationSec * 1.1));

    const osc1 = ctx.createOscillator();
    osc1.type = type || "triangle";
    osc1.frequency.setValueAtTime(freq, startTime);
    osc1.connect(env);

    if (type !== "sine") {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      g2.gain.value = 0.14;
      osc2.connect(g2);
      g2.connect(env);
      osc2.start(startTime);
      osc2.stop(startTime + durationSec * 1.18);
    }

    env.connect(ctx._cfBus);
    osc1.start(startTime);
    osc1.stop(startTime + durationSec * 1.18);
  }

  function playTenSecondMelody() {
    if (!isMusicPlaying || !audioCtx || audioCtx.state !== "running") return;
    const primaryType = activeEvents.length ? normalizeType(activeEvents[0].eventType) : "birthday";
    const song = EVENT_MELODIES[primaryType] || EVENT_MELODIES.birthday;
    const b = song.beatSec;
    const t0 = audioCtx.currentTime + 0.05;
    musicStartAt = t0;
    const hardEnd = t0 + MAX_MUSIC_SEC;

    // Schedule melody strictly capped at 10 seconds!
    let cur = 0;
    while (cur * b < MAX_MUSIC_SEC - 0.15) {
      let progressed = false;
      for (const [note, beats] of song.notes) {
        const nt = t0 + cur * b;
        if (nt >= hardEnd - 0.12) break;
        const dur = Math.min(beats * b, hardEnd - nt);
        const freq = NOTE_HZ[note];
        if (freq && dur > 0.08) {
          playEventNote(audioCtx, song.voice, freq, nt, dur, song.voice === "sawtooth" ? 0.15 : 0.34);
        }
        if (song.pulse && cur % 1 < 0.05) {
          playEventNote(audioCtx, "sine", Math.floor(cur) % 2 === 0 ? 112 : 148, nt, 0.12, 0.18);
        }
        cur += beats;
        progressed = true;
      }
      if (!progressed) break;
    }

    // Soft warm accompaniment drone for the 10-second duration
    (song.drone || []).forEach((dn) => {
      const freq = NOTE_HZ[dn];
      if (freq) playEventNote(audioCtx, "sine", freq, t0, MAX_MUSIC_SEC, 0.075);
    });

    // Smooth 1-second fade-out ending cleanly at 10.0s!
    try {
      const targetVol = isSpeaking ? DUCK_VOL : MUSIC_VOL;
      masterGain.gain.cancelScheduledValues(t0);
      masterGain.gain.setValueAtTime(targetVol, t0);
      masterGain.gain.setValueAtTime(targetVol, hardEnd - 1.0);
      masterGain.gain.linearRampToValueAtTime(0.0001, hardEnd);
    } catch {
      // ignore
    }

    // Hard stop after 10 seconds (NO endless looping!)
    if (musicStopTimer) clearTimeout(musicStopTimer);
    musicStopTimer = setTimeout(() => {
      isMusicPlaying = false;
      updateSpeakButtons();
    }, MAX_MUSIC_SEC * 1000 + 120);
  }

  function startBackgroundMusic(userInitiated = false) {
    if (!activeEvents.length) return;
    if (musicPausedByUser && !userInitiated) return;
    if (userInitiated) musicPausedByUser = false;

    const ctx = ensureAudioContext();
    if (!ctx) return;

    const begin = () => {
      if (musicStopTimer) {
        clearTimeout(musicStopTimer);
        musicStopTimer = null;
      }
      isMusicPlaying = true;
      setMusicDucking(isSpeaking);
      playTenSecondMelody();
      updateSpeakButtons();
    };

    if (ctx.state === "suspended") {
      ctx.resume().then(begin).catch(() => {
        isMusicPlaying = false;
        updateSpeakButtons();
      });
    } else {
      begin();
    }
  }

  function stopBackgroundMusic(byUser = false) {
    isMusicPlaying = false;
    if (byUser) musicPausedByUser = true;
    if (musicStopTimer) {
      clearTimeout(musicStopTimer);
      musicStopTimer = null;
    }
    if (audioCtx && masterGain) {
      try {
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
        masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      } catch {}
    }
    updateSpeakButtons();
  }

  function updateSpeakButtons() {
    const btn = document.getElementById("heroSpeakBtn");
    if (btn) {
      const active = isSpeaking || isMusicPlaying;
      btn.classList.toggle("is-speaking", active);
      btn.innerHTML = active
        ? `<span class="speak-wave" aria-hidden="true"><span></span><span></span><span></span></span> ${
            isSpeaking ? "Stop Wishes &amp; Music" : "Replay Wishes"
          }`
        : `🔊 Play Wishes / Music`;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    }

    const musicBtn = document.getElementById("heroMusicBtn");
    if (musicBtn) {
      musicBtn.classList.toggle("is-muted", !isMusicPlaying);
      musicBtn.innerHTML = isMusicPlaying ? `🎵 Pause Music` : `🎵 Play Music`;
      musicBtn.setAttribute("aria-pressed", isMusicPlaying ? "true" : "false");
    }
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
    setMusicDucking(false);
    updateSpeakButtons();
  }

  function stopAllAudio(byUser = false) {
    stopSpeaking();
    stopBackgroundMusic(byUser);
  }

  function speakCelebrationWishes(events, force = false) {
    if (!events || !events.length) return;

    // If user clicks Play Wishes while voice is speaking, stop both voice & music cleanly
    if (isSpeaking && force) {
      stopAllAudio(true);
      return;
    }

    // Start soft instrumental birthday melody alongside the wishes!
    startBackgroundMusic(force);

    if (!("speechSynthesis" in window)) return;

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
        setMusicDucking(true); // Fade music softly down while voice speaks!
        try {
          if (!previewMode) sessionStorage.setItem(sessionKey, "1");
        } catch {
          // ignore
        }
        updateSpeakButtons();
      };
      utter.onend = () => {
        isSpeaking = false;
        setMusicDucking(false); // Gently bring music back up to 27%!
        updateSpeakButtons();
      };
      utter.onerror = () => {
        isSpeaking = false;
        setMusicDucking(false);
        updateSpeakButtons();
      };

      window.speechSynthesis.speak(utter);
    } catch {
      isSpeaking = false;
      setMusicDucking(false);
      updateSpeakButtons();
    }
  }

  function bindFirstInteractionSpeech() {
    if (firstTapBound) return;
    firstTapBound = true;
    const handler = (e) => {
      // Skip if user clicked the audio control buttons directly (handled by their own handlers)
      if (
        e.target &&
        e.target.closest &&
        (e.target.closest("#heroSpeakBtn") ||
          e.target.closest("#heroMusicBtn") ||
          e.target.closest("#previewCelebrationBtn"))
      ) {
        return;
      }
      if (activeEvents.length) {
        if (!musicPausedByUser) startBackgroundMusic(false);
        if (!hasAutoSpokenThisSession) {
          speakCelebrationWishes(activeEvents, false);
        }
        document.removeEventListener("click", handler);
      }
    };
    document.addEventListener("click", handler);
  }

  /* ---------------- 4 Distinct Event-Matched Celebration Animations ---------------- */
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
    sky.className = `festive-sky festive-sky--${primaryType}`;
    sky.setAttribute("aria-hidden", "true");

    if (primaryType === "anniversary") {
      // Romantic Anniversary: floating rose petals & golden hearts!
      const hearts = ["❤️", "💖", "💗", "🌹", "💕"];
      for (let i = 0; i < 20; i++) {
        const el = document.createElement("span");
        el.className = "confetti-piece";
        el.textContent = hearts[i % hearts.length];
        el.style.cssText = `
          left: ${(Math.random() * 98).toFixed(1)}%;
          font-size: ${(16 + (i % 4) * 5)}px;
          background: transparent;
          animation-duration: ${(6 + Math.random() * 4.5).toFixed(2)}s;
          animation-delay: -${(Math.random() * 6).toFixed(2)}s;
        `;
        sky.appendChild(el);
      }
    } else if (primaryType === "festival") {
      // Joyful Festival: marigold petals, diyas & glowing sparkles!
      const icons = ["🪔", "🌼", "✨", "🌺", "⭐"];
      for (let i = 0; i < 22; i++) {
        const el = document.createElement("span");
        el.className = "confetti-piece";
        el.textContent = icons[i % icons.length];
        el.style.cssText = `
          left: ${(Math.random() * 98).toFixed(1)}%;
          font-size: ${(16 + (i % 3) * 6)}px;
          background: transparent;
          animation-duration: ${(6 + Math.random() * 4).toFixed(2)}s;
          animation-delay: -${(Math.random() * 5.5).toFixed(2)}s;
        `;
        sky.appendChild(el);
      }
    } else if (primaryType === "ceremony") {
      // Auspicious Ceremony: shimmering golden stars & warm ivory petals!
      const icons = ["✨", "🌟", "💐", "✨", "🤍"];
      for (let i = 0; i < 22; i++) {
        const el = document.createElement("span");
        el.className = "confetti-piece";
        el.textContent = icons[i % icons.length];
        el.style.cssText = `
          left: ${(Math.random() * 98).toFixed(1)}%;
          font-size: ${(15 + (i % 3) * 5)}px;
          background: transparent;
          animation-duration: ${(6.5 + Math.random() * 4).toFixed(2)}s;
          animation-delay: -${(Math.random() * 6).toFixed(2)}s;
        `;
        sky.appendChild(el);
      }
    } else {
      // Birthday: colorful confetti & rising translucent balloons!
      const colors = ["#E11D74", "#F59E0B", "#2563EB", "#10B981", "#D4A017", "#F43F5E"];
      for (let i = 0; i < 28; i++) {
        const piece = document.createElement("span");
        piece.className = "confetti-piece";
        const size = 7 + Math.random() * 7;
        piece.style.cssText = `
          left: ${(Math.random() * 100).toFixed(1)}%;
          width: ${size.toFixed(1)}px;
          height: ${(size * 1.45).toFixed(1)}px;
          background: ${colors[i % colors.length]};
          animation-duration: ${(5.5 + Math.random() * 4.5).toFixed(2)}s;
          animation-delay: -${(Math.random() * 6).toFixed(2)}s;
        `;
        sky.appendChild(piece);
      }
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
  function resolveEventPhoto(ev) {
    const base = ev && ev.photoUrl ? ev.photoUrl : FALLBACK_PHOTO;
    if (!window.CF_MEMBER_PHOTOS || !ev) return base;
    const type = normalizeType(ev.eventType);
    if (type === "birthday" || type === "anniversary") {
      if (type === "anniversary" && ev.familyId && ev.familyId !== "all-together") {
        const directCouple = window.CF_MEMBER_PHOTOS.getPhoto(`couple-${ev.familyId}`, "");
        if (directCouple) return directCouple;
      }
      return window.CF_MEMBER_PHOTOS.getByNameHint(ev.name, base, type);
    }
    return base;
  }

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
        const photo = resolveEventPhoto(ev);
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
        <button type="button" class="hc-speak-btn" id="heroSpeakBtn" aria-pressed="false">🔊 Play Wishes / Music</button>
        <button type="button" class="hc-music-btn" id="heroMusicBtn" aria-pressed="false">🎵 Play Music</button>
        <button type="button" class="hc-wish-btn" id="heroSendWishBtn">💬 Send Wish</button>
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
    document.getElementById("heroMusicBtn").addEventListener("click", () => {
      if (isMusicPlaying) {
        stopBackgroundMusic(true);
      } else {
        startBackgroundMusic(true);
      }
    });
    const heroWishBtn = document.getElementById("heroSendWishBtn");
    if (heroWishBtn) {
      heroWishBtn.addEventListener("click", () => {
        const ev = activeEvents[activeSlide] || activeEvents[0];
        if (!ev) return;
        if (window.CF_WISH_SENDER) {
          window.CF_WISH_SENDER.open({
            memberId: ev.name,
            name: ev.name,
            type: normalizeType(ev.eventType),
            message: ev.customMessage ? `${eventHeadline(ev)}\n${ev.customMessage}\n\n— చంద్రగిరి కుటుంబం (Chandragiri Family)` : "",
            useCustomOnly: Boolean(ev.customMessage),
          });
        } else {
          window.location.href = "cards.html";
        }
      });
    }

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
        stopAllAudio(false);
        renderHeroCelebration(preset.events);
        updatePreviewToggleButton();
        speakCelebrationWishes(preset.events, true);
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
        stopAllAudio(false);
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

    // Re-render celebration banner photo when cloud portraits finish syncing!
    if (window.CF_MEMBER_PHOTOS && window.CF_MEMBER_PHOTOS.onChange) {
      window.CF_MEMBER_PHOTOS.onChange(() => {
        if (activeEvents.length) {
          renderHeroCelebration(previewMode ? PREVIEW_PRESETS[previewSetIndex].events : activeEvents);
        }
      });
    }

    // Start spoken celebration wishes IMMEDIATELY on page open!
    // (If browser blocks unmuted autoplay, first tap/click anywhere triggers it right away.)
    if (todayEvents.length) {
      speakCelebrationWishes(todayEvents, false);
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
    stop: () => stopAllAudio(true),
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCelebrationMode);
  } else {
    initCelebrationMode();
  }
})();
