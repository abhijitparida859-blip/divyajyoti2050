# Jap Mala aur Dhyan ki jaanch (26 Dec 2026, cloud session)

Branch: `cloud/audit-mala-dhyan`. Design waisa hi hai, koi feature hataya nahi, daam nahi badle. Hissa 6: Jap Mala ke 10 tool aur Dhyan ke 12 tool,
dono page ke teeno roop, card, certificate, aankhein-band jap aur chalta hua dhyan.

Do round dekhe: 360, 390, 414, 800 aur 1280 px; Hindi, Odia, English; 8 rang; sabse bade akshar.

## Jap Mala

| Tool | Haal |
|---|---|
| Apni aawaz mein jap | **sudhara**: mantra badalne par aawaz purane mantra ki ginti badhati thi. Window band karne par mic chalu reh jaata tha. Recording ki lambai galat dikhti thi. Ab record, save, bajna aur ginti nakli mic se chala kar dekhi |
| Apne-aap ginna | **sudhara**: maala poori hone par bhi chalta rehta tha; ab rukta hai. Aawaz aur apne-aap ginna ek saath nahi chalte. Chalte samay screen jaagti rehti hai |
| Mera apna mantra | **sudhara**: save karte hi maala mein nahi khulta tha. Mitane par uski aawaz bhi phone se hatti hai. "Uttam samay / laabh" jo usmein tha hi nahi, ab nahi dikhta |
| Mantra badalna | sudhara: adhuri maala wahin rehti hai, wapas aane par wahin se |
| Anushthan (sankalp) | **sudhara**: ek hi sankalp do baar jud jaata tha; hataane se pehle ab poochta hai. Naam ab chuni hui bhasha mein. Grah ki jap sankhya par likha hai ki yeh parampara ki ginti hai |
| Aaj ka mantra | sudhara: raat 12 se suryoday tak vaar aage nikal jaata tha; ab vaar suryoday se suryoday tak |
| Certificate | sudhara: anushthan ka certificate ab usi anushthan ka mantra likhta hai; tareekh "26 दिसंबर 2026" jaisi |
| Photo card | sudhara: Android app mein save / bhejna browser ke raaste tha, ab app ke apne raaste se |
| Maala chunein | sudhara: Odia bade akshar mein naam kat rahe the |
| Library, path, viniyog, itihas, aankhein band, teeno roop | theek |

Mantra ke shabd: dekhein `docs/cloud/mantra-texts.md`. Yahan sirf Mangal ka roman ucharan "Om Ang" se "Om Am" kiya.

## Dhyan

| Tool | Haal |
|---|---|
| Chalta hua dhyan, doosra page kholna | **sudhara**: poori screen wala dhyan doosra page kholte hi khatam ho jaata tha. Ab chalta rehta hai, upar patti dikhti hai, wapas aane par wahin khulta hai |
| Har 5 minute par ghanti | **sudhara**: kabhi-kabhi chhoot sakti thi; button "chalu" dikhta tha jab ghanti band thi |
| "Ant mein dhwani dheere band" | sudhara: ek taiyar yojana ke baad aapki apni pasand badal jaati thi |
| Certificate | **sudhara**: Kundali wale ka naam likh deta tha, ab aapka apna; naam na ho to "Guest" nahi. "Diploma" ab pramaanpatra |
| Grah dhyan PDF | sudhara: ab batata hai ki grah Kundali se aaya ya aaj ke nakshatra se |
| Photo card | sudhara: jaisa Jap Mala mein |
| Timer, bade akshar | sudhara: "ghanti" button card se bahar nikal raha tha |
| Tool badalna (Kundali, Milan aur Hast Rekha mein bhi) | sudhara: naya tool ab upar se khulta hai aur uska button patti mein dikhta hai |
| Pranayam, apna kram, kaise karein, drishti, aaj ka din, dhwani, sankalp, itihas, teeno roop | theek |

Naya test: `src/tests/malaDhyanAudit.test.tsx`.

## Kya nahi dekha
- Asli phone par: mic se recording, screen band hone par aawaz ka jap, lambi Chalisa ka apne-aap khisakna, phone ki garmi.
- Kaan se kisi dhwani ko nahi suna.
- Bina timer aur bina dhwani wala saada shvaas abhyas doosra page kholne par rukta hai; ek minute se zyada kiya ho to uske minute jud jaate hain.

## Mantra ki asli aawaz (aapka sawaal, 26 Dec)
App mein mantra ki bani-banayi aawaz abhi nahi hai. Jo aaj ho sakta hai: "Apni aawaz mein jap" (ek baar bolein, 108 baar bajega).
Computer ki Sanskrit aawaz aur khuli ijazat wali recording ki jaanch alag se chal rahi hai; robot jaisi hui to nahi banegi.

## Sirf vichar (bina haan ke nahi banega)
1. "Fir se shuru" ke baad kuch second "wapas laayein" button.
2. Library mein mantra chunte hi seedha maala khule.
3. Anushthan par "kab tak poora hoga" ki tareekh.
4. Mantra library mein khoj.
