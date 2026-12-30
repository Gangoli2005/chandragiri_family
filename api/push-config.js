/**
 * GET /api/push-config
 * Returns the public VAPID key so the PWA frontend can subscribe to Web Push
 * without hardcoding keys into client JS files.
 */
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    enabled: Boolean(process.env.VAPID_PUBLIC_KEY),
    publicKey: process.env.VAPID_PUBLIC_KEY || "",
  });
};
