# Amanah development preview build

This build is for the separate development preview only. Normal `npm run build`
uses Vite's production mode and leaves the backend workspace disabled.

Create an ignored `.env.private-preview.local` file in the repository root with
only these public browser settings:

```dotenv
VITE_AMANAH_DEV_BACKEND=true
VITE_AMANAH_STATIC_PREVIEW=true
VITE_SUPABASE_URL=https://vjkqyvnyboncjvfrdmde.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<project publishable key>
```

Build with `npm run build:private-preview`. The workspace enables in the static
bundle only when Vite is in `private-preview` mode, `DEV` is false, and both
explicit preview flags are true. Use the project's publishable key only; every
`VITE_` value is visible to browsers and must never contain a service key,
database password, connection URL, or other privileged credential.

Vite's `base: './'` keeps static asset paths relative for the GitHub Pages
project URL. The preview artifact is intended for the separate
`Amanah-digital-pk/amanah-app-dev-preview` repository. Do not copy it into either
production repository or add a custom-domain `CNAME`.

The static preview does not change Supabase authorization. Users still need a
valid Supabase Auth session, and reviewer/provider operations remain authorized
by the existing Edge Function and database checks. Hosted browser calls also
require the exact preview origin in the Edge Function's CORS allow-list.
