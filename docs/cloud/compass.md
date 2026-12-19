# Compass (poori screen) — cloud check, 19 Dec 2026

Abhi ne ek aur chhota page check karne aur compass ki sui (needle) ka lag theek karne ko kaha. Push aur draft PR
par unhone 19 Dec ko likh kar haan kaha. Ye page CLOUD_KAAM.md mein kisi session ke naam nahi tha, isliye sirf
compass ki files badli: `src/components/compass/`, `src/core/ui/compass.ts`, naya test
`src/tests/cloudCompassCheck.test.tsx`. Koi naya feature nahi, koi daam nahi, merge nahi.

## Kya check kiya, kya nahi
- Browser / phone yahan cloud mein nahi chalta. Screen par kuch nahi dekha; code padh kar aur tests se check kiya.
  Phone par sui ab kaisi chalti hai, ye phone par dekhna baaki hai.
- Android ka sensor code (`MainActivity.java`) sirf padha, badla nahi (`android/` mana hai).

## Checklist
| Cheez | Haal |
|---|---|
| More (Services) menu mein tile | theek: "पंचांग व मुहूर्त" group, 5th tile "कंपास"; tap par menu band, compass khulta hai |
| Sui ka lag | sudhara (neeche) |
| 0/360 par ulta ghoomna | theek: running angle, `angleStep` |
| Sensor na ho / http / computer | theek: teen bhasha mein sahi wajah; "phir koshish" sirf jahan kaam aaye |
| Back / Esc / close (44 px) | theek |
| Page chhodne par sensor band | theek: JS listener hat-ta hai; Android `onPause` par sensor band karta hai |
| Phone tedha / 8-shape note | sudhara: light theme mein rang |
| Disha par tap | sudhara: live sui mein tap kuch nahi karta tha |
| Aaj yatra: disha-shool, yogini, upay | theek: wahi rule jo Panchang card mein (`computeYatraDisha`) |
| Teen bhasha, Odia/Hindi ank | theek |

## Galtiyan sudhari
1. **Sui ka lag.** Wajah teen thi:
   - har sensor reading par sui sirf 25% aage badhti thi (`SMOOTHING = 0.25`); Android ~16 reading/second deta
     hai, to 90° ghumane par lagbhag 1 second lagta tha;
   - sui sirf reading aane par hilti thi, beech mein khadi rehti thi, isliye jhatke se chalti thi;
   - har reading par poora compass dobara banta tha (72 lakeerein, 12 ank, 8 disha, neeche ka card).
   Ab sui screen ke har frame par seedhe ghoomti hai, React ke bina (`requestAnimationFrame`,
   `useCompass(true, onFrame)`), aur ~80 ms mein pakad leti hai (90° mod lagbhag 0.36 second). Degree ka number
   aur card ~8 baar/second badalte hain; lakeerein aur disha `useMemo` mein hain. Sui ruk jaye to loop bhi ruk jata hai.
2. Live sui ke waqt 8 disha "button" the par tap kuch nahi karta tha (card phone ke saath chalta hai). Ab button sirf
   ruke hue (north-up) chakra par hain, jahan tap card badalta hai.
3. "Phone sapaat pakdein" aur "8 ke aakar mein ghumayein" note accent rang mein the; light theme mein ~3.4:1.
   Ab text `text-dj-text`, accent border ke saath.

## Galtiyan baaki (meri files ke bahar)
- Android sensor `SENSOR_DELAY_UI` (~16/second) par chalta hai (`MainActivity.java`). `SENSOR_DELAY_GAME` se sui aur
  taaza hogi. `android/` mana tha. Local session dekh le.
- "मध्यम" ka rang (`VERDICT.medium.text = text-dj-accent`, `panjika/YatraDishaCard.tsx`) safed card par light theme
  mein ~4.5:1 ke kareeb. Panjika ki file, local session ki.

## Sujhav (sirf idea)
1. Live sui mein bhi disha par tap se 5 second us disha ka card, phir wapas phone ki disha.
2. Har 45° par halka vibration, setting se band.
3. Ruke chakra par neeche ke ank bhi seedhe padhne layak.
4. Chhota calibration screen: 8-shape ka animation.
5. True north ka option (sheher ke hisaab se), abhi sirf magnetic north.
6. Vastu ke liye ek tap par degree yaad rakhna.
7. Keyboard ke liye disha par focus ring.
8. Tablet par chakra thoda bada.

## Free / ad / paid
Owner ka faisla (19 Dec): compass par sirf neeche chhota banner, full-screen ad nahi. Mera sujhav bhi yahi: compass,
degree, 8 disha, aaj ki yatra disha free. Upar ke idea 5, 6 baad mein, owner ki marzi.

## Tests
- `npx tsc --noEmit`: ok
- `npx vitest run`: 169 files, 1114 tests pass (7 naye: `cloudCompassCheck.test.tsx`)
- `npm run build`: ok (sirf purani chunk-size warning)
