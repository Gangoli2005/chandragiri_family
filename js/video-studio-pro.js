/**
 * Chandragiri Family — Multi-Track Visual Timeline & Reels Full-Length Music Picker Bridge
 * Connects create-video.html to the exact same CF_REELS_MUSIC_PICKER used on Reels:
 *   - Device MP3/M4A upload + Telugu / Tamil / Kannada / Hindi full-length song search
 *   - Interactive waveform AudioBuffer trimmer
 *   - Live mirrored Video/Photo filmstrip + Audio waveform track with center playhead needle
 *   - Bottom CapCut-style scrollable icon dock
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  function buildWaveBars() {
    const box = $("vspWaveBars");
    if (!box) return;
    box.innerHTML = Array.from({ length: 48 }, (_, i) => {
      const h = 25 + Math.abs(Math.sin(i * 0.55) * 65 + Math.cos(i * 1.1) * 20);
      return `<span style="height:${Math.min(100, Math.round(h))}%"></span>`;
    }).join("");
  }

  function syncFilmstrip() {
    const track = $("vspVideoTrack");
    const mediaGrid = $("vsMediaGrid");
    if (!track || !mediaGrid) return;
    const thumbs = [...mediaGrid.querySelectorAll("img, video")];
    if (!thumbs.length) {
      track.innerHTML = `<div class="vsp-clip-chip" style="opacity:0.7;">＋ Tap Add Clips to build your filmstrip</div>`;
      return;
    }
    track.innerHTML = thumbs
      .map((el, idx) => {
        const src = el.getAttribute("src") || "";
        const isVid = el.tagName === "VIDEO";
        return `
          <div class="vsp-clip-chip">
            ${src && !isVid ? `<img src="${src}" alt="" />` : `<span>${isVid ? "🎥" : "🖼️"}</span>`}
            <span>Clip ${idx + 1}</span>
          </div>
          ${idx < thumbs.length - 1 ? `<span class="vsp-trans-plus" title="Transition">+</span>` : ""}
        `;
      })
      .join("");
  }

  function fmt(sec) {
    const n = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  }

  function openReelsSongPicker() {
    if (!window.CF_REELS_MUSIC_PICKER || typeof window.CF_REELS_MUSIC_PICKER.open !== "function") {
      alert("Full-Length Song Picker is loading — please try again in a second.");
      return;
    }
    window.CF_REELS_MUSIC_PICKER.open((picked) => {
      if (!picked) return;
      const lbl = $("vspAudioTrackLbl");
      if (lbl) {
        const range = `${fmt(picked.trimStart || 0)}–${fmt(picked.trimEnd || 30)}`;
        lbl.textContent = `🎵 ${picked.name || "Selected Song"} (${range})`;
      }
      // Also feed into existing video-studio music badge & audio element if available
      const badge = $("vsMusicStatusBadge");
      if (badge) {
        badge.textContent = `🎵 ${picked.name} (${fmt(picked.trimStart)}–${fmt(picked.trimEnd)})`;
        badge.hidden = false;
      }
      if (picked.audioUrl && window.CF_VS_SET_EXTERNAL_SONG) {
        window.CF_VS_SET_EXTERNAL_SONG(picked);
      }
      buildWaveBars();
    }, { preferredDur: 30 });
  }

  function init() {
    buildWaveBars();
    syncFilmstrip();

    const grid = $("vsMediaGrid");
    if (grid && "MutationObserver" in window) {
      new MutationObserver(syncFilmstrip).observe(grid, { childList: true, subtree: true });
    }

    $("vspOpenMusicBtn")?.addEventListener("click", openReelsSongPicker);
    $("vspAudioTrack")?.addEventListener("click", openReelsSongPicker);

    // Bottom Icon Toolbar Dock actions
    $("vspDock")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-vsp-act]");
      if (!btn) return;
      const act = btn.dataset.vspAct;
      if (act === "add") {
        $("vsFileInput")?.click();
      } else if (act === "audio") {
        openReelsSongPicker();
      } else if (act === "filters") {
        const target = document.querySelector(".vs-style-card") || $("vsMediaGrid");
        target?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (act === "ratio") {
        const r = document.querySelector("[data-aspect]") || $("vsAspectToggle");
        r?.click();
      } else if (act === "export") {
        const exp = $("vsSaveBtn") || $("vsExportBtn") || $("vsSaveVideoBtn");
        exp?.scrollIntoView({ behavior: "smooth", block: "center" });
        exp?.click();
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
