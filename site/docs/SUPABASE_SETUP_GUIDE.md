# Supabase Configuration — Step-by-Step Guide

**NABA Website | Supabase Project: `qaxozohjsbezanbazrhz` (EU-West-1 / Ireland)**  
Dashboard: `https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz`

---

## Overview

The NABA website uses Supabase as its content management database. This guide walks you through the complete setup from scratch, or how to verify the existing project is correctly configured.

---

## Step 1: Access the Supabase Dashboard

1. Go to: https://supabase.com/dashboard
2. Sign in with the NABA Supabase account credentials
3. Select the project: **NABA WEBSITE** (`qaxozohjsbezanbazrhz`)

---

## Step 2: Create the Database Schema

The database has 10 tables. To create them all at once:

1. In the left sidebar, click **SQL Editor**
2. Click **+ New query**
3. Open the file [`supabase/schema.sql`](../supabase/schema.sql) from the repository
4. Copy the entire contents and paste into the SQL Editor
5. Click **Run** (or press Ctrl+Enter)

This creates:

| Table | Purpose |
|-------|---------|
| `events` | Community events shown on events.html |
| `news` | News articles shown on news.html |
| `gallery` | Gallery photos shown on gallery.html |
| `members` | Directory entries on directory.html and cuisine.html |
| `youth_hub_entries` | Opportunities on youth-hub.html |
| `volunteer_applications` | Volunteer form submissions |
| `partner_enquiries` | Partnership enquiry form submissions |
| `contact_messages` | General contact form submissions |
| `newsletter_signups` | Email newsletter subscriptions |
| `site_settings` | Top Ribbon / ticker configuration |

---

## Step 3: Apply Security Policies (Row Level Security)

After creating the schema, apply the RLS (Row Level Security) policies:

1. In the SQL Editor, click **+ New query**
2. Open [`supabase/migrations/20261129150000_secure_cms_rls.sql`](../supabase/migrations/20261129150000_secure_cms_rls.sql)
3. Paste and **Run**
4. Repeat with `20261130000000_site_settings_ticker.sql`, `20261208110000_staff_role_permissions.sql`, and `20261208143000_event_video_media.sql`.

This ensures:
- Public visitors can only **read** items with `status = 'published'`
- Public form submissions can be **inserted** but not read publicly
- Staff access is assigned by role; unassigned accounts cannot access content or submissions

---

## Step 4: Create the Storage Bucket for Photos

1. In the left sidebar, click **Storage**
2. Click **New bucket**
3. Name: `naba-site`
4. Toggle **Public bucket = ON**
5. Click **Create bucket**

This bucket stores all uploaded photos from the admin portal (gallery, news, member logos).
Event videos in MP4, WebM, or Ogg format are also stored here.

---

## Step 5: Invite Staff and Assign Roles

1. In the left sidebar, click **Authentication**
2. Click **Users** → **Add user** → **Create new user**
3. Fill in:
   - **Email:** the staff member's NABA email
   - **Password:** a unique strong password
   - Check **Auto Confirm User** ✓
4. Click **Create user**
5. Disable public sign-ups in **Authentication → Settings**. Staff accounts must be invited.
6. Copy the new user’s UUID from **Authentication → Users** and assign the initial owner in SQL Editor:

   ```sql
   insert into public.staff_roles (user_id, role)
   values ('REPLACE_WITH_AUTH_USER_UUID', 'owner');
   ```

7. After the first owner is assigned, use the dashboard's owner-only **Staff access** tab to assign, change, or remove roles for existing Auth user UUIDs. The dashboard does not create accounts. No public sign-up or automatic role assignment is enabled.

| Role | Access |
|---|---|
| `owner` | Manage content, settings, and staff roles; read/manage submissions |
| `editor` | Manage content, settings, and submissions |
| `moderator` | Read submissions only |
| `viewer` | Read published content only |

---

## Step 6: Verify the API Key

The website uses the **publishable/anon key** to connect to Supabase. This is safe to include in public code (Row Level Security protects the data).

To verify or find the key:
1. In Supabase Dashboard → **Project Settings** → **API**
2. Copy the **Project URL** and **anon (public) key**
3. These should match what's in [`js/supabase-config.js`](../js/supabase-config.js):
   - `PROJECT_REF = 'qaxozohjsbezanbazrhz'`
   - `SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_...'`

> ⚠️ **Never** copy the `service_role` secret key into the frontend code. Only use the `anon` / publishable key.

---

## Step 7: Verify Everything Is Working

After completing setup:

1. Open `https://nabagobal.org/admin.html`
2. Log in with an invited account that has an assigned staff role
3. Confirm the dashboard shows the account email and its role
4. If testing a content change, use a draft record and remove it after verification

If sign-in succeeds but the dashboard does not open, verify the role row in `public.staff_roles` and confirm all four migrations have been applied. The site does not provide a local/demo admin login.

---

## Useful Supabase URLs

| Resource | URL |
|----------|-----|
| SQL Editor | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/sql |
| Table Editor | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/editor |
| Authentication / Users | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/auth/users |
| Storage | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/storage/buckets |
| API Keys | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/settings/api |
| Logs | https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/logs/explorer |

---

## Common Issues

| Problem | Solution |
|---------|----------|
| Staff can sign in but cannot open the dashboard | Missing role row or staff-role migration |
| Photos don't upload | Storage bucket `naba-site` is not public, or user lacks `owner`/`editor` role |
| Inbox is unavailable | Apply `20261208110000_staff_role_permissions.sql` and verify the user's role |
| Top Ribbon doesn't update from admin | `site_settings` table missing — run `20261130000000_site_settings_ticker.sql` |
| "Invalid login credentials" error | User not created in Supabase Auth → Users, or wrong password |

---

*NABA Website v1.0 — Supabase Project `qaxozohjsbezanbazrhz`*
