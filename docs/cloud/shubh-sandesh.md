# Shubh Sandesh ("शुभ संदेश") — naya design, 20-21 Dec 2026

Abhi ne kaha: Shubh Sandesh page itna sundar aur advance ho ki log photo aur video ke liye khushi se paise dein.
Abhi ne chuna: "Sab, aapki pick se" (screen A, saare 7 photo, saare 4 video) aur purana vivah nimantran "Hata do".
Branch `cloud/shubh-sandesh` (origin/main se). Push aur PR nahi: Abhi ki likhit haan ke baad hi.

Sirf ye files badli: `src/components/studio/StatusStudio.tsx`, `src/core/social/` (posterLayouts, posterLayoutsPlus
(naya), posterContent, statusCardRenderer, royalWishVideoEngine, videoStyles, videoScenes (naya)), aur tests
(`shubhSandeshSteps`, `shubhSandeshPhotos`, `shubhSandeshVideos` naye; `studioDesigns`, `calendarPage2Upgrade` mein
naye design ki list). `src/components/calendar/` aur `src/components/wedding/` nahi chhue. Daam wahi hain, payment
ka code nahi, ad band hi hain. Koi internet ki photo, font ya gaana nahi joda: sab chitra Canvas par app khud banata
hai, gaana app ki apni dhun.

## Kya dekha (kadam 1)
- 360 / 390 / 414 phone, 800 tablet, 1366 PC; dark, halka (chandan-kesar, kamal) theme; XL text; or / hi / en.
- Mile: lambi scroll wali ek hi screen, kai jagah chhote akshar, lambe naam "…" se katte, raat mein tyohar chunne
  par "Good night" ka text, halke theme mein Photo/Video tab saaf nahi dikhta.

## Kya banaya
| Hissa | Kya |
|---|---|
| Screen | 4 kadam: 1 mauka → 2 design → 3 naam aur photo → 4 bhejna. Upar kadam ki patti, neeche Peeche / Aage; bhejne ke button sirf kadam 4 par. Mauke chitra wale tile, "आने वाले पर्व" chitra card. |
| Vivah | Purana "शाही विवाह निमंत्रण" hataya (git mein wapas mil sakta hai). Uski jagah "विवाह कार्ड और वीडियो" tile naya Vivah maker kholta hai. |
| 7 photo design | फ़ोटो फ़्रेम, परिवार की ओर से, दुकान की ओर से, लोक कला (राज्य से: पट्टचित्र / मधुबनी / वारली / कोलम / रंगोली), त्योहार ख़ास (संक्रांति पर पतंग, दीपावली पर दीये, होली पर रंग), पूरा दृश्य, पूरी स्क्रीन (स्टेटस 1080×1920). Purane 7 design wahi hain. |
| 4 video | दीप ज्योति (धुन की ताल पर दीये जलते, मंदिर उठता, शब्द एक-एक कर), पुष्प द्वार (दरवाज़े खुलते, दो परत फूल, फ़ोटो का घेरा), पतंग उत्सव (आसमान से सूरज तक, तीन परत पतंग, शीर्षक ताल पर), पूरी स्क्रीन (सुबह → बड़ी तारीख़ और तिथि → गीता के शब्द). Purani 5 shuruaat bhi wahi hain. 10.5 s, wahi export, wahi dhun. |

## Galtiyan sudhari
1. Tyohar chunne se pehle "Good night" chuna ho to tyohar ke poster par bhi "Good night" aata tha. Ab tyohar
   chunte hi wo hat jata hai.
2. Shabd katna: purane aur naye sab design pehle akshar chhote karte hain, phir nayi line; "…" kabhi nahi.
3. Halke theme mein chuna hua Photo/Video tab ab gaadha rang.
4. Vivah / vivah varshganth ke khaali naam "अथर्व / अनन्या" the; ab "वर का नाम / वधू का नाम".
5. Naye video mein Panchang wale video ghadi se "शुभ रात्रि" nahi likhte (dawn aur patang ke saath ulta lagta); wahan
   "शुभ सोमवार" jaisa din. Gita wala mauka chuna ho to user ka chuna namaskar.

## Kamzor phone ke liye
- Video ke rangeen background ek baar Canvas par bante hain aur har frame mein dobara use hote hain (cache mein sirf
  3). Hilti cheez ke neeche blur nahi. Photo design fonts ka 1.5 s se zyada intezaar nahi karte.

## Tithi, samay, shlok kahan se
- Sirf app ka engine (`calculateOdiaCalendarDay`: tithi, nakshatra, suryoday, rahu kaal) aur app ka apna Gita
  shlok. Koi "100%" ya "pramanit" nahi (test mein jaancha).

## Jaanch
- `npx tsc --noEmit` theek. `npx vitest run`: 186 files, 1245 tests paas. `npm run build` theek.
- App ko browser (headless Chrome) mein chala kar 7 design × (panchang, Makar Sankranti, lambe naam ka janmdin)
  teeno bhasha mein dekhe; 4 video app se frame-frame record kar ke dekhe.

## Baaki / Abhi ke liye
- Asli phone par nahi dekha (cloud mein phone nahi). Kamzor phone par video export ki speed bhi nahi naapi.
- Ye wahi component hai jo Calendar page ke Shubh Sandesh mein bhi khulta hai, isliye wahan bhi nayi screen dikhegi.
- Premium design ki list bani hai (`PREMIUM_POSTER_LAYOUTS`) par abhi sab free hai, kuch band nahi hota.
- Sample video bina awaaz ke bane (record ka tareeka); app mein video dhun ke saath hi banta hai.
- Push / PR: Abhi ki haan ka intezaar.
