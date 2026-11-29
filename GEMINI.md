# NABA Co-Development Guide (`GEMINI.md`)

Project guidelines for the **National African & Black Association (NABA)** static web platform.

## Architecture & Repository Layout

- **Tech stack:** Plain HTML5, CSS3, and ES6+ Vanilla JavaScript — **no build step or bundler**.
- **Dual-root deployment mirror (critical):**
  - **Root (`/`)** is deployed to GitHub Pages by `.github/workflows/deploy.yml` (`nabagobal.org`).
  - **`site/`** is deployed to Netlify (`DEPLOY.md`) and Vercel (`vercel.json`).
  - Keep HTML pages, `css/styles.css`, `js/*.js`, and `assets/` synchronized between `/` and `site/` whenever making shared changes, unless explicitly staging one side.
- **Key directories & files:**
  - `css/styles.css` & `site/css/styles.css` — design tokens (warm cream, ink, and gold palette) and layout styles
  - `js/layout.js` — shared header, social bar, and footer injector (must load before `js/main.js`)
  - `js/main.js` — navigation, search overlay, modals, FAQ assistant, countdown, accessibility, custom SVG icons
  - `js/i18n.js`, `js/i18n-dict.js`, `js/i18n-pages.js` — 5-language translation system (`en`, `fr`, `es`, `ar` with RTL, `pt`)
  - `js/cms.js`, `js/auth.js`, `js/public-render.js`, `js/admin.js` — admin portal (`admin.html`) and dynamic content rendering
  - `js/firebase-config.js` — Firebase Auth, Firestore, and Storage configuration (`naba-d3299`)
  - `js/supabase-config.js` & `supabase/schema.sql` — Supabase schema and client configuration (`qaxozohjsbezanbazrhz`)

## Working Conventions

1. **Brand & UI:**
   - Do not use emoji-based brand icons in public-facing UI; use the SVG icon patterns in `js/layout.js` and `js/main.js`.
   - Maintain responsive desktop/mobile behavior and WCAG accessibility across all pages.
   - Preserve existing `data-i18n`, `data-form`, and `data-collection` attributes when editing HTML markup.
2. **CMS & Auth Modes:**
   - Local testing mode in `admin.html` uses `localStorage` (`admin@nabaorg.uk` / `naba1234`) when live backend credentials are absent or offline.
   - Never hardcode or commit Supabase service role keys, Netlify tokens (`netlify-token.json`), or `.env` secrets.
3. **Local Preview & Verification:**
   - Serve locally with Python from either root or `site/`:
     `python -m http.server 8000`
   - Verify rendered pages, console errors, network requests, layout, and accessibility using the installed Chrome DevTools MCP (`chrome-devtools` and `a11y-debugging` skills).
   - Check root vs `site/` parity before committing (`python .agents/skills/naba-dev-sync/scripts/check_mirror.py`).
4. **Windows Environment Notes:**
   - If `git` is not in the shell `PATH`, invoke `"C:\Program Files\Git\cmd\git.exe"`.
   - Python 3 is available as `python`. Node.js is not required for the site itself.
