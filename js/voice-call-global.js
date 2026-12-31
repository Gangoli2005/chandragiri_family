/**
 * Chandragiri Family — Global Phone-Style Voice Call System (WebRTC + Supabase Realtime)
 * - Mounts native-style Incoming Call Overlay & Active Call Overlay automatically
 * - Looping Web Audio API classic phone ringtone + navigator.vibrate()
 * - Big green Accept / red Decline buttons, pulsing avatar ring, live call timer
 * - Mute/Unmute, Speaker toggle, End Call — works for both 1-on-1 AND "Everyone" group chat!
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
    callId: "",
    roomId: "everyone",
    remoteLabel: "",
    remotePhoto: "",
    targetId: "", // empty/everyone = group
    localStream: null,
    muted: false,
    speakerOn: true,
    peers: new Map(), // peerId -> { pc, audioEl, name, pendingIce[] }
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

  function fmtDur(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function injectStylesAndDOM() {
    if (document.getElementById("cfVoiceOverlay")) return;
    const style = document.createElement("style");
    style.textContent = `
      .cf-vc-overlay{position:fixed;inset:0;z-index:5000;background:radial-gradient(circle at top,#14535f 0%,#0b2e37 52%,#071b21 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:max(44px,env(safe-area-inset-top)) 22px max(38px,env(safe-area-inset-bottom));text-align:center;font-family:"Poppins","Noto Sans Telugu",system-ui,sans-serif;}
      .cf-vc-overlay[hidden]{display:none!important;}
      .cf-vc-badge{padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.14);font-size:.78rem;font-weight:700;letter-spacing:.04em;color:#fde68a;}
      .cf-vc-center{display:flex;flex-direction:column;align-items:center;gap:14px;}
      .cf-vc-avatar-wrap{position:relative;width:136px;height:136px;display:grid;place-items:center;}
      .cf-vc-ring{position:absolute;inset:0;border-radius:50%;border:3px solid rgba(253,230,138,.55);animation:cfVcPulse 1.6s ease-out infinite;}
      .cf-vc-ring.r2{animation-delay:.8s;}
      @keyframes cfVcPulse{0%{transform:scale(.88);opacity:.9;}100%{transform:scale(1.45);opacity:0;}}
      .cf-vc-avatar{position:relative;z-index:2;width:124px;height:124px;border-radius:50%;background:linear-gradient(135deg,#d97706,#7c2d12);border:4px solid #fde68a;display:grid;place-items:center;font-size:2.6rem;font-weight:700;color:#fff;overflow:hidden;box-shadow:0 16px 36px rgba(0,0,0,.4);}
      .cf-vc-avatar img{width:100%;height:100%;object-fit:cover;object-position:center top;}
      .cf-vc-name{margin:0;font-size:1.65rem;font-weight:700;line-height:1.25;}
      .cf-vc-sub{margin:0;font-size:.95rem;color:#cbd5e1;font-weight:500;}
      .cf-vc-timer{font-size:1.35rem;font-weight:700;color:#86efac;letter-spacing:.06em;}
      .cf-vc-actions-in{display:flex;align-items:center;justify-content:center;gap:48px;width:100%;}
      .cf-vc-round-btn{width:74px;height:74px;border-radius:50%;border:none;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:1.75rem;color:#fff;cursor:pointer;box-shadow:0 12px 28px rgba(0,0,0,.35);transition:transform .14s ease;}
      .cf-vc-round-btn:active{transform:scale(.92);}
      .cf-vc-round-wrap{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:.82rem;font-weight:600;color:#e2e8f0;}
      .cf-vc-accept{background:linear-gradient(135deg,#16a34a,#15803d);animation:cfVcBounce 1.2s ease-in-out infinite;}
      .cf-vc-decline{background:linear-gradient(135deg,#ef4444,#b91c1c);}
      @keyframes cfVcBounce{0%,100%{transform:scale(1);}50%{transform:scale(1.08);}}
      .cf-vc-dock{display:flex;align-items:center;justify-content:center;gap:22px;width:100%;}
      .cf-vc-ctrl{width:62px;height:62px;border-radius:50%;border:1.5px solid rgba(255,255,255,.25);background:rgba(255,255,255,.14);color:#fff;font-size:1.4rem;cursor:pointer;}
      .cf-vc-ctrl.is-active{background:#f59e0b;border-color:#fde68a;color:#1e293b;}
      .cf-vc-ctrl--end{background:#dc2626;border-color:#dc2626;width:68px;height:68px;}
      .cf-vc-audio-sink{position:fixed;width:0;height:0;opacity:0;pointer-events:none;}
    `;
    document.head.appendChild(style);

    const wrap = document.createElement("div");
    wrap.id = "cfVoiceOverlay";
    wrap.className = "cf-vc-overlay";
    wrap.hidden = true;
    wrap.innerHTML = `
      <span class="cf-vc-badge" id="cfVcBadge">📞 CHANDRAGIRI FAMILY VOICE CALL</span>
      <div class="cf-vc-center">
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
          <span>Accept</span>
        </div>
      </div>

      <div class="cf-vc-dock" id="cfVcActiveBtns" hidden>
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
    document.getElementById("cfVcMuteBtn").addEventListener("click", toggleMute);
    document.getElementById("cfVcSpeakerBtn").addEventListener("click", toggleSpeaker);
    document.getElementById("cfVcEndBtn").addEventListener("click", endCall);
  }

  function renderAvatar(photoUrl, name) {
    const el = document.getElementById("cfVcAvatar");
    if (!el) return;
    if (photoUrl) {
      el.innerHTML = `<img src="${String(photoUrl).replace(/"/g, "&quot;")}" alt="" />`;
    } else {
      const ch = String(name || "F").trim().charAt(0).toUpperCase();
      el.textContent = ch || "📞";
    }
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
        // Pleasant classic warm phone chime (two-tone soft marimba ring)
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
    if (navigator.vibrate) {
      try { navigator.vibrate(0); } catch {}
    }
  }

  function startCallTimer() {
    stopCallTimer();
    state.callSeconds = 0;
    const tEl = document.getElementById("cfVcTimer");
    if (tEl) { tEl.hidden = false; tEl.textContent = "00:00"; }
    state.callTimer = setInterval(() => {
      state.callSeconds += 1;
      if (tEl) tEl.textContent = fmtDur(state.callSeconds);
    }, 1000);
  }

  function stopCallTimer() {
    if (state.callTimer) { clearInterval(state.callTimer); state.callTimer = null; }
    const tEl = document.getElementById("cfVcTimer");
    if (tEl) tEl.hidden = true;
  }

  function sendSignal(event, payload) {
    if (!state.channel) return;
    state.channel.send({
      type: "broadcast",
      event,
      payload: Object.assign({ from: state.peerId }, payload),
    }).catch(() => {});
  }

  function showOverlay(mode, label, photo, subText) {
    injectStylesAndDOM();
    const ov = document.getElementById("cfVoiceOverlay");
    ov.hidden = false;
    document.getElementById("cfVcName").textContent = label || "Family Member";
    document.getElementById("cfVcSub").textContent = subText || "";
    renderAvatar(photo, label);
    document.getElementById("cfVcIncomingBtns").hidden = mode !== "incoming";
    document.getElementById("cfVcActiveBtns").hidden = mode === "incoming";
    const ringsOn = mode === "incoming" || mode === "outgoing";
    document.getElementById("cfVcRing1").style.display = ringsOn ? "block" : "none";
    document.getElementById("cfVcRing2").style.display = ringsOn ? "block" : "none";
    if (mode !== "active") document.getElementById("cfVcTimer").hidden = true;
  }

  function hideOverlay() {
    stopRingtone();
    stopCallTimer();
    const ov = document.getElementById("cfVoiceOverlay");
    if (ov) ov.hidden = true;
  }

  function getOrCreatePeer(remoteId, remoteName) {
    if (state.peers.has(remoteId)) return state.peers.get(remoteId);
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const audioEl = document.createElement("audio");
    audioEl.autoplay = true;
    audioEl.playsInline = true;
    audioEl.volume = state.speakerOn ? 1.0 : 0.45;
    document.getElementById("cfVcAudioSink").appendChild(audioEl);

    const entry = { pc, audioEl, name: remoteName || "Family Member", pendingIce: [] };
    state.peers.set(remoteId, entry);

    if (state.localStream) {
      state.localStream.getTracks().forEach((tr) => {
        try { pc.addTrack(tr, state.localStream); } catch {}
      });
    }
    pc.ontrack = (ev) => {
      if (ev.streams && ev.streams[0]) {
        audioEl.srcObject = ev.streams[0];
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            if (!state.ringCtx) state.ringCtx = new AC();
            if (state.ringCtx.state === "suspended") state.ringCtx.resume().catch(() => {});
            const srcNode = state.ringCtx.createMediaStreamSource(ev.streams[0]);
            const gainNode = state.ringCtx.createGain();
            gainNode.gain.value = state.speakerOn ? 1.85 : 0.55;
            srcNode.connect(gainNode);
            gainNode.connect(state.ringCtx.destination);
            audioEl._boostGain = gainNode;
            audioEl.muted = true; // Output via Web Audio boost so loudspeaker stays loud & echo-free
          }
        } catch {
          audioEl.muted = false;
        }
        audioEl.play().catch(() => {});
      }
    };
    pc.onicecandidate = (ev) => {
      if (ev.candidate) sendSignal("ice", { to: remoteId, callId: state.callId, candidate: ev.candidate });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        stopRingtone();
        if (state.status !== "active") {
          state.status = "active";
          document.getElementById("cfVcSub").textContent = state.roomId === "everyone"
            ? `🟢 Group Call (${1 + state.peers.size} connected)`
            : "🟢 Connected — Crystal Clear Audio";
          document.getElementById("cfVcRing1").style.display = "none";
          document.getElementById("cfVcRing2").style.display = "none";
          startCallTimer();
        }
      } else if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        cleanupPeer(remoteId);
      }
    };
    return entry;
  }

  function cleanupPeer(remoteId) {
    const e = state.peers.get(remoteId);
    if (!e) return;
    try { e.pc.close(); } catch {}
    try { e.audioEl.remove(); } catch {}
    state.peers.delete(remoteId);
    if (state.status === "active") {
      document.getElementById("cfVcSub").textContent = state.peers.size
        ? `🟢 Connected (${1 + state.peers.size})`
        : "Waiting for others…";
    }
  }

  async function ensureMic() {
    if (state.localStream) return state.localStream;
    state.localStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
    state.muted = false;
    return state.localStream;
  }

  async function createOffer(remoteId, remoteName) {
    const entry = getOrCreatePeer(remoteId, remoteName);
    const offer = await entry.pc.createOffer({ offerToReceiveAudio: true });
    await entry.pc.setLocalDescription(offer);
    sendSignal("offer", { to: remoteId, callId: state.callId, sdp: offer, name: getMe().nameEn || "Family" });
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
      const isForMe = payload.targetId === "everyone" || !payload.targetId || payload.targetId === me.id;
      if (!isForMe) return;

      state.status = "incoming";
      state.callId = payload.callId;
      state.roomId = payload.roomId || "everyone";
      state.remoteLabel = payload.callerName || "Family Member";
      state.remotePhoto = payload.callerPhoto || "";
      state.pendingIncoming = payload;

      showOverlay(
        "incoming",
        state.remoteLabel,
        state.remotePhoto,
        payload.targetId === "everyone"
          ? "Incoming Family Group Voice Call… (గ్రూప్ కాల్)"
          : "Incoming Family Voice Call… (వాయిస్ కాల్)"
      );
      startRingtone();
      // 15-second auto-timeout -> clear incoming screen cleanly if unanswered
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
        await ensureMic();
        if (state.peerId > payload.from) {
          await createOffer(payload.from, payload.name);
        } else {
          getOrCreatePeer(payload.from, payload.name);
        }
      } catch {}
    });

    ch.on("broadcast", { event: "offer" }, async ({ payload }) => {
      if (!payload || payload.to !== state.peerId || payload.callId !== state.callId) return;
      if (state.status !== "active" && state.status !== "outgoing") return;
      const entry = getOrCreatePeer(payload.from, payload.name);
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

  async function startCall({ targetId = "everyone", targetName = "Everyone (Family Group)", targetPhoto = "", roomId = "everyone" } = {}) {
    await ensureChannel();
    const me = getMe();
    try {
      await ensureMic();
    } catch {
      alert("Please allow Microphone permission to start a voice call!");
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

    showOverlay(
      "outgoing",
      targetName,
      state.remotePhoto,
      targetId === "everyone" ? "Ringing Chandragiri Family Group…" : `Calling ${targetName}…`
    );
    startRingtone();

    const callerName = me.nameEn || "Family Member";
    const callerPhoto = me.id ? getMemberPhoto(me.id) : "";
    sendSignal("ring", {
      callId: state.callId,
      roomId,
      targetId,
      callerId: me.id || "",
      callerName,
      callerPhoto,
    });

    // 15-second auto-timeout -> Missed Call alert if nobody answers
    state.missTimer = setTimeout(() => {
      if (state.status === "outgoing") {
        document.getElementById("cfVcSub").textContent = "No answer — Missed Call sent";
        fetch("/api/notify-family", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "call",
            authorName: callerName,
            title: `Missed Call from ${callerName}`,
            message: "Tap to open Family Chat & call back!",
            url: "/chat.html?mode=app",
          }),
        }).catch(() => {});
        setTimeout(endCall, 1200);
      }
    }, 15000);

    // Also fire high-priority push alert so phones with app closed get notified!
    fetch("/api/notify-family", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "call",
        authorName: callerName,
        title: targetId === "everyone" ? `📞 ${callerName} is calling Everyone!` : `📞 ${callerName} is calling ${targetName}!`,
        message: "Tap to answer the Chandragiri Family Voice Call!",
        url: "/chat.html?mode=app&answer=1",
        priority: "high",
      }),
    }).catch(() => {});
  }

  async function acceptIncomingCall() {
    if (state.status !== "incoming" || !state.pendingIncoming) return;
    stopRingtone();
    try {
      await ensureMic();
    } catch {
      alert("Please allow Microphone permission to answer!");
      declineIncomingCall();
      return;
    }
    state.status = "active";
    state.targetId = state.pendingIncoming.targetId || "everyone";
    showOverlay("active", state.remoteLabel, state.remotePhoto, "🟢 Connecting audio…");
    syncCtrlUI();

    const me = getMe();
    sendSignal("accept", {
      callId: state.callId,
      name: me.nameEn || "Family",
    });
    if (state.peerId > state.pendingIncoming.from) {
      await createOffer(state.pendingIncoming.from, state.remoteLabel);
    } else {
      getOrCreatePeer(state.pendingIncoming.from, state.remoteLabel);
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
    const sBtn = document.getElementById("cfVcSpeakerBtn");
    if (sBtn) sBtn.classList.toggle("is-active", state.speakerOn);
  }

  function toggleMute() {
    if (!state.localStream) return;
    state.muted = !state.muted;
    state.localStream.getAudioTracks().forEach((t) => { t.enabled = !state.muted; });
    syncCtrlUI();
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
    const sLbl = document.getElementById("cfVcSpeakerLbl");
    if (sLbl) sLbl.textContent = state.speakerOn ? "Speaker" : "Earpiece";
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
    state.callId = "";
    state.pendingIncoming = null;
    hideOverlay();
  }

  function boot() {
    injectStylesAndDOM();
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

  window.CF_VOICE_CALL = { startCall, endCall };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
