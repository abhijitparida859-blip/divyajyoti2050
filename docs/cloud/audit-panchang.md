# Panchang page ki jaanch (23-24 Dec 2026, cloud session)

Branch: `cloud/audit-panchang`, draft PR #56. Design waisa hi hai, koi feature hataya nahi. Daam, taale, ads, `android/` aur kitaab ka reader
(`PanchangBookReader.tsx`, panna palatne ki aawaz) chhue nahi.

## Data: kya kisse milaya

Swiss Ephemeris duniya ka maana hua grah-ganit ka program hai; usi se khagol ki har cheez milayi. "Pehle" = main branch, "ab" = yeh branch.

| Data | Source | Kitna milaya | Pehle sabse bada farak | Ab sabse bada farak |
|---|---|---|---|---|
| Suryoday, suryast | Swiss Ephemeris | 36 rajya x 730 din (2026-27) | 2.6 minute | 0.6 minute (minute mein gol karne ka) |
| Chandroday, chandrast | Swiss Ephemeris | wahi 26,280 din | - | 0.6 minute |
| Tithi, nakshatra, yoga, karana ka samapti samay | Swiss Ephemeris | wahi 26,280 din | tithi 1.55 minute | 0.21 minute |
| Rahu Kaal, Yamaganda, Gulika, Abhijit | din ke hisse, Swiss Ephemeris ke suryoday se | wahi 26,280 din | - | 1 minute |
| Upar ki sab cheezein, door ke saal | Swiss Ephemeris | 1950, 1975, 2000, 2040, 2050, 2075, 2100: 36 rajya, 4,032 din | - | suryoday 0.6, tithi 0.25 minute |
| Lagna badalne ka samay | Swiss Ephemeris | 5 jagah, 2026 ke 3,191 lagna | - | 1 minute |
| Grahon ka rashi badalna | Swiss Ephemeris | Dec 2025 se 2028 | Shukra 68 minute | Shukra 3, Guru 4, Shani 20 minute; tareekh sab sahi |
| Vakri / margi | Swiss Ephemeris | 2025-28 | - | 6 minute |
| Panchak, Bhadra, Gand Mool | Swiss Ephemeris | 120 + 500 + 180 baar | - | 0.2 minute |
| Panchak ke naam (Raj, Rog, Agni, Chor, Mrityu) | smartpuja.com ki 2026 list | saal ke sab 13 | - | sab 13 naam aur samay wahi |
| Sankranti | Swiss Ephemeris | 1900 se 2150 | - | 0.7 minute |
| Sikkim-Ladakh ka Tibbati calendar | alag se likha doosra hisaab, aur chhapi Sikkim / Ladakh list | 90,360 din, 25 chhapi tareekhein | kai tyohar galat din | sab wahi |
| Hora, Choghadiya, raat-din ki lambai, agle din se mel | aapas mein | 36 rajya x 57 din (2,052) | raat ki aakhri hora agle suryoday se 1 minute alag | 0 |

**Tyohar aur vrat** in chhapi liston se milaye: Drik Panchang New Delhi 2026 (poori list), Drik Odia 2027, Bharat sarkar ki chhutti list 2027 (DoPT),
Odisha sarkar 2027, Sikkim sarkar 2025-26, hindupad aur hindu-blog 2027. 2027 mein Ekadashi 24/25 (Pausha Putrada par app 19 Jan, Smarta 18 Jan;
page par likha hai), Pradosh 25/25, Sankashti 12/12, Masik Shivaratri 12/12. Saath mein har rajya ke 347 tyohar 2010-2032 mein gine: ek saal mein
na gayab, na do baar.

**100% kab nahi kaha ja sakta:** neeche "Jahan chhapi listein hi alag hain" mein jo naam hain, wahan ek jawab sabka nahi hai. Har rajya ki apni
chhapi panji maine nahi dekhi; 36 mein se jinki sarkari ya chhapi list upar hai, wahi seedhe mili hain, baaki niyam se nikle hain.

## Har tool

| Tool | Haal |
|---|---|
| Pehli screen (tithi, abhi ka samay, suryoday, nakshatra) | theek; data sudhara |
| Poora Panchang, paanch ang | sudhara: ghati-pal ab page aur kitaab mein ek |
| Rahu Kaal aur muhurat | sudhara: har guruvar Vijaya Muhurta poora Rahu Kaal mein hota hai, ab saaf likha aata hai |
| Choghadiya | theek |
| Hora | sudhara: raat ki aakhri hora theek agle suryoday par khatam |
| Dainik lagna | theek |
| Panchak, Bhadra, Gand Mool | theek |
| Dishashool, Yogini | theek (niyam parampara ke hain) |
| Aaj ke niyam, Gita shloka | theek |
| Rashifal, Ghata chakra, Sade Sati | theek; rashi badalne ka minute ab har card par ek |
| Aakash, Chand, Navagraha | sudhara: jis phone par 3D na chale wahan khaali kaala dibba nahi, Chand ki sahi kala ya chhota note |
| Aane wale tyohar | sudhara: galat din ke tyohar theek, "in 1 days" jaisi angrezi theek |
| Panchang kitaab (15 panne) | sudhara: Hindi / Odia mein "tak" samay ke baad, ek hi baat do baar nahi, nakshatra ke samay ke saath pada ka bhram hata |
| Jagah chunna | sudhara: Odia mein do shabd galat tode the |
| 3D mandir | photo theek; 3D khud nahi dekha |
| Bhejne wala photo card | English card dekha, theek |

## Tyohar jinka din galat tha, ab theek
Ganga Dussehra (25 May 2026), Hera Panchami (20 Jul 2026), Datta Jayanti (23 Dec 2026), Ahoi Ashtami (1 Nov 2026, 22 Oct 2027),
Akshaya Tritiya (9 May 2027), Narasimha Jayanti (18 May 2027), Kalabhairav (20 Nov 2027), Nuakhai 2027, Mera Houchongba, Sikkim, Ladakh aur
Arunachal ke Bauddh tyohar; beete saal: Rama Navami 2024, Ganesh Chaturthi 2023 aur 2025 (Mumbai), Vat Savitri 2023-25, Sita Navami 2024-25.

## Jahan chhapi listein hi alag hain (kuch nahi badla)

| Tyohar | App | Doosri list |
|---|---|---|
| Makar Sankranti 2027, Odisha | 15 Jan (Mukti Mandap ka shaam wala niyam, jaise 2024) | Odisha sarkar aur Drik 14 Jan |
| Maha Navami 2027, Odisha | 9 Oct | Odisha sarkar 8 Oct |
| Mahalaya 2027, Odisha | 29 Sep | Odisha sarkar 30 Sep |
| Holi 2027 | 23 March (Bharat sarkar bhi) | Drik 22 March |
| Janmashtami 2027 | 24 Aug (Odisha sarkar bhi) | Bharat sarkar aur Drik 25 Aug |
| Netrotsava 2026 (Odisha) | 15 July | doosri list 14 July |
| Saddula Bathukamma 2026 (Telangana) | 19 Oct | doosri list 18 Oct |
| Varalakshmi Vratam 2026 | 21 Aug | doosri list 28 Aug |
| Cheiraoba 2026 (Manipur) | 19 March (Sajibu) | doosri parampara 14 April |

Pehle se aapke faisle ke liye: Pongal 14 ya 15 Jan 2026, Rama Navami Odisha 26 ya 27 March 2026, Makar Sankranti 2027 UP aur Gujarat, Cheti Chand 2027,
doosre dharmon ki chhutti. Drik ka chandroday 4-5 minute baad aata hai: woh Chand ka beech ginta hai, app Chand ka upari kinara (suryoday jaisa).

Bina chhape source ki parampara: Dishashool ke upay ("dahi khakar jaayein"), tithi ke khane ke niyam, Rashifal ki ek-line.

## Kahan-kahan dekha
- Pehla round: Hindi, gehra rang, Bhubaneswar, 500 px, har tool aur kitaab ke 15 panne.
- Doosra round: Odia aur English; Bhagwa Prabhat, Mandir Laal, Kamal; sabse bade akshar; Bhubaneswar aur Thiruvananthapuram; 500, 800 aur 1400 px;
  1920 aur 2049 ki tareekh. Kitaab ka text 36 rajya x 3 bhasha (648 kitaabein) program se padha: koi galat shabd nahi.
- Doosre round mein 6 chhoti galtiyan mili aur theek hui, isliye teesra round program se: 2,052 din, 0 galti.
- Upar ke round chalu app (main) par the. 24 Dec raat is branch ka test app bhi khola: Odia, Puri, gehra rang, 500 px.
  Bina 3D wala Chand, grahon ka note, theek ki hui Hera Panchami (20 Jul 2026) aur sab tools ki patti theek dikhe.
- Wahan 3 cheezein aur mili, theek ki: Purnima ki raat "Margasira, Krishna Paksha" likha aata tha, ab naya mahina "Pausha" (dakshin aur pashchim mein
  Amavasya ke baad); pahad ke peeche aadha chhupa grah ka naam ab nahi likha jaata; Odia ke 3 shabd (ଛାଡ଼ନ୍ତୁ, ପଡ଼ୁଥିବା, ବଡ଼ବଡ଼ୁଆ).

## Nahi dekha
- 360 aur 414 px ki asli chaudai (mera browser 500 se chhota nahi hota), asli phone, tablet.
- 3D: Chand, Navagraha aur mandir ghoomte hue; panna palatne ki aawaz.
- Baaki 5 rang; compass kholna; PDF save aur WhatsApp par bhejna.
- Is branch ka test app Hindi aur English mein; yeh aakhri 3 sudhaar screen par.

## Tools ki jagah
Upar ki patti (Muhurat, Rashifal, Grah, Tyohar, Sab) aur teen group user ke kaam ke kram mein hain, isliye kuch nahi hilaya. Ek idea neeche hai.

## Kundali aur Milan (sirf dekha, code nahi badla)
Dono isi Surya-Chandra hisaab par chalte hain. 600 janm: sabse bada farak pehle 2.43 kala, ab 0.21 kala. 5 janm mein nakshatra ya pada aur 1 janm mein
Surya rashi badli, sab theek kinare wale. 300 jodi: Guna mein koi badlaav nahi.

## Test
24 Dec, aakhri badlaav ke baad: `npx tsc --noEmit` 0 galti; `npx vitest run` 1,729 paas, 1 fail; `npm run build` theek (25 second).
Fail wala `nativeAlarms.test.tsx` hai: woh `android/` folder ki apne aap bani file dekhta hai, main par bhi cloud mein yahi fail hota hai.
Naye test: `sunAccuracy`, `tibetanCalendar`, `panchangFestivalRules`, `panchangBookWording`, aur `grahaGochar` mein ek naya.

Merge ka test (sirf jaanch, merge nahi kiya): `feature/prices`, `cloud/book-sound` aur `cloud/home-widget` ke saath koi conflict nahi.

## Developer ke liye (English)
- `solar_lunar.ts`, `ephemeris.ts`, `planetPulls.ts`: small periodic terms fitted to pyswisseph 2.10.03 (Moshier); the scripts are in `scripts/ephemeris-fit/`.
- `julian.ts`: delta-T from measured values, then Stephenson, Morrison and Hohenkerk 2016.
- `tibetanCalendar.ts`: Phugpa month and day sums for Sikkim, Ladakh and Arunachal Pradesh.
- `calculatePlanetaryHoras` and `calculateChoghadiya` take the next day's sunrise as a last, optional argument.
- `nakshatraTiming.durationStr*` no longer names the Pada; read `nakshatraTiming.pada`.
- `findSignChange` closes in to 50 ms, so that every card shows the same minute.
