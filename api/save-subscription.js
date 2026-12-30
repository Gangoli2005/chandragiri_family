/**
 * POST /api/save-subscription  — Save a device's Web Push subscription token
 * DELETE /api/save-subscription — Remove a device's subscription token
 */
const { getSubscriptions, saveSubscriptions } = require("./_store");

module.exports = async function handler(req, res) {
  if (req.method !== "POST" && req.method !== "DELETE") {
    res.setHeader("Allow", "POST, DELETE");
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const sub = body.subscription || body;
  if (!sub || !sub.endpoint) {
    return res.status(400).json({ error: "Missing push subscription endpoint" });
  }

  try {
    const existing = await getSubscriptions();
    const filtered = existing.filter((s) => s && s.endpoint !== sub.endpoint);

    if (req.method === "POST") {
      if (!sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
        return res.status(400).json({ error: "Invalid push subscription keys" });
      }
      filtered.push({
        endpoint: sub.endpoint,
        keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
        label: String(body.label || "Family Device").slice(0, 60),
        savedAt: new Date().toISOString(),
      });
    }

    const ok = await saveSubscriptions(filtered);
    return res.status(ok ? 200 : 500).json({
      ok,
      totalSubscribers: filtered.length,
    });
  } catch (err) {
    console.error("save-subscription error:", err);
    return res.status(500).json({ error: "Failed to save subscription", detail: err.message });
  }
};
