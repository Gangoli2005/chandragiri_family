/**
 * Chandragiri Family Chat, Wishes & Voice Notes Engine
 * - Real-time Group Chat ("Everyone") + 1-on-1 Direct Chats for all 27 members
 * - Persists messages in Supabase `family_meta` (`cf_chat_messages_v1`) + live Realtime broadcast
 * - Quick "Send Wishes" (Birthday / Anniversary / Festival / Custom) + generated photo card upload
 * - Tap-to-record / Hold-to-record Voice Notes with animated waveform & playable audio bubbles
 * - Header Voice Call button triggers global phone-style WebRTC Voice Call overlay!
 */
(function () {
  "use strict";

  const META_KEY = "cf_chat_messages_v1";
  const REALTIME_CHANNEL = "cf-family-chat-live-v1";
  const ME_KEY = "cf_chat_me_v1";
  const LOCAL_CACHE_KEY = "cf_chat_cache_v1";

  const WISH_PRESETS = {
    birthday: [
      "🎂 Happy Birthday! May God bless you with endless happiness, good health & success! (పుట్టినరోజు శుభాకాంక్షలు!)",
      "🥳 Wishing you a joyful year filled with love, laughter & sweet Chandragiri family memories!",
      "🎉 Many many happy returns of the day! Stay blessed and keep smiling always! 💖",
    ],
    anniversary: [
      "💍 Happy Wedding Anniversary! Wishing you a lifetime of love, togetherness & blessings! (పెళ్లి రోజు శుభాకాంక్షలు!)",
      "💐 May your beautiful bond grow stronger with every passing year!",
      "❤️ Warm anniversary blessings to a wonderful couple from all of us!",
    ],
    festival: [
      "🪔 Wishing our entire Chandragiri family prosperity, peace & festival joy! (పండుగ శుభాకాంక్షలు!)",
      "✨ May lights, love & laughter fill every home in our family!",
      "🌸 Sending warm festive greetings and elders' blessings to everyone!",
    ],
  };

  const $ = (id) => document.getElementById(id);

  const state = {
    roster: window.CF_ROSTER || [],
    me: null,
    activeRoom: "everyone", // "everyone" | "dm::idA::idB"
    activeTarget: null,     // null for group, member obj for 1-on-1
    messages: [],           // flat list of messages across rooms (kept capped at latest 250)
    sb: null,
    channel: null,
    wishTab: "birthday",
    // Voice note recording
    recStream: null,
    recorder: null,
    recChunks: [],
    recTimer: null,
    recSeconds: 0,
    recCancelled: false,
    playingAudio: null,
    playingBtn: null,
    playingGain: null,
    voiceAudioCtx: null,
    speakerLoud: true,
  };

  function getCfg() {
    const c = window.CF_CLOUD_CONFIG || {};
    return {
      url: (c.supabaseUrl || "").trim().replace(/\/+$/, ""),
      key: (c.supabaseAnonKey || "").trim(),
      bucket: (c.storageBucket || "family-media").trim(),
      metaTable: (c.metaTableName || "family_meta").trim(),
    };
  }

  function getSupabase() {
    if (state.sb) return state.sb;
    const cfg = getCfg();
    if (!cfg.url || !cfg.key || !window.supabase || typeof window.supabase.createClient !== "function") return null;
    state.sb = window.supabase.createClient(cfg.url, cfg.key);
    return state.sb;
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function fmtTimeShort(ts) {
    const d = new Date(ts || Date.now());
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function fmtDur(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function getMemberPhoto(id) {
    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.getPhoto === "function") {
      return window.CF_MEMBER_PHOTOS.getPhoto(id, "");
    }
    return "";
  }

  function dmRoomId(a, b) {
    const pair = [String(a || "anon"), String(b || "anon")].sort();
    return `dm::${pair[0]}::${pair[1]}`;
  }

  function avatarHtml(id, name, cls = "chat-item-av") {
    const photo = getMemberPhoto(id);
    if (photo) return `<div class="${cls}"><img src="${esc(photo)}" alt="" /></div>`;
    const ch = String(name || "F").trim().charAt(0).toUpperCase();
    return `<div class="${cls}">${esc(ch)}</div>`;
  }

  function loadMe() {
    try {
      const raw = localStorage.getItem(ME_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.id) state.me = parsed;
      }
    } catch {}
    if (!state.me) {
      $("chatMeModal").hidden = false;
    } else {
      $("chatMeBadge").textContent = `${state.me.nameEn} (${state.me.nameTe || "You"})`;
    }
  }

  function saveMe(member) {
    state.me = member;
    try {
      localStorage.setItem(ME_KEY, JSON.stringify(member));
      localStorage.setItem("cf_caller_name", member.nameEn);
    } catch {}
    $("chatMeBadge").textContent = `${member.nameEn} (${member.nameTe || "You"})`;
    $("chatMeModal").hidden = true;
    renderRoomList();
    renderMessages();
  }

  function loadCachedMessages() {
    try {
      const raw = localStorage.getItem(LOCAL_CACHE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) state.messages = arr;
      }
    } catch {}
  }

  function persistLocalCache() {
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(state.messages.slice(-250)));
    } catch {}
  }

  async function pullMessagesFromCloud() {
    const sb = getSupabase();
    if (!sb) return;
    try {
      const { data } = await sb
        .from(getCfg().metaTable)
        .select("value")
        .eq("key", META_KEY)
        .maybeSingle();
      if (data && Array.isArray(data.value)) {
        const byId = new Map();
        [...state.messages, ...data.value].forEach((m) => { if (m && m.id) byId.set(m.id, m); });
        state.messages = [...byId.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0)).slice(-250);
        persistLocalCache();
        renderRoomList();
        renderMessages();
      }
    } catch {}
  }

  async function pushMessagesToCloud(newMsg) {
    const sb = getSupabase();
    if (!sb) return;
    try {
      const { data } = await sb
        .from(getCfg().metaTable)
        .select("value")
        .eq("key", META_KEY)
        .maybeSingle();
      const existing = data && Array.isArray(data.value) ? data.value : [];
      const merged = [...existing, newMsg];
      const byId = new Map();
      merged.forEach((m) => { if (m && m.id) byId.set(m.id, m); });
      const capped = [...byId.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0)).slice(-250);
      await sb.from(getCfg().metaTable).upsert({ key: META_KEY, value: capped }, { onConflict: "key" });
    } catch {}
  }

  function connectRealtime() {
    const sb = getSupabase();
    if (!sb || state.channel) return;
    const ch = sb.channel(REALTIME_CHANNEL, { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "new_msg" }, ({ payload }) => {
      if (!payload || !payload.id) return;
      if (!state.messages.some((m) => m.id === payload.id)) {
        state.messages.push(payload);
        state.messages.sort((a, b) => (a.ts || 0) - (b.ts || 0));
        persistLocalCache();
        renderRoomList();
        renderMessages();
      }
    });
    ch.subscribe();
    state.channel = ch;
  }

  async function sendMessage(msgData) {
    if (!state.me) {
      $("chatMeModal").hidden = false;
      return;
    }
    const msg = Object.assign({
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      roomId: state.activeRoom,
      senderId: state.me.id,
      senderName: state.me.nameEn,
      ts: Date.now(),
      kind: "text",
      text: "",
    }, msgData);

    state.messages.push(msg);
    persistLocalCache();
    renderRoomList();
    renderMessages();

    if (state.channel) {
      state.channel.send({ type: "broadcast", event: "new_msg", payload: msg }).catch(() => {});
    }
    pushMessagesToCloud(msg);

    // Notify family members in background
    fetch("/api/notify-family", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "wish",
        authorName: state.me.nameEn,
        title: msg.kind === "voice"
          ? `🎤 ${state.me.nameEn} sent a voice message`
          : msg.kind === "card"
          ? `💌 ${state.me.nameEn} sent a greeting card!`
          : `💬 ${state.me.nameEn} in Family Chat`,
        message: msg.kind === "voice" ? "Tap to listen!" : (msg.text || "Tap to open chat!").slice(0, 140),
        url: "/chat.html?mode=app",
      }),
    }).catch(() => {});
  }

  function lastMsgForRoom(roomId) {
    for (let i = state.messages.length - 1; i >= 0; i--) {
      if (state.messages[i].roomId === roomId) return state.messages[i];
    }
    return null;
  }

  function renderRoomList() {
    const q = ($("chatMemberSearch").value || "").trim().toLowerCase();
    const grpLast = lastMsgForRoom("everyone");
    let html = `
      <button type="button" class="chat-room-item is-group ${state.activeRoom === "everyone" ? "active" : ""}" data-room="everyone">
        <div class="chat-item-av">👨‍👩‍👧‍👦</div>
        <div class="chat-item-body">
          <div class="chat-item-top">
            <strong>Everyone (Family Group)</strong>
            <small>${grpLast ? fmtTimeShort(grpLast.ts) : ""}</small>
          </div>
          <div class="chat-item-prev">${grpLast ? esc(grpLast.kind === "voice" ? "🎤 Voice note" : grpLast.kind === "card" ? "🖼️ Greeting card" : grpLast.text) : "Group chat for all 27 members"}</div>
        </div>
      </button>`;

    const meId = state.me ? state.me.id : "";
    const members = state.roster.filter((m) => {
      if (m.id === meId) return false;
      if (!q) return true;
      return `${m.nameEn} ${m.nameTe} ${m.branch}`.toLowerCase().includes(q);
    });

    html += members.map((m) => {
      const rid = dmRoomId(meId || "guest", m.id);
      const last = lastMsgForRoom(rid);
      return `
        <button type="button" class="chat-room-item ${state.activeRoom === rid ? "active" : ""}" data-room="${esc(rid)}" data-target-id="${esc(m.id)}">
          ${avatarHtml(m.id, m.nameEn, "chat-item-av")}
          <div class="chat-item-body">
            <div class="chat-item-top">
              <strong>${esc(m.nameEn)}</strong>
              <small>${last ? fmtTimeShort(last.ts) : ""}</small>
            </div>
            <div class="chat-item-prev">${last ? esc(last.kind === "voice" ? "🎤 Voice note" : last.kind === "card" ? "🖼️ Greeting card" : last.text) : `${esc(m.nameTe)} • ${esc(m.branch)}`}</div>
          </div>
        </button>`;
    }).join("");

    $("chatRoomList").innerHTML = html;
  }

  function openRoom(roomId, targetMember) {
    state.activeRoom = roomId;
    state.activeTarget = targetMember || null;
    if (roomId === "everyone") {
      $("chatRoomAvatar").innerHTML = "👨‍👩‍👧‍👦";
      $("chatRoomTitle").textContent = "Everyone (Family Group)";
      $("chatRoomSub").textContent = "Tap 📞 to call the whole family!";
    } else if (targetMember) {
      const photo = getMemberPhoto(targetMember.id);
      $("chatRoomAvatar").innerHTML = photo
        ? `<img src="${esc(photo)}" alt="" />`
        : esc(targetMember.nameEn.charAt(0).toUpperCase());
      $("chatRoomTitle").textContent = `${targetMember.nameEn} (${targetMember.nameTe})`;
      $("chatRoomSub").textContent = `${targetMember.branch} • Direct Chat`;
    }
    $("chatShell").classList.add("is-in-room");
    renderRoomList();
    renderMessages();
  }

  function renderMessages() {
    const box = $("chatMessages");
    const meId = state.me ? state.me.id : "";
    const msgs = state.messages.filter((m) => m.roomId === state.activeRoom);
    if (!msgs.length) {
      box.innerHTML = `<div class="chat-empty-msg">👋 Say hello, tap <strong>🎉</strong> to send wishes or a photo card, or tap <strong>🎤</strong> for a voice message!</div>`;
      return;
    }

    box.innerHTML = msgs.map((m) => {
      const isMe = m.senderId === meId;
      let inner = "";
      if (m.kind === "voice" && m.audioUrl) {
        inner = `
          <div class="chat-voice-bubble">
            <button type="button" class="chat-vp-btn" data-play-voice="${esc(m.audioUrl)}" data-voice-dur="${Number(m.durationSec) || 0}">▶</button>
            <div class="chat-vp-track"><div class="chat-vp-fill"></div></div>
            <span class="chat-vp-dur">${fmtDur(m.durationSec || 0)}</span>
            <button type="button" class="chat-vp-spk ${state.speakerLoud ? "is-loud" : ""}" data-toggle-voice-spk title="Speaker / Earpiece">${state.speakerLoud ? "🔊" : "🔈"}</button>
          </div>`;
      } else if (m.kind === "card" && m.imageUrl) {
        inner = `${m.text ? `<p class="chat-text">${esc(m.text)}</p>` : ""}<img class="chat-card-img" src="${esc(m.imageUrl)}" alt="Greeting Card" loading="lazy" />`;
      } else {
        inner = `<p class="chat-text">${esc(m.text)}</p>`;
      }
      return `
        <div class="chat-row ${isMe ? "is-me" : "is-them"}">
          ${!isMe ? avatarHtml(m.senderId, m.senderName, "chat-msg-av") : ""}
          <div class="chat-bubble ${m.kind === "wish" || m.kind === "card" ? "is-wish" : ""}">
            ${!isMe && state.activeRoom === "everyone" ? `<span class="chat-sender">${esc(m.senderName)}</span>` : ""}
            ${inner}
            <span class="chat-time">${fmtTimeShort(m.ts)}</span>
          </div>
        </div>`;
    }).join("");
    box.scrollTop = box.scrollHeight;
  }

  /* ==================== Wishes & Generated Photo Card ==================== */
  async function generateAndSendWishCard(wishText, occasionLabel) {
    const cv = document.createElement("canvas");
    cv.width = 720;
    cv.height = 480;
    const ctx = cv.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 720, 480);
    if (occasionLabel === "anniversary") {
      grad.addColorStop(0, "#7c2d12"); grad.addColorStop(1, "#be185d");
    } else if (occasionLabel === "festival") {
      grad.addColorStop(0, "#9a3412"); grad.addColorStop(1, "#d97706");
    } else {
      grad.addColorStop(0, "#0f4c5c"); grad.addColorStop(1, "#d97706");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 480);
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 684, 444);

    ctx.fillStyle = "#fde68a";
    ctx.font = '700 32px "Poppins", "Noto Sans Telugu", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("చంద్రగిరి కుటుంబం • Chandragiri Family", 360, 82);

    ctx.fillStyle = "#ffffff";
    ctx.font = '700 28px "Poppins", "Noto Sans Telugu", sans-serif';
    const recipient = state.activeTarget ? state.activeTarget.nameEn : "Everyone";
    ctx.fillText(`For Dear ${recipient}`, 360, 146);

    // Wrap wish text neatly
    ctx.font = '600 26px "Poppins", "Noto Sans Telugu", sans-serif';
    const words = String(wishText || "").split(" ");
    let line = "";
    let y = 220;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 580) {
        ctx.fillText(line, 360, y);
        line = w;
        y += 38;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 360, y);

    ctx.fillStyle = "#fde68a";
    ctx.font = '600 22px "Poppins", sans-serif';
    ctx.fillText(`With love, ${state.me ? state.me.nameEn : "Family"} ❤️`, 360, 416);

    const blob = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.86));
    let imageUrl = "";
    const sb = getSupabase();
    if (sb && blob) {
      try {
        const path = `chat-cards/card_${Date.now()}.jpg`;
        const { error } = await sb.storage.from(getCfg().bucket).upload(path, blob, { contentType: "image/jpeg", upsert: true });
        if (!error) {
          const { data } = sb.storage.from(getCfg().bucket).getPublicUrl(path);
          imageUrl = (data && data.publicUrl) || "";
        }
      } catch {}
    }
    if (!imageUrl) imageUrl = cv.toDataURL("image/jpeg", 0.72);
    $("chatWishModal").hidden = true;
    await sendMessage({ kind: "card", text: wishText, imageUrl });
  }

  function renderWishOptions() {
    const customBox = $("chatCustomWishBox");
    const listBox = $("chatWishList");
    document.querySelectorAll("[data-wtab]").forEach((b) => b.classList.toggle("active", b.dataset.wtab === state.wishTab));
    if (state.wishTab === "custom") {
      customBox.hidden = false;
      listBox.innerHTML = "";
      return;
    }
    customBox.hidden = true;
    const arr = WISH_PRESETS[state.wishTab] || [];
    listBox.innerHTML = arr.map((w, i) => `
      <div class="chat-wish-option">
        <p>${esc(w)}</p>
        <div class="chat-custom-wish-btns">
          <button type="button" class="chat-pill-btn" data-wish-text="${i}">Send Text</button>
          <button type="button" class="chat-pill-btn chat-pill-btn--gold" data-wish-card="${i}">🖼️ Photo Card</button>
        </div>
      </div>`).join("");
  }

  /* ==================== Voice Note Recording ==================== */
  async function startVoiceRecord() {
    if (state.recorder) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Voice messages require HTTPS Chrome, Safari, or the installed Chandragiri Family App.");
      return;
    }
    try {
      state.recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      alert("Please allow Microphone permission to record a voice message!");
      return;
    }
    state.recChunks = [];
    state.recSeconds = 0;
    state.recCancelled = false;
    const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
    state.recorder = mime ? new MediaRecorder(state.recStream, { mimeType: mime }) : new MediaRecorder(state.recStream);
    state.recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) state.recChunks.push(ev.data); };
    state.recorder.onstop = async () => {
      const dur = Math.max(1, state.recSeconds);
      const blobType = (state.recorder && state.recorder.mimeType) || mime || "audio/webm";
      const chunks = state.recChunks.slice();
      const cancelled = state.recCancelled;
      clearInterval(state.recTimer);
      if (state.recStream) state.recStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      state.recStream = null;
      state.recorder = null;
      $("chatRecBar").hidden = true;
      $("chatInputBar").hidden = false;
      if (cancelled || !chunks.length) return;

      const blob = new Blob(chunks, { type: blobType });
      let audioUrl = "";
      const sb = getSupabase();
      if (sb) {
        try {
          const ext = blobType.includes("mp4") ? "m4a" : blobType.includes("ogg") ? "ogg" : "webm";
          const path = `voice-notes/vn_${Date.now()}.${ext}`;
          const { error } = await sb.storage.from(getCfg().bucket).upload(path, blob, { contentType: blobType, upsert: true });
          if (!error) {
            const { data } = sb.storage.from(getCfg().bucket).getPublicUrl(path);
            audioUrl = (data && data.publicUrl) || "";
          }
        } catch {}
      }
      if (!audioUrl) {
        audioUrl = await new Promise((res) => {
          const fr = new FileReader();
          fr.onload = () => res(String(fr.result || ""));
          fr.readAsDataURL(blob);
        });
      }
      await sendMessage({ kind: "voice", audioUrl, durationSec: dur });
    };
    state.recorder.start();
    $("chatInputBar").hidden = true;
    $("chatRecBar").hidden = false;
    $("chatRecTime").textContent = "0:00";
    state.recTimer = setInterval(() => {
      state.recSeconds += 1;
      $("chatRecTime").textContent = fmtDur(state.recSeconds);
    }, 1000);
  }

  function stopVoiceRecord(cancel) {
    if (!state.recorder) return;
    state.recCancelled = Boolean(cancel);
    try { if (state.recorder.state !== "inactive") state.recorder.stop(); } catch {}
  }

  function renderMeGrid() {
    const meId = state.me ? state.me.id : "";
    $("chatMeGrid").innerHTML = state.roster.map((m) => `
      <button type="button" class="chat-me-card ${m.id === meId ? "active" : ""}" data-pick-me="${esc(m.id)}">
        ${avatarHtml(m.id, m.nameEn, "chat-item-av")}
        <div>
          <strong>${esc(m.nameEn)}</strong>
          <small>${esc(m.nameTe)}</small>
        </div>
      </button>`).join("");
  }

  function init() {
    loadCachedMessages();
    loadMe();
    renderMeGrid();
    renderRoomList();
    renderMessages();

    // Wait briefly for supabase-js CDN
    let tries = 0;
    const bootCloud = () => {
      if (getSupabase()) {
        pullMessagesFromCloud();
        connectRealtime();
      } else if (tries < 12) {
        tries++;
        setTimeout(bootCloud, 300);
      }
    };
    bootCloud();

    $("chatMemberSearch").addEventListener("input", renderRoomList);
    $("chatSwitchMeBtn").addEventListener("click", () => { renderMeGrid(); $("chatMeModal").hidden = false; });
    $("chatMeClose").addEventListener("click", () => { $("chatMeModal").hidden = true; });
    $("chatMeBackdrop").addEventListener("click", () => { $("chatMeModal").hidden = true; });
    $("chatMeGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pick-me]");
      if (!btn) return;
      const member = state.roster.find((m) => m.id === btn.dataset.pickMe);
      if (member) saveMe(member);
    });

    $("chatRoomList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-room]");
      if (!btn) return;
      const rid = btn.dataset.room;
      const target = btn.dataset.targetId ? state.roster.find((m) => m.id === btn.dataset.targetId) : null;
      openRoom(rid, target);
    });
    $("chatBackBtn").addEventListener("click", () => { $("chatShell").classList.remove("is-in-room"); });

    $("chatInputBar").addEventListener("submit", (e) => {
      e.preventDefault();
      const text = ($("chatTextInput").value || "").trim();
      if (!text) return;
      $("chatTextInput").value = "";
      sendMessage({ kind: "text", text });
    });

    // Voice Call trigger in top header (works for both 1-on-1 & Everyone group!)
    $("chatVoiceCallBtn").addEventListener("click", () => {
      if (!window.CF_VOICE_CALL) {
        alert("Voice calling is loading — please try again in 1 second!");
        return;
      }
      if (state.activeRoom === "everyone") {
        window.CF_VOICE_CALL.startCall({ targetId: "everyone", targetName: "Everyone (Family Group)", roomId: "everyone" });
      } else if (state.activeTarget) {
        window.CF_VOICE_CALL.startCall({
          targetId: state.activeTarget.id,
          targetName: state.activeTarget.nameEn,
          targetPhoto: getMemberPhoto(state.activeTarget.id),
          roomId: state.activeRoom,
        });
      }
    });
    const vidCallBtn = $("chatVideoCallBtn");
    if (vidCallBtn) {
      vidCallBtn.addEventListener("click", () => {
        if (!window.CF_VOICE_CALL) {
          alert("Video calling is loading — please try again in 1 second!");
          return;
        }
        if (state.activeRoom === "everyone") {
          window.CF_VOICE_CALL.startCall({
            targetId: "everyone",
            targetName: "Everyone (Family Group)",
            roomId: "everyone",
            callType: "video",
          });
        } else if (state.activeTarget) {
          window.CF_VOICE_CALL.startCall({
            targetId: state.activeTarget.id,
            targetName: state.activeTarget.nameEn,
            targetPhoto: getMemberPhoto(state.activeTarget.id),
            roomId: state.activeRoom,
            callType: "video",
          });
        }
      });
    }

    // Voice Note Recording buttons
    $("chatMicBtn").addEventListener("click", startVoiceRecord);
    $("chatRecCancelBtn").addEventListener("click", () => stopVoiceRecord(true));
    $("chatRecSendBtn").addEventListener("click", () => stopVoiceRecord(false));

    // Play / Pause Voice Notes + Loudspeaker / Earpiece Toggle
    $("chatMessages").addEventListener("click", (e) => {
      const spkBtn = e.target.closest("[data-toggle-voice-spk]");
      if (spkBtn) {
        state.speakerLoud = !state.speakerLoud;
        document.querySelectorAll("[data-toggle-voice-spk]").forEach((b) => {
          b.textContent = state.speakerLoud ? "🔊" : "🔈";
          b.classList.toggle("is-loud", state.speakerLoud);
        });
        if (state.playingGain) {
          state.playingGain.gain.value = state.speakerLoud ? 2.0 : 0.65;
        }
        if (state.playingAudio) {
          state.playingAudio.volume = state.speakerLoud ? 1.0 : 0.45;
        }
        return;
      }
      const btn = e.target.closest("[data-play-voice]");
      if (!btn) return;
      const url = btn.dataset.playVoice;
      const fill = btn.closest(".chat-voice-bubble").querySelector(".chat-vp-fill");
      if (state.playingBtn === btn && state.playingAudio) {
        state.playingAudio.pause();
        state.playingAudio = null;
        state.playingGain = null;
        btn.textContent = "▶";
        state.playingBtn = null;
        return;
      }
      if (state.playingAudio) {
        state.playingAudio.pause();
        if (state.playingBtn) state.playingBtn.textContent = "▶";
      }
      const audio = new Audio(url);
      if (/^https?:\/\//i.test(url)) audio.crossOrigin = "anonymous";
      audio.volume = state.speakerLoud ? 1.0 : 0.45;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          if (!state.voiceAudioCtx) state.voiceAudioCtx = new AC();
          if (state.voiceAudioCtx.state === "suspended") state.voiceAudioCtx.resume().catch(() => {});
          const srcNode = state.voiceAudioCtx.createMediaElementSource(audio);
          const gainNode = state.voiceAudioCtx.createGain();
          gainNode.gain.value = state.speakerLoud ? 2.0 : 0.65;
          srcNode.connect(gainNode);
          gainNode.connect(state.voiceAudioCtx.destination);
          state.playingGain = gainNode;
        }
      } catch {
        state.playingGain = null;
      }
      state.playingAudio = audio;
      state.playingBtn = btn;
      btn.textContent = "⏸";
      audio.ontimeupdate = () => {
        if (audio.duration && fill) fill.style.width = `${Math.min(100, (audio.currentTime / audio.duration) * 100)}%`;
      };
      audio.onended = () => {
        btn.textContent = "▶";
        if (fill) fill.style.width = "0%";
        state.playingAudio = null;
        state.playingGain = null;
        state.playingBtn = null;
      };
      audio.play().catch(() => { btn.textContent = "▶"; });
    });

    // Keep Chat full-screen container docked cleanly above phone's on-screen keyboard!
    const textInput = $("chatTextInput");
    const scrollToBottom = () => {
      const box = $("chatMessages");
      if (box) box.scrollTop = box.scrollHeight;
    };
    const isFullScreenChat = () =>
      window.innerWidth <= 768 || document.body.classList.contains("is-installed-app");
    const syncKeyboardState = () => {
      const vv = window.visualViewport;
      const isFocused = document.activeElement === textInput;
      const shell = $("chatShell");
      if (vv) {
        const kbOpen = window.innerHeight - vv.height > 120;
        document.body.classList.toggle("chat-kb-open", kbOpen || isFocused);
        if (shell && isFullScreenChat() && kbOpen) {
          shell.style.top = `${Math.max(0, vv.offsetTop)}px`;
          shell.style.height = `${Math.max(220, vv.height)}px`;
        } else if (shell) {
          shell.style.top = "";
          shell.style.height = "";
        }
      } else {
        document.body.classList.toggle("chat-kb-open", isFocused);
      }
      requestAnimationFrame(scrollToBottom);
    };
    textInput.addEventListener("focus", () => {
      setTimeout(syncKeyboardState, 100);
      setTimeout(scrollToBottom, 300);
    });
    textInput.addEventListener("blur", () => setTimeout(() => {
      document.body.classList.remove("chat-kb-open");
      const shell = $("chatShell");
      if (shell) {
        shell.style.top = "";
        shell.style.height = "";
      }
    }, 150));
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncKeyboardState);
      window.visualViewport.addEventListener("scroll", syncKeyboardState);
    }

    // Wishes Drawer
    $("chatWishBtn").addEventListener("click", () => { renderWishOptions(); $("chatWishModal").hidden = false; });
    $("chatWishClose").addEventListener("click", () => { $("chatWishModal").hidden = true; });
    $("chatWishBackdrop").addEventListener("click", () => { $("chatWishModal").hidden = true; });
    document.querySelectorAll("[data-wtab]").forEach((btn) => {
      btn.addEventListener("click", () => { state.wishTab = btn.dataset.wtab; renderWishOptions(); });
    });
    $("chatWishList").addEventListener("click", (e) => {
      const tBtn = e.target.closest("[data-wish-text]");
      const cBtn = e.target.closest("[data-wish-card]");
      if (tBtn) {
        const w = (WISH_PRESETS[state.wishTab] || [])[Number(tBtn.dataset.wishText)];
        if (w) { $("chatWishModal").hidden = true; sendMessage({ kind: "wish", text: w }); }
      } else if (cBtn) {
        const w = (WISH_PRESETS[state.wishTab] || [])[Number(cBtn.dataset.wishCard)];
        if (w) generateAndSendWishCard(w, state.wishTab);
      }
    });
    $("chatSendCustomTextBtn").addEventListener("click", () => {
      const w = ($("chatCustomWishInput").value || "").trim();
      if (!w) return;
      $("chatCustomWishInput").value = "";
      $("chatWishModal").hidden = true;
      sendMessage({ kind: "wish", text: w });
    });
    $("chatSendCustomCardBtn").addEventListener("click", () => {
      const w = ($("chatCustomWishInput").value || "").trim();
      if (!w) return;
      $("chatCustomWishInput").value = "";
      generateAndSendWishCard(w, "custom");
    });

    // Support direct ?dm=<memberId> links from family tree cards!
    const dmTarget = new URLSearchParams(location.search).get("dm");
    if (dmTarget) {
      const m = state.roster.find((x) => x.id === dmTarget);
      if (m) openRoom(dmRoomId(state.me ? state.me.id : "guest", m.id), m);
    }

    document.querySelectorAll("[data-cf-menu-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nav = document.getElementById(btn.getAttribute("data-cf-menu-toggle"));
        if (nav) nav.classList.toggle("is-open");
      });
    });

    if (window.CF_MEMBER_PHOTOS && typeof window.CF_MEMBER_PHOTOS.onChange === "function") {
      window.CF_MEMBER_PHOTOS.onChange(() => { renderRoomList(); renderMessages(); });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
