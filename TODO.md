# DivyaJyoti — what is left (for a local Claude Code session)

Read this first, then `CLAUDE.md` (the full handoff: how every page is built, rules, tests).
State on 19 Dec 2026: all work so far (PRs #7–#36) is merged into `main`. The owner checked the
Android build on his phone (RMX2001): it builds, installs and runs.

## Rules the owner set (always)
- Merge to `main` only when the owner says so. Work on a feature branch, open a draft PR.
- Redesigns and big new features: show mockups / a written plan first, build only after his yes.
- No made-up data anywhere: no sample charts, no invented verses or times, no "100% / authentic /
  certified" claims. Name the source of every reading; disclaimers live in Settings → About.
- No payment logic until prices are decided (the app is all free and ads are off for now:
  `src/core/commerce/freeForNow.ts`).
- Every user-facing text in Odia, Hindi and English; state data stays in its own state.
- Never put passwords, keystores, `key.properties` or `google-services.json` in git (they are in
  `.gitignore`).
- Before finishing: `npx tsc --noEmit`, `npx vitest run`, `npm run build`, `node setup_android.cjs`.

## Owner's own steps (outside the code)
1. Play Console: the owner has no account yet and has never published an app (20 Dec 2026), so a new
   personal account falls under the 12 testers / 14 days rule. Open the account (one-time fee and
   identity check by Google), then create the app with package `in.divyajyoti.panchang`.
2. After the first upload, copy the Play app-signing SHA-1 and add it as a third Android OAuth
   client in Google Cloud (release and debug clients already exist).
3. Google Cloud OAuth consent screen: move it from Testing to In production before launch
   (scope is `drive.file` only).
4. Firebase Crashlytics: press "Enable Crashlytics" in the Firebase console if it asks, then
   check that the first test crash arrives.
5. Keep a safe copy of the upload keystore and its passwords outside the PC. If it is lost, app
   updates on Play become very hard.
6. Play declaration forms: exact alarms and full-screen alarm (Planner alarm), camera (Palm),
   data safety form (match `public/privacy-policy.html`).

## Cloud session
**Since 23 Dec 2026 the cloud session does the deep audit of the whole app (step 6 below, everything that needs no phone), one part at a time,
following the task table in `CLOUD_KAAM.md`.** Done before that: Milan with the wedding card and Planner are in `main` (21 Dec 2026).
Android 16 (API 36, Billing 9) is in `main` since 22 Dec 2026.
The new Panchang first screen "Jeevant Aakash" is in `main` (22 Dec 2026).
**Owner, 22 Dec 2026: only Panchang and Calendar are final.** Kundali, Milan, Planner, Mala, Dhyan, Palm, Services and
Settings, with every tool in them, get a design of the same level: open each tool, show design pictures, wait for the pick, build.
Before launch: find the source and licence of the 22 state photos in `public/textures/shrines` that name none (3D temple), or replace them. The same for the hand photos of the 3D hand (`palm_front_real.jpg`, `hand_back_real.jpg`): no source is written anywhere.

**Settings: new look built on `feature/settings-sky` (23 Dec 2026, owner's pick "1+3").** All faults of the check are put right (old dark windows, untrue words
about sign-in and cloud sync, the second Acharya form, hidden sources, Odisha's tradition without a city). Not tried on a real phone yet: the six bells in a real
notification, dragging the Sun with a finger, the photo from the phone's gallery. The purchase window (`PaidAccountCaptureModal`) keeps its old look (hidden while the app is free, redone with the purchase path).
**True words, privacy page, deleting data: done on `feature/true-words` (23 Dec 2026).** The untrue words of the price list are gone, a built app opens nothing without a payment, and
`/privacy-policy.html#delete` is the link for Play's data deletion question (no account in the app, so no separate page is asked for). `home/SevaMandala.tsx` is used by no page and still has old words.
**Milan faults of the cloud report** (lost wedding days, sample couple's city, time box on wide screens): fixed on `feature/milan-fixes`, 23 Dec 2026. Still open from it: the welcome abroad mixes the phone's clock with the Indian sky.
**Planner: all three looks built on `feature/planner-ghadi` (23 Dec 2026, owner: "tino rakho"): Rajsi Ghadi, Samay ki Nadi, Kamal Sarovar.** In `main`. Not tried on a real phone yet.
**Palm: all three looks built on `feature/palm-looks` (23 Dec 2026, owner: "Teeno banao"): Hast Dweep, Graha Hast, Samudrik Pothi**, with a new 3-page PDF and card and all eight faults of the old page put right. Not tried on a real phone yet: smoothness and heat of the island, the scan with the real camera, dragging the hand.
**Right after Palm (owner, 23 Dec 2026), in this order:**
1. **Every sound of the app, one by one:** in `main` since 23 Dec 2026. All were measured, weak ones made anew. Open: the owner's own ears (list of sounds to change), a real phone speaker, the six bells and the daily Rashifal in a real notification.
2. **Greetings (शुभ संदेश) without weddings:** in `main` since 23 Dec 2026. The wedding card and video stay on the Milan page, the Calendar's wedding days and their own Services tile.
3. **List of every feature with its plan: written, `docs/plans-list.md` (23 Dec 2026).** 78 features in 11 groups, checked in the code and on screen with prices and ads switched on. **All plans are decided (owner, 23 Dec 2026: "Haan, sab sujhav")**; that file is the one place to build from. PRO ₹149 / ₹349 / ₹599 / ₹999 for 1 / 3 / 6 / 12 months, no lifetime plan; Mala, Dhyan and Palm free, their PDFs by ad; old Acharya plans and small packs go. Prices are built all at once, after the Services page. Seen on the way: 16 of the 22 Kundali tools are still locked in the code although they are decided free; the wedding card and video have no lock at all, theirs has to be built.
4. **Services page: built as "Divya Nagari" (the owner picked it, 23 Dec 2026)** on `feature/services-nagari`; merge on his yes. Not seen on a real phone yet. The order after it is just below.

**Order until the launch (after the Services page is in `main`; owner's wishes of 23 Dec 2026):**
1. **Check every PDF of Kundali (short, year, full, Maha Granth) and of Milan (one page, book, love report)**, page by page: what is on it, is it right, is anything missing, said twice or not needed, does the page count in the app agree. Mend what is wrong. (high) **Done, in `main` (23 Dec 2026); saving the PDF on a real phone not tried.**
2. **Then decide with the owner what is free and what is locked on Kundali and Milan.** His question: when the screen shows everything free, why would anybody buy the PDF? He leans to a lock on some tools (ad or pass). The prices themselves stand (`docs/plans-list.md`); only the "Free" of the Kundali and Milan tools is open again. Give one suggestion a tool, change nothing before his yes. (low) **Decided and built, in `main` (23 Dec 2026): `docs/free-ya-lock.md`. The locks sleep while `APP_ALL_FREE` is on. The five Kundali book prices are in the code too; the family pack, all passes and the pandit prices come with step 4.**
3. **Small improvements of the Jap Mala page** (list below). (medium) **Built on `feature/mala-small` (23 Dec 2026).**
4. **All prices, ads and the Google Play purchase path at once**, from `docs/plans-list.md`. (high) **Built on `feature/prices`, 23 Dec 2026; merge on the owner's yes.** Prices and ads sleep
   until `APP_ALL_FREE` and `ADS_OFF` in `core/commerce/freeForNow.ts` are set to false. Before that: every item of `getAllBillingPlans()` must be made in the Play Console as a **one-time product**
   with the id `dj_<sku>` and its price (names in `plans.ts` and `passPlans.ts`), an AdMob account for real strips (now a strip shows only the app's own PRO line), a test purchase with a
   licence tester on a phone, dollar prices (not decided). Never tried with real Google Play: only the Java was compiled and the web side tested.
   **26 Dec 2026:** newest `main` merged in; every lock, ad window, price list and test purchase of Kundali, Milan, wedding card, print calendar, Greetings, Planner dials,
   good days and the Panchang book opened in a browser (390 px) with prices on. Mended: UPI paid late or without an answer, one purchase given twice, the back button behind the
   ad window, a seen ad lost on closing, an ad dial that stayed for ever, the year book of the coming year opening at this year, words on refunds and on deleting data.
   **When `cloud/phone-speed` (PR 59) is merged:** `src/App.tsx` conflicts. Keep its two `SoundPageHost` blocks and drop its `<SmartBannerAd activeTab=…>`: ad strips stand only where `adPlaces.ts` says.
5. **Weak and old phones: only the open page runs, everything else rests.** (high)
   - Phones: first everything on the owner's Realme 6 (Android 11), then what is left on the Android 16 phone. The app installs from Android 7 on (`minSdk 24`), but the pages need a fairly new Android System WebView (`:has()` in index.css needs 105): find out what an old one shows, and tell its user plainly to update it.
   - Today only the open page is mounted (`App.tsx`), and most 3D scenes stop off screen. To check: does a page go on drawing under a full-screen window opened over it, is every WebGL scene freed on leaving, how long the start takes (the main file is 3.8 MB), memory and heat after opening all pages one after the other.
   - What closing a page may lose: an unfinished mala, a running meditation or focus timer, music, an entered form. List each and keep it, before anything more is switched off.
6. (Kundali part done on `feature/audit-kundali`, 23 Dec 2026, report `docs/cloud/audit-kundali.md`.) **Full check of the whole app before publishing**, as an app developer would: every page, tool, datum, language, PDF, sound, alarm, backup; mend all faults. When to publish is decided only after it. (highest effort) **Given to the cloud session on 23 Dec 2026 in nine parts (`CLOUD_KAAM.md`). After step 4 the paid paths are checked once more, and the phone checks stay with the local session.**
7. **Closed test with 12 testers for 14 days, then the launch.** Needs the owner's Play Console account and the testers.

Where: steps 1 to 6 run in the local session (phones are connected to this PC). If the local session is stuck, a step that needs no phone (1, 3, 4) can go to the cloud session, one step at a time, never the same files in both.

**Sources (owner, 23 Dec 2026):** the owner wants the app to say that its data comes from old books and not from AI. `DataNote` (Settings → About, and Sources) says what is true today: no AI makes answers, the numbers are worked out, a book is named where one was used. The stronger sentence "every reading is from an old book" is allowed only after Phal Granth and Jeevan saar have a source for each sentence or are taken out. The same words go into the Play listing.

**Dhyan: all three looks (Pran Yogi, Him Sarovar, Shvaas Rangoli) are in `main` (23 Dec 2026).** Not tried on a real phone yet: smoothness and heat of Him Sarovar in a long sitting, vibration, the sounds by ear, the screen staying on.
**Mala left over (cloud report, 23 Dec 2026):** three looks are in `main`. Not tried on a real phone: smoothness and heat in a long sitting (Tapovan is the heaviest), eyes-closed japa, vibration and sound. Mended 23 Dec 2026: an unfinished mala goes on at its bead; the Odia word under the count is "ଜପ" beside every mala; no Space key on phones. Open: ads are not built.

## Order of work (owner's yes, 20 Dec 2026)

**LOCATION: checked deeply and merged (22 Dec 2026).** Second round on `feature/town-points` (built on `feature/support-on`, the owner's UPI ID): Raghunathpur and 1,165 other head offices stand in their own town; checked on the owner's phone (GPS, support card, back, alarm with the screen off) and merged on their yes, 22 Dec 2026, together with Android 16. PIN points, districts, search, GPS names, first launch,
travel notice, birth place in Kundali and Milan, births abroad. Still to do: GPS on a real phone, outdoors and in a village (owner). About 8,000 post offices have no point of their own in any
free source: they stand at the middle of the neighbouring PINs or of the district and the list says so.
Kundali design: "Janm ka Aakash" is built on `feature/kundali-design`, "Ratna Mandal" (page, 22 tools, PDF cover) on `feature/kundali-ratna`, "Chitrit Patrika" on `feature/kundali-patrika` (holds all three looks). Not merged yet.
The big honest Kundali book is built on `feature/kundali-maha-granth` (22 Dec 2026, 38 pages, every reading with chapter, verse and page; Shadbala corrected after a printed example). **Price: Rs 199 (owner, 22 Dec 2026); not built, payment comes after all prices are decided.** Shubh Sandesh was put in order after it (branch `feature/shubh-sandesh-order`, 22 Dec 2026). Then Location (done). Next: page designs, Kundali Milan first.
Support the app (donation by UPI): built on `feature/sahyog`, hidden until the owner gives a UPI ID and the name their bank shows (`src/core/support/support.ts`).
Print calendar photo focus: on `feature/print-photo-focus`, waiting for the owner's merge yes.
1. Kundali Milan into `main` (needs the owner's separate yes). 2. Android 16 and Play Billing 8 (item 8
below). 3. Closed test with 12 people, started by the owner. 4. Calendar page. 5. Kundali page.
6. Planner, then Services. 7. Wedding card and video. 8. All prices and ad places built at once, PRO
last (write the owner's decisions down during each page; Compass, Journey and Family Tithi banners come
here too). 9. Google Play payment. 10. Low-end phone check, then launch.
One page is finished before the next begins. Details of each piece are in the list below.

## Work left before launch (details)
1. **Test Drive backup on a real phone** (Settings → Backup). OAuth is set up; no code change was
   needed for Android. A Web client id (`VITE_GOOGLE_CLIENT_ID`) is needed only for backup in the
   browser version. Since 23 Dec 2026 (branch `feature/drive-backup`) it also runs by itself once a day,
   keeps older copies and is offered on a new phone; tried with the real Drive on the owner's phone (saved, listed, read back, quiet permission works).
2. ~~More muhurats (audit point 16)~~: done 19 Dec 2026, branch `feature/more-muhurats`. Added:
   land / house purchase, Mundan, Karnavedha; vehicle and naming days corrected. Still open, only
   with a published list to compare: Annaprashana and Vidyarambha (tried, several wrong days, so left
   out), and a check of Upanayana, business and Bhoomi Puja (rules unchanged, never compared).
   **Page by page audit (owner's plan, 19 Dec 2026)**: for each page check every feature and its
   data, say what to change, suggest new features, decide free / ad / paid, then build. Settings:
   built on `feature/settings-redesign` (all free, no ads). Next: Panchang (first each state's
   tithi, month, new year, Sankranti, festivals and muhurats against published lists), then
   Calendar, Kundali, Milan, Planner, Mala / Meditation / Palm, Services.
   Panchang: wrong dates, names and calendars fixed on `feature/panchang-date-fixes` (19 Dec 2026).
   Six small defects fixed and four long tools made into books on `feature/panchang-books` (19 Dec 2026):
   the Panchang page is done apart from the open questions below.
   Mala, Meditation, Palm, Compass, Journey, Family Tithi: checked by the cloud session (`docs/cloud/*.md`),
   reviewed locally, joined on `feature/cloud-pages-check` and merged into `main` with the owner's yes (20 Dec 2026).
   Kundali Milan: the cloud's work (`docs/cloud/milan.md`) is reviewed and corrected, and its PDF and sharing part is new, on `feature/milan-check`
   (20 Dec 2026); it removed scores and remedies without a source, so merging needs the owner's yes. Wedding card and video: rebuilt, see item 3.
   Owner still to decide: (a) the day the state keeps or the calculated day for Pongal and Rama Navami,
   (b) holidays of other religions, (c) which of the suggested new features of the Panchang tools to build.
3. **Pricing pass, page by page (audit points 11, 12)**: with the owner, decide for each feature:
   free, ad, or paid, and the price. In the same pass decide notifications per feature (which ones
   notify, how long before, user can change it); build one shared notification system.
   Decided 19 Dec 2026 (branch `feature/greeting-prices`): Shubh Pack ₹21 for 3 months;
   Greetings VIP ₹101 for 3 months, ₹151 for 6 months, ₹251 for a year; ad places of the Panchang page (`core/commerce/panjikaAds.ts`); a pack clears the ads of
   the Panchang page only, the whole app only with PRO. The price of PRO (old ₹99 / ₹499 in the code,
   not shown while the app is free; change it in `plans.ts` once decided, every screen reads it there) was open until 23 Dec 2026 (now decided, see `docs/plans-list.md`): the owner found ₹499 a year too low for every page together, so it is set last, after
   each page has its own prices for 1, 3, 6 and 12 months.
   **Kundali Milan page with the wedding card: prices decided by the owner, 20 Dec 2026 (built on `feature/prices`, 23 Dec 2026; asleep while `APP_ALL_FREE` is on).**
   One pass for ordinary people, one for pandits; each opens this page only. They replace the older ₹169 / ₹399 / ₹649 / ₹999 ideas.
   Free: the whole result on screen (36 gun, dosha, kundali, good days), the Milan WhatsApp card with the app name, every video seen
   inside the app. One rewarded ad = one wedding photo card with the app name, the next after 10 minutes. Never a video by ad.
   Ordinary pass (photo cards without limit, card PDF, no ads on this page):
   | Price | Time | Milan PDFs | Videos + moving cards | Weddings (couples) |
   |---|---|---|---|---|
   | ₹51 | 1 month | 5 | none | 1 |
   | ₹101 | 1 month | 10 | 100 | 1 |
   | ₹149 | 3 months | 25 | 100 | 1 |
   | ₹251 | 6 months | 50 | 200 | 2 |
   | ₹451 | 1 year | 100 | 300 | 3 |
   Pandit pass (everything without limit, own name / logo / QR of Acharya Studio on the PDF): ₹149 to try (5 Milan PDFs with the own
   name), ₹299 for 1 month, ₹799 for 3, ₹1,399 for 6, ₹2,499 for a year.
   One match or wedding = one couple: the same couple again, a put-right name, date or place costs nothing. These are launch prices.
   Ads of the page (with the list above): a strip under the result's options; one full-screen ad a session, only when a second
   couple is started; none on the birth form, dosha pages, PDF or while a card is made or sent; none for who has a pass.
   Decided 23 Dec 2026: the old wedding invite inside Greetings is removed (see "Right after Palm").
   Acharya Studio is new on `feature/acharya-studio` (own page with photo, services, QR, signature; after the Milan merge).
   Left: the same page in the Kundali PDF (with the Kundali page work), (the details are in the Drive backup since 23 Dec 2026).
   Wedding card and video are new on `feature/acharya-studio` (20 Dec 2026). Names (typed or spoken) show spellings to tap, same date; the mic and the voice typing window still need a check on a real phone.
   First page of Kundali Milan is new on the same branch (20 Dec 2026): the high-effort check is done (gun numbers, unknown birth time, saved couples, wedding card of a second couple); merged into `main` on 21 Dec 2026.
   Market, read 20 Dec 2026: OnlineJyotish ₹300 a month or ₹3,000 a year, 100 PDFs a month with own brand.
   **Planner page: prices and ad places decided by the owner, 21 Dec 2026 (built on `feature/prices`, 23 Dec 2026; asleep while `APP_ALL_FREE` is on).**
   Always free: tasks, alarms, reminders, ready routines, the good-time strip, focus timer, progress, the WhatsApp time card, 6 of the
   20 watch dials. The other 14 dials: one rewarded ad opens one dial for 24 hours, or the pass.
   Planner pass (all 20 dials, no ads on this page): ₹51 for 3 months, ₹75 for 6, ₹101 for a year.
   Ads: one strip at the very bottom of the Planner page and one under "My progress". Never while an alarm rings, on the new-task form,
   the focus timer or the task list; no full-screen ad on this page.
   Note for building: `FREE_WATCH_LOGO_IDS` has 7 free dials today, so one moves behind the ad (ask the owner which).
   **Calendar page: prices and ad places decided by the owner, 22 Dec 2026 (built on `feature/prices`, 23 Dec 2026; asleep while `APP_ALL_FREE` is on).**
   - Free, no ad: month, day card, festivals, holidays, eclipses, the 3D Moon, Sankalpa.
   - Free, one small ad strip at the very bottom: list of good days, Family Tithi.
   - Good days for my Rashi: 30 days free, more days 1 ad.
   - Muhurta sheet and Puja card: 1 ad = 1 PDF; inside the pandit pass without an ad.
   - Print for a home: 1 month = 1 ad; 12 months ₹20 for 5 calendars.
   - Print for a shop or agent: ₹99 for 5 calendars, never for an ad; the page with the sample stamp is free to see.
   - Never an ad on the month page, the day card or in puja. The full-screen ad when the Calendar opens (`calendar_open`
     in `OdiaCalendarView.tsx`, off now) is taken out when prices are built.
   **Kundali page: prices and ad places decided by the owner, 22 Dec 2026 (built on `feature/prices`, 23 Dec 2026; asleep while `APP_ALL_FREE` is on).**
   - Free: the whole Kundali on screen, all 22 tools, the three looks, 3D, the WhatsApp card with the app name. One rewarded ad = one short PDF (6 pages).
   - One person: year book ₹99, whole-life book ₹149, both ₹199. The same person's book again, or with a corrected name, date or time, costs nothing.
   - Family pack ₹499: both books for 5 people, 1 year, no ads on this page.
   - Pandit pass for Kundali (no limit, own name / logo / QR): ₹199 to try (5 books), ₹399 for 1 month, ₹999 for 3, ₹1,799 for 6, ₹2,999 for a year.
     It is separate from the Milan pandit pass: neither opens the other page.
   - Both pages together for a pandit: ₹599 for 1 month, ₹1,499 for 3, ₹2,699 for 6, ₹4,499 for a year.
   - Ads: one strip at the very bottom of the first page and one under "Year ahead". Never on the birth form, remedies, 3D or the PDF; no full-screen ad.
   - Market, read 22 Dec 2026: OnlineJyotish ₹599, AstroSight ₹499, Astro Arun Pandit ₹299, Ishvaram ₹299 for one person; AstroSage Dhruv ₹999 + GST a month for pandits.
     Owner's rule: below the market, but not by much.
4. **Purchase system** (after prices): Google Play Billing, restore purchase, one central list of
   paid features. Then switch off `APP_ALL_FREE` / `ADS_OFF` where the owner says.
5. **Screenshot block**: suggested only on paid pages (Android `FLAG_SECURE`), not app-wide. The
   owner has not answered yet; ask before building.
6. **Data safety, feedback, donation plan (audit point 20)**: plan only, owner agreed to the
   plan. Check Google Play payment policy before any donation option.
7. **Low-end phone performance**: deep check only after all design and features are done
   (lazy loading, light mode).

8. **Google Play rules (20 Dec 2026)**: since 31 Aug 2026 a new app must target Android 16 (API 36) and
   use Play Billing Library 8 or later. The code is on `feature/android-16` (API 36, Billing 9.1.0, which
   Google accepts until 31 Aug 2028). Still to do on a phone with Android 15 or 16: the Back button, the
   page between the status bar and the navigation bar, the keyboard, the alarm screen.
   A new personal Play account also needs a closed test with at least 12 testers for 14 days without a
   break before production; updates may be uploaded meanwhile, so start it early.

## After launch (owner's words)
- Per-state regional calendar design for all 36 states / UTs and more Indian languages.
- Granth library: public-domain stotram / Purana / Gita texts (old public-domain editions only,
  proofread), a few free, paid bundles later.
- 360° photo tour: India list first (owner's list of 100), world list later; open-licence photos.
- Daily 12-rashi audio as a two-voice talk (Sarvam Bulbul looked best for Odia; needs storage).
- RSVP for wedding invitations (Firebase), only once the app earns money.
- Income and AI-era plan (audit point 19): owner agreed; follow its timeline.

## Where things are
- Android sources: `native/android/` (copied by `setup_android.cjs`; never edit `android/` by hand).
- Release signing reads `android/key.properties` only if it exists (on the owner's PC).
- Crash reports switch on only when `native/android/google-services.json` is present.
