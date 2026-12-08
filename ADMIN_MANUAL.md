# NABA Website — Administrator & Maintenance Manual

**National African & Black Association (NABA)**  
Live Site: `https://nabagobal.org` | Admin Portal: `/admin.html` | Supabase Project Ref: `qaxozohjsbezanbazrhz`

---

## 1. Quick Start: Logging Into the Admin Portal

Open `/admin.html` in your browser (for example, `http://localhost:8000/admin.html` locally or `https://nabagobal.org/admin.html` live).

The admin portal authenticates with Supabase Auth and requires an assigned staff role. There is no local or browser-storage login. When Supabase is unavailable, the portal reports the connection error and does not claim that changes were saved.

1. Sign in with an invited account created in **Supabase Dashboard → Authentication → Users**.
2. The account must also have a row in `public.staff_roles`; an Auth account without an assigned role cannot access the dashboard.
3. The top bar displays **`● Live (Supabase)`** after successful authentication and role verification.
4. Open **Overview** for current content, draft, inbox, and subscriber totals. Select a shortcut or tab to manage that section.

---

## 2. Step-by-Step Supabase Configuration

If you are setting up a fresh Supabase project or verifying the existing one (`qaxozohjsbezanbazrhz`, EU-West-1):

### Step 1: Run the Database Schema & RLS Policies
1. Open the Supabase SQL Editor:  
   `https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/sql`
2. Open [supabase/schema.sql](supabase/schema.sql), paste its full contents into the SQL Editor, and click **Run**. This creates all 11 tables:
   - `events`, `news`, `gallery`, `members`, `youth_hub_entries` (public content)
   - `volunteer_applications`, `partner_enquiries`, `contact_messages`, `newsletter_signups` (public form inbox)
   - `site_settings` (Top Ribbon / ticker configuration)
   - `staff_roles` (assigned staff access)
3. For an existing database, run the migration scripts in order:
   - [supabase/migrations/20261129150000_secure_cms_rls.sql](supabase/migrations/20261129150000_secure_cms_rls.sql) — applies the public read and submission policies.
   - [supabase/migrations/20261130000000_site_settings_ticker.sql](supabase/migrations/20261130000000_site_settings_ticker.sql) — creates the `site_settings` table for the Top Ribbon control.
   - [supabase/migrations/20261208110000_staff_role_permissions.sql](supabase/migrations/20261208110000_staff_role_permissions.sql) — adds staff roles, form fields/consent enforcement, and role-based permissions.
   - [supabase/migrations/20261208143000_event_video_media.sql](supabase/migrations/20261208143000_event_video_media.sql) — adds the event video URL field for admin media uploads.

### Step 2: Create the Storage Bucket for Photos
1. In Supabase Dashboard, go to **Storage → New bucket**.
2. Name the bucket **`naba-site`** and toggle **Public bucket = ON**.
3. The policies in `supabase/schema.sql` allow public read access (`select`) and authenticated staff upload/update/delete (`insert`, `update`, `delete`).

### Step 3: Invite Staff and Assign Roles
1. Go to **Authentication → Users → Add user → Create new user**.
2. Enter the staff email and a strong password, and check **Auto Confirm User**. Disable public sign-ups in **Authentication → Settings**.
3. Copy the new user’s UUID from **Authentication → Users**. Assign the initial owner in SQL Editor using that actual UUID:

   ```sql
   insert into public.staff_roles (user_id, role)
   values ('REPLACE_WITH_AUTH_USER_UUID', 'owner');
   ```

4. After the initial owner is assigned, owners can use the dashboard's **Staff access** tab to assign or change roles for existing Auth user UUIDs. This does not create Auth accounts. Alternatively, an owner can insert each invited user's UUID directly:

   | Role | Access |
   |---|---|
   | `owner` | Manage content, settings, and staff roles; read and manage submissions |
   | `editor` | Manage content, settings, and submissions |
   | `moderator` | Read submissions only |
   | `viewer` | Read published content only |

   No account receives a role automatically. Use the actual Auth UUID; do not keep the placeholder text.

### Step 4: Verify Client Config
In [js/supabase-config.js](js/supabase-config.js) (and mirrored in `site/js/supabase-config.js`):
- `PROJECT_REF = 'qaxozohjsbezanbazrhz'`
- `SUPABASE_PUBLISHABLE_KEY` is the public `sb_publishable_...` / anon key. It is intended for browser use; Row Level Security must protect all database access.
- Never place a `service_role` secret key in frontend code or publish it in this repository.

---

## 3. Using the Admin Dashboard (`admin.html`)

All admin tabs are organised into 3 always-visible groups at the top:

### Content Group
* **📅 Events** (`events.html`): Add, edit, draft/publish, or delete upcoming events (Title, Date, End Date, Location, Category, Description, RSVP Link). Upload an optional JPEG/PNG/WebP/GIF image (up to 10 MB) or MP4/WebM/Ogg video (up to 50 MB); event media is stored in the `naba-site` bucket.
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
* **Staff access** (owners only): Assign `owner`, `editor`, `moderator`, or `viewer` to an existing Auth user UUID, change an assigned role, or remove access. Public account creation remains disabled.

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

For detailed fixes, see [docs/TROUBLESHOOTING_GUIDE.md](docs/TROUBLESHOOTING_GUIDE.md), [docs/SUPABASE_SETUP_GUIDE.md](docs/SUPABASE_SETUP_GUIDE.md), and [DEPLOY.md](DEPLOY.md).

| Symptom | Cause | Fix |
|---|---|---|
| Top-right header icons show as empty boxes | Browser cached an older `js/layout.js` or `css/styles.css` | Hard-refresh (`Ctrl + Shift + R`) and verify latest commit is deployed on GitHub Pages. |
| Staff can authenticate but cannot open the dashboard | Staff role is missing | Assign the invited account a row in `public.staff_roles`; see Step 3. |
| Top Ribbon update fails | `site_settings` table or owner/editor role is missing | Run the listed migrations and confirm the account has `owner` or `editor`. |
| Photo upload fails in Admin | `naba-site` Storage bucket missing or private | In Supabase Storage, ensure bucket `naba-site` exists with **Public bucket = ON** and storage policies from `supabase/schema.sql` applied. |
| Public page doesn't show newly added Event/News | Item Visibility is set to `draft` instead of `published` | Edit the item in Admin and change Visibility to **Published**. |
