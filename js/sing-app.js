/**
 * Chandragiri Family Singing Studio — StarMaker-Inspired Interactive Engine
 * Modular vanilla JS:
 *  - IndexedDB persistence (saved_recordings + custom_songs)
 *  - Curated Telugu starter library + live iTunes Search API
 *  - Custom MP3 upload with Delete Song
 *  - Built-in Web Audio API synthesizer + OfflineAudioContext WAV mixer
 *  - Singing Stage: scrolling lyrics, live mic waveform/pitch visualizer, pause/resume/restart
 *  - Studio Mixer: Voice/Music 0-150%, ConvolverNode + BiquadFilterNode FX, -500..+500ms sync offset
 *  - Family Recordings Gallery with inline audio player, Download & Delete confirmations
 */
(function () {
  "use strict";

  const DB_NAME = "chandragiri_singing_studio_db";
  const DB_VERSION = 1;
  const STORE_RECORDINGS = "saved_recordings";
  const STORE_CUSTOM = "custom_songs";

  const NOTE_HZ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, Db4: 277.18, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, Ab4: 415.3,
    A4: 440.0, Bb4: 466.16, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25,
  };

  const state = {
    db: null,
    category: "All",
    starterSongs: window.CF_SING_SONGS || [],
    customSongs: [],
    apiSongs: [],
    savedRecordings: [],
    previewAudioEl: null,
    previewBtnEl: null,

    // Active Singing Session
    activeSong: null,
    activeMusicBuffer: null,     // Decoded AudioBuffer (synth, custom upload, or CORS-allowed preview)
    activeMusicFallbackUrl: "",  // Used if remote iTunes preview blocks CORS fetch for decoding
    activeMusicFallbackEl: null,
    activeDuration: 0,
    activeLyrics: [],
    activeLineIdx: -1,

    // Live Recording State
    audioCtx: null,
    micStream: null,
    micAnalyser: null,
    mediaRecorder: null,
    recChunks: [],
    recStartedAt: 0,
    pausedAtElapsed: 0,
    isRecording: false,
    isPaused: false,
    musicSrcNode: null,
    rafId: null,
    vizRafId: null,

    // Mixer State (Raw Dry Vocal Take + Real-Time Web Audio Processing)
    vocalBlob: null,
    vocalBuffer: null,
    voiceVol: 1.1,
    musicVol: 0.75,
    fxPreset: "studio",          // "studio" | "hall" | "warm"
    syncOffsetMs: 0,
    isPreviewingMix: false,
    mixStopTimer: null,
    mixNodes: null,
    mixStartedAt: 0,
    mixRafId: null,
    mixPreviewFallbackEl: null,
    recUrlPool: [],
  };

  const $ = (id) => document.getElementById(id);

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ensureAudioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!state.audioCtx) state.audioCtx = new AC();
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => {});
    }
    return state.audioCtx;
  }

  /* ==================== IndexedDB Persistence ==================== */
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return resolve(null);
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_RECORDINGS)) {
          db.createObjectStore(STORE_RECORDINGS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_CUSTOM)) {
          db.createObjectStore(STORE_CUSTOM, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function idbGetAll(storeName) {
    return new Promise((resolve) => {
      if (!state.db) return resolve([]);
      const tx = state.db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  function idbPut(storeName, value) {
    return new Promise((resolve, reject) => {
      if (!state.db) return resolve();
      const tx = state.db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).put(value);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  function idbDelete(storeName, id) {
    return new Promise((resolve, reject) => {
      if (!state.db) return resolve();
      const tx = state.db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  /* ==================== View Navigation ==================== */
  function showView(viewId) {
    stopSongCardPreview();
    ["libraryView", "stageView", "mixerView"].forEach((id) => {
      $(id).hidden = id !== viewId;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setStageStatus(html, cls = "") {
    const el = $("stageStatus");
    el.className = "status-bar" + (cls ? " " + cls : "");
    el.innerHTML = html;
  }

  function setMixerStatus(html, cls = "") {
    const el = $("mixerStatus");
    el.className = "status-bar" + (cls ? " " + cls : "");
    el.innerHTML = html;
  }

  /* ==================== Song Library Rendering ==================== */
  function renderSongThumbHtml(song) {
    if (song.coverUrl) {
      return `<img class="song-thumb" src="${escapeHtml(song.coverUrl)}" alt="${escapeHtml(song.title)}" loading="lazy" />`;
    }
    return `<div class="song-thumb" style="background:${song.coverGradient || "linear-gradient(135deg,#e91e8c,#f5c14b)"}">${song.coverEmoji || "🎵"}</div>`;
  }

  function songCardHtml(song, group) {
    const badgeCls =
      song.sourceType === "synth"
        ? "badge-synth"
        : song.sourceType === "custom"
        ? "badge-custom"
        : "badge-api";
    const badgeTxt =
      song.sourceType === "synth"
        ? "Instrumental • Full Mix"
        : song.sourceType === "custom"
        ? "My Upload • Full Mix"
        : "Live Preview";

    return `
      <article class="song-card" data-group="${group}" data-song-id="${escapeHtml(song.id)}">
        <div class="song-card-top">
          ${renderSongThumbHtml(song)}
          <div class="song-meta">
            <h4 class="song-title">${escapeHtml(song.title)}</h4>
            <p class="song-sub">${escapeHtml(song.movie || "")}${song.singer ? " • " + escapeHtml(song.singer) : ""}</p>
            <div class="song-badges">
              <span class="badge ${badgeCls}">${badgeTxt}</span>
              ${song.duration ? `<span class="badge">${escapeHtml(song.duration)}</span>` : ""}
            </div>
          </div>
        </div>
        <div class="song-card-actions">
          ${
            song.previewUrl
              ? `<button type="button" class="btn btn-sm" data-action="preview" title="Listen preview">▶ Preview</button>`
              : ""
          }
          <button type="button" class="btn btn-sing btn-sm" data-action="sing">Sing 🎤</button>
          ${
            song.sourceType === "custom"
              ? `<button type="button" class="btn btn-danger btn-sm" data-action="delete-custom" title="Delete Song">🗑️</button>`
              : ""
          }
        </div>
      </article>
    `;
  }

  function getFilteredStarter() {
    const q = $("songSearchInput").value.trim().toLowerCase();
    return state.starterSongs.filter((s) => {
      if (state.category === "Custom") return false;
      if (state.category !== "All" && s.category !== state.category) return false;
      if (!q) return true;
      return [s.title, s.movie, s.singer, s.category].some((f) =>
        String(f || "").toLowerCase().includes(q)
      );
    });
  }

  function renderAllLibrarySections() {
    // 1. Starter songs
    const starters = getFilteredStarter();
    $("starterCountMeta").textContent = `${starters.length} track(s)`;
    $("starterSongsGrid").innerHTML = starters.length
      ? starters.map((s) => songCardHtml(s, "starter")).join("")
      : `<div class="empty-box" style="grid-column:1/-1;">No starter songs match — check Live Search Results above or upload a custom karaoke MP3!</div>`;

    // 2. Custom uploaded songs
    const q = $("songSearchInput").value.trim().toLowerCase();
    const customs = state.customSongs.filter((s) => {
      if (!q) return true;
      return String(s.title || "").toLowerCase().includes(q);
    });
    $("customSongsSection").hidden = customs.length === 0 && state.category !== "Custom";
    $("customSongsMeta").textContent = `${customs.length} track(s)`;
    $("customSongsGrid").innerHTML = customs.length
      ? customs.map((s) => songCardHtml(s, "custom")).join("")
      : `<div class="empty-box" style="grid-column:1/-1;">No uploaded karaoke songs yet. Tap <strong>+ Upload Karaoke MP3</strong> above to add one!</div>`;

    // 3. API search results
    if (state.apiSongs.length) {
      $("apiResultsSection").hidden = false;
      $("apiResultsGrid").innerHTML = state.apiSongs.map((s) => songCardHtml(s, "api")).join("");
    }
  }

  function findSong(group, id) {
    if (group === "starter") return state.starterSongs.find((s) => s.id === id);
    if (group === "custom") return state.customSongs.find((s) => s.id === id);
    if (group === "api") return state.apiSongs.find((s) => s.id === id);
    return null;
  }

  /* ==================== Live iTunes Search API ==================== */
  async function searchItunesSongs(rawQuery) {
    const query = rawQuery.trim();
    if (!query) {
      state.apiSongs = [];
      $("apiResultsSection").hidden = true;
      renderAllLibrarySections();
      return;
    }

    $("apiResultsSection").hidden = false;
    $("apiResultsMeta").textContent = `Searching iTunes for "${query}"...`;
    $("apiResultsGrid").innerHTML = `<div class="empty-box" style="grid-column:1/-1;">⏳ Fetching matching Telugu songs &amp; album covers...</div>`;

    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query + " telugu")}&media=music&entity=song&country=IN&limit=25`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("API error");
      const data = await resp.json();
      const tracks = (data.results || []).filter((t) => t.previewUrl);
      state.apiSongs = tracks.map((t) => ({
        id: `itunes-${t.trackId}`,
        title: t.trackName,
        movie: t.collectionName || "Telugu Single",
        singer: t.artistName || "Telugu Artist",
        duration: t.trackTimeMillis ? fmtTime(t.trackTimeMillis / 1000) : "0:30",
        coverUrl: (t.artworkUrl100 || "").replace("100x100bb", "300x300bb"),
        previewUrl: t.previewUrl,
        sourceType: "itunes",
        lyrics: [
          { te: `🎶 ${t.trackName} — ప్రివ్యూ ప్లే అవుతోంది!`, en: "Sing along with the live 30s preview." },
          { te: "✏️ కింద 'Paste / Edit Lyrics' నొక్కి మీ పాట లిరిక్స్ పేస్ట్ చేసుకోండి.", en: "Tap 'Paste / Edit Lyrics' below to add Telugu lyrics." },
        ],
      }));

      $("apiResultsMeta").textContent = state.apiSongs.length
        ? `${state.apiSongs.length} Telugu match(es) • 30s playable previews`
        : `No live matches found for "${query}".`;
      $("apiResultsGrid").innerHTML = state.apiSongs.length
        ? state.apiSongs.map((s) => songCardHtml(s, "api")).join("")
        : `<div class="empty-box" style="grid-column:1/-1;">No matching Telugu tracks found on iTunes. Try another spelling or upload a custom karaoke MP3.</div>`;
    } catch {
      $("apiResultsMeta").textContent = "Could not reach search API.";
      $("apiResultsGrid").innerHTML = `<div class="empty-box" style="grid-column:1/-1;">Live search is temporarily unavailable (check internet). You can still sing all featured songs or upload your own MP3!</div>`;
    }
  }

  function stopSongCardPreview() {
    if (state.previewAudioEl) {
      state.previewAudioEl.pause();
      state.previewAudioEl = null;
    }
    if (state.previewBtnEl) {
      state.previewBtnEl.textContent = "▶ Preview";
      state.previewBtnEl = null;
    }
  }

  /* ==================== Custom Karaoke MP3 Upload & Delete ==================== */
  async function handleCustomMp3Upload(file) {
    if (!file) return;
    const title = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Custom Karaoke Track";
    let durStr = "";
    try {
      const arr = await file.arrayBuffer();
      const ctx = ensureAudioCtx();
      const buf = await ctx.decodeAudioData(arr.slice(0));
      durStr = fmtTime(buf.duration);
    } catch {
      durStr = "Audio";
    }

    const item = {
      id: `custom-${Date.now()}`,
      title,
      movie: "Family Custom Upload",
      singer: "Uploaded Karaoke Track",
      duration: durStr,
      category: "Custom",
      coverEmoji: "💿",
      coverGradient: "linear-gradient(135deg, #c9921e 0%, #e91e8c 100%)",
      sourceType: "custom",
      blob: file,
      createdAt: Date.now(),
      lyrics: [
        { te: `🎶 ${title}`, en: "Custom karaoke track loaded! Tap 'Paste / Edit Lyrics' to add lyrics." },
      ],
    };

    try {
      await idbPut(STORE_CUSTOM, item);
      state.customSongs.unshift(item);
      renderAllLibrarySections();
      alert(`✅ Added "${title}" to Uploaded Karaoke Tracks! Tap "Sing 🎤" to perform.`);
    } catch {
      alert("Could not save this audio file locally (storage may be full).");
    }
  }

  async function deleteCustomSong(id) {
    const song = state.customSongs.find((s) => s.id === id);
    if (!song) return;
    if (!confirm(`Delete uploaded song "${song.title}"?`)) return;
    try {
      await idbDelete(STORE_CUSTOM, id);
      state.customSongs = state.customSongs.filter((s) => s.id !== id);
      renderAllLibrarySections();
    } catch {
      alert("Could not delete song from browser storage.");
    }
  }

  /* ==================== Synthesized Instrumental Renderer ==================== */
  async function renderSynthToBuffer(synthCfg) {
    const sr = 44100;
    const beat = synthCfg.beatSec || 0.5;
    const phraseSec = synthCfg.melody.reduce((a, n) => a + n[1], 0) * beat;
    const repeats = Math.max(2, Math.ceil(42 / Math.max(6, phraseSec)));
    const totalSec = Math.min(68, repeats * phraseSec + 1.5);

    const off = new OfflineAudioContext(2, Math.ceil(totalSec * sr), sr);
    const filter = off.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = synthCfg.voice === "sawtooth" ? 1900 : 2800;
    const master = off.createGain();
    master.gain.value = 0.72;
    filter.connect(master);
    master.connect(off.destination);

    const tone = (type, freq, t, dur, vel) => {
      const g = off.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.14, dur * 1.1));
      const o = off.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      o.connect(g);
      g.connect(filter);
      o.start(t);
      o.stop(t + dur * 1.16);
    };

    (synthCfg.drone || ["C3", "G3"]).forEach((dn) => {
      const hz = NOTE_HZ[dn];
      if (!hz) return;
      const o = off.createOscillator();
      const g = off.createGain();
      o.type = "sine";
      o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, 0);
      g.gain.linearRampToValueAtTime(0.08, 0.8);
      g.gain.setValueAtTime(0.08, Math.max(1, totalSec - 1.5));
      g.gain.linearRampToValueAtTime(0.0001, totalSec);
      o.connect(g);
      g.connect(master);
      o.start(0);
      o.stop(totalSec);
    });

    let cursor = 0.25;
    for (let r = 0; r < repeats; r++) {
      for (const [note, beats] of synthCfg.melody) {
        const dur = beats * beat;
        const hz = NOTE_HZ[note];
        if (hz && cursor < totalSec - 0.5) {
          tone(synthCfg.voice || "triangle", hz, cursor, dur, synthCfg.voice === "sawtooth" ? 0.16 : 0.30);
          if (beats >= 1.2) tone("sine", hz * 0.5, cursor, dur * 1.05, 0.09);
        }
        if (synthCfg.pulse && cursor < totalSec - 0.5 && Math.round(cursor / beat) % 1 === 0) {
          tone("sine", Math.floor(cursor / beat) % 2 === 0 ? 112 : 148, cursor, 0.12, 0.2);
        }
        cursor += dur;
      }
    }
    return await off.startRendering();
  }

  /* ==================== Singing Stage Loading & Lyrics ==================== */
  async function openSingingStage(song) {
    stopAllStageAudio();
    stopMixPreview();
    state.activeSong = song;
    state.activeMusicBuffer = null;
    state.activeMusicFallbackUrl = "";
    state.activeLyrics = (song.lyrics || []).map((l) => ({ ...l }));
    state.activeLineIdx = -1;
    state.vocalBlob = null;
    state.vocalBuffer = null;

    // Header thumbnail
    const stThumb = $("stageThumb");
    if (song.coverUrl) {
      stThumb.innerHTML = `<img src="${escapeHtml(song.coverUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" />`;
      stThumb.style.background = "transparent";
    } else {
      stThumb.textContent = song.coverEmoji || "🎤";
      stThumb.style.background = song.coverGradient || "linear-gradient(135deg,#e91e8c,#f5c14b)";
    }
    $("stageSongTitle").textContent = song.title;
    $("stageSongSub").textContent = `${song.movie || ""}${song.singer ? " • " + song.singer : ""}`;
    $("stageProgFill").style.width = "0%";
    $("stageTimeLabel").textContent = "0:00 / --:--";
    $("startRecordBtn").disabled = true;
    $("pauseResumeBtn").disabled = true;
    $("restartSongBtn").disabled = true;
    $("finishAndMixBtn").disabled = true;
    $("stageDiscardBtn").disabled = true;
    $("pasteLyricsDrawer").hidden = true;

    renderStageLyrics();
    drawIdleVisualizer();
    showView("stageView");
    setStageStatus("⏳ Loading music track...");

    try {
      const ctx = ensureAudioCtx();
      if (song.sourceType === "synth") {
        state.activeMusicBuffer = await renderSynthToBuffer(song.synth);
        state.activeDuration = state.activeMusicBuffer.duration;
        setStageStatus("🎶 Instrumental backing ready! Put on earphones & tap <strong>Start Singing / Record</strong>.");
      } else if (song.sourceType === "custom" && song.blob) {
        const arr = await song.blob.arrayBuffer();
        state.activeMusicBuffer = await ctx.decodeAudioData(arr.slice(0));
        state.activeDuration = state.activeMusicBuffer.duration;
        setStageStatus("📂 Custom karaoke loaded! Ready to record your full-length performance.");
      } else {
        // iTunes live preview (either direct or via query lookup)
        let previewUrl = song.previewUrl || "";
        if (!previewUrl && song.itunesQuery) {
          const resp = await fetch(
            `https://itunes.apple.com/search?term=${encodeURIComponent(song.itunesQuery)}&media=music&entity=song&country=IN&limit=3`
          );
          const data = await resp.json();
          const hit = (data.results || []).find((t) => t.previewUrl);
          if (hit) {
            previewUrl = hit.previewUrl;
            song.previewUrl = previewUrl;
            if (!song.coverUrl && hit.artworkUrl100) {
              song.coverUrl = hit.artworkUrl100.replace("100x100bb", "300x300bb");
              stThumb.innerHTML = `<img src="${escapeHtml(song.coverUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" />`;
            }
          }
        }
        if (!previewUrl) throw new Error("No preview URL found");

        try {
          const r = await fetch(previewUrl, { mode: "cors" });
          if (!r.ok) throw new Error("CORS blocked");
          const arr = await r.arrayBuffer();
          state.activeMusicBuffer = await ctx.decodeAudioData(arr.slice(0));
          state.activeDuration = state.activeMusicBuffer.duration;
          setStageStatus("🎵 Live track loaded! Tap <strong>Start Singing / Record</strong> — full studio mix enabled!");
        } catch {
          // Graceful fallback if remote CDN blocks fetch/CORS decoding
          state.activeMusicFallbackUrl = previewUrl;
          state.activeDuration = 30;
          setStageStatus("🎵 Live preview ready! (Remote preview plays alongside your recording.)");
        }
      }

      $("stageTimeLabel").textContent = `0:00 / ${fmtTime(state.activeDuration)}`;
      $("startRecordBtn").disabled = false;
    } catch {
      setStageStatus("⚠️ Could not load audio for this song. Try searching another track or upload your own MP3!", "is-live");
    }
  }

  function renderStageLyrics() {
    const showEn = $("showTranslitCheck").checked;
    const box = $("lyricsStage");
    if (!state.activeLyrics.length) {
      box.innerHTML = `<div class="empty-box">No lyrics yet. Tap <strong>✏️ Paste / Edit Lyrics</strong> above to add Telugu or English lines!</div>`;
      return;
    }
    box.innerHTML = state.activeLyrics
      .map(
        (l, i) => `
        <div class="lyric-line ${i === state.activeLineIdx ? "is-active" : i < state.activeLineIdx ? "is-past" : ""}" data-lidx="${i}">
          <span class="te">${escapeHtml(l.te)}</span>
          ${showEn && l.en ? `<span class="en">${escapeHtml(l.en)}</span>` : ""}
        </div>`
      )
      .join("");
  }

  function highlightStageLine(idx) {
    if (!state.activeLyrics.length) return;
    const clamped = Math.max(0, Math.min(state.activeLyrics.length - 1, idx));
    if (clamped === state.activeLineIdx) return;
    state.activeLineIdx = clamped;
    const lines = $("lyricsStage").querySelectorAll(".lyric-line");
    lines.forEach((el, i) => {
      el.classList.toggle("is-active", i === clamped);
      el.classList.toggle("is-past", i < clamped);
    });
    if (lines[clamped]) {
      lines[clamped].scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  /* ==================== Live Pitch & Waveform Visualizer ==================== */
  function drawIdleVisualizer() {
    const c = $("liveVizCanvas");
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "rgba(245, 193, 75, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, c.height / 2);
    ctx.lineTo(c.width, c.height / 2);
    ctx.stroke();
    $("livePitchReadout").textContent = "Mic Standby";
  }

  function estimateRoughPitch(buf, sr) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);
    if (rms < 0.015) return null;
    // Simple autocorrelation pitch estimate for live stage glow
    let bestOffset = -1;
    let bestCorr = 0;
    const maxOffset = Math.min(Math.floor(sr / 85), Math.floor(buf.length / 2));
    const minOffset = Math.max(16, Math.floor(sr / 900));
    for (let off = minOffset; off < maxOffset; off++) {
      let corr = 0;
      for (let i = 0; i < maxOffset; i += 2) {
        corr += buf[i] * buf[i + off];
      }
      if (corr > bestCorr) {
        bestCorr = corr;
        bestOffset = off;
      }
    }
    if (bestOffset > 0 && bestCorr > 0.25) {
      return Math.round(sr / bestOffset);
    }
    return null;
  }

  function startVizLoop() {
    const c = $("liveVizCanvas");
    const g = c.getContext("2d");
    const analyser = state.micAnalyser;
    if (!analyser) return;
    const td = new Float32Array(analyser.fftSize);
    const fd = new Uint8Array(analyser.frequencyBinCount);

    const draw = () => {
      if (!state.isRecording) return;
      analyser.getFloatTimeDomainData(td);
      analyser.getByteFrequencyData(fd);

      g.fillStyle = "#070b15";
      g.fillRect(0, 0, c.width, c.height);

      // Subtle magenta/gold spectrum bars
      const barCount = 48;
      const step = Math.floor(fd.length / barCount);
      const bw = c.width / barCount;
      for (let i = 0; i < barCount; i++) {
        const val = fd[i * step] / 255;
        const bh = Math.max(3, val * (c.height - 8));
        const grad = g.createLinearGradient(0, c.height, 0, c.height - bh);
        grad.addColorStop(0, "rgba(233,30,140,0.45)");
        grad.addColorStop(1, "rgba(245,193,75,0.65)");
        g.fillStyle = grad;
        g.fillRect(i * bw + 2, c.height - bh, bw - 4, bh);
      }

      // Live glowing waveform line
      g.strokeStyle = "#fff8dc";
      g.lineWidth = 2.4;
      g.beginPath();
      const slice = c.width / td.length;
      for (let i = 0; i < td.length; i += 2) {
        const y = c.height / 2 + td[i] * (c.height * 0.48);
        if (i === 0) g.moveTo(0, y);
        else g.lineTo(i * slice, y);
      }
      g.stroke();

      const hz = state.isPaused ? null : estimateRoughPitch(td, state.audioCtx ? state.audioCtx.sampleRate : 44100);
      $("livePitchReadout").textContent = state.isPaused
        ? "Paused"
        : hz
        ? `Pitch ~${hz} Hz 🎵`
        : "Listening...";

      state.vizRafId = requestAnimationFrame(draw);
    };
    state.vizRafId = requestAnimationFrame(draw);
  }

  /* ==================== Singing Recording Controls ==================== */
  async function runCountdown() {
    const ov = $("countdownOverlay");
    ov.hidden = false;
    for (const label of ["3", "2", "1", "Sing! 🎤"]) {
      ov.textContent = label;
      await new Promise((r) => setTimeout(r, 680));
    }
    ov.hidden = true;
  }

  function startMusicAt(offsetSec) {
    stopMusicOnly();
    const ctx = ensureAudioCtx();
    if (state.activeMusicBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = state.activeMusicBuffer;
      src.connect(ctx.destination);
      src.start(0, Math.max(0, offsetSec));
      state.musicSrcNode = src;
    } else if (state.activeMusicFallbackUrl) {
      const el = new Audio(state.activeMusicFallbackUrl);
      el.currentTime = Math.max(0, offsetSec);
      el.play().catch(() => {});
      state.activeMusicFallbackEl = el;
    }
  }

  function stopMusicOnly() {
    if (state.musicSrcNode) {
      try { state.musicSrcNode.stop(); } catch {}
      state.musicSrcNode = null;
    }
    if (state.activeMusicFallbackEl) {
      state.activeMusicFallbackEl.pause();
      state.activeMusicFallbackEl = null;
    }
  }

  function stopAllStageAudio() {
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    if (state.vizRafId) { cancelAnimationFrame(state.vizRafId); state.vizRafId = null; }
    stopMusicOnly();
    if (state.mediaRecorder && state.mediaRecorder.state !== "inactive") {
      try { state.mediaRecorder.stop(); } catch {}
    }
    if (state.micStream) {
      state.micStream.getTracks().forEach((t) => t.stop());
      state.micStream = null;
    }
    state.isRecording = false;
    state.isPaused = false;
    $("startRecordBtn").classList.remove("is-live");
    $("startRecordBtn").disabled = !state.activeSong;
    $("pauseResumeBtn").disabled = true;
    $("pauseResumeBtn").textContent = "⏸ Pause";
    $("restartSongBtn").disabled = true;
  }

  function runStageProgress() {
    if (!state.isRecording) return;
    if (!state.isPaused) {
      const elapsed = state.pausedAtElapsed + (performance.now() - state.recStartedAt) / 1000;
      const dur = Math.max(1, state.activeDuration);
      const pct = Math.min(100, (elapsed / dur) * 100);
      $("stageProgFill").style.width = `${pct.toFixed(1)}%`;
      $("stageTimeLabel").textContent = `${fmtTime(elapsed)} / ${fmtTime(dur)}`;
      if (state.activeLyrics.length) {
        highlightStageLine(Math.floor((elapsed / dur) * state.activeLyrics.length));
      }
      if (elapsed >= dur) {
        finishAndOpenMixer();
        return;
      }
    }
    state.rafId = requestAnimationFrame(runStageProgress);
  }

  async function startSingingRecording() {
    if (!state.activeSong) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStageStatus("⚠️ Your browser does not support microphone recording. Please open in Chrome, Edge, or Safari.", "is-live");
      return;
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      const denied = err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
      setStageStatus(
        denied
          ? "⚠️ Microphone permission denied. Please tap the lock/mic icon in your browser address bar, allow Microphone access, and try again."
          : "⚠️ Could not access your microphone. Please make sure a microphone/headset is connected and not used by another app.",
        "is-live"
      );
      return;
    }

    await runCountdown();

    const ctx = ensureAudioCtx();
    state.micStream = stream;
    const micSrc = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    micSrc.connect(analyser);
    state.micAnalyser = analyser;

    // Record RAW DRY vocal track so Studio Mixer can independently tweak Volume, FX & Sync Offset!
    const mimeList = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
    const mime = mimeList.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";
    const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    state.recChunks = [];
    state.mediaRecorder = recorder;
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) state.recChunks.push(ev.data);
    };

    state.pausedAtElapsed = 0;
    state.recStartedAt = performance.now();
    state.isRecording = true;
    state.isPaused = false;
    state.activeLineIdx = -1;

    recorder.start(200);
    startMusicAt(0);
    highlightStageLine(0);

    $("startRecordBtn").classList.add("is-live");
    $("startRecordBtn").disabled = true;
    $("pauseResumeBtn").disabled = false;
    $("pauseResumeBtn").textContent = "⏸ Pause";
    $("restartSongBtn").disabled = false;
    $("finishAndMixBtn").disabled = false;
    $("stageDiscardBtn").disabled = false;
    setStageStatus("🔴 RECORDING LIVE — Follow the glowing lyrics and sing with passion!", "is-live");

    startVizLoop();
    runStageProgress();
  }

  function togglePauseResume() {
    if (!state.isRecording || !state.mediaRecorder) return;
    if (!state.isPaused) {
      state.pausedAtElapsed += (performance.now() - state.recStartedAt) / 1000;
      state.isPaused = true;
      stopMusicOnly();
      if (state.mediaRecorder.state === "recording") state.mediaRecorder.pause();
      $("pauseResumeBtn").textContent = "▶ Resume";
      setStageStatus("⏸ Paused — tap <strong>Resume</strong> to continue singing or <strong>Finish &amp; Mix</strong>.");
    } else {
      state.recStartedAt = performance.now();
      state.isPaused = false;
      startMusicAt(state.pausedAtElapsed);
      if (state.mediaRecorder.state === "paused") state.mediaRecorder.resume();
      $("pauseResumeBtn").textContent = "⏸ Pause";
      setStageStatus("🔴 RECORDING LIVE — Back in the groove!", "is-live");
    }
  }

  async function restartCurrentTake() {
    stopAllStageAudio();
    $("stageProgFill").style.width = "0%";
    $("stageTimeLabel").textContent = `0:00 / ${fmtTime(state.activeDuration)}`;
    state.activeLineIdx = -1;
    renderStageLyrics();
    await startSingingRecording();
  }

  function discardCurrentTake(goToStage = true) {
    if (!confirm("Discard & delete this take and start over?")) return;
    stopAllStageAudio();
    stopMixPreview();
    state.vocalBlob = null;
    state.vocalBuffer = null;
    state.recChunks = [];
    $("stageProgFill").style.width = "0%";
    $("stageTimeLabel").textContent = `0:00 / ${fmtTime(state.activeDuration)}`;
    state.activeLineIdx = -1;
    renderStageLyrics();
    drawIdleVisualizer();
    $("finishAndMixBtn").disabled = true;
    $("stageDiscardBtn").disabled = true;
    setStageStatus("🗑️ Take discarded. Ready whenever you want to record again!");
    if (goToStage) showView("stageView");
  }

  function finishAndOpenMixer() {
    if (!state.mediaRecorder) return;
    const rec = state.mediaRecorder;
    stopMusicOnly();
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    if (state.vizRafId) { cancelAnimationFrame(state.vizRafId); state.vizRafId = null; }

    setStageStatus("🎚️ Preparing your vocal take for the Studio Mixer...", "is-ok");

    const finalize = async () => {
      if (state.micStream) {
        state.micStream.getTracks().forEach((t) => t.stop());
        state.micStream = null;
      }
      state.isRecording = false;
      state.isPaused = false;
      $("startRecordBtn").classList.remove("is-live");

      const mime = rec.mimeType || "audio/webm";
      state.vocalBlob = new Blob(state.recChunks, { type: mime });
      try {
        const arr = await state.vocalBlob.arrayBuffer();
        const ctx = ensureAudioCtx();
        state.vocalBuffer = await ctx.decodeAudioData(arr.slice(0));
      } catch {
        state.vocalBuffer = null;
      }

      openMixerView();
    };

    rec.onstop = finalize;
    if (rec.state !== "inactive") {
      try { rec.stop(); } catch { finalize(); }
    } else {
      finalize();
    }
  }

  /* ==================== Studio Audio Mixer Console (Real Convolver + Biquad!) ==================== */
  function createReverbImpulse(ctx, seconds, decay) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function buildVocalChain(ctx, preset, inputNode, outputNode, vol) {
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 90;

    const eq = ctx.createBiquadFilter();
    if (preset === "warm") {
      eq.type = "lowshelf";
      eq.frequency.value = 340;
      eq.gain.value = 5.5;
    } else if (preset === "hall") {
      eq.type = "peaking";
      eq.frequency.value = 2600;
      eq.Q.value = 1.0;
      eq.gain.value = 3.0;
    } else {
      // Studio clean subtle vocal presence
      eq.type = "peaking";
      eq.frequency.value = 3400;
      eq.Q.value = 1.2;
      eq.gain.value = 3.5;
    }

    const dryGain = ctx.createGain();
    const wetGain = ctx.createGain();
    const convolver = ctx.createConvolver();
    if (preset === "hall") {
      convolver.buffer = createReverbImpulse(ctx, 2.3, 2.2);
      dryGain.gain.value = 0.85 * vol;
      wetGain.gain.value = 0.55 * vol;
    } else if (preset === "warm") {
      convolver.buffer = createReverbImpulse(ctx, 1.3, 3.0);
      dryGain.gain.value = 0.92 * vol;
      wetGain.gain.value = 0.28 * vol;
    } else {
      convolver.buffer = createReverbImpulse(ctx, 0.55, 4.5);
      dryGain.gain.value = 1.0 * vol;
      wetGain.gain.value = 0.1 * vol;
    }

    inputNode.connect(hp);
    hp.connect(eq);
    eq.connect(dryGain);
    eq.connect(convolver);
    convolver.connect(wetGain);
    dryGain.connect(outputNode);
    wetGain.connect(outputNode);
    return { dryGain, wetGain };
  }

  function openMixerView() {
    const song = state.activeSong;
    const mt = $("mixerThumb");
    if (song.coverUrl) {
      mt.innerHTML = `<img src="${escapeHtml(song.coverUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" />`;
      mt.style.background = "transparent";
    } else {
      mt.textContent = song.coverEmoji || "🎚️";
      mt.style.background = song.coverGradient || "linear-gradient(135deg,#e91e8c,#f5c14b)";
    }
    $("mixerSongTitle").textContent = song.title;
    $("mixerSongSub").textContent = state.activeMusicBuffer
      ? "Full Web Audio mixing enabled — adjust Voice, Music, FX & Sync Offset!"
      : "Remote preview blocked offline mixdown — Voice FX & playback ready!";
    $("mixerProgFill").style.width = "0%";
    const d = Math.max(state.activeMusicBuffer ? state.activeMusicBuffer.duration : 0, state.vocalBuffer ? state.vocalBuffer.duration : 0);
    $("mixerTimeLabel").textContent = `0:00 / ${fmtTime(d || 1)}`;
    $("voiceVolSlider").value = String(Math.round(state.voiceVol * 100));
    $("musicVolSlider").value = String(Math.round(state.musicVol * 100));
    $("syncOffsetSlider").value = String(state.syncOffsetMs);
    $("voiceVolVal").textContent = `${Math.round(state.voiceVol * 100)}%`;
    $("musicVolVal").textContent = `${Math.round(state.musicVol * 100)}%`;
    $("syncOffsetVal").textContent = `${state.syncOffsetMs} ms`;
    syncFxButtons();
    setMixerStatus(
      state.vocalBuffer
        ? "✨ Take captured! Tweak Voice/Music, Reverb FX & Sync Offset, then tap <strong>Preview Mix</strong>."
        : "⚠️ Could not decode vocal take. Try recording a slightly longer take in Chrome/Edge.",
      state.vocalBuffer ? "is-ok" : "is-live"
    );
    showView("mixerView");
  }

  function syncFxButtons() {
    document.querySelectorAll("[data-fx]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-fx") === state.fxPreset);
    });
  }

  function stopMixPreview() {
    if (state.mixRafId) { cancelAnimationFrame(state.mixRafId); state.mixRafId = null; }
    if (state.mixStopTimer) { clearTimeout(state.mixStopTimer); state.mixStopTimer = null; }
    if (state.mixNodes) {
      try { if (state.mixNodes.mSrc) state.mixNodes.mSrc.stop(); } catch {}
      try { if (state.mixNodes.vSrc) state.mixNodes.vSrc.stop(); } catch {}
      state.mixNodes = null;
    }
    if (state.mixPreviewFallbackEl) {
      state.mixPreviewFallbackEl.pause();
      state.mixPreviewFallbackEl = null;
    }
    state.isPreviewingMix = false;
    $("previewMixBtn").disabled = false;
    $("stopPreviewMixBtn").disabled = true;
  }

  function previewCurrentMix() {
    stopMixPreview();
    if (!state.vocalBuffer) {
      alert("No vocal take to preview yet.");
      return;
    }
    const ctx = ensureAudioCtx();
    const baseTime = ctx.currentTime + 0.08;
    const offsetSec = state.syncOffsetMs / 1000;
    const mStart = offsetSec < 0 ? baseTime + Math.abs(offsetSec) : baseTime;
    const vStart = offsetSec > 0 ? baseTime + offsetSec : baseTime;

    let mGain = null;
    let mSrc = null;
    if (state.activeMusicBuffer) {
      mSrc = ctx.createBufferSource();
      mSrc.buffer = state.activeMusicBuffer;
      mGain = ctx.createGain();
      mGain.gain.value = state.musicVol;
      mSrc.connect(mGain);
      mGain.connect(ctx.destination);
      mSrc.start(mStart);
    } else if (state.activeMusicFallbackUrl) {
      const el = new Audio(state.activeMusicFallbackUrl);
      el.volume = Math.min(1, state.musicVol);
      el.play().catch(() => {});
      state.mixPreviewFallbackEl = el;
    }

    const vSrc = ctx.createBufferSource();
    vSrc.buffer = state.vocalBuffer;
    const vocalOut = buildVocalChain(ctx, state.fxPreset, vSrc, ctx.destination, state.voiceVol);
    vSrc.start(vStart);

    const totalDur = Math.max(
      state.activeMusicBuffer ? state.activeMusicBuffer.duration + Math.max(0, -offsetSec) : 0,
      state.vocalBuffer.duration + Math.max(0, offsetSec)
    );

    state.mixNodes = { mSrc, mGain, vSrc, vocalOut };
    state.mixStartedAt = ctx.currentTime;
    state.isPreviewingMix = true;
    $("previewMixBtn").disabled = true;
    $("stopPreviewMixBtn").disabled = false;

    const tick = () => {
      if (!state.isPreviewingMix) return;
      const el = ctx.currentTime - state.mixStartedAt;
      const pct = Math.min(100, (el / Math.max(1, totalDur)) * 100);
      $("mixerProgFill").style.width = `${pct.toFixed(1)}%`;
      $("mixerTimeLabel").textContent = `${fmtTime(el)} / ${fmtTime(totalDur)}`;
      if (el >= totalDur + 0.25) {
        stopMixPreview();
        return;
      }
      state.mixRafId = requestAnimationFrame(tick);
    };
    tick();
  }

  /* -------- Encode AudioBuffer to Universal Stereo 16-bit WAV Blob -------- */
  function audioBufferToWavBlob(buffer) {
    const numCh = Math.min(2, buffer.numberOfChannels);
    const sr = buffer.sampleRate;
    const samples = buffer.length;
    const byteRate = sr * numCh * 2;
    const dataBytes = samples * numCh * 2;
    const ab = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(ab);

    const str = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    str(0, "RIFF");
    view.setUint32(4, 36 + dataBytes, true);
    str(8, "WAVE");
    str(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, numCh * 2, true);
    view.setUint16(34, 16, true);
    str(36, "data");
    view.setUint32(40, dataBytes, true);

    const channels = [];
    for (let c = 0; c < numCh; c++) channels.push(buffer.getChannelData(c));
    let ptr = 44;
    for (let i = 0; i < samples; i++) {
      for (let c = 0; c < numCh; c++) {
        const s = Math.max(-1, Math.min(1, channels[c][i]));
        view.setInt16(ptr, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        ptr += 2;
      }
    }
    return new Blob([ab], { type: "audio/wav" });
  }

  async function renderMixedWavBlob() {
    if (!state.vocalBuffer) throw new Error("No vocal buffer");
    const sr = 44100;
    const offsetSec = state.syncOffsetMs / 1000;
    const totalSec = Math.max(
      state.activeMusicBuffer ? state.activeMusicBuffer.duration + Math.max(0, -offsetSec) : 0,
      state.vocalBuffer.duration + Math.max(0, offsetSec)
    ) + 0.8;

    const off = new OfflineAudioContext(2, Math.ceil(totalSec * sr), sr);

    // Master limiter/safety headroom
    const master = off.createGain();
    master.gain.value = 0.88;
    master.connect(off.destination);

    if (state.activeMusicBuffer) {
      const mSrc = off.createBufferSource();
      mSrc.buffer = state.activeMusicBuffer;
      const mGain = off.createGain();
      mGain.gain.value = state.musicVol;
      mSrc.connect(mGain);
      mGain.connect(master);
      mSrc.start(offsetSec < 0 ? Math.abs(offsetSec) : 0);
    }

    const vSrc = off.createBufferSource();
    vSrc.buffer = state.vocalBuffer;
    buildVocalChain(off, state.fxPreset, vSrc, master, state.voiceVol);
    vSrc.start(offsetSec > 0 ? offsetSec : 0);

    const rendered = await off.startRendering();
    return audioBufferToWavBlob(rendered);
  }

  /* ==================== Save, Download & Delete Family Recordings ==================== */
  async function saveCurrentMixToGallery(downloadAlso = false) {
    if (!state.vocalBuffer) {
      alert("Please record a song take first!");
      return;
    }
    const singer = ($("singerNameInput").value || "Chandragiri Family Member").trim();
    const fxLabel =
      state.fxPreset === "hall" ? "Hall / Concert" : state.fxPreset === "warm" ? "Warm Melody" : "Studio Clean";
    setMixerStatus("⏳ Rendering your studio mix to high-quality WAV...");
    $("saveRecordingBtn").disabled = true;
    $("downloadMixBtn").disabled = true;

    try {
      const wavBlob = await renderMixedWavBlob();
      if (downloadAlso) {
        triggerWavDownload(wavBlob, `${state.activeSong.title}-${singer}`);
      } else {
        const record = {
          id: `rec-${Date.now()}`,
          singerName: singer,
          songTitle: state.activeSong.title,
          fxLabel,
          dateStr: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
          hasMusicMix: Boolean(state.activeMusicBuffer),
          blob: wavBlob,
          createdAt: Date.now(),
        };
        await idbPut(STORE_RECORDINGS, record);
        state.savedRecordings.unshift(record);
        renderRecordingsGallery();
        setMixerStatus("🎉 Saved to Family Recordings Gallery! Scroll down on Songs view to play or share.", "is-ok");
        showView("libraryView");
        setTimeout(() => {
          $("recordingsAnchor").scrollIntoView({ behavior: "smooth" });
        }, 120);
      }
    } catch {
      alert("Could not render or save mix. Try again with a shorter take.");
    } finally {
      $("saveRecordingBtn").disabled = false;
      $("downloadMixBtn").disabled = false;
    }
  }

  function triggerWavDownload(blob, rawName) {
    const safe = String(rawName || "chandragiri-song")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "chandragiri-song";
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safe}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function renderRecordingsGallery() {
    state.recUrlPool.forEach((u) => URL.revokeObjectURL(u));
    state.recUrlPool = [];
    const list = state.savedRecordings;
    $("recordingsCountMeta").textContent = `${list.length} saved performance(s)`;

    if (!list.length) {
      $("recordingsContainer").innerHTML = `<div class="empty-box">🎤 No family recordings saved yet. Pick any Telugu song above and record your first performance!</div>`;
      return;
    }

    $("recordingsContainer").innerHTML = `<div class="recordings-list">${list
      .map((r) => {
        const url = URL.createObjectURL(r.blob);
        state.recUrlPool.push(url);
        return `
          <article class="rec-card" data-rec-id="${escapeHtml(r.id)}">
            <div>
              <h4>🎵 ${escapeHtml(r.songTitle)}</h4>
              <div class="rec-meta">
                Sung by <strong>${escapeHtml(r.singerName)}</strong> • ${escapeHtml(r.dateStr)} • ${escapeHtml(r.fxLabel)}
                ${r.hasMusicMix ? "" : " • <em>(Vocal FX only — remote preview blocked mix)</em>"}
              </div>
            </div>
            <audio controls src="${url}"></audio>
            <div class="rec-actions">
              <button type="button" class="btn btn-green btn-sm" data-rec-action="download">⬇ Download (.wav)</button>
              <button type="button" class="btn btn-danger btn-sm" data-rec-action="delete">Delete 🗑️</button>
            </div>
          </article>
        `;
      })
      .join("")}</div>`;
  }

  async function deleteSavedRecording(id) {
    if (!confirm("Delete this recording?")) return;
    try {
      await idbDelete(STORE_RECORDINGS, id);
      state.savedRecordings = state.savedRecordings.filter((r) => r.id !== id);
      renderRecordingsGallery();
    } catch {
      alert("Could not delete this recording.");
    }
  }

  /* ==================== Event Bindings ==================== */
  function bindEvents() {
    $("navLibraryBtn").addEventListener("click", () => showView("libraryView"));
    $("navRecordingsBtn").addEventListener("click", () => {
      showView("libraryView");
      setTimeout(() => $("recordingsAnchor").scrollIntoView({ behavior: "smooth" }), 100);
    });
    $("backToLibraryBtn").addEventListener("click", () => {
      stopAllStageAudio();
      showView("libraryView");
    });

    // Search + Category pills
    $("songSearchInput").addEventListener("input", renderAllLibrarySections);
    $("songSearchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      searchItunesSongs($("songSearchInput").value);
    });
    $("categoryPills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.category = btn.getAttribute("data-cat");
      document.querySelectorAll("#categoryPills .pill").forEach((p) => p.classList.toggle("active", p === btn));
      renderAllLibrarySections();
    });

    // Custom MP3 upload
    $("uploadCustomMp3Btn").addEventListener("click", () => $("customMp3Input").click());
    $("customMp3Input").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      handleCustomMp3Upload(file);
    });

    // Delegated Song Card Actions (Preview / Sing / Delete Custom)
    $("libraryView").addEventListener("click", (e) => {
      const card = e.target.closest(".song-card");
      const btn = e.target.closest("[data-action]");
      if (!card || !btn) return;
      const song = findSong(card.getAttribute("data-group"), card.getAttribute("data-song-id"));
      if (!song) return;
      const act = btn.getAttribute("data-action");
      if (act === "sing") {
        openSingingStage(song);
      } else if (act === "delete-custom") {
        deleteCustomSong(song.id);
      } else if (act === "preview") {
        if (state.previewBtnEl === btn) {
          stopSongCardPreview();
          return;
        }
        stopSongCardPreview();
        const el = new Audio(song.previewUrl);
        el.play().catch(() => {});
        el.onended = stopSongCardPreview;
        state.previewAudioEl = el;
        state.previewBtnEl = btn;
        btn.textContent = "⏹ Stop";
      }
    });

    // Stage Lyrics Tools
    $("showTranslitCheck").addEventListener("change", renderStageLyrics);
    $("manualNextLineBtn").addEventListener("click", () => highlightStageLine(state.activeLineIdx + 1));
    $("lyricsStage").addEventListener("click", (e) => {
      const ln = e.target.closest("[data-lidx]");
      if (ln) highlightStageLine(Number(ln.getAttribute("data-lidx")));
    });
    $("togglePasteLyricsBtn").addEventListener("click", () => {
      const dr = $("pasteLyricsDrawer");
      dr.hidden = !dr.hidden;
      if (!dr.hidden) {
        $("pasteLyricsTextarea").value = state.activeLyrics.map((l) => l.te).join("\n");
      }
    });
    $("cancelPasteLyricsBtn").addEventListener("click", () => { $("pasteLyricsDrawer").hidden = true; });
    $("applyPasteLyricsBtn").addEventListener("click", () => {
      const lines = $("pasteLyricsTextarea").value
        .split(/\r?\n/)
        .map((t) => t.trim())
        .filter(Boolean);
      if (lines.length) {
        state.activeLyrics = lines.map((te) => ({ te, en: "" }));
        state.activeLineIdx = 0;
        renderStageLyrics();
      }
      $("pasteLyricsDrawer").hidden = true;
    });

    // Stage Controls
    $("startRecordBtn").addEventListener("click", startSingingRecording);
    $("pauseResumeBtn").addEventListener("click", togglePauseResume);
    $("restartSongBtn").addEventListener("click", restartCurrentTake);
    $("finishAndMixBtn").addEventListener("click", finishAndOpenMixer);
    $("stageDiscardBtn").addEventListener("click", () => discardCurrentTake(true));

    // Mixer Controls (live slider updates!)
    $("mixerBackToStageBtn").addEventListener("click", () => {
      stopMixPreview();
      showView("stageView");
    });
    $("voiceVolSlider").addEventListener("input", () => {
      state.voiceVol = Number($("voiceVolSlider").value) / 100;
      $("voiceVolVal").textContent = `${Math.round(state.voiceVol * 100)}%`;
      if (state.mixNodes && state.mixNodes.vocalOut) {
        const dryScale = state.fxPreset === "hall" ? 0.85 : state.fxPreset === "warm" ? 0.92 : 1.0;
        const wetScale = state.fxPreset === "hall" ? 0.55 : state.fxPreset === "warm" ? 0.28 : 0.1;
        state.mixNodes.vocalOut.dryGain.gain.value = dryScale * state.voiceVol;
        state.mixNodes.vocalOut.wetGain.gain.value = wetScale * state.voiceVol;
      }
    });
    $("musicVolSlider").addEventListener("input", () => {
      state.musicVol = Number($("musicVolSlider").value) / 100;
      $("musicVolVal").textContent = `${Math.round(state.musicVol * 100)}%`;
      if (state.mixNodes && state.mixNodes.mGain) {
        state.mixNodes.mGain.gain.value = state.musicVol;
      }
      if (state.mixPreviewFallbackEl) {
        state.mixPreviewFallbackEl.volume = Math.min(1, state.musicVol);
      }
    });
    $("syncOffsetSlider").addEventListener("input", () => {
      state.syncOffsetMs = Number($("syncOffsetSlider").value);
      $("syncOffsetVal").textContent = `${state.syncOffsetMs} ms`;
    });
    $("fxPresetsGroup").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fx]");
      if (!btn) return;
      state.fxPreset = btn.getAttribute("data-fx");
      syncFxButtons();
      if (state.isPreviewingMix) previewCurrentMix();
    });
    $("previewMixBtn").addEventListener("click", previewCurrentMix);
    $("stopPreviewMixBtn").addEventListener("click", stopMixPreview);
    $("mixerDiscardBtn").addEventListener("click", () => discardCurrentTake(true));
    $("saveRecordingBtn").addEventListener("click", () => saveCurrentMixToGallery(false));
    $("downloadMixBtn").addEventListener("click", () => saveCurrentMixToGallery(true));

    // Recordings Gallery Delete & Download
    $("recordingsContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-rec-action]");
      const card = e.target.closest(".rec-card");
      if (!btn || !card) return;
      const id = card.getAttribute("data-rec-id");
      const act = btn.getAttribute("data-rec-action");
      if (act === "delete") {
        deleteSavedRecording(id);
      } else if (act === "download") {
        const rec = state.savedRecordings.find((r) => r.id === id);
        if (rec) triggerWavDownload(rec.blob, `${rec.songTitle}-${rec.singerName}`);
      }
    });
  }

  /* ==================== Bootstrap ==================== */
  async function init() {
    bindEvents();
    try {
      state.db = await openDB();
      state.customSongs = (await idbGetAll(STORE_CUSTOM)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      state.savedRecordings = (await idbGetAll(STORE_RECORDINGS)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } catch {
      state.db = null;
    }
    renderAllLibrarySections();
    renderRecordingsGallery();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
