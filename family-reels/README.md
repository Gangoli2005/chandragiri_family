# Family reels (Standalone Mobile & Web App)

Standalone single-purpose **Family reels** application with Username & Password authentication (no email required) and **real-time two-way sync** with the main **Chandragiri Family** website and mobile app.

## What's Included
- **Standalone Identity:** `Family reels` (`capacitor.config.json` `appId: com.chandragiri.familyreels`, `manifest.json`, offline `sw.js`).
- **Username & Password Auth:** Dark-luxury Login / Create Account screen using salted SHA-256 hashing stored in the shared Supabase `family_meta` table under key `reels_users_v1`, with unique `@username` check, optional circular avatar upload, persistent login (`localStorage`), and top-left profile chip with Logout / Switch Account.
- **Complete Reels Experience:**
  - Full-screen `100dvh` vertical swipe feed (`For You | Templates | Camera`) with double-tap Like, live Comments, WhatsApp Share, full-length direct Blob Download, creator Delete, and spinning Music Disc ("Use This Sound").
  - Reels Camera with HD Face Beauty & Skin Glow slider, flip, `0.85x–3x` zoom, countdown timer, and 30fps audio-locked recording.
  - 40 built-in animated photo-to-video templates with live sample previews, slot replacement, reorder (`◀`/`▶`), framing (`Pan X/Y/Zoom`), and "Use Template" remixing.
  - Multi-language full-length song search (Telugu, Tamil, Kannada, Hindi) + device MP3/M4A picker with interactive draggable waveform trimmer.
- **Two-Way Real-Time Sync:** Reads and writes the exact same Supabase project (`https://yxamjnfaujoxonuwlqco.supabase.co`), Storage bucket (`family-media`), and `family_meta` key (`cf_reels_v1`) as the main Chandragiri Family website & app.

## Deploy to Web (Vercel)
Push this `family-reels/` directory to its own GitHub repository (or set Root Directory to `family-reels` on Vercel). No build step is required.

## Build Android APK (Capacitor)
```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap copy android
npx cap open android
```
Build the signed APK inside Android Studio using the existing `capacitor.config.json` (`appName: "Family reels"`, `appId: "com.chandragiri.familyreels"`).
