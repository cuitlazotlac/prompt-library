# Prompt preview storage

Prompt Lab stores new image and video previews in Supabase Storage. Firebase remains the identity provider; the browser sends its Firebase ID token directly to Supabase Storage, where the policies in `prompt-preview-storage.sql` restrict uploads, private reads, and deletes to the matching Firebase user.

## Project setup

- Supabase project: `promptlab-assets` (`qmcrlarlfqagibdnedbg`, EU West)
- Firebase Third-Party Auth is enabled for Firebase project `prompt-library-60332`.
- The public bucket `prompt-previews-public` and private bucket `prompt-previews-private` are configured for JPG, PNG, WebP, MP4, and WebM, with a 20 MB file limit.
- Run `prompt-preview-storage.sql` in the Supabase SQL Editor to enable access.
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in local and hosting environment settings. The anon/publishable key is intended for browser use; never put a service-role key in the app.

Public prompts use the public bucket. Private prompts use the private bucket and temporary signed URLs. Changing a prompt's visibility is disabled while previews exist; remove the previews first so their bucket access stays aligned with visibility.

The uploader accepts up to five previews per prompt, each up to 20 MB. Storage and bandwidth are subject to the Supabase Free plan quotas; monitor project usage in Supabase before adding large collections of media.
