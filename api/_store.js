/**
 * Shared Serverless Helpers for Chandragiri Family Midnight Celebration Alerts
 * - Loads ALL events directly from js/celebrations.js + js/events.js (single source of truth!)
 * - Stores push subscriptions persistently via Vercel KV / Upstash Redis (if configured)
 *   OR automatically via Supabase `family_meta` table (`push_subscriptions_v1`).
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SITE_URL = (process.env.SITE_URL || "https://chandragirifamily.vercel.app").replace(/\/+$/, "");
const KV_KEY = "cf_push_subscriptions_v1";
const SUPA_META_KEY = "push_subscriptions_v1";
const DEFAULT_SUPA_URL = "https://yxamjnfaujoxonuwlqco.supabase.co";
const DEFAULT_SUPA_KEY = "sb_publishable_1moZzzWolxBREJI40c2zCw_63034CmX";

function getISTDateParts(overrideDate) {
  if (overrideDate && /^\d{4}-\d{2}-\d{2}$/.test(overrideDate)) {
    const [y, m, d] = overrideDate.split("-").map(Number);
    return { year: y, month: m, day: d, mmdd: `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, dateStr: overrideDate };
  }
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const dateStr = fmt.format(now); // YYYY-MM-DD in IST
  const [y, m, d] = dateStr.split("-").map(Number);
  return { year: y, month: m, day: d, mmdd: `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, dateStr };
}

function loadWindowDataFiles() {
  const sandbox = { window: {}, console };
  const root = path.join(__dirname, "..");
  for (const rel of ["js/celebrations.js", "js/events.js"]) {
    const full = path.join(root, rel);
    if (fs.existsSync(full)) {
      try {
        vm.runInNewContext(fs.readFileSync(full, "utf8"), sandbox, { filename: rel });
      } catch (err) {
        console.warn(`Failed reading ${rel}:`, err.message);
      }
    }
  }
  return {
    cal: sandbox.window.CF_CELEBRATIONS || {},
    events: Array.isArray(sandbox.window.CF_EVENTS) ? sandbox.window.CF_EVENTS : [],
  };
}

function resolveFullUrl(p) {
  if (!p) return `${SITE_URL}/assets/family-founders.jpg`;
  if (/^https?:\/\//i.test(p)) return p;
  return `${SITE_URL}/${String(p).replace(/^\/+/, "")}`;
}

function getEventsForDateIST(overrideDate) {
  const { year, month, day, mmdd, dateStr } = getISTDateParts(overrideDate);
  const { cal, events } = loadWindowDataFiles();
  const matches = [];
  const seen = new Set();

  const pushUnique = (ev) => {
    const k = `${ev.type}::${String(ev.nameEn || "").toLowerCase().trim()}`;
    if (seen.has(k)) return;
    seen.add(k);
    matches.push(ev);
  };

  // 1. Birthdays
  (cal.birthdays || [])
    .filter((b) => Number(b.month) === month && Number(b.day) === day)
    .forEach((b) =>
      pushUnique({
        type: "birthday",
        nameTe: b.nameTe || b.nameEn,
        nameEn: b.nameEn || b.nameTe,
        headlineTe: `${b.nameTe || b.nameEn} గారికి పుట్టినరోజు శుభాకాంక్షలు!`,
        headlineEn: `Happy Birthday, ${b.nameEn || b.nameTe}!`,
        customMessageTelugu: b.customMessageTelugu || "",
        message: b.wishEn || `Wishing dear ${b.nameEn} endless joy, great health & wonderful memories all year long!`,
        photoUrl: resolveFullUrl(b.photoUrl || "assets/family-founders.jpg"),
      })
    );

  // 2. Anniversaries & Special Ceremonies
  (cal.occasions || [])
    .filter((o) => Number(o.month) === month && Number(o.day) === day)
    .forEach((o) => {
      const isCeremony = o.kind === "welcome";
      const cleanName = String(o.nameEn || o.nameTe || "").replace(/\s*Wedding Anniversary\s*$/i, "").trim();
      pushUnique({
        type: isCeremony ? "ceremony" : "anniversary",
        nameTe: o.nameTe || cleanName,
        nameEn: cleanName,
        headlineTe: o.wishTe || o.nameTe || cleanName,
        headlineEn: o.wishEn || (isCeremony ? cleanName : `Happy Wedding Anniversary, ${cleanName}!`),
        customMessageTelugu: o.customMessageTelugu || "",
        message: o.wishEn || "Sending warm love and heartfelt blessings from the Chandragiri Family!",
        photoUrl: resolveFullUrl(o.photoUrl || "assets/cover-all-together.jpg"),
      });
    });

  // 3. Festivals
  (cal.festivals || [])
    .filter((f) => Number(f.month) === month && Number(f.day) === day && (!f.year || Number(f.year) === year))
    .forEach((f) =>
      pushUnique({
        type: "festival",
        nameTe: f.nameTe || f.nameEn,
        nameEn: f.nameEn || f.nameTe,
        headlineTe: f.wishTe || `అందరికీ ${f.nameTe} శుభాకాంక్షలు!`,
        headlineEn: f.wishEn || `Happy ${f.nameEn}!`,
        message: f.wishEn || "May marigold lights, prosperity, and joy fill every Chandragiri home!",
        photoUrl: resolveFullUrl("assets/hero-banner.jpg"),
      })
    );

  // 4. Custom entries inside js/events.js
  events
    .filter((ev) => ev && String(ev.date || "").trim() === mmdd)
    .forEach((ev) => {
      const t = String(ev.eventType || "ceremony").toLowerCase();
      pushUnique({
        type: t === "occasion" ? "anniversary" : t,
        nameTe: ev.name,
        nameEn: ev.name,
        headlineTe: ev.name,
        headlineEn:
          t === "birthday"
            ? `Happy Birthday, ${ev.name}!`
            : t === "anniversary"
            ? `Happy Anniversary, ${ev.name}!`
            : ev.name,
        message: ev.customMessage || "Warm wishes from the entire Chandragiri Family!",
        photoUrl: resolveFullUrl(ev.photoUrl || "assets/family-founders.jpg"),
      });
    });

  return { dateStr, mmdd, year, month, day, matches };
}

/* ---------------- Persistent Push Subscription Store ---------------- */
function hasKv() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

function getSupaConfig() {
  return {
    url: (process.env.SUPABASE_URL || DEFAULT_SUPA_URL).replace(/\/+$/, ""),
    key: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || DEFAULT_SUPA_KEY,
  };
}

async function getSubscriptions() {
  if (hasKv()) {
    const resp = await fetch(`${process.env.KV_REST_API_URL}/get/${KV_KEY}`, {
      headers: { Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}` },
    });
    if (!resp.ok) return [];
    const data = await resp.json();
    if (!data || !data.result) return [];
    try {
      const parsed = typeof data.result === "string" ? JSON.parse(data.result) : data.result;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  // Fallback: Supabase family_meta table (already configured in this project!)
  const { url, key } = getSupaConfig();
  const resp = await fetch(`${url}/rest/v1/family_meta?key=eq.${SUPA_META_KEY}&select=value`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!resp.ok) return [];
  const rows = await resp.json();
  const val = rows && rows[0] && rows[0].value;
  return Array.isArray(val) ? val : [];
}

async function saveSubscriptions(list) {
  const clean = Array.isArray(list) ? list : [];
  if (hasKv()) {
    const resp = await fetch(`${process.env.KV_REST_API_URL}/set/${KV_KEY}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(clean),
    });
    return resp.ok;
  }

  const { url, key } = getSupaConfig();
  const resp = await fetch(`${url}/rest/v1/family_meta?on_conflict=key`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify([{ key: SUPA_META_KEY, value: clean }]),
  });
  return resp.ok;
}

async function getPortraitMap() {
  try {
    const { url, key } = getSupaConfig();
    const resp = await fetch(`${url}/rest/v1/family_meta?key=eq.member_portraits_v1&select=value`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!resp.ok) return {};
    const rows = await resp.json();
    const val = rows && rows[0] && rows[0].value;
    return val && typeof val === "object" ? val : {};
  } catch {
    return {};
  }
}

function lookupUploadedPortrait(portraitMap, nameEn, type, exactId) {
  if (!portraitMap || typeof portraitMap !== "object") return "";
  if (exactId && portraitMap[exactId]) return portraitMap[exactId];
  const lower = String(nameEn || "").toLowerCase().trim();
  const keys = Object.keys(portraitMap).filter((k) => Boolean(portraitMap[k]));
  if (type === "anniversary") {
    const aliases = [
      { m: ["radha", "balaji"], k: "couple-radha-balaji" },
      { m: ["nandhini", "nandini", "anandh"], k: "couple-nandini-anandh" },
      { m: ["kumari", "ashok"], k: "couple-kumari-ashok" },
      { m: ["venkatesh", "venky", "kalavathi"], k: "couple-venky-kalavathi" },
      { m: ["kalyani", "srinivas", "seenu"], k: "couple-kalyani-seenu" },
    ];
    const hit = aliases.find((a) => a.m.some((w) => lower.includes(w)));
    if (hit && portraitMap[hit.k]) return portraitMap[hit.k];
  }
  const exact = keys.find((k) => k.toLowerCase().endsWith(`-${lower}`) || k.toLowerCase() === lower);
  return (exact && portraitMap[exact]) || "";
}

const DEVICES_META_KEY = "family_devices_v1";

async function getDeviceTokens() {
  try {
    const { url, key } = getSupaConfig();
    const resp = await fetch(`${url}/rest/v1/family_meta?key=eq.${DEVICES_META_KEY}&select=value`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!resp.ok) return [];
    const rows = await resp.json();
    const val = rows && rows[0] && rows[0].value;
    return Array.isArray(val) ? val : [];
  } catch {
    return [];
  }
}

async function saveDeviceTokens(tokens) {
  const clean = (Array.isArray(tokens) ? tokens : []).filter((d) => d && d.token).slice(-120);
  const { url, key } = getSupaConfig();
  const resp = await fetch(`${url}/rest/v1/family_meta?on_conflict=key`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify([{ key: DEVICES_META_KEY, value: clean }]),
  });
  return resp.ok;
}

module.exports = {
  SITE_URL,
  getISTDateParts,
  getEventsForDateIST,
  getPortraitMap,
  lookupUploadedPortrait,
  getSubscriptions,
  saveSubscriptions,
  getDeviceTokens,
  saveDeviceTokens,
  resolveFullUrl,
};
