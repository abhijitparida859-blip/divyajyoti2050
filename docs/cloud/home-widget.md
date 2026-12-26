# Home screen widget: aaj ki tithi aur Rahu Kaal, 24 Dec 2026

Abhi ne kaha (23 Dec): app khole bina aaj ki tithi aur Rahu Kaal dikhe. App mein widget 18 Dec se tha, isliye doosra
nahi banaya, usi ko theek kiya. Branch `cloud/home-widget` (origin/main f9ae62d se). Main mein kuch nahi gaya.

**Asli phone par abhi nahi dekha.** 26 Dec: poori app ab yahan asli Android SDK (API 36) se ban gayi (test wali 42 MB, release 36 MB)
aur widget asli Android code par chala. Neeche "Phone par jaanch" dekhein.

## Kya galat tha, kya sudhara
| Pehle | Ab |
|---|---|
| Din bhar suryoday wali tithi, khatam hone ka samay nahi. Saal ke 32.5% samay (Puri, 2026) Panchang page se alag tithi | Chalti tithi, uske khatam hone ka samay, aur badalne par khud nayi tithi. Suryoday ki tithi alag ho to bade aakar mein wo bhi |
| Chhote widget mein Rahu Kaal ki line kat jati thi | 7 layout, aakar ke hisaab se. Sabse chhote mein bhi tithi aur Rahu Kaal |
| Jagah na chuni ho to doosre shehar ka samay | "Apni jagah chunein" likha aata hai, koi samay nahi |
| 8 din baad khaali | 60 din tak bina app khole, bina internet. Uske baad "app ek baar kholein" |
| Har 30 minute mein phone jagta tha (din mein 48 baar) | Apna alarm phone ko nahi jagata, sirf badlav par (din mein lagbhag 3 baar). Bachav ke liye din mein 4 baar |
| Panchang paddhati badalne par purani jaankari, dabane par jahan app khuli thi wahin | Paddhati, jagah, bhasha badalte hi naya; dabane par Panchang page |
| Phone ki ghadi se din | Bhartiya samay se din, jaise poori app. Phone ki ghadi videsh ki ho to "Bhartiya samay" likha aata hai |
| "Sara data hatao" ke baad bhi widget par jagah rehti thi | Wo bhi hat jati hai |

Naya: Settings → Rang aur akshar → Home screen widget: rang (app jaisa ya phone jaisa), kya-kya dikhe (parv, suryoday,
nakshatra), aur "Home screen par lagayein" button (Android 8 se, jahan phone deta hai).

## Kya jaancha (container mein)
- **App ke page se milaan:** 6 jagah (Jagatsinghpur, Dilli, Mumbai, Chennai, Dibrugarh, Srinagar), 3 bhasha, 60 din,
  3060 alag samay. Tithi, uske khatam hone ka samay, Rahu Kaal aur suryoday tithi: 3060 mein 3060 same.
- **Nakshatra ka ant:** 33 samay par 1 minute ka farak, sab ek hi nakshatra (1 Feb 2027, 06:27 / 06:28). Wajah app mein hai:
  Panchang page khud isi ant ko kabhi 06:27, kabhi 06:28 likhta hai (hisaab 1 second idhar-udhar, theek minute ki had par).
- **App kabhi na khole:** 60 din ka jeevan chalaya, har alarm par sahi badlav, do alarm ke beech kuch nahi badalta, 61ve din
  "app kholein". Purana din kabhi "aaj" nahi bana.
- **Phone band-chalu, app update, ghadi, time zone, phone ki bhasha:** Android 7, 8, 11, 12, 14 aur 16 ke naqli
  classes par har ek ke baad phir se bana. Tooti ya purani list par sirf sandesh aata hai.
- **Aakar:** 19 aakar x 3 bhasha x 3 jagah x 30 din = 5130 chitra, char baar (akshar 1x, 1.3x, 2x; Android 7, 12, 14 ke
  hisaab se): koi shabd kata nahi.
- **Poori app ke test:** 1701 mein 1700 pass. Ek (`nativeAlarms`) sirf isliye rukta hai ki repo mein rakhi `android/` purani copy hai;
  main par bhi yahi hai, aur `node setup_android.cjs` chalane ke baad pass hota hai. `tsc` aur `npm run build` saaf.
- Ye jaanch Android ke chhote naqli classes par hai (asli layout files padh kar chitra banta hai), asli Android par nahi.

## 26 Dec 2026: asli Android code par jaanch
- Robolectric (asli Android ka code aur akshar) par Android 9, 12 aur 15, 15 aakar, 3 bhasha, 3 jagah, akshar 1x, 1.3x aur 2x:
  12,600 likhawat, koi shabd kata nahi.
- Android 7, 9, 13 aur 16 par: khaali widget, naya data, phone restart, ghadi / time zone / bhasha badalna, dabane par Panchang page,
  tooti list, "sara data hatao". Hamesha ek hi agla alarm, aur wo tithi ke theek ant par (26 Dec, 08:05 raat).
- **Mila aur theek hua:** Android 12+ par sabse chhote aakaron mein Rahu Kaal ka aakhri akshar gol kone se bahar nikalta tha.
  Chhote aakaron ke kone ab kam gol hain (`dj_w_*_small.xml`).
- Naye `main` se mila diya, Settings ka card 3 bhasha aur 3 rang mein dekha. Tests 1,922 mein 1,922 pass, `tsc` aur build saaf.
- Phone ka launcher (Samsung, Xiaomi...) aur battery bachane ka asar yahan nahi dikhta.

## Jo nahi kar sakte bina nayi ijazat ke
Android 12 se naye phone par theek minute par badalne ke liye "Alarms & reminders" ijazat chahiye. Planner ke alarm ke liye wo di ho
to widget bhi theek samay par badalta hai; na di ho to 10 minute tak der ho sakti hai. Widget iske liye kuch nahi maangta. Likha hua
khatam hone ka samay hamesha sahi rehta hai.

## Phone par jaanch
1. Branch ko PC par lein, `npm run build; node setup_android.cjs`, phir Android Studio se phone par chalayein.
2. App mein apni jagah chunein, 10 second rukein.
3. Settings → Rang aur akshar → Home screen widget → "Home screen par lagayein". Ya home screen dabaye rakhein → Widgets → DivyaJyoti.
4. Widget ki tithi, samay aur Rahu Kaal Panchang page se milayein.
5. Kinare kheench kar sabse chhota aur sabse bada karein; shabd kate to nahi?
6. App mein jagah, bhasha aur rang badlein: widget badla?
7. Flight mode mein phone band-chalu karein: widget wahi dikhata hai?
8. Agle din subah bina app khole dekhein: tarikh aur tithi badli? Realme, Xiaomi, Oppo, Vivo battery bachane ke liye alarm rok sakte
   hain; tab badlav 6 ghante tak der se ho sakta hai.
