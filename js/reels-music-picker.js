/**
 * Chandragiri Family — Multi-Language Reels Music Picker
 * - GUARANTEED z-index 100000 above Reels video player & Camera <canvas>
 * - Built-in Curated Library (Telugu, Tamil, Kannada, Hindi) displays INSTANTLY on open
 *   with zero blank screen + built-in Web Audio melody playback fallback
 * - Live Search via iTunes Search API (India) with loading spinner & instant Play/Pause preview
 * - One-tap "Choose Song from Phone (MP3)" right at the top of the modal
 */
(function () {
  "use strict";

  const CURATED_SONGS = [
    // Telugu
    { name: "Birthday Celebration Beat", artist: "Chandragiri Family • Telugu", lang: "telugu", musicTrackId: "birthday", art: "🎂" },
    { name: "Shubha Muhurtham (Nadaswaram)", artist: "Telugu Wedding Special", lang: "telugu", musicTrackId: "wedding", art: "💍" },
    { name: "Sankranti Festive Folk", artist: "Telugu Festival Beats", lang: "telugu", musicTrackId: "festival", art: "🪔" },
    { name: "Sweet Family Melody", artist: "Telugu Heartfelt Tune", lang: "telugu", musicTrackId: "memories", art: "❤️" },
    { name: "Carnatic Celebration Flute", artist: "Telugu Classical", lang: "telugu", musicTrackId: "carnatic", art: "🎵" },
    // Tamil
    { name: "Kalyana Maalai Glow", artist: "Tamil Wedding Instrumental", lang: "tamil", musicTrackId: "wedding", art: "🌸" },
    { name: "Pongal Celebration Drums", artist: "Tamil Festive Beat", lang: "tamil", musicTrackId: "festival", art: "🌾" },
    { name: "Iniya Pirandhanaal", artist: "Tamil Birthday Melody", lang: "tamil", musicTrackId: "birthday", art: "🎉" },
    // Kannada
    { name: "Ugadi Habba Folk", artist: "Kannada Festive Rhythm", lang: "kannada", musicTrackId: "festival", art: "🌿" },
    { name: "Madhuve Shubha Swara", artist: "Kannada Wedding Tune", lang: "kannada", musicTrackId: "wedding", art: "💐" },
    { name: "Huttu Habbada Shubhashaya", artist: "Kannada Birthday Beat", lang: "kannada", musicTrackId: "birthday", art: "🥳" },
    // Hindi
    { name: "Shaadi Dhol Celebration", artist: "Hindi Wedding Beat", lang: "hindi", musicTrackId: "wedding", art: "🥁" },
    { name: "Diwali Lights Glow", artist: "Hindi Festival Melody", lang: "hindi", musicTrackId: "festival", art: "✨" },
    { name: "Janamdin Mubarak Beat", artist: "Hindi Birthday Party", lang: "hindi", musicTrackId: "birthday", art: "🎁" },
    { name: "Yaadein Family Acoustic", artist: "Hindi Warm Melody", lang: "hindi", musicTrackId: "memories", art: "📸" },
  ];

  const SYNTH_MELODIES = {
    birthday: [261.6, 261.6, 293.7, 261.6, 349.2, 329.6, 261.6, 261.6, 293.7, 261.6, 392.0, 349.2],
    wedding: [293.7, 329.6, 369.9, 440.0, 392.0, 369.9, 329.6, 293.7, 329.6, 369.9, 329.6, 293.7],
    festival: [261.6, 329.6, 392.0, 523.3, 440.0, 392.0, 329.6, 392.0, 349.2, 329.6, 293.7, 261.6],
    memories: [261.6, 293.7, 329.6, 392.0, 329.6, 293.7, 246.9, 261.6, 329.6, 349.2, 329.6, 261.6],
    carnatic: [261.6, 293.7, 329.6, 349.2, 392.0, 440.0, 493.9, 523.3, 440.0, 392.0, 349.2, 329.6],
  };

  const $ = (id) => document.getElementById(id);

  const state = {
    lang: "all",
    onSelect: null,
    previewAudio: null,
    previewSynthTimer: null,
    previewCtx: null,
    previewBtn: null,
    items: [],
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function stopPreview() {
    if (state.previewAudio) {
      try { state.previewAudio.pause(); } catch {}
      state.previewAudio = null;
    }
    if (state.previewSynthTimer) {
      clearInterval(state.previewSynthTimer);
      state.previewSynthTimer = null;
    }
    if (state.previewBtn) {
      state.previewBtn.textContent = "▶";
      state.previewBtn = null;
    }
  }

  function startSynthPreview(trackId, btn) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!state.previewCtx) state.previewCtx = new AC();
    if (state.previewCtx.state === "suspended") state.previewCtx.resume().catch(() => {});
    const notes = SYNTH_MELODIES[trackId] || SYNTH_MELODIES.festival;
    let i = 0;
    const playOne = () => {
      try {
        const osc = state.previewCtx.createOscillator();
        const g = state.previewCtx.createGain();
        osc.type = "triangle";
        osc.frequency.value = notes[i % notes.length];
        i++;
        const now = state.previewCtx.currentTime;
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.15, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(g);
        g.connect(state.previewCtx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
      } catch {}
    };
    playOne();
    state.previewSynthTimer = setInterval(playOne, 340);
    state.previewBtn = btn;
    if (btn) btn.textContent = "⏸";
  }

  function curatedForLang() {
    return state.lang === "all" ? CURATED_SONGS : CURATED_SONGS.filter((s) => s.lang === state.lang);
  }

  function renderSongsList(list) {
    const box = $("rmpResults");
    if (!box) return;
    state.items = list;
    box.innerHTML = list.map((t, idx) => `
      <div class="rmp-song-row" data-rmp-row="${idx}">
        ${t.artwork
          ? `<img src="${esc(t.artwork)}" alt="" class="rmp-art" />`
          : `<div class="rmp-art" style="display:grid;place-items:center;background:#fef3c7;font-size:1.3rem;">${t.art || "🎵"}</div>`}
        <div class="rmp-song-info">
          <strong>${esc(t.name)}</strong>
          <small>${esc(t.artist)}</small>
        </div>
        <button type="button" class="rmp-play-btn" data-rmp-play="${idx}" aria-label="Preview">▶</button>
        <button type="button" class="rmp-use-btn" data-rmp-use="${idx}">Use Song</button>
      </div>
    `).join("");
  }

  async function searchSongs(rawQuery) {
    const status = $("rmpStatus");
    if (!status) return;
    stopPreview();

    const curated = curatedForLang();
    const q = String(rawQuery || "").trim();
    const qLower = q.toLowerCase();
    const matchedCurated = q
      ? curated.filter((s) => `${s.name} ${s.artist} ${s.lang}`.toLowerCase().includes(qLower))
      : curated;

    // Immediately show curated songs so the user NEVER sees an empty list!
    renderSongsList(matchedCurated.length ? matchedCurated : curated);

    const langSuffix = state.lang === "all" ? "telugu" : state.lang;
    const term = `${q || "celebration hits"} ${langSuffix}`.trim();
    status.innerHTML = `<span class="rmp-spinner"></span>Searching live ${state.lang === "all" ? "Indian" : state.lang} songs…`;

    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=IN&media=music&entity=song&limit=25`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const online = (Array.isArray(data.results) ? data.results : [])
        .filter((t) => Boolean(t.previewUrl))
        .map((t) => ({
          name: t.trackName || "Song",
          artist: t.artistName || "Artist",
          audioUrl: t.previewUrl,
          artwork: (t.artworkUrl60 || "").replace("60x60", "100x100"),
          trimStart: 0,
          trimEnd: 30,
        }));

      if (online.length) {
        renderSongsList([...online, ...matchedCurated]);
        status.textContent = `Showing ${online.length} live songs + ${matchedCurated.length} instant built-in tracks!`;
      } else {
        status.textContent = "Showing built-in family tracks — tap MP3 above to pick any song from your phone!";
      }
    } catch {
      status.textContent = "Showing instant built-in songs (live search offline) — or tap Choose Song from Phone (MP3)!";
    }
  }

  function open(onSelect) {
    state.onSelect = onSelect;
    stopPreview();
    const modal = $("rmpModal");
    if (modal) modal.hidden = false;
    // Always display curated list instantly + refresh live search
    searchSongs($("rmpSearchInput")?.value || "");
  }

  function close() {
    stopPreview();
    const modal = $("rmpModal");
    if (modal) modal.hidden = true;
  }

  function bindEvents() {
    $("rmpCloseBtn")?.addEventListener("click", close);
    $("rmpBackdrop")?.addEventListener("click", close);

    document.querySelectorAll("[data-rmp-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const isSearch = btn.dataset.rmpTab === "search";
        document.querySelectorAll("[data-rmp-tab]").forEach((b) => b.classList.toggle("active", b === btn));
        $("rmpPaneSearch").hidden = !isSearch;
        $("rmpPaneDevice").hidden = isSearch;
        stopPreview();
      });
    });

    $("rmpLangRow")?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-rmp-lang]");
      if (!chip) return;
      state.lang = chip.dataset.rmpLang;
      document.querySelectorAll("[data-rmp-lang]").forEach((b) => b.classList.toggle("active", b === chip));
      searchSongs($("rmpSearchInput")?.value || "");
    });

    $("rmpSearchForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      searchSongs($("rmpSearchInput")?.value || "");
    });

    $("rmpResults")?.addEventListener("click", (e) => {
      const useBtn = e.target.closest("[data-rmp-use]");
      if (useBtn) {
        const t = state.items[Number(useBtn.dataset.rmpUse)];
        if (!t) return;
        const picked = {
          name: t.name,
          artist: t.artist,
          audioUrl: t.audioUrl || "",
          musicTrackId: t.musicTrackId || "festival",
          trimStart: Number(t.trimStart) || 0,
          trimEnd: Number(t.trimEnd) || 30,
        };
        const cb = state.onSelect;
        close();
        if (typeof cb === "function") cb(picked);
        return;
      }

      // Tapping either the ▶ button OR anywhere on the song row toggles instant preview!
      const playTrigger = e.target.closest("[data-rmp-play], [data-rmp-row]");
      if (!playTrigger) return;
      const idx = Number(playTrigger.dataset.rmpPlay ?? playTrigger.dataset.rmpRow);
      const t = state.items[idx];
      const btn = document.querySelector(`[data-rmp-play="${idx}"]`);
      if (!t || !btn) return;
      if (state.previewBtn === btn && (state.previewAudio || state.previewSynthTimer)) {
        stopPreview();
        return;
      }
      stopPreview();
      if (t.audioUrl) {
        const a = new Audio(t.audioUrl);
        a.play().catch(() => startSynthPreview(t.musicTrackId, btn));
        a.onended = stopPreview;
        state.previewAudio = a;
        state.previewBtn = btn;
        btn.textContent = "⏸";
      } else {
        startSynthPreview(t.musicTrackId, btn);
      }
    });

    $("rmpDeviceInput")?.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const picked = {
        name: f.name.replace(/\.(mp3|m4a|wav|aac|ogg)$/i, ""),
        artist: "My Device",
        audioUrl: URL.createObjectURL(f),
        trimStart: 0,
        trimEnd: 0,
      };
      e.target.value = "";
      const cb = state.onSelect;
      close();
      if (typeof cb === "function") cb(picked);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindEvents);
  else bindEvents();

  window.CF_REELS_MUSIC_PICKER = { open, close, stopPreview };
})();
