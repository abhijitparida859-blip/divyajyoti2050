# Parivar ki Tithi ("परिवार की तिथि याद") — cloud check, 19 Dec 2026

Abhi ne ek aur chhota page check karne ko kaha. Ye page CLOUD_KAAM.md mein kisi session ke naam nahi tha.
Sirf ye files badli: `src/components/daily/TithiYaadScreen.tsx`, `src/components/daily/FamilyTithiCard.tsx`,
`src/core/family/tithiYaad.ts`, naya test `src/tests/cloudTithiYaadCheck.test.tsx`.
Koi naya feature nahi, koi daam nahi (card ka daam aur ad wahi hai), merge nahi.

## Kya check kiya, kya nahi
- Cloud mein browser / phone nahi chalta. Code padh kar aur tests se check kiya; screen par nahi dekha.
- Tithi nikalne ka engine (`tithiAnniversaryEngine`) panjika ka hai, local session ka; use nahi chhua.

## Checklist
| Cheez | Haal |
|---|---|
| More menu se khulna, back se band | theek |
| Naam jodna: janm / vivah / shraddh, naam, rishta, tareekh, yaad | theek: naam aur tareekh bina Save band |
| Badalna, hatana ("हटाएँ?" puchh kar) | sudhara: ek jaisi id wale do naam saath badalte / hat-te |
| 40 naam ki seema | sudhara: button band tha par wajah nahi likhi thi |
| Agli tithi: aaj / kal / N din baad, maah aur tithi | theek: ek-ek karke nikalta hai, screen nahi atakti |
| Janm / vivah = suryoday ki tithi, shraddh = aparahna | theek (engine ka niyam, neeche likha hai) |
| Yaad: 7 din pehle 9 baje, ek shaam pehle 7 baje, us din 6:30 | theek |
| Phone mein notification band ho to "चालू करें" | theek |
| Parivar card (photo / PDF / WhatsApp), is saal aur agle saal | sudhara: 10 se zyada naam chupchap chhoot jaate the |
| Card: ek ad se 24 ghante, ya ek baar kharid | theek, badla nahi |
| Teen bhasha, ank | theek |

## Galtiyan sudhari
1. **Ek jaisi id**: purane Calendar list ke naam bina id ke aate to sabko "cal-undefined" id milti thi. Phir ek ko
   badalne ya hatane par sab saath badal / hat jaate. Ab har purane naam ko apni id milti hai, aur ek id do baar ho
   to doosra chhod diya jata hai.
2. **List bhari (40 naam)**: "नाम जोड़ें" button band ho jata tha, par kyun ye nahi likha tha. Ab button par likha
   aata hai "40 नाम पूरे हो गए" (teen bhasha mein).
3. **Parivar card par 10 hi naam**: card (`royalPatrikaRenderer`) pehle 10 tithi hi banata hai, baaki chupchap chhoot
   jaati thi. Ab 10 se zyada hon to card ke upar likha aata hai: "कार्ड पर पहली 10 तिथियाँ आएँगी; बाकी N सूची में हैं।"

## Baaki (meri files ke bahar)
- Card par 10 se zyada naam ke liye doosra page: ye renderer (`src/core/social/`) ka kaam hai, naya feature bhi. Owner tay karein.

## Sujhav (sirf idea)
1. Card mein 10 se zyada naam ke liye doosra page.
2. Har naam par "kitne saal" (yearsSince pehle se code mein hai, dikhta nahi).
3. Naam par tap karke us din ka poora Panchang kholna.
4. Shraddh ke din ke liye chhoti vidhi / samagri list (sirf sahi srot ke saath).
5. Parivar ke liye ek se zyada list (maayka / sasural).
6. Yaad ka samay khud chunna (abhi tay hai).
7. Card par parivar ki photo.
8. List bhari hone par purane naam ek saath hatane ka tareeka.

## Free / ad / paid
Owner ka faisla (19 Dec): page free; neeche sirf chhota banner, full-screen ad nahi; yaad wale notification mein
kabhi ad nahi; Premium lene par banner hat jaye. Abhi bana nahi hai (ads aur Premium system ke baad).

Parivar card jaisa hai waisa hi: ek ad se 24 ghante, ya ek baar kharid (daam nahi chhua).

## Tests
- `npx tsc --noEmit`: ok
- `npx vitest run`: 169 files, 1113 tests pass (6 naye: `cloudTithiYaadCheck.test.tsx`)
- `npm run build`: ok (sirf purani chunk-size warning)
