# Poori app ki aakhri jaanch (part 9)

Branch `cloud/audit-whole-app`, 26 Dec 2026. Ek asli Chromium browser mein, phone ke naap par, dekha gaya; asli phone par nahi.

## Theek kiya

| Kya tha | Ab |
|---|---|
| App khulte hi 2.83 MB ki pehli file padhni padti thi | 2.42 MB; mantra library, Kundali engine aur Settings page tabhi khulte hain jab zaroorat ho |
| Upar ka chhota logo 565 kB ki badi photo tha, teen copy mein | 10 kB ki chhoti photo; badi sirf wahan jahan badi dikhti hai |
| Grahon ki photo zaroorat se bhaari | wahi naap, usual quality; kareeb aadha vajan |
| Website khuli ho aur beech mein naya version aa jaye to naya tool chhune par kuch nahi hota tha | page ek baar apne aap khul jaata hai; internet na ho to saaf likhta hai |
| Purani, kahin na lagne wali files (Cosmos ka data, purana emblem, do helper) | hataya; pehle dekha ki koi page aur koi test use nahi karta |
| DOMPurify (PDF ke andar) mein pehchani hui suraksha kami | naya version; app mein jaane wale packages mein ab koi pehchani kami nahi |
| Odia mein neeche "କ୍ୟାଲେଣ୍ଡର", upar app ka naam aur Panchang ki patti ke naam "…" se kat rahe the | 360 px aur Extra large par bhi poore |
| Zoom lens ka chhota sandesh purane WebView (104 se pehle) par ek taraf khisak jaata | beech mein |

## Jaancha aur theek nikla

- **Khidki ke neeche drawing:** aathon page par Settings khol kar gina. Neeche ka page poora ruk jaata hai, page chhodne par bhi.
- **3D:** mandir, Divya Nagari, Hast 3D, Graha 3D, Milan 3D: chhe baar khola-band kiya. Har baar 3D ki memory wapas mili. Kundali 3D ek baar.
- **Memory:** saare page teen baar ghoome: 18.8 → 20.3 → 22.8 MB. Dheere badhti hai, phone ke liye chhoti baat; ek wajah nahi mili.
- **Khulne ka samay:** computer ko 4 guna dheema karke 1.3 se 1.6 second mein page taiyaar.
- **Bina internet:** Android app ki saari files phone ke andar hain. Bahar ke saare raaste band karke har page khola, koi galti nahi. Akshar bhi app ke andar hain (PR 75 ke baad), phone ke font par nahi. **Website** bina internet nahi khulti (niche idea).
- **Purana WebView (87 se):** code mein koi aisi nayi cheez nahi jo purane phone par toot jaye; 87 se purane par saaf sandesh. Asli purane phone par nahi chalaya.
- **Ijazat:** Android ki har ijazat privacy page par apne kaam ke saath likhi hai. App sirf Google Drive (backup) aur crash report ke liye bahar baat karti hai.
- **Suraksha:** bahar ke link app ke andar nahi khulte, WebView phone ki files nahi padh sakta, sirf surakshit (https) raasta. Restart sunne wala hissa bahar se bulane par bhi sirf agla alarm dobara lagata hai.
- **Har page:** 3 bhasha, 4 rang, 360 (Extra large) / 800 / 1280 px: kahin page tirchha nahi khiskta, kahin "undefined" ya khaali maan nahi, koi error nahi.

## Jaan-boojh kar chhoda

- 6 pehchani kamiyan sirf developer ke auzaar (vitest, esbuild) mein hain. App mein nahi jaati; theek karne ko bada version badalna padega.
- `src/tests/_diag*.test.ts` (34) sirf likhte hain, kuch jaanchte nahi. Test hain, isliye nahi hataye.
- Android lint ki ek galti `onBackPressed`: jaan-boojh kar hai, Android 15 aur purane ke liye.
- GitHub par purane khule PR 5, 6, 39 se 45: kaam main mein lagta hai, band karna aapka faisla.

## Asli phone par jaanch ki list

1. Har page ek baar, 360 px phone par bhi; garmi aur battery 15 minute baad.
2. Alarm: app band, phone lock, restart ke baad, "5 minute baad", ek saath do; subah ki suchna aur uski ghanti; app ko do din na kholna.
3. Widget: `home-widget.md` ke kadam.
4. GPS, compass, haath ka scan (asli camera).
5. WhatsApp par photo, video aur Status; PDF save aur bhejna.
6. Google Drive par backup, doosre phone par wapas.
7. Jap Mala: mantra sunkar 11 aur 108 jap, screen band karke, phone call ke baad, Bluetooth; apni aawaz record karna.
8. Dhyan ki aawaz doosre page par jaane ke baad.
9. Puja guide aur Gita Odia mein, Bade akshar ke saath; calendar chhapna.
10. Bahut purane WebView wale phone par sandesh.
11. Planner ke chaar naye tool, Shubh Sandesh ke do kadam.
