# NABA Website

**National African & Black Association (NABA)**  
🌐 Live: [nabagobal.org](https://nabagobal.org) · 🔧 Admin: [nabagobal.org/admin.html](https://nabagobal.org/admin.html)

---

## About

NABA is a Scottish community organisation supporting African and Black communities across Scotland. This repository is the full source code for the NABA website — a static site with a fully integrated CMS (Supabase) for managing content without touching code.

---

## Quick Start (Local Development)

```bash
# 1. Clone the repo
git clone https://github.com/Blackmelentan/NABA.git
cd NABA

# 2. Start the local server (Python 3 required)
python -m http.server 8000

# 3. Open in browser
# → http://localhost:8000/          (public site)
# → http://localhost:8000/admin.html  (admin portal)
```

**Admin login (local/offline):** `admin@nabaorg.uk` / `naba1234`  
**Admin login (live):** Supabase email + password — set up in [Supabase Auth](https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/auth/users)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Plain HTML5, CSS3, Vanilla JavaScript ES6+ |
| CMS Backend | Supabase (PostgreSQL + RLS) |
| File Storage | Supabase Storage (`naba-site` bucket) |
| Auth | Supabase Auth |
| Translations | 5-language i18n system (en, fr, es, ar RTL, pt) |
| Deployment | GitHub Actions → GitHub Pages (`nabagobal.org`) |

**No build step, no npm, no Node.js required.**

---

## Project Structure

```
NABA/
├── *.html              ← 22 public pages
├── css/styles.css      ← All styles (design tokens + layout)
├── js/
│   ├── layout.js       ← Shared header/footer injector
│   ├── main.js         ← Nav, search, modals, FAQ, accessibility
│   ├── cms.js          ← CMS abstraction (Supabase + localStorage fallback)
│   ├── public-render.js ← Renders published content on public pages
│   ├── admin.js        ← Admin portal logic
│   ├── supabase-config.js ← Supabase connection
│   ├── i18n.js / i18n-dict.js / i18n-pages.js ← Translation system
│   └── auth.js         ← Auth helper
├── assets/             ← Images, logos, icons
├── supabase/
│   ├── schema.sql      ← Full database schema (10 tables + RLS)
│   └── migrations/     ← SQL migration files
├── docs/               ← Handover & usage documentation
│   ├── HOW_TO_MANAGE_CONTENT.md
│   ├── SUPABASE_SETUP_GUIDE.md
│   └── HANDOVER_CHECKLIST.md
├── ADMIN_MANUAL.md     ← Full admin manual
├── TROUBLESHOOTING.md  ← Technical troubleshooting
├── SETUP.md            ← Supabase/Firebase setup
└── DEPLOY.md           ← Deployment guide
```

---

## Admin Portal

The admin portal (`admin.html`) lets staff manage all site content without touching code:

| Tab | Function |
|-----|----------|
| 📅 Events | Add, edit, delete events (shown on events.html) |
| 📰 News | Publish news articles with photos |
| 🖼 Gallery | Upload photos (stored in Supabase Storage) |
| 🎓 Youth Hub | Manage opportunities for young people |
| 📢 Top Ribbon | Control the scrolling announcement bar |
| 👥 Members & Businesses | Manage the community directory |
| 🙋 Volunteers | View volunteer applications |
| 🤝 Partners | View partnership enquiries |
| ✉️ Messages | View contact form submissions |
| 📧 Newsletter | View subscribers, export CSV |

---

## Documentation

| Document | Purpose |
|----------|---------|
| [docs/HOW_TO_MANAGE_CONTENT.md](docs/HOW_TO_MANAGE_CONTENT.md) | Step-by-step guide for content administrators |
| [docs/SUPABASE_SETUP_GUIDE.md](docs/SUPABASE_SETUP_GUIDE.md) | Technical Supabase database configuration |
| [docs/HANDOVER_CHECKLIST.md](docs/HANDOVER_CHECKLIST.md) | Pre-launch checklist and full reference sheet |
| [ADMIN_MANUAL.md](ADMIN_MANUAL.md) | Comprehensive administrator manual |
| [TROUBLESHOOTING.md](TROUBLESHOOTING.md) | Technical troubleshooting guide |
| [DEPLOY.md](DEPLOY.md) | Deployment guide (GitHub Pages + Netlify) |
| [SETUP.md](SETUP.md) | Supabase + Firebase setup reference |

---

## Deploying Changes

```bash
# After making changes:

# 1. Sync site/ mirror
python -c "
import os, shutil, glob
ROOT = os.getcwd()
SITE = os.path.join(ROOT, 'site')
for pattern in ['*.html', 'js/*.js', 'css/*.css']:
    for src in glob.glob(os.path.join(ROOT, pattern)):
        rel = os.path.relpath(src, ROOT)
        dst = os.path.join(SITE, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)
"

# 2. Commit and push
git add -A
git commit -m "your message"
git push origin main
# GitHub Pages auto-deploys within 2-3 minutes
```

---

## Brand Guidelines

- **Palette:** Warm cream (`#FDF5E8`), ink (`#1A1A1A`), gold (`#EEB54F`)
- **No emoji brand icons** in public UI — use the SVG system in `js/layout.js`
- **Font:** Display (uppercase serif) + UI (clean sans-serif)
- **Responsive:** Mobile-first with breakpoints at 860px and 1180px

---

## Supabase Project

| Item | Value |
|------|-------|
| Project ref | `qaxozohjsbezanbazrhz` |
| Region | EU-West-1 (Ireland) |
| Dashboard | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz |
| SQL Editor | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/sql |
| Auth Users | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/auth/users |

---

*NABA Website v1.0 — Built by Kaabu Technologies, November 2026*
