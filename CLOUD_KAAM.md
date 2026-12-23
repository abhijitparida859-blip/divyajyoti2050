# Work for the cloud session: deep audit before the launch (23 Dec 2026)

The owner says: "CLOUD_KAAM.md padho aur agla kaam karo." Then do the **first part whose state is `open`** in the table, and only
that one. The owner wants the whole app neat and clean before it is published: every tool opened, every datum right, every fault mended.
The older tasks (Mala, Meditation, Palm, Compass, Journey, Family Tithi, Milan, Calendar, Kundali, looks) are done; reports in `docs/cloud/`.

| No. | Part | Effort | Branch | State |
|---|---|---|---|---|
| 1 | Kundali page, its locks and book prices | high | `feature/audit-kundali` | done by the local session, see "Baaki" in `docs/cloud/audit-kundali.md`; that rest goes with part 9 |
| 2 | Kundali Milan, wedding card and video | high | `cloud/audit-milan` | waits until `feature/prices` is in `main` (the local session is putting locks there); begin with part 3 |
| 3 | Panchang page and its data, all 36 states | high | `cloud/audit-panchang` | open |
| 4 | Calendar page and print studio | high | `cloud/audit-calendar` | open |
| 5 | Planner, alarms, reminders, widget (web side) | high | `cloud/audit-planner` | open |
| 6 | Jap Mala and Dhyan | medium | `cloud/audit-mala-dhyan` | open |
| 7 | Palm, Services, search, Compass, Journey, Family Tithi | medium | `cloud/audit-palm-services` | open |
| 8 | Greetings, sounds, first launch, Settings, location, backup | high | `cloud/audit-settings` | open |
| 9 | Whole app: speed, memory, old phones, offline, safety, left-over code | high | `cloud/audit-whole-app` | open, last |
| 10 | All prices, ads and the Google Play purchase path | high | `feature/prices` | **being done by the local session: do not touch it** |

Until `feature/prices` is in `main`, leave these alone and write a fault in them into your report instead: `src/core/commerce/`, `src/components/commerce/`,
and every price, lock, ad or "buy" button on a page. Everything else of parts 2 to 9 is yours.

When a part is ready, set its state to `ready, PR <number>` on its own branch. If an open pull request for a part exists already, go on
with that branch. Stop after one part and tell the owner; do not begin the next by yourself (the owner has a daily money limit).

## How to talk to the owner
- Simple Hinglish in Latin letters, short, plain words. The owner is not a programmer and reads on a phone. The question stands at the very end.
- Name the effort level in every question that asks for a go-ahead, for example "(effort: medium)".
- Say what you did not check. Never write that you saw something on screen when you did not.

## Start of every part
1. Read the rules and "Order until the launch" in `TODO.md`, then section 4 of `CLAUDE.md` and only the notes of the page you work on.
   Do not scan the whole repository.
2. `git fetch origin`, branch from `origin/main`. One branch and one draft pull request for a part.
3. **Never push to `main` and never merge without the owner's plain yes for that very merge.**
4. Mend faults. Do not redesign, remove a feature, add a big one or change a price: write it down as a question.
5. Never edit `android/` by hand or commit it, never touch `.claude/`, `google-services.json` or `key.properties`.

## What to do in parts 1 to 8
1. **Open every tool like a new user**: every tile, chip, button, sheet, PDF, card and link, with nothing filled in, with half-filled forms, with
   long names, and after closing and opening the app again. Phones 360 and 414 px, one tablet (800 px), one wide view, "Extra large" text, one dark and
   one light theme, all looks of the page, Odia, Hindi and English.
2. **Check the data** against a published source and name it: at least three ordinary cases and the hard ones (1900, 2150, midnight, leap day,
   birth abroad, unknown birth time). Never bypass a captcha or a page that refuses automated reading: take another source.
3. **Look for**: a wrong date, sum or word; the same thing said in two places with different numbers; a promise nobody can prove; a dead button; a
   window the Back button does not close; cut or overlapping words; a missing language; unreadable colour; tap targets under 44 px; letters under
   0.6875rem; errors in the console; something typed that is lost.
4. **Mend clear faults** and add a test for each one a test can catch.
5. **Write the report** `docs/cloud/audit-<page>.md` in simple Hinglish: each tool with "theek", "sudhara" or "baaki"; what was compared with which
   source; what only a real phone can show; questions for the owner. At most five ideas, none of them built.
6. Before the pull request: `npx tsc --noEmit`, `npx vitest run`, `npm run build`. Report the real numbers.

## Special points
- **1 Kundali:** all 22 tools with locks off (as the app is now) and on (see the note "Locks of the Kundali and Milan tools" in `CLAUDE.md`): exactly what
  `docs/free-ya-lock.md` says is free, a locked value is nowhere in the page, one ad opens one tool, each of the five books opens the right pages, another
  person's Kundali stays locked, a corrected name costs nothing. The four PDFs upright and sideways in three languages.
- **2 Milan:** the same with its three locks and two books; unknown birth time; good wedding days; the 9 card looks, 21 video formats, moving card,
  names of 40 letters.
- **3 Panchang:** Tithi, Nakshatra, Rahu Kaal, festivals and vrats of 2026 and 2027 for every state against published lists. Open questions for the
  owner, do not change them: Pongal 14 or 15 January 2026, Rama Navami in Odisha 26 or 27 March 2026, holidays of other religions.
- **4 Calendar:** all ceremony days, eclipses, finder, Sankalpa, Puja card, five print designs for a month and a year, home and shop.
- **5 Planner:** three looks, 20 dials, a day of 25 tasks, repeating tasks over a month end, snooze, the 30-day alarm plan. Alarms with the app closed are
  checked by the local session on a phone.
- **6 Mala and Dhyan:** the three small Mala things of `TODO.md` are done (`feature/mala-small`). A running meditation or timer must not be lost when another page is opened.
- **8 Settings:** every setting really does what it says; first launch without location, with location off and "Choose later"; backup and restore with the fake Drive;
  "Delete all data" leaves nothing; every sound plays, stops and never doubles.
- **9 Whole app:** (a) does a page go on drawing under a window opened over it, is every WebGL scene freed, memory after opening all pages one after another,
  how long the start takes (main file 3.8 MB) and what can load later; (b) what an old Android WebView (Chrome 90 to 104, no `:has()`) shows, and a plain notice for
  its user; (c) the app without internet; (d) permissions, privacy page and what is really kept or sent agree; (e) left-over files such as
  `home/SevaMandala.tsx`: list them, delete only what no page and no test uses; (f) known vulnerabilities of packages.

## Not decided: do not build
Phone limits, Firebase Remote Config, an online purchase ledger, screenshot block, voice input for Milan names, new Calendar designs, removing Phal Granth or
Jeevan saar (their sources are an open question), planet names on the 3D Navagraha.
