# చంద్రగిరి కుటుంబం (Chandragiri Family Album)

A warm, heirloom-style Telugu + English family memory website where every branch of the **చంద్రగిరి కుటుంబం** can upload and organize photos, videos, and optional AI-created festive greeting cards.

## Included Family Sections
1. **కల్యాణి - శీను కుటుంబం** (Kalyani - Seenu Family)
2. **రాధ - బాలాజీ కుటుంబం** (Radha - Balaji Family)
3. **కనక సుబ్రహ్మణ్యం కుటుంబం** (Kanaka Subramanyam Family)
4. **నందిని - ఆనంద్ కుటుంబం** (Nandini - Anandh Family)
5. **కుమారి - అశోక్ కుటుంబం** (Kumari - Ashok Family)
6. **వెంకీ - కళావతి కుటుంబం** (Venky - Kalavathi Family)
7. **అందరూ కలిసి** (All Together — Combined Family)

## Features
- **Telugu-first bilingual UI** (`తెలుగు / EN` toggle in the header).
- **Photo & Video Uploads** — Drag-and-drop or mobile gallery picker, multiple files at once, automatic gallery thumbnails, captions, dates, occasion tags, uploader names.
- **Interactive Gallery & Lightbox** — Filter by Photos, Videos, AI Creations, or Favorites; search by caption/name/occasion; sort newest/oldest/most loved; keyboard arrow navigation; likes ❤️; family wishes/comments 💬; download; edit details; delete; **Set as Section Cover Photo**.
- **Optional AI Creation Studio** (two modes):
  - **Instant Studio & Telugu Greeting Cards (Free, Offline, No API Key)**: Apply warm artistic styles (Golden Glow, Royal Heritage, Festive Bright, Vintage Film, Watercolor, Classic B&W, Oil Canvas), traditional frames (Temple Gold, Maroon Silk, Marigold Border, Keepsake Card), and Telugu blessings text overlays — then upload straight to any family section or download PNG.
  - **Generative AI (Optional Gemini API Key)**: Enter your own Google AI Studio Gemini API key (stored only in your browser's `localStorage`) to generate new artwork or transform a family photo using `gemini-2.5-flash-image`.
- **Works Offline & Instant Backup** — Stores real photos and videos inside the browser's **IndexedDB** (far larger than `localStorage`). Use **షేర్ & బ్యాకప్ (Share & Backup)** to export a `.json` backup file and share via WhatsApp/Drive, or import a backup on any device.

## How to Open & Use
No `npm install` or build step is required!
- Double-click `index.html` to open directly in Chrome, Edge, or Safari, **or**
- Serve the folder locally with any static server (e.g., `npx serve chandragiri-family`).

## How to Share Online With Your Family (Free Hosting)
1. Copy the `chandragiri-family` folder anywhere you like (keep it separate from your personal portfolio repo when deploying).
2. Drag-and-drop the folder onto **Netlify Drop** (`https://app.netlify.com/drop`), or deploy with **Vercel** / **GitHub Pages**.
3. Share the generated link in your family WhatsApp group!

> **Important Note on Multi-Device Live Sync:**
> Out of the box, uploads are saved locally on each person's browser (IndexedDB), which requires zero setup and zero cost. To make photos/videos uploaded by one family member appear **automatically in real time** on every other family member's phone across different cities, connect a free **Supabase** (Storage + Postgres) or **Firebase** (Storage + Firestore) project inside `js/db.js`.

## Project Structure
```
chandragiri-family/
├── index.html          # Bilingual single-page app shell & modals
├── styles.css          # Warm heritage silk & brass design system
├── assets/             # Bespoke South Indian heritage hero & family cover art
└── js/
    ├── data.js         # All 7 family sections, Telugu/EN strings, tags, presets
    ├── db.js           # IndexedDB persistence + backup export/import
    ├── ai-studio.js    # Canvas greeting card engine + optional Gemini API client
    └── app.js          # Interactive UI controller
```
