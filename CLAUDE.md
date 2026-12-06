# DivyaJyoti Vedic Panchang (`divyajyoti2050`) — Project Handoff for Claude

## 1. Workspace & Stack
- **Local Project Path**: `C:\Users\abhij\.gemini\antigravity\scratch\divyajyoti2050`
- **Stack**: React 18.3.1, TypeScript 5.6.3, Vite 6.0.1, Tailwind CSS 3.4.17, Three.js 0.170.0, Vitest 2.1.8 (Node test environment — no `jsdom`)
- **Targets**: Web / PWA (`public/sw.js`), LAN phone testing + `/phone` viewport frame (`vite.config.ts`), and Android WebView assets synced into `android/` via `setup_android.cjs`
- **Shell**: Windows PowerShell — chain commands with `;` (do not use `&&`)

## 2. Standard Commands
```powershell
# Start Vite dev server (localhost + LAN IP for phone + /phone simulator)
npm run dev -- --host

# TypeScript check
npx tsc --noEmit

# Full test suite (107 test files, 680 tests passing at handoff)
npx vitest run

# Production build + sync Android WebView bundle
npm run build; node setup_android.cjs
```

## 3. App Modules (`src/App.tsx` + `src/components/layout/NavigationBar.tsx`)
Hash navigation supports all 9 portals (`#panjika`, `#calendar`, `#jataka`, `#cosmos`, `#milan`, `#mala`, `#meditation`, `#todo`, `#palm`):

### Already Completed & Mobile-Refined (Keep Untouched Unless User Requests)
1. **`#panjika` (`src/components/panjika/PanjikaView.tsx`)** — Mobile hub refactor, deduplication, and deep audit bug fixes completed.
2. **`#calendar` (`src/components/calendar/OdiaCalendarView.tsx`)** — Mobile-friendly redesign and bug fixes completed.
3. **`#jataka` (`src/components/jataka/KundaliRenderer.tsx`, `src/components/jataka/JatakaMobileHub.tsx`, `src/components/jataka/KundaliOverviewDashboard.tsx`, `src/components/jataka/Kundali3DLazy.tsx`, `src/components/jataka/JatakaInputForm.tsx`, `src/components/jataka/LocationSearchBox.tsx`)** — Mobile v2 redesign completed:
   - Lazy-loaded `Kundali3DView` via `Kundali3DLazy.tsx` (`Kundali3DView` split to its own ~30.7 kB chunk).
   - Fixed 5-chapter bottom navigation (`JatakaMobileBottomNav`) on `<1024px`, per-chapter sub-tab chips + `"All 27"` modal (`JatakaMobileChapterBar`), and single `"Next chapter"` footer (`JatakaMobileStepFooter`).
   - Reordered Overview Chart Hero card on phone (chart first, single style + D1/D9 bar below it, 3×2 key-facts chips, `"More Services"` moved to bottom).
   - Phone birth-details editor opens in a portal bottom sheet (`JatakaMobileEditSheet`, `sheetMode`) with sticky `"View Kundali"` CTA; `LocationSearchBox` Custom Place modal uses `createPortal` (`z-[10050]`).

### Remaining Modules (Next Candidates for Mobile UI / Cleanup)
4. `#cosmos` — `src/components/3d/CosmosView.tsx` (`lazy`)
5. `#milan` — `src/components/milan/MilanMatchView.tsx` (`lazy`)
6. `#mala` — `src/components/mala/DigitalMala108.tsx` (`lazy`)
7. `#meditation` — `src/components/meditation/CalmStudio.tsx` (`lazy`)
8. `#todo` — `src/components/todo/SmartVedicTodo.tsx` (`lazy`)
9. `#palm` — `src/components/palm/AdvancePalmReader.tsx` (`lazy`)

## 3b. Phone Redesign Shell (Dec 2026, branch `redesign/phone-ui`)
- Owner decision: ALL 9 pages (incl. Panjika/Calendar/Jataka) get redesigned phone-first, one page at a time; keep every feature and all 3D.
- Shell: slim top bar `src/components/layout/Header.tsx` (brand, city chip, PRO, Settings) + 5-button `BottomNav.tsx` (Today · Calendar · Kundali · Milan · More sheet). Old 9-tab `NavigationBar` component is no longer rendered (file kept for the `NavTab` type).
- Appearance (`src/core/ui/appearance.ts`): 5 user themes, 4 text sizes (rem scale, screen only), 3D quality (`getSafePixelRatio()` for every WebGL renderer). Use Tailwind `dj-*` colour tokens (`bg-dj-surface`, `text-dj-muted`, `bg-dj-accent`…) in redesigned UI — never hard-code dark colours.
- `main.dj-legacy-page` keeps not-yet-redesigned pages on a dark canvas in light themes; remove that class once all pages use `dj-*` tokens.
- First launch (`FirstLaunchSetup.tsx`): language → state/city; no launch ad in that session. Settings: `src/components/settings/SettingsSheet.tsx`.
- Phone targets: 360–414px phones, 768–1024px tablets, every text size incl. "Extra large"; tap targets ≥ 44px; bottom chrome height is `var(--dj-bottom-nav-h)`.
- Redesigned pages are listed in `REDESIGNED_TABS` (`src/App.tsx`) → `main.dj-page`; others keep `dj-legacy-page`. Done so far: `#panjika` (Aaj).
- Status tokens: `dj-good` / `dj-bad` / `dj-info` (light/dark aware). Wrap legacy dark 3D/sky widgets in `.dj-stage` so they keep a dark canvas in light themes.
- Font sizes in rem only (`text-[0.6875rem]`, never `text-[10px]`) so the text-size setting scales them; 11px minimum on redesigned pages. `<html lang>` follows the UI language; letter-spacing is reset for `hi`/`or` inside `.dj-page`.
- Panchang (Aaj) page — final version (bottom tab label ପାଞ୍ଜି / पंचांग / Panchang; chips आज · मुहूर्त · राशिफल · 3D आकाश · पर्व-व्रत):
  - `PanjikaDateBar.tsx`: one-row date bar ‹ › plus exports `PanjikaPaddhatiChip` (shown inside the hero via `paddhatiSlot`) and `PanjikaPaddhatiSheet`.
  - `home/DivineHeroSection.tsx`: Tithi first on phone, `limbsDetailSlot` ("पूरा विवरण" expander), `onOpenMoon3D` link, 2 Gita verses (`secondaryShlokaVerse`) and share sends the verse on screen (`onOpenSharePoster('primary'|'secondary')`). `DailyShlokaCard` is no longer used on this page (file kept, still tested).
  - `PanjikaTodayCards.tsx`: Now card (`nextShubh`), Shubh-Ashubh sorted live → upcoming → done, `PanjikaRulesCard` (यात्रा व नियम), My Rashi card with inline `BottomSheet` picker.
  - Muhurat tab: `DivineCommandCenter` has `part` = `'clock' | 'events' | 'all'`; Kalachakra on top, then phone sub-tabs मुहूर्त / चौघड़िया / होरा / लग्न (`muhuratTab` in `PanjikaView`), one shortcuts row (`panjika-muhurat-bridges`). Choghadiya and Hora have a day/night toggle below `md`; both lists side by side from `md`.
  - `PanjikaHoraLagna.tsx`: `PanjikaHoraCard` (24 planetary horas) and `PanjikaLagnaCard` (12 daily lagnas) from `odiaDayInfo.planetaryHoras` / `dailyLagnas`; live status uses the sunrise → next-sunrise timeline.
  - 3D tab: `MoonOrb3D` + `GrahaTransitStrip` (compact `graha-planet-list`). Festivals tab: `UpcomingFestivals` only. Rashifal tab: `DailyRashiPulseStrip`.
  - Every card here uses `dj-*` tokens; only the 3D/sky viewports (DCC sky panel, 3D Moon, Navagraha, hero emblem, choghadiya dial) stay dark. `SmartBannerAd` (shell ad strip) is themed too.
  - `home/choghadiyaClock.ts` holds the shared Choghadiya math.
- Glossy cards + twinkling stars (Dec 2026): add `dj-gloss` to a card (sheen via `background-image` + `box-shadow` only, so layout is unchanged) and `<TwinkleStars seed={n} />` (`src/components/common/TwinkleStars.tsx`) inline after a card title. Stars hold still when `html[data-dj-motion='calm']` (3D Lite, or Auto on a low-end phone — `isDecorMotionCalm()` in `appearance.ts`) or with reduced motion; gold `--dj-star` in light themes.
- Panchang book (Aaj → `PanjikaBookCard`): `panjika/panchangBook.ts` builds 14 pages from engine output only (`buildPanchangBook`; Shubh-Ashubh shared with the page via `buildShubhAshubhItems`); `PanchangBookPages.tsx` draws one cream paper page (`variant` `screen` = rem, follows text size; `print` = fixed 520px / 13.5px, dense rows, exactly A5); `PanchangBookReader.tsx` (lazy chunk, portal) does page turn / swipe / contents jump, 2-page spread from 768px, Android back closes it (history marker, double-tap safe), PDF save/share via html2canvas + jsPDF A5. Reading is free; PDF needs PRO or the 24h rewarded pass `PANCHANG_BOOK_PDF_PASS` (`entitlementService.getPanchangBookPdfAccess()`). Tests: `src/tests/panchangBook.test.tsx` (36 States × or/hi/en).
  - Odia spelling: the word is ପାଞ୍ଜି (never ପଞ୍ଜି); the formal brand line is ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ. Every reader page has the height of the tallest page: an invisible `sizer` copy of each page (no test ids, `tabIndex=-1`) sets the height, so short pages just leave space at the bottom.
- Sankranti day rules (Dec 2026): `getObservedSankrantiWindow()` (`regionalCalendars.ts`) finds the exact solar transit and applies each state's tradition via `getStateSankrantiRule()` (`indianStateFestivals.ts`): Drik sunset rule for most states (incl. Odisha, TN, AP/TS/KA), Sangrand = civil date (Punjab, Haryana, Chandigarh, HP, J&K, Uttarakhand), Bengali/Assamese midnight rule (WB, Tripura, A&N, Assam, Arunachal), Kerala Vishu = first sunrise in Mesha. The engine passes `sankrantiRashiIdx` / yesterday / two-days-ago to the festival builders (Raja 4 days, Pongal days, Vasi Uttarayan, Kanuma). Checked against published 2024–2026 dates. Known: in 2026 the TN/AP/TS/KA government lists kept Pongal/Sankranti on Jan 15 (Vakya almanacs); the app follows Drik (Jan 14).
- Gajapati Anka: shown only for the present reign (`GAJAPATI_ANKA_FIRST_SUNIA = 1970`, up to the coming year); otherwise `ankaNumber` is `null` and only the Amli year shows (engine era line and the printable wall calendar). Range test: `src/tests/panchangRange1950to2150.test.tsx` (published dates, 1950/2000/2050/2100/2150 full years, Panchang book at both ends).
- Status Studio (Dec 2026, redesigned): `src/components/studio/StatusStudio.tsx` (`host` `'sheet' | 'page'`), used by the hero Share button → `ViralPanchangCardModal` (themed bottom sheet) and by the Calendar page's `VedicTithiToolsSuite` (`controlledTool="status"`). Phone order: Photo/Video tabs → dark `.dj-stage` preview → caption (date of the day shown + Gita ref) + access pill → "आने वाले पर्व" chips (`scanUpcomingFestivals`, poster then shows that festival day's Panchang) → occasion → design (23 frames: 20 free + 3 premium `swarna_mandir` / `rangoli_mandala` / `diya_toran`, `isPremiumScenicFrame`) → details → name & photo → music (video) → unlock strip → sticky WhatsApp / Save bar.
  - Pricing (owner-approved): today's Panchang poster is free; anything else (festival / other occasion, video, premium design, own name or photo) is a stamped preview until unlocked. 1 ad = 1 item (`RewardedAdModal rewardKind="one_item"`, no 24h pass); Shubh Pack `status_pack_19` = `STATUS_PACK_POSTER_CREDITS` (25) photos + `STATUS_PACK_VIDEO_CREDITS` (5) videos, never expire; Status VIP `status_vip_annual_99` = unlimited for 365 days (`statusVipPassUntil`); PRO includes everything. All in `STATUS_STUDIO_PACKS` (`plans.ts`); every amount on screen is read from there (≥ ₹10 Play minimum). Choices sheet: `StatusStudioUnlockSheet.tsx`. Preview stamp text is localized (`getPreviewStampText`). The Milan wedding video gate sells the same Shubh Pack. Old `poster_pack_10_rs2` / `video_pack_10_rs5` / `festival_poster_annual` SKUs and `RoyalPosterAccessGateModal` are removed. Tests: `src/tests/statusStudio.test.tsx`.
  - Avoid Unicode 14+ emoji (🪷, 🪈…) in UI — they show as empty boxes on Windows 10 and older Android.
  - Photo layouts (Design → "रचना"): `posterLayout` = `classic` (palace arch, `statusCardRenderer.ts`) | `mandala` | `patra` | `modern` | `toran` (`core/social/posterLayouts.ts`). All text comes from `posterContent.ts` (`buildPosterContent`, engine values only — a muhurta the engine did not give is left out). Every layout works with all 23 scenes/colours; couple monogram uses `firstLetter()` (keeps conjuncts like श्री).
  - Video openings (Design → "शुरुआत की शैली"): `videoStyle` = `envelope` | `diya` | `petals` | `mandala` | `doors` (`core/social/videoStyles.ts`, hooked into `renderRoyalVideoFrame`); `defaultVideoStyleFor(occasion)` picks one per occasion. Tests: `src/tests/studioDesigns.test.tsx`.
  - Music: 6 "दिव्यज्योति ओरिजिनल" raga tunes composed for the app (`core/audio/originalMusicScore.ts`, sargam scores) and rendered on the device by a plain-JS synthesiser (`core/audio/originalMusicSynth.ts`: bansuri, shehnai, santoor, tanpura, dholak, manjira, bell, bowl + hall reverb; ~1 s, seamless loop, −15 dB RMS) → WAV blob URL. Category `original` comes first in `MUSIC_CATEGORIES`; `STUDIO_MUSIC_TRACKS` = originals + the 30 MP3s (`ROYAL_MUSIC_TRACKS` unchanged, still used by ringtones / Milan). Preview unlocks the audio element with a silent clip inside the tap (WebView needs a gesture). Tests: `src/tests/originalMusic.test.ts`.
- Dec 2026 phone polish: no ad when the app opens (App.tsx launch ad removed; `LaunchSessionAdModal` file kept; Calendar still has its own `calendar_open` interstitial — revisit in the Calendar redesign). `.dj-gloss` glaze glides live via `@property --dj-sheen-x` (slower when calm, still for 3D Lite `html[data-dj-3d='lite']` and reduced motion). Panchang book: app logo (`panchang-book-logo`) instead of a drawn emblem, real 3D page turn (`panjika/bookFlip.ts`, drag or tap, `panchang-book-leaf`) with a page-rustle sound and toggle (`core/audio/pageTurnSound.ts`, `panchang-book-sound`). Tests: `src/tests/bookFlip.test.ts`, `src/tests/phonePolishDec2026.test.ts`.
- Studio scenes (Dec 2026): `core/social/sceneArt.ts` paints 23 hand-composed Canvas2D scenes (`paintScenePanorama`; own sky, landmarks, foreground and motion each — not recolours). The same picture is used for the design thumbnails (`studio/ScenicThumb.tsx`), the photo poster window and every video frame (`scenicCanvasPainter.ts`). Landmarks sit left/right; the centre stays calm for the logo and title tab.
- PC scrolling: `core/ui/desktopScroll.ts` (installed once in `main.tsx`) — on a mouse PC the wheel scrolls a sideways chip row under the pointer and rows can be mouse-dragged (a drag never clicks); skips inputs, canvases (3D zoom) and `[data-no-drag-scroll]`. `index.css` shows a thin themed scrollbar on `.no-scrollbar` rows only under `@media (hover: hover) and (pointer: fine)`; phones unchanged.
- Location / live GPS (free, no paid API): `core/geo/deviceLocation.ts` — `locateMe()` = phone GPS (precise try, then a quick one) → nearest place from the offline All-India data (`findNearestPanIndiaLocationAsync`); fail reasons `denied` / `unavailable` / `timeout` / `unsupported` / `insecure` with or/hi/en help (`GPS_FAIL_TEXT`). Browsers allow GPS only in a secure context (the Android app WebView or https) — a plain-http LAN page reports `insecure`. `AllIndiaLocationPickerModal` (props `allowGps`, `startWithGps`, `mode` `'full'|'pin'`) shows `LocationGpsCard` ("आप यहाँ हैं" + accuracy, distance, coordinates); nothing is saved until the user taps confirm. `requestMobileGPSLocation()` never saves and never reports a failure as success. Tests: `src/tests/deviceLocation.test.tsx`.
- Navagraha 3D observatory (Panchang → 3D tab, `home/GrahaTransitStrip.tsx`): data from `core/astronomy/grahaGochar.ts` (Rashi-change and Vakri/Margi search from the ephemeris, BPHS dignity, asta orbs, Phaladeepika gochar from the Moon sign, Sade Sati / Dhaiya, yuti, path ahead). Time travel ±365 days with play, path trail in 3D, per-graha detail, next changes list, user Moon-Rashi gochar (saved with the Rashifal key). `INGRESS_PRECISION`: Guru/Shani dates are shown as "about" (the ephemeris is 1–5 days off for them) with a footnote; Sun/Moon/Venus to the minute. Tests: `src/tests/grahaGochar.test.ts` (published 2025–26 dates), `src/tests/grahaObservatory.test.tsx`.
- First-time app tour: `core/ui/appTour.ts` (9 steps, or/hi/en, `placeTourCard`) + `onboarding/AppTour.tsx` (spotlight + card, Esc / Android back / Skip, ← →). Shown once (`divyajyoti_app_tour_done_v1`) on the Panchang page after first-launch setup (also once for updating users); "ऐप गाइड दोबारा देखें" in Settings (`settings-replay-tour` → `START_APP_TOUR_EVENT`). It points at `header-location-btn`, `panjika-top-controls`, `panjika-mobile-hub-tabs`, BottomNav `data-tour="nav-*"` and `header-settings-btn` — keep those ids when redesigning. Tests: `src/tests/appTour.test.tsx`, `src/tests/sceneArtDesktopScroll.test.ts`.

## 4. Mandatory Engineering Rules
1. **Strict Page Isolation**: When working on one page/module, do not modify unrelated pages (especially finished `#panjika`, `#calendar`, `#jataka`) unless explicitly requested.
2. **Trilingual Parity (`or` / `hi` / `en`)**: Odia (`src/localization/or.json`), Hindi (`src/localization/hi.json`), and English (`src/localization/en.json`) via `src/localization/i18n.tsx`. Never hardcode untranslated strings or leak Odisha-only text into non-Odisha states.
3. **All-India Regional Isolation**: Preserve state-aware isolation across all 36 Indian States/UTs and 778 districts (`src/core/geo/indiaOfflineSearch.ts`, `src/core/panjika/odia_calendar_engine.ts`).
4. **Astronomical Integrity (1900–2150)**: Preserve mathematical Panchang/Kundali algorithms and comments in `src/core/`; never fabricate or hardcode astronomical data.
5. **Verify Before Finishing**: Always run `npx tsc --noEmit`, `npx vitest run`, and `npm run build` after final edits.
