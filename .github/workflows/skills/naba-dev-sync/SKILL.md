---
name: naba-dev-sync
description: >-
  Use when editing NABA pages, styles, scripts, or assets, verifying parity between
  the root directory and site/ deployment mirror, or previewing and testing the
  site locally in a browser.
---

# NABA Development & Mirror Sync Workflow

NABA maintains two deployment roots in this repository: `/` (GitHub Pages) and `site/` (Netlify and Vercel).

## Steps

1. **Identify target files** in `/` and `site/`.
2. **Edit cleanly** following the NABA design tokens in `css/styles.css` and keeping `layout.js` loaded before `main.js`.
3. **Check mirror parity** between `/` and `site/` using the bundled helper:
   `python .agents/skills/naba-dev-sync/scripts/check_mirror.py`
4. **Sync intentional changes** so both `/` and `site/` match before committing, unless the task explicitly targets only one mirror.
5. **Preview locally** by running `python -m http.server 8000` inside the target root (`/` or `site/`) and inspecting the live pages (`index.html`, `admin.html`, and any modified pages) with the `chrome-devtools` and `a11y-debugging` skills.
6. **Confirm** there are zero unexpected console errors, broken asset links, or regressions on desktop and mobile viewports.
