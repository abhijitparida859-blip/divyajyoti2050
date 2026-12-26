# App ko har Android phone par halka aur tez banana (23-26 Dec 2026, cloud)

Branch: `cloud/phone-speed`, draft PR #59. Test: `src/tests/phoneSpeed.test.tsx`.

**Naap kaise liya:** computer ke bina-khidki wale Chrome mein, phone ke size (360 x 740) ke screen par, processor ko 6 guna dheema karke.
Main aur branch ko baari-baari se, ek hi machine par, 3 baar chalaya; beech ka ank likha hai. **Ye asli phone nahi hai.** Asli phone par ank alag
honge; yahan sirf "pehle se kitna farak" bharose ka hai.

## Pehle aur baad
"Bojh" = page khula hai aur user kuch nahi chhu raha, tab processor ka kitna samay lagta hai.

| Page | Bojh pehle | Bojh baad | Upar Settings khuli ho, pehle | baad | Page dikhne ka samay, pehle | baad |
|---|---|---|---|---|---|---|
| Panchang | 60% | 23% | 97% | 5% | 2.3 s | 2.5 s |
| Calendar | 62% | 3% | 88% | 0% | 2.9 s | 2.6 s |
| Planner | 34% | 29% | 18% | 1% | 2.3 s | 2.4 s |
| Dhyan | 14% | 14% | 23% | 0% | 2.3 s | 2.2 s |
| Hastrekha | 2% | 2% | 7% | 10% (naap ka shor, koi tasveer nahi ban rahi) | 2.9 s | 3.2 s |
| Mala, Kundali, Milan | 0-2% | 0-2% | | | 2.3-2.7 s | 2.2-2.4 s |

| Aur cheezein | Pehle | Baad |
|---|---|---|
| Kamzor phone (4 core, 2 GB) par Panchang ka bojh | 51% | 2% |
| Kamzor phone par Calendar ka bojh | 26% | 0% |
| Hastrekha se doosre page par jaana (4 guna dheema, bina graphics chip) | 13 s | 0.2 s |
| Pehli file (JS), jo khulte hi padhni padti hai | 3.87 MB | 2.83 MB |
| Khulne par memory | 10.5-13.5 MB | 9.3-12.1 MB |

**Kya behtar nahi hua:** page ka pehli baar khulna. Ank kabhi thoda upar, kabhi thoda neeche, yaani wahi. Website par choti file se download jaldi
hoga, par Android app mein file phone mein hi hoti hai. Dhyan aur Planner ka bojh page khula hone par lagbhag wahi hai, kyunki wahan ghoomti ghadi
aur saans ka chitra user dekh raha hota hai.

## Kya badla
1. **Jo dikhta hai wahi chalta hai.** Chitra, 3D aur chalte card tabhi kaam karte hain jab screen par hon, app saamne ho, aur upar koi poori khidki
   na ho (`core/perf/pageLife.ts`, `frameLoop.ts`). Do tasveeron ke beech kuch nahi chalta.
2. **Card ki chamak** pehle har card par hamesha chalti thi, neeche chhupe card par bhi. Wahi Calendar ka sabse bada bojh tha. Ab sirf dikhne wale
   card par, usi waqt (`core/ui/glossSheen.ts`). Dikhne mein wahi hai.
3. **Jo zaroori hai wo chalta rehta hai:** jap (apni awaaz, tanpura, ginti), Dhyan ka timer aur sound, Planner ka focus timer. **Ye badlaav hai:**
   main par doosra page kholte hi ye teeno band ho jaate the. Ab neeche ek chhoti patti dikhti hai (`RunningBar`): naam, samay ya ginti, kholne aur
   band karne ka button. Mala se Dhyan ya Dhyan se Mala jaane par pehla band hota hai, jaise pehle.
4. **Hastrekha se nikalna:** 3D ka saaf hona ab peeche hota hai (`core/perf/webgl.ts`), app rukti nahi.
5. **3D library aur Settings, Calendar, card banane ka hissa** ab alag file mein hain. Settings aur Calendar pehle shaant pal mein aa jaate hain.
6. **Kamzor phone:** Auto ab phone ki asli chaal bhi dekhta hai (5 khulne ka naap, 2 dheeme = kamzor, 30 din tak; `core/perf/phonePace.ts`).
   Settings mein "3D aur animation": Auto, Full, Lite. User ka chunav hamesha upar. Lite mein koi feature nahi hatta.
7. **Purane phone:** neeche dekhein.

## Kaun se Android phone
- App Android 7 (API 24) se install hoti hai. Page ka engine alag cheez hai: **Android System WebView, version 87 (Nov 2020) ya naya** chahiye.
  Us se purane WebView par khaali page ki jagah ab teen bhasha mein likha aata hai ki use Play Store se update karein.
- WebView 87 se 104 tak kuch cheezein nahi hoti thi: gol kone ki drawing (`roundRect`, 99), `:has()` (105), `dvh` (108), list ka aakhri item `at()` (92).
  Inke bina Panchang, Planner aur greeting card toot rahe the. Ab bharpai hai. In sabko hatakar aathon page khole: sab khulte hain, koi error nahi;
  farak sirf itna ki upar-neeche ki patti page ke rang ki jagah app ke mool rang ki rehti hai.
- **"Har phone" ka daava nahi hai.** Android 7 se purana phone, WebView update na kar pane wala phone, aur bahut kam memory wala phone yahan
  parkha nahi gaya.

## Jo vaada tha, uski jaanch
| Jaanch | Natija |
|---|---|
| Calendar aur Panchang ka data | 6 shehar (Puri, Delhi, Chennai, Kolkata, Ahmedabad, Guwahati), 3 bhasha, Calendar ke 5 mahine, Panchang ke 15 screen 2 din: 82,329 tukde, **0 alag**. Panchang ke naye sudhaar milane ke baad phir 11,305 tukde, 0 alag |
| Save kiya hua | Kaam, sankalp, focus ka hisaab, jap, mala, mala ka roop, din ka sankalp (vow), khud jodi jagah, parivar ki tithi, 2 save Kundali (ek photo ke saath), apna profile, settings: 8 page 3 baar kholne aur reload ke baad poora, main jaisa. Print dukaan aur save kiye jode (Milan) alag se bharkar nahi parkhe |
| Alarm | Apne minute par bajta hai, 1-2 s ke andar, main jaisa. Phone ko di jaane wali alarm list ek akshar bhi nahi badli |
| Reminder aur home widget | Phone ko di jaane wali list bilkul wahi (3,751 aur 1,999 akshar) |
| Jap | Apni awaaz ka 108 loop doosre page par bhi chalta aur ginta hai (5 s mein 3 se 9). Main par ruk jata tha |
| Dhyan ka timer aur sound | Doosre page par chalte hain, patti se band hote hain. Main par ruk jaate the |
| Focus timer | Doosre page par chalta hai. Main par 24:00 par laut jata tha |
| PDF | Panchang 15, Kundali 6, Milan 2 panne: har tasveer main jaisi, 0 farak |
| Video | Banane wali file (`core/share`, `core/social`, `core/wedding`) chhui nahi. Yahan video banakar nahi dekha |
| Page ka roop | Aathon page Hindi mein main ke saath milaye: farak sirf chalti chamak ka |
| Memory | 5 chakkar mein page badalne par nahi badhti |

## Test
- `npx tsc --noEmit`: saaf. `npm run build`: theek.
- `npx vitest run`: 1,778 mein se 1,777 pass, 1 fail.
- Fail wala `nativeAlarms.test.tsx` main par bhi fail hai (`setup_android.cjs` ki copy aur `native/android` mein farak).

## Takraav (test merge, main mein kuch nahi gaya)
- `main` (a8dc0c9): koi nahi.
- `feature/prices` (bfc47dd): koi nahi. Dono ne badli files: `CLAUDE.md`, `App.tsx`, `DigitalMala108`, `CalmStudio`, `MilanMatchView`,
  `MilanPrintSheet`, `PanjikaView`, `StatusStudio`, `SmartVedicTodo`, `VedicWatchLogoModal`, `phonePolishDec2026.test.ts`.
- `cloud/home-widget` (9935bb4, PR #58): ek line, `settingsIndex.ts` mein `threeD` ke theek neeche `widget`. Jo baad mein mile, dono line rakhe.

## Sirf asli phone par pata chalega
- Garmi, battery, aur ungli se scroll kitna smooth hai.
- Screen band hone par ya doosri app mein jaane par sound kitni der chalti hai (Android khud rok sakta hai; is par yahan kuch nahi badla).
- Purane phone (Android 7-9, 2 GB) par pehli baar khulne ka samay.
- Hastrekha, Kundali 3D aur ghadi asli graphics chip par.

## Dhyan mein aaya, chhua nahi
- `src/core/commerce` aur `src/components/commerce` pehli file ka hissa hain; unhe chhune ki manaahi thi.
- `indiaPostOffices` (3.3 MB) aur `indiaOfflineCatalog` (2.4 MB) alag file hain aur tabhi aate hain jab jagah dhundhi jaye.
