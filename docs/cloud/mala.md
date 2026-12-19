# Mala page: cloud check (19 Dec 2026)

Branch `cloud/mala-check` (base `feature/greeting-prices`). CLOUD_KAAM.md task 1.

## Kya check kiya, kya nahi
- Code poora padha (`DigitalMala108.tsx`, `MalaPhoneHome.tsx`, `AnushthanaPanel.tsx`, `JapaHistoryCard.tsx`,
  `JapaCertificateModal.tsx`, `ViralJapaCardModal.tsx`, `core/japa/*`) aur har line ke liye test likha
  jahan test pakad sakta hai (`src/tests/cloudMalaCheck.test.tsx`, 10 tests).
- **Browser nahi khul saka** (cloud machine par koi Chrome / Playwright browser nahi hai). Isliye 360 / 414 /
  800 px, Extra large text, dark / light theme aur screen par aawaz maine **aankh se nahi dekhe**. Yeh sab
  sirf code padh kar aur tests se jaancha. Phone par ek baar dekhna baaki hai.

## Checklist
| # | Line | Haal |
|---|---|---|
| 1 | Counter card: 1 tap = 1; 108 tap = 1 mala; target par rukta hai; restart aaj ka total nahi mitata | sudhara: 1008 ke round mein mala sirf 1008 par (9 ek saath) judti thi; ab har 108 par 1 judti hai (500 par rukne se 4 mala bachi rehti hain). Baaki theek |
| 2 | Auto-count: start, pause, speed, screen hatakar wapas; double / gum nahi | theek (count sirf ek jagah se hota hai). Note: screen band hone par phone timer dheema / band karta hai, to auto-count bhi ruk kar wahin se chalta hai |
| 3 | Aaj / mala / streak: sahi; aadhi raat ke baad; ek din chhuta to streak khatam; app band karne par bache | sudhara: aadhi raat ke baad pehle 1 minute tak "aaj" ka count kal ki file mein jaata tha, history mein aaj ki; ab dono naye din mein. Page khula rehte din badle to streak dobara gini jaati hai |
| 4 | Mantra: aaj ke mantra vaar ke hisaab se; search teen bhasha mein; har mantra khulta hai; apna mantra jodna / badalna / hatana | theek: aaj ke mantra vaar, nakshatra, hora se; sab 38 mantra teen bhasha mein khulte hain (test). **jodaa (owner ki haan)**: apna mantra ab edit hota hai. **baaki**: library mein search nahi (naya feature, nahi joda) |
| 5 | Path: 360 px / Extra large par shlok nahi kat'ta; next / previous | sudhara: reader ka mantra naam ek line mein kat jaata tha, ab 2 line. A- / A / A+, Mula / Full, speed, +sec buttons 44 px se chhote the, ab 44 px |
| 6 | Sankalpa: khali naam / gotra = "अमुक" note ke saath; bhara naam teeno bhasha mein; tareekh, tithi, jagah aaj ki aur top bar ki | theek |
| 7 | Anushthan: shuru, din judna, poora, hatana; din aur antim tareekh sahi | sudhara: poora hone ke baad bhi vow mein jap aur din judte rehte the (12/11 din); ab poora vow aur nahi leta. **baaki**: antim tareekh kahin dikhti hi nahi (naya feature) |
| 8 | Itihas ("मेरा जप"): 30 din / 12 mahine ke bar = din ke count ka jod | theek |
| 9 | Mala aur dhvani: turant badle, yaad rahe, page chhodne par band | sudhara: bead click aur ghanti yaad nahi rehti thi, ab rehti hai. Tanpura / hum jaan-boojh kar khud chalu nahi hote. Page chhodne par sab band (theek). Sound buttons 44 px kiye |
| 10 | Japa card aur certificate: sahi count aur naam, kuch kata nahi; kuch na gina ho to certificate nahi | sudhara: certificate par aaj ke **sab** mantron ka jod us ek mantra ke naam se aata tha, aur card par **target** (108) "poora hua" likh deta tha chahe 0 gina ho. Ab dono par us mantra ka aaj ka asli count. 0 par card share / save nahi hota. Certificate se "Certified / Verified / प्रमाणित" shabd hataye |

## Owner ki haan se joda gaya feature (19 Dec 2026)
**Local Claude Code ke liye:** maine owner Abhi se poocha, unhone 19 Dec ko seedhe haan kaha (voice call par), isliye
CLOUD_KAAM.md ka "naya feature mat jodo" niyam **sirf is ek cheez** ke liye chhoda:
- **Apne mantra ka edit**: "ନିଜ ମନ୍ତ୍ର / अपना मंत्र / My own mantra" ki list mein har mantra ke aage pencil button.
  Dabane par form bhar jaata hai, "बदलाव सहेजें" se wahi mantra badalta hai (id, jagah aur tareekh wahi; koi ad nahi,
  naya entry nahi), "रद्द करें" se wapas. Mala par naya text turant aata hai. Code: `replaceCustomGuruMantra`
  (`core/japa/anushthanaEngine.ts`), `AnushthanaPanel` `onUpdateCustomMantra`. Test: `cloudMalaCheck.test.tsx`.
- Library search abhi bhi **nahi** joda.

## Theek ki gayi galtiyan (ek line har)
1. 1008 target: mala har 108 par judti hai (`core/japa/japaCount.ts` `malasEarned`).
2. Aadhi raat: count usi pal ke din mein jaata hai (today, history, vow, sab ek din).
3. Streak page khula rehte din badalne par dobara gini jaati hai.
4. Poora hua vow aur jap / din nahi leta (`addJapaToVows`).
5. Certificate aur card: us mantra ka aaj ka asli count (naya chhota store `divyajyoti_japa_today_by_mantra_v1`, sirf aaj ki tareekh).
6. Card 0 count par share / download band, saath mein ek line teen bhasha mein.
7. Card ki line "१०८ जप संकल्प पूर्ण" hamesha likhi jaati thi; ab asli sankhya.
8. Certificate: "Verified Mantra Count", "प्रमाणित", "DivyaJyoti Certified Record" hataye (niyam: koi certified daawa nahi).
9. Bead click / ghanti yaad rehti hai (`divyajyoti_mala_sounds_v1`).
10. 44 px se chhote buttons: reader, sounds, eyes-closed "बाहर", library chips, card theme chips, bade screen ke buttons.

## Baaki galtiyan (aur kyon)
- Library search, vow ki antim tareekh: naye feature, niyam ke hisaab se nahi jode.
- Vaar civil din se (raat 12 baje) badalta hai, jabki hora suryoday se. Subah 4 baje "Somvar ka mantra" + "Ravivar ki hora" dikh sakta hai. Panchang ka niyam aap tay karein.
- Auto-count aur "apni aawaz 108×" ek saath chalu karein to dono ginte hain (ek jap do baar). Ek chalu ho to doosra rokna behtar hoga.
- Certificate par or / hi aashirvad mein "आरोग्य" (sehat) hai, English mein nahi. Shabd badalna mantra / meaning jaisa hai, isliye nahi chhua.
- Certificate sheet ke 9-10 px akshar sirf PDF / print sheet par hain (screen ka UI nahi), isliye nahi badle.
- Card ka parda `backdrop-blur-sm` hai; Mala ki blank-screen galti blur se thi. Phone par ek baar dekh lein.
- Naya chhota store (`divyajyoti_japa_today_by_mantra_v1`) backup list mein nahi hai, "aaj ke chants" ki tarah. Backup mein chahiye to `core/backup/backupData.ts` (local session) mein jodna hoga.

## Behtar banane ke 8 vichar (sabse kaam ka pehle)
1. Library mein search (teeno bhasha + English spelling).
2. Apne mantra ka edit (ab jod diya, owner ki haan).
3. Vow card par antim tareekh aur "aaj kitna baaki".
4. Auto-count chalu ho to voice loop band (ya ulta), taaki ek jap ek hi baar gine.
5. Target par pahunch kar aankh-band screen par halki vibration ke saath "poora" ka bada sanket (abhi taps chup-chaap ruk jaate hain).
6. Vaar suryoday se badle (Panchang jaisa), hora ke saath mel.
7. Tanpura / hum ka volume slider.
8. Mantra ke hisaab se din ka count history card mein bhi.

## Free / ad / paid (sujhav, koi rakam nahi)
Jap, dhyan ya scan ke beech koi ad nahi.

| Feature | Sujhav |
|---|---|
| Counter, 108 ring, tap, target, restart | free |
| Auto-count (prana pacer) | free |
| Aankh-band jap screen | free |
| Aaj ke mantra | free |
| Sab mantra (library) | free |
| Apna mantra: pehla | free |
| Apna mantra: doosra aur aage | one ad (jap se pehle) |
| Path reader + auto-scroll | free |
| Viniyoga | free |
| Sankalpa | free |
| Anushthan: pehla vow | free |
| Anushthan: ek saath doosra vow | one ad |
| Mera jap (itihas) | free |
| Mala: Rudraksha, Tulasi | free |
| Mala: baaki 4 | paid (ya one ad) |
| Dhvani: bead click, ghanti | free |
| Dhvani: tanpura, hum, apni aawaz 108× | paid |
| WhatsApp japa card | free (app ka prachar hota hai) |
| Japa certificate PDF | one ad; bina chhaap wala paid |

## Tests
- `npx tsc --noEmit`: theek
- `npx vitest run`: 169 files, 1119 tests pass (pehle 1107; 12 naye, edit ke 2 milakar)
- `npm run build`: theek (sirf purani chunk-size chetavni)
