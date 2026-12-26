# Hast Rekha aur Services ki jaanch (26 Dec 2026, cloud session)

Branch: `cloud/audit-palm`. Design waisa hi hai, koi feature hataya nahi, daam nahi badle. Hissa 7: Hast Rekha, Services page, khoj, Compass,
Meri Yatra (Journey), Parivar ki Tithi.

## Data: kya kisse milaya

| Data | Source | Kitna milaya | Nateeja |
|---|---|---|---|
| Parivar ki Tithi (janm, vivah, shraddh) | app ka apna panchang engine (jo Swiss Ephemeris se mila hua hai) | 1,567 tareekhein, 3 rajya, 2025-2033 | pehle 116 mein se 3 namoone galat din ke the; ab har din par sahi Tithi, do saal ke beech 353 se 386 din |
| Meri Yatra ki ginti | phone ka apna jap / dhyan / vrat record | code aur test | theek; "10 ghante dhyan" ab ghanton mein ginta hai |
| Hast rekha ke arth | Brihat Samhita (Iyer, 1884) aur Cheiro (1916), jaisa pehle likha gaya tha | **kitaab dobara nahi padh saka** (is cloud mein kitaab ki sites band hain) | shlok aur adhyay ke number ki pushti baaki |
| Hatheli ke beech ka hissa | - | - | pehle likha tha "kitaabon mein iska phal nahi milta"; yeh saabit nahi, isliye ab "iska phal hum yahan nahi dete" |

## Har tool

| Tool | Haal |
|---|---|
| Pehla page, teeno roop (Dweep, Graha, Pothi) | sudhara: naam ke tag ab upar ki patti par nahi chadhte, Pothi ke akshar aapas mein nahi takrate |
| Haath scan | theek: nakli camera se khula aur band hua; bina haath wali photo mana hoti hai; galat haath par sahi salah |
| Poora 3D haath | sudhara: banate waqt (developer mode) mein haath gayab tha; bane hue app par yeh galti nahi aati |
| Rekha, parvat, banavat, chinh | sudhara: ank bhasha ke, "abhi koi chinh nahi" |
| Card aur PDF | sudhara: app ke user ka naam (pehle pehli saved Kundali ka naam aata tha), tareekh page jaisi, neeche ke naam nahi katte, teesra panna A4 mein poora |
| Purani padhai, sources | theek |
| Services: 24 cheezein | theek: sab sahi jagah khulti hain (Hindi mein dabakar dekha) |
| Khoj | sudhara: कुण्डली / कुंडली, सफ़र / सफर jaise dono roop ab milte hain |
| Compass | sudhara: ek Hindi ank; bina sensor wala sandesh theek |
| Meri Yatra | sudhara: ank, ghante; aadhi raat ke baad din apne aap badalta hai |
| Parivar ki Tithi | **badi galti theek**: December-January ki Tithi galat din (aksar 1 January) dikhati thi. Ek saal mein do din ya koi din nahi bhi ho sakta, ab dono sahi dikhte hain |

## Kya nahi dekha
- Asli phone: asli camera, asli haath, asli compass sensor, asli Google Play khareed aur asli ads.
- Brihat Samhita aur Cheiro ke shlok / adhyay number (kitaab ki sites is cloud mein band hain).
- 3D haath "halki chaal" (reduced motion) setting mein; compass ke rang halke themes mein.

## Sirf vichar (bina haan ke nahi banega)
- Haath scan screen ka naya roop, page ke teeno roop jaisa: namoone ki tasveer 26 Dec 2026 ko dikhayi gayi, haan mili aur ban gaya (branch `cloud/palm-scan-look`). Saath mein theek hua: ek hi lakeer ko do naam milna, gallery kholte samay apne-aap photo khinch jaana, bina haath wali photo par galat sandesh. Asli phone ke camera par abhi nahi dekha.
