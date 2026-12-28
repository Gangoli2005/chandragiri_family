# Free Cloud Sync Setup (Permanent Storage — NO DELETE!)

To make every photo, video, caption edit, like, comment, and cover change **sync live across EVERY family member's mobile and laptop** — and ensure **nothing can ever be deleted** — connect a free **Supabase** project in 3 minutes:

## Step 1: Create a Free Supabase Project
1. Sign up free at **https://supabase.com** and click **New Project** (e.g. `chandragiri-family`).
2. Wait ~1 minute for it to start.

## Step 2: Run This SQL (Locks Down `NO DELETE` Permanently!)
Go to **SQL Editor → New query**, paste this entire block, and click **Run**:

```sql
-- 1. Family media table (photos, videos, captions, likes, comments)
create table if not exists public.family_media (
  id text primary key,
  family_id text not null,
  type text not null check (type in ('image', 'video')),
  mime_type text not null,
  file_name text not null,
  caption text default '',
  uploader text default '',
  event_tag text default 'everyday',
  date text default '',
  is_ai boolean default false,
  ai_note text default '',
  likes integer default 0,
  comments jsonb default '[]'::jsonb,
  size_bytes bigint default 0,
  media_url text not null,
  thumb_url text,
  created_at bigint not null
);

-- 2. Shared album metadata (e.g., chosen cover photo per family branch)
create table if not exists public.family_meta (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

-- 3. Grant table privileges to anon role — SELECT, INSERT, UPDATE ONLY (NO DELETE!)
grant select, insert, update on public.family_media to anon, authenticated;
grant select, insert, update on public.family_meta to anon, authenticated;
revoke delete on public.family_media from anon, authenticated;
revoke delete on public.family_meta from anon, authenticated;

-- 4. Enable Row-Level Security (RLS)
alter table public.family_media enable row level security;
alter table public.family_meta enable row level security;

-- 4. Allow VIEW, ADD, and UPDATE only — DELETE is intentionally NOT allowed!
create policy "Family can view all media"
  on public.family_media for select using (true);

create policy "Family can add media"
  on public.family_media for insert with check (true);

create policy "Family can update details, likes & comments"
  on public.family_media for update using (true) with check (true);

create policy "Family can view meta"
  on public.family_meta for select using (true);

create policy "Family can insert meta"
  on public.family_meta for insert with check (true);

create policy "Family can update meta"
  on public.family_meta for update using (true) with check (true);

-- 5. Create public Storage bucket (no delete policy!)
insert into storage.buckets (id, name, public)
values ('family-media', 'family-media', true)
on conflict (id) do nothing;

create policy "Family can view stored files"
  on storage.objects for select using (bucket_id = 'family-media');

create policy "Family can upload new files"
  on storage.objects for insert with check (bucket_id = 'family-media');

-- 6. Enable Real-time live updates across all mobile & laptop browsers
alter publication supabase_realtime add table public.family_media;
alter publication supabase_realtime add table public.family_meta;
```

## Step 3: Paste Your URL & Anon Key into `js/cloud-config.js`
1. Go to **Project Settings → API** in Supabase.
2. Copy:
   - **Project URL** (e.g. `https://xyz.supabase.co`)
   - **anon public key**
3. Paste them into **`js/cloud-config.js`**, commit, and push to GitHub.

Vercel / GitHub Pages updates automatically, and from that moment on:
- Every upload from **any mobile or laptop** appears live on **everyone else's screen**!
- Every edit, like, comment, and cover update syncs instantaneously!
- **Nothing can be deleted** from the website **or** even via direct API calls (blocked by database RLS)!
