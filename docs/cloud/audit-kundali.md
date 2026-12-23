# Kundali page ki jaanch (23 Dec 2026, local session)

Branch: `feature/audit-kundali`. Phone ka size 360 x 780. Test: `src/tests/kundaliAudit.test.tsx`.

## Kya kholkar dekha
Har baar 6 option ke saare tool khole gaye, aur page par galat shabd (undefined, NaN), angrezi shabd, chhote akshar, chhote button, bahar
nikalta text aur console ki galti dhundhi gayi.

| Janm | Bhasha | Natija |
|---|---|---|
| 14 July 1992, New Delhi | Odia | niche ki kamiyan mili, sudhara |
| 1 January 1900, 00:05, Kolkata | Hindi | wahi kamiyan, sudhara |
| 31 December 2150, 23:58, Chennai | English | koi galat shabd ya error nahi |
| 29 February 2000, 23:59, Mumbai | English | koi galat shabd ya error nahi |
| 21 June 1995, Tromso (Norway, sooraj doobta hi nahi) | English | koi galat shabd nahi, par ginti anumanit thi: note joda |
| 4 February 1962, 8 grah ek rashi mein | Odia | North aur South chart mein naam ek dusre par chadhte the, sudhara |

## Kya galat tha, ab theek
1. **Ashtakavarga ka taala phone par khaali tha.** Taala kholne par sirf har grah ka kul (48, 49, 39...) dikhta tha, jo har insaan ka ek jaisa hota
   hai. Ab grah chhune par uske apne 12 bhav ke bindu dikhte hain, shodhan ke pehle aur baad.
2. **Trikona aur Ekadhipatya shodhan** seedha kul (SAV) par ho raha tha. Kitab ke hisaab se har grah ki apni talika par hota hai: Phaladeepika
   24.16-22, anuvad V. Subrahmanya Sastri (wisdomlib.org). Ab waisa hi hai, neeche ki line saat grahon ka yog hai. PDF mein bhi.
   Kitab yeh nahi batati ki Rahu-Ketu ginne hain ya nahi; app unhe nahi ginta.
3. **Grah ka ansh 0.01 tak gol karke** aage bheja jata tha. Kinare par baithe grah ka KP up-swami, avastha ya Chara Karaka galat ho sakta tha.
   Ab poora ansh jata hai.
4. **Hora aur Ghati lagna** janm samay ke Surya se ginte the; ab us din ke suryoday ke Surya se (farak 1 ansh tak tha).
5. **6 ghante se chhota din** (jaise Oslo, December) Gulik-Mandi mein 6 ghante maana jata tha. Ab asli lambai.
6. **Dhruv ke paas janm** (66 ansh se upar): ab saaf likha aata hai ki bhav chalit, KP bhav, bal aur suryoday wale lagna wahan anumanit hain.
7. **Videsh ka janm sthan** phir khulne par "Tromso, Odisha" ban jata tha. Ab desh ka naam, ya "videsh".
8. 20 se zyada chhote button ab 44 px ke hain; chart ke 9 px ke akshar 11 px ke; 5 ya zyada grah ek ghar mein hon to sirf naam aate hain.

## Taale aur kharid, screen par (badlaav ke baad)
- Taale chalu karke saare tool khole: taala theek unhi 12 par hai jo tay hue the, baaki khule hain, aur ab 44 px se chhota koi button nahi.
- Ek ad se ek hi tool khula, doosra band raha. Saal ki kitab lene par usi vyakti ke tool khule.
- Kharid se pehle ki khidki naam aur Gmail zaroor maangti hai aur sheher mein pehle se Puri likha aata hai: `TODO.md` ke step 4 mein badalna hai.

## Code padhkar theek paya
Kharid ka raasta (kitab bina naam ke nahi bikti, sudhara naam muft, dusre ki kundali band), arudha aur upapada, Baladi avastha, Yogini dasha,
Sade Sati ke daur, Indu / Shri / Pranapada lagna, Gulik-Mandi ke hisse, gana, yoni, nadi aur naam ke akshar.
Grah, lagna, dasha, bindu aur Shadbala pehle se Swiss Ephemeris aur B. V. Raman ke udaharan se milaye hue hain; un tests ko phir chalaya.

## Baaki, yahan nahi dekha
- Paanch kitabon mein se screen par sirf saal wali kharidi (jhoothi kharid, paisa nahi); baaki chaar test se jaanchi gayi.
- Ratna aur Patrika roop, halka theme, tablet, "Extra large" akshar.
- Badlaav ke baad chaaron PDF ke panne aankh se. Badli hui jagah: Ashtakavarga ke neeche ki line, aur dhruv wala note.
- Asli phone par kuch bhi.

## Owner ke liye sawaal
- Phal Granth aur Jeevan saar ke srot abhi bhi khule hain.
