# 04 — Data & Privacy Map (UK GDPR)

**Data Controller:** National African & Black Association (NABA)  
**ICO Registration Number:** `[Supply in site-config.json -> legal.icoNumber]`  
**Contact for Data Rights:** `admin@nabaorg.uk`

| Form / Feature | Data Collected | Storage / Processor | Who Sees It | Retention |
|---|---|---|---|---|
| Contact Form (`contact.html`) | Name, email, phone, subject, message | Supabase (`contact_messages`, EU-West-1) | Authenticated NABA staff only | Review every 12 months |
| Volunteer / Careers (`volunteer.html`) | Name, email, phone, interest, availability | Supabase (`volunteer_applications`) | Authenticated NABA staff only | Review every 12 months |
| Partner Enquiry (`contact.html`) | Organisation, contact name, email, message | Supabase (`partner_enquiries`) | Authenticated NABA staff only | Review every 24 months |
| Youth Hub Mentee (`youth-hub.html`) | Name, age, email, phone; **parent/guardian consent & contact if under 16** | Supabase (`volunteer_applications`) | Youth Hub Lead / Safeguarding Lead | Until programme end + 12 months |
| Newsletter | Email address + consent | Supabase (`newsletter_signups`) | Authenticated NABA staff only | Until unsubscribed |
| Guided Finder (`js/finder.js`) | **No personal data.** Anonymous counts only (`category`, `area`, `language`, `month`) | Browser `localStorage` | Local browser / aggregate stats | Rolling 500 entries |
| Near Me (`map.html`) | Browser GPS coordinates | **In-memory browser only** (never sent or stored) | User's own device only | Discarded on page close |

## UK GDPR Rights & Complaints
Individuals may request access, correction, or deletion of their data by emailing `admin@nabaorg.uk`. If dissatisfied, they may complain to the **Information Commissioner's Office (ICO)** at `https://ico.org.uk/make-a-complaint/`.
