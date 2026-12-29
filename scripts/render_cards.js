/**
 * Renders 5 high-resolution (1080×1080) PNG celebration cards using headless Chrome + Google Fonts.
 * - For BIRTHDAYS: uses the 5 glossy photorealistic cake-and-balloon card backgrounds in
 *   assets/cards/bday-*.jpg with luxury script "Happy Birthday to you!", an ornate scalloped
 *   gold-rimmed cream nameplate topped with a red satin ribbon bow showing the birthday person's
 *   exact name, and warm Telugu + English blessings!
 * - For festivals/anniversaries/welcome/remembrance: renders crisp themed occasion cards
 *   (serene slate ONLY for remembrance dates).
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const BIRTHDAY_CARDS = [
  {
    id: "card-1-royal-blue-gold",
    label: "1. Royal Blue & Gold Cake",
    bgFile: "bday-1-royal-blue-gold.jpg",
    scriptTop: "#0D3292",
    scriptBot: "#1C53D1",
    highlight: "#C81E51",
    toYouColor: "#0B2569",
    nameColor: "#9E1019",
    bowMain: "#D11B24",
    bowDark: "#8B0D14",
    bowLight: "#FF5C63",
    heartColor: "#C81E51",
    gold1: "#F4C542",
    gold2: "#B97D0C",
    panelBg1: "#FFF8DC",
    panelBg2: "#FCE8B2",
  },
  {
    id: "card-2-rose-pink-gold",
    label: "2. Rose Pink & Champagne",
    bgFile: "bday-2-rose-pink-gold.jpg",
    scriptTop: "#9F1239",
    scriptBot: "#DB2777",
    highlight: "#B45309",
    toYouColor: "#831843",
    nameColor: "#881337",
    bowMain: "#BE123C",
    bowDark: "#7F1D1D",
    bowLight: "#FB7185",
    heartColor: "#BE123C",
    gold1: "#F5C451",
    gold2: "#B07C10",
    panelBg1: "#FFF5F7",
    panelBg2: "#FDE3E9",
  },
  {
    id: "card-3-emerald-gold",
    label: "3. Emerald & Caramel Gold",
    bgFile: "bday-3-emerald-gold.jpg",
    scriptTop: "#065F46",
    scriptBot: "#059669",
    highlight: "#B45309",
    toYouColor: "#064E3B",
    nameColor: "#065F46",
    bowMain: "#C91B22",
    bowDark: "#88131B",
    bowLight: "#F87171",
    heartColor: "#B91C1C",
    gold1: "#F4C542",
    gold2: "#A67308",
    panelBg1: "#FFFBEA",
    panelBg2: "#F6EAC0",
  },
  {
    id: "card-4-purple-lavender",
    label: "4. Royal Purple & Gold",
    bgFile: "bday-4-purple-lavender.jpg",
    scriptTop: "#5B21B6",
    scriptBot: "#7C3AED",
    highlight: "#BE185D",
    toYouColor: "#4C1D95",
    nameColor: "#5B21B6",
    bowMain: "#BE123C",
    bowDark: "#881337",
    bowLight: "#FB7185",
    heartColor: "#BE185D",
    gold1: "#F4C542",
    gold2: "#B07C10",
    panelBg1: "#FDF7FF",
    panelBg2: "#EFE2FD",
  },
  {
    id: "card-5-marigold-festive",
    label: "5. Festive Saffron & Marigold",
    bgFile: "bday-5-marigold-festive.jpg",
    scriptTop: "#991B1B",
    scriptBot: "#DC2626",
    highlight: "#C2410C",
    toYouColor: "#7F1D1D",
    nameColor: "#991B1B",
    bowMain: "#DC2626",
    bowDark: "#991B1B",
    bowLight: "#FCA5A5",
    heartColor: "#C2410C",
    gold1: "#FBBF24",
    gold2: "#B45309",
    panelBg1: "#FFFBEB",
    panelBg2: "#FDE7AE",
  },
];

const ANNIVERSARY_CARDS = [
  {
    id: "anniv-1-burgundy-peony",
    label: "1. Burgundy & Blush Peony",
    floralFile: "anniv-floral-1.png",
    bg: "#FFFFFF",
    scriptColor: "#1A1412",
    nameColor: "#6B1B2E",
    accent: "#9E2A47",
    teColor: "#5C1B2A",
  },
  {
    id: "anniv-2-red-rose-gold",
    label: "2. Red Rose & Gold Eucalyptus",
    floralFile: "anniv-floral-2.png",
    bg: "#FFFDF8",
    scriptColor: "#7F121D",
    nameColor: "#9A6F18",
    accent: "#B91C1C",
    teColor: "#6E131B",
  },
  {
    id: "anniv-3-blush-cream-rose",
    label: "3. Blush Pink & Cream Rose",
    floralFile: "anniv-floral-3.png",
    bg: "#FFFCFA",
    scriptColor: "#8C1D40",
    nameColor: "#9B4D5A",
    accent: "#BE4C6E",
    teColor: "#7A2842",
  },
  {
    id: "anniv-4-royal-lavender",
    label: "4. Royal Lavender & Plum",
    floralFile: "anniv-floral-4.png",
    bg: "#FCFAFF",
    scriptColor: "#4C1D95",
    nameColor: "#6D28D9",
    accent: "#7C3AED",
    teColor: "#4C1D95",
  },
  {
    id: "anniv-5-champagne-jasmine",
    label: "5. Champagne Gold & Jasmine",
    floralFile: "anniv-floral-5.png",
    bg: "#FFFDF5",
    scriptColor: "#78350F",
    nameColor: "#B45309",
    accent: "#C2761D",
    teColor: "#78350F",
  },
];

const THEME_SETS = {
  birthday: BIRTHDAY_CARDS,
  occasion: ANNIVERSARY_CARDS,
  festival: [
    { id: "card-1-turmeric-kumkum", label: "1. Turmeric & Kumkum", g1: "#FFF9E6", g2: "#FFE082", g3: "#FFAB40", border: "#9E1B1B", inner: "#D4A017", textMain: "#7B1113", textSub: "#9A3412", brand: "#8A4B08", badgeBg: "#B91C1C", badgeText: "#FFFFFF", decor: "festive" },
    { id: "card-2-saffron-marigold", label: "2. Saffron Marigold", g1: "#B45309", g2: "#D97706", g3: "#8B1E22", border: "#FDE68A", inner: "#F59E0B", textMain: "#FFFFFF", textSub: "#FEF3C7", brand: "#FDE68A", badgeBg: "rgba(255,255,255,0.22)", badgeText: "#FFFFFF", decor: "sparkles" },
    { id: "card-3-mango-green", label: "3. Mango Leaf Green", g1: "#F4FCE3", g2: "#D8F5A2", g3: "#94D82D", border: "#2B5B1B", inner: "#B8860B", textMain: "#1E4612", textSub: "#365314", brand: "#7A1C1C", badgeBg: "#2F6F1F", badgeText: "#FFFFFF", decor: "festive" },
    { id: "card-4-silk-crimson", label: "4. Silk Crimson & Gold", g1: "#881337", g2: "#B91C1C", g3: "#7C2D12", border: "#FCD34D", inner: "#FDE68A", textMain: "#FFFBEB", textSub: "#FDE68A", brand: "#FCD34D", badgeBg: "rgba(252,211,77,0.24)", badgeText: "#FFFBEB", decor: "sparkles" },
    { id: "card-5-sandalwood-gold", label: "5. Sandalwood & Brass", g1: "#FFFDF7", g2: "#F8E8C6", g3: "#EBC886", border: "#7A1C1C", inner: "#A9843C", textMain: "#6F1D21", textSub: "#78350F", brand: "#9C791B", badgeBg: "#7A1C1C", badgeText: "#FFFFFF", decor: "festive" },
  ],
  welcome: [
    { id: "card-1-warm-ivory", label: "1. Warm Ivory & Gold", g1: "#FFFDF7", g2: "#F8EED8", g3: "#EED4A0", border: "#7A1C1C", inner: "#C59B27", textMain: "#6F1D21", textSub: "#78350F", brand: "#9C791B", badgeBg: "#7A1C1C", badgeText: "#FFFFFF", decor: "festive" },
    { id: "card-2-marigold-welcome", label: "2. Marigold Welcome", g1: "#FFF8EB", g2: "#FDE2A7", g3: "#F8BC5B", border: "#8B1E22", inner: "#B45309", textMain: "#781D1A", textSub: "#92400E", brand: "#92400E", badgeBg: "#B45309", badgeText: "#FFFFFF", decor: "festive" },
    { id: "card-3-royal-welcome", label: "3. Royal Welcome Silk", g1: "#7B1E26", g2: "#99242E", g3: "#5C1318", border: "#F0CE7E", inner: "#FDE68A", textMain: "#FFF8E8", textSub: "#FDE68A", brand: "#F0CE7E", badgeBg: "rgba(255,255,255,0.2)", badgeText: "#FFFFFF", decor: "sparkles" },
    { id: "card-4-rose-welcome", label: "4. Warm Rose Welcome", g1: "#FFF1F2", g2: "#FFE4E6", g3: "#FECDD3", border: "#9F1239", inner: "#C59B27", textMain: "#881337", textSub: "#9F1239", brand: "#A16207", badgeBg: "#BE123C", badgeText: "#FFFFFF", decor: "sparkles" },
    { id: "card-5-emerald-welcome", label: "5. Auspicious Emerald", g1: "#F0FDF4", g2: "#DCFCE7", g3: "#BBF7D0", border: "#166534", inner: "#C59B27", textMain: "#14532D", textSub: "#166534", brand: "#92400E", badgeBg: "#15803D", badgeText: "#FFFFFF", decor: "festive" },
  ],
  remembrance: [
    { id: "card-1-indigo-tribute", label: "1. Serene Indigo Tribute", g1: "#1E293B", g2: "#0F172A", g3: "#1E1B4B", border: "#D4B46A", inner: "#94A3B8", textMain: "#F8FAFC", textSub: "#E5C983", brand: "#CBD5E1", badgeBg: "rgba(212,180,106,0.22)", badgeText: "#F8FAFC", decor: "none" },
    { id: "card-2-peaceful-ivory", label: "2. Peaceful Ivory", g1: "#F8FAFC", g2: "#E2E8F0", g3: "#CBD5E1", border: "#475569", inner: "#A9843C", textMain: "#1E293B", textSub: "#475569", brand: "#64748B", badgeBg: "#334155", badgeText: "#FFFFFF", decor: "none" },
    { id: "card-3-slate-gold", label: "3. Slate & Gold", g1: "#27272A", g2: "#18181B", g3: "#3F3F46", border: "#D4B46A", inner: "#A1A1AA", textMain: "#FAFAFA", textSub: "#E5C983", brand: "#D4D4D8", badgeBg: "rgba(255,255,255,0.16)", badgeText: "#FAFAFA", decor: "none" },
    { id: "card-4-soft-parchment", label: "4. Soft Parchment", g1: "#FBF8F3", g2: "#EFE8DC", g3: "#E1D5C1", border: "#78716C", inner: "#A9843C", textMain: "#292524", textSub: "#57534E", brand: "#78716C", badgeBg: "#57534E", badgeText: "#FFFFFF", decor: "none" },
    { id: "card-5-evening-gold", label: "5. Quiet Evening Gold", g1: "#1C1917", g2: "#292524", g3: "#44403C", border: "#D6B56E", inner: "#A8A29E", textMain: "#FAFAF9", textSub: "#E7C986", brand: "#D6D3D1", badgeBg: "rgba(214,181,110,0.22)", badgeText: "#FAFAF9", decor: "none" },
  ],
};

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
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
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

function buildBirthdayCardHtml({ card, rootDir, nameEn, wishTe }) {
  const bgPath = path.join(rootDir, "assets", "cards", card.bgFile);
  const bgUrl = fs.existsSync(bgPath)
    ? `data:image/jpeg;base64,${fs.readFileSync(bgPath).toString("base64")}`
    : "";

  const displayName = (nameEn || "Happy Birthday").trim();
  const isLong = displayName.length > 14;
  const isTelugu = /[\u0C00-\u0C7F]/.test(displayName);
  const nameFontSize = isTelugu
    ? isLong ? 34 : 44
    : isLong ? 42 : displayName.length > 9 ? 54 : 62;
  const nameFontFamily = isTelugu
    ? `"Noto Serif Telugu", "Noto Sans Telugu", serif`
    : `"Great Vibes", "Dancing Script", Georgia, serif`;

  const shortTeWish = String(wishTe || "").split("\n")[0].trim();

  return `<!doctype html>
<html lang="te">
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Kaushan+Script&family=Noto+Sans+Telugu:wght@600;700&family=Noto+Serif+Telugu:wght@600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px; height: 1080px; overflow: hidden;
    background: #FFF9F1;
  }
  .card {
    position: relative; width: 1080px; height: 1080px;
    overflow: hidden;
  }
  .bg-img {
    position: absolute; inset: 0;
    width: 1080px; height: 1080px;
    object-fit: cover;
  }
  /* Soft luminous glow right behind typography so text pops crisply */
  .right-glow {
    position: absolute; top: 0; bottom: 0; right: 0; width: 52%;
    background: linear-gradient(90deg, rgba(255,250,242,0) 0%, rgba(255,250,242,0.72) 22%, rgba(255,250,242,0.88) 100%);
  }
  .right-zone {
    position: absolute; top: 0; bottom: 0; right: 16px; width: 528px;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 36px 14px 32px;
    text-align: center;
    z-index: 2;
  }
  .blessing {
    font-family: "Playfair Display", Georgia, serif;
    font-size: 27px; font-weight: 600; line-height: 1.38;
    color: #2A1D18;
    max-width: 470px;
    margin-bottom: 18px;
  }
  .blessing em {
    font-style: italic; font-weight: 700; color: ${card.highlight};
  }
  .title-wrap {
    position: relative; width: 100%;
    margin-bottom: 8px;
  }
  .happy-script {
    font-family: "Kaushan Script", "Great Vibes", cursive;
    font-size: 86px; line-height: 0.96;
    background: linear-gradient(180deg, ${card.scriptTop} 0%, ${card.scriptBot} 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 3px 6px rgba(0,0,0,0.1));
    margin-bottom: 2px;
  }
  .birthday-script {
    font-family: "Kaushan Script", "Great Vibes", cursive;
    font-size: 106px; line-height: 0.98;
    background: linear-gradient(180deg, ${card.scriptTop} 0%, ${card.scriptBot} 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 4px 8px rgba(0,0,0,0.12));
    padding: 0 10px 6px;
  }
  .heart-left { position: absolute; left: 22px; top: 18px; }
  .heart-left-sm { position: absolute; left: 4px; top: 56px; }
  .heart-right { position: absolute; right: 20px; top: 14px; }
  .heart-right-sm { position: absolute; right: 8px; top: 58px; }
  .swoosh-wrap {
    margin: -8px auto 0;
    width: 390px;
  }
  .to-you {
    font-family: "Kaushan Script", cursive;
    font-size: 44px; line-height: 1.05;
    color: ${card.toYouColor};
    margin-top: -12px;
    margin-bottom: 24px;
  }
  .plaque-wrap {
    position: relative; width: 472px; height: 196px;
    margin: 26px auto 14px;
  }
  .bow-svg {
    position: absolute; top: -48px; left: 50%; transform: translateX(-50%);
    z-index: 3; width: 178px; height: 92px;
  }
  .name-text {
    position: absolute; left: 42px; right: 42px; top: 44px; bottom: 52px;
    display: flex; align-items: center; justify-content: center;
    font-family: ${nameFontFamily};
    font-size: ${nameFontSize}px; font-weight: 700;
    line-height: 1.15;
    color: ${card.nameColor};
    text-shadow: 0 1px 0 rgba(255,255,255,0.8);
    z-index: 4;
    padding: 0 6px;
    word-break: break-word;
  }
  .name-flourish {
    position: absolute; left: 50%; bottom: 26px; transform: translateX(-50%);
    z-index: 4; width: 220px; height: 20px;
  }
  .bottom-wish {
    font-family: "Playfair Display", Georgia, serif;
    font-style: italic; font-size: 27px; font-weight: 600;
    line-height: 1.38; color: #2A1D18;
    max-width: 468px;
    margin-bottom: 10px;
  }
  .bottom-heart-row {
    width: 340px; height: 42px; margin: 0 auto 8px;
  }
  .telugu-line {
    font-family: "Noto Serif Telugu", "Noto Sans Telugu", serif;
    font-size: 22px; font-weight: 700;
    color: ${card.nameColor};
    line-height: 1.45;
    max-width: 470px;
    margin-bottom: 6px;
  }
  .family-sig {
    font-family: "Noto Serif Telugu", Georgia, serif;
    font-size: 18px; font-weight: 700;
    color: #8A6216;
    letter-spacing: 0.04em;
  }
</style>
</head>
<body>
  <div class="card">
    ${bgUrl ? `<img class="bg-img" src="${bgUrl}" alt="" />` : ""}
    <div class="right-glow"></div>
    <div class="right-zone">
      <div class="blessing">
        May all your <em>dreams</em><br />
        come true, and may <em>happiness</em><br />
        always be with you.
      </div>

      <div class="title-wrap">
        <svg class="heart-left" width="44" height="40" viewBox="0 0 44 40" fill="none">
          <path d="M22 36C12 29 5 22 5 14C5 8.5 9.5 4.5 14.5 4.5C18 4.5 20.8 6.5 22 9.5C23.2 6.5 26 4.5 29.5 4.5C34.5 4.5 39 8.5 39 14C39 22 32 29 22 36Z" stroke="${card.gold2}" stroke-width="3.2" fill="none"/>
        </svg>
        <svg class="heart-left-sm" width="24" height="22" viewBox="0 0 44 40" fill="none">
          <path d="M22 36C12 29 5 22 5 14C5 8.5 9.5 4.5 14.5 4.5C18 4.5 20.8 6.5 22 9.5C23.2 6.5 26 4.5 29.5 4.5C34.5 4.5 39 8.5 39 14C39 22 32 29 22 36Z" stroke="${card.gold1}" stroke-width="4" fill="none"/>
        </svg>
        <svg class="heart-right" width="44" height="40" viewBox="0 0 44 40" fill="none">
          <path d="M22 36C12 29 5 22 5 14C5 8.5 9.5 4.5 14.5 4.5C18 4.5 20.8 6.5 22 9.5C23.2 6.5 26 4.5 29.5 4.5C34.5 4.5 39 8.5 39 14C39 22 32 29 22 36Z" stroke="${card.gold2}" stroke-width="3.2" fill="none"/>
        </svg>
        <svg class="heart-right-sm" width="24" height="22" viewBox="0 0 44 40" fill="none">
          <path d="M22 36C12 29 5 22 5 14C5 8.5 9.5 4.5 14.5 4.5C18 4.5 20.8 6.5 22 9.5C23.2 6.5 26 4.5 29.5 4.5C34.5 4.5 39 8.5 39 14C39 22 32 29 22 36Z" stroke="${card.gold1}" stroke-width="4" fill="none"/>
        </svg>

        <div class="happy-script">Happy</div>
        <div class="birthday-script">Birthday</div>
        <div class="swoosh-wrap">
          <svg width="390" height="26" viewBox="0 0 390 26" fill="none">
            <path d="M8 21C112 7 254 2 380 8" stroke="url(#swooshG)" stroke-width="8" stroke-linecap="round"/>
            <defs>
              <linearGradient id="swooshG" x1="0" y1="0" x2="390" y2="0" gradientUnits="userSpaceOnUse">
                <stop stop-color="${card.gold1}"/>
                <stop offset="0.55" stop-color="#FDE047"/>
                <stop offset="1" stop-color="${card.gold2}"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div class="to-you">to you!</div>
      </div>

      <div class="plaque-wrap">
        <!-- Glossy 3D Satin Ribbon Bow -->
        <svg class="bow-svg" viewBox="0 0 180 100" fill="none">
          <defs>
            <linearGradient id="bowL" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="${card.bowLight}"/>
              <stop offset="48%" stop-color="${card.bowMain}"/>
              <stop offset="100%" stop-color="${card.bowDark}"/>
            </linearGradient>
            <linearGradient id="bowR" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${card.bowLight}"/>
              <stop offset="48%" stop-color="${card.bowMain}"/>
              <stop offset="100%" stop-color="${card.bowDark}"/>
            </linearGradient>
          </defs>
          <!-- Ribbon tails -->
          <path d="M82 40 L52 94 L66 86 L74 96 L90 46 Z" fill="url(#bowL)"/>
          <path d="M98 40 L128 94 L114 86 L106 96 L90 46 Z" fill="url(#bowR)"/>
          <!-- Left loop -->
          <path d="M88 32 C68 6 24 2 22 28 C20 50 58 46 88 38 Z" fill="url(#bowL)" stroke="${card.bowDark}" stroke-width="1"/>
          <path d="M82 32 C66 14 38 14 36 28 C35 38 60 39 82 35 Z" fill="${card.bowDark}" opacity="0.32"/>
          <!-- Right loop -->
          <path d="M92 32 C112 6 156 2 158 28 C160 50 122 46 92 38 Z" fill="url(#bowR)" stroke="${card.bowDark}" stroke-width="1"/>
          <path d="M98 32 C114 14 142 14 144 28 C145 38 120 39 98 35 Z" fill="${card.bowDark}" opacity="0.32"/>
          <!-- Center knot -->
          <ellipse cx="90" cy="34" rx="14" ry="12" fill="url(#bowL)" stroke="${card.gold1}" stroke-width="1.2"/>
          <ellipse cx="87" cy="30" rx="5" ry="3" fill="#fff" opacity="0.45"/>
        </svg>

        <!-- Ornate Scalloped Gold-Rimmed Cream Nameplate -->
        <svg width="472" height="178" viewBox="0 0 472 178" style="position:absolute;left:0;top:14px;z-index:2;filter:drop-shadow(0 8px 14px rgba(92,58,12,0.18));">
          <defs>
            <linearGradient id="plaqueBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${card.panelBg1}"/>
              <stop offset="100%" stop-color="${card.panelBg2}"/>
            </linearGradient>
            <linearGradient id="plaqueGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="${card.gold1}"/>
              <stop offset="35%" stop-color="#FFF2A8"/>
              <stop offset="68%" stop-color="${card.gold2}"/>
              <stop offset="100%" stop-color="${card.gold1}"/>
            </linearGradient>
          </defs>
          <path d="M44 18 H428 C432 34 446 44 460 48 V130 C446 134 432 144 428 160 H44 C40 144 26 134 12 130 V48 C26 44 40 34 44 18 Z"
                fill="url(#plaqueBg)" stroke="url(#plaqueGold)" stroke-width="10"/>
          <path d="M51 28 H421 C426 41 438 50 450 54 V124 C438 128 426 137 421 150 H51 C46 137 34 128 22 124 V54 C34 50 46 41 51 28 Z"
                fill="none" stroke="${card.gold2}" stroke-width="2" opacity="0.72"/>
        </svg>

        <div class="name-text">${escapeHtml(displayName)}</div>

        <svg class="name-flourish" viewBox="0 0 220 20" fill="none">
          <path d="M12 12 Q110 2 208 12" stroke="${card.nameColor}" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="110" cy="7" r="3" fill="${card.gold2}"/>
        </svg>
      </div>

      <div class="bottom-wish">
        Wishing you a day filled<br />
        with love, joy and lots of<br />
        beautiful memories!
      </div>

      <svg class="bottom-heart-row" viewBox="0 0 340 42" fill="none">
        <path d="M14 26 Q84 18 144 24" stroke="${card.heartColor}" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
        <path d="M326 26 Q256 18 196 24" stroke="${card.heartColor}" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
        <path d="M170 36C159 29 152 22 152 14C152 8.8 156.2 5 161 5C164.6 5 167.8 7 170 10C172.2 7 175.4 5 179 5C183.8 5 188 8.8 188 14C188 22 181 29 170 36Z" stroke="${card.heartColor}" stroke-width="3.2" fill="none"/>
      </svg>

      ${shortTeWish ? `<div class="telugu-line">${escapeHtml(shortTeWish)}</div>` : ""}
      <div class="family-sig">— చంద్రగిరి కుటుంబం —</div>
    </div>
  </div>
</body>
</html>`;
}

function decorHtml(decor) {
  if (decor === "festive") {
    return Array.from({ length: 19 }, (_, i) => {
      const left = 72 + i * 50;
      return `<div style="position:absolute;top:${54 + Math.sin(i * 0.7) * 12}px;left:${left}px;width:28px;height:28px;border-radius:50%;background:${i % 2 ? "#FBBF24" : "#F97316"};"></div>`;
    }).join("");
  }
  if (decor === "hearts") {
    return `
      <div style="position:absolute;left:92px;top:118px;font-size:46px;color:#EC4899;opacity:0.3;">♥</div>
      <div style="position:absolute;right:92px;top:118px;font-size:46px;color:#EC4899;opacity:0.3;">♥</div>
      <div style="position:absolute;left:92px;bottom:118px;font-size:46px;color:#EC4899;opacity:0.3;">♥</div>
      <div style="position:absolute;right:92px;bottom:118px;font-size:46px;color:#EC4899;opacity:0.3;">♥</div>
    `;
  }
  if (decor === "sparkles") {
    return `
      <div style="position:absolute;left:95px;top:110px;font-size:42px;color:#FDE68A;opacity:0.85;">✦</div>
      <div style="position:absolute;right:95px;top:110px;font-size:42px;color:#FDE68A;opacity:0.85;">✦</div>
      <div style="position:absolute;left:95px;bottom:110px;font-size:42px;color:#FDE68A;opacity:0.85;">✦</div>
      <div style="position:absolute;right:95px;bottom:110px;font-size:42px;color:#FDE68A;opacity:0.85;">✦</div>
    `;
  }
  return "";
}

function buildOccasionCardHtml({ card, tag, wishTe, wishEn }) {
  return `<!doctype html>
<html lang="te">
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@700&family=Noto+Sans+Telugu:wght@500;600;700&family=Noto+Serif+Telugu:wght@600;700&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px; height: 1080px; overflow: hidden;
    font-family: "Noto Sans Telugu", "Plus Jakarta Sans", sans-serif;
  }
  .card {
    position: relative; width: 1080px; height: 1080px;
    background: linear-gradient(135deg, ${card.g1} 0%, ${card.g2} 55%, ${card.g3} 100%);
    display: flex; align-items: center; justify-content: center;
  }
  .frame-outer { position: absolute; inset: 28px; border: 6px solid ${card.border}; border-radius: 28px; }
  .frame-inner { position: absolute; inset: 44px; border: 2px solid ${card.inner}; border-radius: 20px; }
  .content {
    position: relative; z-index: 2; width: 100%; padding: 96px 104px;
    display: flex; flex-direction: column; align-items: center; text-align: center; gap: 26px;
  }
  .brand {
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 30px; font-weight: 700; letter-spacing: 0.22em; color: ${card.brand};
  }
  .tag {
    display: inline-block; padding: 10px 28px; border-radius: 999px;
    background: ${card.badgeBg}; color: ${card.badgeText};
    font-size: 26px; font-weight: 700; line-height: 1.45;
  }
  .wish-te {
    font-family: "Noto Serif Telugu", "Noto Sans Telugu", Georgia, serif;
    font-size: 64px; font-weight: 700; line-height: 1.48;
    color: ${card.textMain}; max-width: 860px; white-space: pre-line;
  }
  .wish-en {
    font-family: "Plus Jakarta Sans", sans-serif;
    font-size: 34px; font-weight: 700; line-height: 1.45;
    color: ${card.textSub}; max-width: 840px; white-space: pre-line;
  }
  .footer {
    margin-top: 22px; font-family: "Noto Serif Telugu", Georgia, serif;
    font-size: 28px; font-weight: 700; color: ${card.brand};
  }
</style>
</head>
<body>
  <div class="card">
    ${decorHtml(card.decor)}
    <div class="frame-outer"></div>
    <div class="frame-inner"></div>
    <div class="content">
      <div class="brand">CHANDRAGIRI FAMILY</div>
      <div class="tag">${escapeHtml(tag)}</div>
      <div class="wish-te">${escapeHtml(wishTe)}</div>
      <div class="wish-en">${escapeHtml(wishEn)}</div>
      <div class="footer">— చంద్రగిరి కుటుంబం —</div>
    </div>
  </div>
</body>
</html>`;
}

function buildAnniversaryCardHtml({ card, rootDir, nameEn, wishTe }) {
  const maskPath = path.join(rootDir, "assets", "cards", "anniv-brush-mask.png");
  const floralPath = path.join(rootDir, "assets", "cards", card.floralFile);
  const photoPath = path.join(rootDir, "assets", "family-founders.jpg");

  const maskUrl = fs.existsSync(maskPath)
    ? `data:image/png;base64,${fs.readFileSync(maskPath).toString("base64")}`
    : "";
  const floralUrl = fs.existsSync(floralPath)
    ? `data:image/png;base64,${fs.readFileSync(floralPath).toString("base64")}`
    : "";
  const photoUrl = fs.existsSync(photoPath)
    ? `data:image/jpeg;base64,${fs.readFileSync(photoPath).toString("base64")}`
    : "";

  const coupleName = String(nameEn || "Happy Couple")
    .replace(/\s*Wedding Anniversary\s*$/i, "")
    .trim();
  const shortTeWish = String(wishTe || "").split("\n")[0].trim();

  return `<!doctype html>
<html lang="te">
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Kaushan+Script&family=Noto+Sans+Telugu:wght@600;700&family=Noto+Serif+Telugu:wght@600;700&family=Playfair+Display:ital,wght@0,600;1,600&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px; height: 1080px; overflow: hidden;
    background: ${card.bg};
  }
  .card {
    position: relative; width: 1080px; height: 1080px;
    background: ${card.bg};
    overflow: hidden;
  }
  .brush-photo-wrap {
    position: absolute; left: 42px; right: 42px; top: 14px; height: 686px;
    display: flex; align-items: center; justify-content: center;
    -webkit-mask-image: url("${maskUrl}");
    -webkit-mask-size: 100% 100%;
    -webkit-mask-repeat: no-repeat;
    -webkit-mask-position: center;
    mask-image: url("${maskUrl}");
    mask-size: 100% 100%;
    mask-repeat: no-repeat;
    mask-position: center;
  }
  .brush-photo-wrap img {
    width: 100%; height: 100%;
    object-fit: cover;
    object-position: center 0%;
  }
  .garland {
    position: absolute; left: 50%; top: 348px; transform: translateX(-50%);
    width: 980px; height: auto; max-height: 410px;
    object-fit: contain;
    z-index: 3;
    pointer-events: none;
    filter: drop-shadow(0 6px 14px rgba(45, 25, 20, 0.14));
  }
  .text-zone {
    position: absolute; left: 0; right: 0; bottom: 26px;
    z-index: 4;
    display: flex; flex-direction: column; align-items: center; text-align: center;
  }
  .happy-line {
    font-family: "Kaushan Script", cursive;
    font-size: 76px; line-height: 0.96;
    color: ${card.scriptColor};
    margin-bottom: 2px;
  }
  .anniv-line {
    font-family: "Kaushan Script", cursive;
    font-size: 118px; line-height: 0.98;
    color: ${card.scriptColor};
    margin-bottom: 10px;
  }
  .couple-line {
    font-family: "Playfair Display", Georgia, serif;
    font-style: italic; font-size: 30px; font-weight: 600;
    color: ${card.nameColor};
    letter-spacing: 0.03em;
    margin-bottom: 6px;
  }
  .te-line {
    font-family: "Noto Serif Telugu", "Noto Sans Telugu", serif;
    font-size: 24px; font-weight: 700;
    color: ${card.teColor};
    margin-bottom: 4px;
  }
  .sig {
    font-family: "Noto Serif Telugu", Georgia, serif;
    font-size: 18px; font-weight: 700;
    color: #9A7A3B;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="brush-photo-wrap">
      ${photoUrl ? `<img src="${photoUrl}" alt="" />` : ""}
    </div>
    ${floralUrl ? `<img class="garland" src="${floralUrl}" alt="" />` : ""}
    <div class="text-zone">
      <div class="happy-line">Happy</div>
      <div class="anniv-line">Anniversary</div>
      <div class="couple-line">${escapeHtml(coupleName)}</div>
      ${shortTeWish ? `<div class="te-line">${escapeHtml(shortTeWish)}</div>` : ""}
      <div class="sig">— చంద్రగిరి కుటుంబం —</div>
    </div>
  </div>
</body>
</html>`;
}

function renderFiveCards({ rootDir, outDir, kind, tag, wishTe, wishEn, nameEn, nameTe }) {
  fs.mkdirSync(outDir, { recursive: true });
  const cards = THEME_SETS[kind] || THEME_SETS.welcome;
  const chrome = findChromeBinary();
  if (!chrome) {
    console.warn("Chrome/Chromium not found — cannot render PNG cards.");
    return [];
  }

  console.log(`Rendering 5 ${kind} PNG cards with: ${chrome}`);
  const results = [];
  for (const card of cards) {
    const htmlPath = path.join(outDir, `${card.id}.html`);
    const pngPath = path.join(outDir, `${card.id}.png`);
    const html =
      kind === "birthday"
        ? buildBirthdayCardHtml({ card, rootDir, nameEn: nameEn || wishEn, nameTe, wishTe })
        : kind === "occasion"
        ? buildAnniversaryCardHtml({ card, rootDir, nameEn: nameEn || wishEn, wishTe })
        : buildOccasionCardHtml({ card, tag, wishTe, wishEn });
    fs.writeFileSync(htmlPath, html, "utf8");
    execFileSync(
      chrome,
      [
        "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
        "--hide-scrollbars", "--window-size=1080,1080", "--virtual-time-budget=5000",
        `--screenshot=${pngPath}`, `file://${htmlPath}`,
      ],
      { stdio: "inherit" }
    );
    if (fs.existsSync(pngPath)) {
      results.push({ filename: `${card.id}.png`, path: pngPath, label: card.label });
    }
  }
  return results;
}

module.exports = { renderFiveCards, THEME_SETS, BIRTHDAY_CARDS, ANNIVERSARY_CARDS };
