/**
 * Chandragiri Family — Multi-Language Reels Music Picker
 * - Tab 1: Search Songs (All / Telugu / Tamil / Kannada / Hindi) via iTunes Search API (India)
 *   with instant Play/Pause preview & "Use Song" button (direct CORS-friendly audio URLs!)
 * - Tab 2: Choose from Device (<input type="file" accept="audio/*">) for full local MP3/M4A/WAV tracks
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const state = {
    lang: "telugu",
    onSelect: null,
    previewAudio: null,
    previewBtn: null,
    results: [],
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function stopPreview() {
    if (state.previewAudio) {
      try { state.previewAudio.pause(); } catch {}
      state.previewAudio = null;
    }
    if (state.previewBtn) {
      state.previewBtn.textContent = "▶";
      state.previewBtn = null;
    }
  }

  async function searchSongs(rawQuery) {
    const status = $("rmpStatus");
    const box = $("rmpResults");
    if (!box || !status) return;
    stopPreview();

    const base = String(rawQuery || "").trim() || "hit songs";
    const langSuffix = state.lang === "all" ? "indian" : state.lang;
    const term = `${base} ${langSuffix}`.trim();

    status.textContent = `Searching ${state.lang === "all" ? "Indian" : state.lang} songs…`;
    box.innerHTML = "";
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=IN&media=music&entity=song&limit=18`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const tracks = (Array.isArray(data.results) ? data.results : []).filter((t) => Boolean(t.previewUrl));
      state.results = tracks;
      if (!tracks.length) {
        status.textContent = "No songs found — try another song name or upload an MP3 from your phone!";
        return;
      }
      status.textContent = `Found ${tracks.length} songs — tap ▶ to preview or Use Song!`;
      box.innerHTML = tracks.map((t, idx) => `
        <div class="rmp-song-row">
          <img src="${esc((t.artworkUrl60 || "").replace("60x60", "100x100"))}" alt="" class="rmp-art" />
          <div class="rmp-song-info">
            <strong>${esc(t.trackName || "Song")}</strong>
            <small>${esc(t.artistName || "Artist")}</small>
          </div>
          <button type="button" class="rmp-play-btn" data-rmp-play="${idx}" aria-label="Preview">▶</button>
          <button type="button" class="rmp-use-btn" data-rmp-use="${idx}">Use Song</button>
        </div>
      `).join("");
    } catch {
      status.textContent = "Couldn't reach song search right now — try Choose from Device tab!";
    }
  }

  function open(onSelect) {
    state.onSelect = onSelect;
    stopPreview();
    const modal = $("rmpModal");
    if (modal) modal.hidden = false;
    if (!state.results.length) searchSongs("");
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
      const playBtn = e.target.closest("[data-rmp-play]");
      if (playBtn) {
        const t = state.results[Number(playBtn.dataset.rmpPlay)];
        if (!t || !t.previewUrl) return;
        if (state.previewBtn === playBtn && state.previewAudio) {
          stopPreview();
          return;
        }
        stopPreview();
        const a = new Audio(t.previewUrl);
        a.play().catch(() => {});
        a.onended = stopPreview;
        state.previewAudio = a;
        state.previewBtn = playBtn;
        playBtn.textContent = "⏸";
        return;
      }
      const useBtn = e.target.closest("[data-rmp-use]");
      if (useBtn) {
        const t = state.results[Number(useBtn.dataset.rmpUse)];
        if (!t || !t.previewUrl) return;
        const picked = {
          name: t.trackName || "Selected Song",
          artist: t.artistName || "",
          audioUrl: t.previewUrl,
          trimStart: 0,
          trimEnd: 30,
        };
        const cb = state.onSelect;
        close();
        if (typeof cb === "function") cb(picked);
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
