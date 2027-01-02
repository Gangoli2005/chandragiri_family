/**
 * GET / POST /api/midnight-celebration-alert
 * Scheduled daily via vercel.json at 18:30 UTC (12:00 AM IST / 00:00 Asia/Kolkata).
 *
 * 1. Checks today's IST date against js/celebrations.js + js/events.js
 * 2. Sends a festive maroon, gold & ivory HTML Greeting Card email to process.env.ADMIN_EMAIL
 *    via Resend API (RESEND_API_KEY) OR Nodemailer Gmail (GMAIL_USER + GMAIL_APP_PASSWORD)
 * 3. Broadcasts Web Push Notifications to EVERY installed family device via web-push
 *    (VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY), cleaning up expired/uninstalled subscriptions!
 * 4. Supports manual testing with `?test=1` protected by ADMIN_PIN or CRON_SECRET.
 */
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const webpush = require("web-push");
const {
  SITE_URL,
  getEventsForDateIST,
  getPortraitMap,
  lookupUploadedPortrait,
  getDeviceTokens,
  saveDeviceTokens,
  getSubscriptions,
  saveSubscriptions,
  resolveFullUrl,
} = require("./_store");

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
  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${encodeURIComponent(`${unsigned}.${sig}`)}`,
  });
  if (!resp.ok) throw new Error(`OAuth token HTTP ${resp.status}`);
  const data = await resp.json();
  return data.access_token;
}

/**
 * Builds rich Telugu celebration title + heartfelt Telugu wish by event type.
 * Honors `ev.customMessageTelugu` whenever provided!
 */
function buildTeluguWish(ev) {
  const name = ev.nameTe || ev.nameEn || "చంద్రగిరి కుటుంబ సభ్యులు";
  if (ev.type === "birthday") {
    return {
      title: `🎂 జన్మదిన శుభాకాంక్షలు ${name}!`,
      body: ev.customMessageTelugu ||
        `చంద్రగిరి కుటుంబ సభ్యులందరి తరపున ${name} గారికి హృదయపూర్వక జన్మదిన శుభాకాంక్షలు! ఎల్లప్పుడూ ఆయురారోగ్యాలతో, సంతోషంగా ఉండాలని కోరుకుంటున్నాము. 🎉✨`,
    };
  }
  if (ev.type === "anniversary") {
    return {
      title: `💍 వివాహ వార్షికోత్సవ శుభాకాంక్షలు ${name}!`,
      body: ev.customMessageTelugu ||
        `చంద్రగిరి కుటుంబం తరపున మీకు హృదయపూర్వక వివాహ వార్షికోత్సవ శుభాకాంక్షలు! మీ దాంపత్య జీవితం ఎల్లప్పుడూ ప్రేమ, ఆనందాలతో నిండి ఉండాలి. ❤️💐`,
    };
  }
  return {
    title: `🪔 ${name} శుభాకాంక్షలు!`,
    body: ev.customMessageTelugu ||
      `చంద్రగిరి కుటుంబ సభ్యులందరికీ ${name} శుభాకాంక్షలు! ఈ పండుగ మీ జీవితంలో సుఖసంతోషాలను నింపాలని కోరుకుంటున్నాము. ✨🌸`,
  };
}

async function broadcastFcmRich(events, isTest) {
  const saRaw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (!saRaw) return { sent: 0, skipped: true, reason: "FIREBASE_SERVICE_ACCOUNT_JSON not configured" };

  const sa = JSON.parse(saRaw);
  const accessToken = await getFcmAccessToken(sa);
  const devices = await getDeviceTokens();
  const validDevices = devices.filter((d) => d && d.token);
  if (!validDevices.length) return { sent: 0, removed: 0, total: 0 };

  const primary = events[0];
  const { title: rawTitle, body: teluguWish } = buildTeluguWish(primary);
  const teluguTitle = `${isTest ? "🧪 Test: " : ""}${rawTitle}`;
  const absolutePhotoUrl = resolveFullUrl(primary.photoUrl || "assets/family-founders.jpg");
  const celebSlug = encodeURIComponent(String(primary.nameEn || "family").toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  const targetUrl = `${SITE_URL}/cards.html?mode=app&celebration=${celebSlug}&name=${encodeURIComponent(primary.nameEn || "")}&type=${encodeURIComponent(primary.type || "birthday")}&photo=${encodeURIComponent(absolutePhotoUrl)}&wish=${encodeURIComponent(teluguWish)}&autoplay=true`;

  const fcmUrl = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
  const alive = [];
  let sent = 0;
  let removed = 0;

  const results = await Promise.allSettled(
    validDevices.map((d) =>
      fetch(fcmUrl, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: {
            token: d.token,
            notification: {
              title: teluguTitle,
              body: teluguWish,
              image: absolutePhotoUrl,
            },
            android: {
              priority: "high",
              notification: {
                image: absolutePhotoUrl,
                channel_id: "celebrations_channel",
                default_sound: true,
                visibility: "PUBLIC",
              },
            },
            webpush: {
              notification: {
                title: teluguTitle,
                body: teluguWish,
                image: absolutePhotoUrl,
                icon: `${SITE_URL}/assets/icons/icon-192.png`,
              },
              fcm_options: { link: targetUrl },
            },
            data: {
              type: "CELEBRATION_ALERT",
              eventId: String(primary.id || celebSlug),
              eventType: String(primary.type || "birthday"),
              personName: String(primary.nameEn || primary.nameTe || "Chandragiri Family"),
              photoUrl: absolutePhotoUrl,
              teluguTitle,
              teluguWish,
              url: targetUrl,
            },
          },
        }),
      }).then(async (r) => ({ ok: r.ok, status: r.status, text: r.ok ? "" : await r.text(), device: d }))
    )
  );

  for (const r of results) {
    if (r.status === "fulfilled" && r.value.ok) {
      sent++;
      alive.push(r.value.device);
    } else if (r.status === "fulfilled" && (r.value.status === 404 || String(r.value.text).includes("UNREGISTERED"))) {
      removed++;
    } else if (r.status === "fulfilled") {
      alive.push(r.value.device);
    }
  }
  if (removed > 0) await saveDeviceTokens(alive);
  return { sent, removed, total: validDevices.length };
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function checkAuthorized(req) {
  // Official Vercel Cron invocation header
  if (req.headers["x-vercel-cron"]) return true;

  const cronSecret = (process.env.CRON_SECRET || "").trim();
  const adminPin = (process.env.ADMIN_PIN || "").trim();
  const authHeader = String(req.headers.authorization || "");
  const providedBearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const querySecret = String((req.query && (req.query.secret || req.query.pin)) || "").trim();
  const headerPin = String(req.headers["x-admin-pin"] || "").trim();

  // If neither secret is configured, allow only Vercel cron / explicit test=1? Better to allow with warning if unset.
  if (!cronSecret && !adminPin) return true;

  if (cronSecret && (providedBearer === cronSecret || querySecret === cronSecret)) return true;
  if (adminPin && (headerPin === adminPin || querySecret === adminPin || providedBearer === adminPin)) return true;
  return false;
}

function buildEmailHtml(dateStr, events, isTest) {
  const cardsHtml = events
    .map((ev) => {
      const emoji =
        ev.type === "birthday" ? "🎂" : ev.type === "anniversary" ? "💍" : ev.type === "festival" ? "🪔" : "🎊";
      const badge =
        ev.type === "birthday"
          ? "Birthday Celebration"
          : ev.type === "anniversary"
          ? "Wedding Anniversary"
          : ev.type === "festival"
          ? "Festival Wishes"
          : "Family Celebration";
      return `
      <div style="background:#ffffff;border:2px solid #e5c37e;border-radius:18px;overflow:hidden;margin-bottom:18px;box-shadow:0 6px 20px rgba(124,45,18,0.1);">
        <div style="height:8px;background:linear-gradient(90deg,#7c2d12,#d97706,#f59e0b,#7c2d12);"></div>
        <div style="padding:22px 20px;text-align:center;">
          <div style="display:inline-block;padding:4px 14px;border-radius:999px;background:#fef3c7;color:#7c2d12;font-size:12px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;margin-bottom:12px;">
            ${emoji} ${escapeHtml(badge)}
          </div>
          <div style="margin:8px auto 14px;">
            <img src="${escapeHtml(ev.photoUrl)}" alt="${escapeHtml(ev.nameEn)}" width="132" height="132" style="width:132px;height:132px;border-radius:50%;object-fit:cover;object-position:center top;border:4px solid #f59e0b;display:block;margin:0 auto;" />
          </div>
          <h2 style="margin:0 0 6px;color:#7c2d12;font-size:22px;line-height:1.35;">${escapeHtml(ev.headlineTe)}</h2>
          <h3 style="margin:0 0 10px;color:#1e293b;font-size:18px;font-weight:700;">${escapeHtml(ev.headlineEn)}</h3>
          <p style="margin:0 auto;max-width:460px;color:#475569;font-size:15px;line-height:1.6;">${escapeHtml(ev.message)}</p>
        </div>
      </div>`;
    })
    .join("");

  return `<!doctype html>
<html lang="te">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:24px 12px;background:#fffdf9;font-family:Poppins,'Segoe UI',Arial,sans-serif;color:#1e293b;">
  <div style="max-width:580px;margin:0 auto;background:#faf4ea;border:2px solid #d97706;border-radius:24px;padding:24px 20px;">
    <div style="text-align:center;margin-bottom:18px;">
      <div style="font-size:28px;">🪔</div>
      <h1 style="margin:4px 0 2px;color:#7c2d12;font-size:24px;">చంద్రగిరి కుటుంబం</h1>
      <p style="margin:0;color:#9a3412;font-size:13px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;">
        ${isTest ? "🧪 Test Midnight Alert" : "12:00 AM IST Celebration Alert"} • ${escapeHtml(dateStr)}
      </p>
    </div>

    ${cardsHtml}

    <div style="text-align:center;margin:22px 0 10px;">
      <a href="${SITE_URL}/cards.html" style="display:inline-block;padding:13px 26px;border-radius:999px;background:#7c2d12;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;">
        🎉 Open Interactive Card &amp; Play Voice Wish
      </a>
    </div>
    <p style="text-align:center;margin:10px 0 0;font-size:12px;color:#64748b;">
      Sent automatically with love by the <a href="${SITE_URL}" style="color:#7c2d12;font-weight:700;text-decoration:none;">Chandragiri Family App</a>
    </p>
  </div>
</body>
</html>`;
}

async function sendCelebrationEmail(subject, html) {
  const to = (process.env.ADMIN_EMAIL || "").trim();
  if (!to) return { sent: false, reason: "ADMIN_EMAIL not configured" };

  // Option 1: Resend API (preferred if RESEND_API_KEY is set)
  if (process.env.RESEND_API_KEY) {
    const from = process.env.RESEND_FROM || "Chandragiri Family <onboarding@resend.dev>";
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(`Resend API error (${resp.status}): ${JSON.stringify(data)}`);
    }
    return { sent: true, provider: "resend", id: data.id || null };
  }

  // Option 2: Nodemailer Gmail App Password
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, ""),
      },
    });
    const info = await transporter.sendMail({
      from: `"Chandragiri Family" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      html,
    });
    return { sent: true, provider: "gmail", messageId: info.messageId || null };
  }

  return { sent: false, reason: "Set RESEND_API_KEY or GMAIL_USER + GMAIL_APP_PASSWORD" };
}

async function broadcastPush(events, isTest) {
  const pub = (process.env.VAPID_PUBLIC_KEY || "").trim();
  const priv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  if (!pub || !priv) {
    return { sent: 0, failed: 0, skipped: true, reason: "VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY not configured" };
  }

  const mailto = process.env.ADMIN_EMAIL ? `mailto:${process.env.ADMIN_EMAIL}` : "mailto:gangoli200511@gmail.com";
  webpush.setVapidDetails(mailto, pub, priv);

  const subs = await getSubscriptions();
  if (!subs.length) return { sent: 0, failed: 0, removed: 0, total: 0 };

  const primary = events[0];
  const { title: rawTeTitle, body: teluguWish } = buildTeluguWish(primary);
  const more = events.length > 1 ? ` (+${events.length - 1} more today!)` : "";
  const absolutePhotoUrl = resolveFullUrl(primary.photoUrl || "assets/family-founders.jpg");
  const celebSlug = encodeURIComponent(String(primary.nameEn || "family").toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  const celebUrl = `${SITE_URL}/cards.html?mode=app&celebration=${celebSlug}&name=${encodeURIComponent(primary.nameEn || "")}&type=${encodeURIComponent(primary.type || "birthday")}&photo=${encodeURIComponent(absolutePhotoUrl)}&wish=${encodeURIComponent(teluguWish)}&autoplay=true`;
  const payload = JSON.stringify({
    title: `${isTest ? "🧪 Test: " : ""}${rawTeTitle}${more}`,
    body: teluguWish,
    icon: `${SITE_URL}/assets/icons/icon-192.png`,
    badge: `${SITE_URL}/assets/icons/icon-192.png`,
    image: absolutePhotoUrl,
    url: celebUrl,
    tag: `cf-midnight-${new Date().toISOString().slice(0, 10)}`,
  });

  const alive = [];
  let sent = 0;
  let failed = 0;
  let removed = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, payload);
        alive.push(sub);
        sent++;
      } catch (err) {
        const status = err && err.statusCode;
        if (status === 404 || status === 410) {
          removed++; // expired / uninstalled — clean it up!
        } else {
          failed++;
          alive.push(sub);
        }
      }
    })
  );

  if (removed > 0) {
    await saveSubscriptions(alive);
  }
  return { sent, failed, removed, total: subs.length };
}

module.exports = async function handler(req, res) {
  if (!checkAuthorized(req)) {
    return res.status(401).json({ error: "Unauthorized. Provide valid ADMIN_PIN or CRON_SECRET." });
  }

  const isTest = String((req.query && req.query.test) || "") === "1" || Boolean(req.body && req.body.test);
  const overrideDate = req.query && req.query.date ? String(req.query.date) : undefined;
  const { dateStr, mmdd, matches } = getEventsForDateIST(overrideDate);

  // Enrich today's events with REAL uploaded member / couple portraits from Supabase!
  const portraitMap = await getPortraitMap();
  matches.forEach((ev) => {
    const custom = lookupUploadedPortrait(portraitMap, ev.nameEn, ev.type, "");
    if (custom) ev.photoUrl = resolveFullUrl(custom);
  });

  let events = matches;
  if (!events.length && isTest) {
    events = [
      {
        type: "ceremony",
        nameTe: "చంద్రగిరి కుటుంబం",
        nameEn: "Chandragiri Family",
        headlineTe: "చంద్రగిరి కుటుంబం — టెస్ట్ శుభాకాంక్షలు!",
        headlineEn: "Test Celebration Alert — Chandragiri Family!",
        message: "Your 12:00 AM IST email greeting card & Web Push Notification system is working beautifully! 🎉",
        photoUrl: resolveFullUrl("assets/family-founders.jpg"),
      },
    ];
  }

  if (!events.length) {
    return res.status(200).json({
      ok: true,
      dateIST: dateStr,
      mmdd,
      eventsFound: 0,
      message: "No celebrations today — no email or push sent.",
    });
  }

  const first = events[0];
  const extra = events.length > 1 ? ` & ${events.length - 1} more` : "";
  const subject = `${isTest ? "[TEST] " : ""}🎉 ${first.headlineEn}${extra} — Chandragiri Family`;
  const html = buildEmailHtml(dateStr, events, isTest);

  const result = {
    ok: true,
    isTest,
    dateIST: dateStr,
    eventsFound: events.length,
    events: events.map((e) => ({ type: e.type, name: e.nameEn })),
    email: null,
    push: null,
    fcm: null,
  };

  try {
    result.email = await sendCelebrationEmail(subject, html);
  } catch (err) {
    result.email = { sent: false, error: err.message };
  }

  try {
    result.push = await broadcastPush(events, isTest);
  } catch (err) {
    result.push = { sent: 0, error: err.message };
  }

  try {
    result.fcm = await broadcastFcmRich(events, isTest);
  } catch (err) {
    result.fcm = { sent: 0, error: err.message };
  }

  return res.status(200).json(result);
};
