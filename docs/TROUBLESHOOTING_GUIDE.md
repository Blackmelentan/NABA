# Troubleshooting Guide — NABA Website

**For:** Web Administrators and Technical Staff  
**Last Updated:** November 2026

---

## 🖥️ Local Development Issues

---

### ❌ "localhost didn't send any data" / "ERR_EMPTY_RESPONSE"

**Symptoms:** Browser shows "This page isn't working right now" with `ERR_EMPTY_RESPONSE`.

**Cause:** The local Python server has stopped or crashed.

**Fix — Restart the server:**

```powershell
# 1. Open PowerShell
# 2. Navigate to the project folder
cd "c:\Users\Owner\.gemini\antigravity\scratch\NABA"

# 3. Start the server
python -m http.server 8000
```

Then open: **http://localhost:8000/**

> 💡 **Important:** The local server must be running whenever you test locally. If you close the PowerShell window, the server stops. You will need to restart it each time.

---

### ❌ "localhost refused to connect" / "ERR_CONNECTION_REFUSED"

**Cause:** Server not started, or something else is using port 8000.

**Fix — Kill anything on port 8000 and restart:**

```powershell
# Kill any old Python processes on port 8000
netstat -ano | Select-String ":8000" | ForEach-Object {
    $parts = $_.ToString().Trim() -split '\s+'
    $procId = $parts[-1]
    if ($procId -match '^\d+$' -and $procId -ne '0') {
        taskkill /F /PID $procId 2>$null
    }
}

# Start fresh
cd "c:\Users\Owner\.gemini\antigravity\scratch\NABA"
python -m http.server 8000
```

**Alternative — Use a different port:**

```powershell
python -m http.server 3000
# Then open: http://localhost:3000/
```

---

### ❌ Python not found / "python is not recognized"

**Fix:** Install Python 3 from https://www.python.org/downloads/ — make sure to check **"Add Python to PATH"** during installation.

Then restart PowerShell and try again.

---

### ❌ Page loads but looks broken (no styles, no nav)

**Causes:**
- Opening the HTML file directly from File Explorer (`file:///...`) instead of via the server
- JavaScript modules blocked when loading directly from disk

**Fix:** Always use the server URL: `http://localhost:8000/` — never open the `.html` file directly.

---

### ❌ Changes not showing up in browser

**Fix:** Hard refresh the page:
- **Windows:** `Ctrl + Shift + R`
- **Mac:** `Cmd + Shift + R`

If that doesn't work, open **DevTools → Application → Storage → Clear site data**, then refresh.

---

## 🔐 Admin Portal Issues

---

### ❌ Admin login shows "Incorrect email or password"

**Local mode:** Use `admin@nabaorg.uk` and password `naba1234`

**Live mode (Supabase):** You must create a user in [Supabase Auth → Users](https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/auth/users). The default password is NOT auto-created — a Supabase admin must set it up.

---

### ❌ Admin shows "◎ Local Mode" (amber badge) instead of "● Live"

**Cause:** The admin portal can't reach Supabase (or Supabase isn't set up yet).

**This is NORMAL for local testing.** In local mode:
- Login works with `admin@nabaorg.uk` / `naba1234`
- Content saves to your **browser's localStorage** only
- Changes will NOT appear on the live website
- Completely safe for testing admin features

**To go live:** Complete the [Supabase setup guide](SUPABASE_SETUP_GUIDE.md).

---

### ❌ Admin shows blank white page or JavaScript error

**Fix steps:**
1. Open browser DevTools (`F12`) → Console tab
2. Look for red error messages
3. Check you are accessing via `http://localhost:8000/admin.html` (not `file:///`)
4. Try a hard refresh: `Ctrl + Shift + R`
5. If error mentions `cms.js` or `supabase-config.js` — the scripts are loading correctly; it's likely a Supabase connection issue (safe to ignore in local mode)

---

### ❌ "Admin could not start" message

**Cause:** `cms.js` failed to load or attach to the page.

**Fix:**
1. Open DevTools → Network tab
2. Refresh the page
3. Look for any red (failed) requests for `js/cms.js` or `js/supabase-config.js`
4. If a file is 404, it's missing — check the `js/` folder

---

### ❌ Photo upload doesn't work in admin

**Local mode:** Photo uploads require Supabase Storage. In local mode, photo file uploads won't save permanently.

**Live mode fix:**
1. Go to [Supabase Storage](https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/storage/buckets)
2. Create bucket named `naba-site` with **Public = ON**
3. Run the RLS migration: `supabase/migrations/20261129150000_secure_cms_rls.sql`

---

### ❌ Content added in admin doesn't appear on the website

**Check 1 — Status:** Make sure the item's **Status** is set to `published` (not `draft`).

**Check 2 — Supabase connected:** The status badge in admin must show **"● Live (Supabase)"** in green. If it shows "Local Mode", changes only save in your browser.

**Check 3 — Hard refresh** the public page: `Ctrl + Shift + R`

---

## 🌐 Live Site (GitHub Pages) Issues

---

### ❌ Changes pushed to GitHub but not showing on nabagobal.org

**Cause:** GitHub Pages deployment takes 2–5 minutes after a push.

**Fix:** Wait 3 minutes, then do a hard refresh (`Ctrl + Shift + R`) on the live site.

**Check deployment status:** Go to your GitHub repo → **Actions** tab → see if the deployment workflow is running or failed.

---

### ❌ GitHub Pages showing old version of a file

**Cause:** Browser or CDN cache.

**Fix:**
1. Hard refresh: `Ctrl + Shift + R`
2. If still old: open DevTools → Network tab → check "Disable cache" → refresh
3. If the GitHub Actions deploy shows green ✅ but the file is still old, wait a few more minutes

---

### ❌ Site shows "404" on GitHub Pages

**Cause:** Wrong file path, or the file wasn't committed.

**Fix:**
1. Check the GitHub repo to confirm the file exists
2. Make sure you ran `git add -A` and `git commit` before `git push`
3. The GitHub Pages workflow deploys the **root `/` folder** — not `site/`

---

### ❌ Supabase data not loading on live site

**Symptoms:** Events, news, gallery, directory show placeholder content only.

**Check 1:** Open DevTools → Console → look for Supabase-related errors.

**Check 2:** Confirm the anon key in `js/supabase-config.js` matches the one in [Supabase Settings → API](https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/settings/api).

**Check 3:** Confirm all 10 database tables exist ([Table Editor](https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/editor)).

**Check 4:** Confirm RLS migration has been run (`supabase/migrations/20261129150000_secure_cms_rls.sql`).

---

## 🔄 Top Ribbon Not Updating

---

### ❌ Changed the ribbon in admin but it's not showing on the site

**Local mode:** Top Ribbon saves to `localStorage` — changes appear in your current browser only. This is correct behaviour when Supabase is not connected.

**Live mode:** Requires the `site_settings` table in Supabase.

**Fix — Run this SQL** in [Supabase SQL Editor](https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/sql):

```sql
-- From: supabase/migrations/20261130000000_site_settings_ticker.sql
CREATE TABLE IF NOT EXISTS public.site_settings (
  key   text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read settings" ON public.site_settings
  FOR SELECT USING (true);

CREATE POLICY "Authenticated staff can manage settings" ON public.site_settings
  FOR ALL USING (auth.role() = 'authenticated');

INSERT INTO public.site_settings (key, value)
VALUES ('ticker', '{"enabled": true, "items": ["Youth Hub is now live · Mentorship applications open", "Edinburgh to Lagos Road Trip · 6 Nov 2027", "70+ Community Businesses Listed"]}')
ON CONFLICT (key) DO NOTHING;
```

---

## 📋 Quick Diagnostic Checklist

If something is broken, run through this list:

| Check | How to verify |
|-------|---------------|
| Local server running? | Open `http://localhost:8000/` — should load the homepage |
| Correct URL? | URL should start with `http://localhost:8000/` not `file:///` |
| Hard refreshed? | `Ctrl + Shift + R` |
| Admin badge green? | `admin.html` → top bar shows "● Live (Supabase)" |
| Supabase tables created? | [Table Editor](https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/editor) → 10 tables listed |
| Storage bucket public? | [Storage](https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/storage/buckets) → `naba-site` → Public = ON |
| Admin user exists? | [Auth → Users](https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/auth/users) → at least 1 user listed |
| RLS migration run? | Try viewing published content on the live site |
| GitHub deploy succeeded? | GitHub → Actions → latest run = green ✅ |

---

## 🆘 Still Stuck?

**Contact the developer:** Kaabu Technologies  
**NABA admin email:** admin@nabaorg.uk  
**GitHub repo:** https://github.com/Blackmelentan/NABA  
**Supabase project:** https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz

---

*NABA Website v1.0 — Troubleshooting Guide, November 2026*
