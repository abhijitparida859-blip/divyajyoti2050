# Work for the cloud session: deep audit before the launch (23 Dec 2026)

Do the parts whose state is `open`, in this order: **3, 4, 5, 8, 6, 7, then 2, and 9 last.** When a part is completely ready (tests green, report
written, pushed, draft pull request), go on with the next open one without waiting for the owner. Push at least once an hour, so that nothing
is lost when the limit ends; after a break go on where the branch stands. The owner wants the whole app neat and clean before it is published: every tool opened, every datum right, every fault mended.
**No fault may be left in a page you have finished** (owner's words, 23 Dec 2026). The older tasks (Mala, Meditation, Palm, Compass, Journey, Family Tithi, Milan, Calendar, Kundali, looks) are done; reports in `docs/cloud/`.

| No. | Part | Effort | Branch | State |
|---|---|---|---|---|
| 1 | Kundali page, its locks and book prices | high | `feature/audit-kundali` | done by the local session, see "Baaki" in `docs/cloud/audit-kundali.md`; that rest goes with part 9 |
| 2 | Kundali Milan, wedding card and video | high | `cloud/audit-milan` | final (owner, 26 Dec 2026); its locks are in `main` |
| 3 | Panchang page and its data, all 36 states | high | `cloud/audit-panchang` | in `main`, report `docs/cloud/audit-panchang.md` |
| 4 | Calendar page and print studio | high | `cloud/audit-calendar` | in `main` (PR 61), report `docs/cloud/audit-calendar.md` |
| 5 | Planner, alarms, reminders, widget (web side) | high | `cloud/audit-planner` | in `main` (PR 69), report `docs/cloud/audit-planner.md`; the widget is in `main` too (PR 58), report `docs/cloud/home-widget.md`; alarms with the app closed are for a real phone |
| 6 | Jap Mala and Dhyan | medium | `cloud/audit-mala-dhyan` | in `main` (PR 70), report `docs/cloud/audit-mala-dhyan.md`; microphone and sound with the screen off are for a real phone |
| 7 | Palm, Services, search, Compass, Journey, Family Tithi | medium | `cloud/audit-palm` | ready, report `docs/cloud/audit-palm-services.md`; open there: the verse and chapter numbers of the two palm books could not be read again |
| 8 | Greetings, sounds, first launch, Settings, location, backup | high | `cloud/audit-settings`, `cloud/audit-shubh-sandesh` | Settings in `main` (PR 68), report `docs/cloud/audit-settings.md`; Greetings and sounds in `main` (PR 72), report `docs/cloud/audit-shubh-sandesh.md`; its two steps in `main` (PR 73). Sources of Rashifal, Hora, Lagna, Choghadiya, Dishashool in `main` (PR 74), report `docs/cloud/audit-rashifal-hora.md` |
| 9 | Whole app: speed, memory, old phones, offline, safety, left-over code | high | `cloud/audit-whole-app` | ready, report `docs/cloud/audit-whole-app.md`; the list for a real phone stands there |
| 10 | All prices, ads and the Google Play purchase path | high | `feature/prices` | **in `main` since 26 Dec 2026 (PR 62)**; asleep while the app is free. Open: a real purchase, real ads, the items in Play Console |

The prices are in `main`: a fault in a price, lock, ad or "buy" button may be mended with its page. A new or changed price is the owner's word.

When a part is ready, set its state to `ready, PR <number>` on its own branch. If an open pull request for a part exists already, go on
with that branch. You do not finish the app: when all parts are ready, the local session checks them again, joins them and runs the last tests, and
the owner says yes to every merge. The newest copy of this list is in `main`.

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
5. **Go through the whole page a second time from the start**, as if you had not seen it, after all mending: every tool again, in another language,
   theme and place than the first time. Only when this second round finds nothing is the part ready. If it finds something, mend it and do one more round.
   What you could not check is named in the report as "nahi dekha", never as "theek".
6. **Write the report** `docs/cloud/audit-<page>.md` in simple Hinglish: each tool with "theek", "sudhara" or "baaki"; what was compared with which
   source; what only a real phone can show; questions for the owner. At most five ideas, none of them built.
7. Before the pull request: `npx tsc --noEmit`, `npx vitest run`, `npm run build`. Report the real numbers.

## What is still missing in the app (think like its developer)
While you work, ask of every page: if this were my own app and it went to the Play Store tomorrow, what would still be missing, what would a user complain
about, what would Google refuse? Write it into `docs/cloud/app-me-kya-baaki.md` (one file, each part adds its own section), in simple Hinglish, in three groups:
"launch se pehle zaroori", "launch ke baad", "sirf idea". For each point: what is missing, why it matters, what has to be done, who does it (cloud, local
session, owner) and with which effort. Only what you have seen in the code or on screen, nothing guessed. Build none of it without the owner's yes; clear
faults are mended at once as above. At the end of part 9 put the ten most important ones on top.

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
