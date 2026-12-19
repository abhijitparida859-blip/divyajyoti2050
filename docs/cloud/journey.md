# Journey ("मेरा व्रत और जप का सफ़र") — cloud check, 19 Dec 2026

Abhi ne ek aur chhota page check karne ko kaha. Ye page CLOUD_KAAM.md mein kisi session ke naam nahi tha.
Sirf ye files badli: `src/components/daily/JourneyScreen.tsx`, `src/core/daily/sadhanaJourney.ts`, naya test
`src/tests/cloudJourneyCheck.test.tsx`. Koi naya feature nahi, koi daam nahi, merge nahi.

## Kya check kiya, kya nahi
- Cloud mein browser / phone nahi chalta. Code padh kar aur tests se check kiya; screen par nahi dekha.
- Do saal ke har Ekadashi din par check kiya ki "मैंने रखा" ka tick Ekadashi ginti mein aata hai: haan, koi nahi chhoota.

## Checklist
| Cheez | Haal |
|---|---|
| More menu se khulna, back se band | theek: Services tile `journey`, `useBackToClose` |
| 4 ginti (lagatar din, jap, minute dhyan, vrat) | sudhara: dhyan minute |
| Kuch na kiya ho to khaali, koi banaya hua number nahi | theek |
| 12 mahine ka naksha | sudhara: mahine ke naam bahut chhote, label sirf English |
| Vrat: aaj + pichhla hafta tick, agle 30 din sirf dikhe | theek: aage ke din tick nahi hote |
| Padav (milestone): ginti jodi hui, Ekadashi ginti | theek |
| "जप माला / ध्यान खोलें" button | theek (code mein); phone par ek baar dekhna (neeche) |
| Teen bhasha | sudhara: naksha ka label |

## Galtiyan sudhari
1. **Dhyan ke minute alag**: Journey kul second ko 60 se bhaag dekar round karta tha, isliye 20 second ka dhyan
   "0 minute" dikhta tha (par din ginti mein tha). Ab wahi `dhyanaMinutes` jo Dhyan page (PR #40) mein hai:
   dono jagah ek hi minute.
2. **Mahine ke naam 9 px** the (niyam: kam se kam 11 px). Ab 11 px, upar thodi jagah badhayi.
3. **Naksha ka label sirf "year"** (English) tha, aur har din ka naam "2026-12-19" jaisa. Ab teen bhasha mein label
   aur din ka poora naam ("शनिवार, 19 दिसंबर 2026").

## Baaki (pakka nahi, isliye nahi badla)
- "जप माला खोलें" button pehle screen band karta hai, phir 0 ms baad page badalta hai. Back-button wala marker hatna
  bhi usi waqt hota hai; kuch phone par ye wapas purane page par le ja sakta hai. Bina phone ke pakka nahi kar
  saka. Phone par ek baar dabakar dekhein: Mala khule to theek.
- Screen raat 12 baje ke paar khuli rahe to "आज" kal wala hi rehta hai jab tak dobara na kholein. Bahut kam hota hai.

## Sujhav (sirf idea)
1. Naksha ke din par tap karne se us din ka jap / dhyan / vrat dikhe.
2. Padav poora hone par chhota sa badhai sandesh, share card ke saath.
3. Vrat tick ke saath ek line note ("nirjala", "phalahar").
4. Mahine ke hisaab se kul jap ka chhota graph.
5. Agle vrat ka reminder seedha yahan se (reminder system pehle se hai).
6. Parivar ke sadasya ke liye alag journey (baad mein).
7. Naksha mein jap / dhyan / vrat ke alag rang ka option.
8. Backup mein vrat tick pehle se hain; restore ke baad ek "sab wapas aaya" line.

## Free / ad / paid (sirf sujhav, owner tay karenge)
| Feature | Sujhav |
|---|---|
| 4 ginti, naksha, padav | free |
| Vrat tick | free |
| Share card (idea 2), alag rang, parivar journey | baad mein: rewarded ad ya paid, owner ki marzi |
| Ad | neeche chhota banner hi, full-screen nahi (page par log kuch karte nahi, sirf dekhte hain) |

## Tests
- `npx tsc --noEmit`: ok
- `npx vitest run`: 169 files, 1111 tests pass (4 naye: `cloudJourneyCheck.test.tsx`)
- `npm run build`: ok (sirf purani chunk-size warning)
