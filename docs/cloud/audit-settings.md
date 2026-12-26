# Settings, pehli baar khulna, jagah aur backup ki jaanch (26 Dec 2026, cloud session)

Branch: `cloud/audit-settings`. Design waisa hi hai, koi feature hataya nahi, daam nahi badle. Hissa 8 mein se: Settings ke paanch page,
pehli baar app kholna, jagah chunna, backup / wapas lana, sab data mitana. Greetings aur baaki aawazein Shubh Sandesh ki jaanch ke saath aayengi.

Do round dekhe: 360, 390, 414, 800 aur 1280 px; Hindi, Odia, English; 8 rang; sabse bade akshar; Odisha, Tamil Nadu, bina jagah, "baad mein".

## Har tool

| Tool | Haal |
|---|---|
| Settings mein khoj | **sudhara**: "घंटी", "डार्क", "ବଡ଼", "ଘଣ୍ଟି" jaise roz ke Hindi / Odia shabdon par aur "dark mode", "bhasha badle" par kuch nahi milta tha; ab milta hai |
| Bhasha, rang, akshar, awaaz (upar ke 4 button) | theek: chhute hi poora app badalta hai. Sudhara: sabse bade akshar mein awaaz ka naam katta tha |
| Suchna (notification) | sudhara: phone mein notification band ho tab bhi pehle page par "6:30" likha tha; ab "Phone mein band hain" |
| Subah ka samay, ghanti | theek: naya samay aur nayi ghanti turant phone ki list mein jaate hain; band karne par list khaali |
| Ghanti jaldi-jaldi dabana | theek: pichhli ruk jaati hai, koi awaaz peeche nahi chalti rehti |
| Page palatna, lens, 3D | theek: lens ka switch dabakar dekha, page palatne ke button khule; 3D ka asar yahan alag se nahi naapa |
| Mera naam aur photo | sudhara: jagah mein rajya ka naam do baar aata tha ("Chennai (Tamil Nadu), Tamil Nadu") |
| Jagah chunna | sudhara: jagah chuni hi nahi thi to bhi "Abhi: Puri" likha tha; list mein PIN kat jaata tha; khoj ka likha hua shabd katta tha |
| Pehli baar kholna | theek: GPS se, GPS mana karke naam likh kar, aur "baad mein" teeno raaste |
| Backup | sudhara: samay "AM/PM" ki jagah app ki bhasha mein; "1 tasks" jaisi English; sirf naam likha ho to "Kundali" ginta tha; Planner ka roop galat naam ke neeche tha |
| Backup ki galtiyan | theek: internet band, Drive bhara hua, anumati nahi: teeno ka saaf sandesh |
| Wapas lana | theek: backup, sab mitana, pehle page se wapas lana: naam, shahar, rang, suchna sab laute |
| "Is phone mein save hai" | sudhara: kaam, jap ka hisaab ya parivar ki Tithi hone par bhi "Abhi kuch nahi" likhta tha |
| Sab data mitana | sudhara: sawaal ke button screen ke neeche chhup jaate the; purane chhoote alarm ka note bhi ab mit-ta hai. Mitane ke baad sirf khaali hisaab bachta hai |
| Acharya Studio | sudhara: 360 px aur sabse bade akshar mein page screen se chauda tha |
| Meri Kundaliyan, khareed, sujhav, sahyog, parichay, sources, app guide | theek |

Naye test: `src/tests/settingsAudit.test.tsx`. Ek purane test (`driveBackup.test.tsx`) ki ek ummeed badli: khaali parivar list ab "aapki cheez" nahi ginti.

## Kya nahi dekha
- Asli Google Drive (sirf test wali nakli Drive), asli phone ki notification, uski ghanti aur asli GPS.
- Asli Google Play se khareed wapas lana, asli rating window, UPI app ka khulna.
- Awaaz kaan se: yahan sirf gina ki kitni ek saath chalti hain.

## Sirf vichar (bina haan ke nahi banega)
1. Rashifal ki roz ki suchna ka switch sirf Kundali page par hai. Settings → Suchna mein bhi ho to sab suchna ek jagah mil jaayengi.
2. Naye phone par backup wapas lane ke baad ek line pooche: "Aage bhi backup apne aap chalta rahe?" Abhi use dobara chalu karna padta hai (app baad mein yaad dilata hai).
3. Pehli baar kholne par phone ki bhasha Hindi ya Odia ho to wahi pehle se chuni hui ho.
