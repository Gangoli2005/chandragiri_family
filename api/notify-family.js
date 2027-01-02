/**
 * POST /api/notify-family
 * Unified Broadcast Web Push Endpoint for Chandragiri Family PWA
 *
 * Accepts JSON:
 *   {
 *     type: "photo" | "birthday" | "event" | "wish" | "recording",
 *     authorName?: string,
 *     title: string,
 *     message: string,
 *     url?: string,
 *     imageUrl?: string
 *   }
 *
 * Fetches all saved device push subscriptions (Vercel KV / Upstash Redis, or
 * Supabase `family_meta` fallback), broadcasts in parallel via `Promise.allSettled`,
 * and automatically removes expired/uninstalled subscriptions (404 / 410).
 */
const webpush = require("web-push");
const { SITE_URL, getSubscriptions, saveSubscriptions, resolveFullUrl } = require("./_store");

const DEFAULT_TITLES = {
  photo: "📸 New Family Photo!",
  birthday: "🎂 New Birthday Added!",
  event: "🎉 New Family Event Added!",
  wish: "💌 New Family Wish Posted!",
  recording: "🎤 New Family Song Recorded!",
  call: "📞 Chandragiri Family Video Call!",
};

const DEFAULT_URLS = {
  photo: "/index.html#familiesSection",
  birthday: "/events.html",
  event: "/events.html",
  wish: "/events.html#wishes",
  recording: "/reels.html",
  call: "/call.html?mode=app&join=1",
};

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const pub = (process.env.VAPID_PUBLIC_KEY || "").trim();
  const priv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  if (!pub || !priv) {
    return res.status(200).json({
      ok: false,
      skipped: true,
      reason: "VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY not configured in Vercel.",
    });
  }

  const type = String(body.type || "event").toLowerCase();
  const title = String(body.title || DEFAULT_TITLES[type] || "🎉 Chandragiri Family Update!").slice(0, 120);
  const message = String(body.message || "Tap to open the Chandragiri Family App!").slice(0, 260);
  const rawUrl = String(body.url || DEFAULT_URLS[type] || "/index.html");
  const targetUrl = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : `${SITE_URL}/${rawUrl.replace(/^\/+/, "")}`;

  const payloadObj = {
    type,
    callType: body.callType === "video" ? "video" : (body.callType === "voice" ? "voice" : undefined),
    authorName: String(body.authorName || "").slice(0, 60),
    title,
    body: message,
    icon: `${SITE_URL}/assets/icons/icon-192.png`,
    badge: `${SITE_URL}/assets/icons/icon-192.png`,
    url: targetUrl,
    tag: `cf-${type}-${Date.now()}`,
    requireInteraction: type === "call",
    vibrate: type === "call" ? [400, 180, 400, 180, 400] : [200, 100, 200],
    priority: body.priority === "high" || type === "call" ? "high" : "normal",
    ttl: type === "call" ? 0 : 86400,
  };

  if (body.imageUrl && /^https?:\/\//i.test(String(body.imageUrl))) {
    payloadObj.image = resolveFullUrl(body.imageUrl);
  }

  try {
    const mailto = process.env.ADMIN_EMAIL ? `mailto:${process.env.ADMIN_EMAIL}` : "mailto:gangoli200511@gmail.com";
    webpush.setVapidDetails(mailto, pub, priv);

    const subs = await getSubscriptions();
    if (!subs.length) {
      return res.status(200).json({ ok: true, sent: 0, total: 0 });
    }

    const payload = JSON.stringify(payloadObj);
    const results = await Promise.allSettled(
      subs.map((sub) => webpush.sendNotification(sub, payload))
    );

    const alive = [];
    let sent = 0;
    let failed = 0;
    let removed = 0;

    results.forEach((r, idx) => {
      const sub = subs[idx];
      if (r.status === "fulfilled") {
        sent++;
        alive.push(sub);
      } else {
        const code = r.reason && r.reason.statusCode;
        if (code === 404 || code === 410) {
          removed++; // expired / uninstalled — auto-clean!
        } else {
          failed++;
          alive.push(sub);
        }
      }
    });

    if (removed > 0) {
      await saveSubscriptions(alive);
    }

    return res.status(200).json({
      ok: true,
      sent,
      failed,
      removed,
      total: subs.length,
    });
  } catch (err) {
    console.error("notify-family error:", err);
    return res.status(500).json({ ok: false, error: err.message });
  }
};
