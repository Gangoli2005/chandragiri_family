# 12:00 AM IST Midnight Celebration Email & Push Notification Setup

Your Chandragiri Family Vercel project is already wired with:
- **`vercel.json`** — Daily Cron Job running at **`30 18 * * *` (18:30 UTC = 12:00 AM IST / Asia/Kolkata)**
- **`/api/midnight-celebration-alert`** — Checks today's IST date against `js/celebrations.js` and `js/events.js`, sends the festive HTML Greeting Card email, and broadcasts Web Push Notifications to every installed phone/laptop
- **`/api/save-subscription`** — Saves device push subscriptions persistently in **Vercel KV / Upstash Redis** (or automatically falls back to your existing **Supabase `family_meta` table** if KV vars aren't set!)
- **`/api/push-config`** — Exposes only the **public** VAPID key to the browser

---

## Step 1 — Generate VAPID Keys (One-Time Command)
Run this once in your terminal:

```bash
npx web-push generate-vapid-keys
```

Copy the printed **Public Key** and **Private Key**.

---

## Step 2 — Add Environment Variables in Vercel
Open **Vercel Dashboard → Your Project → Settings → Environment Variables** and add:

| Variable | Required | Value / Notes |
| --- | --- | --- |
| `ADMIN_EMAIL` | Yes | Your email ID (e.g. `gangoli200511@gmail.com`) |
| `RESEND_API_KEY` | Email Option A | API key from [resend.com](https://resend.com/) *(optional `RESEND_FROM` if using a verified domain)* |
| `GMAIL_USER` | Email Option B | Your Gmail address (used with Nodemailer if `RESEND_API_KEY` is not set) |
| `GMAIL_APP_PASSWORD` | Email Option B | 16-character Gmail App Password (from Google Account → Security → App Passwords) |
| `VAPID_PUBLIC_KEY` | Yes (for Push) | Public key generated in Step 1 |
| `VAPID_PRIVATE_KEY` | Yes (for Push) | Private key generated in Step 1 |
| `ADMIN_PIN` | Recommended | Simple secret PIN (e.g. `4829`) to protect the **Test Alert** button |
| `CRON_SECRET` | Recommended | Random secret string to protect `/api/midnight-celebration-alert` |
| `KV_REST_API_URL` | Optional | Vercel KV / Upstash Redis REST URL *(if omitted, uses your existing Supabase `family_meta` table automatically!)* |
| `KV_REST_API_TOKEN` | Optional | Vercel KV / Upstash Redis REST Token |

After saving, click **Redeploy** once in Vercel so the serverless functions pick up the new variables.

---

## Step 3 — Test Immediately (No Waiting Until Midnight!)
1. Open the website on your phone (installed PWA or Chrome/Safari) and tap **`🔔 Get 12:00 AM Alerts`** (in the Events page or the Mobile `⋯ More` drawer) to subscribe your phone.
2. Tap **`🧪 Test Midnight Alert`**, enter your `ADMIN_PIN` (or `CRON_SECRET`), and confirm.
3. Within seconds, you'll receive both the **festive greeting card email** and the **lock-screen push notification**!

> **Vercel Cron timing note:** On **Vercel Hobby (free)**, cron jobs run once daily with up to a ±59 minute window around `18:30 UTC`. On **Vercel Pro**, it executes precisely at `12:00 AM IST`!
