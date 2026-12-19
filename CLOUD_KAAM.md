# Work for the cloud session (owner's plan, 19 Dec 2026)

Two Claude sessions work on this app at the same time. The local one (on the owner's PC) does
Panchang, Calendar, Kundali, Milan, Planner, Services, prices, ads and everything in `src/core/panjika`.
**You, the cloud session, do the three pages below and nothing else.** The tasks are written so that
medium effort is enough: no big decisions are left to you.

## Start
1. Read `TODO.md` (rules of the owner) and the Mala, Meditation and Palm notes in `CLAUDE.md`.
2. Branch from the newest work: `git fetch origin`, then start from `origin/main` if it already holds
   `CLOUD_KAAM.md`, else from `origin/feature/greeting-prices`.
3. One branch and one draft pull request per page. Never push to `main`, never merge: the owner does.

## Files you may change
| Task | Branch | Files |
|---|---|---|
| 1. Mala | `cloud/mala-check` | `src/components/mala/`, `src/core/japa/`, the mala / japa tests |
| 2. Meditation | `cloud/meditation-check` | `src/components/meditation/`, `src/core/meditation/`, its tests |
| 3. Palm | `cloud/palm-check` | `src/components/palm/`, its tests |

Do not change any other file: not `App.tsx`, `index.css`, `src/core/commerce/`, `src/localization/`,
`CLAUDE.md`, `TODO.md`, `android/`. If a fix needs one of them, write it in your report instead.

## What to do on each page, in this order
1. **Use every feature like a new user**: every option card, chip, button, sheet, PDF, share card and
   sound. Phones 360 and 414 px wide, one tablet (800 px), "Extra large" text, one dark and one light
   theme, in Odia, Hindi and English. If you cannot open a browser, say so in the report and check by
   tests and by reading the code; never write that you saw something on screen when you did not.
2. **Fix only clear mistakes**: a button that does nothing, cut or overlapping words, a text missing
   in one of the three languages, a spelling mistake, a tap target under 44 px, letters under
   0.6875rem, a colour that cannot be read in a light theme, a wrong count or sum, a crash.
   Add or update a test for each mistake that a test can catch.
3. **Do not** redesign, remove or add a feature, change a mantra, verse, meaning or source, or change
   a price. List those as suggestions.
4. **Write the report** `docs/cloud/mala.md` (or `meditation.md`, `palm.md`) in simple Hinglish, short:
   - what you checked, and what you could not check;
   - mistakes fixed (one line each) and mistakes left, with the reason;
   - up to 8 ideas to make the page better, the most useful first;
   - a table with every feature of the page and your suggestion: free, one ad, or paid. No amounts:
     the owner decides prices page by page. No ad during japa, meditation or a palm scan.

## Exact checklist, page by page
Go through the list in order and put every line in the report with "theek", "sudhara" or "baaki".

### 1. Mala (`#mala`, start in `DigitalMala108.tsx` and `MalaPhoneHome.tsx`)
1. **Counter card**: a tap adds exactly 1; 108 taps make exactly 1 mala; the targets 11 / 27 / 54 /
   108 or whatever is offered stop at the right number; restart does not delete today's total.
2. **Auto-count**: start, pause, change speed, switch the phone screen away and back: no bead counted
   twice, none lost. Eyes-closed screen: counts, and back leaves it.
3. **Today / malas / streak**: equal to what was really counted; right after midnight; a missed day
   ends the streak; numbers stay after closing the app.
4. **Mantra option** (today, library, own): today's mantra fits the weekday; the search finds names in
   the three languages; every mantra opens; an own mantra can be added, edited, deleted.
5. **Path option** (reader, viniyoga): no cut verse at 360 px and at Extra large; next / previous work.
6. **Sankalpa**: empty name and gotra read "अमुक" with its note; filled ones appear in all three
   languages; the date, Tithi and place are today's and the top bar's.
7. **Anushthan** (vows): start one, add a day, finish it, delete it; day count and end date correct.
8. **History** ("मेरा जप"): 30-day and 12-month bars equal the sums of the saved day counts.
9. **Skin and sound**: each skin and sound changes at once, is remembered, and stops when the page is left.
10. **Japa card and certificate**: the picture and PDF show the true count and name, nothing is cut;
    the certificate cannot be made when nothing was counted.

### 2. Meditation (`#meditation`, start in `CalmStudio.tsx` and `MeditationPhoneHome.tsx`)
1. **Breath orb**: every practice runs its own in / hold / out / rest seconds; the words on screen change
   at the same moment as the orb; start, pause, stop; 3D Lite and reduced motion still guide the breath.
2. **Own breath pattern**: the limits hold, it is saved, it runs with exactly the chosen seconds.
3. **Guide**: every step is there in three languages.
4. **Goals and timer**: the timer ends at the right second also when the screen was off; the bell rings
   once; the minutes are added once to today.
5. **Visuals**: each opens, moves, closes with back, and stops its work when closed.
6. **Today and graha**: the suggestion fits the weekday; graha meditation uses the saved Kundali and
   says plainly when there is none, with no made-up chart.
7. **Sounds and tones**: each plays, mixes, changes volume and stops when the page is left; no Hz,
   healing or "proven" words anywhere.
8. **Journey and history** ("मेरा ध्यान"): minutes, days and streak equal the saved seconds.
9. **Share card and certificate**: true numbers, nothing cut; no certificate without real practice.

### 3. Palm (`#palm`, start in `AdvancePalmReader.tsx`, `PalmPhoneHome.tsx`, `PalmTools.tsx`)
1. **Welcome**: right / left hand choice, camera, gallery and "fill by hand" each lead on; the trust
   card is readable in all themes.
2. **Scan screen**: works when the camera is refused or missing (gallery is offered); mute and auto
   switches are remembered; leaving it turns the camera off.
3. **Origin of every item**: what the photo gave, what the user filled and what is not known are marked
   correctly; an unknown item is never drawn or read as known. Changing an item changes its reading.
4. **Six options** (lines, mounts, shape, marks, couple, report): every chip opens, previous / next go in
   order, the live fact on each card equals the reading.
5. **Sources**: every meaning names its book and place; nothing about length of life, illness or children.
   Do not add or reword a meaning.
6. **3D hand**: turns, shows only known items, has a still picture when WebGL is missing.
7. **PDF (2 pages) and card**: same content as on screen, nothing cut, in three languages, with a long name.
8. **Past readings**: open, delete, at most 12, photo stays on the phone only.

## Rules that always hold
- No made-up data, no "100% / authentic / certified", no healing or Hz claims, no disclaimer on a page.
- Every text in Odia, Hindi and English. No emoji newer than Unicode 13.
- No payment code. Never put passwords, keystores, `key.properties` or `google-services.json` in git.
- Before each pull request: `npx tsc --noEmit`, `npx vitest run`, `npm run build`. Say plainly if
  something fails. Do not commit what `setup_android.cjs` writes into `android/`.
- The local session does not touch these pages while you work. It reads each draft pull request
  afterwards and makes the last corrections on your branch, so leave the branch there.
- Finish one page, open its draft pull request, then start the next. After Palm, stop and tell the owner.
