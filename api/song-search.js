/**
 * GET /api/song-search?q=<query>&lang=<telugu|tamil|kannada|hindi|all>
 * Returns FULL-LENGTH 320kbps MP4/MP3 song streams (3–5 minutes) from JioSaavn proxy (`saavnapi-nine.vercel.app`)
 * with real song duration (`durationSec`), artwork, and `isFullSong: true`.
 * Falls back to iTunes Search API (`isFullSong: false`, 30s preview) ONLY if full-song search fails.
 */
module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");

  const rawQ = String((req.query && req.query.q) || "").trim();
  const lang = String((req.query && req.query.lang) || "telugu").toLowerCase().trim();
  const langSuffix = lang && lang !== "all" ? lang : "telugu";
  const query = rawQ ? `${rawQ} ${lang !== "all" && !rawQ.toLowerCase().includes(lang) ? lang : ""}`.trim() : `${langSuffix} hit songs`;

  // 1. Primary: Full-Length 320kbps streams via saavnapi-nine.vercel.app
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    const resp = await fetch(`https://saavnapi-nine.vercel.app/result/?query=${encodeURIComponent(query)}&lyrics=false`, {
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (resp.ok) {
      const data = await resp.json();
      const arr = Array.isArray(data) ? data : [];
      const songs = arr
        .filter((s) => s && s.media_url)
        .map((s) => ({
          name: String(s.song || s.title || "Song").replace(/&quot;/g, '"').replace(/&amp;/g, "&"),
          artist: String(s.singers || s.primary_artists || s.album || "Artist").replace(/&amp;/g, "&"),
          album: String(s.album || "").replace(/&amp;/g, "&"),
          durationSec: Math.max(0, Number(s.duration) || 0),
          audioUrl: String(s.media_url).replace(/^http:\/\//i, "https://"),
          artwork: String(s.image || "").replace(/^http:\/\//i, "https://"),
          isFullSong: true,
          quality: String(s.media_url).includes("_320.") ? "320kbps" : "160kbps",
        }));
      if (songs.length) {
        return res.status(200).json({ ok: true, source: "saavn", songs });
      }
    }
  } catch {}

  // 2. Last-resort fallback: iTunes Search API (30s Preview — clearly flagged!)
  try {
    const resp = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&country=IN&media=music&entity=song&limit=20`);
    if (resp.ok) {
      const data = await resp.json();
      const songs = (Array.isArray(data.results) ? data.results : [])
        .filter((t) => Boolean(t.previewUrl))
        .map((t) => ({
          name: t.trackName || "Song",
          artist: t.artistName || "Artist",
          album: t.collectionName || "",
          durationSec: 30,
          audioUrl: t.previewUrl,
          artwork: String(t.artworkUrl60 || "").replace("60x60", "100x100"),
          isFullSong: false,
          quality: "30s Preview",
        }));
      return res.status(200).json({ ok: true, source: "itunes", songs });
    }
  } catch {}

  return res.status(200).json({ ok: false, source: "none", songs: [] });
};
