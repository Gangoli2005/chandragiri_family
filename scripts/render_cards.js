/**
 * Renders 5 high-resolution (1080×1080) PNG celebration cards with joyful,
 * occasion-matched themes (BRIGHT & festive for birthdays/festivals/anniversaries;
 * serene & dignified ONLY for remembrance dates!) using headless Chrome + Noto Serif Telugu.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const THEME_SETS = {
  birthday: [
    { id: "card-1-rose-confetti", label: "1. Rose Pink Confetti", g1: "#FFF2F6", g2: "#FFD1DF", g3: "#F9A8C4", border: "#C2185B", inner: "#D4A017", textMain: "#7A0D3A", textSub: "#9E2A5B", brand: "#B45309", badgeBg: "#C2185B", badgeText: "#FFFFFF", decor: "confetti" },
    { id: "card-2-sunshine-marigold", label: "2. Sunshine Marigold", g1: "#FFFBEF", g2: "#FFE7A0", g3: "#FFC95C", border: "#B45309", inner: "#DC2626", textMain: "#78240A", textSub: "#9A3412", brand: "#92400E", badgeBg: "#D97706", badgeText: "#FFFFFF", decor: "confetti" },
    { id: "card-3-festive-magenta", label: "3. Festive Magenta Glow", g1: "#9D174D", g2: "#C0267D", g3: "#7E22CE", border: "#FCD34D", inner: "#FDE68A", textMain: "#FFFFFF", textSub: "#FEF08A", brand: "#FDE68A", badgeBg: "rgba(255,255,255,0.22)", badgeText: "#FFFFFF", decor: "confetti-light" },
    { id: "card-4-peach-balloons", label: "4. Peach Blossom Balloons", g1: "#FFF7F0", g2: "#FFD9BE", g3: "#F9B491", border: "#B91C1C", inner: "#C59B27", textMain: "#7F1D1D", textSub: "#9A3412", brand: "#A16207", badgeBg: "#EA580C", badgeText: "#FFFFFF", decor: "balloons" },
    { id: "card-5-teal-celebration", label: "5. Celebration Teal & Gold", g1: "#ECFDF5", g2: "#A7F3D0", g3: "#5EEAD4", border: "#0F766E", inner: "#C59B27", textMain: "#064E3B", textSub: "#0F766E", brand: "#92400E", badgeBg: "#0D9488", badgeText: "#FFFFFF", decor: "balloons" },
  ],
  festival: [
    { id: "card-1-turmeric-kumkum", label: "1. Turmeric & Kumkum", g1: "#FFF9E6", g2: "#FFE082", g3: "#FFAB40", border: "#9E1B1B", inner: "#D4A017", textMain: "#7B1113", textSub: "#9A3412", brand: "#8A4B08", badgeBg: "#B91C1C", badgeText: "#FFFFFF", decor: "festive" },
    { id: "card-2-saffron-marigold", label: "2. Saffron Marigold", g1: "#B45309", g2: "#D97706", g3: "#8B1E22", border: "#FDE68A", inner: "#F59E0B", textMain: "#FFFFFF", textSub: "#FEF3C7", brand: "#FDE68A", badgeBg: "rgba(255,255,255,0.22)", badgeText: "#FFFFFF", decor: "sparkles" },
    { id: "card-3-mango-green", label: "3. Mango Leaf Green", g1: "#F4FCE3", g2: "#D8F5A2", g3: "#94D82D", border: "#2B5B1B", inner: "#B8860B", textMain: "#1E4612", textSub: "#365314", brand: "#7A1C1C", badgeBg: "#2F6F1F", badgeText: "#FFFFFF", decor: "festive" },
    { id: "card-4-silk-crimson", label: "4. Silk Crimson & Gold", g1: "#881337", g2: "#B91C1C", g3: "#7C2D12", border: "#FCD34D", inner: "#FDE68A", textMain: "#FFFBEB", textSub: "#FDE68A", brand: "#FCD34D", badgeBg: "rgba(252,211,77,0.24)", badgeText: "#FFFBEB", decor: "sparkles" },
    { id: "card-5-sandalwood-gold", label: "5. Sandalwood & Brass", g1: "#FFFDF7", g2: "#F8E8C6", g3: "#EBC886", border: "#7A1C1C", inner: "#A9843C", textMain: "#6F1D21", textSub: "#78350F", brand: "#9C791B", badgeBg: "#7A1C1C", badgeText: "#FFFFFF", decor: "festive" },
  ],
  occasion: [
    { id: "card-1-blush-rose", label: "1. Blush Rose & Gold", g1: "#FFF5F5", g2: "#FED7E2", g3: "#FBB6CE", border: "#9D174D", inner: "#C59B27", textMain: "#701A3E", textSub: "#9D174D", brand: "#A16207", badgeBg: "#BE185D", badgeText: "#FFFFFF", decor: "hearts" },
    { id: "card-2-ivory-champagne", label: "2. Ivory Champagne", g1: "#FFFCF5", g2: "#F7EBCE", g3: "#EAD098", border: "#8B1E22", inner: "#A9843C", textMain: "#6B1A1F", textSub: "#78350F", brand: "#9C791B", badgeBg: "#8B1E22", badgeText: "#FFFFFF", decor: "hearts" },
    { id: "card-3-lotus-maroon", label: "3. Lotus Maroon Silk", g1: "#7F1D1D", g2: "#9F1239", g3: "#581C3E", border: "#F3D28B", inner: "#FDE68A", textMain: "#FFF8EA", textSub: "#FDE68A", brand: "#F3D28B", badgeBg: "rgba(255,255,255,0.2)", badgeText: "#FFFFFF", decor: "sparkles" },
    { id: "card-4-romantic-lavender", label: "4. Romantic Lavender", g1: "#FAF5FF", g2: "#E9D5FF", g3: "#D8B4FE", border: "#6B21A8", inner: "#C59B27", textMain: "#581C87", textSub: "#7E22CE", brand: "#92400E", badgeBg: "#7E22CE", badgeText: "#FFFFFF", decor: "hearts" },
    { id: "card-5-peach-rose", label: "5. Peach Rose Wedding", g1: "#FFF7ED", g2: "#FFEDD5", g3: "#FDBA74", border: "#9A3412", inner: "#C59B27", textMain: "#7C2D12", textSub: "#9A3412", brand: "#92400E", badgeBg: "#C2410C", badgeText: "#FFFFFF", decor: "hearts" },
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

function decorHtml(decor) {
  if (decor === "confetti" || decor === "confetti-light") {
    const colors = decor === "confetti-light" ? ["#FDE68A", "#FBCFE8", "#FFFFFF", "#6EE7B7"] : ["#EC4899", "#F59E0B", "#10B981", "#EF4444", "#8B5CF6"];
    const flags = Array.from({ length: 10 }, (_, i) => {
      const left = 60 + i * 96;
      return `<div style="position:absolute;top:46px;left:${left}px;width:0;height:0;border-left:44px solid transparent;border-right:44px solid transparent;border-top:60px solid ${colors[i % colors.length]};opacity:0.86;"></div>`;
    }).join("");
    const dots = [
      [90, 180], [160, 260], [110, 820], [190, 900], [950, 210], [890, 310], [940, 800], [860, 910],
    ].map(([x, y], i) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${18 + (i % 3) * 8}px;height:${18 + (i % 3) * 8}px;border-radius:50%;background:${colors[i % colors.length]};opacity:0.78;"></div>`).join("");
    return flags + dots;
  }
  if (decor === "balloons") {
    return `
      <div style="position:absolute;left:86px;top:170px;width:86px;height:108px;border-radius:50%;background:#F43F5E;opacity:0.85;"></div>
      <div style="position:absolute;left:156px;top:130px;width:72px;height:90px;border-radius:50%;background:#F59E0B;opacity:0.85;"></div>
      <div style="position:absolute;right:86px;top:170px;width:86px;height:108px;border-radius:50%;background:#F59E0B;opacity:0.85;"></div>
      <div style="position:absolute;right:156px;top:130px;width:72px;height:90px;border-radius:50%;background:#8B5CF6;opacity:0.85;"></div>
    `;
  }
  if (decor === "festive") {
    const dots = Array.from({ length: 19 }, (_, i) => {
      const left = 72 + i * 50;
      return `<div style="position:absolute;top:${54 + Math.sin(i * 0.7) * 12}px;left:${left}px;width:28px;height:28px;border-radius:50%;background:${i % 2 ? "#FBBF24" : "#F97316"};"></div>`;
    }).join("");
    return dots;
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

function buildCardHtml({ card, tag, wishTe, wishEn }) {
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

function renderFiveCards({ rootDir, outDir, kind, tag, wishTe, wishEn }) {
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
    fs.writeFileSync(htmlPath, buildCardHtml({ card, tag, wishTe, wishEn }), "utf8");
    execFileSync(
      chrome,
      [
        "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
        "--hide-scrollbars", "--window-size=1080,1080", "--virtual-time-budget=4000",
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

module.exports = { renderFiveCards, THEME_SETS };
