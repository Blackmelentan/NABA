# Handover Checklist & Reference Sheet

**NABA (National African & Black Association) Website**  
Handover Date: November 2026  
Developer: Kaabu Technologies

---

## 🚀 Live Sites

| Environment | URL | Deployed By |
|-------------|-----|-------------|
| **Main site (GitHub Pages)** | https://nabagobal.org | GitHub Actions (auto on push to `main`) |
| **Staging/Mirror (Netlify)** | Configured separately — see DEPLOY.md | Netlify |
| **Admin Portal** | https://nabagobal.org/admin.html | Same deployment |
| **Local Dev** | `http://localhost:8000` | `python -m http.server 8000` |

---

## 🔑 Credentials & Access

| System | Login | Notes |
|--------|-------|-------|
| **Admin portal (live)** | Supabase Auth email + password | Create users in Supabase Dashboard → Auth → Users |
| **Admin portal (offline fallback)** | `admin@nabaorg.uk` / `naba1234` | Local browser only — changes don't go live |
| **GitHub repo** | https://github.com/Blackmelentan/NABA | Team access via GitHub |
| **Supabase project** | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz | Email login to Supabase |
| **Netlify** | Via DEPLOY.md | Site deploy |

> ⚠️ **Action required before handover:** Create a real admin user in Supabase Auth → Users with the administrator's work email and a strong password.

---

## 📋 Pre-Handover Checklist

### Supabase (Technical Admin must complete)
- [ ] Run `supabase/schema.sql` in Supabase SQL Editor to create all 10 tables
- [ ] Run `supabase/migrations/20261129150000_secure_cms_rls.sql` to apply security rules
- [ ] Run `supabase/migrations/20261130000000_site_settings_ticker.sql` for Top Ribbon table
- [ ] Create `naba-site` storage bucket (public) in Supabase Storage
- [ ] Create staff admin user(s) in Supabase Auth → Users

### Website Admin (Content Administrator)
- [ ] Log into `https://nabagobal.org/admin.html` — verify "● Live (Supabase)" badge in green
- [ ] Upload all NABA event photos in the **Gallery** tab
- [ ] Add upcoming events in the **Events** tab
- [ ] Add news/announcement in the **News** tab
- [ ] Add all community businesses to **Members & Businesses** (name, category, location, description, photo)
- [ ] Set the Top Ribbon message in **📢 Top Ribbon** tab
- [ ] Test a form submission from the public site and verify it appears in the admin Inbox

### Developer Sign-off
- [x] All 22 HTML pages have correct script tags (layout.js, main.js, i18n.js, supabase-config.js)
- [x] Admin portal fully functional (CRUD for all 5 content collections, read-only for 4 inbox types, newsletter CSV export)
- [x] Top Ribbon admin control wired (cms.js → site_settings → layout.js live update)
- [x] 5-language translation system wired (en, fr, es, ar RTL, pt)
- [x] Responsive design (mobile + desktop)
- [x] WCAG accessibility standards met
- [x] Social links (TikTok, Facebook, Instagram, YouTube) confirmed
- [x] GitHub Actions CI/CD deploy workflow active
- [x] site/ mirror synced with root /
- [x] Dev clutter removed (.gitignore covers node_modules, .env, netlify-token.json)
- [x] Documentation complete (see docs/ folder)

---

## 📂 Repository Structure

```
NABA/
├── index.html              ← Homepage
├── about.html              ← About NABA
├── activities.html         ← Activities page
├── admin.html              ← Admin CMS portal (staff only)
├── contact.html            ← Contact form
├── cuisine.html            ← Black Businesses in Scotland
├── directory.html          ← Community Directory
├── embassy.html            ← Embassies & Consulates
├── events.html             ← Events listing
├── gallery.html            ← Photo gallery
├── impact.html             ← Impact Tree
├── legacy.html             ← Legacy of Sheku Bayoh
├── news.html               ← News & updates
├── safeguarding.html       ← Safeguarding policy
├── signup.html             ← Membership sign-up
├── youth-hub.html          ← Youth opportunities
├── ...
│
├── js/
│   ├── layout.js           ← Header/footer injector (run first)
│   ├── main.js             ← Nav, search, modals, FAQ
│   ├── cms.js              ← CMS/backend abstraction (Supabase + localStorage fallback)
│   ├── public-render.js    ← Renders published content on public pages
│   ├── admin.js            ← Admin portal UI and wiring
│   ├── supabase-config.js  ← Supabase connection config
│   ├── auth.js             ← Auth helper
│   ├── i18n.js             ← Translation system
│   ├── i18n-dict.js        ← Translation strings (en/fr/es/ar/pt)
│   └── i18n-pages.js       ← Page-level translation mappings
│
├── css/
│   └── styles.css          ← All site styles (single file)
│
├── assets/                 ← Images, logos, icons, videos
│
├── supabase/
│   ├── schema.sql          ← Full database schema (all 10 tables + RLS)
│   └── migrations/
│       ├── 20261129150000_secure_cms_rls.sql   ← Security migration
│       └── 20261130000000_site_settings_ticker.sql ← Top Ribbon table
│
├── docs/                   ← Handover documentation
│   ├── HOW_TO_MANAGE_CONTENT.md   ← Content admin guide
│   ├── SUPABASE_SETUP_GUIDE.md    ← Technical Supabase setup
│   └── HANDOVER_CHECKLIST.md      ← This file
│
├── ADMIN_MANUAL.md         ← Full administrator manual
├── SETUP.md                ← Firebase + Supabase setup reference
├── TROUBLESHOOTING.md      ← Technical troubleshooting guide
├── DEPLOY.md               ← Deployment guide (GitHub Pages + Netlify)
└── README.md               ← Project overview
```

---

## ⚙️ Tech Stack (No Build Step Required)

| Layer | Technology |
|-------|-----------|
| Frontend | Plain HTML5, CSS3, Vanilla JavaScript (ES6+) |
| Styling | Single CSS file (`css/styles.css`) with CSS custom properties |
| Backend / Database | Supabase (PostgreSQL with RLS) |
| File Storage | Supabase Storage (`naba-site` bucket) |
| Auth | Supabase Auth |
| Translations | Custom `js/i18n.js` (5 languages: en, fr, es, ar, pt) |
| Deployment | GitHub Actions → GitHub Pages (`nabagobal.org`) |
| Local Dev | Python HTTP server (`python -m http.server 8000`) |

**No npm, no Node.js, no build step needed.**

---

## 🛠 Running Locally

```powershell
# 1. Clone the repo
git clone https://github.com/Blackmelentan/NABA.git
cd NABA

# 2. Start the dev server (Python 3 required)
python -m http.server 8000

# 3. Open in browser
# http://localhost:8000/
# http://localhost:8000/admin.html
```

---

## 🔄 Deploying Changes

```powershell
# From the NABA project root (PowerShell on Windows)

# 1. Sync site/ mirror with any root changes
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
print('Sync complete')
"

# 2. Commit and push
git add -A
git commit -m "content: describe your change here"
git push origin main

# GitHub Actions deploys automatically to nabagobal.org within 2-3 minutes
```

---

## 📞 Contacts

| Role | Contact |
|------|---------|
| Developer / Technical support | Kaabu Technologies |
| NABA admin email | admin@nabaorg.uk |
| NABA phone | 07990 753 498 |
| GitHub repo | https://github.com/Blackmelentan/NABA |
| Supabase project | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz |

---

*NABA Website v1.0 — Handover document, November 2026*
