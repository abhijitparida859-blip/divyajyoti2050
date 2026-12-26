# Calendar page ki jaanch (25-26 Dec 2026, cloud session)

Branch: `cloud/audit-calendar`, draft PR #61. Design waisa hi hai, koi feature hataya nahi. Daam, taale, ads aur `android/` ki koi line nahi chhui.

## Kya galat tha, ab theek

| Kahan | Pehle | Ab |
|---|---|---|
| Shubh din aur "Mo rashi" | ek hi jagah ki do alag list (Puri 2027: 74 aur 36 vivah din) | dono mein wahi din |
| "Mo rashi" ke ank | chhupa hua score, "Very good" | score nahi; tareekh ke kram mein, rashi dene par "Aapke liye shubh" ya "Madhyam" |
| Chautha Chandra | theek gina jaata tha | 4, 8, 12 Chandra aur bura tara hat jaata hai |
| Dev Uthani ke baad ke vivah | 10, 11, 15, 16 Nov 2027 gayab | hain (Odisha chhod kar, wahan ki list mein nahi) |
| Odisha ke vivah | uttar Bharat ka niyam | Odia panji ka niyam |
| Tamil Nadu, Puducherry ke vivah | uttar Bharat ka niyam | Tamil panchang ka niyam |
| Griha pravesh | Odisha aur Tamil Nadu mein Dhanu maas (Margazhi) mein bhi, Kerala mein Kumbham mein bhi | un mahino mein nahi |
| Bhoomi puja | chhapi list ke 17 din mein se 3 | 15 |
| Din ka card | khaane mein Purnima, card par Pratipada, koi wajah nahi | "suryoday par ... thi" ki line |
| Sankalpa | gotra khali to apne aap Kashyapa | "Amuka", aur note ki tithi suryoday ki hai; "maas" do baar likha tha, ek baar |
| Subah, dopahar, shaam ke shabd | 4 alag table | ek table (Srimandir ke samay bhi) |
| "Mo rashi" ka samay aadhi raat ke paar | "09:21 - 06:47 AM" | "09:21 AM - 06:47 AM (3 tareekh ko khatam)" |
| Poore din ka muhurat | "06:23 - 06:23" | "saara din aur raat, 27 tareekh 06:23 tak" |

## Data: kis list se milaya

| Kya | List | Mila |
|---|---|---|
| Odisha vivah 2027 | teen Odia list (Kohinoor-Radharaman se smaranika, calendarodia, calendarkohinoor) | teeno jis par ek hain woh 29 mein 29 (pehle 21) |
| Odisha vivah 2024, 2025, 2026 | smaranika, jantrajyotisha | 42/42, 50/54, 33/34 |
| Tamil vivah 2026, 2027, 2024 | oneindia, tamildot, wedmegood | 52/55, 60/63, 52/58 |
| Delhi vivah 2027 | Drik aur saathi listein | 87/96 |
| Maharashtra, Gujarat, Bengal, Telangana 2027 | wahan ki listein | 79/91, 71/84, 75/88, 67/82 |
| Bhoomi puja 2027 | KundliGPT, GaneshaSpeaks | hamare 24 mein 24 badi list mein |

Hamare din list se zyada bhi hain (jaise Odisha 2027 mein 89), kyunki listein khud kai achhe din chhod deti hain aur wajah nahi batati.

## Jahan listein khud alag hain ya kam milti hain (page par likha hai)

- Odisha vivah 2027: ek list mein 38 din, ek mein 63, ek mein 76.
- Odisha griha pratishtha: chhapi panji ke 19 din mein se app mein sirf 3. Unka niyam alag hai (Punarvasu, Pushya, Swati, Shravana jaise nakshatra). Do saal ki list se niyam pakka nahi nikla, isliye nahi badla; page par saaf likha hai.
- Odisha brata ghara: chhapi 26 mein se app mein 6. Bhoomi puja (gruharambha): 9 mein se 3.
- Griha pravesh, baaki rajya: Drik Panchang aur VedicFeed Kharmas ke din dete hain (18, 19, 30 Dec 2026), KundliGPT Kharmas mein shuruaat rok deta hai. Din rakhe hain, page par likha hai.
- Tamil griha pravesh: list ke 24 mein se 10; Aavani aur Aippasi ke din app mein nahi.
- Kerala vivah: app uttar Bharat ka niyam leta hai, chhapi list se 14 mein 4 milte hain.
- Janeu aur vyapar: chhapi listein aapas mein 2 se 4 guna alag.
- Sona, paisa jama, yatra: kisi chhapi list se mila nahi, page par upar likha hai.
- Smaranika ki July 2027 ki tareekh uski July 2026 ki nakal hai (vivah, brata aur griha teeno), isliye nahi li.

Guru Simha ka niyam sirf Odisha mein: Bengal aur Gujarat ki 2027 ki listein 25 Jan se pehle bhi vivah deti hain.

## Test aur dekha hua
- Naye main (daam wala, 5e5057c) ke saath: 1,794 mein 1,794 test paas, type check aur build theek. `cloud/phone-speed` aur `cloud/home-widget` se koi takraav nahi.
- Khol kar dekha: Odia (Puri), English (Kochi), Hindi (Dilli); Divya Raat aur Kamal rang, sabse bade akshar. Baaki 7 rang sirf `themeColours` test se.

## Nahi dekha
- Asli phone, 360 aur 414 px (mera browser 500 se chhota nahi hota), asli printer, 3D Chand ghoomta hua.
- Puja samagri aur vidhi ke source (agla kaam: mantra aur puja path). Srimandir ke samay page par "anumanik" likhe hain.

## Milan aur Planner
- Milan ka code nahi chhua, par uske vivah din isi list se aate hain, to wahan bhi din badlenge (Odisha, Tamil Nadu, November).
- Milan chautha Chandra ab bhi theek maanta hai (`coupleWeddingDays.ts`), aur Milan aur Planner mein samay ke shabd ki apni table hai.

## Developer ke liye (English)
- `samskaraMuhurta.ts` holds every rule. `localAlmanacOf(state)` picks `ODIA_VIVAHA` or `TAMIL_VIVAHA`; the rest use `RULES`.
- `muhurta_finder_engine.ts` has no day rules of its own for ceremonies: it reads the same windows. Gold, travel and finance are `TRADITION_RULES`.
- `moonHouse.ts`: 4th, 8th, 12th Moon and bad Tara. `core/ui/dayPart.ts`: the only table for the words of the day.
- Printed lists: `src/tests/fixtures/publishedStateLists.ts`; tests `samskaraStates`, `moonHouse`, `calendarPageAudit`.
