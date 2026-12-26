# Odia shabd galat kyon dikhte the

26 Dec 2026, branch `cloud/mala-mantra-voice`.

## Asli wajah: font

Odia mein "ସ୍ + ପ" ko jodkar "ସ୍ପ" font banata hai. Shabd app mein sahi likha ho, par jis font se woh bane usme jod ka
niyam na ho, to akshar alag-alag aur neeche halant ke saath aate hain. Dekhne mein yeh galat spelling lagti hai.

Teen jagah aisa hota tha (aur ek chauthi wajah neeche):

1. Font Google se internet par aata tha. Internet band ya dheema: doosra font. Ab font app ke andar hain (`src/fonts.css`).
2. App ki moti "serif" aur ginti wali "mono" likhawat mein Odia font ka naam hi nahi tha. Wahan font hone par bhi phone ka
   apna font lagta tha. Ab naam likha hai (`tailwind.config.js`), ghadi ke dial aur 3D haath mein bhi.
3. Card aur chitra (canvas) font aane se pehle ban sakte the aur phir sudharte nahi. Ab font app khulne se pehle load hota
   hai (`core/ui/appFonts.ts`).

4. Vaakya ke ant ka "।": Odia font ise pichhle akshar se chipka kar banate hain, isliye "ଭଲ।" padhne mein "ଭଲା" aur "ଆଣେ।"
   "ଆଣୋ" lagta tha. Ab "।" aur "॥" Hindi font se aate hain, thodi jagah chhod kar (`src/fonts.css`), poori app mein.

## Sach mein galat likhe shabd

App ke 11,500 alag Odia shabd Odia Wikipedia (36 lakh shabd) se milaye gaye. Lagbhag 45 shabd theek kiye, kai jagah: ଦସହରା → ଦଶହରା,
ନବଂଶ → ନବାଂଶ, ସେୟାର → ଶେୟାର, ମିଳାନ → ମେଳକ, ମହାଶିବରାତ୍ରୀ → ମହାଶିବରାତ୍ରି, ପର୍ବପର୍ବାଣୀ → ପର୍ବପର୍ବାଣି, ଛୁଅଁନ୍ତୁ → ଛୁଅନ୍ତୁ,
ଚାଳିସା → ଚାଳିଶା, ଯୋତକ → ଯୋଟକ, ବିଲ୍ବ → ବିଲ୍ୱ ... Ek shabd mein do Bangla akshar the (ଆଭିଜାତ୍ୟ), ek mein Hindi matra (ସିଙ୍ଗାପୁର).
Hindi mein "नवंश" aur "निरयन" theek hue.

## Jaanch

- Browser se poocha gaya ki har Odia shabd kis font se bana: 8 page aur unke tool, 12,218 tukde, ek bhi doosre font se nahi.
- Test `src/tests/odiaWords.test.ts`: purane galat shabd, do lipi ka mel, font ka naam.

## Baaki

Jo shabd Wikipedia mein nahi mile (jyotish ke shabd, doosre rajyon ke parvon ke naam, "chhapantu" jaise kriya-roop) unhe
padh kar dekha gaya, kisi Odia jaankaar ne nahi. Wikipedia mein bhi galtiyan hoti hain. Home screen widget aur notification
phone ke apne font se bante hain.
