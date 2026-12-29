/**
 * Daily Celebration Email Sender (runs automatically via GitHub Actions at 7:00 AM IST).
 * Reads js/celebrations.js, renders ALL 5 celebration greeting cards with today's
 * exact Telugu + English wish printed directly onto every card (1080×1080 PNG),
 * and emails all 5 cards to gangoli200511@gmail.com!
 */
const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");
const { renderFiveCards } = require("./render_cards");

const ROOT_DIR = path.join(__dirname, "..");
const OUT_DIR = path.join(__dirname, "..", ".rendered_cards");
const TO_EMAIL = process.env.TO_EMAIL || "gangoli200511@gmail.com";
const GMAIL_USER = process.env.GMAIL_USER || "gangoli200511@gmail.com";
const GMAIL_APP_PASSWORD = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
const SITE_URL = process.env.SITE_URL || "https://gangoli2005.github.io/chandragiri_family/";
const FORCE_DATE = process.env.TEST_DATE || "";

// Load js/celebrations.js safely
global.window = {};
require(path.join(ROOT_DIR, "js", "celebrations.js"));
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

function formatWish({ kind, entry }) {
  if (kind === "birthday") {
    return {
      icon: "🎂",
      tag: "🎂 పుట్టినరోజు • BIRTHDAY",
      te: entry.wishTe || `${entry.nameTe} గారికి పుట్టినరోజు శుభాకాంక్షలు!`,
      en: entry.wishEn || `Happy Birthday, ${entry.nameEn}!`,
    };
  }
  if (kind === "festival") {
    return {
      icon: "🪔",
      tag: "🪔 పండుగ • FESTIVAL",
      te: entry.wishTe || `అందరికీ ${entry.nameTe} శుభాకాంక్షలు!`,
      en: entry.wishEn || `Happy ${entry.nameEn}!`,
    };
  }
  if (kind === "welcome") {
    return {
      icon: "🙏",
      tag: "🙏 స్వాగతం • WELCOME",
      te: entry.wishTe || entry.nameTe,
      en: entry.wishEn || entry.nameEn,
    };
  }
  if (kind === "remembrance") {
    return {
      icon: "🕯️",
      tag: "🕯️ సంస్మరణ • IN LOVING MEMORY",
      te: entry.wishTe || entry.nameTe,
      en: entry.wishEn || entry.nameEn,
    };
  }
  return {
    icon: "💍",
    tag: "💍 పెళ్లి రోజు • ANNIVERSARY",
    te: entry.wishTe || `${entry.nameTe} శుభాకాంక్షలు!`,
    en: entry.wishEn || `Happy Anniversary, ${entry.nameEn}!`,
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
      ? `${formatted[0].w.icon} ${formatted[0].w.en} — 5 Cards Ready (Chandragiri Family)`
      : `✨ ${formatted.length} Family Celebrations Today — 5 Cards Ready (Chandragiri Family)`;

  // Combine wishes for the printed card text (handles multi-event days like Jan 1 or Oct 22 cleanly!)
  const combinedTag =
    formatted.length === 1
      ? formatted[0].w.tag
      : formatted.map((f) => f.w.icon).join("  ") + "  చంద్రగిరి కుటుంబం";
  const combinedTe = formatted.map((f) => f.w.te).join("\n");
  const combinedEn = formatted.map((f) => f.w.en).join("\n");

  // Pick joyful occasion-matched card theme set (bright photorealistic cakes for birthdays, serene ONLY for remembrance!)
  const primaryKind =
    formatted.every((f) => f.kind === "remembrance")
      ? "remembrance"
      : formatted.some((f) => f.kind === "birthday")
      ? "birthday"
      : formatted.some((f) => f.kind === "festival")
      ? "festival"
      : formatted.some((f) => f.kind === "welcome")
      ? "welcome"
      : "occasion";

  const birthdayEntries = formatted.filter((f) => f.kind === "birthday").map((f) => f.entry);
  const annivEntries = formatted.filter((f) => f.kind === "occasion").map((f) => f.entry);
  const cleanCouple = (s) => String(s || "").replace(/\s*Wedding Anniversary\s*$/i, "").replace(/\s*పెళ్లి రోజు\s*$/i, "").trim();
  const displayName =
    birthdayEntries.length > 0
      ? birthdayEntries.map((e) => e.nameEn).join(" & ")
      : annivEntries.length > 0
      ? annivEntries.map((e) => cleanCouple(e.nameEn)).join(" & ")
      : formatted[0].entry.nameEn || "Chandragiri Family";
  const displayNameTe =
    birthdayEntries.length > 0
      ? birthdayEntries.map((e) => e.nameTe).join(" & ")
      : annivEntries.length > 0
      ? annivEntries.map((e) => cleanCouple(e.nameTe)).join(" & ")
      : formatted[0].entry.nameTe || "చంద్రగిరి కుటుంబం";

  const renderedCards = renderFiveCards({
    rootDir: ROOT_DIR,
    outDir: OUT_DIR,
    kind: primaryKind,
    tag: combinedTag,
    wishTe: combinedTe,
    wishEn: combinedEn,
    nameEn: displayName,
    nameTe: displayNameTe,
  });

  const attachments = renderedCards.map((c) => ({
    filename: c.filename,
    path: c.path,
  }));

  const waText = [
    ...formatted.map((f) => `${f.w.icon} ${f.w.te}\n${f.w.en}`),
    "",
    "— చంద్రగిరి కుటుంబం (Chandragiri Family)",
    SITE_URL,
  ].join("\n");

  const waUrl = cal.whatsappChannelUrl || "https://whatsapp.com/channel/0029VbE6ZuN2kNFpnUvOzC21";
  const cardListHtml = renderedCards
    .map((c) => `<li style="margin: 4px 0;"><strong>${c.label}</strong> (<code>${c.filename}</code>)</li>`)
    .join("");

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #FAF6F0; padding: 24px; border: 1px solid #E4DBCE; border-radius: 16px;">
      <h2 style="margin: 0 0 4px; color: #6F1D21; text-align: center; font-size: 24px;">చంద్రగిరి కుటుంబం</h2>
      <p style="margin: 0 0 18px; color: #7D6D62; text-align: center; font-size: 13px;">5 Custom Cards Attached with Today's Wishes Printed on Every Card</p>

      <div style="background: #FFFFFF; border: 1px solid #E4DBCE; border-left: 4px solid #A9843C; border-radius: 10px; padding: 18px; white-space: pre-wrap; font-size: 15px; line-height: 1.65; color: #271F1A;">${waText
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")}</div>

      <div style="background: #FFFFFF; border: 1px solid #E4DBCE; border-radius: 10px; padding: 14px 18px; margin-top: 16px; font-size: 14px; color: #271F1A;">
        <p style="margin: 0 0 6px; font-weight: 700; color: #6F1D21;">Choose your favorite card below (${attachments.length} PNGs attached):</p>
        <ul style="margin: 0; padding-left: 18px;">${cardListHtml}</ul>
      </div>

      <div style="text-align: center; margin-top: 22px;">
        <a href="${waUrl}" style="display: inline-block; background: #1F8A4C; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 999px; font-weight: 700; font-size: 14px;">
          📲 Open WhatsApp Channel &amp; Post
        </a>
      </div>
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

  console.log(`Sent email successfully to ${TO_EMAIL} with ALL ${attachments.length} text-printed card(s)!`);

  // Clean temp rendered directory
  try {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  } catch {
    // ignore
  }
}

main().catch((err) => {
  console.error("Failed to send celebration email:", err);
  process.exit(1);
});
