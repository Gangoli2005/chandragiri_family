/**
 * Chandragiri Family — Global Phone-Style Voice & Video Call System (WebRTC + Supabase Realtime)
 * - Supports BOTH `callType: "voice"` and `callType: "video"` over the same signaling & FCM push flow
 * - Full-screen Incoming Call Overlay with looping Web Audio ringtone, vibration & 15s auto-timeout
 * - 1-on-1 Video Call: full-screen remote video + draggable rounded Picture-in-Picture (PiP) self-view
 * - Group Video Call ("Everyone"): responsive 1x1 / 2x1 / 2x2 participant grid with name badges
 * - Live Flip Camera (replaceTrack without dropping the call), Camera On/Off, Mute, Speaker & End Call
 */
(function () {
  "use strict";

  const SIGNAL_CHANNEL = "cf-family-voice-call-v1";
  const ME_KEY = "cf_chat_me_v1";
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
  ];

  const state = {
    peerId: `vc_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`,
    sb: null,
    channel: null,
    subscribed: false,
    ringCtx: null,
    ringTimer: null,
    vibrateTimer: null,
    missTimer: null,
    callTimer: null,
    callSeconds: 0,
    status: "idle", // idle | outgoing | incoming | active
    callType: "voice", // voice | video
    callId: "",
    roomId: "everyone",
    remoteLabel: "",
    remotePhoto: "",
    targetId: "", // empty/everyone = group
    localStream: null,
    facingMode: "user",
    muted: false,
    camOff: false,
    speakerOn: true,
    peers: new Map(), // peerId -> { pc, audioEl, videoEl, tileEl, stream, name, photo, camOff, pendingIce[] }
    pendingIncoming: null,
  };

  function getMe() {
    try {
      const raw = localStorage.getItem(ME_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.id) return parsed;
      }
    } catch {}
    return { id: "", nameEn: localStorage.getItem("cf_caller_name") || "Family Member", nameTe: "" };
  }

  function getMemberPhoto(memberId) {
    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.getPhoto === "function") {
      return window.CF_MEMBER_PHOTOS.getPhoto(memberId, "");
    }
    return "";
  }

  function getSupabase() {
    if (state.sb) return state.sb;
    const cfg = window.CF_CLOUD_CONFIG || {};
    const url = (cfg.supabaseUrl || "").trim();
    const key = (cfg.supabaseAnonKey || "").trim();
    if (!url || !key || !window.supabase || typeof window.supabase.createClient !== "function") return null;
    state.sb = window.supabase.createClient(url, key, {
      realtime: { params: { eventsPerSecond: 20 } },
    });
    return state.sb;
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function fmtDur(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function injectStylesAndDOM() {
    if (document.getElementById("cfVoiceOverlay")) return;
    const style = document.createElement("style");
    style.textContent = `
      .cf-vc-overlay{position:fixed;inset:0;z-index:5000;height:100dvh;background:radial-gradient(circle at top,#14535f 0%,#0b2e37 52%,#071b21 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:max(44px,env(safe-area-inset-top)) 22px max(38px,env(safe-area-inset-bottom));text-align:center;font-family:"Poppins","Noto Sans Telugu",system-ui,sans-serif;overflow:hidden;}
      .cf-vc-overlay[hidden]{display:none!important;}
      .cf-vc-overlay.is-video-mode{padding:0;background:#071317;}
      .cf-vc-badge{position:relative;z-index:12;padding:6px 14px;border-radius:999px;background:rgba(0,0,0,.42);backdrop-filter:blur(8px);font-size:.76rem;font-weight:700;letter-spacing:.04em;color:#fde68a;}
      .cf-vc-overlay.is-video-mode .cf-vc-badge{position:absolute;top:max(14px,env(safe-area-inset-top));left:14px;}
      .cf-vc-center{position:relative;z-index:10;display:flex;flex-direction:column;align-items:center;gap:14px;}
      .cf-vc-overlay.is-video-mode.has-remote-video .cf-vc-center{display:none!important;}
      .cf-vc-avatar-wrap{position:relative;width:136px;height:136px;display:grid;place-items:center;}
      .cf-vc-ring{position:absolute;inset:0;border-radius:50%;border:3px solid rgba(253,230,138,.55);animation:cfVcPulse 1.6s ease-out infinite;}
      .cf-vc-ring.r2{animation-delay:.8s;}
      @keyframes cfVcPulse{0%{transform:scale(.88);opacity:.9;}100%{transform:scale(1.45);opacity:0;}}
      .cf-vc-avatar{position:relative;z-index:2;width:124px;height:124px;border-radius:50%;background:linear-gradient(135deg,#d97706,#7c2d12);border:4px solid #fde68a;display:grid;place-items:center;font-size:2.6rem;font-weight:700;color:#fff;overflow:hidden;box-shadow:0 16px 36px rgba(0,0,0,.4);}
      .cf-vc-avatar img{width:100%;height:100%;object-fit:cover;object-position:center top;}
      .cf-vc-name{margin:0;font-size:1.65rem;font-weight:700;line-height:1.25;}
      .cf-vc-sub{margin:0;font-size:.95rem;color:#cbd5e1;font-weight:500;}
      .cf-vc-timer{font-size:1.25rem;font-weight:700;color:#86efac;letter-spacing:.06em;}
      .cf-vc-vid-hud-timer{position:absolute;top:max(50px,calc(env(safe-area-inset-top) + 40px));left:14px;z-index:14;padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.55);font-size:.74rem;font-weight:700;color:#86efac;}
      .cf-vc-vid-hud-timer[hidden]{display:none!important;}
      .cf-vc-actions-in{position:relative;z-index:12;display:flex;align-items:center;justify-content:center;gap:48px;width:100%;}
      .cf-vc-round-btn{width:74px;height:74px;border-radius:50%;border:none;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:1.75rem;color:#fff;cursor:pointer;box-shadow:0 12px 28px rgba(0,0,0,.35);transition:transform .14s ease;}
      .cf-vc-round-btn:active{transform:scale(.92);}
      .cf-vc-round-wrap{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:.72rem;font-weight:600;color:#e2e8f0;}
      .cf-vc-accept{background:linear-gradient(135deg,#16a34a,#15803d);animation:cfVcBounce 1.2s ease-in-out infinite;}
      .cf-vc-decline{background:linear-gradient(135deg,#ef4444,#b91c1c);}
      @keyframes cfVcBounce{0%,100%{transform:scale(1);}50%{transform:scale(1.08);}}
      .cf-vc-dock{position:relative;z-index:15;display:flex;align-items:center;justify-content:center;gap:14px;width:100%;flex-wrap:nowrap;}
      .cf-vc-overlay.is-video-mode .cf-vc-dock{position:absolute;bottom:0;left:0;right:0;padding:16px 10px max(20px,env(safe-area-inset-bottom));background:linear-gradient(0deg,rgba(0,0,0,.86) 0%,rgba(0,0,0,.4) 75%,transparent 100%);gap:12px;}
      .cf-vc-ctrl{width:54px;height:54px;border-radius:50%;border:1.5px solid rgba(255,255,255,.28);background:rgba(255,255,255,.16);backdrop-filter:blur(8px);color:#fff;font-size:1.25rem;cursor:pointer;flex-shrink:0;display:grid;place-items:center;}
      .cf-vc-ctrl.is-active{background:#f59e0b;border-color:#fde68a;color:#1e293b;}
      .cf-vc-ctrl--end{background:#dc2626;border-color:#dc2626;width:60px;height:60px;}
      .cf-vc-ctrl[hidden],.cf-vc-round-wrap[hidden]{display:none!important;}
      .cf-vc-audio-sink{position:fixed;width:0;height:0;opacity:0;pointer-events:none;}
      /* Active Video Grid + Draggable PiP */
      .cf-vc-grid{position:absolute;inset:0;z-index:2;display:grid;gap:4px;background:#071317;padding:0;}
      .cf-vc-grid[hidden]{display:none!important;}
      .cf-vc-grid[data-count="1"]{grid-template-columns:1fr;grid-template-rows:1fr;}
      .cf-vc-grid[data-count="2"]{grid-template-columns:1fr;grid-template-rows:1fr 1fr;}
      .cf-vc-grid[data-count="3"],.cf-vc-grid[data-count="4"]{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;}
      .cf-vc-grid[data-count="many"]{grid-template-columns:1fr 1fr;grid-auto-rows:minmax(32dvh,1fr);overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:112px;}
      @media (min-width:769px){.cf-vc-grid[data-count="2"]{grid-template-columns:1fr 1fr;grid-template-rows:1fr;}}
      .cf-vc-tile{position:relative;width:100%;height:100%;background:#0f2027;overflow:hidden;display:grid;place-items:center;}
      .cf-vc-tile video{width:100%;height:100%;object-fit:cover;display:block;}
      .cf-vc-tile video.is-mirrored{transform:scaleX(-1);}
      .cf-vc-tile-av{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(circle,#14535f,#071317);z-index:3;}
      .cf-vc-tile-av[hidden]{display:none!important;}
      .cf-vc-tile-av-circle{width:84px;height:84px;border-radius:50%;background:linear-gradient(135deg,#d97706,#7c2d12);border:3px solid #fde68a;display:grid;place-items:center;font-size:2rem;font-weight:700;overflow:hidden;}
      .cf-vc-tile-av-circle img{width:100%;height:100%;object-fit:cover;object-position:center top;}
      .cf-vc-tile-label{position:absolute;left:10px;bottom:10px;z-index:5;padding:3px 10px;border-radius:999px;background:rgba(0,0,0,.6);font-size:.72rem;font-weight:700;color:#fff;}
      .cf-vc-pip{position:absolute;top:max(14px,env(safe-area-inset-top));right:14px;width:108px;height:152px;border-radius:16px;overflow:hidden;border:2px solid #fde68a;background:#0b2e37;box-shadow:0 10px 28px rgba(0,0,0,.5);z-index:18;touch-action:none;cursor:grab;}
      .cf-vc-pip[hidden]{display:none!important;}
      .cf-vc-pip:active{cursor:grabbing;}
      .cf-vc-pip video{width:100%;height:100%;object-fit:cover;display:block;}
      .cf-vc-pip video.is-mirrored{transform:scaleX(-1);}
      .cf-vc-pip-av{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(135deg,#0f4c5c,#1e293b);font-size:1.8rem;font-weight:700;color:#fde68a;}
      .cf-vc-pip-av[hidden]{display:none!important;}
      .cf-vc-pip-av img{width:100%;height:100%;object-fit:cover;object-position:center top;}
    `;
    document.head.appendChild(style);

    const wrap = document.createElement("div");
    wrap.id = "cfVoiceOverlay";
    wrap.className = "cf-vc-overlay";
    wrap.hidden = true;
    wrap.innerHTML = `
      <span class="cf-vc-badge" id="cfVcBadge">📞 CHANDRAGIRI FAMILY VOICE CALL</span>
      <span class="cf-vc-vid-hud-timer" id="cfVcVidTimer" hidden>00:00</span>

      <div class="cf-vc-grid" id="cfVcVideoGrid" data-count="1" hidden></div>

      <div class="cf-vc-pip" id="cfVcPip" hidden>
        <video id="cfVcSelfVideo" autoplay muted playsinline class="is-mirrored"></video>
        <div class="cf-vc-pip-av" id="cfVcPipAv" hidden>You</div>
      </div>

      <div class="cf-vc-center" id="cfVcCenter">
        <div class="cf-vc-avatar-wrap">
          <div class="cf-vc-ring" id="cfVcRing1"></div>
          <div class="cf-vc-ring r2" id="cfVcRing2"></div>
          <div class="cf-vc-avatar" id="cfVcAvatar">📞</div>
        </div>
        <h2 class="cf-vc-name" id="cfVcName">Family Member</h2>
        <p class="cf-vc-sub" id="cfVcSub">Incoming Family Voice Call…</p>
        <div class="cf-vc-timer" id="cfVcTimer" hidden>00:00</div>
      </div>

      <div class="cf-vc-actions-in" id="cfVcIncomingBtns" hidden>
        <div class="cf-vc-round-wrap">
          <button type="button" class="cf-vc-round-btn cf-vc-decline" id="cfVcDeclineBtn" aria-label="Decline">📵</button>
          <span>Decline</span>
        </div>
        <div class="cf-vc-round-wrap">
          <button type="button" class="cf-vc-round-btn cf-vc-accept" id="cfVcAcceptBtn" aria-label="Accept">📞</button>
          <span id="cfVcAcceptLbl">Accept</span>
        </div>
      </div>

      <div class="cf-vc-dock" id="cfVcActiveBtns" hidden>
        <div class="cf-vc-round-wrap" id="cfVcFlipWrap" hidden>
          <button type="button" class="cf-vc-ctrl" id="cfVcFlipBtn" aria-label="Flip Camera">🔄</button>
          <span>Flip</span>
        </div>
        <div class="cf-vc-round-wrap" id="cfVcCamWrap" hidden>
          <button type="button" class="cf-vc-ctrl" id="cfVcCamBtn" aria-label="Camera On/Off">📷</button>
          <span id="cfVcCamLbl">Camera</span>
        </div>
        <div class="cf-vc-round-wrap">
          <button type="button" class="cf-vc-ctrl" id="cfVcMuteBtn" aria-label="Mute">🎤</button>
          <span id="cfVcMuteLbl">Mute</span>
        </div>
        <div class="cf-vc-round-wrap">
          <button type="button" class="cf-vc-ctrl is-active" id="cfVcSpeakerBtn" aria-label="Speaker">🔊</button>
          <span id="cfVcSpeakerLbl">Speaker</span>
        </div>
        <div class="cf-vc-round-wrap">
          <button type="button" class="cf-vc-ctrl cf-vc-ctrl--end" id="cfVcEndBtn" aria-label="End Call">📵</button>
          <span>End</span>
        </div>
      </div>
      <div class="cf-vc-audio-sink" id="cfVcAudioSink"></div>
    `;
    document.body.appendChild(wrap);

    document.getElementById("cfVcAcceptBtn").addEventListener("click", acceptIncomingCall);
    document.getElementById("cfVcDeclineBtn").addEventListener("click", declineIncomingCall);
    document.getElementById("cfVcFlipBtn").addEventListener("click", flipCamera);
    document.getElementById("cfVcCamBtn").addEventListener("click", toggleCamera);
    document.getElementById("cfVcMuteBtn").addEventListener("click", toggleMute);
    document.getElementById("cfVcSpeakerBtn").addEventListener("click", toggleSpeaker);
    document.getElementById("cfVcEndBtn").addEventListener("click", endCall);

    makePipDraggable(document.getElementById("cfVcPip"));
  }

  function makePipDraggable(pip) {
    if (!pip) return;
    let dragging = false, sx = 0, sy = 0, startL = 0, startT = 0;
    pip.addEventListener("pointerdown", (e) => {
      dragging = true;
      pip.setPointerCapture(e.pointerId);
      const r = pip.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY;
      startL = r.left; startT = r.top;
      pip.style.right = "auto";
      pip.style.left = `${startL}px`;
      pip.style.top = `${startT}px`;
    });
    pip.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const nx = Math.max(8, Math.min(window.innerWidth - pip.offsetWidth - 8, startL + (e.clientX - sx)));
      const ny = Math.max(8, Math.min(window.innerHeight - pip.offsetHeight - 108, startT + (e.clientY - sy)));
      pip.style.left = `${nx}px`;
      pip.style.top = `${ny}px`;
    });
    const endDrag = () => { dragging = false; };
    pip.addEventListener("pointerup", endDrag);
    pip.addEventListener("pointercancel", endDrag);
  }

  function renderAvatar(photoUrl, name) {
    const el = document.getElementById("cfVcAvatar");
    if (!el) return;
    if (photoUrl) el.innerHTML = `<img src="${esc(photoUrl)}" alt="" />`;
    else el.textContent = String(name || "F").trim().charAt(0).toUpperCase() || "📞";
  }

  function startRingtone() {
    stopRingtone();
    const playPulse = () => {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!state.ringCtx) state.ringCtx = new AC();
        if (state.ringCtx.state === "suspended") state.ringCtx.resume().catch(() => {});
        const ctx = state.ringCtx;
        const now = ctx.currentTime;
        [523.25, 659.25].forEach((hz, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = hz;
          const t = now + idx * 0.16;
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.18, t + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.7);
        });
      } catch {}
    };
    playPulse();
    state.ringTimer = setInterval(playPulse, 2000);
    if (navigator.vibrate) {
      try {
        navigator.vibrate([380, 180, 380]);
        state.vibrateTimer = setInterval(() => {
          try { navigator.vibrate([380, 180, 380]); } catch {}
        }, 2000);
      } catch {}
    }
  }

  function stopRingtone() {
    if (state.ringTimer) { clearInterval(state.ringTimer); state.ringTimer = null; }
    if (state.vibrateTimer) { clearInterval(state.vibrateTimer); state.vibrateTimer = null; }
    if (state.missTimer) { clearTimeout(state.missTimer); state.missTimer = null; }
    if (navigator.vibrate) { try { navigator.vibrate(0); } catch {} }
  }

  function startCallTimer() {
    stopCallTimer();
    state.callSeconds = 0;
    const tEl = document.getElementById("cfVcTimer");
    const vtEl = document.getElementById("cfVcVidTimer");
    if (state.callType === "video") {
      if (vtEl) { vtEl.hidden = false; vtEl.textContent = "00:00"; }
      if (tEl) tEl.hidden = true;
    } else {
      if (tEl) { tEl.hidden = false; tEl.textContent = "00:00"; }
      if (vtEl) vtEl.hidden = true;
    }
    state.callTimer = setInterval(() => {
      state.callSeconds += 1;
      const fmt = fmtDur(state.callSeconds);
      if (tEl && !tEl.hidden) tEl.textContent = fmt;
      if (vtEl && !vtEl.hidden) vtEl.textContent = fmt;
    }, 1000);
  }

  function stopCallTimer() {
    if (state.callTimer) { clearInterval(state.callTimer); state.callTimer = null; }
    const tEl = document.getElementById("cfVcTimer");
    const vtEl = document.getElementById("cfVcVidTimer");
    if (tEl) tEl.hidden = true;
    if (vtEl) vtEl.hidden = true;
  }

  function sendSignal(event, payload) {
    if (!state.channel) return;
    state.channel.send({
      type: "broadcast",
      event,
      payload: Object.assign({ from: state.peerId }, payload),
    }).catch(() => {});
  }

  function refreshVideoLayout() {
    const ov = document.getElementById("cfVoiceOverlay");
    const grid = document.getElementById("cfVcVideoGrid");
    const pip = document.getElementById("cfVcPip");
    if (!ov || !grid || !pip) return;
    const isVideoActive = state.callType === "video" && (state.status === "outgoing" || state.status === "active");
    ov.classList.toggle("is-video-mode", isVideoActive);
    grid.hidden = !isVideoActive;

    const isGroup = state.targetId === "everyone";
    const remoteCount = state.peers.size;
    ov.classList.toggle("has-remote-video", isVideoActive && remoteCount > 0);

    // Build / sync local self tile in group mode, or PiP in 1-on-1 mode
    const selfVideo = document.getElementById("cfVcSelfVideo");
    const pipAv = document.getElementById("cfVcPipAv");
    const me = getMe();
    const myPhoto = me.id ? getMemberPhoto(me.id) : "";

    if (isVideoActive && !isGroup) {
      pip.hidden = false;
      if (selfVideo && state.localStream && selfVideo.srcObject !== state.localStream) {
        selfVideo.srcObject = state.localStream;
      }
      if (selfVideo) selfVideo.classList.toggle("is-mirrored", state.facingMode === "user");
      if (pipAv) {
        pipAv.hidden = !state.camOff;
        pipAv.innerHTML = myPhoto ? `<img src="${esc(myPhoto)}" alt="" />` : esc((me.nameEn || "Y").charAt(0).toUpperCase());
      }
      const oldSelfTile = document.getElementById("cfVcSelfTile");
      if (oldSelfTile) oldSelfTile.remove();
    } else if (isVideoActive && isGroup) {
      pip.hidden = true;
      let selfTile = document.getElementById("cfVcSelfTile");
      if (!selfTile) {
        selfTile = document.createElement("div");
        selfTile.id = "cfVcSelfTile";
        selfTile.className = "cf-vc-tile";
        selfTile.innerHTML = `<video autoplay muted playsinline></video><div class="cf-vc-tile-av"><div class="cf-vc-tile-av-circle"></div></div><span class="cf-vc-tile-label">You</span>`;
        grid.prepend(selfTile);
      }
      const sv = selfTile.querySelector("video");
      if (sv && state.localStream && sv.srcObject !== state.localStream) sv.srcObject = state.localStream;
      if (sv) sv.classList.toggle("is-mirrored", state.facingMode === "user");
      const sav = selfTile.querySelector(".cf-vc-tile-av");
      const savc = selfTile.querySelector(".cf-vc-tile-av-circle");
      if (sav) sav.hidden = !state.camOff;
      if (savc) savc.innerHTML = myPhoto ? `<img src="${esc(myPhoto)}" alt="" />` : esc((me.nameEn || "Y").charAt(0).toUpperCase());
    } else {
      pip.hidden = true;
      const oldSelfTile = document.getElementById("cfVcSelfTile");
      if (oldSelfTile) oldSelfTile.remove();
    }

    const totalTiles = Math.max(1, (isGroup && isVideoActive ? 1 : 0) + remoteCount);
    grid.setAttribute("data-count", totalTiles >= 5 ? "many" : String(totalTiles));
  }

  function showOverlay(mode, label, photo, subText) {
    injectStylesAndDOM();
    const isVid = state.callType === "video";
    const ov = document.getElementById("cfVoiceOverlay");
    ov.hidden = false;
    document.getElementById("cfVcBadge").textContent = isVid
      ? "📹 CHANDRAGIRI FAMILY VIDEO CALL"
      : "📞 CHANDRAGIRI FAMILY VOICE CALL";
    document.getElementById("cfVcName").textContent = label || "Family Member";
    document.getElementById("cfVcSub").textContent = subText || "";
    renderAvatar(photo, label);
    document.getElementById("cfVcIncomingBtns").hidden = mode !== "incoming";
    document.getElementById("cfVcActiveBtns").hidden = mode === "incoming";
    document.getElementById("cfVcAcceptBtn").textContent = isVid ? "📹" : "📞";
    document.getElementById("cfVcAcceptLbl").textContent = isVid ? "Accept Video" : "Accept";
    document.getElementById("cfVcFlipWrap").hidden = !isVid;
    document.getElementById("cfVcCamWrap").hidden = !isVid;
    const ringsOn = mode === "incoming" || mode === "outgoing";
    document.getElementById("cfVcRing1").style.display = ringsOn ? "block" : "none";
    document.getElementById("cfVcRing2").style.display = ringsOn ? "block" : "none";
    if (mode !== "active") stopCallTimer();
    refreshVideoLayout();
  }

  function hideOverlay() {
    stopRingtone();
    stopCallTimer();
    const ov = document.getElementById("cfVoiceOverlay");
    if (ov) {
      ov.hidden = true;
      ov.classList.remove("is-video-mode", "has-remote-video");
    }
    const grid = document.getElementById("cfVcVideoGrid");
    if (grid) { grid.innerHTML = ""; grid.hidden = true; }
    const pip = document.getElementById("cfVcPip");
    if (pip) pip.hidden = true;
  }

  function getOrCreatePeer(remoteId, remoteName, remotePhoto) {
    if (state.peers.has(remoteId)) return state.peers.get(remoteId);
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const audioEl = document.createElement("audio");
    audioEl.autoplay = true;
    audioEl.playsInline = true;
    audioEl.volume = state.speakerOn ? 1.0 : 0.45;
    document.getElementById("cfVcAudioSink").appendChild(audioEl);

    const tileEl = document.createElement("div");
    tileEl.className = "cf-vc-tile";
    tileEl.dataset.peerTile = remoteId;
    tileEl.innerHTML = `
      <video autoplay playsinline muted></video>
      <div class="cf-vc-tile-av" hidden><div class="cf-vc-tile-av-circle"></div></div>
      <span class="cf-vc-tile-label">${esc(remoteName || "Family")}</span>`;
    const videoEl = tileEl.querySelector("video");
    const avBox = tileEl.querySelector(".cf-vc-tile-av-circle");
    if (avBox) {
      avBox.innerHTML = remotePhoto
        ? `<img src="${esc(remotePhoto)}" alt="" />`
        : esc(String(remoteName || "F").charAt(0).toUpperCase());
    }
    if (state.callType === "video") {
      document.getElementById("cfVcVideoGrid").appendChild(tileEl);
    }

    const entry = { pc, audioEl, videoEl, tileEl, name: remoteName || "Family Member", photo: remotePhoto || "", camOff: false, pendingIce: [] };
    state.peers.set(remoteId, entry);

    if (state.localStream) {
      state.localStream.getTracks().forEach((tr) => {
        try { pc.addTrack(tr, state.localStream); } catch {}
      });
    }
    pc.ontrack = (ev) => {
      if (!ev.streams || !ev.streams[0]) return;
      const stream = ev.streams[0];
      if (state.callType === "video" && videoEl.srcObject !== stream) {
        videoEl.srcObject = stream;
        videoEl.play().catch(() => {});
      }
      if (audioEl.srcObject !== stream) {
        audioEl.srcObject = stream;
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            if (!state.ringCtx) state.ringCtx = new AC();
            if (state.ringCtx.state === "suspended") state.ringCtx.resume().catch(() => {});
            const srcNode = state.ringCtx.createMediaStreamSource(stream);
            const gainNode = state.ringCtx.createGain();
            gainNode.gain.value = state.speakerOn ? 1.85 : 0.55;
            srcNode.connect(gainNode);
            gainNode.connect(state.ringCtx.destination);
            audioEl._boostGain = gainNode;
            audioEl.muted = true;
          }
        } catch {
          audioEl.muted = false;
        }
        audioEl.play().catch(() => {});
      }
      refreshVideoLayout();
    };
    pc.onicecandidate = (ev) => {
      if (ev.candidate) sendSignal("ice", { to: remoteId, callId: state.callId, candidate: ev.candidate });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        stopRingtone();
        if (state.status !== "active") {
          state.status = "active";
          const sub = document.getElementById("cfVcSub");
          if (sub) {
            sub.textContent = state.roomId === "everyone"
              ? `🟢 Group ${state.callType === "video" ? "Video" : "Voice"} Call (${1 + state.peers.size})`
              : `🟢 Connected — Crystal Clear ${state.callType === "video" ? "Video" : "Audio"}`;
          }
          document.getElementById("cfVcRing1").style.display = "none";
          document.getElementById("cfVcRing2").style.display = "none";
          startCallTimer();
        }
        refreshVideoLayout();
      } else if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        cleanupPeer(remoteId);
      }
    };
    refreshVideoLayout();
    return entry;
  }

  function cleanupPeer(remoteId) {
    const e = state.peers.get(remoteId);
    if (!e) return;
    try { e.pc.close(); } catch {}
    try { e.audioEl.remove(); } catch {}
    try { e.tileEl.remove(); } catch {}
    state.peers.delete(remoteId);
    refreshVideoLayout();
    if (state.status === "active") {
      const sub = document.getElementById("cfVcSub");
      if (sub) {
        sub.textContent = state.peers.size ? `🟢 Connected (${1 + state.peers.size})` : "Waiting for others…";
      }
    }
  }

  async function ensureMedia(callType) {
    const wantVideo = callType === "video";
    if (state.localStream) {
      const hasVideo = state.localStream.getVideoTracks().length > 0;
      if (!wantVideo || hasVideo) return state.localStream;
      state.localStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      state.localStream = null;
    }
    const audioOpts = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
    if (wantVideo) {
      const tries = [
        { video: { facingMode: state.facingMode, width: { ideal: 640 }, height: { ideal: 960 } }, audio: audioOpts },
        { video: { facingMode: state.facingMode }, audio: true },
        { video: false, audio: audioOpts },
      ];
      for (const c of tries) {
        try {
          state.localStream = await navigator.mediaDevices.getUserMedia(c);
          if (state.localStream) break;
        } catch {}
      }
      if (!state.localStream) throw new Error("Media denied");
      state.camOff = state.localStream.getVideoTracks().length === 0;
    } else {
      state.localStream = await navigator.mediaDevices.getUserMedia({ audio: audioOpts, video: false });
      state.camOff = true;
    }
    state.muted = false;
    return state.localStream;
  }

  async function createOffer(remoteId, remoteName, remotePhoto) {
    const entry = getOrCreatePeer(remoteId, remoteName, remotePhoto);
    const offer = await entry.pc.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: state.callType === "video",
    });
    await entry.pc.setLocalDescription(offer);
    const me = getMe();
    sendSignal("offer", {
      to: remoteId,
      callId: state.callId,
      callType: state.callType,
      sdp: offer,
      name: me.nameEn || "Family",
      photo: me.id ? getMemberPhoto(me.id) : "",
    });
  }

  async function ensureChannel() {
    if (state.channel) return state.channel;
    const sb = getSupabase();
    if (!sb) return null;
    const ch = sb.channel(SIGNAL_CHANNEL, { config: { broadcast: { self: false } } });
    state.channel = ch;

    ch.on("broadcast", { event: "ring" }, ({ payload }) => {
      if (!payload || payload.from === state.peerId) return;
      if (state.status !== "idle") return;
      const me = getMe();
      if (me.id && payload.callerId && payload.callerId === me.id && payload.targetId === "everyone") return;
      const isForMe = payload.targetId === "everyone" || !payload.targetId || payload.targetId === me.id;
      if (!isForMe) return;

      state.status = "incoming";
      state.callType = payload.callType === "video" ? "video" : "voice";
      state.speakerOn = true;
      state.callId = payload.callId;
      state.roomId = payload.roomId || "everyone";
      state.remoteLabel = payload.callerName || "Family Member";
      state.remotePhoto = payload.callerPhoto || "";
      state.pendingIncoming = payload;

      const isVid = state.callType === "video";
      const subText = payload.targetId === "everyone"
        ? (isVid ? "Incoming Family Group Video Call… (వీడియో కాల్)" : "Incoming Family Group Voice Call… (గ్రూప్ కాల్)")
        : (isVid ? "Incoming Family Video Call… (వీడియో కాల్)" : "Incoming Family Voice Call… (వాయిస్ కాల్)");

      showOverlay("incoming", state.remoteLabel, state.remotePhoto, subText);
      startRingtone();
      state.missTimer = setTimeout(() => {
        if (state.status === "incoming") {
          state.status = "idle";
          state.pendingIncoming = null;
          hideOverlay();
        }
      }, 15000);
    });

    ch.on("broadcast", { event: "cancel" }, ({ payload }) => {
      if (payload && payload.callId === state.callId && state.status === "incoming") {
        state.status = "idle";
        state.pendingIncoming = null;
        hideOverlay();
      }
    });

    ch.on("broadcast", { event: "decline" }, ({ payload }) => {
      if (payload && payload.callId === state.callId && state.status === "outgoing" && state.targetId !== "everyone") {
        document.getElementById("cfVcSub").textContent = "Call declined";
        setTimeout(endCall, 1200);
      }
    });

    ch.on("broadcast", { event: "accept" }, async ({ payload }) => {
      if (!payload || payload.from === state.peerId || payload.callId !== state.callId) return;
      if (state.status !== "outgoing" && state.status !== "active") return;
      stopRingtone();
      try {
        await ensureMedia(state.callType);
        const me = getMe();
        if (state.peerId > payload.from) {
          await createOffer(payload.from, payload.name, payload.photo);
        } else {
          getOrCreatePeer(payload.from, payload.name, payload.photo);
          // Notify newcomer so they send us an offer immediately (guarantees N-peer mesh!)
          sendSignal("peer_here", {
            to: payload.from,
            callId: state.callId,
            name: me.nameEn || "Family",
            photo: me.id ? getMemberPhoto(me.id) : "",
          });
        }
      } catch {}
    });

    ch.on("broadcast", { event: "peer_here" }, async ({ payload }) => {
      if (!payload || payload.to !== state.peerId || payload.callId !== state.callId) return;
      if (state.status !== "active" && state.status !== "outgoing") return;
      try {
        await ensureMedia(state.callType);
        if (!state.peers.has(payload.from) || state.peerId > payload.from) {
          await createOffer(payload.from, payload.name, payload.photo);
        }
      } catch {}
    });

    ch.on("broadcast", { event: "offer" }, async ({ payload }) => {
      if (!payload || payload.to !== state.peerId || payload.callId !== state.callId) return;
      if (state.status !== "active" && state.status !== "outgoing") return;
      const entry = getOrCreatePeer(payload.from, payload.name, payload.photo);
      try {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        while (entry.pendingIce.length) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(entry.pendingIce.shift())).catch(() => {});
        }
        const ans = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(ans);
        sendSignal("answer", { to: payload.from, callId: state.callId, sdp: ans });
      } catch {}
    });

    ch.on("broadcast", { event: "answer" }, async ({ payload }) => {
      if (!payload || payload.to !== state.peerId || payload.callId !== state.callId) return;
      const entry = state.peers.get(payload.from);
      if (!entry) return;
      try {
        if (entry.pc.signalingState === "have-local-offer") {
          await entry.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          while (entry.pendingIce.length) {
            await entry.pc.addIceCandidate(new RTCIceCandidate(entry.pendingIce.shift())).catch(() => {});
          }
        }
      } catch {}
    });

    ch.on("broadcast", { event: "ice" }, async ({ payload }) => {
      if (!payload || payload.to !== state.peerId || payload.callId !== state.callId) return;
      const entry = state.peers.get(payload.from);
      if (!entry || !payload.candidate) return;
      try {
        if (entry.pc.remoteDescription) await entry.pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
        else entry.pendingIce.push(payload.candidate);
      } catch {}
    });

    ch.on("broadcast", { event: "cam_state" }, ({ payload }) => {
      if (!payload || payload.callId !== state.callId) return;
      const entry = state.peers.get(payload.from);
      if (!entry) return;
      entry.camOff = Boolean(payload.camOff);
      const av = entry.tileEl.querySelector(".cf-vc-tile-av");
      if (av) av.hidden = !entry.camOff;
    });

    ch.on("broadcast", { event: "hangup" }, ({ payload }) => {
      if (!payload || payload.callId !== state.callId) return;
      cleanupPeer(payload.from);
      if (state.peers.size === 0 && state.targetId !== "everyone" && state.status === "active") {
        endCall();
      }
    });

    ch.subscribe((s) => {
      state.subscribed = s === "SUBSCRIBED";
    });
    return ch;
  }

  async function startCall({ targetId = "everyone", targetName = "Everyone (Family Group)", targetPhoto = "", roomId = "everyone", callType = "voice" } = {}) {
    await ensureChannel();
    const me = getMe();
    state.callType = callType === "video" ? "video" : "voice";
    state.facingMode = "user";
    state.speakerOn = true; // Loudspeaker default for both voice & video
    try {
      await ensureMedia(state.callType);
    } catch {
      alert(`Please allow ${state.callType === "video" ? "Camera & Microphone" : "Microphone"} permission to start the call!`);
      return;
    }

    state.status = "outgoing";
    state.callId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    state.roomId = roomId;
    state.targetId = targetId;
    state.remoteLabel = targetName;
    state.remotePhoto = targetPhoto || (targetId !== "everyone" ? getMemberPhoto(targetId) : "");
    state.muted = false;
    syncCtrlUI();

    const isVid = state.callType === "video";
    showOverlay(
      "outgoing",
      targetName,
      state.remotePhoto,
      targetId === "everyone"
        ? `Ringing Chandragiri Family Group (${isVid ? "Video" : "Voice"})…`
        : `${isVid ? "Video " : ""}Calling ${targetName}…`
    );
    startRingtone();

    const callerName = me.nameEn || "Family Member";
    const callerPhoto = me.id ? getMemberPhoto(me.id) : "";
    sendSignal("ring", {
      callId: state.callId,
      callType: state.callType,
      roomId,
      targetId,
      callerId: me.id || "",
      callerName,
      callerPhoto,
    });

    state.missTimer = setTimeout(() => {
      if (state.status === "outgoing") {
        document.getElementById("cfVcSub").textContent = "No answer — Missed Call sent";
        fetch("/api/notify-family", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "call",
            callType: state.callType,
            authorName: callerName,
            title: `Missed ${isVid ? "Video" : "Voice"} Call from ${callerName}`,
            message: "Tap to open Family Chat & call back!",
            url: "/chat.html?mode=app",
          }),
        }).catch(() => {});
        setTimeout(endCall, 1200);
      }
    }, 15000);

    // Trigger High-Priority Closed-App FCM Data-Only Call Wake-Up + Web Push VAPID broadcast!
    fetch("/api/trigger-call", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callType: state.callType,
        roomId,
        callId: state.callId,
        callerId: me.id || "",
        callerName,
        callerPhoto,
      }),
    }).catch(() => {});
  }

  async function acceptIncomingCall() {
    if (state.status !== "incoming" || !state.pendingIncoming) return;
    stopRingtone();
    state.callType = state.pendingIncoming.callType === "video" ? "video" : "voice";
    state.facingMode = "user";
    state.speakerOn = true;
    try {
      await ensureMedia(state.callType);
    } catch {
      alert(`Please allow ${state.callType === "video" ? "Camera & Microphone" : "Microphone"} permission to answer!`);
      declineIncomingCall();
      return;
    }
    state.status = "active";
    state.targetId = state.pendingIncoming.targetId || "everyone";
    showOverlay("active", state.remoteLabel, state.remotePhoto, state.callType === "video" ? "🟢 Connecting video…" : "🟢 Connecting audio…");
    syncCtrlUI();

    const me = getMe();
    sendSignal("accept", {
      callId: state.callId,
      callType: state.callType,
      name: me.nameEn || "Family",
      photo: me.id ? getMemberPhoto(me.id) : "",
    });
    if (state.pendingIncoming.from) {
      if (state.peerId > state.pendingIncoming.from) {
        await createOffer(state.pendingIncoming.from, state.remoteLabel, state.remotePhoto);
      } else {
        getOrCreatePeer(state.pendingIncoming.from, state.remoteLabel, state.remotePhoto);
      }
    }
    startCallTimer();
  }

  function declineIncomingCall() {
    if (state.callId) sendSignal("decline", { callId: state.callId });
    state.status = "idle";
    state.pendingIncoming = null;
    hideOverlay();
  }

  function syncCtrlUI() {
    const mBtn = document.getElementById("cfVcMuteBtn");
    const mLbl = document.getElementById("cfVcMuteLbl");
    if (mBtn) {
      mBtn.classList.toggle("is-active", state.muted);
      mBtn.textContent = state.muted ? "🔇" : "🎤";
    }
    if (mLbl) mLbl.textContent = state.muted ? "Unmute" : "Mute";
    const cBtn = document.getElementById("cfVcCamBtn");
    const cLbl = document.getElementById("cfVcCamLbl");
    if (cBtn) {
      cBtn.classList.toggle("is-active", state.camOff);
      cBtn.textContent = state.camOff ? "🚫" : "📷";
    }
    if (cLbl) cLbl.textContent = state.camOff ? "Cam Off" : "Camera";
    const sBtn = document.getElementById("cfVcSpeakerBtn");
    if (sBtn) sBtn.classList.toggle("is-active", state.speakerOn);
    const sLbl = document.getElementById("cfVcSpeakerLbl");
    if (sLbl) sLbl.textContent = state.speakerOn ? "Speaker" : "Earpiece";
  }

  function toggleMute() {
    if (!state.localStream) return;
    state.muted = !state.muted;
    state.localStream.getAudioTracks().forEach((t) => { t.enabled = !state.muted; });
    syncCtrlUI();
  }

  function toggleCamera() {
    if (!state.localStream || state.callType !== "video") return;
    const vidTracks = state.localStream.getVideoTracks();
    if (!vidTracks.length) return;
    state.camOff = !state.camOff;
    vidTracks.forEach((t) => { t.enabled = !state.camOff; });
    sendSignal("cam_state", { callId: state.callId, camOff: state.camOff });
    syncCtrlUI();
    refreshVideoLayout();
  }

  async function flipCamera() {
    if (state.callType !== "video" || !state.localStream) return;
    const nextMode = state.facingMode === "user" ? "environment" : "user";
    let newStream = null;
    try {
      newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextMode, width: { ideal: 640 }, height: { ideal: 960 } },
        audio: false,
      });
    } catch {
      return;
    }
    const newTrack = newStream.getVideoTracks()[0];
    if (!newTrack) return;
    newTrack.enabled = !state.camOff;
    const oldTrack = state.localStream.getVideoTracks()[0];
    if (oldTrack) {
      state.localStream.removeTrack(oldTrack);
      try { oldTrack.stop(); } catch {}
    }
    state.localStream.addTrack(newTrack);
    state.facingMode = nextMode;

    // Replace video track seamlessly across all active peer connections without dropping the call!
    state.peers.forEach(({ pc }) => {
      const sender = pc.getSenders().find((s) => s.track && s.track.kind === "video");
      if (sender) sender.replaceTrack(newTrack).catch(() => {});
    });
    refreshVideoLayout();
  }

  function toggleSpeaker() {
    state.speakerOn = !state.speakerOn;
    state.peers.forEach(({ audioEl }) => {
      if (!audioEl) return;
      audioEl.volume = state.speakerOn ? 1.0 : 0.42;
      if (audioEl._boostGain) {
        audioEl._boostGain.gain.value = state.speakerOn ? 1.85 : 0.55;
      }
    });
    syncCtrlUI();
  }

  function endCall() {
    if (state.status === "outgoing" && state.callId) {
      sendSignal("cancel", { callId: state.callId });
    } else if (state.callId) {
      sendSignal("hangup", { callId: state.callId });
    }
    state.peers.forEach((_, pid) => cleanupPeer(pid));
    state.peers.clear();
    if (state.localStream) {
      state.localStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      state.localStream = null;
    }
    state.status = "idle";
    state.callType = "voice";
    state.callId = "";
    state.camOff = false;
    state.pendingIncoming = null;
    hideOverlay();
  }

  function registerDeviceToken() {
    try {
      const cap = window.Capacitor;
      const pushPlugin = cap && cap.Plugins && cap.Plugins.PushNotifications;
      if (!pushPlugin) return;
      const me = getMe();
      const platform = typeof cap.getPlatform === "function" ? cap.getPlatform() : "android";
      pushPlugin.addListener("registration", (ev) => {
        const token = ev && ev.value;
        if (!token) return;
        fetch("/api/save-device-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            memberId: me.id || "",
            memberName: me.nameEn || "Family Member",
            platform,
          }),
        }).catch(() => {});
      });
      pushPlugin.requestPermissions().then((res) => {
        if (res && res.receive === "granted") {
          pushPlugin.register();
        }
      }).catch(() => {});
    } catch {}
  }

  function checkLaunchIncomingCall() {
    try {
      const qs = new URLSearchParams(location.search);
      if (qs.get("incomingCall") === "true" || qs.get("answer") === "1") {
        const callType = qs.get("callType") === "video" ? "video" : "voice";
        const roomId = qs.get("roomId") || "everyone";
        const callId = qs.get("callId") || `c_${Date.now()}`;
        const callerName = qs.get("callerName") || "Chandragiri Family";
        const callerPhoto = qs.get("callerPhoto") || "";
        state.status = "incoming";
        state.callType = callType;
        state.roomId = roomId;
        state.callId = callId;
        state.remoteLabel = callerName;
        state.remotePhoto = callerPhoto;
        state.pendingIncoming = { from: "", targetId: "everyone", callId, roomId, callType, callerName, callerPhoto };
        showOverlay(
          "incoming",
          callerName,
          callerPhoto,
          callType === "video"
            ? "Incoming Family Video Call… (వీడియో కాల్)"
            : "Incoming Family Voice Call… (వాయిస్ కాల్)"
        );
        startRingtone();
      }
    } catch {}
  }

  function boot() {
    injectStylesAndDOM();
    registerDeviceToken();
    checkLaunchIncomingCall();
    let tries = 0;
    const connect = () => {
      if (getSupabase()) {
        ensureChannel();
      } else if (tries < 15) {
        tries++;
        setTimeout(connect, 400);
      }
    };
    connect();
  }

  window.CF_VOICE_CALL = {
    startCall,
    startVideoCall: (opts = {}) => startCall(Object.assign({}, opts, { callType: "video" })),
    endCall,
    registerDeviceToken,
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
