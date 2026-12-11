# Handover: Alerts, Getting ready, email and the Front Desk plan

Written 3 December 2026 by the chat that built these, so the chat that owns Zuri
(Daraja · tester pack, https://claude.ai/code/session_01EPPiddho9jmdtB6N6bkQbf)
knows what exists, where it is, and what is still waiting. That chat:
https://claude.ai/code/session_011TaZnJV1za28b2xPtVyUoM

All of the work below is merged. Nothing is open on GitHub.

## Still waiting (the only open item)

The two Alerts database files have **not** been run on any real database. This chat
couldn't run them: no session holds the database password or a Supabase admin key,
and the app's publishable key can't change tables.

1. On **zuri-test** (`wlawjwowdmneatdffpsy`): run `supabase/28_alerts.sql`, then
   `supabase/29_alerts_email.sql`, in the Supabase SQL Editor. Both are safe to run twice.
2. Check: `select alerts_version();` returns **2**.
3. Later, the same two files on the **training** copy (`dlpdjdswzfpmqymdswsg`) whenever
   Alerts is wanted there.

Until they are run, the Alerts page says which file is missing and nothing else
changes. Practice mode works without them.

Environments, as checked on 8 November: Jerry's **Default** environment refuses the
Supabase hosts. His **Daraja and Zuri** environment allows both Supabase hosts but
holds no secrets.

## What was built (all in `preview/`)

### 📣 Alerts: zuri-system #7, v2.39 (merged 22 Oct)
- One message to many customers, by **area** or by **cabinet/tower** (an OLT reaches
  everyone behind it). Ready-made messages: OUT, FIX, MAINT, POWER, SLOW, NOTICE,
  UPGRADE, RENEW. RENEW is off, because Billnasi already texts customers 3 days before
  their package ends.
- The office writes an alert; a **partner approves** it. The database enforces this:
  only drafts can be inserted, only an admin approves, and the words and people can't
  change after approval. FIX goes to exactly the people who got the OUT.
- **Free by default:** WhatsApp broadcast groups by language (256 per group), a
  contacts file per group, and one-by-one texts for groups of 30 or fewer.
- **Bulk SMS** is an add-on a partner switches on in Alerts → Settings → Plan &
  add-ons. Automatic sending is shown as "coming" (Daraja server).
- **Customer page:** 📣 Messages (cabinet, language, yes/no to service, reminders and
  offers; offers need a how-and-when note). **Job page:** 📣 Wired to (field techs set
  the cabinet only).
- **Quiet hours** default to 19:00–07:00 for offers (Kenyan rules reportedly allow
  promotional SMS only 7am–7pm).
- Files: `js/alerts.js`, `js/lessons_alerts.js`, `guides/alerts.html`,
  `supabase/28_alerts.sql`.

### 🚀 Getting ready: zuri-system #10, v2.48 (merged 22 Oct)
- The go-live list for **Dickson and Kelvin**: 57 steps in 10 parts. The aim is about
  10 weeks; 12–14 is fine.
- The parts: agree the plan · files & passwords (Google Drive *or* Microsoft 365) ·
  WhatsApp groups and broadcast lists · write down what is true · the money starting
  point · clean the customers from Billnasi and the second billing website · a
  **fresh, empty live database** · train the team · go live one area at a time ·
  after.
- **In the app:** Me → 🚀 Getting ready, and a card on Home and HQ. One step at a time
  per person, with Done (and a note), Later, I'm stuck and Put it in Tasks. Ticks are
  shared in `settings` → `golive`; copy that one row across when the live database is
  rebuilt (step 7.2).
- **Roles:** Dickson and Kelvin are **partners**. Jerry said so on 22 Oct: set them as
  Admin (partner) in the real system (step 7.8). In Practice they stay office staff on
  purpose, because the videos use them to show the technical and finance screens.
- **Shareable page:** https://claude.ai/artifact/4L7bUVwAajdghQ82dVXSd8 (private;
  Jerry shares it). Silent video: `preview/videos/golive/getting-ready-all.mp4`.
- Files: `js/golive_data.js` (the one list), `js/golive.js`, `js/lessons_golive.js`,
  `guides/golive.html`.

### ✉️ Alerts by email: zuri-system #17, v2.56 (merged 27 Oct)
- Free: BCC batches (50 per batch) for the office's own Gmail or Outlook, only to
  customers who said **yes to emails** (customer page → 📣 Messages → ✉️ Emails too,
  with a how-and-when note). Each email ends with "reply STOP".
- Needs `supabase/29_alerts_email.sql` (adds `ok_email`, `sent_how = 'email'`, email
  in `v_alert_audience`, `alerts_version() = 2`).
- A paid email add-on (a provider such as Brevo, Mailchimp or Amazon SES) is **not**
  built. Most customer records probably have no email yet; go-live step 10.2 says to
  collect them.

### 🔊 Voice for the email video: zuri-system #18, v2.57 (merged 28 Oct)
- The 8 new lines were recorded the same way as the other clips: SVOX Pico
  (`pico2wave -l en-US`), `<speed level="86">`, file = first 12 hex of the MD5 of the
  caption text, 0.15 s of silence padded at the end, AAC 22,050 Hz mono at 32 kbps,
  seconds measured from the raw WAV. Re-recording an old line this way gives an
  identical clip.

## Tests

- Testers' List scripts: `admin.json` sessions **agl** (Getting ready) and **aal**
  (Alerts, including email); `callcenter.json` session **cal**; `field.json` session
  **fal**. Checklist items `c-alert`, `c-email`, `p-alert`, `p-golive`.
- All of them passed in Practice when merged.

## Elsewhere

- **daraja-apps** `business-manager/FRONT-DESK-PLAN.md` (#17 and #50, merged): the
  Front Desk / Alerts plan. Zuri steps Z1, Z2 and the free part of Z6 are built; Z3
  (server sending), Z4 (the manager proposes OUT/FIX), Z5 (Front Desk answers
  customers) and the Z6 paid add-on are not.
- **Before real customers:** a Swahili speaker reads every Kiswahili message, and a
  Kenyan lawyer checks the consent wording and the 7am–7pm rule (Data Protection Act
  2019).

## Added 10–11 December

### 💼 Sales: zuri-system #67, v2.79
- First contact → site visit → price → installer booked → installed → switched on as a customer.
- No new database file:
  - a contact is a customer with status `lead`, with the sales details in `custom.sales`
  - the site visit is a `survey` job, and the visit form is saved as a job note
  - the installation is an `install` job
- Each hand-over makes a task for the next person and offers a message for the team group.
- Files: `js/sales.js`, `js/lessons_sales.js`, and five videos under Learn → 💼 Sales.
- Tested in Practice only.

### 🔊 Video sound on iPhones: v2.80 and v2.81
- **v2.80:** the sound button is kept in memory, so it can be switched back on when the phone can't save.
- **v2.81:** "Tap to start" now appears whenever the page hasn't been tapped, and a refused clip asks for one tap
  ("Tap to hear the voice") instead of falling back to the phone's choppy voice.
- Not tested on an iPhone.
