/**
 * POST /api/trigger-call
 * High-Priority Closed-App Call Wake-Up Endpoint for Chandragiri Family
 *
 * Sends BOTH:
 *   1. High-Priority FCM Data-Only Message (`android.priority = "high"`, `ttl = "0s"`) to every saved
 *      family Android/iOS FCM token (except the caller) when `FIREBASE_SERVICE_ACCOUNT_JSON` is set in Vercel.
 *      This wakes locked Android phones via `FamilyFirebaseMessagingService` + `setFullScreenIntent`!
 *   2. High-Priority Web Push (VAPID) notification to every saved browser/PWA subscription.
 */
const crypto = require("crypto");
const webpush = require("web-push");
const { SITE_URL, getDeviceTokens, saveDeviceTokens, getSubscriptions, saveSubscriptions } = require("./_store");

function b64url(input) {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function getFcmAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  const sig = signer.sign(sa.private_key, "base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const jwt = `${unsigned}.${sig}`;

  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${encodeURIComponent(jwt)}`,
  });
  if (!resp.ok) throw new Error(`OAuth token HTTP ${resp.status}`);
  const data = await resp.json();
  return data.access_token;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const callType = body.callType === "video" ? "video" : "voice";
  const roomId = String(body.roomId || "everyone").slice(0, 80);
  const callId = String(body.callId || `c_${Date.now()}`).slice(0, 80);
  const callerId = String(body.callerId || "").slice(0, 64);
  const callerName = String(body.callerName || "Family Member").slice(0, 80);
  const callerPhoto = String(body.callerPhoto || "").slice(0, 400);
  const targetUrl = `${SITE_URL}/chat.html?mode=app&answer=1&callType=${callType}&roomId=${encodeURIComponent(roomId)}&callId=${encodeURIComponent(callId)}`;

  const summary = { ok: true, fcmSent: 0, fcmRemoved: 0, fcmConfigured: false, webPushSent: 0 };

  // 1. High-Priority FCM HTTP v1 Data-Only Messages (wakes closed Android APKs!)
  const saRaw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (saRaw) {
    try {
      const sa = JSON.parse(saRaw);
      const projectId = sa.project_id;
      const accessToken = await getFcmAccessToken(sa);
      summary.fcmConfigured = true;

      const devices = await getDeviceTokens();
      const targets = devices.filter((d) => d && d.token && (!callerId || d.memberId !== callerId));
      const alive = devices.filter((d) => d && d.token && callerId && d.memberId === callerId);

      const fcmUrl = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;
      const results = await Promise.allSettled(
        targets.map((d) =>
          fetch(fcmUrl, {
            method: "POST",
            headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              message: {
                token: d.token,
                android: {
                  priority: "high",
                  ttl: "0s",
                },
                data: {
                  type: "INCOMING_CALL",
                  callType,
                  roomId,
                  callId,
                  callerId,
                  callerName,
                  callerPhoto,
                  url: targetUrl,
                },
              },
            }),
          }).then(async (r) => ({ ok: r.ok, status: r.status, text: r.ok ? "" : await r.text(), device: d }))
        )
      );

      for (const r of results) {
        if (r.status === "fulfilled" && r.value.ok) {
          summary.fcmSent++;
          alive.push(r.value.device);
        } else if (r.status === "fulfilled" && (r.value.status === 404 || String(r.value.text).includes("UNREGISTERED"))) {
          summary.fcmRemoved++;
        } else if (r.status === "fulfilled") {
          alive.push(r.value.device);
        }
      }
      if (summary.fcmRemoved > 0) await saveDeviceTokens(alive);
    } catch (err) {
      summary.fcmError = err.message || "FCM error";
    }
  }

  // 2. Simultaneous High-Priority Web Push VAPID broadcast for browser/PWA users
  const pub = (process.env.VAPID_PUBLIC_KEY || "").trim();
  const priv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  if (pub && priv) {
    try {
      const mailto = process.env.ADMIN_EMAIL ? `mailto:${process.env.ADMIN_EMAIL}` : "mailto:gangoli200511@gmail.com";
      webpush.setVapidDetails(mailto, pub, priv);
      const subs = await getSubscriptions();
      const payload = JSON.stringify({
        type: "call",
        callType,
        roomId,
        callId,
        callerName,
        title: `${callType === "video" ? "📹" : "📞"} Incoming ${callType === "video" ? "Video" : "Voice"} Call from ${callerName}!`,
        body: "Tap right now to answer the Chandragiri Family Call!",
        icon: `${SITE_URL}/assets/icons/icon-192.png`,
        badge: `${SITE_URL}/assets/icons/icon-192.png`,
        url: targetUrl,
        tag: `cf-call-${callId}`,
        requireInteraction: true,
        vibrate: [400, 180, 400, 180, 400],
        priority: "high",
        ttl: 0,
      });
      const results = await Promise.allSettled(subs.map((sub) => webpush.sendNotification(sub, payload)));
      const aliveSubs = [];
      let removed = 0;
      results.forEach((r, idx) => {
        if (r.status === "fulfilled") {
          summary.webPushSent++;
          aliveSubs.push(subs[idx]);
        } else {
          const code = r.reason && r.reason.statusCode;
          if (code === 404 || code === 410) removed++;
          else aliveSubs.push(subs[idx]);
        }
      });
      if (removed > 0) await saveSubscriptions(aliveSubs);
    } catch (err) {
      summary.webPushError = err.message || "Web Push error";
    }
  }

  return res.status(200).json(summary);
};
