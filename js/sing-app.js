/**
 * Chandragiri Family Singing Studio v2 — Full-Length Telugu Karaoke Engine
 *  - Telugu script + English bilingual UI & search
 *  - Full-length song loader (Saavn MP3 -> Piped API -> YouTube IFrame Karaoke — NO 30s previews!)
 *  - Automatic LRCLIB synced lyrics ([MM:SS.xx] LRC parser + auto-scroll speed slider)
 *  - Real-time Web Audio Vocal Remover (ChannelSplitter(2) + inverted Right phase + 150Hz bass boost)
 *  - Studio Mixer (Voice/Music 0-150%, Convolver reverb presets, Bluetooth sync offset, Vocal Remover %)
 *  - IndexedDB persistent Family Recordings Gallery & custom MP3 uploads with Delete confirmations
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
    apiSongsFull: [],
    apiSongsClips: [],
    activeSearchTab: "full",
    savedRecordings: [],
    previewAudioEl: null,
    previewBtnEl: null,

    // Active Stage State
    activeSong: null,
    stageMode: "vocal-remover",   // "vocal-remover" | "youtube-karaoke"
    activeMusicBuffer: null,      // Decoded stereo AudioBuffer (synth, upload, or full stream)
    activeMusicFallbackUrl: "",   // HTMLAudioElement fallback if remote stream blocks CORS decode
    activeMusicFallbackEl: null,
    activeDuration: 0,
    activeSourceLabel: "",
    activeLyrics: [],             // [{ time: number|null, te: string, en: string }]
    activeLineIdx: -1,
    lyricsAutoScrollSpeed: 1.0,
    autoScrollTimer: null,

    // Real-Time Vocal Remover (Karaoke Mode)
    vocalRemoverOn: false,
    vrStrength: 0,                // 0..100
    liveVrNodes: null,            // { dryGain, wetGain, bassShelf }

    // Live Recording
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
    stageMusicGain: null,
    stageMusicVol: 0.9,
    rafId: null,
    vizRafId: null,

    // Studio Mixer Console
    vocalBlob: null,
    vocalBuffer: null,
    voiceVol: 1.1,
    musicVol: 0.75,
    fxPreset: "studio",
    syncOffsetMs: 0,
    isPreviewingMix: false,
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

  async function fetchJsonWithTimeout(url, timeoutMs = 4800) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { signal: ctrl.signal });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } finally {
      clearTimeout(timer);
    }
  }

  /* ==================== IndexedDB Storage ==================== */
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

  function idbGetAll(store) {
    return new Promise((resolve) => {
      if (!state.db) return resolve([]);
      const req = state.db.transaction(store, "readonly").objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  function idbPut(store, value) {
    return new Promise((resolve, reject) => {
      if (!state.db) return resolve();
      const req = state.db.transaction(store, "readwrite").objectStore(store).put(value);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  function idbDelete(store, id) {
    return new Promise((resolve, reject) => {
      if (!state.db) return resolve();
      const req = state.db.transaction(store, "readwrite").objectStore(store).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  /* ==================== Navigation & Status Helpers ==================== */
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

  /* ==================== Bilingual Song Cards ==================== */
  function renderSongThumbHtml(song) {
    if (song.coverUrl) {
      return `<img class="song-thumb" src="${escapeHtml(song.coverUrl)}" alt="${escapeHtml(song.titleEn || song.title)}" loading="lazy" />`;
    }
    return `<div class="song-thumb" style="background:${song.coverGradient || "linear-gradient(135deg,#e91e8c,#f5c14b)"}">${song.coverEmoji || "🎵"}</div>`;
  }

  function songCardHtml(song, group) {
    let badgeCls = "badge-full-green";
    let badgeTxt = "FULL SONG • 3–5 Min";
    let singBtnTxt = "✅ Select Full Song";
    if (song.sourceType === "synth") {
      badgeCls = "badge-synth";
      badgeTxt = "FULL SONG • Instrumental";
      singBtnTxt = "పాడండి 🎤 (Sing)";
    } else if (song.sourceType === "custom") {
      badgeCls = "badge-custom";
      badgeTxt = "FULL SONG • My MP3";
      singBtnTxt = "పాడండి 🎤 (Sing)";
    } else if (song.sourceType === "preview-30s") {
      badgeCls = "badge-clip30";
      badgeTxt = "30 SEC";
      singBtnTxt = "⚡ Sing 30s Clip";
    } else if (song.sourceType === "youtube") {
      badgeCls = "badge-full-green";
      badgeTxt = "FULL SONG • Karaoke";
      singBtnTxt = "✅ Select Full Song";
    }

    const teLine = song.titleTe || song.title;
    const enLine = song.titleEn && song.titleEn !== teLine ? song.titleEn : "";

    return `
      <article class="song-card" data-group="${group}" data-song-id="${escapeHtml(song.id)}">
        <div class="song-card-top">
          ${renderSongThumbHtml(song)}
          <div class="song-meta">
            <h4 class="song-title">
              <span class="song-title-te">${escapeHtml(teLine)}</span>
              ${enLine ? `<span class="song-title-en">(${escapeHtml(enLine)})</span>` : ""}
            </h4>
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
              ? `<button type="button" class="btn btn-sm" data-action="preview" title="Listen">▶ Listen</button>`
              : song.sourceType === "youtube"
              ? `<button type="button" class="btn btn-sm" data-action="sing" title="Play Full Song">▶ Play Full Song</button>`
              : ""
          }
          <button type="button" class="btn btn-sing btn-sm" data-action="sing">${singBtnTxt}</button>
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
      const hay = [s.titleTe, s.titleEn, s.title, s.movie, s.singer, s.category, ...(s.aliases || [])]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function renderAllLibrarySections() {
    const starters = getFilteredStarter();
    $("starterCountMeta").textContent = `${starters.length} track(s)`;
    $("starterSongsGrid").innerHTML = starters.length
      ? starters.map((s) => songCardHtml(s, "starter")).join("")
      : `<div class="empty-box" style="grid-column:1/-1;">స్టార్టర్ లిస్ట్‌లో మ్యాచ్ కాలేదు — పై <strong>Live Search</strong> ఫలితాలు చూడండి లేదా మీ MP3 అప్‌లోడ్ చేయండి!</div>`;

    const q = $("songSearchInput").value.trim().toLowerCase();
    const customs = state.customSongs.filter((s) =>
      !q ? true : String(s.title || "").toLowerCase().includes(q)
    );
    $("customSongsSection").hidden = customs.length === 0 && state.category !== "Custom";
    $("customSongsMeta").textContent = `${customs.length} track(s)`;
    $("customSongsGrid").innerHTML = customs.length
      ? customs.map((s) => songCardHtml(s, "custom")).join("")
      : `<div class="empty-box" style="grid-column:1/-1;">ఇంకా MP3లు అప్‌లోడ్ చేయలేదు. <strong>+ Upload Full MP3 / Karaoke</strong> బటన్ నొక్కండి!</div>`;

    const hasResults = state.apiSongsFull.length || state.apiSongsClips.length;
    if (hasResults) {
      $("apiResultsSection").hidden = false;
      $("fullSongsCount").textContent = String(state.apiSongsFull.length);
      $("clipsSongsCount").textContent = String(state.apiSongsClips.length);
      $("apiResultsGridFull").innerHTML = state.apiSongsFull.length
        ? state.apiSongsFull.map((s) => songCardHtml(s, "api-full")).join("")
        : `<div class="empty-box" style="grid-column:1/-1;">No full songs found yet. Try the <strong>⚡ 30-Sec Quick Clips</strong> tab or upload your own MP3!</div>`;
      $("apiResultsGridClips").innerHTML = state.apiSongsClips.length
        ? state.apiSongsClips.map((s) => songCardHtml(s, "api-clips")).join("")
        : `<div class="empty-box" style="grid-column:1/-1;">No 30-second previews found for this search. Use <strong>🎵 Full Songs</strong> above!</div>`;
      applyDualSearchTabUI(state.activeSearchTab);
    }
  }

  function applyDualSearchTabUI(tab) {
    state.activeSearchTab = tab === "clips" ? "clips" : "full";
    document.querySelectorAll("[data-stab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.stab === state.activeSearchTab);
    });
    const gf = $("apiResultsGridFull");
    const gc = $("apiResultsGridClips");
    if (gf) gf.hidden = state.activeSearchTab !== "full";
    if (gc) gc.hidden = state.activeSearchTab !== "clips";
  }

  function findSong(group, id) {
    if (group === "starter") return state.starterSongs.find((s) => s.id === id);
    if (group === "custom") return state.customSongs.find((s) => s.id === id);
    if (group === "api-full") return state.apiSongsFull.find((s) => s.id === id);
    if (group === "api-clips") return state.apiSongsClips.find((s) => s.id === id);
    return null;
  }

  /* ==================== Multi-Source Full-Length Search (Saavn -> Piped -> YouTube Karaoke) ==================== */
  async function fetchFullSongFromSaavn(query) {
    const endpoints = [
      `https://saavn.dev/api/search/songs?query=${encodeURIComponent(query)}&limit=10`,
      `https://jiosaavn-api-privatecvc2.vercel.app/search/songs?query=${encodeURIComponent(query)}&limit=10`,
    ];
    for (const url of endpoints) {
      try {
        const json = await fetchJsonWithTimeout(url, 4500);
        const list = (json && json.data && json.data.results) || [];
        if (list.length) {
          return list
            .map((t) => {
              const dlArr = t.downloadUrl || [];
              const best = dlArr[dlArr.length - 1] || {};
              const imgArr = t.image || [];
              const img = (imgArr[imgArr.length - 1] || {}).url || (imgArr[imgArr.length - 1] || {}).link || "";
              const streamUrl = best.url || best.link || "";
              if (!streamUrl) return null;
              return {
                id: `saavn-${t.id}`,
                titleTe: t.name || query,
                titleEn: t.name || query,
                title: t.name || query,
                movie: (t.album && t.album.name) || "Telugu Full Track",
                singer:
                  (t.artists && t.artists.primary && t.artists.primary.map((a) => a.name).join(", ")) ||
                  t.primaryArtists ||
                  "Telugu Singer",
                duration: t.duration ? fmtTime(Number(t.duration)) : "Full",
                coverUrl: img,
                fullStreamUrl: streamUrl,
                previewUrl: streamUrl,
                sourceType: "full-stream",
                lyrics: [],
              };
            })
            .filter(Boolean);
        }
      } catch {
        // try next endpoint
      }
    }
    return [];
  }

  /* ==================== Multi-Source FULL-LENGTH Search (NO 30s Previews!) ==================== */
  const PIPED_HOSTS = [
    "https://pipedapi.kavin.rocks",
    "https://pipedapi.adminforge.de",
    "https://pipedapi.tokhmi.xyz",
    "https://api.piped.projectsegfau.lt",
  ];

  const INVIDIOUS_HOSTS = [
    "https://inv.nadeko.net",
    "https://vid.puffyan.us",
  ];

  async function searchPipedVideos(query, limit = 12) {
    for (const host of PIPED_HOSTS) {
      try {
        const json = await fetchJsonWithTimeout(
          `${host}/search?q=${encodeURIComponent(query)}&filter=videos`,
          4200
        );
        const items = (json && json.items) || [];
        const valid = items
          .map((it) => {
            if (!it || !it.url) return null;
            const m = it.url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
            if (!m) return null;
            return {
              videoId: m[1],
              title: it.title || query,
              uploader: it.uploaderName || "YouTube Karaoke",
              durationSec: Number(it.duration) || 0,
              thumb: it.thumbnail || "",
            };
          })
          .filter((x) => x && (x.durationSec === 0 || x.durationSec >= 75)); // never pick short clips!
        if (valid.length) return valid.slice(0, limit);
      } catch {
        // try next Piped instance
      }
    }
    // Fallback to Invidious public search instances
    for (const host of INVIDIOUS_HOSTS) {
      try {
        const items = await fetchJsonWithTimeout(
          `${host}/api/v1/search?q=${encodeURIComponent(query)}&type=video`,
          4200
        );
        if (!Array.isArray(items)) continue;
        const valid = items
          .map((it) => {
            if (!it || !it.videoId) return null;
            const thumb = (it.videoThumbnails && it.videoThumbnails[0] && it.videoThumbnails[0].url) || "";
            return {
              videoId: it.videoId,
              title: it.title || query,
              uploader: it.author || "YouTube Karaoke",
              durationSec: Number(it.lengthSeconds) || 0,
              thumb,
            };
          })
          .filter((x) => x && (x.durationSec === 0 || x.durationSec >= 75));
        if (valid.length) return valid.slice(0, limit);
      } catch {
        // continue
      }
    }
    return [];
  }

  async function searchItunesClips(query, limit = 15) {
    try {
      const json = await fetchJsonWithTimeout(
        `https://itunes.apple.com/search?term=${encodeURIComponent(query + " telugu")}&country=IN&media=music&entity=song&limit=${limit}`,
        5000
      );
      const list = (json && json.results) || [];
      return list
        .filter((t) => t && t.previewUrl)
        .map((t) => ({
          id: `clip30-${t.trackId}`,
          titleTe: t.trackName || query,
          titleEn: t.trackName || query,
          title: t.trackName || query,
          movie: t.collectionName || "Telugu Quick Clip",
          singer: t.artistName || "Telugu Artist",
          duration: "0:30",
          durationSec: 30,
          coverUrl: (t.artworkUrl100 || "").replace("100x100", "200x200"),
          previewUrl: t.previewUrl,
          sourceType: "preview-30s",
          lyrics: [],
        }));
    } catch {
      return [];
    }
  }

  async function searchPipedKaraokeVideo(query) {
    const hits = await searchPipedVideos(`${query} telugu karaoke with lyrics`, 5);
    return hits[0] || null;
  }

  async function performMultiSourceSearch(rawQuery) {
    const query = rawQuery.trim();
    if (!query) {
      state.apiSongsFull = [];
      state.apiSongsClips = [];
      $("apiResultsSection").hidden = true;
      renderAllLibrarySections();
      return;
    }

    $("apiResultsSection").hidden = false;
    $("apiResultsMeta").textContent = `Searching Full Songs & 30-Sec Quick Clips for "${query}"...`;
    $("apiResultsGridFull").innerHTML = `<div class="empty-box" style="grid-column:1/-1;">⏳ పూర్తి తెలుగు పాటలు (3–5 నిమిషాలు) వెతుకుతున్నాము...</div>`;
    $("apiResultsGridClips").innerHTML = `<div class="empty-box" style="grid-column:1/-1;">⏳ 30-సెకన్ల త్వరిత క్లిప్స్ వెతుకుతున్నాము...</div>`;

    // Match curated library songs from songs.js in English or Telugu script
    const qLower = query.toLowerCase();
    const curatedHits = state.starterSongs
      .filter((s) => {
        const hay = [s.titleTe, s.titleEn, s.title, s.movie, s.singer, ...(s.aliases || [])]
          .join(" ")
          .toLowerCase();
        return hay.includes(qLower);
      })
      .map((s) => ({ ...s, id: `curated-hit-${s.id}` }));

    // Run Tab 1 (Full Songs: Saavn + Piped/Invidious) AND Tab 2 (30-Sec iTunes Clips) in parallel!
    const [saavnHits, ytHits, clipHits] = await Promise.all([
      fetchFullSongFromSaavn(`${query} telugu`),
      searchPipedVideos(`${query} telugu song`, 10),
      searchItunesClips(query, 15),
    ]);

    let fullList = [...curatedHits, ...saavnHits];
    if (ytHits.length) {
      ytHits.forEach((v) => {
        fullList.push({
          id: `yt-${v.videoId}`,
          titleTe: v.title,
          titleEn: v.title,
          title: v.title,
          movie: "Full YouTube Track",
          singer: v.uploader,
          duration: v.durationSec ? fmtTime(v.durationSec) : "3–5 min",
          durationSec: v.durationSec || 240,
          coverUrl: v.thumb,
          videoId: v.videoId,
          searchQuery: `${query} Telugu song`,
          sourceType: "youtube",
          lyrics: [],
        });
      });
    }

    // Guaranteed YouTube built-in search embed fallback so Tab 1 always has a playable full song!
    if (!fullList.length) {
      fullList.push({
        id: `yt-search-${Date.now()}`,
        titleTe: query,
        titleEn: `${query} (Full Telugu Song)`,
        title: `${query} — Full Telugu Song`,
        movie: "YouTube Built-In Full Search Player",
        singer: "Complete 3–5 min Track",
        duration: "3–5 min",
        coverEmoji: "🎬",
        coverGradient: "linear-gradient(135deg, #15803d 0%, #0f4c5c 100%)",
        searchQuery: `${query} Telugu song`,
        sourceType: "youtube",
        lyrics: [],
      });
    }

    state.apiSongsFull = fullList;
    state.apiSongsClips = clipHits;
    $("apiResultsMeta").textContent = `Found ${fullList.length} Full Song(s) & ${clipHits.length} Quick 30-Sec Clip(s) for "${query}"`;
    applyDualSearchTabUI("full");
    renderAllLibrarySections();
  }

  function stopSongCardPreview() {
    if (state.previewAudioEl) {
      state.previewAudioEl.pause();
      state.previewAudioEl = null;
    }
    if (state.previewBtnEl) {
      state.previewBtnEl.textContent = "▶ Listen";
      state.previewBtnEl = null;
    }
  }

  /* ==================== Auto-Fetch Synced Lyrics via LRCLIB API ==================== */
  function parseLrcLyrics(raw) {
    const lines = String(raw || "").split(/\r?\n/);
    const out = [];
    for (const ln of lines) {
      const m = ln.match(/^\[(\d{1,2}):(\d{2}(?:\.\d+)?)\]\s*(.*)$/);
      if (m) {
        const text = m[3].trim();
        if (text) out.push({ time: Number(m[1]) * 60 + Number(m[2]), te: text, en: "" });
      } else if (ln.trim()) {
        out.push({ time: null, te: ln.trim(), en: "" });
      }
    }
    return out;
  }

  /* ==================== Strict Telugu-Only LRCLIB Lyrics Fetcher ==================== */
  const HAS_TELUGU_SCRIPT = /[\u0C00-\u0C7F]/;
  const HAS_TAMIL_SCRIPT = /[\u0B80-\u0BFF]/;

  function isTamilEntry(entry) {
    if (!entry) return true;
    const text = `${entry.syncedLyrics || ""} ${entry.plainLyrics || ""}`;
    if (HAS_TAMIL_SCRIPT.test(text)) return true; // Strictly REJECT Tamil Unicode!
    const meta = `${entry.trackName || ""} ${entry.albumName || ""} ${entry.artistName || ""}`.toLowerCase();
    if (/\btamil\b/.test(meta) && !/\btelugu\b/.test(meta)) return true;
    return false;
  }

  function isTeluguFriendlyMatch(entry, movieLower, artistLower) {
    const meta = `${entry.trackName || ""} ${entry.albumName || ""} ${entry.artistName || ""}`.toLowerCase();
    if (meta.includes("telugu")) return true;
    if (movieLower && movieLower.length >= 4 && meta.includes(movieLower)) return true;
    if (artistLower && artistLower.length >= 4 && meta.includes(artistLower)) return true;
    return false;
  }

  async function autoFetchLyricsForSong(song) {
    const badge = $("lyricsSourceBadge");
    const qTitle = (song.titleEn || song.title || "").replace(/\([^)]*\)/g, "").trim();
    const movieClean = (song.movie || "").replace(/Telugu|Full|Karaoke|Track|Hit|Classics/gi, "").trim();
    const qArtist = (song.singer || "").split(/[,•]/)[0].trim();

    // Update one-tap Google Telugu Lyrics helper button URL!
    const gBtn = $("googleTeluguLyricsBtn");
    if (gBtn) {
      gBtn.href = `https://www.google.com/search?q=${encodeURIComponent((qTitle || song.titleTe || "song") + " telugu lyrics")}`;
    }

    if (song.sourceType === "synth" && song.lyrics && song.lyrics.length) {
      state.activeLyrics = song.lyrics.map((l) => ({ time: null, te: l.te, en: l.en || "" }));
      badge.textContent = "✨ Built-in Telugu + English Lyrics";
      renderStageLyrics();
      return;
    }
    if (song.sourceType === "custom" && song.lyrics && song.lyrics.length) {
      state.activeLyrics = song.lyrics.map((l) => ({ time: null, te: l.te, en: l.en || "" }));
      badge.textContent = "📂 Custom Lyrics — tap Paste / Edit to update";
      renderStageLyrics();
      return;
    }

    badge.textContent = "🔍 Searching strictly Telugu lyrics (blocking Tamil versions)...";

    const queries = [];
    if (qTitle && movieClean) queries.push(`${qTitle} ${movieClean} telugu`);
    if (qTitle) queries.push(`${qTitle} telugu`);
    if (qTitle && qArtist) queries.push(`${qTitle} ${qArtist}`);

    const collected = [];
    const seenIds = new Set();
    for (const q of queries) {
      try {
        const arr = await fetchJsonWithTimeout(
          `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`,
          4500
        );
        if (Array.isArray(arr)) {
          for (const item of arr) {
            if (!item || seenIds.has(item.id)) continue;
            seenIds.add(item.id);
            if (!isTamilEntry(item)) collected.push(item);
          }
        }
      } catch {
        // continue to next query
      }
      if (collected.some((x) => HAS_TELUGU_SCRIPT.test(x.syncedLyrics || ""))) break;
    }

    const movieLower = movieClean.toLowerCase();
    const artistLower = qArtist.toLowerCase();

    // Priority 1: Telugu Unicode script synced LRC
    let hit = collected.find((x) => x.syncedLyrics && HAS_TELUGU_SCRIPT.test(x.syncedLyrics));
    let modeLabel = "Telugu Script • Synced LRC";

    // Priority 2: Telugu Unicode script plain lyrics
    if (!hit) {
      hit = collected.find((x) => x.plainLyrics && HAS_TELUGU_SCRIPT.test(x.plainLyrics));
      modeLabel = "Telugu Script • Auto-Scroll";
    }
    // Priority 3: English-transliterated synced LRC matching Telugu film/singer (zero Tamil!)
    if (!hit) {
      hit = collected.find((x) => x.syncedLyrics && isTeluguFriendlyMatch(x, movieLower, artistLower));
      modeLabel = "Telugu Song (English Script) • Synced LRC";
    }
    // Priority 4: English-transliterated plain matching Telugu film/singer (zero Tamil!)
    if (!hit) {
      hit = collected.find((x) => x.plainLyrics && isTeluguFriendlyMatch(x, movieLower, artistLower));
      modeLabel = "Telugu Song (English Script) • Auto-Scroll";
    }

    if (hit && hit.syncedLyrics) {
      state.activeLyrics = parseLrcLyrics(hit.syncedLyrics);
      badge.textContent = `✅ ${modeLabel} (${state.activeLyrics.length} lines • Tamil blocked)`;
    } else if (hit && hit.plainLyrics) {
      state.activeLyrics = parseLrcLyrics(hit.plainLyrics);
      badge.textContent = `📝 ${modeLabel} (${state.activeLyrics.length} lines • use Scroll Speed)`;
    } else {
      state.activeLyrics = [
        { time: null, te: `🎶 ${song.titleTe || song.title}`, en: "No verified Telugu lyrics in LRCLIB (Tamil versions were automatically blocked)." },
        { time: null, te: "🔍 పై 'Search Google Telugu Lyrics ↗' నొక్కి తెలుగు లిరిక్స్ కాపీ చేసి పేస్ట్ చేయండి!", en: "Tap 'Search Google Telugu Lyrics ↗' then 'Paste / Edit Lyrics' — or sing directly with the Karaoke video above!" },
      ];
      badge.textContent = "🛡️ No verified Telugu lyrics in LRCLIB (Tamil skipped)";
    }
    state.activeLineIdx = -1;
    renderStageLyrics();
  }

  /* ==================== Real-Time Web Audio Vocal Remover Graph ==================== */
  /**
   * Connects sourceNode -> stereo ChannelSplitter(2) -> Left + Inverted Right (-1)
   * through a 150Hz lowshelf Bass & Drum Boost filter, crossfading smoothly
   * between Original (0%) and Pure Phase-Cancelled Karaoke (100%).
   */
  function buildVocalRemoverBus(ctx, sourceNode, destNode, strengthPct) {
    const s = Math.max(0, Math.min(1, (strengthPct || 0) / 100));

    // Path A: Original full song
    const dryGain = ctx.createGain();
    dryGain.gain.value = 1 - s;
    sourceNode.connect(dryGain);
    dryGain.connect(destNode);

    // Path B: Center-Channel Phase Cancellation (L - R) + 150Hz Bass Boost!
    const splitter = ctx.createChannelSplitter(2);
    const invRight = ctx.createGain();
    invRight.gain.value = -1;
    const sumNode = ctx.createGain();
    sumNode.gain.value = 0.9;

    const bassShelf = ctx.createBiquadFilter();
    bassShelf.type = "lowshelf";
    bassShelf.frequency.value = 150;
    bassShelf.gain.value = 6.5 * s;

    const wetGain = ctx.createGain();
    wetGain.gain.value = s;

    sourceNode.connect(splitter);
    splitter.connect(sumNode, 0);          // Left channel (+1)
    splitter.connect(invRight, 1);         // Right channel -> invert (-1)
    invRight.connect(sumNode);             // Sum: L + (-R) cancels center-panned vocals!
    sumNode.connect(bassShelf);
    bassShelf.connect(wetGain);
    wetGain.connect(destNode);

    return { dryGain, wetGain, bassShelf };
  }

  function updateVocalRemoverUI() {
    const pct = state.vocalRemoverOn ? state.vrStrength : 0;
    $("vrStrengthVal").textContent = `${state.vrStrength}%`;
    $("vrStrengthSlider").value = String(state.vrStrength);
    $("mixerVrSlider").value = String(pct);
    $("mixerVrVal").textContent = `${pct}%`;

    const btn = $("vocalRemoverToggleBtn");
    btn.classList.toggle("is-on", state.vocalRemoverOn);
    btn.textContent = state.vocalRemoverOn
      ? `ON — ${state.vrStrength === 100 ? "Pure Karaoke" : "Vocal Reduced"}`
      : "OFF — Original Singer";

    if (state.liveVrNodes && state.audioCtx) {
      const s = pct / 100;
      const now = state.audioCtx.currentTime;
      try {
        state.liveVrNodes.dryGain.gain.setValueAtTime(1 - s, now);
        state.liveVrNodes.wetGain.gain.setValueAtTime(s, now);
        state.liveVrNodes.bassShelf.gain.setValueAtTime(6.5 * s, now);
      } catch {
        state.liveVrNodes.dryGain.gain.value = 1 - s;
        state.liveVrNodes.wetGain.gain.value = s;
        state.liveVrNodes.bassShelf.gain.value = 6.5 * s;
      }
    }
  }

  /* ==================== Custom Full-Length MP3 Upload & Delete ==================== */
  async function handleCustomMp3Upload(file) {
    if (!file) return;
    const title = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Custom Karaoke Track";
    let durStr = "Full";
    try {
      const arr = await file.arrayBuffer();
      const buf = await ensureAudioCtx().decodeAudioData(arr.slice(0));
      durStr = fmtTime(buf.duration);
    } catch {
      // keep fallback
    }

    const item = {
      id: `custom-${Date.now()}`,
      titleTe: title,
      titleEn: "Uploaded Full Song",
      title,
      movie: "Family Custom Upload",
      singer: "Full Stereo Audio",
      duration: durStr,
      category: "Custom",
      coverEmoji: "💿",
      coverGradient: "linear-gradient(135deg, #c9921e 0%, #e91e8c 100%)",
      sourceType: "custom",
      blob: file,
      createdAt: Date.now(),
      lyrics: [],
    };
    try {
      await idbPut(STORE_CUSTOM, item);
      state.customSongs.unshift(item);
      renderAllLibrarySections();
      alert(`✅ "${title}" uploaded! Tap "పాడండి 🎤" to use the real-time Vocal Remover & full studio mixer.`);
    } catch {
      alert("Could not save audio file (browser storage may be full).");
    }
  }

  async function deleteCustomSong(id) {
    const song = state.customSongs.find((s) => s.id === id);
    if (!song || !confirm(`Delete uploaded song "${song.title}"?`)) return;
    try {
      await idbDelete(STORE_CUSTOM, id);
      state.customSongs = state.customSongs.filter((s) => s.id !== id);
      renderAllLibrarySections();
    } catch {
      alert("Could not delete song.");
    }
  }

  /* ==================== Synthesized Built-in Backing Renderer ==================== */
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

  /* ==================== YouTube IFrame Player API + Full-Length Stage Loader ==================== */
  let ytPlayerInstance = null;
  let ytTimePollTimer = null;

  function destroyYtPlayer() {
    if (ytTimePollTimer) { clearInterval(ytTimePollTimer); ytTimePollTimer = null; }
    if (ytPlayerInstance && typeof ytPlayerInstance.destroy === "function") {
      try { ytPlayerInstance.destroy(); } catch {}
      ytPlayerInstance = null;
    }
    const mount = $("youtubePlayerMount");
    if (mount) mount.innerHTML = "";
  }

  function setKaraokeEq(isPlaying, labelText = null) {
    const pill = $("karaokeEqPill");
    const lbl = $("karaokeEqLabel");
    if (pill) pill.classList.toggle("is-idle", !isPlaying);
    if (lbl) {
      lbl.textContent = labelText || (isPlaying
        ? "🎵 Karaoke Music Playing"
        : "🎵 Karaoke Ready — Press Start Singing");
    }
  }

  async function loadYouTubeKaraokeEmbed(song) {
    const queryText = `${song.titleEn || song.title} Telugu Karaoke track`;
    const q = encodeURIComponent(queryText);
    $("openYtSearchLink").href = `https://www.youtube.com/results?search_query=${q}`;

    destroyYtPlayer();
    const mount = $("youtubePlayerMount");
    const fallbackIframe = $("youtubeKaraokeIframe");
    fallbackIframe.hidden = true;
    mount.hidden = false;

    let videoId = song.videoId || null;
    if (!videoId) {
      const hit = await searchPipedKaraokeVideo(song.titleEn || song.title);
      if (hit) {
        videoId = hit.videoId;
        if (hit.durationSec) {
          state.activeDuration = hit.durationSec;
          $("stageTimeLabel").textContent = `0:00 / ${fmtTime(state.activeDuration)}`;
        }
      }
    }

    if (videoId && window.YT && typeof window.YT.Player === "function") {
      $("ytModeCaption").textContent = `🎬 Real Telugu Karaoke track loaded (${state.activeDuration ? fmtTime(state.activeDuration) : "3–5 min"})!`;
      ytPlayerInstance = new window.YT.Player("youtubePlayerMount", {
        videoId,
        playerVars: {
          enablejsapi: 1,
          autoplay: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onReady: (ev) => {
            try {
              ev.target.unMute();
              ev.target.setVolume(Math.round((state.stageMusicVol || 0.9) * 100));
            } catch {}
            const dur = ev.target.getDuration && ev.target.getDuration();
            if (dur && dur > 30) {
              state.activeDuration = dur;
              $("stageTimeLabel").textContent = `0:00 / ${fmtTime(dur)}`;
              $("ytModeCaption").textContent = `🎬 Verified Telugu Karaoke ready (${fmtTime(dur)}) — Music Only!`;
            }
          },
          onStateChange: (ev) => {
            // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
            if (ev.data === 1) setKaraokeEq(true, "🎵 Karaoke Music Playing");
            else if (ev.data === 2 || ev.data === 0) setKaraokeEq(false, "⏸ Karaoke Paused");
          },
        },
      });
      ytTimePollTimer = setInterval(() => {
        if (!ytPlayerInstance || !ytPlayerInstance.getCurrentTime) return;
        try {
          const cur = ytPlayerInstance.getCurrentTime() || 0;
          const dur = (ytPlayerInstance.getDuration && ytPlayerInstance.getDuration()) || state.activeDuration || 240;
          if (dur > 30) state.activeDuration = dur;
          if (!state.isRecording && cur > 0.2) {
            $("stageProgFill").style.width = `${Math.min(100, (cur / dur) * 100).toFixed(1)}%`;
            $("stageTimeLabel").textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
            const hasTimes = state.activeLyrics.some((l) => l.time !== null && !isNaN(l.time));
            if (hasTimes) {
              let idx = 0;
              for (let i = 0; i < state.activeLyrics.length; i++) {
                if (state.activeLyrics[i].time !== null && state.activeLyrics[i].time <= cur) idx = i;
              }
              highlightStageLine(idx);
            }
          }
        } catch {}
      }, 400);
    } else {
      mount.hidden = true;
      fallbackIframe.hidden = false;
      fallbackIframe.src = videoId
        ? `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&autoplay=1&enablejsapi=1`
        : `https://www.youtube.com/embed?listType=search&list=${q}&autoplay=1`;
      $("ytModeCaption").textContent = "🎬 Full-Length YouTube Karaoke track loaded with autoplay!";
      setKaraokeEq(true, "🎵 Karaoke Music Loaded");
    }
  }

  function applyStageModeUI(mode) {
    state.stageMode = mode;
    const isYt = mode === "youtube-karaoke";
    $("modeVocalRemoverBtn").classList.toggle("active", !isYt);
    $("modeKaraokeYtBtn").classList.toggle("active", isYt);
    $("youtubeKaraokeWrap").hidden = !isYt;
    $("vocalRemoverBox").hidden = isYt;

    if (isYt && state.activeSong) {
      loadYouTubeKaraokeEmbed(state.activeSong);
      setStageStatus("🎤 Full-Length Telugu Karaoke Track active (NO 30s previews)! Play above & tap <strong>పాడండి / Record</strong>.");
      $("startRecordBtn").disabled = false;
    } else if (!isYt && state.activeSourceLabel) {
      destroyYtPlayer();
      setStageStatus(state.activeSourceLabel);
    }
  }

  async function openSingingStage(song) {
    stopAllStageAudio();
    stopMixPreview();
    destroyYtPlayer();
    state.activeSong = song;
    state.activeMusicBuffer = null;
    state.activeMusicFallbackUrl = "";
    state.activeLyrics = [];
    state.activeLineIdx = -1;
    state.vocalBlob = null;
    state.vocalBuffer = null;
    state.activeSourceLabel = "";
    state.activeDuration = song.durationSec || 240;

    const stThumb = $("stageThumb");
    if (song.coverUrl) {
      stThumb.innerHTML = `<img src="${escapeHtml(song.coverUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" />`;
      stThumb.style.background = "transparent";
    } else {
      stThumb.textContent = song.coverEmoji || "🎤";
      stThumb.style.background = song.coverGradient || "linear-gradient(135deg,#e91e8c,#f5c14b)";
    }
    $("stageSongTitle").textContent = song.titleTe && song.titleEn && song.titleTe !== song.titleEn
      ? `${song.titleTe} (${song.titleEn})`
      : song.titleTe || song.title;
    $("stageSongSub").textContent = `${song.movie || ""}${song.singer ? " • " + song.singer : ""}`;
    $("stageProgFill").style.width = "0%";
    $("stageTimeLabel").textContent = `0:00 / ${song.duration || "--:--"}`;
    $("startRecordBtn").disabled = true;
    $("pauseResumeBtn").disabled = true;
    $("restartSongBtn").disabled = true;
    $("finishAndMixBtn").disabled = true;
    $("stageDiscardBtn").disabled = true;
    $("pasteLyricsDrawer").hidden = true;

    state.vocalRemoverOn = song.sourceType === "custom" || song.sourceType === "full-stream";
    state.vrStrength = state.vocalRemoverOn ? 85 : 0;
    updateVocalRemoverUI();

    renderStageLyrics();
    drawIdleVisualizer();
    showView("stageView");
    setStageStatus("⏳ Loading full-length Telugu track & Telugu-only lyrics...");

    // Start strict Telugu-only LRCLIB auto-fetch in parallel
    autoFetchLyricsForSong(song);

    try {
      const ctx = ensureAudioCtx();
      if (song.sourceType === "synth") {
        state.activeMusicBuffer = await renderSynthToBuffer(song.synth);
        state.activeDuration = state.activeMusicBuffer.duration;
        state.activeSourceLabel = "🎶 Built-in instrumental ready (no vocals!). Tap <strong>పాడండి / Record</strong>.";
        applyStageModeUI("vocal-remover");
      } else if (song.sourceType === "custom" && song.blob) {
        const arr = await song.blob.arrayBuffer();
        state.activeMusicBuffer = await ctx.decodeAudioData(arr.slice(0));
        state.activeDuration = state.activeMusicBuffer.duration;
        state.activeSourceLabel = `📂 Full song loaded (${fmtTime(state.activeDuration)})! Toggle <strong>Vocal Remover</strong> & sing.`;
        applyStageModeUI("vocal-remover");
      } else if (song.sourceType === "preview-30s" && song.previewUrl) {
        try {
          const r = await fetch(song.previewUrl, { mode: "cors" });
          if (!r.ok) throw new Error("CORS");
          const blob = await r.blob();
          const arr = await blob.arrayBuffer();
          state.activeMusicBuffer = await ctx.decodeAudioData(arr.slice(0));
          state.activeDuration = state.activeMusicBuffer.duration;
          state.activeSourceLabel = `⚡ 30-Sec Quick Clip loaded (${fmtTime(state.activeDuration)})! Switch to Full Songs tab anytime for the complete 3–5 min track.`;
          applyStageModeUI("vocal-remover");
        } catch {
          state.activeMusicFallbackUrl = song.previewUrl;
          state.activeDuration = 30;
          state.activeSourceLabel = "⚡ 30-Sec Quick Clip ready! Tap <strong>Start Singing &amp; Record</strong>.";
          applyStageModeUI("vocal-remover");
        }
      } else if (song.sourceType === "full-stream" && song.fullStreamUrl) {
        try {
          const r = await fetch(song.fullStreamUrl, { mode: "cors" });
          if (!r.ok) throw new Error("CORS");
          const arr = await r.arrayBuffer();
          state.activeMusicBuffer = await ctx.decodeAudioData(arr.slice(0));
          state.activeDuration = state.activeMusicBuffer.duration;
          state.activeSourceLabel = `🎧 Full ${fmtTime(state.activeDuration)} song ready with real-time <strong>Vocal Remover</strong>!`;
          applyStageModeUI("vocal-remover");
        } catch {
          state.activeMusicFallbackUrl = song.fullStreamUrl;
          state.activeSourceLabel = "🎧 Full-length song stream ready! (For best Vocal Remover cancellation, upload MP3 from device or switch to Karaoke Video tab.)";
          applyStageModeUI("vocal-remover");
        }
      } else {
        // Commercial Telugu movie hits / YouTube songs -> ALWAYS load FULL 3-5 min YouTube Karaoke Track (NO 30s previews ever!)
        state.activeSourceLabel = "🎵 Tip: Upload a local full MP3 file to use the real-time Web Audio Vocal Remover, or sing with the full 3–5 min YouTube Karaoke tab!";
        applyStageModeUI("youtube-karaoke");
        $("stageTimeLabel").textContent = `0:00 / ${song.duration || "~4:00"}`;
        $("startRecordBtn").disabled = false;
        return;
      }

      setStageStatus(state.activeSourceLabel);
      $("stageTimeLabel").textContent = `0:00 / ${fmtTime(state.activeDuration)}`;
      $("startRecordBtn").disabled = false;
    } catch {
      applyStageModeUI("youtube-karaoke");
      $("startRecordBtn").disabled = false;
    }
  }

  function renderStageLyrics() {
    const showEn = $("showTranslitCheck").checked;
    const box = $("lyricsStage");
    if (!state.activeLyrics.length) {
      box.innerHTML = `<div class="empty-box">⏳ Loading synced lyrics... or tap <strong>✏️ Paste / Edit Lyrics</strong>.</div>`;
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
    if (lines[clamped]) lines[clamped].scrollIntoView({ behavior: "smooth", block: "center" });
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

  function estimatePitch(buf, sr) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);
    if (rms < 0.015) return null;
    let bestOff = -1, bestCorr = 0;
    const maxOff = Math.min(Math.floor(sr / 85), Math.floor(buf.length / 2));
    const minOff = Math.max(16, Math.floor(sr / 900));
    for (let off = minOff; off < maxOff; off++) {
      let corr = 0;
      for (let i = 0; i < maxOff; i += 2) corr += buf[i] * buf[i + off];
      if (corr > bestCorr) { bestCorr = corr; bestOff = off; }
    }
    return bestOff > 0 && bestCorr > 0.25 ? Math.round(sr / bestOff) : null;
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

      const bars = 48;
      const step = Math.floor(fd.length / bars);
      const bw = c.width / bars;
      for (let i = 0; i < bars; i++) {
        const bh = Math.max(3, (fd[i * step] / 255) * (c.height - 8));
        const grad = g.createLinearGradient(0, c.height, 0, c.height - bh);
        grad.addColorStop(0, "rgba(233,30,140,0.45)");
        grad.addColorStop(1, "rgba(245,193,75,0.68)");
        g.fillStyle = grad;
        g.fillRect(i * bw + 2, c.height - bh, bw - 4, bh);
      }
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

      const hz = state.isPaused ? null : estimatePitch(td, state.audioCtx ? state.audioCtx.sampleRate : 44100);
      $("livePitchReadout").textContent = state.isPaused ? "Paused" : hz ? `Pitch ~${hz} Hz 🎵` : "Listening...";
      state.vizRafId = requestAnimationFrame(draw);
    };
    state.vizRafId = requestAnimationFrame(draw);
  }

  /* ==================== Recording & Sync ==================== */
  async function runCountdown() {
    const ov = $("countdownOverlay");
    ov.hidden = false;
    for (const lbl of ["3", "2", "1", "పాడండి! 🎤"]) {
      ov.textContent = lbl;
      await new Promise((r) => setTimeout(r, 680));
    }
    ov.hidden = true;
  }

  function startMusicAt(offsetSec) {
    stopMusicOnly();
    // 1. If in YouTube Karaoke Mode -> UNMUTE, set volume, seek & PLAY immediately!
    if (state.stageMode === "youtube-karaoke") {
      if (ytPlayerInstance && typeof ytPlayerInstance.playVideo === "function") {
        try {
          ytPlayerInstance.unMute();
          ytPlayerInstance.setVolume(Math.round((state.stageMusicVol || 0.9) * 100));
          ytPlayerInstance.seekTo(Math.max(0, offsetSec), true);
          ytPlayerInstance.playVideo();
          setKaraokeEq(true, "🎵 Karaoke Music Playing");
        } catch {}
      } else {
        setKaraokeEq(true, "🎵 Karaoke Music Ready — Tap Play in Video");
      }
      return;
    }

    // 2. Web Audio Synth or Uploaded MP3 (with real-time Vocal Remover + Stage Music Volume!)
    const ctx = ensureAudioCtx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (state.activeMusicBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = state.activeMusicBuffer;
      const mGain = ctx.createGain();
      mGain.gain.value = state.stageMusicVol != null ? state.stageMusicVol : 0.9;
      mGain.connect(ctx.destination);
      const vrPct = state.vocalRemoverOn ? state.vrStrength : 0;
      state.liveVrNodes = buildVocalRemoverBus(ctx, src, mGain, vrPct);
      state.stageMusicGain = mGain;
      src.start(0, Math.max(0, offsetSec));
      state.musicSrcNode = src;
      setKaraokeEq(true, state.vocalRemoverOn ? "🎵 Karaoke (Original Singer Removed) Playing" : "🎵 Backing Music Playing");
    } else if (state.activeMusicFallbackUrl) {
      const el = new Audio();
      el.crossOrigin = "anonymous";
      el.src = state.activeMusicFallbackUrl;
      el.volume = Math.max(0, Math.min(1, state.stageMusicVol || 0.9));
      el.currentTime = Math.max(0, offsetSec);
      el.play().catch(() => {});
      state.activeMusicFallbackEl = el;
      setKaraokeEq(true, "🎵 Backing Music Playing");
    }
  }

  function stopMusicOnly() {
    if (ytPlayerInstance && typeof ytPlayerInstance.pauseVideo === "function") {
      try { ytPlayerInstance.pauseVideo(); } catch {}
    }
    if (state.musicSrcNode) {
      try { state.musicSrcNode.stop(); } catch {}
      state.musicSrcNode = null;
    }
    state.stageMusicGain = null;
    state.liveVrNodes = null;
    if (state.activeMusicFallbackEl) {
      state.activeMusicFallbackEl.pause();
      state.activeMusicFallbackEl = null;
    }
    setKaraokeEq(false, "🎵 Karaoke Ready — Press Start Singing");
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
      $("stageProgFill").style.width = `${Math.min(100, (elapsed / dur) * 100).toFixed(1)}%`;
      $("stageTimeLabel").textContent = `${fmtTime(elapsed)} / ${fmtTime(dur)}`;

      // LRC timestamped lyrics OR auto-scroll speed fallback!
      if (state.activeLyrics.length) {
        const hasTimes = state.activeLyrics.some((l) => l.time !== null && !isNaN(l.time));
        if (hasTimes) {
          let active = 0;
          for (let i = 0; i < state.activeLyrics.length; i++) {
            if (state.activeLyrics[i].time !== null && state.activeLyrics[i].time <= elapsed) {
              active = i;
            }
          }
          highlightStageLine(active);
        } else {
          const eff = (elapsed * state.lyricsAutoScrollSpeed) / dur;
          highlightStageLine(Math.floor(eff * state.activeLyrics.length));
        }
      }
      if (state.stageMode !== "youtube-karaoke" && elapsed >= dur) {
        finishAndOpenMixer();
        return;
      }
    }
    state.rafId = requestAnimationFrame(runStageProgress);
  }

  async function startSingingRecording() {
    if (!state.activeSong) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStageStatus("⚠️ Your browser does not support microphone recording. Try Chrome, Edge, or Safari.", "is-live");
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
          ? "⚠️ Microphone permission denied. Please allow Microphone access in your browser bar and try again."
          : "⚠️ Could not access your microphone. Make sure a mic/earphones are connected.",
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

    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]
      .find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";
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
    setStageStatus("🔴 RECORDING LIVE — Follow the glowing Telugu lyrics & sing with joy!", "is-live");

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
      setStageStatus("⏸ Paused — tap <strong>Resume</strong> or <strong>Finish &amp; Mix</strong>.");
    } else {
      state.recStartedAt = performance.now();
      state.isPaused = false;
      startMusicAt(state.pausedAtElapsed);
      if (state.mediaRecorder.state === "paused") state.mediaRecorder.resume();
      $("pauseResumeBtn").textContent = "⏸ Pause";
      setStageStatus("🔴 RECORDING LIVE — Keep singing!", "is-live");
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
    setStageStatus("🗑️ Take discarded. Ready to sing again!");
    if (goToStage) showView("stageView");
  }

  function finishAndOpenMixer() {
    if (!state.mediaRecorder) return;
    const rec = state.mediaRecorder;
    stopMusicOnly();
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    if (state.vizRafId) { cancelAnimationFrame(state.vizRafId); state.vizRafId = null; }

    const finalize = async () => {
      if (state.micStream) {
        state.micStream.getTracks().forEach((t) => t.stop());
        state.micStream = null;
      }
      state.isRecording = false;
      state.isPaused = false;
      $("startRecordBtn").classList.remove("is-live");

      state.vocalBlob = new Blob(state.recChunks, { type: rec.mimeType || "audio/webm" });
      try {
        const arr = await state.vocalBlob.arrayBuffer();
        state.vocalBuffer = await ensureAudioCtx().decodeAudioData(arr.slice(0));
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

  /* ==================== Studio Audio Mixer Console ==================== */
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
      eq.type = "lowshelf"; eq.frequency.value = 340; eq.gain.value = 5.5;
    } else if (preset === "hall") {
      eq.type = "peaking"; eq.frequency.value = 2600; eq.Q.value = 1.0; eq.gain.value = 3.0;
    } else {
      eq.type = "peaking"; eq.frequency.value = 3400; eq.Q.value = 1.2; eq.gain.value = 3.5;
    }

    const dryGain = ctx.createGain();
    const wetGain = ctx.createGain();
    const conv = ctx.createConvolver();
    if (preset === "hall") {
      conv.buffer = createReverbImpulse(ctx, 2.3, 2.2);
      dryGain.gain.value = 0.85 * vol; wetGain.gain.value = 0.55 * vol;
    } else if (preset === "warm") {
      conv.buffer = createReverbImpulse(ctx, 1.3, 3.0);
      dryGain.gain.value = 0.92 * vol; wetGain.gain.value = 0.28 * vol;
    } else {
      conv.buffer = createReverbImpulse(ctx, 0.55, 4.5);
      dryGain.gain.value = 1.0 * vol; wetGain.gain.value = 0.1 * vol;
    }

    inputNode.connect(hp);
    hp.connect(eq);
    eq.connect(dryGain);
    eq.connect(conv);
    conv.connect(wetGain);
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
    $("mixerSongTitle").textContent = song.titleTe || song.title;
    $("mixerSongSub").textContent = state.activeMusicBuffer
      ? "Full Web Audio mix + Vocal Remover + 150Hz bass boost ready!"
      : "Vocal FX mix ready (YouTube/remote preview audio cannot be mixed offline).";
    const d = Math.max(state.activeMusicBuffer ? state.activeMusicBuffer.duration : 0, state.vocalBuffer ? state.vocalBuffer.duration : 0);
    $("mixerProgFill").style.width = "0%";
    $("mixerTimeLabel").textContent = `0:00 / ${fmtTime(d || 1)}`;
    $("voiceVolSlider").value = String(Math.round(state.voiceVol * 100));
    $("musicVolSlider").value = String(Math.round(state.musicVol * 100));
    $("syncOffsetSlider").value = String(state.syncOffsetMs);
    $("voiceVolVal").textContent = `${Math.round(state.voiceVol * 100)}%`;
    $("musicVolVal").textContent = `${Math.round(state.musicVol * 100)}%`;
    $("syncOffsetVal").textContent = `${state.syncOffsetMs} ms`;
    updateVocalRemoverUI();
    syncFxButtons();
    showView("mixerView");
  }

  function syncFxButtons() {
    document.querySelectorAll("[data-fx]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-fx") === state.fxPreset);
    });
  }

  function stopMixPreview() {
    if (state.mixRafId) { cancelAnimationFrame(state.mixRafId); state.mixRafId = null; }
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
    if (!state.vocalBuffer) { alert("No vocal take recorded yet."); return; }
    const ctx = ensureAudioCtx();
    const baseTime = ctx.currentTime + 0.08;
    const offsetSec = state.syncOffsetMs / 1000;
    const vrPct = state.vocalRemoverOn ? state.vrStrength : 0;

    let mSrc = null, mGain = null, vrBus = null;
    if (state.activeMusicBuffer && state.stageMode !== "youtube-karaoke") {
      mSrc = ctx.createBufferSource();
      mSrc.buffer = state.activeMusicBuffer;
      mGain = ctx.createGain();
      mGain.gain.value = state.musicVol;
      vrBus = buildVocalRemoverBus(ctx, mSrc, mGain, vrPct);
      mGain.connect(ctx.destination);
      mSrc.start(offsetSec < 0 ? baseTime + Math.abs(offsetSec) : baseTime);
    } else if (state.activeMusicFallbackUrl && state.stageMode !== "youtube-karaoke") {
      const el = new Audio(state.activeMusicFallbackUrl);
      el.volume = Math.min(1, state.musicVol);
      el.play().catch(() => {});
      state.mixPreviewFallbackEl = el;
    }

    const vSrc = ctx.createBufferSource();
    vSrc.buffer = state.vocalBuffer;
    const vocalOut = buildVocalChain(ctx, state.fxPreset, vSrc, ctx.destination, state.voiceVol);
    vSrc.start(offsetSec > 0 ? baseTime + offsetSec : baseTime);

    const totalDur = Math.max(
      state.activeMusicBuffer ? state.activeMusicBuffer.duration + Math.max(0, -offsetSec) : 0,
      state.vocalBuffer.duration + Math.max(0, offsetSec)
    );
    state.mixNodes = { mSrc, mGain, vrBus, vSrc, vocalOut };
    state.mixStartedAt = ctx.currentTime;
    state.isPreviewingMix = true;
    $("previewMixBtn").disabled = true;
    $("stopPreviewMixBtn").disabled = false;

    const tick = () => {
      if (!state.isPreviewingMix) return;
      const el = ctx.currentTime - state.mixStartedAt;
      $("mixerProgFill").style.width = `${Math.min(100, (el / Math.max(1, totalDur)) * 100).toFixed(1)}%`;
      $("mixerTimeLabel").textContent = `${fmtTime(el)} / ${fmtTime(totalDur)}`;
      if (el >= totalDur + 0.25) { stopMixPreview(); return; }
      state.mixRafId = requestAnimationFrame(tick);
    };
    tick();
  }

  function audioBufferToWavBlob(buffer) {
    const numCh = Math.min(2, buffer.numberOfChannels);
    const sr = buffer.sampleRate;
    const samples = buffer.length;
    const dataBytes = samples * numCh * 2;
    const ab = new ArrayBuffer(44 + dataBytes);
    const v = new DataView(ab);
    const str = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
    str(0, "RIFF"); v.setUint32(4, 36 + dataBytes, true); str(8, "WAVE"); str(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, numCh, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * numCh * 2, true);
    v.setUint16(32, numCh * 2, true); v.setUint16(34, 16, true);
    str(36, "data"); v.setUint32(40, dataBytes, true);

    const chs = [];
    for (let c = 0; c < numCh; c++) chs.push(buffer.getChannelData(c));
    let p = 44;
    for (let i = 0; i < samples; i++) {
      for (let c = 0; c < numCh; c++) {
        const s = Math.max(-1, Math.min(1, chs[c][i]));
        v.setInt16(p, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        p += 2;
      }
    }
    return new Blob([ab], { type: "audio/wav" });
  }

  async function renderMixedWavBlob() {
    if (!state.vocalBuffer) throw new Error("No vocal buffer");
    const sr = 44100;
    const offsetSec = state.syncOffsetMs / 1000;
    const includeMusic = Boolean(state.activeMusicBuffer && state.stageMode !== "youtube-karaoke");
    const totalSec = Math.max(
      includeMusic ? state.activeMusicBuffer.duration + Math.max(0, -offsetSec) : 0,
      state.vocalBuffer.duration + Math.max(0, offsetSec)
    ) + 0.8;

    const off = new OfflineAudioContext(2, Math.ceil(totalSec * sr), sr);
    const master = off.createGain();
    master.gain.value = 0.88;
    master.connect(off.destination);

    if (includeMusic) {
      const mSrc = off.createBufferSource();
      mSrc.buffer = state.activeMusicBuffer;
      const mGain = off.createGain();
      mGain.gain.value = state.musicVol;
      buildVocalRemoverBus(off, mSrc, mGain, state.vocalRemoverOn ? state.vrStrength : 0);
      mGain.connect(master);
      mSrc.start(offsetSec < 0 ? Math.abs(offsetSec) : 0);
    }

    const vSrc = off.createBufferSource();
    vSrc.buffer = state.vocalBuffer;
    buildVocalChain(off, state.fxPreset, vSrc, master, state.voiceVol);
    vSrc.start(offsetSec > 0 ? offsetSec : 0);

    return audioBufferToWavBlob(await off.startRendering());
  }

  async function saveOrDownloadMix(downloadOnly = false) {
    if (!state.vocalBuffer) { alert("Please record a take first!"); return; }
    const singer = ($("singerNameInput").value || "Chandragiri Family Member").trim();
    const fxLabel = state.fxPreset === "hall" ? "Hall / Concert" : state.fxPreset === "warm" ? "Warm Melody" : "Studio Clean";
    setMixerStatus("⏳ Rendering your studio mix (.wav)...");
    $("saveRecordingBtn").disabled = true;
    $("downloadMixBtn").disabled = true;
    try {
      const wavBlob = await renderMixedWavBlob();
      if (downloadOnly) {
        triggerWavDownload(wavBlob, `${state.activeSong.titleEn || state.activeSong.title}-${singer}`);
      } else {
        const rec = {
          id: `rec-${Date.now()}`,
          singerName: singer,
          songTitle: state.activeSong.titleTe || state.activeSong.title,
          fxLabel: `${fxLabel}${state.vocalRemoverOn && state.vrStrength > 0 ? ` • Karaoke ${state.vrStrength}%` : ""}`,
          dateStr: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
          hasMusicMix: Boolean(state.activeMusicBuffer && state.stageMode !== "youtube-karaoke"),
          blob: wavBlob,
          createdAt: Date.now(),
        };
        await idbPut(STORE_RECORDINGS, rec);
        state.savedRecordings.unshift(rec);
        renderRecordingsGallery();
        showView("libraryView");
        setTimeout(() => $("recordingsAnchor").scrollIntoView({ behavior: "smooth" }), 120);
        if (window.CF_PWA && window.CF_PWA.notifyFamily) {
          window.CF_PWA.notifyFamily({
            type: "recording",
            authorName: singer,
            title: "🎤 New Family Song Recorded!",
            message: `${singer} just sang '${rec.songTitle}' — Tap to listen!`,
            url: "/sing.html",
          });
        }
      }
    } catch {
      alert("Could not render or save mix. Try a slightly shorter take.");
    } finally {
      $("saveRecordingBtn").disabled = false;
      $("downloadMixBtn").disabled = false;
    }
  }

  function triggerWavDownload(blob, rawName) {
    const safe = String(rawName || "chandragiri-song")
      .toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "chandragiri-song";
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${safe}.wav`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function renderRecordingsGallery() {
    state.recUrlPool.forEach((u) => URL.revokeObjectURL(u));
    state.recUrlPool = [];
    const list = state.savedRecordings;
    $("recordingsCountMeta").textContent = `${list.length} saved`;
    if (!list.length) {
      $("recordingsContainer").innerHTML = `<div class="empty-box">🎤 ఇంకా రికార్డింగ్స్ లేవు. పై ఏ తెలుగు పాటనైనా ఎంచుకుని <strong>పాడండి 🎤</strong> నొక్కండి!</div>`;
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
                ${r.hasMusicMix ? "" : " • <em>(Vocal FX only)</em>"}
              </div>
            </div>
            <audio controls src="${url}"></audio>
            <div class="rec-actions">
              <button type="button" class="btn btn-green btn-sm" data-rec-action="download">⬇ Download (.wav)</button>
              <button type="button" class="btn btn-danger btn-sm" data-rec-action="delete">Delete 🗑️</button>
            </div>
          </article>`;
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

  /* ==================== Event Wiring ==================== */
  function bindEvents() {
    $("navLibraryBtn")?.addEventListener("click", () => showView("libraryView"));
    $("navRecordingsBtn")?.addEventListener("click", () => {
      showView("libraryView");
      setTimeout(() => $("recordingsAnchor")?.scrollIntoView({ behavior: "smooth" }), 100);
    });
    $("backToLibraryBtn").addEventListener("click", () => {
      stopAllStageAudio();
      showView("libraryView");
    });

    // Dual Mode Tabs: Full Song + Vocal Remover vs YouTube Karaoke Track
    $("modeVocalRemoverBtn").addEventListener("click", () => applyStageModeUI("vocal-remover"));
    $("modeKaraokeYtBtn").addEventListener("click", () => applyStageModeUI("youtube-karaoke"));

    // Search & Filters (Telugu or English)
    $("songSearchInput").addEventListener("input", renderAllLibrarySections);
    $("songSearchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      performMultiSourceSearch($("songSearchInput").value);
    });
    $("categoryPills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.category = btn.getAttribute("data-cat");
      document.querySelectorAll("#categoryPills .pill").forEach((p) => p.classList.toggle("active", p === btn));
      renderAllLibrarySections();
    });

    // Device Full MP3 Upload
    $("uploadCustomMp3Btn").addEventListener("click", () => $("customMp3Input").click());
    $("customMp3Input").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      handleCustomMp3Upload(f);
    });

    // Dual Search Tab Switcher (Full Songs vs 30-Sec Quick Clips)
    document.querySelectorAll("[data-stab]").forEach((btn) => {
      btn.addEventListener("click", () => applyDualSearchTabUI(btn.dataset.stab));
    });

    // Card Actions
    $("libraryView").addEventListener("click", (e) => {
      const card = e.target.closest(".song-card");
      const btn = e.target.closest("[data-action]");
      if (!card || !btn) return;
      const song = findSong(card.getAttribute("data-group"), card.getAttribute("data-song-id"));
      if (!song) return;
      const act = btn.getAttribute("data-action");
      if (act === "sing") openSingingStage(song);
      else if (act === "delete-custom") deleteCustomSong(song.id);
      else if (act === "preview") {
        if (state.previewBtnEl === btn) { stopSongCardPreview(); return; }
        stopSongCardPreview();
        const el = new Audio(song.previewUrl);
        el.play().catch(() => {});
        el.onended = stopSongCardPreview;
        state.previewAudioEl = el;
        state.previewBtnEl = btn;
        btn.textContent = "⏹ Stop";
      }
    });

    // Real-Time Vocal Remover Controls (synced between Stage & Mixer!)
    $("vocalRemoverToggleBtn").addEventListener("click", () => {
      state.vocalRemoverOn = !state.vocalRemoverOn;
      if (state.vocalRemoverOn && state.vrStrength === 0) state.vrStrength = 100;
      updateVocalRemoverUI();
    });
    $("vrStrengthSlider").addEventListener("input", () => {
      state.vrStrength = Number($("vrStrengthSlider").value);
      state.vocalRemoverOn = state.vrStrength > 0;
      updateVocalRemoverUI();
    });
    $("mixerVrSlider").addEventListener("input", () => {
      state.vrStrength = Number($("mixerVrSlider").value);
      state.vocalRemoverOn = state.vrStrength > 0;
      updateVocalRemoverUI();
      if (state.mixNodes && state.mixNodes.vrBus && state.audioCtx) {
        const s = (state.vocalRemoverOn ? state.vrStrength : 0) / 100;
        const t = state.audioCtx.currentTime;
        state.mixNodes.vrBus.dryGain.gain.setValueAtTime(1 - s, t);
        state.mixNodes.vrBus.wetGain.gain.setValueAtTime(s, t);
        state.mixNodes.vrBus.bassShelf.gain.setValueAtTime(6.5 * s, t);
      }
    });

    // Lyrics Controls
    $("showTranslitCheck").addEventListener("change", renderStageLyrics);
    $("autoScrollSpeedSlider").addEventListener("input", (e) => {
      state.lyricsAutoScrollSpeed = Number(e.target.value);
      $("autoScrollSpeedVal").textContent = `${state.lyricsAutoScrollSpeed.toFixed(1)}×`;
    });
    $("refetchLyricsBtn").addEventListener("click", () => {
      if (state.activeSong) autoFetchLyricsForSong(state.activeSong);
    });
    $("manualNextLineBtn").addEventListener("click", () => highlightStageLine(state.activeLineIdx + 1));
    $("lyricsStage").addEventListener("click", (e) => {
      const ln = e.target.closest("[data-lidx]");
      if (ln) highlightStageLine(Number(ln.getAttribute("data-lidx")));
    });
    $("togglePasteLyricsBtn").addEventListener("click", () => {
      const dr = $("pasteLyricsDrawer");
      dr.hidden = !dr.hidden;
      if (!dr.hidden) {
        $("pasteLyricsTextarea").value = state.activeLyrics
          .map((l) => {
            if (l.time === null || isNaN(l.time)) return l.te;
            const mm = String(Math.floor(l.time / 60)).padStart(2, "0");
            const ss = (l.time % 60).toFixed(2).padStart(5, "0");
            return `[${mm}:${ss}] ${l.te}`;
          })
          .join("\n");
      }
    });
    $("cancelPasteLyricsBtn").addEventListener("click", () => { $("pasteLyricsDrawer").hidden = true; });
    $("applyPasteLyricsBtn").addEventListener("click", () => {
      state.activeLyrics = parseLrcLyrics($("pasteLyricsTextarea").value);
      state.activeLineIdx = 0;
      $("lyricsSourceBadge").textContent = `✏️ Custom Lyrics (${state.activeLyrics.length} lines)`;
      renderStageLyrics();
      $("pasteLyricsDrawer").hidden = true;
    });

    // Direct Stage Upload MP3 -> AUTO-TURN ON Vocal Remover (100% + 150Hz Bass Boost)!
    $("stageUploadMp3Btn").addEventListener("click", () => $("stageUploadMp3Input").click());
    $("stageUploadMp3Input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      stopAllStageAudio();
      try {
        const arr = await file.arrayBuffer();
        const ctx = ensureAudioCtx();
        const buf = await ctx.decodeAudioData(arr.slice(0));
        state.activeMusicBuffer = buf;
        state.activeDuration = buf.duration;
        state.activeSong = {
          id: `stage-upload-${Date.now()}`,
          titleTe: file.name.replace(/\.[^.]+$/, ""),
          titleEn: "Uploaded MP3 (Auto Karaoke)",
          title: file.name.replace(/\.[^.]+$/, ""),
          movie: "Auto Vocal Remover ON",
          singer: "Original Singer Removed (Phase Cancellation + 150Hz Bass)",
          sourceType: "custom",
          blob: file,
          lyrics: state.activeLyrics,
        };
        // AUTOMATICALLY turn ON Vocal Remover at 100% so original singer is removed!
        state.vocalRemoverOn = true;
        state.vrStrength = 100;
        updateVocalRemoverUI();
        $("stageSongTitle").textContent = state.activeSong.title;
        $("stageSongSub").textContent = "Auto Vocal Remover ON • Original Singer Removed + 150Hz Bass Boost";
        $("stageTimeLabel").textContent = `0:00 / ${fmtTime(buf.duration)}`;
        state.activeSourceLabel = `✅ "${state.activeSong.title}" loaded with <strong>Vocal Remover ON (100%)</strong>! Tap <strong>Start Singing &amp; Record</strong>.`;
        applyStageModeUI("vocal-remover");
        setStageStatus(state.activeSourceLabel, "is-ok");
        $("startRecordBtn").disabled = false;
      } catch {
        setStageStatus("⚠️ Could not decode this audio file. Try a standard .mp3, .wav, or .m4a file.", "is-live");
      }
    });

    // Direct Stage Volume Sliders (Music 0–100% controls BOTH YouTube & Web Audio!)
    $("stageMusicVolSlider").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      state.stageMusicVol = v / 100;
      $("stageMusicVolVal").textContent = `${v}%`;
      if (state.stageMusicGain) state.stageMusicGain.gain.value = state.stageMusicVol;
      if (state.activeMusicFallbackEl) state.activeMusicFallbackEl.volume = state.stageMusicVol;
      if (ytPlayerInstance && typeof ytPlayerInstance.setVolume === "function") {
        try { ytPlayerInstance.setVolume(v); } catch {}
      }
    });
    $("stageVoiceVolSlider").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      state.voiceVol = v / 100;
      $("stageVoiceVolVal").textContent = `${v}%`;
      $("voiceVolSlider").value = String(v);
      $("voiceVolVal").textContent = `${v}%`;
    });

    // Stage Recording Controls
    $("startRecordBtn").addEventListener("click", startSingingRecording);
    $("pauseResumeBtn").addEventListener("click", togglePauseResume);
    $("restartSongBtn").addEventListener("click", restartCurrentTake);
    $("finishAndMixBtn").addEventListener("click", finishAndOpenMixer);
    $("stageDiscardBtn").addEventListener("click", () => discardCurrentTake(true));

    // Mixer Console Controls
    $("mixerBackToStageBtn").addEventListener("click", () => { stopMixPreview(); showView("stageView"); });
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
      if (state.mixNodes && state.mixNodes.mGain) state.mixNodes.mGain.gain.value = state.musicVol;
      if (state.mixPreviewFallbackEl) state.mixPreviewFallbackEl.volume = Math.min(1, state.musicVol);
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
    $("saveRecordingBtn").addEventListener("click", () => saveOrDownloadMix(false));
    $("downloadMixBtn").addEventListener("click", () => saveOrDownloadMix(true));

    // Recordings Gallery
    $("recordingsContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-rec-action]");
      const card = e.target.closest(".rec-card");
      if (!btn || !card) return;
      const id = card.getAttribute("data-rec-id");
      const act = btn.getAttribute("data-rec-action");
      if (act === "delete") deleteSavedRecording(id);
      else if (act === "download") {
        const rec = state.savedRecordings.find((r) => r.id === id);
        if (rec) triggerWavDownload(rec.blob, `${rec.songTitle}-${rec.singerName}`);
      }
    });
  }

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

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
