# Kundali page: look and words check (22 Dec 2026, branch `feature/kundali-design`)

All 22 tools opened on a 390 px phone in Hindi, light theme, one chart (14 Aug 1995, 10:25, Cuttack). The numbers were checked
by the cloud session against Swiss Ephemeris (`docs/cloud/kundali.md`) and were not checked again here. Not opened: Odia and
English, dark themes, 3D chart, PDFs, wide screens.

## Look
- Home: good, but Moon and Saturn lie on each other in the wheel, the Moon's retrograde / name mark is too small to read.
- 18 of 22 tools are the same list of cream cards; nothing to look at. Weakest: planets, planet states, Bhava Chalit, KP,
  Shadbala, Vimsopaka, Vargottama, transits, dasha (dates like 2026-06-09 instead of "9 June 2026").
- The heading letters (Rozha One) are hard to read at small sizes; the whole Phal Granth page is set in them.
- Mantras are printed in very small letters and cut at the top.
- Emoji in headings; "2026" and "२०२६" mixed on one page; tool chips cut at the edge.

## Words without a source (must go or be named)
- Life summary: "job or business" is an own formula (`* 0.68`), "golden years" for career, marriage, exams, house, wealth are
  picked by own points (`findBestAntarWindow`) and shown as fact, e.g. "peak wealth 2029".
- Phal Granth: "health will stay excellent", "married life will be happy", "good ages", stars, x / 100 of the houses.
- Dasha, transits, today: "great success comes", "tasks will succeed"; lucky number and colour, 70 / 100 of a day.
- Remedies: "removes Shani dosha", "increase of married happiness".

## Data to look at when building
- Year forecast shows Guru in Karka and Rahu in Kumbha for 2026 while Transits says Simha and Makara for today: the page must
  name the date the places belong to.
- "Today" names Krittika in one card and Rohini in the next (sunrise and now): one of them, or both with the hour.

## Design
Three designs shown to the owner: 1 Sky of the birth moment, 2 Jewelled mandala, 3 Painted Patrika. Waiting for the pick.

## New looks: plan and progress (owner's yes, 22 Dec 2026)

The user picks one of three looks; same data and tools in all. They replace mandal / patrika / rangeen
(saved old values: mandal -> aakash, rangeen -> ratna, patrika stays). Built one after another:

1. `aakash` "Janm ka Aakash" (default): sky of the birth moment on the first page, planets as globes, Shadbala
   as columns, Dasha as a winding way. Follows the app theme.
2. `ratna` "Ratna Mandal": velvet and gold, gems.
3. `patrika` "Chitrit Patrika": painted paper border, North chart, Dasha as a family tree.

Done: `src/components/jataka/look/GrahaArt.tsx` (`GrahaGlobe`, `GrahaGem`, `GrahaIcon`), test `grahaArt.test.tsx`.
No page uses it yet. Left: the three looks (first page + 22 tools), words without a source out or named, photos
to the owner, full test, merge only on the owner's yes. Then Location.

## Built (22 Dec 2026)

"Janm ka Aakash" is complete: first page, 22 tools, PDF book. Waiting for the owner's look; then Ratna Mandal, then Chitrit Patrika.

- Looked at: births at dawn, noon and night, London, eight grahas in one sign (5 Feb 1962), Punjab / Bengal / Tamil Nadu / Odisha, tablet, Extra large text, or / hi / en, light and dark.
- Numbers the app had made up are gone from the screen and the book (day score, house strength, life areas in stars, birds of the nakshatras).
- KP houses were not Placidus; corrected and tested by the definition for five places.
- The East chart in the book was a house chart; now it is sign-fixed like the one on screen.
- "Today" on the tool "Aaj mere liye": the short line is at sunrise, the cards are for this minute; both now say so.
- Emptier pages stay for some births: ch4, and in landscape ch3 (second), ch6b, ch14b.
