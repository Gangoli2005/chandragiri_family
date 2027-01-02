/**
 * Chandragiri Family — Modern Cards Studio Tabs & 15-Second Card-to-Reel Motion Engine
 * - Wraps the existing Champagne-Gold AI cutout controls inside 4 clean studio tabs:
 *     1. Templates   2. Photo Cutout   3. Wishes & Fonts   4. Make Reel + Song
 * - Adds 4:5 Portrait ratio toggle alongside 9:16 Status & 16:10 Card
 * - Animates the live greeting card (#lgcCanvas) into a smooth 15s HD Motion Reel
 *   (Ken Burns zoom, floating golden sparkles/confetti, diagonal shimmer sweep)
 *   synced with ANY song from CF_REELS_MUSIC_PICKER (Device MP3 + 4-language search + trimmer)
 * - Exports real .mp4 / .webm video for Download, WhatsApp Share, or Post to Family Reels!
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const REEL_DUR_SEC = 15;
  const W = 720;
  const H = 1280;

  const state = {
    fx: "sparkles", // "sparkles" | "confetti" | "hearts"
    song: {
      name: "Birthday Celebration Beat",
      artist: "Chandragiri Family",
      musicTrackId: "birthday",
      audioUrl: "",
      trimStart: 0,
      trimEnd: 15,
    },
    rafId: null,
    audioEl: null,
    audioCtx: null,
    synthTimer: null,
    recordedBlob: null,
    recordedMime: "video/webm",
    isRecording: false,
    particles: [],
  };

  const SYNTH_NOTES = {
    birthday: [261.6, 261.6, 293.7, 261.6, 349.2, 329.6, 261.6, 261.6, 293.7, 261.6, 392.0, 349.2],
    wedding: [293.7, 329.6, 369.9, 440.0, 392.0, 369.9, 329.6, 293.7, 329.6, 369.9, 329.6, 293.7],
    festival: [261.6, 329.6, 392.0, 523.3, 440.0, 392.0, 329.6, 392.0, 349.2, 329.6, 293.7, 261.6],
    memories: [261.6, 293.7, 329.6, 392.0, 329.6, 293.7, 246.9, 261.6, 329.6, 349.2, 329.6, 261.6],
  };

  function seedParticles() {
    state.particles = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 3 + Math.random() * 6,
      vy: 0.7 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.9,
      phase: Math.random() * Math.PI * 2,
      hue: ["#fde68a", "#fbbf24", "#f472b6", "#38bdf8", "#fff7ed"][i % 5],
    }));
  }

  function drawMotionFrame(ctx, srcCanvas, tNorm, fx) {
    // Rich dark studio backdrop behind animated card
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0f172a");
    bg.addColorStop(0.5, "#1e1b4b");
    bg.addColorStop(1, "#0f4c5c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Smooth Ken Burns zoom + gentle drift on the live card
    const zoom = 1.0 + 0.1 * Math.sin(tNorm * Math.PI);
    const driftY = -14 * Math.sin(tNorm * Math.PI);
    const enterAlpha = Math.min(1, tNorm / 0.08);

    ctx.save();
    ctx.globalAlpha = enterAlpha;
    const sw = srcCanvas.width || 1080;
    const sh = srcCanvas.height || 1920;
    const scale = Math.max(W / sw, H / sh) * zoom;
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = (W - dw) / 2;
    const dy = (H - dh) / 2 + driftY;
    ctx.drawImage(srcCanvas, dx, dy, dw, dh);
    ctx.restore();

    // Warm diagonal metallic shimmer sweep across card
    const sweepX = -W + tNorm * W * 3;
    const shGrad = ctx.createLinearGradient(sweepX, 0, sweepX + 240, H);
    shGrad.addColorStop(0, "rgba(255,255,255,0)");
    shGrad.addColorStop(0.5, "rgba(253,230,138,0.22)");
    shGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = shGrad;
    ctx.fillRect(0, 0, W, H);

    // Animated floating sparkles / confetti / hearts overlay
    const now = tNorm * REEL_DUR_SEC;
    state.particles.forEach((p) => {
      const y = ((p.y + (fx === "confetti" ? p.vy * now * 65 : -p.vy * now * 40)) % (H + 40) + (H + 40)) % (H + 40) - 20;
      const x = p.x + Math.sin(now * 2 + p.phase) * 18;
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.4 * Math.sin(now * 4 + p.phase);
      if (fx === "confetti") {
        ctx.translate(x, y);
        ctx.rotate(now * 3 + p.phase);
        ctx.fillStyle = p.hue;
        ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
      } else if (fx === "hearts") {
        ctx.font = `${Math.round(p.r * 3.2)}px serif`;
        ctx.fillText("❤️", x, y);
      } else {
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(x, y, p.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Subtle pulsing gold border glow
    ctx.save();
    ctx.strokeStyle = `rgba(253, 230, 138, ${0.35 + 0.25 * Math.sin(now * 3)})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.restore();
  }

  function stopAudio() {
    if (state.synthTimer) { clearInterval(state.synthTimer); state.synthTimer = null; }
    if (state.audioEl) {
      try { state.audioEl.pause(); state.audioEl.src = ""; } catch {}
      state.audioEl = null;
    }
  }

  function stopAnimation() {
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
    stopAudio();
  }

  function buildAudioStream() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!state.audioCtx) state.audioCtx = new AC();
    if (state.audioCtx.state === "suspended") state.audioCtx.resume().catch(() => {});
    const dest = state.audioCtx.createMediaStreamDestination();

    if (state.song.audioUrl) {
      const a = new Audio();
      a.crossOrigin = "anonymous";
      a.src = state.song.audioUrl;
      a.loop = true;
      a.currentTime = Number(state.song.trimStart) || 0;
      const src = state.audioCtx.createMediaElementSource(a);
      src.connect(dest);
      src.connect(state.audioCtx.destination);
      a.play().catch(() => {});
      state.audioEl = a;
    } else {
      const notes = SYNTH_NOTES[state.song.musicTrackId] || SYNTH_NOTES.birthday;
      let idx = 0;
      const playNote = () => {
        try {
          const osc = state.audioCtx.createOscillator();
          const gain = state.audioCtx.createGain();
          osc.type = "triangle";
          osc.frequency.value = notes[idx % notes.length];
          gain.gain.setValueAtTime(0.001, state.audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.14, state.audioCtx.currentTime + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, state.audioCtx.currentTime + 0.42);
          osc.connect(gain);
          gain.connect(dest);
          gain.connect(state.audioCtx.destination);
          osc.start();
          osc.stop(state.audioCtx.currentTime + 0.45);
          idx++;
        } catch {}
      };
      playNote();
      state.synthTimer = setInterval(playNote, 480);
    }
    return dest.stream;
  }

  function pickMime() {
    const candidates = [
      "video/mp4;codecs=avc1,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    return candidates.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "video/webm";
  }

  function startExportReel() {
    const srcCanvas = $("lgcCanvas");
    const outCanvas = $("ctrCanvas");
    const progFill = $("ctrProgFill");
    const status = $("ctrStatus");
    const dlBtn = $("ctrDownloadBtn");
    const waBtn = $("ctrWaBtn");
    const postBtn = $("ctrPostBtn");
    const genBtn = $("ctrGenerateBtn");
    if (!srcCanvas || !outCanvas || state.isRecording) return;

    stopAnimation();
    seedParticles();
    state.isRecording = true;
    state.recordedBlob = null;
    if (dlBtn) dlBtn.disabled = true;
    if (waBtn) waBtn.disabled = true;
    if (postBtn) postBtn.disabled = true;
    if (genBtn) genBtn.disabled = true;
    if (status) status.textContent = "🎬 Recording your 15-second HD Card Reel… 0%";

    const ctx = outCanvas.getContext("2d");
    const mime = pickMime();
    state.recordedMime = mime;
    const videoStream = outCanvas.captureStream(30);
    const audioStream = buildAudioStream();
    const tracks = [...videoStream.getVideoTracks()];
    if (audioStream) tracks.push(...audioStream.getAudioTracks());
    const combined = new MediaStream(tracks);

    const chunks = [];
    const rec = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 3800000 });
    rec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
    rec.onstop = () => {
      stopAudio();
      state.isRecording = false;
      state.recordedBlob = new Blob(chunks, { type: mime });
      if (progFill) progFill.style.width = "100%";
      if (status) status.textContent = "✅ Your 15s HD Greeting Reel is ready! Download, share, or post below.";
      if (dlBtn) dlBtn.disabled = false;
      if (waBtn) waBtn.disabled = false;
      if (postBtn) postBtn.disabled = false;
      if (genBtn) genBtn.disabled = false;
    };

    const startMs = performance.now();
    rec.start(250);

    const loop = (now) => {
      const elapsed = (now - startMs) / 1000;
      const tNorm = Math.min(1, elapsed / REEL_DUR_SEC);
      drawMotionFrame(ctx, srcCanvas, tNorm, state.fx);
      const pct = Math.round(tNorm * 100);
      if (progFill) progFill.style.width = `${pct}%`;
      if (status && state.isRecording) status.textContent = `🎬 Recording 15s Card Reel… ${pct}%`;
      if (elapsed < REEL_DUR_SEC) {
        state.rafId = requestAnimationFrame(loop);
      } else {
        try { rec.stop(); } catch {}
      }
    };
    state.rafId = requestAnimationFrame(loop);
  }

  function downloadReel() {
    if (!state.recordedBlob) return;
    const ext = state.recordedMime.includes("mp4") ? "mp4" : "webm";
    const name = (($("lgcNameInput") && $("lgcNameInput").value) || "family").trim().replace(/[^a-z0-9]+/gi, "_");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(state.recordedBlob);
    a.download = `Chandragiri_Card_Reel_${name}.${ext}`;
    a.click();
  }

  async function shareReelWa() {
    if (!state.recordedBlob) return;
    const ext = state.recordedMime.includes("mp4") ? "mp4" : "webm";
    const file = new File([state.recordedBlob], `Chandragiri_Card_Reel.${ext}`, { type: state.recordedMime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ title: "Chandragiri Family Greeting Reel", files: [file] });
        return;
      } catch {}
    }
    downloadReel();
    window.open(`https://wa.me/?text=${encodeURIComponent("Watch my Chandragiri Family Greeting Card Reel! 🎉")}`, "_blank", "noopener");
  }

  async function postToFamilyReels() {
    if (!state.recordedBlob) return;
    const status = $("ctrStatus");
    const btn = $("ctrPostBtn");
    const c = window.CF_CLOUD_CONFIG || {};
    if (!c.supabaseUrl || !c.supabaseAnonKey || !window.supabase) {
      if (status) status.textContent = "⚠️ Cloud storage unavailable — tap Download instead.";
      return;
    }
    if (btn) btn.disabled = true;
    if (status) status.textContent = "☁️ Uploading reel to Family Reels feed…";
    try {
      const sb = window.supabase.createClient(c.supabaseUrl.trim(), c.supabaseAnonKey.trim());
      const bucket = (c.storageBucket || "family-media").trim();
      const metaTable = (c.metaTableName || "family_meta").trim();
      const ext = state.recordedMime.includes("mp4") ? "mp4" : "webm";
      const creator = localStorage.getItem("cf_caller_name") || "Chandragiri Family";
      const safeUser = creator.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 20) || "family";
      const path = `reels/${Date.now()}_${safeUser}_card.${ext}`;
      const { error } = await sb.storage.from(bucket).upload(path, state.recordedBlob, {
        contentType: state.recordedMime,
        upsert: false,
      });
      if (error) throw error;
      const { data } = sb.storage.from(bucket).getPublicUrl(path);
      const videoUrl = (data && data.publicUrl) || "";
      if (!videoUrl) throw new Error("Missing public URL");

      const { data: existing } = await sb.from(metaTable).select("value").eq("key", "cf_reels_v1").maybeSingle();
      const arr = existing && Array.isArray(existing.value) ? existing.value : [];
      const cardName = ($("lgcNameInput") && $("lgcNameInput").value) || "Family";
      arr.unshift({
        id: `cardreel_${Date.now()}`,
        kind: "video",
        videoUrl,
        creatorName: creator,
        caption: `✨ Greeting Reel for ${cardName}! 🎵 ${state.song.name}`,
        likes: 0,
        comments: [],
        createdAt: Date.now(),
        template: {
          name: `${cardName}'s Card Reel`,
          musicName: state.song.name,
          musicTrackId: state.song.musicTrackId,
          audioUrl: state.song.audioUrl || videoUrl,
          trimStart: state.song.trimStart || 0,
          trimEnd: state.song.trimEnd || 15,
          slots: [2.0, 2.0, 2.0, 2.0],
        },
      });
      await sb.from(metaTable).upsert({ key: "cf_reels_v1", value: arr.slice(0, 60) }, { onConflict: "key" });
      if (status) status.textContent = "🎉 Posted live to Family Reels! Everyone can watch it now.";
    } catch (err) {
      if (status) status.textContent = `❌ Upload failed (${err.message || "try again"}).`;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function updateSongLabels() {
    const t = $("mcsSongName");
    const s = $("mcsSongSub");
    if (t) t.textContent = state.song.name;
    if (s) s.textContent = `${state.song.artist} • ${Math.round((state.song.trimEnd || 15) - (state.song.trimStart || 0))}s clip`;
  }

  function openMusicPicker() {
    if (window.CF_REELS_MUSIC_PICKER && typeof window.CF_REELS_MUSIC_PICKER.open === "function") {
      window.CF_REELS_MUSIC_PICKER.open((picked) => {
        if (!picked) return;
        state.song = {
          name: picked.name || "Selected Song",
          artist: picked.artist || "Custom Audio",
          musicTrackId: picked.musicTrackId || "birthday",
          audioUrl: picked.audioUrl || "",
          trimStart: Number(picked.trimStart) || 0,
          trimEnd: Number(picked.trimEnd) || 15,
        };
        updateSongLabels();
      }, { preferredDur: REEL_DUR_SEC });
    } else {
      alert("Music picker is loading — please try again in a second.");
    }
  }

  function openReelModal() {
    const modal = $("ctrModal");
    if (!modal) return;
    modal.hidden = false;
    seedParticles();
    const outCanvas = $("ctrCanvas");
    const srcCanvas = $("lgcCanvas");
    if (outCanvas && srcCanvas) {
      drawMotionFrame(outCanvas.getContext("2d"), srcCanvas, 0.08, state.fx);
    }
    const status = $("ctrStatus");
    if (status) status.textContent = `🎵 Song: ${state.song.name} — Tap "Record 15s HD Reel" to generate!`;
    if ($("ctrProgFill")) $("ctrProgFill").style.width = "0%";
  }

  function closeReelModal() {
    stopAnimation();
    state.isRecording = false;
    const modal = $("ctrModal");
    if (modal) modal.hidden = true;
  }

  function init() {
    // Studio 4-Tab switching
    document.querySelectorAll("[data-mcs-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.mcsTab;
        document.querySelectorAll("[data-mcs-tab]").forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll("[data-mcs-pane]").forEach((p) => { p.hidden = p.dataset.mcsPane !== key; });
      });
    });

    // 4:5 Portrait aspect toggle (visual frame + export works seamlessly!)
    document.querySelectorAll("[data-lgc-ratio]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const frame = $("lgcCanvasFrame");
        if (!frame) return;
        frame.classList.toggle("is-portrait-45", btn.dataset.lgcRatio === "4:5");
      });
    });

    // Effect pills (Sparkles / Confetti / Hearts)
    document.querySelectorAll("[data-mcs-fx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.fx = btn.dataset.mcsFx;
        document.querySelectorAll("[data-mcs-fx]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    // Font selector (applies live preview class / triggers redraw)
    $("mcsFontSelect")?.addEventListener("change", (e) => {
      const val = e.target.value;
      const frame = $("lgcCanvasFrame");
      if (frame) frame.dataset.fontStyle = val;
    });

    $("mcsPickSongBtn")?.addEventListener("click", openMusicPicker);
    $("mcsOpenReelBtn")?.addEventListener("click", openReelModal);
    $("mcsTabOpenReelBtn")?.addEventListener("click", openReelModal);
    $("ctrCloseBtn")?.addEventListener("click", closeReelModal);
    $("ctrBackdrop")?.addEventListener("click", closeReelModal);
    $("ctrGenerateBtn")?.addEventListener("click", startExportReel);
    $("ctrDownloadBtn")?.addEventListener("click", downloadReel);
    $("ctrWaBtn")?.addEventListener("click", shareReelWa);
    $("ctrPostBtn")?.addEventListener("click", postToFamilyReels);

    updateSongLabels();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
