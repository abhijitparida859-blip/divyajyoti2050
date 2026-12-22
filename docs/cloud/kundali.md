# Kundali page: jaanch report (cloud, 21 Dec 2026, branch `cloud/kundali-check`)

App ko user ki tarah chalaya: 22 tool, Hindi / Odia / English, 360, 390 aur 800 px, "Extra large" text,
dark (Divya Raat) aur light (Chandan Kesar, Gangajal) theme. Janm: Jagatsinghpur 1995, Cuttack 2019 (Odisha),
Madurai 1988, Chennai 1999 (Tamil Nadu), Amritsar 1972 (Punjab), Kolkata 2003 aur Kolkata 1944 War Time (West Bengal),
New York 2010 (garmi ka samay, EDT).

## Data kis se milaya
- **Swiss Ephemeris 2.10** (pyswisseph, Lahiri, Madhyam Rahu), 8 janm: Lagna 15″ ke andar, graha 1′ ke andar,
  nakshatra aur pada, tithi aur uska swami, yog aur swami, karan, vaar (suryoday se), sab barabar.
- **Ashtakavarga**: BPHS adhyay 66 ki talika maine alag likhi: 8 janm, saaton BAV aur SAV (337) ek-ek bindu barabar.
- **Digbal** (Shadbal): 8 janm, 2 virupa ke andar. Naisargik bal BPHS ke barabar.
- **Mahadasha ki tareekh**: Swiss Moon se 2 din ke andar (app ka Chandra ~17″ alag, isse 1–2 din ka fark).
  Drik / JHora se dasha ki tareekh mein 1 din ka fark dikh sakta hai.
- **Jaimini** (karak, AL, UL, Karakamsha), **KP** (249 sub, Chandra ka sub-lord), **Upgrah** (Dhum, Vyatipat, Parivesh,
  Indrachap, Upaketu), **Gulika**, **Sree Lagna**, **Indu Lagna**: haath se gin kar barabar. Hora / Ghati Lagna 1–2° alag
  (suryoday ki paribhasha ka fark), Mandi 4° alag (shuru / beech ka fark): baaki, sirf likha.
- **Avakhada** (varna, vashya, yoni, gan, nadi, naam akshar): theek.
- **Ghat Chakra**: Date Panchang (jyotishmitramilind.in, "राशींचे घात चक्र", 21 Feb 2025) aur
  sanjayprabhakaran.blogspot.com ("Ghaata Chakra") ki talika, dono barabar.
- **East Indian chakra**: Wikipedia "Kundali (astrology)" aur onlinejyotish.com chart styles.
- **Baladi avastha**: BPHS adhyay 45 (astrobix.com "Baladi Avasthas" ka saar).

## Checklist (CLOUD_KAAM task 2)
1. Naya user: welcome card, namoona, form; bina tareekh / samay / jagah kuch nahi banta: **theek**.
2. Janm sthan, time zone, War Time, videsh (New York EDT): **theek**. Gaon star ki list location thread ka kaam hai, chhua nahi.
3. 6 option, 22 tool, aage / peeche, card ki baat tool se milti hai: **theek**. English mein "1 yogas": **sudhara**.
4. Numbers 5+ chakra se: **theek** (upar). **Sudhara**:
   - "Poorva" (Odisha / Bengal ka default) chakra galat tha: ghar wala, ulti disha, rashi likhi hi nahi thi.
     Ab asli East Indian chakra: Mesh upar beech mein, rashi ulti ghadi disha mein, har khane mein rashi aur bhav.
   - "Uttar" chakra har khane mein bhav ank likhta tha (1, 2, 3…), jabki North Indian chakra mein rashi ank likha jata hai:
     koi bhi "2" ko Vrish padhta. Ab rashi ank.
   - Shadbal: "आवश्यक: ६.५ (४८४ वि)" mein 484 prapt bal tha, aavashyak nahi. Ab dono alag likhe.
5. Phal Granth ke strot: **baaki (aapka faisla)**. Jeevan saar ke "sunehre varsh", naukri ya vyapar, vivah ke saal,
   12 bhav aur jeevan kshetra ke vaakya app ke apne niyam hain, kisi granth ka naam nahi. Swasthya par "sada uttam rahega"
   jaisa vaakya tha: **sudhara** (ab "parampara, swasthya ke liye doctor").
6. Dosh aur upay: **sudhara**: Manglik ab batata hai lagna se ya sirf chandra se, aur "dampatya sukhmay rahega"
   jaisi guarantee hati. Ghat Chakra galat tha (maas, tithi, vaar, nakshatra kai rashiyon mein), "Ghatak Lagna" bina strot,
   aur "health ka dhyan, paisa udhaar mat do" jaise man-gadhant vaakya: ab Date Panchang ke anusaar, ghat rashi purush / stri
   alag, aur parampara ka asli niyam (naya kaam, yatra, mukadma; vivah, upanayan, yagya, teerth par nahi).
   Nadi ke saath "acidity" jaisi swasthya salah: ab sirf parampara ki baat + doctor.
   Ratna: "प्रमाणित शुभ योगकारक", "रोग प्रतिरोधक" jaise shabd hate.
7. Teen PDF, WhatsApp card, saved log: **baaki** (is baar PDF poore nahi padhe; Ghat Chakra aur Avastha ki PDF lines theek kar di).
8. 3D chakra: khulta hai, WebGL na ho to sandesh (pehle se test): **theek**, phone pe nahi dekha.
9. Acharya Studio ka page Kundali PDF mein: **baaki** (aapki haan ke baad).

Aur sudhare: Baladi avastha ke "20% / 5% phal" man-gadhant the: ab BPHS ke shabd (chauthai, aadha, poora, bahut kam, nahi).
"प्रामाणिक / वास्तविक / Authentic" shabd Kundali ke 10 jagah se hate.

Nahi dekha: asli phone, PDF ke sab panne teeno bhasha mein, Odia ki har ek line (sirf Hindi poori padhi, Odia / English
mein jaanch shabd khoje).

## Ideas (sabse kaam ke pehle)
1. Naya design (teen namoone `kundali-check/` mein): Mandal chakra, Patrika, ya Rangeen card.
2. Phal Granth / Jeevan saar: har vaakya ke saath granth ka naam, ya "parampara" likhna, aur bina strot wale hatana (jaise Milan mein).
3. Odia parampara ka chakra (lamba choukor, Mesh neeche beech mein, onlinejyotish ke anusaar) alag vikalp.
4. Tile par chhote live graph: graha bal ki dandi, dasha ki patti, ashtakavarga rang.
5. "Aaj" dasha patti ghar par: kaunsi dasha, kab tak, kitna beeta.
6. Graha chinh: jalta 🔥 hata kar "अस्त" shabd.
7. Tablet (800 px) par chakra bada.
8. Naam ka hindi roop: "Test" → "तेस्त" galat; naam suchi mein jodna.

## Free / ad / paid (sujhav, aap tay karein)
| Feature | Sujhav | Ad |
|---|---|---|
| Chakra, graha, dasha, panchang, avakhada | free | strip sirf tiles ke neeche |
| Shadbal, ashtakavarga, KP, Jaimini | free | strip tool ke neeche |
| Phal Granth, varsh phal | free (strot sudhar ke baad) | ek strip, padhte samay nahi |
| PDF (chhota / varsh / poora) | chhota free, baaki paid pack | kabhi nahi PDF par |
| WhatsApp card | free (app naam ke saath) | nahi |
| Upay va ratna | free | nahi (dar dikha kar bechna nahi) |

## Teen roop (22 Dec 2026, aapka chunav: "Teeno bana do")
Kundali page par "रूप" ke teen button: **Mandal** (pehle se), **Patrika**, **Rangeen**. Pasand phone mein yaad rehti hai
(`divyajyoti_kundali_look_v1`, Drive backup mein bhi).
- **Mandal**: gol rangeen rashi chakra (lagna baayein, rashi ulti ghadi disha, har graha apne asli ansh par), "मंडल चक्र /
  कुण्डली चक्र" se purana chakra bhi; "अभी चल रही दशा" patti (aaj ki safed rekha); rangeen tiles par chhote graph:
  janm ke samay ka chandra, bhav anusaar ashtakavarga, graha bal ki dandiyan, dasha patti, yog, ratna.
- **Patrika**: krem kaagaz, laal syahi, "॥ श्री गणेशाय नमः ॥", naam ki janm patrika, chakra (aapki regional shaili), lagna /
  rashi / nakshatra / dasha, aur 6 option mohar wali panktiyon mein. Kaagaz har theme mein krem rehta hai (chhapi patrika jaisa).
- **Rangeen**: mandal chakra, graha bal (100% = jitna chahiye), dasha patti, 3×2 rangeen tiles.
Jaancha: Hindi dark + light, Odia 360 px "Extra large", English 414 px, tablet 800 px. Asli phone par nahi dekha.
