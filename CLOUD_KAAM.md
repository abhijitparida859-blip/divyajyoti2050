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

## Rules that always hold
- No made-up data, no "100% / authentic / certified", no healing or Hz claims, no disclaimer on a page.
- Every text in Odia, Hindi and English. No emoji newer than Unicode 13.
- No payment code. Never put passwords, keystores, `key.properties` or `google-services.json` in git.
- Before each pull request: `npx tsc --noEmit`, `npx vitest run`, `npm run build`. Say plainly if
  something fails. Do not commit what `setup_android.cjs` writes into `android/`.
- The local session does not touch these pages while you work. It reads each draft pull request
  afterwards and makes the last corrections on your branch, so leave the branch there.
- Finish one page, open its draft pull request, then start the next. After Palm, stop and tell the owner.
