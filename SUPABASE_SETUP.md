# Chandragiri Family — Supabase Live Cloud Setup

Your website is already connected to **`https://yxamjnfaujoxonuwlqco.supabase.co`**.

## Enable Delete Option (2-Second SQL Step)
To allow deleting photos/videos across all devices in Supabase, run this in **Supabase → SQL Editor → New query**:

```sql
grant delete on public.family_media to anon, authenticated;

create policy "Family can delete media"
  on public.family_media for delete using (true);

create policy "Family can delete stored files"
  on storage.objects for delete using (bucket_id = 'family-media');
```

## Full Schema Reference (Fresh Project)
```sql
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

create table if not exists public.family_meta (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

grant select, insert, update, delete on public.family_media to anon, authenticated;
grant select, insert, update on public.family_meta to anon, authenticated;

alter table public.family_media enable row level security;
alter table public.family_meta enable row level security;

create policy "Family can view all media" on public.family_media for select using (true);
create policy "Family can add media" on public.family_media for insert with check (true);
create policy "Family can update media" on public.family_media for update using (true) with check (true);
create policy "Family can delete media" on public.family_media for delete using (true);

create policy "Family can view meta" on public.family_meta for select using (true);
create policy "Family can insert meta" on public.family_meta for insert with check (true);
create policy "Family can update meta" on public.family_meta for update using (true) with check (true);

insert into storage.buckets (id, name, public)
values ('family-media', 'family-media', true)
on conflict (id) do nothing;

create policy "Family can view stored files" on storage.objects for select using (bucket_id = 'family-media');
create policy "Family can upload new files" on storage.objects for insert with check (bucket_id = 'family-media');
create policy "Family can delete stored files" on storage.objects for delete using (bucket_id = 'family-media');

alter publication supabase_realtime add table public.family_media;
alter publication supabase_realtime add table public.family_meta;
```
