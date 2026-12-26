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

## Chaar nayi suvidhayein (malik ki haan, 26 Dec 2026)

| Kya | Ab kaise |
|---|---|
| Chhoota hua kaam | Pehle page par ek line: "Pichhle dinon ke 2 kaam baaki", saath mein "Aaj rakhein". Line kholne par har kaam alag: ho gaya, aaj, ya "Rahne dein". Pichhle 7 din ke ek-baar wale kaam hi. "Aaj" par laane par samay tabhi rehta hai jab woh abhi aage ho |
| Kaam badalna | Naam, samay, prakaar, din, tareekh aur dohraana, sab ek hi jagah. "Wapas laayein" se pehle jaisa |
| "Is samay kaam rakhein" | Panchang ke Muhurat ki shubh lines par (jo beeta nahi), Calendar ke shubh kaam ke dinon par, aur "Meri rashi ke liye" ki list mein. Naya kaam din aur samay bhar kar khulta hai; Rahu Kaal aur Yamagand chhod kar pehla khaali hissa |
| "Shuru karein" | Jap ya dhyan wale kaam par, pehle page aur Mere kaam mein. Seedha Jap Mala ya Dhyan khulta hai |

- Calendar ka shubh samay apne niyam se nikalta hai, choghadiya se nahi. Isliye wahan se liya samay Planner mein "chuna hua shubh samay" kehlata hai, choghadiya se laal nahi hota. Rahu Kaal aur Yamagand ki chetavni phir bhi aati hai.
- Dekha: teeno roop, Odia / Hindi / English, 360 (bade akshar), 390, 414, 800 aur 1280 par, andhere aur ujle rang mein. Test: `src/tests/plannerFour.test.tsx` (18).
- Nahi dekha: asli phone.
- Dhyan rahe: jab tak shahar nahi chuna, Panchang Puri ka aur Planner (Hindi / English mein) Dilli ka samay dikhata hai. Shahar chunte hi dono ek ho jaate hain. Yeh pehle se aisa hai.

## Sirf vichar (bina haan ke nahi banega)
1. Jap ya dhyan poora hote hi uska kaam apne aap tick ho jaaye.
2. Shahar na chuna ho to Panchang aur Planner dono ek hi shahar ka samay dikhayein.
