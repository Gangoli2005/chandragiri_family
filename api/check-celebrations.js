/**
 * GET / POST /api/check-celebrations
 * Alias for /api/midnight-celebration-alert supporting exact-minute external
 * schedulers (e.g. cron-job.org set to 12:00 AM Asia/Kolkata) via:
 *   https://chandragirifamily.vercel.app/api/check-celebrations?secret=YOUR_CRON_SECRET
 */
module.exports = require("./midnight-celebration-alert");
