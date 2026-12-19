# Dhyan (Meditation) page: cloud check (19 Dec 2026)

Branch `cloud/meditation-check` (base `feature/greeting-prices`). CLOUD_KAAM.md task 2.

## Kya check kiya, kya nahi
- Code poora padha (`CalmStudio.tsx`, `MeditationPhoneHome.tsx`, `BreathOrb3D.tsx`, `DhyanaHistoryCard.tsx`,
  `DhyanaCertificateModal.tsx`, `ViralDhyanaCardModal.tsx`, `core/meditation/*`) aur jo test pakad sakta hai uske
  liye test likha (`src/tests/cloudMeditationCheck.test.tsx`, 8 tests).
- **Browser nahi khul saka** (cloud machine par koi Chrome / Playwright browser nahi). 360 / 414 / 800 px, Extra large,
  dark / light theme, aawaz aur 3D orb maine **aankh ya kaan se nahi** jaanche; sirf code aur tests se. Phone par ek
  baar dekhna baaki hai.

## Checklist
| # | Line | Haal |
|---|---|---|
| 1 | Breath orb: har abhyas ke apne second; shabd aur orb ek saath badlein; start / pause / stop; 3D Lite / reduced motion mein bhi guide | theek: shabd, ginti aur orb ek hi state se chalte hain. 3D na chale to sthir gola + shabd rehte hain. Note: reduced motion mein bhi orb ghoomta hai (sirf sajavat), guide par asar nahi |
| 2 | Apna shvas kram: seema, save, chune hue second | theek (test) |
| 3 | Guide: har step teen bhasha mein | theek: 10 abhyas, steps / labh / aasan teeno bhasha mein barabar (test). sudhara: Kapalabhati ki chetavni mein "hernia" sirf English mein tha, ab or / hi mein bhi |
| 4 | Goals aur timer: screen band hone par bhi sahi second par khatam; ghanti ek baar; minute aaj mein ek baar | sudhara: timer har second "1 ghatao" se chalta tha; screen band hone par phone timer rok deta hai, to timer der se khatam hota. Ab ghadi se (shuru + samay) ginta hai; wapas aate hi sahi samay. Ghanti aur minute ek hi baar (theek) |
| 5 | Visuals: khule, chale, back se band, band hone par kaam roke | sudhara: phone par tool screen orb ko dhak leti thi phir bhi 3D orb har frame banta tha (battery). Ab dhaka ho to frame nahi banta |
| 6 | Aaj aur graha: sujhav vaar ke hisaab se; graha dhyan saved Kundali se, na ho to saaf bataye, banaya hua chart nahi | sudhara: Kundali mein janm sthan (lat / lon) na ho to chart top bar ke shahar se ban jaata tha (jhootha chart). Ab janm sthan na ho to "aaj ke nakshatra ka swami" aur Kundali bharne ki line. Note: "aaj ka sujhav" tithi se hai, vaar se nahi |
| 7 | Sounds aur tones: chale, mile, volume, page chhodne par band; Hz / healing / proven kahin nahi | theek: page chhodne par sab band; koi Hz / healing / proven shabd nahi |
| 8 | Journey aur itihas ("मेरा ध्यान"): minute, din, streak = saved seconds | sudhara: page par aaj / kul minute `round` se (30 sec = 0 min) aur itihas card par 1 min aata tha; ab dono ek jaise. Page khula rehte din badle to streak dobara gini jaati hai |
| 9 | Share card aur certificate: sahi sankhya, kuch kata nahi; bina abhyas certificate nahi | sudhara: card par "X minute dhyan poora" mein X timer ki setting thi (10), chahe kuch na kiya ho; aur dhvani na bajane par bhi "ॐ नाद" likha aata. Ab aaj ke asli minute, dhvani na ho to "मौन"; 0 minute par card share / save nahi. WhatsApp line mein "min", "d" ab teeno bhasha mein. Certificate bina abhyas nahi banta (theek) |

## Theek ki gayi galtiyan (ek line har)
1. Timer ghadi se ginta hai (`core/meditation/dhyanaTimer.ts`), screen band hone ke baad bhi sahi second par khatam.
2. Aaj / kul / 7 din ke minute itihas card jaise (`dhyanaMinutes`).
3. Streak aur 7-din bar din badalne par dobara gine jaate hain.
4. Share card: aaj ke asli minute; 0 par share / save band.
5. Share card: na bajayi dhvani "ॐ नाद" nahi dikhti; "मौन" likha aata hai.
6. Graha dhyan: janm sthan na ho to chart nahi banta (top bar ka shahar janm sthan nahi maana jaata).
7. Kapalabhati chetavni teeno bhasha mein barabar (hernia).
8. Dhaka hua 3D orb frame nahi banata (`BreathOrb3D` `paused`).

## Baaki (aur kyon)
- Saans ka orb bhi tick se chalta hai; screen band hone par ruk jaata hai aur wahin se chalta hai. Yeh live guide hai,
  isliye theek maana; minute sirf poora hone par judte hain.
- "Aaj ke liye sujhav" tithi se hai, vaar se nahi. Badalna naya content hoga.
- Reduced motion / 3D Lite mein orb ki sajavati ghoomna band karna: chhota sudhar hai par `core/ui/appearance` ke niyam
  se judta hai; local session dekhe.
- Graha card: naam khali ho to "’s Kundali" jaisa adhoora naam aa sakta hai (chhoti baat).
- Daam wale button (₹19 / ₹29 / ₹49 / PRO ₹499) abhi free mode mein chhupe hain; daam nahi chhue.

## Behtar banane ke 8 vichar (sabse kaam ka pehle)
1. Saans ke abhyas ke beech screen jagi rahe (wake lock), taaki orb na ruke.
2. Adhoora chhoda abhyas bhi (jitne minute hue) itihas mein jode, "adhoora" nishan ke saath.
3. Reduced motion mein orb sirf bada / chhota ho, ghoome nahi.
4. "Aaj ke liye sujhav" mein vaar ka bhi ek vaakya.
5. Timer khatam hone par phone notification (Android), jab app band ho.
6. Ready plan chunte hi timer bhi shuru karne ka ek button.
7. Apne shvas kram ke 2-3 naam se save hone wale kram.
8. Itihas mein har abhyas ka naam (kaunsa kitni baar).

## Free / ad / paid (sujhav, koi rakam nahi)
Dhyan ke beech koi ad nahi.

| Feature | Sujhav |
|---|---|
| Breath orb + 4 free abhyas | free |
| Baaki 6 abhyas | one ad (abhyas se pehle) ya paid |
| Apna shvas kram | free |
| Guide (vidhi, labh, aasan) | free |
| Ready plans: tanav kam, brahma muhurt | free |
| Ready plans: gehri neend, graha shanti | paid ya one ad |
| Timer 3–30 min | free |
| Timer 45–60 min + ant mein dhvani dheere band | paid |
| Har 5 min ghanti | free |
| Drishti: orb | free |
| Drishti: deep, yantra, chakra | one ad ya paid |
| Aaj ka din | free |
| Graha dhyan (Kundali se) | one ad |
| Navgraha ke 9 swar | paid |
| Graha dhyan PDF | paid |
| Prakriti dhvani (barish, Ganga, jungle, tanpura, bowl) | paid |
| ॐ naad, mandir ghanti, 4 free swar | free |
| Baaki swar | one ad ya paid |
| Sankalp aur dhara, mera dhyan | free |
| WhatsApp card | free |
| Dhyan certificate PDF | one ad; bina chhaap paid |

## Tests
- `npx tsc --noEmit`: theek
- `npx vitest run`: 169 files, 1115 tests pass (pehle 1107; 8 naye)
- `npm run build`: theek (sirf purani chunk-size chetavni)
