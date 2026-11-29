---
name: naba-cms-backend
description: >-
  Use when working on NABA's admin portal, authentication, dynamic CMS rendering,
  Firebase (Auth/Firestore/Storage), Supabase schema/client, or local-storage
  fallback mode.
---

# NABA CMS & Backend Workflow

NABA supports live backend integration alongside a zero-setup local browser storage mode for staff testing.

## Key Files

- `js/cms.js` — backend abstraction (Firebase, Supabase, `localStorage` fallback)
- `js/auth.js` & `admin.html` — staff authentication and admin dashboard (`admin@nabaorg.uk` / `naba1234` in local fallback)
- `js/public-render.js` — renders CMS collections onto public pages
- `js/firebase-config.js` — Firebase project settings (`naba-d3299`)
- `js/supabase-config.js` & `supabase/schema.sql` — Supabase project settings (`qaxozohjsbezanbazrhz`) and table/storage SQL

## Steps

1. **Check both mirrors** (`js/` and `site/js/`) before modifying `cms.js`, `auth.js`, or config scripts.
2. **Keep secrets out of git:** never commit Supabase `service_role` keys, `.env` files, or `netlify-token.json` credentials.
3. **Preserve local fallback:** ensure `cms.js` continues to degrade gracefully to `localStorage` when live credentials or network backends are unavailable.
4. **Verify CRUD & auth flows** in `admin.html` and public pages (`events.html`, `news.html`, `gallery.html`, `directory.html`, `youth-hub.html`) using `chrome-devtools`, checking network requests and storage state.
