/**
 * POST /api/verify-admin-pin
 * Verifies the family Admin PIN against process.env.ADMIN_PIN (falls back to "1234" only if unset).
 */
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const entered = String(body.pin || "").trim();
  const configured = String(process.env.ADMIN_PIN || "1234").trim();
  const ok = Boolean(entered && entered === configured);
  return res.status(ok ? 200 : 401).json({ ok });
};
