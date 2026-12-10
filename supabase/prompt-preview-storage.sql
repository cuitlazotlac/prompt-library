-- Prompt Lab visual preview storage policies.
-- Run in the Supabase SQL Editor after creating the public/private buckets.
-- These policies trust only Firebase ID tokens from the configured Firebase project.

drop policy if exists "Prompt previews public upload by Firebase owner" on storage.objects;
create policy "Prompt previews public upload by Firebase owner"
on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'prompt-previews-public'
  and (storage.foldername(name))[1] = (select auth.jwt() ->> 'sub')
  and (select auth.jwt() ->> 'iss') = 'https://securetoken.google.com/prompt-library-60332'
  and (select auth.jwt() ->> 'aud') = 'prompt-library-60332'
);

drop policy if exists "Prompt previews private upload by Firebase owner" on storage.objects;
create policy "Prompt previews private upload by Firebase owner"
on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'prompt-previews-private'
  and (storage.foldername(name))[1] = (select auth.jwt() ->> 'sub')
  and (select auth.jwt() ->> 'iss') = 'https://securetoken.google.com/prompt-library-60332'
  and (select auth.jwt() ->> 'aud') = 'prompt-library-60332'
);

drop policy if exists "Prompt previews private read by Firebase owner" on storage.objects;
create policy "Prompt previews private read by Firebase owner"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'prompt-previews-private'
  and (storage.foldername(name))[1] = (select auth.jwt() ->> 'sub')
  and (select auth.jwt() ->> 'iss') = 'https://securetoken.google.com/prompt-library-60332'
  and (select auth.jwt() ->> 'aud') = 'prompt-library-60332'
);

drop policy if exists "Prompt previews delete by Firebase owner" on storage.objects;
create policy "Prompt previews delete by Firebase owner"
on storage.objects for delete to anon, authenticated
using (
  bucket_id in ('prompt-previews-public', 'prompt-previews-private')
  and (storage.foldername(name))[1] = (select auth.jwt() ->> 'sub')
  and (select auth.jwt() ->> 'iss') = 'https://securetoken.google.com/prompt-library-60332'
  and (select auth.jwt() ->> 'aud') = 'prompt-library-60332'
);
