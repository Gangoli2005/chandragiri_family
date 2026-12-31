/**
 * POST /api/save-device-token
 * Saves each family member's FCM Registration Token (Capacitor Android/iOS) into Supabase `family_meta` (`family_devices_v1`).
 * Body: { token: string, memberId?: string, memberName?: string, platform?: "android" | "ios" | "web" }
 */
const { getDeviceTokens, saveDeviceTokens } = require("./_store");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const token = String(body.token || "").trim();
  if (!token || token.length < 16) {
    return res.status(400).json({ error: "Valid FCM token is required" });
  }
  const entry = {
    token,
    memberId: String(body.memberId || "").trim().slice(0, 64),
    memberName: String(body.memberName || "Family Member").trim().slice(0, 80),
    platform: String(body.platform || "android").toLowerCase().slice(0, 20),
    updatedAt: Date.now(),
  };
  try {
    const existing = await getDeviceTokens();
    const filtered = existing.filter((d) => d && d.token !== token);
    filtered.push(entry);
    await saveDeviceTokens(filtered);
    return res.status(200).json({ ok: true, totalDevices: filtered.length });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Failed to save device token" });
  }
};
