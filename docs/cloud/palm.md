# Hastrekha (Palm) page: cloud check (19 Dec 2026)

Branch `cloud/palm-check` (base `feature/greeting-prices`). CLOUD_KAAM.md task 3.

## Kya check kiya, kya nahi
- Code poora padha (`AdvancePalmReader.tsx`, `PalmPhoneHome.tsx`, `PalmTools.tsx`, `PalmScanScreen.tsx`,
  `PalmHero3D.tsx`, `PalmPatrikaPdfModal.tsx`, `ViralPalmCardModal.tsx`, `palmReading.ts`, `palmSources.ts`,
  `palmStore.ts`) aur fixes ke liye test likhe (`src/tests/cloudPalmCheck.test.tsx`, 9 tests).
- **Browser aur camera nahi khul sake** (cloud machine par koi Chrome / Playwright browser nahi). 360 / 414 / 800 px,
  Extra large, themes, camera, 3D hand maine **aankh se nahi** dekhe; sirf code aur tests se. Phone par ek baar
  dekhna baaki hai.

## Checklist
| # | Line | Haal |
|---|---|---|
| 1 | Welcome: daayan / baayan haath, camera, gallery, "khud bharein" aage le jaate hain; trust card har theme mein padhne layak | theek (sab `dj-*` rang se) |
| 2 | Scan screen: camera mana / na ho to gallery; mute aur auto yaad rahein; chhodne par camera band | sudhara: "camera khul raha hai…" ke beech wapas jaane par camera baad mein khulkar **chalu reh jaata** tha (light jalti rehti). Ab band hota hai. Photo padhte waqt wapas jaane par bhi reading ab nahi judti. Mute / auto yaad rehte hain (theek) |
| 3 | Har item ka source: photo / aapne chuna / pata nahi sahi; anjaan item kabhi jaana hua na dikhe; item badalne par padhai badle | sudhara: PDF mein angootha, ungli ke sire aur jod "abhi chuna nahi" ke saath bhi ek **maana hua maan** (madhyam, mila-jula) likhte the. Ab "abhi chuna nahi". Screen par theek tha |
| 4 | Chhah option (rekha, parvat, banavat, chinh, jodi, report): har chip khule, pichhla / agla kram se, card ki baat padhai jaisi | theek. sudhara: Odia mein option card ki ginti angrezi ank (3/7) mein thi, ab Odia ank |
| 5 | Sources: har arth mein granth aur jagah; aayu, rog, santaan nahi; arth na badlein | theek (test: har rekha / parvat ka granth aur jagah teeno bhasha mein; hath ke beech ka hissa jaan-boojh kar bina arth). Koi arth nahi badla |
| 6 | 3D haath: ghoome, sirf jaane hue item, WebGL na ho to sthir chitra | sudhara: WebGL na ho to "3D hasth load ho raha hai…" **hamesha** chalta rehta tha, kuch nahi dikhta. Ab sthir haath ka chitra aur ek line teeno bhasha mein. 3D ke 5 chhote view button ab 44 px tap area (dikhawat wahi) |
| 7 | PDF (2 page) aur card: screen jaisa, kuch kata nahi, teeno bhasha, lamba naam | sudhara: PDF mein bina space ka lamba naam sheet se bahar ja sakta tha; ab tootkar agli line. Card ka naam pehle se chhota hokar fit hota hai (theek) |
| 8 | Purani padhai: khulein, mitein, zyada se zyada 12, photo sirf phone par | theek (test: 12 se zyada nahi). **jodaa (owner ki haan)**: "sab mitao" ab pehle "पक्का?" poochta hai |

## Owner ki haan se joda gaya feature (19 Dec 2026)
**Local Claude Code ke liye:** maine owner Abhi se poocha, unhone 19 Dec ko seedhe haan kaha (voice call par), isliye
CLOUD_KAAM.md ka "naya feature mat jodo" niyam **sirf is ek cheez** ke liye chhoda:
- **"Sab mitao" se pehle pakka karna**: Purani padhai mein "सारी पढ़ाई और फोटो मिटाएँ" dabane par ab kuch nahi mitta;
  ek laal box aata hai "N पढ़ाई और उनकी फोटो इस फ़ोन से हमेशा के लिए मिट जाएँगी। पक्का?" (teeno bhasha) aur do button:
  "हाँ, सब मिटाएँ" (tabhi mitta hai) aur "नहीं, रहने दें". Code: `HistoryTool` (`PalmTools.tsx`). Test: `cloudPalmCheck.test.tsx`.

## Theek ki gayi galtiyan (ek line har)
1. Scan band karne par der se khula camera turant band (`PalmScanScreen` `alive`).
2. Scan band karne ke baad padhi gayi photo reading nahi banti.
3. WebGL na ho to 3D jagah par sthir haath + line, "loading" hamesha nahi.
4. 3D view buttons ka tap area 44 px.
5. PDF: na chune gaye angoothe / sire / jod par "abhi chuna nahi".
6. Odia option card mein Odia ank.
7. PDF par lamba naam toot kar likha jaata hai.

## Baaki (aur kyon)
- Hindi mein Palm page 0-9 ank likhta hai (`readingSummary` jaan-boojh kar), jabki baaki app Hindi mein Devanagari ank. Ek niyam tay karein.
- CLOUD_KAAM kehta hai "page par disclaimer nahi", par Palm par 18 Dec ko aapke kehne par notice (trust card) rakha gaya. Maine nahi hataya; aap tay karein.
- `PalmHero3D.tsx` mein `usePalmCamera` (front camera) kahin use nahi hota. Hataana safai hai, galti nahi; chhoda.
- 3D haath reduced motion mein bhi apne-aap ghoomta hai; band karne ka button hai.

## Behtar banane ke 8 vichar (sabse kaam ka pehle)
1. Ek-ek purani padhai mitane ka button ("sab mitao" ka "pakka?" ab jud gaya).
2. Do padhai (daayan / baayan haath ya do tareekh) aamne-saamne dekhna.
3. Scan ke baad har rekha par "kya yeh sahi hai? haan / badlo" ka chhota kram, taaki anumaan jaldi pakka ho.
4. PDF mein photo par rekhaon ka chitra (sirf jo photo ne dekha).
5. Reduced motion mein 3D haath apne-aap na ghoome.
6. Card par "kaun se granth" ke saath QR se Sources page.
7. Purani padhai mein tareekh ke saath haath ki chhoti photo badi karke dekhna.
8. Hindi ank ka ek niyam poore app mein.

## Free / ad / paid (sujhav, koi rakam nahi)
Scan ke beech koi ad nahi.

| Feature | Sujhav |
|---|---|
| Welcome, haath chunna, trust card, sources | free |
| Camera scan / gallery / khud bharein | free |
| 7 rekha, unke granth ke arth | free |
| 9 parvat | free |
| Haath ki banavat, angootha, ungliyan | free |
| Chinh aur Brihat Samhita ke chinh | free |
| Jodi (Kundali Milan ka link) | free |
| 3D haath | free |
| WhatsApp card | free |
| 2-page PDF report | one ad; bina chhaap paid |
| Purani padhai (12) | free |

## Tests
- `npx tsc --noEmit`: theek
- `npx vitest run`: 169 files, 1117 tests pass (pehle 1107; 10 naye, pakka wala milakar)
- `npm run build`: theek (sirf purani chunk-size chetavni)
