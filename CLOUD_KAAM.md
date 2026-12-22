# Work for the cloud session (21 Dec 2026)

The owner says: "CLOUD_KAAM.md padho aur agla kaam karo." Then do the **first task whose state is
`open`** in the table, and only that one. The older tasks (Mala, Meditation, Palm, Compass, Journey,
Family Tithi, Milan) are done; their reports are in `docs/cloud/`.

| No. | Task | Effort | Branch | State |
|---|---|---|---|---|
| 1 | Calendar page: check, repair, report | high | `feature/calendar-audit` | done on the computer, waits for the merge |
| 2 | Kundali page: check, repair, report | high | `cloud/kundali-check` | open |
| 3 | Services sheet and Greetings: check, repair, report | medium | `cloud/services-check` | open |
| 4 | Price proposal for Mala, Meditation, Palm | low | `cloud/price-proposal` | open |
| 5 | Build all prices and ad places at once | high | `cloud/prices` | waits for the owner's decisions |
| 6 | Google Play payment | high | `cloud/play-payment` | waits for task 5 and Android 16 |

When a task is ready, set its state to `ready, PR <number>` on its own branch. If an open pull request for
a task exists already, do not start it again: go on with that branch.

## How to talk to the owner
- Reply in simple Hinglish in Latin letters. The owner is not a programmer and often reads on a phone: short, plain
  words, the question at the very end.
- Name the effort level in every question that asks for a go-ahead, for example "(effort: medium)".
- Say what you did not check. Never write that you saw something on screen when you did not.

## Start of every task
1. Read `TODO.md`, then in `CLAUDE.md` section 4 and only the notes of the page you work on. Do not scan the
   whole repository.
2. `git fetch origin`, branch from `origin/main`. One branch and one draft pull request per task.
3. **Never push to `main` and never merge without the owner's plain yes for that very merge.**
4. Ask before any redesign, new big feature or removal: show a mockup or a short plan first.

## What to do on a page (tasks 1 to 3)
1. **Use every feature like a new user**: every tile, chip, button, sheet, PDF, share card. Phones 360
   and 414 px, one tablet (800 px), "Extra large" text, one dark and one light theme, Odia, Hindi and English;
   at least Odisha, Tamil Nadu, Punjab and West Bengal where the state matters.
2. **Check the data** against a published source and name it. Never bypass a captcha or a page that refuses
   automated reading: take another source.
3. **Repair clear mistakes** and add a test for each one a test can catch: wrong date, time or sum, dead
   button, cut words, missing language, unreadable colour in a light theme, tap target under 44 px, letters under
   0.6875rem, a crash.
4. **Write the report** `docs/cloud/calendar.md` (`kundali.md`, `services.md`) in simple Hinglish: every line of the
   checklist with "theek", "sudhara" or "baaki"; then at most 8 ideas, the most useful first; then a table of all features
   with your suggestion free / one ad / paid, and where an ad may stand and where never.
5. Show the owner the short result and **ask** which ideas and which prices they want. Write the decisions into
   `TODO.md` item 3. Do not build prices yet (task 5).

### 1. Calendar (`#calendar`, start in `OdiaCalendarView.tsx`)
1. Month card: month / week / list, filter chips, page turn (drag, tap, sound), month picker, today, 1950 and 2150.
2. Day card: Tithi, festivals, Parana line; "Full Panchang" opens the same date.
3. Festivals of the year: the right days for each state, opens at the next festival.
4. Ceremony days for every kind: no day in Chaturmas for weddings, the shown Tithi / star / Lagna belong to the good window.
   **Known fault to look at:** the wording after midnight in `findAuspiciousLagnaWindow`
   (`src/core/panjika/odia_calendar_engine.ts`): the day it names must be the civil day of the time shown.
5. Finder for my Rashi, muhurta certificate (PDF, save, send).
6. Eclipses: time, percent and visibility at the saved place.
7. Puja guide, Srimandir (Odisha only), Family Tithi and Ghata Chakra links open the right place.
8. Print calendar: 4 steps, all designs, month and 12 months, shop calendars, nothing cut in three languages. Its prices are decided:
   ₹20 (5 home), ₹99 (5 shop).
9. Open questions for the owner, do not change them yourself: the calculated day or the day the state keeps (Pongal,
   Rama Navami in Odisha); holidays of other religions.

### 2. Kundali (`#jataka`, start in `KundaliRenderer.tsx` and `JatakaPhoneHome.tsx`)
1. New user: welcome card, sample, birth form; nothing is drawn before date, time and place are picked; unknown time.
2. Birth place (village level, abroad), time zone, old Mumbai / Kolkata clocks.
3. All 6 options and 22 tools: each opens, previous / next, the live fact on the card equals the tool.
4. Numbers: at least 5 charts against an independent source (planets, Lagna, Dasha dates, Ashtakavarga, Shadbala).
   `swissLahiriCharts.test.ts` already covers positions; look hardest at what it does not cover.
5. Every reading in the Phal Granth has a source or is called tradition; none about length of life or illness as a fact.
6. Doshas and remedies: the rule and its cancellation are said; nothing that frightens people into paying.
7. The three PDFs (short, year, full), in three languages, long names; WhatsApp card; saved people.
8. 3D chart: turns, readable labels, a message when WebGL is missing.
9. To build after the owner's yes: the own page of Acharya Studio (`AcharyaCardPage.tsx`) at the end of the Kundali PDF, and
   the Acharya details in the Drive backup.

### 3. Services (`SevaMenu.tsx`) and Greetings (`StatusStudio.tsx`)
1. Every tile opens exactly what it names; search finds each tile in three languages by everyday words.
2. Greetings: each occasion, design, opening, music, photo size; photo and video save and send; the day on the picture is right.
3. The old wedding invite inside Greetings: ask the owner once whether to remove it (the new one is `VivahInviteStudio`).
4. Small Planner leftovers, same branch: category tags are too pale in light themes (`.dj-tag-*`); the Planner's speech button should
   use `AndroidVoiceBridge` in the Android app (`voiceTask.ts`, as `voiceNameCapture.ts` does).

### 4. Price proposal for Mala, Meditation, Palm
Only a proposal, no code: read the feature tables in `docs/cloud/mala.md`, `meditation.md`, `palm.md`, propose free / ad / paid and
prices like the other pages (short terms, small amounts) and the ad places. No ad during japa, meditation or a palm scan. Ask the
owner, then write the decisions into `TODO.md` item 3.

### 5. All prices and ad places at once
Start only when Calendar, Kundali, Services, Mala, Meditation and Palm are decided in `TODO.md`. Then settle the PRO price with the
owner (the last price of all). One central list in `src/core/commerce/plans.ts`; screens read every amount from there. Keep
`APP_ALL_FREE` and `ADS_OFF` on until the owner says otherwise. Who buys something sees first what it does and does not include.

### 6. Google Play payment
Needs the branch `feature/android-16` (Android 16, Play Billing 9) in `main`; that branch waits for a test on the owner's phone and
their yes. Then: buying, restoring, a purchase that is still pending, an ended pass. Nothing is given before Play confirms it.

## What only the owner's PC and phone can do (do not start these)
Android build and phone tests, Play Console, the closed test with 12 people for 14 days, the Drive backup test, the crash report
test, the keystore copy.

## Rules that always hold
- No made-up data, no "100% / authentic / certified", no healing or Hz claims. Notes about the app live only in Settings → About.
- Every text in Odia, Hindi and English; no emoji newer than Unicode 13. State data stays in its own state.
- No blur filter or `backdrop-blur` under moving parts (it blanked a real phone); heavy pictures go in `dj-gloss-still` cards.
- Keep every feature and all 3D. One home per feature: link to it, never build it twice.
- Never put passwords, keystores, `key.properties`, `google-services.json` or `.claude/` in git. Do not commit what
  `setup_android.cjs` writes into `android/`.
- Before a pull request is ready: `npx tsc --noEmit`, `npx vitest run`, `npm run build`. Say plainly if something fails.
- Add a short note about the page to `CLAUDE.md` at the end of the task.
- Two sessions may work at once: if the owner says the local session is on a page, leave that page alone.
