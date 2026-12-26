# Jap Mala: mantra sunkar jap

Branch `cloud/mala-mantra-voice`, 26 Dec 2026.

## User ko kya milta hai

- Jap Mala ke page par ek button: **"मंत्र सुनकर जप"**. Dabate hi shuru ka sangeet ek baar bajta hai, phir mantra
  utni hi baar bolta hai jitna lakshya chuna hai (11, 21, 27, 54, 108, 1008), aur aakhri mantra ke baad samapan ka sangeet ek baar.
- Har mantra ke **aakhri shabd par ek ginti**. Mala, aaj ka jap, sankalp aur itihas sab isi se badhte hain.
- Beech mein roko to ginti wahin rehti hai; dobara dabane par wahin se aage. Aadha bola mantra nahi gina jata.
- 27, 54, 81… ke baad thodi der sirf sangeet (saans lene ki jagah). 
- "ध्वनि" mein sangeet chuno: भोर, मंदिर, वीणा, ya **संगीत नहीं**; sangeet ki aawaz alag se kam-zyada hoti hai.
- Doosre page par jaane par bhi chalta hai, wahan neeche rokne ka button rehta hai.
- Saath mein ungli se bhi ginoge to dono jud jaate hain aur lakshya par sab ruk jata hai.

## Kaunse mantra abhi bolte hain

Das: Gayatri, Mahamrityunjaya, Om Namah Shivaya, Om Gam Ganapataye, Vakratunda Mahakaya, Hare Krishna, Om Namo Bhagavate
Vasudevaya, Om Ham Hanumate, Om Aim Saraswatyai, Jai Jagannath. Baaki (Lakshmi, Navarna, navagraha, beej, lambe stotra) ek-ek karke, har shabd jaanch kar hi aayenge.
Jis mantra ki aawaz nahi hai wahan app saaf likhta hai aur jo sune ja sakte hain unke naam deta hai.

## Kaise bana hai

- Aawaz ki file mein mantra **ek hi baar** hai. Sangeet alag file mein, chhote tukdon mein (aath-aath taal), jinhe
  `core/audio/mantraPlayer.ts` har baar alag kram mein jodta hai, isliye 1008 jap tak bhi jod sunai nahi deta.
- Sab kuch phone ki sound ghadi par pehle se rakha jata hai: phone vyast ho ya screen band, taal aur ginti nahi bigadti.
- Aawaz ek muft Sanskrit model (Vagdhenu, Apache-2.0) se **computer par** bani hai; model app mein nahi hai. Yeh baat
  app mein likhi hai (dhwani ka card, Settings → Sources). Vedic svar ka daava nahi hai.
- Sangeet app ke apne vaadyon se bana hai: `scripts/mantra-music/music.ts`; ek jap ki file: `voice.ts`.
- Chhote naye mantron (Ganapati, Hanuman, Saraswati, Vasudevaya) mein "Om" alag se bana kar aage rakha gaya hai: saath bolne par woh "Um" jaisa sunai deta tha. Sunne wala model ab bhi is Om ko "ऊं" ke paas sunta hai (Om Namah Shivaya mein bhi): yeh kaan se sun kar tay karna hai.
- Vajan: teen sangeet milkar 2.4 MB, har mantra 0.04 se 0.13 MB.

## Jaanch

`src/tests/mantraPlayer.test.ts`: 11, 108 aur 1008 jap; mantra utni hi baar, ginti utni hi, ek shuruaat, ek samapan,
sangeet mein kahin khaali jagah nahi; page chhupa ho (second mein ek baar dekhta hai) tab bhi; ungli saath ginti kare;
beech mein rokna; phone call; file na khule. Sangeet ke neeche mantra ek sunne wale program ne sahi padha.

Asli phone par dekhna baaki: screen band karke 108 jap, phone call ke baad, Bluetooth, aur 1008 par garmi / battery.
