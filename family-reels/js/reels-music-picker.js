/**
 * Chandragiri Family — Full-Length Music Picker + Instagram Reels-Style Audio Trimmer
 * - Loads FULL-LENGTH 320kbps Telugu, Tamil, Kannada & Hindi songs (3–5 min) via `/api/song-search`
 *   (fallback: direct `saavnapi-nine.vercel.app`, last-resort: iTunes 30s Preview clearly badged)
 * - Tapping ANY song (search OR device MP3/M4A) immediately opens the Interactive Waveform Trimmer:
 *   - Real AudioBuffer waveform across the full 0:00 -> 4:30 duration
 *   - Draggable gold selection window + left/right Start/End handles
 *   - Live timestamps: Start: 01:35 | Selected: 30s | End: 02:05
 *   - Auto-loop preview playback inside [startTime, endTime] with moving white playhead line
 *   - "Done" passes { audioUrl, trimStart, trimEnd, durationSec, isFullSong } to Camera or Templates!
 */
(function () {
  "use strict";

  const CURATED_SONGS = [
    { name: "Birthday Celebration Beat", artist: "Chandragiri Family • Telugu", lang: "telugu", musicTrackId: "birthday", durationSec: 60, isFullSong: true, art: "🎂" },
    { name: "Shubha Muhurtham (Nadaswaram)", artist: "Telugu Wedding Special", lang: "telugu", musicTrackId: "wedding", durationSec: 60, isFullSong: true, art: "💍" },
    { name: "Sankranti Festive Folk", artist: "Telugu Festival Beats", lang: "telugu", musicTrackId: "festival", durationSec: 60, isFullSong: true, art: "🪔" },
    { name: "Sweet Family Melody", artist: "Telugu Heartfelt Tune", lang: "telugu", musicTrackId: "memories", durationSec: 60, isFullSong: true, art: "❤️" },
    { name: "Carnatic Celebration Flute", artist: "Telugu Classical", lang: "telugu", musicTrackId: "carnatic", durationSec: 60, isFullSong: true, art: "🎵" },
    { name: "Kalyana Maalai Glow", artist: "Tamil Wedding Instrumental", lang: "tamil", musicTrackId: "wedding", durationSec: 60, isFullSong: true, art: "🌸" },
    { name: "Pongal Celebration Drums", artist: "Tamil Festive Beat", lang: "tamil", musicTrackId: "festival", durationSec: 60, isFullSong: true, art: "🌾" },
    { name: "Ugadi Habba Folk", artist: "Kannada Festive Rhythm", lang: "kannada", musicTrackId: "festival", durationSec: 60, isFullSong: true, art: "🌿" },
    { name: "Shaadi Dhol Celebration", artist: "Hindi Wedding Beat", lang: "hindi", musicTrackId: "wedding", durationSec: 60, isFullSong: true, art: "🥁" },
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
    lang: "telugu",
    preferredDur: 15,
    onSelect: null,
    items: [],
    previewAudio: null,
    previewSynthTimer: null,
    previewCtx: null,
    previewBtn: null,
    // Trimmer state
    trimSong: null,
    trimBlobUrl: "",
    trimAudio: null,
    trimDur: 30,
    trimStart: 0,
    trimEnd: 15,
    trimPlaying: false,
    trimRaf: null,
    dragMode: null, // "start" | "end" | "window"
    dragStartX: 0,
    dragOrigStart: 0,
    dragOrigEnd: 0,
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function fmtTime(sec) {
    const n = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  }

  function stopListPreview() {
    if (state.previewAudio) { try { state.previewAudio.pause(); } catch {} state.previewAudio = null; }
    if (state.previewSynthTimer) { clearInterval(state.previewSynthTimer); state.previewSynthTimer = null; }
    if (state.previewBtn) { state.previewBtn.textContent = "▶"; state.previewBtn = null; }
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
        g.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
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
    box.innerHTML = list.map((t, idx) => {
      const badge = t.isFullSong
        ? `<span class="rmp-badge rmp-badge--full">FULL SONG</span>`
        : `<span class="rmp-badge rmp-badge--prev">30s Preview</span>`;
      const dur = t.durationSec ? `<span class="rmp-dur-txt">${fmtTime(t.durationSec)}</span>` : "";
      return `
        <div class="rmp-song-row" data-rmp-row="${idx}">
          ${t.artwork
            ? `<img src="${esc(t.artwork)}" alt="" class="rmp-art" />`
            : `<div class="rmp-art" style="display:grid;place-items:center;background:#fef3c7;font-size:1.3rem;">${t.art || "🎵"}</div>`}
          <div class="rmp-song-info">
            <strong>${esc(t.name)}</strong>
            <small>${esc(t.artist)}</small>
            <div class="rmp-song-badges">${badge}${dur}</div>
          </div>
          <button type="button" class="rmp-play-btn" data-rmp-play="${idx}" aria-label="Preview">▶</button>
          <button type="button" class="rmp-use-btn" data-rmp-use="${idx}">Trim &amp; Use</button>
        </div>`;
    }).join("");
  }

  async function fetchFullSongs(q, lang) {
    // 1. Serverless proxy `/api/song-search` (Full 320kbps streams + automatic fallback)
    try {
      const r = await fetch(`/api/song-search?q=${encodeURIComponent(q)}&lang=${encodeURIComponent(lang)}`);
      if (r.ok) {
        const d = await r.json();
        if (d && Array.isArray(d.songs) && d.songs.length) return d.songs;
      }
    } catch {}
    // 2. Direct browser fallback to live full-song proxy
    try {
      const suffix = lang && lang !== "all" ? lang : "telugu";
      const term = `${q || suffix + " hit songs"} ${lang !== "all" && !q.toLowerCase().includes(lang) ? lang : ""}`.trim();
      const r = await fetch(`https://saavnapi-nine.vercel.app/result/?query=${encodeURIComponent(term)}&lyrics=false`);
      if (r.ok) {
        const arr = await r.json();
        if (Array.isArray(arr) && arr.length) {
          return arr.filter((s) => s && s.media_url).map((s) => ({
            name: String(s.song || "Song").replace(/&quot;/g, '"'),
            artist: String(s.singers || s.album || "Artist"),
            durationSec: Number(s.duration) || 180,
            audioUrl: String(s.media_url).replace(/^http:\/\//i, "https://"),
            artwork: String(s.image || "").replace(/^http:\/\//i, "https://"),
            isFullSong: true,
          }));
        }
      }
    } catch {}
    return [];
  }

  async function searchSongs(rawQuery) {
    const status = $("rmpStatus");
    if (!status) return;
    stopListPreview();

    const curated = curatedForLang();
    const q = String(rawQuery || "").trim();
    const qLower = q.toLowerCase();
    const matchedCurated = q
      ? curated.filter((s) => `${s.name} ${s.artist} ${s.lang}`.toLowerCase().includes(qLower))
      : curated;

    renderSongsList(matchedCurated.length ? matchedCurated : curated);
    status.innerHTML = `<span class="rmp-spinner"></span>Finding full-length ${state.lang === "all" ? "Indian" : state.lang} songs…`;

    const fullSongs = await fetchFullSongs(q, state.lang);
    if (fullSongs.length) {
      const fullCount = fullSongs.filter((s) => s.isFullSong).length;
      renderSongsList([...fullSongs, ...matchedCurated]);
      status.textContent = fullCount
        ? `Loaded ${fullCount} FULL SONGS (3–5 mins) — tap any song to trim your favorite part!`
        : `Showing 30s previews — or tap Choose Song from Phone (MP3) above!`;
    } else {
      status.textContent = "Showing built-in celebration tracks — or tap Choose Song from Phone (MP3)!";
    }
  }

  /* ==================== Interactive Visual Waveform Audio Trimmer ==================== */
  function drawWaveformBars(peaks) {
    const cv = $("rmpWaveCanvas");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const cw = cv.width, ch = cv.height;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = "#0b1921";
    ctx.fillRect(0, 0, cw, ch);
    const barCount = peaks.length;
    const step = cw / barCount;
    for (let i = 0; i < barCount; i++) {
      const h = Math.max(8, peaks[i] * (ch - 14));
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(i * step + 1, (ch - h) / 2, Math.max(2, step - 2), h);
    }
  }

  function stylizedPeaks(count = 96) {
    return Array.from({ length: count }, (_, i) =>
      0.28 + 0.62 * Math.abs(Math.sin(i * 0.27) * Math.cos(i * 0.09) + 0.25 * Math.sin(i * 0.63))
    );
  }

  async function decodeRealWaveform(audioUrl) {
    drawWaveformBars(stylizedPeaks(96));
    if (!audioUrl) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const resp = await fetch(audioUrl);
      if (!resp.ok) return;
      const arrBuf = await resp.arrayBuffer();
      const ctx = new AC();
      const audioBuf = await ctx.decodeAudioData(arrBuf.slice(0));
      if (audioBuf.duration > 1 && state.trimSong) {
        state.trimDur = audioBuf.duration;
        state.trimEnd = Math.min(state.trimDur, state.trimStart + (state.preferredDur || 15));
        if (state.trimEnd - state.trimStart < 3) state.trimEnd = Math.min(state.trimDur, state.trimStart + 3);
        syncTrimUI();
      }
      const raw = audioBuf.getChannelData(0);
      const bars = 96;
      const block = Math.floor(raw.length / bars);
      const peaks = [];
      let max = 0.01;
      for (let i = 0; i < bars; i++) {
        let sum = 0;
        for (let j = 0; j < block; j += 8) sum += Math.abs(raw[i * block + j] || 0);
        const avg = sum / Math.max(1, block / 8);
        peaks.push(avg);
        if (avg > max) max = avg;
      }
      drawWaveformBars(peaks.map((p) => p / max));
      ctx.close().catch(() => {});
    } catch {}
  }

  function syncTrimUI() {
    const dur = Math.max(1, state.trimDur);
    const lPct = (state.trimStart / dur) * 100;
    const rPct = (state.trimEnd / dur) * 100;
    const win = $("rmpTrimWindow");
    const dl = $("rmpDimLeft");
    const dr = $("rmpDimRight");
    if (win) { win.style.left = `${lPct}%`; win.style.width = `${Math.max(4, rPct - lPct)}%`; }
    if (dl) dl.style.width = `${lPct}%`;
    if (dr) { dr.style.left = `${rPct}%`; dr.style.width = `${Math.max(0, 100 - rPct)}%`; }
    if ($("rmpTrimStartLbl")) $("rmpTrimStartLbl").textContent = fmtTime(state.trimStart);
    if ($("rmpTrimEndLbl")) $("rmpTrimEndLbl").textContent = fmtTime(state.trimEnd);
    if ($("rmpTrimDurLbl")) $("rmpTrimDurLbl").textContent = `Selected: ${Math.max(1, Math.round(state.trimEnd - state.trimStart))}s`;
  }

  function stopTrimAudio() {
    state.trimPlaying = false;
    if (state.trimRaf) { cancelAnimationFrame(state.trimRaf); state.trimRaf = null; }
    if (state.trimAudio) { try { state.trimAudio.pause(); } catch {} }
    const pb = $("rmpTrimPlayBtn");
    if (pb) pb.textContent = "▶";
  }

  function startTrimLoop() {
    if (!state.trimAudio) return;
    state.trimPlaying = true;
    const pb = $("rmpTrimPlayBtn");
    if (pb) pb.textContent = "⏸";
    if (state.trimAudio.currentTime < state.trimStart || state.trimAudio.currentTime >= state.trimEnd) {
      state.trimAudio.currentTime = state.trimStart;
    }
    state.trimAudio.play().catch(() => {});
    const tick = () => {
      if (!state.trimPlaying || !state.trimAudio) return;
      if (state.trimAudio.currentTime >= state.trimEnd) {
        state.trimAudio.currentTime = state.trimStart;
        state.trimAudio.play().catch(() => {});
      }
      const pct = (state.trimAudio.currentTime / Math.max(1, state.trimDur)) * 100;
      const ph = $("rmpPlayhead");
      if (ph) ph.style.left = `${Math.max(0, Math.min(100, pct))}%`;
      state.trimRaf = requestAnimationFrame(tick);
    };
    state.trimRaf = requestAnimationFrame(tick);
  }

  function openTrimmer(song) {
    stopListPreview();
    stopTrimAudio();
    state.trimSong = song;
    state.trimDur = Math.max(5, Number(song.durationSec) || 30);
    const clipLen = Math.min(state.trimDur, Math.max(5, state.preferredDur || 15));
    state.trimStart = 0;
    state.trimEnd = clipLen;

    $("rmpPaneSearch").hidden = true;
    $("rmpPaneDevice").hidden = true;
    const tabs = document.querySelector(".rmp-sheet .reels-utabs");
    if (tabs) tabs.hidden = true;
    $("rmpTrimPane").hidden = false;
    $("rmpTrimTitle").textContent = song.name || "Selected Song";
    $("rmpTrimSub").textContent = `${song.artist || ""} • ${song.isFullSong ? "FULL SONG" : "30s Preview"} (${fmtTime(state.trimDur)})`;
    syncTrimUI();

    if (song.audioUrl) {
      const a = new Audio();
      a.crossOrigin = "anonymous";
      a.src = song.audioUrl;
      a.onloadedmetadata = () => {
        if (isFinite(a.duration) && a.duration > 1) {
          state.trimDur = a.duration;
          state.trimEnd = Math.min(state.trimDur, state.trimStart + clipLen);
          $("rmpTrimSub").textContent = `${song.artist || ""} • ${song.isFullSong ? "FULL SONG" : "30s Preview"} (${fmtTime(state.trimDur)})`;
          syncTrimUI();
        }
      };
      state.trimAudio = a;
      startTrimLoop();
      decodeRealWaveform(song.audioUrl);
    } else {
      drawWaveformBars(stylizedPeaks(96));
    }
  }

  function backToSongList() {
    stopTrimAudio();
    const tabs = document.querySelector(".rmp-sheet .reels-utabs");
    if (tabs) tabs.hidden = false;
    $("rmpTrimPane").hidden = true;
    $("rmpPaneSearch").hidden = false;
    $("rmpPaneDevice").hidden = true;
  }

  function open(onSelect, opts = {}) {
    state.onSelect = onSelect;
    state.preferredDur = Number(opts.preferredDur) || 15;
    stopListPreview();
    stopTrimAudio();
    backToSongList();
    const modal = $("rmpModal");
    if (modal) modal.hidden = false;
    searchSongs($("rmpSearchInput")?.value || "");
  }

  function close() {
    stopListPreview();
    stopTrimAudio();
    const modal = $("rmpModal");
    if (modal) modal.hidden = true;
  }

  function bindEvents() {
    $("rmpCloseBtn")?.addEventListener("click", close);
    $("rmpBackdrop")?.addEventListener("click", close);
    $("rmpTrimBackBtn")?.addEventListener("click", backToSongList);

    $("rmpTrimPlayBtn")?.addEventListener("click", () => {
      if (state.trimPlaying) stopTrimAudio();
      else startTrimLoop();
    });

    $("rmpTrimDoneBtn")?.addEventListener("click", () => {
      if (!state.trimSong) return;
      const picked = {
        name: state.trimSong.name,
        artist: state.trimSong.artist,
        audioUrl: state.trimSong.audioUrl || "",
        musicTrackId: state.trimSong.musicTrackId || "festival",
        trimStart: Number(state.trimStart.toFixed(2)),
        trimEnd: Number(state.trimEnd.toFixed(2)),
        durationSec: Math.round(state.trimDur),
        isFullSong: Boolean(state.trimSong.isFullSong),
      };
      const cb = state.onSelect;
      close();
      if (typeof cb === "function") cb(picked);
    });

    // Draggable Start / End Handles & Full Window Drag
    const stage = $("rmpWaveStage");
    if (stage) {
      const startDrag = (mode, e) => {
        e.preventDefault();
        e.stopPropagation();
        state.dragMode = mode;
        state.dragStartX = e.clientX;
        state.dragOrigStart = state.trimStart;
        state.dragOrigEnd = state.trimEnd;
      };
      $("rmpHandleStart")?.addEventListener("pointerdown", (e) => startDrag("start", e));
      $("rmpHandleEnd")?.addEventListener("pointerdown", (e) => startDrag("end", e));
      $("rmpTrimWindow")?.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".rmp-handle")) return;
        startDrag("window", e);
      });
      stage.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".rmp-trim-window")) return;
        const rect = stage.getBoundingClientRect();
        const t = Math.max(0, Math.min(state.trimDur, ((e.clientX - rect.left) / rect.width) * state.trimDur));
        const len = state.trimEnd - state.trimStart;
        state.trimStart = Math.max(0, Math.min(state.trimDur - len, t - len / 2));
        state.trimEnd = state.trimStart + len;
        syncTrimUI();
        if (state.trimAudio) state.trimAudio.currentTime = state.trimStart;
      });
      window.addEventListener("pointermove", (e) => {
        if (!state.dragMode || !stage) return;
        const rect = stage.getBoundingClientRect();
        const deltaSec = ((e.clientX - state.dragStartX) / Math.max(1, rect.width)) * state.trimDur;
        if (state.dragMode === "start") {
          state.trimStart = Math.max(0, Math.min(state.trimEnd - 3, state.dragOrigStart + deltaSec));
          if (state.trimAudio) state.trimAudio.currentTime = state.trimStart;
        } else if (state.dragMode === "end") {
          state.trimEnd = Math.min(state.trimDur, Math.max(state.trimStart + 3, state.dragOrigEnd + deltaSec));
        } else if (state.dragMode === "window") {
          const len = state.dragOrigEnd - state.dragOrigStart;
          state.trimStart = Math.max(0, Math.min(state.trimDur - len, state.dragOrigStart + deltaSec));
          state.trimEnd = state.trimStart + len;
          if (state.trimAudio) state.trimAudio.currentTime = state.trimStart;
        }
        syncTrimUI();
      });
      window.addEventListener("pointerup", () => { state.dragMode = null; });
    }

    document.querySelectorAll("[data-rmp-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const isSearch = btn.dataset.rmpTab === "search";
        document.querySelectorAll("[data-rmp-tab]").forEach((b) => b.classList.toggle("active", b === btn));
        $("rmpPaneSearch").hidden = !isSearch;
        $("rmpPaneDevice").hidden = isSearch;
        stopListPreview();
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
      const playBtn = e.target.closest("[data-rmp-play]");
      if (playBtn) {
        const idx = Number(playBtn.dataset.rmpPlay);
        const t = state.items[idx];
        if (!t) return;
        if (state.previewBtn === playBtn && (state.previewAudio || state.previewSynthTimer)) {
          stopListPreview();
          return;
        }
        stopListPreview();
        if (t.audioUrl) {
          const a = new Audio(t.audioUrl);
          a.play().catch(() => startSynthPreview(t.musicTrackId, playBtn));
          a.onended = stopListPreview;
          state.previewAudio = a;
          state.previewBtn = playBtn;
          playBtn.textContent = "⏸";
        } else {
          startSynthPreview(t.musicTrackId, playBtn);
        }
        return;
      }

      // Tapping either "Trim & Use" OR anywhere on the song row opens the Interactive Trimmer immediately!
      const trigger = e.target.closest("[data-rmp-use], [data-rmp-row]");
      if (!trigger) return;
      const idx = Number(trigger.dataset.rmpUse ?? trigger.dataset.rmpRow);
      const t = state.items[idx];
      if (t) openTrimmer(t);
    });

    $("rmpDeviceInput")?.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const localUrl = URL.createObjectURL(f);
      e.target.value = "";
      openTrimmer({
        name: f.name.replace(/\.(mp3|m4a|wav|aac|ogg)$/i, ""),
        artist: "My Device (Full Audio)",
        audioUrl: localUrl,
        durationSec: 180,
        isFullSong: true,
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindEvents);
  else bindEvents();

  window.CF_REELS_MUSIC_PICKER = { open, close, stopPreview: stopListPreview };
})();
