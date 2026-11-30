# How To Manage Website Content

**National African & Black Association (NABA)**  
Admin Portal: `https://nabagobal.org/admin.html`

---

## Logging In

1. Go to **https://nabagobal.org/admin.html**
2. Enter your staff email and password (created by the technical administrator in Supabase)
3. The header will show **"● Live (Supabase)"** in green — this means you are connected to the live database

> **Offline fallback:** If the green badge does not appear and shows **"◎ Local Mode"**, you can still log in with `admin@nabaorg.uk` / `naba1234` — but changes will only save to your browser and will NOT go live on the website.

---

## Uploading Photos & Managing Gallery

1. Click the **🖼 Gallery** tab
2. Fill in:
   - **Caption** — describe the photo (e.g., "Community Forum 2026")
   - **Category** — choose what event type it was
   - **Status** — set to `published` to make it live; `draft` to hide it
   - **Photo** — click "Choose File" and pick an image from your computer (JPG or PNG recommended, under 5MB)
3. Click **Add to Gallery**
4. The photo will appear on the [Gallery page](https://nabagobal.org/gallery.html) immediately

**To edit or delete a photo:**
- Scroll down to the existing gallery list
- Click **Edit** next to any item to load its details back into the form
- Make your changes and click **Save changes**
- Or click **Delete** to permanently remove it

---

## Adding & Managing Events

1. Click the **📅 Events** tab
2. Fill in all fields:
   - **Title** — short, clear event name
   - **Date** — start date/time
   - **End Date** — optional
   - **Location** — venue name and address
   - **Category** — e.g. "Community", "Fundraiser", "Workshop"
   - **Description** — full details
   - **Link** — optional URL for tickets or more info
   - **Status** — set to `published` to show on the website
3. Click **Add Event**

Events appear on the [Events page](https://nabagobal.org/events.html) in reverse chronological order.

---

## Adding & Managing News Articles

1. Click the **📰 News** tab
2. Fill in:
   - **Tag** — category label (e.g., "News", "Announcement", "Partnership")
   - **Title** — article headline
   - **Excerpt** — short summary (shown in listing cards)
   - **Body** — full article text
   - **Photo** — optional featured image
   - **Status** — `published` to go live
3. Click **Add Article**

News items appear on the [News page](https://nabagobal.org/news.html).

---

## Adding Members & Businesses to the Directory

1. Click the **👥 Members & Businesses** tab
2. Fill in:
   - **Name** — business or organisation name
   - **Category** — e.g. "Food & Drink", "Healthcare", "Education"
   - **Location** — city or area (e.g., "Glasgow", "Edinburgh")
   - **Phone** — contact phone number
   - **Email** — contact email
   - **Website** — URL if they have one
   - **Description** — short description of the business/organisation
   - **Photo** — business logo or storefront photo (optional)
   - **Status** — `published` to show in directory
3. Click **Add Member/Business**

Directory entries appear on the [Community Directory](https://nabagobal.org/directory.html) and [Black Businesses in Scotland](https://nabagobal.org/cuisine.html) pages.

---

## Managing Youth Hub Opportunities

1. Click the **🎓 Youth Hub** tab
2. Fill in:
   - **Title** — opportunity name
   - **Category** — e.g. "Mentorship", "Scholarship", "Job"
   - **Eligibility** — who can apply
   - **Deadline** — application deadline date
   - **Description** — full details
   - **Link** — URL to apply or learn more
   - **Status** — `published` to show on Youth Hub page
3. Click **Add Opportunity**

---

## Controlling the Top Ribbon (Scrolling Announcement Bar)

The amber scrolling bar at the very top of every page is the **Top Ribbon**. You can update its messages from admin.

1. Click the **📢 Top Ribbon** tab
2. Check/uncheck **"Show top ribbon"** to hide or display it
3. In the **Announcements** text area, type one announcement per line:
   ```
   Youth Hub is now live · Mentorship applications open
   Edinburgh to Lagos Road Trip · 6 Nov 2027
   70+ Community Businesses Listed
   ```
4. See the **Preview** section to check how it will look
5. Click **Save & Publish**
6. The announcement bar on the website will update within seconds

> **Tip:** Keep each announcement short — under 80 characters works best on small screens.

---

## Viewing & Managing Inbox Submissions

The **Inbox** tab group has 4 inboxes:

| Tab | What appears here |
|-----|-------------------|
| 🙋 Volunteers | Completed volunteer sign-up forms from [youth-hub.html](https://nabagobal.org/youth-hub.html) |
| 🤝 Partners | Partnership enquiries from [contact.html](https://nabagobal.org/contact.html) |
| ✉️ Messages | General contact messages |
| 📧 Newsletter | Email addresses signed up for the newsletter |

**Actions you can take:**
- **Mark reviewed** — flag a submission you have read
- **Approve** — approve a volunteer application
- **Delete** — permanently remove a submission

**Export newsletter subscribers to CSV:**
- In the 📧 Newsletter tab, click **Export CSV**
- Open the downloaded file in Excel or Google Sheets

---

## Tips & Best Practices

- Always set **Status = "published"** for content to appear on the website. Drafts are invisible to visitors.
- Photos should be under **5MB** and in JPG or PNG format.
- If a change doesn't appear immediately, try a **hard refresh** in your browser (Ctrl+Shift+R on Windows, Cmd+Shift+R on Mac).
- Never share your admin login with anyone who doesn't need it. Create separate accounts for each staff member in Supabase.

---

*Last updated: November 2026 — NABA Website v1.0*
