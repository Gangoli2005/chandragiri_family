/**
 * Daily Celebration Email Sender (runs automatically via GitHub Actions at 7:00 AM IST).
 * Reads js/celebrations.js and emails gangoli200511@gmail.com whenever today matches
 * any Birthday, Festival, Wedding Anniversary, Welcome Day, or Remembrance Day.
 */
const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");

const TO_EMAIL = process.env.TO_EMAIL || "gangoli200511@gmail.com";
const GMAIL_USER = process.env.GMAIL_USER || "gangoli200511@gmail.com";
const GMAIL_APP_PASSWORD = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
const SITE_URL = process.env.SITE_URL || "https://gangoli2005.github.io/chandragiri_family/";
const FORCE_DATE = process.env.TEST_DATE || "";

// Load js/celebrations.js safely
global.window = {};
require(path.join(__dirname, "..", "js", "celebrations.js"));
const cal = global.window.CF_CELEBRATIONS;

function getTodayIST() {
  if (FORCE_DATE && /^\d{4}-\d{2}-\d{2}$/.test(FORCE_DATE)) {
    const [year, month, day] = FORCE_DATE.split("-").map(Number);
    return { year, month, day };
  }
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [year, month, day] = fmt.format(new Date()).split("-").map(Number);
  return { year, month, day };
}

function getMatches(today) {
  const match = (e) =>
    e &&
    Number(e.month) === today.month &&
    Number(e.day) === today.day &&
    (!e.year || Number(e.year) === today.year);

  const list = [];
  (cal.birthdays || []).filter(match).forEach((entry) => list.push({ kind: "birthday", entry }));
  (cal.festivals || []).filter(match).forEach((entry) => list.push({ kind: "festival", entry }));
  (cal.occasions || [])
    .filter(match)
    .forEach((entry) => list.push({ kind: entry.kind || "occasion", entry }));
  (cal.remembrances || []).filter(match).forEach((entry) => list.push({ kind: "remembrance", entry }));
  return list;
}

const CARD_FILES = {
  birthday: "assets/cards/card-birthday.jpg",
  festival: "assets/cards/card-festival.jpg",
  occasion: "assets/cards/card-anniversary.jpg",
  welcome: "assets/cards/card-welcome.jpg",
  remembrance: "assets/cards/card-remembrance.jpg",
};

function formatWish({ kind, entry }) {
  if (kind === "birthday") {
    return {
      icon: "🎂",
      label: "Birthday",
      te: entry.wishTe || `${entry.nameTe} గారికి పుట్టినరోజు శుభాకాంక్షలు!`,
      en: entry.wishEn || `Happy Birthday, ${entry.nameEn}!`,
    };
  }
  if (kind === "festival") {
    return {
      icon: "🪔",
      label: "Festival",
      te: entry.wishTe || `అందరికీ ${entry.nameTe} శుభాకాంక్షలు!`,
      en: entry.wishEn || `Happy ${entry.nameEn}!`,
    };
  }
  if (kind === "welcome") {
    return {
      icon: "🙏",
      label: "Welcome Day",
      te: entry.wishTe || entry.nameTe,
      en: entry.wishEn || entry.nameEn,
    };
  }
  if (kind === "remembrance") {
    return {
      icon: "🕯️",
      label: "Remembrance",
      te: entry.wishTe || entry.nameTe,
      en: entry.wishEn || entry.nameEn,
    };
  }
  return {
    icon: "💍",
    label: "Wedding Anniversary",
    te: entry.wishTe || `${entry.nameTe} శుభాకాంక్షలు!`,
    en: entry.wishEn || entry.nameEn,
  };
}

async function main() {
  const today = getTodayIST();
  const matches = getMatches(today);
  console.log(`Checking date (IST): ${today.year}-${today.month}-${today.day} | Events found: ${matches.length}`);

  if (!matches.length) {
    console.log("No celebrations today. Skipping email.");
    return;
  }

  if (!GMAIL_APP_PASSWORD) {
    console.error("Missing GMAIL_APP_PASSWORD secret. Add it in GitHub Repo Settings -> Secrets -> Actions.");
    process.exit(1);
  }

  const formatted = matches.map((m) => ({ ...m, w: formatWish(m) }));
  const subject =
    formatted.length === 1
      ? `${formatted[0].w.icon} Today: ${formatted[0].w.en} — Chandragiri Family`
      : `✨ ${formatted.length} Family Celebrations Today — Chandragiri Family`;

  const waText = [
    ...formatted.map((f) => `${f.w.icon} ${f.w.te}\n${f.w.en}`),
    "",
    "— చంద్రగిరి కుటుంబం (Chandragiri Family)",
    SITE_URL,
  ].join("\n");

  const attachments = [];
  const attachedPaths = new Set();
  for (const item of formatted) {
    const rel = CARD_FILES[item.kind] || CARD_FILES.welcome;
    const abs = path.join(__dirname, "..", rel);
    if (fs.existsSync(abs) && !attachedPaths.has(abs)) {
      attachedPaths.add(abs);
      attachments.push({
        filename: path.basename(abs),
        path: abs,
      });
    }
  }

  const waUrl = cal.whatsappChannelUrl || "https://whatsapp.com/channel/0029VbE6ZuN2kNFpnUvOzC21";
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FAF6F0; padding: 24px; border: 1px solid #E4DBCE; border-radius: 14px;">
      <h2 style="margin: 0 0 6px; color: #6F1D21; text-align: center;">చంద్రగిరి కుటుంబం</h2>
      <p style="margin: 0 0 18px; color: #7D6D62; text-align: center; font-size: 13px;">Ready-to-Post Wishes for Your WhatsApp Channel</p>
      <div style="background: #FFFFFF; border: 1px solid #E4DBCE; border-radius: 10px; padding: 18px; white-space: pre-wrap; font-size: 15px; line-height: 1.65; color: #271F1A;">${waText
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")}</div>
      <div style="text-align: center; margin-top: 20px;">
        <a href="${waUrl}" style="display: inline-block; background: #1F8A4C; color: #FFFFFF; text-decoration: none; padding: 12px 22px; border-radius: 999px; font-weight: 700; font-size: 14px;">
          📲 Open WhatsApp Channel &amp; Post
        </a>
      </div>
      <p style="margin: 18px 0 0; font-size: 12px; color: #7D6D62; text-align: center;">
        Celebration card image(s) are attached to this email — download and post directly with the wish above!
      </p>
    </div>
  `;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: GMAIL_USER,
      pass: GMAIL_APP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: `"Chandragiri Family Album" <${GMAIL_USER}>`,
    to: TO_EMAIL,
    subject,
    text: `${waText}\n\nOpen WhatsApp Channel: ${waUrl}`,
    html,
    attachments,
  });

  console.log(`Sent email successfully to ${TO_EMAIL} with ${attachments.length} card(s)!`);
}

main().catch((err) => {
  console.error("Failed to send celebration email:", err);
  process.exit(1);
});
