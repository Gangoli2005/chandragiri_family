/**
 * GET /api/search-songs?q=<query>&mode=song|karaoke
 * Reliable, zero-API-key Vercel Serverless YouTube search for full-length Telugu songs.
 * - Replaces dead third-party Piped / Invidious / Saavn APIs & deprecated listType=search embeds
 * - Filters out Shorts (< 75s) and long compilations (> 20 min)
 * - Verifies every returned videoId is embeddable via YouTube oEmbed so users never see "This video is unavailable"
 */

function parseDurationSec(label) {
  if (!label || typeof label !== "string") return 0;
  const parts = label.trim().split(":").map((n) => Number(n));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function extractYtInitialData(html) {
  const markers = ["var ytInitialData = ", "window[\"ytInitialData\"] = "];
  for (const marker of markers) {
    const start = html.indexOf(marker);
    if (start === -1) continue;
    const jsonStart = html.indexOf("{", start + marker.length);
    if (jsonStart === -1) continue;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = jsonStart; i < html.length; i++) {
      const ch = html[i];
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === "\\" && inStr) {
        esc = true;
        continue;
      }
      if (ch === "\"") {
        inStr = !inStr;
        continue;
      }
      if (inStr) continue;
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(jsonStart, i + 1));
          } catch {
            break;
          }
        }
      }
    }
  }
  return null;
}

function collectVideoRenderers(node, out = [], seen = new Set()) {
  if (!node || typeof node !== "object" || out.length >= 24) return out;
  if (Array.isArray(node)) {
    for (const item of node) collectVideoRenderers(item, out, seen);
    return out;
  }
  if (node.videoRenderer && node.videoRenderer.videoId) {
    const v = node.videoRenderer;
    const id = String(v.videoId);
    if (/^[a-zA-Z0-9_-]{11}$/.test(id) && !seen.has(id)) {
      seen.add(id);
      const title =
        (v.title && Array.isArray(v.title.runs) && v.title.runs.map((r) => r.text).join("")) ||
        (v.title && v.title.simpleText) ||
        "";
      const channel =
        (v.ownerText && Array.isArray(v.ownerText.runs) && v.ownerText.runs.map((r) => r.text).join("")) ||
        (v.longBylineText && Array.isArray(v.longBylineText.runs) && v.longBylineText.runs.map((r) => r.text).join("")) ||
        "YouTube";
      const durationLabel = (v.lengthText && v.lengthText.simpleText) || "";
      const durationSec = parseDurationSec(durationLabel);
      // Keep real full songs (75s..1200s); skip Shorts, trailers, live streams & 2-hour jukeboxes
      const isValidLen = durationSec >= 75 && durationSec <= 1200;
      if (title && isValidLen) {
        out.push({
          videoId: id,
          title: title.trim(),
          channel: channel.trim(),
          durationLabel,
          durationSec,
          thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        });
      }
    }
    return out;
  }
  for (const key of Object.keys(node)) {
    collectVideoRenderers(node[key], out, seen);
  }
  return out;
}

async function isEmbeddable(videoId) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2200);
  try {
    const r = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}`,
      { signal: ctrl.signal }
    );
    return r.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");

  const rawQ = String((req.query && req.query.q) || "").trim();
  const mode = String((req.query && req.query.mode) || "song").toLowerCase();
  if (!rawQ) {
    return res.status(400).json({ ok: false, error: "Missing query parameter q", results: [] });
  }

  // Build smart Telugu search query (avoid duplicating 'telugu' if user already typed it)
  const lower = rawQ.toLowerCase();
  const hasTeluguWord = lower.includes("telugu") || /[\u0C00-\u0C7F]/.test(rawQ);
  const suffix =
    mode === "karaoke"
      ? hasTeluguWord
        ? "karaoke lyrics"
        : "telugu karaoke lyrics"
      : hasTeluguWord
      ? "song"
      : "telugu song";
  const searchQuery = `${rawQ} ${suffix}`.trim();

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6500);
    const ytResp = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}&hl=en&gl=IN`,
      {
        signal: ctrl.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          "Accept-Language": "te,en-IN;q=0.9,en;q=0.8",
        },
      }
    );
    clearTimeout(timer);

    if (!ytResp.ok) {
      return res.status(200).json({ ok: false, query: rawQ, mode, results: [] });
    }
    const html = await ytResp.text();
    const data = extractYtInitialData(html);
    if (!data) {
      return res.status(200).json({ ok: false, query: rawQ, mode, results: [] });
    }

    const candidates = collectVideoRenderers(data).slice(0, 14);
    const checks = await Promise.all(
      candidates.map(async (c) => ({ c, ok: await isEmbeddable(c.videoId) }))
    );
    const verified = checks.filter((x) => x.ok).map((x) => x.c).slice(0, 10);

    return res.status(200).json({
      ok: true,
      query: rawQ,
      mode,
      searchQuery,
      results: verified,
    });
  } catch (err) {
    return res.status(200).json({
      ok: false,
      query: rawQ,
      mode,
      error: String(err && err.message ? err.message : "Search failed"),
      results: [],
    });
  }
};
