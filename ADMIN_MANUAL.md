# NABA Website — Administrator & Maintenance Manual

**National African & Black Association (NABA)**  
Live Site: `https://nabagobal.org` | Admin Portal: `/admin.html` | Supabase Project Ref: `qaxozohjsbezanbazrhz`

---

## 1. Quick Start: Logging Into the Admin Portal

Open `/admin.html` in your browser (for example, `http://localhost:8000/admin.html` locally or `https://nabagobal.org/admin.html` live).

### A. Live Backend Mode (Supabase Connected)
Because [js/supabase-config.js](js/supabase-config.js) is configured with the live Supabase project (`qaxozohjsbezanbazrhz.supabase.co`), `admin.html` authenticates against **Supabase Auth**.
1. Sign in with the staff email and password created in **Supabase Dashboard → Authentication → Users** (recommended email: `admin@nabaorg.uk`).
2. The top bar will display **`● Live (Supabase)`** in green.

### B. Local / Offline Fallback Mode
If Supabase is unreachable or disabled, `admin.html` falls back to browser `localStorage` mode:
- **Email:** `admin@nabaorg.uk`
- **Password:** `naba1234`
- The top bar will display **`◎ Local Mode`** in amber.

---

## 2. Step-by-Step Supabase Configuration

If you are setting up a fresh Supabase project or verifying the existing one (`qaxozohjsbezanbazrhz`, EU-West-1):

### Step 1: Run the Database Schema & RLS Policies
1. Open the Supabase SQL Editor:  
   `https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/sql`
2. Open [supabase/schema.sql](supabase/schema.sql), paste its full contents into the SQL Editor, and click **Run**. This creates all 10 tables:
   - `events`, `news`, `gallery`, `members`, `youth_hub_entries` (public content)
   - `volunteer_applications`, `partner_enquiries`, `contact_messages`, `newsletter_signups` (public form inbox)
   - `site_settings` (Top Ribbon / ticker configuration)
3. Also run the two migration scripts in order if upgrading an existing database:
   - [supabase/migrations/20261129150000_secure_cms_rls.sql](supabase/migrations/20261129150000_secure_cms_rls.sql) — locks down Row Level Security so public visitors only see `published` items and only authenticated staff can edit/delete or read inbox submissions.
   - [supabase/migrations/20261130000000_site_settings_ticker.sql](supabase/migrations/20261130000000_site_settings_ticker.sql) — creates the `site_settings` table for the Top Ribbon control.

### Step 2: Create the Storage Bucket for Photos
1. In Supabase Dashboard, go to **Storage → New bucket**.
2. Name the bucket **`naba-site`** and toggle **Public bucket = ON**.
3. The policies in `supabase/schema.sql` allow public read access (`select`) and authenticated staff upload/update/delete (`insert`, `update`, `delete`).

### Step 3: Create Staff Admin Login(s)
1. Go to **Authentication → Users → Add user → Create new user**.
2. Enter the staff email (e.g., `admin@nabaorg.uk`) and a strong password, and check **Auto Confirm User**.
3. Repeat for any additional NABA web administrators.

### Step 4: Verify Client Config
In [js/supabase-config.js](js/supabase-config.js) (and mirrored in `site/js/supabase-config.js`):
- `PROJECT_REF = 'qaxozohjsbezanbazrhz'`
- `SUPABASE_PUBLISHABLE_KEY` is set to the public `sb_publishable_...` / anon key (never put the `service_role` secret key in frontend JS!).

---

## 3. Using the Admin Dashboard (`admin.html`)

All admin tabs are organised into 3 always-visible groups at the top:

### Content Group
* **📅 Events** (`events.html`): Add, edit, draft/publish, or delete upcoming events (Title, Date, End Date, Location, Category, Description, RSVP Link).
* **📰 News** (`news.html`): Publish news stories with Category/Tag, Headline, Excerpt, Full Article Body, and Photo upload.
* **🖼 Gallery** (`gallery.html`): Upload photos with Caption and Category. Photos upload directly to the `naba-site` Supabase Storage bucket.
* **🎓 Youth Hub** (`youth-hub.html`): Publish mentorships, workshops, scholarships, and internships.
* **📢 Top Ribbon** (Every page): Control the gold scrolling ticker bar at the very top of the entire website:
  - Toggle **Show top ribbon on website** on or off.
  - Enter **one announcement per line** in the text box.
  - Check the **Live Preview** bar, then click **Save & Publish Ribbon** (or **Reset to Default**).

### Directory Group
* **👥 Members & Businesses** (`directory.html`): Add, edit, or remove Black-owned businesses, restaurants, shops, and community organisations with Category, Location, Phone, Email, Website, Description, and Logo/Photo upload.

### Inbox Group
* **🙋 Volunteers**: View volunteer, youth mentee, and mentor applications submitted via `volunteer.html` and `youth-hub.html`. Mark as `reviewed` or `approved`, or delete.
* **🤝 Partners**: View partnership enquiries from `volunteer.html`.
* **✉️ Messages**: View contact form messages from `contact.html`.
* **📧 Newsletter**: View subscribers and click **Export CSV** to download `naba-subscribers-YYYY-MM-DD.csv`.

---

## 4. Local Development & Testing

This site uses plain HTML5, CSS3, and ES6+ JavaScript — **no build step or Node.js required**.

1. Open a terminal in the repository root:
   ```powershell
   python -m http.server 8000
   ```
2. Open in your browser:
   - Public site: `http://localhost:8000/`
   - Admin portal: `http://localhost:8000/admin.html`

---

## 5. Dual-Root Deployment (`/` and `site/`)

This repository maintains two synchronized copies:
- **Root (`/`)** → Deployed to **GitHub Pages** (`nabagobal.org`) via `.github/workflows/deploy.yml`.
- **`site/`** → Deployed to **Netlify** / **Vercel**.

Whenever you edit any HTML, CSS (`css/styles.css`), JS (`js/*.js`), or image (`assets/`), copy the updated file(s) to the matching path inside `site/` before committing and pushing to `main`:
```powershell
git add -A
git commit -m "Describe your update"
git push origin main
```

---

## 6. Quick Troubleshooting

For detailed fixes, also see [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [SETUP.md](SETUP.md), and [DEPLOY.md](DEPLOY.md).

| Symptom | Cause | Fix |
|---|---|---|
| Top-right header icons show as empty boxes | Browser cached an older `js/layout.js` or `css/styles.css` | Hard-refresh (`Ctrl + Shift + R`) and verify latest commit is deployed on GitHub Pages. |
| Admin login fails with "Incorrect email or password" | Live Supabase Auth is active and user wasn't created in Supabase yet | Create the user in **Supabase → Authentication → Users** (the `naba1234` password only applies in offline Local Mode). |
| Top Ribbon changes only show in current browser | `site_settings` table not yet created in Supabase | Run [supabase/migrations/20261130000000_site_settings_ticker.sql](supabase/migrations/20261130000000_site_settings_ticker.sql) in the Supabase SQL Editor. |
| Photo upload fails in Admin | `naba-site` Storage bucket missing or private | In Supabase Storage, ensure bucket `naba-site` exists with **Public bucket = ON** and storage policies from `supabase/schema.sql` applied. |
| Public page doesn't show newly added Event/News | Item Visibility is set to `draft` instead of `published` | Edit the item in Admin and change Visibility to **Published**. |
