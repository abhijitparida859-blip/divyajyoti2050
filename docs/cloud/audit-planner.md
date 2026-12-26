# Planner aur alarm ki jaanch (26 Dec 2026, cloud session)

Branch: `cloud/audit-planner`. Design waisa hi hai, koi feature hataya nahi, daam nahi badle. Hissa 5: Planner page ke teeno roop, saare tool,
20 ghadiyan, alarm ki 30 din ki list. Widget ka kaam PR 58 mein hai.

Do round dekhe: 360, 390, 414, 800 aur 1280 px; Hindi, Odia, English; 8 rang; sabse bade akshar; khaali page, 4 kaam aur 25 kaam;
Budhvaar, Guruvaar, Shukravaar, Shanivaar; 31 December ki raat; Bharat ke bahar ka phone; nakli Android alarm.

## Har tool

| Tool | Haal |
|---|---|
| Ek hi minute ke do alarm | **sudhara**: sirf pehla bajta tha. Ab line mein lagte hain, pehle ka jawab dete hi doosra bajta hai |
| "5 minute baad" | **sudhara**: website par dobara kabhi nahi bajta tha. Kaam poora kar dene ke baad bhi phone mein baj sakta tha |
| Raat 12 ke baad "ho gaya" | **sudhara**: 11:58 ke alarm ka jawab 12 ke baad dene par agla din tick hota tha |
| 30 din ki alarm list | **sudhara**: list sirf Planner kholne par aage badhti thi. Jo roz app khole par Planner nahi, uske alarm 30 din mein (bahut kaam ho to 12 din mein) band ho jaate. Ab app khulte hi, kisi bhi page par, list nayi hoti hai |
| Planner se turant doosre page par jaana | **sudhara**: abhi-abhi joda alarm phone tak nahi pahunchta tha |
| "Har din, muhurt par" wale kaam | **sudhara**: mahine bhar ke alarm aaj ke samay par lagte the; ab har din ka apna samay (30 din mein 3-4 minute ka farak) |
| Shubh samay | **sudhara**: Shukravaar ko Abhijit ki shuruaat Rahu Kaal mein padti hai aur Guruvaar / Shanivaar ko Vijaya poora Rahu Kaal / Yamagand mein, phir bhi Dincharya mein shubh dikhte the. Ab muhurt wahan se shuru jahan Rahu Kaal khatam; poora dhaka ho to nahi dikhta |
| "Is samay" card | **sudhara**: Rahu Kaal ke beech mein bhi Abhijit ko shubh keh sakta tha |
| Taiyar dincharya | sudhara: jis kaam ka samay aaj Rahu Kaal ya Yamagand mein hai, wahan ab likha aata hai |
| Roz ke kaam ke chhote kadam | sudhara: ek baar tick karne par hamesha tick rehte the; ab agle din phir khule |
| Bharat ke bahar ka phone | sudhara: "abhi shubh hai" ab Bharat ki ghadi se, aur ek line batati hai ki kaam aur alarm phone ki ghadi se chalte hain |
| "Shubh samay par le jaayein" button | sudhara: kaun sa samay, yeh button par likha hai |
| Naya kaam, bade akshar | sudhara: alarm ki dhun ka naam kat raha tha; nadi wale roop mein do likhavat ek doosre par thi |
| Alarm ki dhun ki list | sudhara: bade akshar mein saare 14 naam kat jaate the |
| Doosre din ka sankalp | sudhara: "aaj ka sankalp" likha tha; ab "is din ka" |
| Teeno roop, 20 ghadiyan, share card, focus timer, pragati, samay chunna | theek |
| Mahine aur saal ke aakhir ke kaam (31 Dec → 1 Jan) | theek: Shukravaar wala aur 1 tareekh wala dono sahi din aaye |

Naya test: `src/tests/plannerAudit.test.ts` (11 jaanch, do hafton ke har din par).

## Kya nahi dekha
- Asli phone par alarm: app band, phone lock, phone restart ke baad. Yeh local session ka hai.
- Asli awaaz aur bol kar kaam likhna.
- Bharat ke bahar ke phone par ghere ke hare-laal hisse Bharat ke samay se hi bane hain, kaam phone ke samay se; sirf line mein bataya hai.

## Sirf vichar (bina haan ke nahi banega)
1. **Chhoota hua kaam:** kal ka ek-baar wala kaam reh gaya to aaj ke page par nahi dikhta. Aaj ke kaam ke upar ek line: "Kal ke 2 kaam baaki", chhute hi aaj par aa jaayein.
2. **Kaam badalna:** abhi sirf naam aur samay badalta hai. Din, tareekh aur prakaar bhi badal sakein.
3. **Muhurat se seedha kaam:** Panchang ke Muhurat page aur Calendar ke shubh din par "is samay kaam rakhein" button, samay bhara hua.
4. **Kaam se seedha tool:** jap ya dhyan wale kaam par "shuru karein" button jo Jap Mala ya Dhyan khole.
