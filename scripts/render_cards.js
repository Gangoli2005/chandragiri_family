/**
 * Renders 5 high-resolution (1080×1080) PNG celebration cards with PERFECT Telugu
 * script shaping using headless Chromium/Chrome + Google Fonts (Noto Serif Telugu).
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const CARDS = [
  {
    id: "card-1-royal-plum",
    label: "1. Royal Plum & Gold",
    bg: "assets/cards/card-birthday.jpg",
    tint: "rgba(38, 12, 22, 0.56)",
    border: "#e3c173",
  },
  {
    id: "card-2-courtyard-festive",
    label: "2. Festive Courtyard",
    bg: "assets/cards/card-festival.jpg",
    tint: "rgba(34, 15, 10, 0.58)",
    border: "#f0c96f",
  },
  {
    id: "card-3-sacred-lotus",
    label: "3. Sacred Lotus & Diya",
    bg: "assets/cards/card-anniversary.jpg",
    tint: "rgba(42, 10, 16, 0.54)",
    border: "#e9c981",
  },
  {
    id: "card-4-seven-lamps",
    label: "4. Seven Lamps United",
    bg: "assets/cards/card-welcome.jpg",
    tint: "rgba(28, 12, 12, 0.54)",
    border: "#e8c474",
  },
  {
    id: "card-5-indigo-jasmine",
    label: "5. Indigo Jasmine",
    bg: "assets/cards/card-remembrance.jpg",
    tint: "rgba(14, 22, 42, 0.58)",
    border: "#d9bc7a",
  },
];

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    "google-chrome",
    "google-chrome-stable",
    "chromium",
    "chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);

  for (const bin of candidates) {
    try {
      execFileSync(bin, ["--version"], { stdio: "ignore" });
      return bin;
    } catch {
      // try next
    }
  }
  return null;
}

function buildCardHtml({ bgDataUri, tint, border, tag, wishTe, wishEn }) {
  return `<!doctype html>
<html lang="te">
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Noto+Sans+Telugu:wght@500;600;700&family=Noto+Serif+Telugu:wght@600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px;
    height: 1080px;
    overflow: hidden;
    background: #1a0d0b;
    font-family: "Noto Sans Telugu", "Noto Serif Telugu", "Plus Jakarta Sans", sans-serif;
  }
  .card {
    position: relative;
    width: 1080px;
    height: 1080px;
    background-image: url("${bgDataUri}");
    background-size: cover;
    background-position: center;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tint {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at 50% 48%, rgba(0, 0, 0, 0.14), rgba(0, 0, 0, 0.42)),
      ${tint};
  }
  .frame-outer {
    position: absolute;
    inset: 34px;
    border: 5px solid ${border};
  }
  .frame-inner {
    position: absolute;
    inset: 50px;
    border: 1.8px solid ${border};
    opacity: 0.72;
  }
  .diamond {
    position: absolute;
    width: 16px;
    height: 16px;
    background: ${border};
    transform: rotate(45deg);
  }
  .d1 { top: 26px; left: 26px; }
  .d2 { top: 26px; right: 26px; }
  .d3 { bottom: 26px; left: 26px; }
  .d4 { bottom: 26px; right: 26px; }
  .content {
    position: relative;
    z-index: 2;
    width: 100%;
    padding: 96px 104px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 24px;
  }
  .brand {
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 32px;
    font-weight: 700;
    letter-spacing: 0.22em;
    color: #f4d892;
  }
  .tag {
    display: inline-block;
    padding: 8px 24px;
    border-radius: 999px;
    border: 1.5px solid rgba(244, 216, 146, 0.65);
    background: rgba(20, 10, 10, 0.36);
    font-size: 26px;
    font-weight: 600;
    color: #fae8be;
    line-height: 1.5;
  }
  .rule {
    width: 280px;
    height: 2px;
    background: linear-gradient(90deg, transparent, ${border}, transparent);
  }
  .wish-te {
    font-family: "Noto Serif Telugu", "Noto Sans Telugu", Georgia, serif;
    font-size: 62px;
    font-weight: 700;
    line-height: 1.5;
    color: #fff8e8;
    text-shadow: 0 4px 22px rgba(0, 0, 0, 0.72);
    max-width: 860px;
    white-space: pre-line;
  }
  .wish-en {
    font-family: "Plus Jakarta Sans", sans-serif;
    font-size: 34px;
    font-weight: 600;
    line-height: 1.45;
    color: #f5d88f;
    text-shadow: 0 2px 14px rgba(0, 0, 0, 0.65);
    max-width: 840px;
    white-space: pre-line;
  }
  .footer {
    margin-top: 18px;
    font-family: "Noto Serif Telugu", "Noto Sans Telugu", Georgia, serif;
    font-size: 30px;
    font-weight: 600;
    color: rgba(255, 245, 222, 0.92);
    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.55);
  }
</style>
</head>
<body>
  <div class="card">
    <div class="tint"></div>
    <div class="frame-outer"></div>
    <div class="frame-inner"></div>
    <div class="diamond d1"></div>
    <div class="diamond d2"></div>
    <div class="diamond d3"></div>
    <div class="diamond d4"></div>
    <div class="content">
      <div class="brand">CHANDRAGIRI FAMILY</div>
      <div class="tag">${escapeHtml(tag)}</div>
      <div class="rule"></div>
      <div class="wish-te">${escapeHtml(wishTe)}</div>
      <div class="wish-en">${escapeHtml(wishEn)}</div>
      <div class="footer">— చంద్రగిరి కుటుంబం —</div>
    </div>
  </div>
</body>
</html>`;
}

function renderFiveCards({ rootDir, outDir, tag, wishTe, wishEn }) {
  fs.mkdirSync(outDir, { recursive: true });
  const chrome = findChromeBinary();
  if (!chrome) {
    console.warn("Chrome/Chromium not found — falling back to base artwork files.");
    return CARDS.map((c) => ({
      filename: `${c.id}.jpg`,
      path: path.join(rootDir, c.bg),
      label: c.label,
    })).filter((item) => fs.existsSync(item.path));
  }

  console.log(`Rendering 5 text-printed 1080×1080 PNG cards using: ${chrome}`);
  const results = [];

  for (const card of CARDS) {
    const bgPath = path.join(rootDir, card.bg);
    const bgB64 = fs.readFileSync(bgPath).toString("base64");
    const bgDataUri = `data:image/jpeg;base64,${bgB64}`;

    const htmlPath = path.join(outDir, `${card.id}.html`);
    const pngPath = path.join(outDir, `${card.id}.png`);
    fs.writeFileSync(
      htmlPath,
      buildCardHtml({
        bgDataUri,
        tint: card.tint,
        border: card.border,
        tag,
        wishTe,
        wishEn,
      }),
      "utf8"
    );

    execFileSync(
      chrome,
      [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--disable-dev-shm-usage",
        "--hide-scrollbars",
        "--window-size=1080,1080",
        "--virtual-time-budget=4000",
        `--screenshot=${pngPath}`,
        `file://${htmlPath}`,
      ],
      { stdio: "inherit" }
    );

    if (fs.existsSync(pngPath)) {
      results.push({
        filename: `${card.id}.png`,
        path: pngPath,
        label: card.label,
      });
    }
  }

  return results;
}

module.exports = { renderFiveCards, CARDS };
