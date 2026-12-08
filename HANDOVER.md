# NABA Website — Handover & Architecture Guide

**Site:** National African & Black Association (NABA) — Static Web Platform  
**Live URL:** `https://blackmelentan.github.io/NABA/` (`nabagobal.org`)  
**Repository:** `https://github.com/Blackmelentan/NABA`  
**Last Updated:** 30 November 2026

---

## 1. Architecture Overview (Static, Zero Build Step)

- **Frontend:** Plain HTML5, CSS3 (`css/styles.css`), ES6+ Vanilla JavaScript (`js/*.js`).
- **Dual-Root Mirror:** Root `/` deploys to GitHub Pages; `site/` deploys to Netlify/Vercel. Always sync shared edits between `/` and `site/` before committing.
- **Single Source of Truth Config:** [`site-config.json`](site-config.json) holds NABA's offices, contact details, legal/OSCR/ICO fields, safeguarding lead fields, Road Trip status note, map tile provider, confirmed milestones, and approved partners.
- **Data Files:**
  - [`assets/events.json`](assets/events.json) (mirrored in `assets/events_data.json`): Canonical events list with `startDate`, `endDate`, `venue`, `city`, `organiser`, `link`, `image`, `status` (`upcoming` / `past`), `partnerEvent`.
  - [`assets/community_data.json`](assets/community_data.json): Verified community organisations and businesses across Scotland (all 67 entries have unique real images in `assets/media/`).
- **Interactive Modules:**
  - [`js/layout.js`](js/layout.js): Shared header, 6-group navigation, pausable announcement bar, skip link, accessibility toolbar (`A-`, `A+`, high contrast), sticky mobile bottom bar (`Find Help`, `Call NABA`, `Events`), and unified footer.
  - [`js/finder.js`](js/finder.js): **"Find Help in 60 Seconds"** 4-tap guided finder (Need → Area → Language → Urgency) with immediate 999/101/111 + safeguarding routing for urgent needs and Call / WhatsApp / Directions links for standard needs. Logs anonymous aggregate counts locally only.
  - [`map.html`](map.html): Interactive **Leaflet (`1.9.4`) + MarkerCluster (`1.5.3`)** map with Offices, Directory, Events, and London Embassies layers, opt-in "Near Me" browser-only geolocation, and a keyboard/screen-reader accessible synced list.
  - [`js/living-tree.js`](js/living-tree.js) on [`impact.html`](impact.html): Procedural seeded SVG Living Tree driven strictly by `assets/events.json`, `assets/community_data.json`, and `site-config.json` (no zero counters, no device-local fake accounts, no carbon-offset claims), with Work Area / City filters, Timeline slider, and List view toggle.

---

## 2. OpenStreetMap Tile Usage Policy

By default, `map.html` uses OpenStreetMap standard tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) with `&copy; OpenStreetMap contributors` attribution.  
Per the [OSM Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/), OSM's public tile servers are for moderate traffic and development/community use. Before high traffic or heavy commercial scaling, update `mapProvider.url` and `mapProvider.key` in `site-config.json` to a dedicated free-tier tile provider (such as MapTiler, Stadia Maps, or Thunderforest).

---

## 3. Geocoding Tool (`/tools/geocode.py`)

New street-level addresses added to `assets/community_data.json` or `assets/events.json` can be geocoded at build/update time using:

```bash
python tools/geocode.py
```

It queries Nominatim at 1 request/second with a proper `User-Agent`, caches `lat`/`lng` back into the JSON files, and skips city-only or private home addresses.

---

## 4. Needs From NABA (Owner Decisions Checklist)

Every item below is left blank or marked in `site-config.json` so no unverified claim is published:

1. **Legal Status & OSCR Number:** Confirm whether NABA is a registered SCIO in Scotland (and supply the OSCR charity number) or a Scottish non-profit / company limited by guarantee.
2. **ICO Registration Number:** Supply ICO data protection registration number for `site-config.json` (`legal.icoNumber`) and `privacy.html`.
3. **Designated Safeguarding Lead:** Confirm the named lead (`safeguarding.leadName`, email, phone) with written consent to publish.
4. **Partner Strip Written Permissions:** Confirm written logo/name permission from Glasgow City Council, Dundee City Council, GAMSCA, and SCVO.
5. **Legacy of Sheku Bayoh Page:** Confirm family approval for the photo and wording, and verify the latest Scottish Public Inquiry stage link.
6. **News & Sensitive Posts Review:** Legal/sensitivity sign-off on specific articles (e.g. Dr Fortune Gomo post).
7. **WhatsApp Dedicated Number:** Confirm if `07990 753498` should remain the WhatsApp handoff number in `site-config.json`.
8. **Live Supabase Setup:** Run `supabase/schema.sql` + migrations, create the `naba-site` public bucket, and create staff user(s) in Supabase Auth (see `docs/SUPABASE_SETUP_GUIDE.md`).
9. **Road Trip Expedition Plan:** Confirm exact route, costs, insurance, and visas before removing the `"to be confirmed"` notice.
10. **8 Aug 2025 Partner Events:** Confirm exact dates/details with third-party organisers (Afrique Summer Trade Fair, Africans in the Park, etc.) or remove any cancelled listings.

---

## 5. Changelog Summary (Fixed / Rewritten / Added)

### Fixed
- **Events (`events.html`, `activities.html`, `assets/events.json`):** Fixed `events.html` hiding all past events; added All / Upcoming / Past tabs, search, and location filter; fixed `activities.html` `"Loading past events…"` stall; fixed typo `"for it Edinburgh"` → `"for its Edinburgh"`; fixed `Own the Topic` phone (`079907534980` → `07990 753498`) and dates (`Own the Topic` 31 Oct 2026, `Meet & Greet` 18 Sept 2026); fixed Road Trip office (`Summit House` → `Gyleview House, Edinburgh`) and added TBC note; removed `test` entry and expired 26 Mar 2026 survey; matched unique photos to events.
- **Embassies (`embassy.html`):** Fixed 8+ `tel:` href mismatches so every link matches its displayed number; replaced emoji flags with crisp `flagcdn.com` flags with fallback; removed `"Note: Connected to the Sheku Bayoh legacy"` from Sierra Leone; added London missions notice and `"Last verified: 30 Nov 2026"`.
- **Useful Contacts & Safeguarding (`useful-information.html`, `safeguarding.html`):** Replaced `0800 111 4191` with NHS 24 `111`, Breathing Space `0800 83 85 87`, Police `101`, Victim Support Scotland `0800 160 1985`, and NSPCC `0808 800 5000`; added out-of-hours child protection route; clarified ethnicity categories as NABA's proposed categories.
- **Youth Hub (`youth-hub.html`):** Updated `"Launching 2026"` → `"Now Live"`; replaced `"DBS-checked"` → `"PVG-checked (Disclosure Scotland)"`; added under-16 parent/guardian consent check; removed public funder-exploring cards.
- **Gallery (`gallery.html`):** Fixed `"No photos yet"` empty message displaying below existing photos.
- **Admin & Footers (`admin.html`, all `*.html`, `js/layout.js`):** Removed unverified email-only and local-demo login paths; staff access now requires an invited Supabase account with an assigned role; removed `"Staff Login"` from public footers; removed unverified `"SCIO Registered Charity"` claims; removed TikTok tracking parameters.
- **Directory Images (`assets/community_data.json`, `directory.html`):** Matched all 45 imageless community entries to unique photos in `assets/media/` and added `?q=` / `?filter=` URL support.
- **Impact (`impact.html`):** Renamed to `"Our Impact"`, removed carbon-offset disclaimer and `"accounts created on this device"` fake counter.

### Added
- [`site-config.json`](site-config.json) — central owner configuration.
- [`js/finder.js`](js/finder.js) — **"Find Help in 60 Seconds"** 4-tap guided finder + urgent safety route.
- [`map.html`](map.html) — Leaflet + MarkerCluster interactive map with layer toggles, Near Me geolocation, and accessible list.
- [`tools/geocode.py`](tools/geocode.py) — Nominatim geocoder (1 req/sec).
- [`js/living-tree.js`](js/living-tree.js) — procedural seeded SVG Living Tree driven by real JSON data.
- [`sitemap.xml`](sitemap.xml) & [`robots.txt`](robots.txt).
- [`handover/`](handover/README.md) — full owner handover documentation pack.
