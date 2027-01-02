/**
 * Chandragiri Family — Native Built-In Group Video Call Engine
 * - Uses WebRTC (RTCPeerConnection + getUserMedia) with ZERO third-party iframes,
 *   ZERO X-Frame-Options blocks, ZERO login prompts, and ZERO 502 errors!
 * - Uses the existing Supabase Realtime broadcast channel (js/cloud-config.js)
 *   for instant phone <-> phone <-> laptop signaling.
 * - Deterministic offerer rule (larger peerId creates offer) eliminates glare.
 * - Supports 1-tap "Ring Everyone" via /api/notify-family Web Push!
 */
(function () {
  "use strict";

  const ROOM_CHANNEL = "cf-family-video-call-2026";
  const NAME_KEY = "cf_caller_name";
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
  ];

  const $ = (id) => document.getElementById(id);

  const state = {
    peerId: `cf_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`,
    name: "",
    localStream: null,
    facingMode: "user",
    micMuted: false,
    camOff: false,
    glowOn: true,
    spotlight: false,
    speakerOn: true,
    inCall: false,
    speakTimer: null,
    audioCtx: null,
    sbClient: null,
    channel: null,
    peers: new Map(), // peerId -> { pc, name, muted, camOff, pendingCandidates[], stream, tile }
  };

  function getSavedName() {
    return (localStorage.getItem(NAME_KEY) || "").trim();
  }

  function getCallerName() {
    const n = ($("vcNameInput").value || "").trim() || "Family Member";
    try { localStorage.setItem(NAME_KEY, n); } catch {}
    state.name = n;
    return n;
  }

  function setStatus(el, msg, isErr) {
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("is-err", Boolean(isErr));
    el.hidden = false;
  }

  function getSupabase() {
    if (state.sbClient) return state.sbClient;
    const cfg = window.CF_CLOUD_CONFIG || {};
    const url = (cfg.supabaseUrl || "").trim();
    const key = (cfg.supabaseAnonKey || "").trim();
    if (!url || !key || !window.supabase || typeof window.supabase.createClient !== "function") {
      return null;
    }
    state.sbClient = window.supabase.createClient(url, key, {
      realtime: { params: { eventsPerSecond: 20 } },
    });
    return state.sbClient;
  }

  function buildWaUrl() {
    const joinLink = `${location.origin}/call.html?join=1`;
    const who = ($("vcNameInput").value || "").trim() || "Chandragiri Family";
    const txt = `📞 ${who} started a Chandragiri Family Video Call!\nTap here to join live face-to-face:\n${joinLink}`;
    return `https://wa.me/?text=${encodeURIComponent(txt)}`;
  }

  function syncWaLinks() {
    const wa = buildWaUrl();
    if ($("vcWaShareBtn")) $("vcWaShareBtn").href = wa;
    if ($("vcStageWaBtn")) $("vcStageWaBtn").href = wa;
  }

  function updateParticipantUI() {
    const count = 1 + state.peers.size;
    const badge = $("vcCountBadge");
    if (badge) {
      badge.textContent = count === 1 ? "Waiting for family… (1 in call)" : `🟢 ${count} in call`;
    }
    const grid = $("vcVideoGrid");
    if (grid) {
      grid.classList.toggle("is-solo", count === 1);
      grid.classList.toggle("is-duo", count === 2);
      grid.classList.toggle("is-group", count >= 3);
    }
    const waitBox = $("vcWaitingCard");
    if (waitBox) waitBox.hidden = count > 1;
  }

  function ensureTile(peerId, label, isLocal) {
    const grid = $("vcVideoGrid");
    let tile = document.getElementById(`vcTile_${peerId}`);
    if (tile) return tile;

    tile = document.createElement("div");
    tile.id = `vcTile_${peerId}`;
    tile.className = `vc-tile ${isLocal ? "is-local" : "is-remote"}`;
    tile.innerHTML = `
      <video autoplay playsinline ${isLocal ? "muted" : ""}></video>
      <div class="vc-tile-placeholder" hidden><span>${String(label || "F").trim().charAt(0).toUpperCase() || "👤"}</span></div>
      <div class="vc-tile-top">
        <span class="vc-net-badge">● HD</span>
      </div>
      <div class="vc-tile-bar">
        <span class="vc-tile-name">${String(label || "Family").replace(/</g, "&lt;")}</span>
        <span class="vc-tile-state"></span>
      </div>
    `;
    tile.addEventListener("click", () => {
      if (!state.spotlight) return;
      document.querySelectorAll("#vcVideoGrid .vc-tile").forEach((t) => t.classList.toggle("is-spotlight-main", t === tile));
    });
    if (isLocal && state.glowOn) tile.classList.add("is-glow");
    grid.appendChild(tile);
    return tile;
  }

  function updateTileState(peerId, muted, camOff, label) {
    const tile = document.getElementById(`vcTile_${peerId}`);
    if (!tile) return;
    if (label) {
      const nameEl = tile.querySelector(".vc-tile-name");
      if (nameEl) nameEl.textContent = label;
    }
    const stateEl = tile.querySelector(".vc-tile-state");
    if (stateEl) {
      stateEl.textContent = `${muted ? "🔇" : ""}${camOff ? " 🚫📹" : ""}`.trim();
    }
    const vid = tile.querySelector("video");
    const ph = tile.querySelector(".vc-tile-placeholder");
    if (vid && ph) {
      vid.style.opacity = camOff ? "0" : "1";
      ph.hidden = !camOff;
    }
  }

  function removePeer(peerId) {
    const entry = state.peers.get(peerId);
    if (!entry) return;
    try { entry.pc.close(); } catch {}
    const tile = document.getElementById(`vcTile_${peerId}`);
    if (tile) tile.remove();
    state.peers.delete(peerId);
    updateParticipantUI();
  }

  function sendSignal(event, payload) {
    if (!state.channel) return;
    state.channel.send({
      type: "broadcast",
      event,
      payload: Object.assign({ from: state.peerId }, payload),
    }).catch(() => {});
  }

  function getOrCreatePeer(remoteId, remoteName) {
    let entry = state.peers.get(remoteId);
    if (entry) {
      if (remoteName) {
        entry.name = remoteName;
        updateTileState(remoteId, entry.muted, entry.camOff, remoteName);
      }
      return entry;
    }

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const tile = ensureTile(remoteId, remoteName || "Family Member", false);
    const remoteVid = tile.querySelector("video");
    const remoteStream = new MediaStream();
    remoteVid.srcObject = remoteStream;

    entry = {
      pc,
      name: remoteName || "Family Member",
      muted: false,
      camOff: false,
      pendingCandidates: [],
      stream: remoteStream,
      tile,
    };
    state.peers.set(remoteId, entry);
    updateParticipantUI();

    if (state.localStream) {
      state.localStream.getTracks().forEach((track) => {
        try { pc.addTrack(track, state.localStream); } catch {}
      });
    }

    pc.ontrack = (ev) => {
      if (ev.streams && ev.streams[0]) {
        remoteVid.srcObject = ev.streams[0];
      } else if (ev.track) {
        remoteStream.addTrack(ev.track);
        remoteVid.srcObject = remoteStream;
      }
      remoteVid.play().catch(() => {});
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        sendSignal("ice", { to: remoteId, candidate: ev.candidate });
      }
    };

    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === "failed" || s === "closed") {
        removePeer(remoteId);
      }
    };

    return entry;
  }

  async function createAndSendOffer(remoteId, remoteName) {
    const entry = getOrCreatePeer(remoteId, remoteName);
    try {
      const offer = await entry.pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await entry.pc.setLocalDescription(offer);
      sendSignal("offer", { to: remoteId, name: state.name, sdp: offer });
    } catch (err) {
      console.warn("[FamilyCall] Offer failed:", err);
    }
  }

  async function handleIncomingOffer(msg) {
    if (msg.to !== state.peerId || !state.inCall) return;
    const entry = getOrCreatePeer(msg.from, msg.name);
    try {
      await entry.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
      while (entry.pendingCandidates.length) {
        const c = entry.pendingCandidates.shift();
        await entry.pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
      const answer = await entry.pc.createAnswer();
      await entry.pc.setLocalDescription(answer);
      sendSignal("answer", { to: msg.from, name: state.name, sdp: answer });
    } catch (err) {
      console.warn("[FamilyCall] Answer failed:", err);
    }
  }

  async function handleIncomingAnswer(msg) {
    if (msg.to !== state.peerId || !state.inCall) return;
    const entry = state.peers.get(msg.from);
    if (!entry) return;
    try {
      if (entry.pc.signalingState === "have-local-offer") {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        while (entry.pendingCandidates.length) {
          const c = entry.pendingCandidates.shift();
          await entry.pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
        }
      }
    } catch (err) {
      console.warn("[FamilyCall] Set answer failed:", err);
    }
  }

  async function handleIncomingIce(msg) {
    if (msg.to !== state.peerId || !state.inCall) return;
    const entry = state.peers.get(msg.from);
    if (!entry || !msg.candidate) return;
    try {
      if (entry.pc.remoteDescription) {
        await entry.pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
      } else {
        entry.pendingCandidates.push(msg.candidate);
      }
    } catch {}
  }

  async function startLocalMedia(facing) {
    const constraints = {
      video: {
        facingMode: facing || "user",
        width: { ideal: 640, max: 960 },
        height: { ideal: 480, max: 720 },
        frameRate: { ideal: 24, max: 30 },
      },
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    };
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch {
      // Fallback: try audio-only if camera missing or denied
      return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    }
  }

  async function joinCall() {
    if (state.inCall) return;
    const who = getCallerName();
    const joinBtn = $("vcJoinBtn");
    joinBtn.disabled = true;
    setStatus($("vcStatus"), "⏳ Opening camera & microphone…", false);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus($("vcStatus"), "⚠️ Camera/Mic requires HTTPS Chrome, Safari, or the installed Chandragiri Family App.", true);
      joinBtn.disabled = false;
      return;
    }

    const sb = getSupabase();
    if (!sb) {
      setStatus($("vcStatus"), "⚠️ Cloud signaling is still loading. Wait 2 seconds and tap Join again!", true);
      joinBtn.disabled = false;
      return;
    }

    try {
      state.localStream = await startLocalMedia(state.facingMode);
    } catch {
      setStatus($("vcStatus"), "⚠️ Please tap 'Allow' for Camera & Microphone permission, then tap Join again!", true);
      joinBtn.disabled = false;
      return;
    }

    state.inCall = true;
    state.micMuted = false;
    state.camOff = state.localStream.getVideoTracks().length === 0;

    // Show call stage and mount local self-view tile
    $("vcLobby").hidden = true;
    $("vcStage").hidden = false;
    $("vcVideoGrid").innerHTML = "";
    const localTile = ensureTile(state.peerId, `${who} (You)`, true);
    const localVid = localTile.querySelector("video");
    localVid.srcObject = state.localStream;
    localVid.play().catch(() => {});
    updateTileState(state.peerId, state.micMuted, state.camOff, `${who} (You)`);
    syncControlButtons();
    updateParticipantUI();
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Connect to Supabase Realtime broadcast channel
    const ch = sb.channel(ROOM_CHANNEL, {
      config: { broadcast: { self: false } },
    });
    state.channel = ch;

    ch.on("broadcast", { event: "join" }, ({ payload }) => {
      if (!payload || !payload.from || payload.from === state.peerId || !state.inCall) return;
      // Reply so the newcomer learns about us immediately
      sendSignal("here", { to: payload.from, name: state.name, muted: state.micMuted, camOff: state.camOff });
      if (state.peerId > payload.from) {
        createAndSendOffer(payload.from, payload.name);
      } else {
        getOrCreatePeer(payload.from, payload.name);
      }
    });

    ch.on("broadcast", { event: "here" }, ({ payload }) => {
      if (!payload || !payload.from || payload.from === state.peerId || !state.inCall) return;
      if (payload.to && payload.to !== state.peerId) return;
      const entry = getOrCreatePeer(payload.from, payload.name);
      entry.muted = Boolean(payload.muted);
      entry.camOff = Boolean(payload.camOff);
      updateTileState(payload.from, entry.muted, entry.camOff, payload.name);
      if (state.peerId > payload.from) {
        createAndSendOffer(payload.from, payload.name);
      }
    });

    ch.on("broadcast", { event: "offer" }, ({ payload }) => { if (payload) handleIncomingOffer(payload); });
    ch.on("broadcast", { event: "answer" }, ({ payload }) => { if (payload) handleIncomingAnswer(payload); });
    ch.on("broadcast", { event: "ice" }, ({ payload }) => { if (payload) handleIncomingIce(payload); });
    ch.on("broadcast", { event: "state" }, ({ payload }) => {
      if (!payload || !payload.from || payload.from === state.peerId) return;
      const entry = state.peers.get(payload.from);
      if (!entry) return;
      entry.muted = Boolean(payload.muted);
      entry.camOff = Boolean(payload.camOff);
      updateTileState(payload.from, entry.muted, entry.camOff, entry.name);
      const t = document.getElementById(`vcTile_${payload.from}`);
      if (t && typeof payload.glow === "boolean") t.classList.toggle("is-glow", payload.glow);
    });
    ch.on("broadcast", { event: "reaction" }, ({ payload }) => {
      if (payload && payload.emoji) spawnFloatingEmoji(payload.emoji);
    });
    ch.on("broadcast", { event: "chat" }, ({ payload }) => {
      if (payload && payload.text) appendCallChatMsg(payload.name || "Family", payload.text);
    });
    ch.on("broadcast", { event: "leave" }, ({ payload }) => {
      if (payload && payload.from) removePeer(payload.from);
    });

    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        sendSignal("join", { name: state.name, muted: state.micMuted, camOff: state.camOff, glow: state.glowOn });
        startSpeakingMonitor();
        setStatus($("vcStageStatus"), "🟢 Connected! Tap 🔔 Ring All or 🎉 React to celebrate live together!", false);
        setTimeout(() => { if ($("vcStageStatus")) $("vcStageStatus").hidden = true; }, 5000);
      }
    });

    joinBtn.disabled = false;
  }

  function syncControlButtons() {
    const muteBtn = $("vcMuteBtn");
    const camBtn = $("vcCamBtn");
    if (muteBtn) {
      muteBtn.textContent = state.micMuted ? "🔇 Unmute" : "🎤 Mic On";
      muteBtn.classList.toggle("is-off", state.micMuted);
    }
    if (camBtn) {
      camBtn.textContent = state.camOff ? "🚫 Cam Off" : "📹 Cam On";
      camBtn.classList.toggle("is-off", state.camOff);
    }
  }

  function toggleMute() {
    if (!state.localStream) return;
    state.micMuted = !state.micMuted;
    state.localStream.getAudioTracks().forEach((t) => { t.enabled = !state.micMuted; });
    updateTileState(state.peerId, state.micMuted, state.camOff, `${state.name} (You)`);
    syncControlButtons();
    sendSignal("state", { muted: state.micMuted, camOff: state.camOff });
  }

  function toggleCamera() {
    if (!state.localStream) return;
    const tracks = state.localStream.getVideoTracks();
    if (!tracks.length) return;
    state.camOff = !state.camOff;
    tracks.forEach((t) => { t.enabled = !state.camOff; });
    updateTileState(state.peerId, state.micMuted, state.camOff, `${state.name} (You)`);
    syncControlButtons();
    sendSignal("state", { muted: state.micMuted, camOff: state.camOff });
  }

  async function flipCamera() {
    if (!state.localStream || !state.inCall) return;
    const nextFacing = state.facingMode === "user" ? "environment" : "user";
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      const newTrack = newStream.getVideoTracks()[0];
      if (!newTrack) return;
      const oldTrack = state.localStream.getVideoTracks()[0];
      if (oldTrack) {
        state.localStream.removeTrack(oldTrack);
        oldTrack.stop();
      }
      state.localStream.addTrack(newTrack);
      newTrack.enabled = !state.camOff;
      state.facingMode = nextFacing;

      // Hot-swap video track inside every active peer connection without dropping call!
      state.peers.forEach(({ pc }) => {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === "video");
        if (sender) sender.replaceTrack(newTrack).catch(() => {});
      });

      const localTile = document.getElementById(`vcTile_${state.peerId}`);
      if (localTile) {
        const v = localTile.querySelector("video");
        if (v) v.srcObject = state.localStream;
      }
    } catch {
      setStatus($("vcStageStatus"), "ℹ️ Only one camera found on this device.", true);
    }
  }

  function leaveCall() {
    sendSignal("leave", {});
    state.inCall = false;
    if (state.speakTimer) { clearInterval(state.speakTimer); state.speakTimer = null; }
    state.peers.forEach((_, pid) => removePeer(pid));
    state.peers.clear();
    if (state.localStream) {
      state.localStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      state.localStream = null;
    }
    if (state.channel && state.sbClient) {
      try { state.sbClient.removeChannel(state.channel); } catch {}
      state.channel = null;
    }
    $("vcVideoGrid").innerHTML = "";
    if ($("vcReactionBar")) $("vcReactionBar").hidden = true;
    if ($("vcChatDrawer")) $("vcChatDrawer").hidden = true;
    if ($("vcChatMsgs")) $("vcChatMsgs").innerHTML = "";
    $("vcStage").hidden = true;
    $("vcLobby").hidden = false;
    $("vcStatus").hidden = true;
  }

  async function ringAllFamily(targetStatusEl, btn) {
    const who = getCallerName();
    if (btn) btn.disabled = true;
    setStatus(targetStatusEl, "🔔 Ringing all Chandragiri Family App members…", false);
    try {
      const resp = await fetch("/api/notify-family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "call",
          authorName: who,
          title: `📞 ${who} is calling the family!`,
          message: "Tap to join the Chandragiri Family live Video Call right now!",
          url: "/call.html?mode=app&join=1",
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (data && data.ok) {
        setStatus(targetStatusEl, `✅ Alert sent to ${data.sent || "all"} family phone(s)!`, false);
      } else {
        setStatus(targetStatusEl, "ℹ️ Alert sent best-effort — share the WhatsApp link too!", true);
      }
    } catch {
      setStatus(targetStatusEl, "⚠️ Could not reach alert server. Share the WhatsApp link!", true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function spawnFloatingEmoji(emoji) {
    const layer = $("vcEmojiLayer");
    if (!layer) return;
    const el = document.createElement("span");
    el.className = "vcr-float-emoji";
    el.textContent = emoji;
    el.style.left = `${14 + Math.random() * 72}%`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function appendCallChatMsg(sender, text) {
    const list = $("vcChatMsgs");
    if (!list) return;
    const row = document.createElement("div");
    row.className = "vcr-cmsg";
    row.innerHTML = `<strong>${String(sender || "Family").replace(/</g, "&lt;")}</strong><span>${String(text || "").replace(/</g, "&lt;")}</span>`;
    list.appendChild(row);
    list.scrollTop = list.scrollHeight;
  }

  function startSpeakingMonitor() {
    if (state.speakTimer || !state.localStream) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = state.audioCtx || new AC();
      state.audioCtx = ctx;
      const src = ctx.createMediaStreamSource(state.localStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      state.speakTimer = setInterval(() => {
        if (!state.inCall) { clearInterval(state.speakTimer); state.speakTimer = null; return; }
        analyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const avg = sum / buf.length;
        const localTile = document.getElementById(`vcTile_${state.peerId}`);
        if (localTile) localTile.classList.toggle("is-speaking", !state.micMuted && avg > 24);
      }, 180);
    } catch {}
  }

  function toggleGlow() {
    state.glowOn = !state.glowOn;
    const localTile = document.getElementById(`vcTile_${state.peerId}`);
    if (localTile) localTile.classList.toggle("is-glow", state.glowOn);
    const btn = $("vcGlowBtn");
    if (btn) btn.classList.toggle("is-glow-on", state.glowOn);
    sendSignal("state", { muted: state.micMuted, camOff: state.camOff, glow: state.glowOn });
  }

  function toggleSpotlight() {
    state.spotlight = !state.spotlight;
    const grid = $("vcVideoGrid");
    const btn = $("vcSpotlightBtn");
    if (grid) {
      grid.classList.toggle("is-spotlight", state.spotlight);
      const tiles = [...grid.querySelectorAll(".vc-tile")];
      tiles.forEach((t, i) => t.classList.toggle("is-spotlight-main", state.spotlight && i === (tiles.length > 1 ? 1 : 0)));
    }
    if (btn) btn.classList.toggle("is-active", state.spotlight);
  }

  function toggleSpeaker() {
    state.speakerOn = !state.speakerOn;
    document.querySelectorAll("#vcVideoGrid .vc-tile.is-remote video").forEach((v) => { v.muted = !state.speakerOn; });
    const btn = $("vcSpeakerBtn");
    if (btn) {
      btn.textContent = state.speakerOn ? "🔊 Speaker" : "🔇 Audio Off";
      btn.classList.toggle("is-off", !state.speakerOn);
    }
  }

  function init() {
    const saved = getSavedName();
    if (saved) $("vcNameInput").value = saved;
    $("vcNameInput").addEventListener("input", syncWaLinks);
    syncWaLinks();

    $("vcJoinBtn").addEventListener("click", joinCall);
    $("vcRingBtn").addEventListener("click", () => ringAllFamily($("vcStatus"), $("vcRingBtn")));
    $("vcStageRingBtn").addEventListener("click", () => ringAllFamily($("vcStageStatus"), $("vcStageRingBtn")));
    $("vcMuteBtn").addEventListener("click", toggleMute);
    $("vcCamBtn").addEventListener("click", toggleCamera);
    $("vcFlipBtn").addEventListener("click", flipCamera);
    $("vcGlowBtn")?.addEventListener("click", toggleGlow);
    if ($("vcGlowBtn")) $("vcGlowBtn").classList.toggle("is-glow-on", state.glowOn);
    $("vcSpeakerBtn")?.addEventListener("click", toggleSpeaker);
    $("vcSpotlightBtn")?.addEventListener("click", toggleSpotlight);
    $("vcReactToggleBtn")?.addEventListener("click", () => {
      const bar = $("vcReactionBar");
      if (bar) bar.hidden = !bar.hidden;
    });
    document.querySelectorAll("[data-vc-emoji]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const emoji = btn.getAttribute("data-vc-emoji");
        spawnFloatingEmoji(emoji);
        sendSignal("reaction", { emoji });
      });
    });
    $("vcChatToggleBtn")?.addEventListener("click", () => {
      const dr = $("vcChatDrawer");
      if (dr) dr.hidden = !dr.hidden;
      $("vcChatToggleBtn").classList.toggle("is-active", dr && !dr.hidden);
    });
    $("vcChatCloseBtn")?.addEventListener("click", () => {
      const dr = $("vcChatDrawer");
      if (dr) dr.hidden = true;
      $("vcChatToggleBtn")?.classList.remove("is-active");
    });
    $("vcChatForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = $("vcChatInput");
      const text = (inp && inp.value || "").trim();
      if (!text) return;
      inp.value = "";
      appendCallChatMsg(`${state.name || "You"} (You)`, text);
      sendSignal("chat", { name: state.name || "Family", text });
    });
    $("vcLeaveBtn").addEventListener("click", leaveCall);

    window.addEventListener("beforeunload", () => {
      if (state.inCall) sendSignal("leave", {});
    });

    document.querySelectorAll("[data-cf-menu-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nav = document.getElementById(btn.getAttribute("data-cf-menu-toggle"));
        if (nav) nav.classList.toggle("is-open");
      });
    });

    // Wait briefly for supabase-js CDN to initialize if opened from push alert (?join=1)
    if (new URLSearchParams(location.search).get("join") === "1") {
      let tries = 0;
      const wait = () => {
        if (getSupabase() || tries > 10) joinCall();
        else { tries++; setTimeout(wait, 250); }
      };
      wait();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
