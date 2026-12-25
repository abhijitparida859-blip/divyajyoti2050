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

## Jahan chhapi listein alag hain (aapka niyam, 24 Dec 2026)

Niyam: rajya ki apni sarkari list ki tareekh upar. Rajya ki list mein tyohar na ho, to Bharat Sarkar ki list. Kisi sarkari list mein na ho, to app ki
purani tareekh. Doosri tareekh tyohar ke neeche ek chhoti line mein, list ke naam ke saath, Odia, Hindi aur English mein. Ek tyohar ek hi din dikhta hai.

| Tyohar | Rajya | Pehle | Ab upar | Neeche note |
|---|---|---|---|---|
| Makar Sankranti 2027 | Odisha, UP, Gujarat, Delhi, Maharashtra, MP, Rajasthan aur 7 aur | 15 Jan | 14 Jan | kuch rajya: 15 Jan |
| Makar Sankranti 2027 | Andhra, Telangana, Karnataka, Bihar, Chhattisgarh, Goa, Sikkim | 15 Jan | 15 Jan | Bharat Sarkar: 14 Jan |
| Makar Sankranti 2027 | Tripura | 14 Jan | 15 Jan | Bharat Sarkar: 14 Jan |
| Holi 2027 | Maharashtra, Andhra, Goa, Karnataka | 22 March | 22 March | Bharat Sarkar: 23 March |
| Holi 2027 | Chhattisgarh, Uttarakhand, Sikkim, Puducherry | 23 March | 22 March | Bharat Sarkar: 23 March |
| Holi 2027 | Madhya Pradesh | 22 March | 23 March | kuch rajya: 22 March |
| Holi 2027 | baaki rajya, Odisha bhi | 23 March | 23 March | kuch rajya: 22 March |
| Cheti Chand 2027 | Gujarat, Rajasthan, UP, Delhi, Maharashtra, MP | 8 April | 7 April | Chhattisgarh, Uttarakhand: 8 April |
| Janmashtami 2027 | Odisha, UP, Uttarakhand, Andhra, Karnataka, Kerala, Goa | 24 Aug | 24 Aug | Bharat Sarkar: 25 Aug |
| Janmashtami 2027 | Telangana | 24 Aug | 25 Aug | Telangana ki list mein chhapi tareekh: 26 Aug |
| Janmashtami 2027 | baaki sab | 24 Aug | 25 Aug | kuch rajya: 24 Aug |
| Mahalaya 2027 | Odisha | 29 Sep | 30 Sep | kuch rajya: 29 Sep |
| Maha Navami 2027 | Odisha, Bengal, Assam, Tripura, Bihar, Jharkhand | 9 Oct | 8 Oct | Karnataka, Kerala: 9 Oct |
| Vijaya Dashami 2027 | Karnataka, Manipur | 9 Oct | 10 Oct | Bharat Sarkar: 9 Oct |
| Pongal, Sankranti 2026 | Tamil Nadu, Andhra, Telangana, Karnataka | 14 Jan | 15 Jan | Bharat Sarkar: 14 Jan |
| Holi 2026 | Telangana | 4 March | 3 March | Bharat Sarkar: 4 March |
| Rama Navami 2026 | Odisha, Andhra, Telangana | 26 March | 27 March | Bharat Sarkar: 26 March |
| Durga Puja 2026 | Odisha | 18 se 21 Oct | Saptami 17, Ashtami 18, Navami 19, Dashami 20 Oct | Bharat Sarkar ki tareekh, jahan alag hai |
| Saddula Bathukamma 2026 | Telangana | 19 Oct | 18 Oct | Bharat Sarkar (Ashtami): 19 Oct |

Baaki saal: list aane tak app usi niyam se chalta hai jo in listein ka hai. Odisha ki 2019 aur 2021 se 2025 ki listein is niyam se milti hain
(Sankranti 14 Jan 2023 aur Janmashtami 30 Aug 2021 pehle ek din galat the). Naye saal ki list aane par `governmentDates.ts` mein ek line jodni hoti hai.

Nandotsava (Odisha) pehle Janmashtami ke do din baad aata tha, ab agle din: 16 Aug 2025, 5 Sep 2026, 25 Aug 2027.
Banabhoji Besha uske saath likha tha; woh Bhadraba Krishna Dashami ka besha hai aur apni jagah alag se hai.

**Jo is niyam mein nahi baithe:**
- Netrotsava 2026 (Odisha): kisi sarkari list mein naam nahi. App mein 15 July, aur pehle se likha hai ki yeh ek din pehle bhi ho sakta hai.
- Cheiraoba (Manipur): sarkari list mein dono din chhutti hai. Sajibu wala din upar, "ek aur Cheiraoba: 14 April" note mein.
- Varalakshmi Vratam 2026: Andhra ki list bhi 21 Aug kehti hai, app wahi hai. 28 Aug kisi sarkari list mein nahi mila.
- Akeli list jo sabse alag hai, nahi badla: Bhai Dooj 2027 Tripura (list 1 Nov, app 31 Oct); Shivaratri 2027 Manipur (7 March) aur Mizoram (5 March), app 6 March.
- Karnataka aur Assam ki "Deepavali" 2027 (30 Oct, 28 Oct) unki Balipadyami aur Kali Puja hai; Lakshmi Puja 29 Oct hi rahi.
- Doosre dharmon ki chhutti chand dekhne par badalti hai.

**Vaar se jaanch (25 Dec):** jo tareekhein badli hain unki listein vaar ke saath phir padhi. Sirf Telangana ke 2027 ke order mein tareekh aur vaar alag hain:
"26 August, Wednesday" (Wednesday 25 hai; Bharat Sarkar aur Hyderabad ke central daftar ki list bhi 25), isliye 25 Aug upar aur 26 note mein. Usi order mein
Holi "23 March, Monday" aur Vijaya Dashami "9 October, Sunday" hai; unki tareekh Bharat Sarkar ki list se milti hai, isliye wahi rakhi, aur 22 March, 10 October note mein
hain. (Telangana ki bank wali list mein Holi 22 March hai.) Assam ki jo copy mili usmein vaar chhape nahi the.

**Kitna pakka hai:** 2027 ki list 28 rajya-UT ki mili, akhbar aur chhutti wali website par chhapi hui; asli gazette maine sirf Tamil Nadu ki (2026) kholi.
Delhi, Madhya Pradesh, Chandigarh, Ladakh aur Andaman ki 2027 ki list abhi nahi mili, wahan Bharat Sarkar ki list hai. 2026 mein sirf Odisha, Andhra, Telangana,
Tamil Nadu, Karnataka aur Bharat Sarkar ki list dekhi, baaki rajyon ki nahi. In listein ke 131 aur tyohar bhi milaye: upar likhe 3 ko chhod kar sab usi din hain.

Drik ka chandroday 4-5 minute baad aata hai: woh Chand ka beech ginta hai, app Chand ka upari kinara (suryoday jaisa).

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
- 25 Dec raat test app phir: Hindi aur English; baaki 5 rang (Tulsi, Neelkanth, Ganga, Sandal, Basanti); compass (computer par saaf likha aata hai ki
  compass phone mein khulega); kitaab ka PDF save (15 panne, file bani); 24 Aug 2027 ka Janmashtami note teeno bhasha mein; Nandotsava 25 Aug.
  Do cheezein mili, theek ki: Hindi note mein ank "25" ki jagah "२५"; keyboard ka Esc compass ke saath neeche wali patti bhi band karta tha. Dono naye version par dekhe.

## Nahi dekha
- 360 aur 414 px ki asli chaudai (mera browser 500 se chhota nahi hota), asli phone, tablet.
- 3D: Chand, Navagraha aur mandir ghoomte hue; panna palatne ki aawaz.
- Compass ghoomta hua (phone chahiye); PDF ke andar ke panne khol kar; PDF WhatsApp par bhejna.

## Tools ki jagah
Upar ki patti (Muhurat, Rashifal, Grah, Tyohar, Sab) aur teen group user ke kaam ke kram mein hain, isliye kuch nahi hilaya. Ek idea neeche hai.

## Kundali aur Milan (sirf dekha, code nahi badla)
Dono isi Surya-Chandra hisaab par chalte hain. 600 janm: sabse bada farak pehle 2.43 kala, ab 0.21 kala. 5 janm mein nakshatra ya pada aur 1 janm mein
Surya rashi badli, sab theek kinare wale. 300 jodi: Guna mein koi badlaav nahi.

## Test
25 Dec, main ka naya version (kitaab aur zoom lens, PR 57 aur 60) milane ke baad: `npx tsc --noEmit` 0 galti; `npx vitest run` 1,763 paas, 1 fail; `npm run build` theek (25 second).
Fail wala `nativeAlarms.test.tsx` hai: woh `android/` folder ki apne aap bani file dekhta hai, main par bhi cloud mein yahi fail hota hai.
Naye test: `governmentDates`, `sunAccuracy`, `tibetanCalendar`, `panchangFestivalRules`, `panchangBookWording`, aur `grahaGochar` mein ek naya.

Merge ka test (sirf jaanch, merge nahi kiya): `feature/prices`, `cloud/book-sound` aur `cloud/home-widget` ke saath koi conflict nahi.

## Developer ke liye (English)
- `solar_lunar.ts`, `ephemeris.ts`, `planetPulls.ts`: small periodic terms fitted to pyswisseph 2.10.03 (Moshier); the scripts are in `scripts/ephemeris-fit/`.
- `julian.ts`: delta-T from measured values, then Stephenson, Morrison and Hohenkerk 2016.
- `tibetanCalendar.ts`: Phugpa month and day sums for Sikkim, Ladakh and Arunachal Pradesh.
- `calculatePlanetaryHoras` and `calculateChoghadiya` take the next day's sunrise as a last, optional argument.
- `nakshatraTiming.durationStr*` no longer names the Pada; read `nakshatraTiming.pada`.
- `findSignChange` closes in to 50 ms, so that every card shows the same minute.
- `governmentDates.ts`: the days of the government lists by year and state, the two rules for years without lists, and the line about the other day.
