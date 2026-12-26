// Whose rule a list of ceremony days follows; shown by both lists of the Calendar page.
import type { ShubhaMuhurta } from './odia_calendar_engine';
import { localAlmanacOf } from './samskaraMuhurta';

type Tri = { or: string; hi: string; en: string };

/** Whose rule the days follow, wherever printed lists do not agree with one another. */
export function ruleNoteFor(kind: 'all' | ShubhaMuhurta['type'], stateEn: string): Tri | null {
  const local = localAlmanacOf(stateEn);
  const weddings = kind === 'vivaha' || kind === 'all';
  if (weddings && local === 'tamil') {
    return {
      or: 'ବିବାହ ଦିନ ତାମିଲ ପାଞ୍ଜି ନିୟମରେ: ଆଡି, ପୁରଟ୍ଟାସି, ମାର୍ଗଳିରେ ନାହିଁ; ମଙ୍ଗଳବାର ଓ ଶନିବାର ନାହିଁ। ଛପା ତାମିଲ ତାଲିକାରେ ଏଥିରୁ କିଛି କମ୍ ଦିନ ଥାଏ।',
      hi: 'विवाह के दिन तमिल पंचांग के नियम से हैं: आडि, पुरट्टासि और मार्गळि में नहीं; मंगलवार और शनिवार नहीं। छपी तमिल सूचियों में इनसे कुछ कम दिन होते हैं।',
      en: 'Wedding days follow the Tamil almanac rule: none in Aadi, Purattasi and Margazhi, none on Tuesday or Saturday. Printed Tamil lists give somewhat fewer days.',
    };
  }
  if (weddings && local === 'malayalam') {
    return {
      or: 'ଏହି ବିବାହ ଦିନ ସାଧାରଣ (ଉତ୍ତର ଭାରତୀୟ) ନିୟମରେ। କେରଳର ଛପା ପଞ୍ଚାଙ୍ଗ ଅଲଗା ନିୟମ ମାନେ ଓ ବହୁତ କମ୍ ଦିନ ଦିଏ, ତେଣୁ ସ୍ଥାନୀୟ ଜ୍ୟୋତିଷଙ୍କୁ ପଚାରନ୍ତୁ।',
      hi: 'ये विवाह के दिन सामान्य (उत्तर भारतीय) नियम से हैं। केरल के छपे पंचांग अलग नियम मानते हैं और बहुत कम दिन देते हैं, इसलिए स्थानीय ज्योतिषी से पूछें।',
      en: 'These wedding days follow the common (north Indian) rule. Printed Kerala almanacs keep other rules and give far fewer days, so ask a local astrologer.',
    };
  }
  if (local === 'odia' && kind === 'vivaha') {
    return {
      or: 'ବିବାହ ଦିନ ଓଡ଼ିଆ ପାଞ୍ଜି ନିୟମରେ। ଛପା ଓଡ଼ିଆ ତାଲିକାଗୁଡ଼ିକ ନିଜେ ଅଲଗା ଅଲଗା: ୨୦୨୭ରେ କେଉଁଥିରେ ୩୮ ଦିନ, କେଉଁଥିରେ ୭୬। ତେଣୁ ଦିନ ସ୍ଥିର କରିବା ପୂର୍ବରୁ ନିଜ ପଣ୍ଡିତଙ୍କୁ ପଚାରନ୍ତୁ।',
      hi: 'विवाह के दिन ओड़िआ पंचांग के नियम से हैं। छपी ओड़िआ सूचियाँ आपस में ही अलग हैं: २०२७ में किसी में ३८ दिन, किसी में ७६। इसलिए दिन तय करने से पहले अपने पंडित से पूछें।',
      en: 'Wedding days follow the Odia almanac rule. Printed Odia lists differ among themselves: 38 days in one for 2027, 76 in another. So ask your priest before you fix a day.',
    };
  }
  if (local === 'odia' && kind === 'gruhapravesha') {
    return {
      or: 'ଏହି ଦିନ ସାଧାରଣ (ଉତ୍ତର ଭାରତୀୟ) ନିୟମରେ। ଛପା ଓଡ଼ିଆ ପାଞ୍ଜିର ଗୃହପ୍ରତିଷ୍ଠା ଦିନ ଏଥିରୁ ଅଧିକାଂଶ ଅଲଗା, ତେଣୁ ନିଜ ପାଞ୍ଜି ବା ପଣ୍ଡିତଙ୍କ ସହ ମିଳାନ୍ତୁ।',
      hi: 'ये दिन सामान्य (उत्तर भारतीय) नियम से हैं। छपे ओड़िआ पंचांग के गृह प्रतिष्ठा के दिन इनसे ज़्यादातर अलग हैं, इसलिए अपने पंचांग या पंडित से मिला लें।',
      en: 'These days follow the common (north Indian) rule. The Gruha Pratistha days of the printed Odia almanac are mostly different, so check with your own almanac or priest.',
    };
  }
  if (kind === 'gruhapravesha' && !local) {
    return {
      or: 'ଛପା ତାଲିକା ସବୁ ଏକା ନୁହେଁ: କିଛି ତାଲିକା ଧନୁ ମାସ (ଖରମାସ, ଡିସେମ୍ବର ମଝିରୁ ଜାନୁଆରୀ ମଝି) ଛାଡ଼ିଦିଏ, କିଛି ତାହାର ଦିନ ଦିଏ। ଏଠାରେ ସେହି ଦିନ ଅଛି; ଘରେ ଖରମାସ ମାନୁଥିଲେ ଛାଡ଼ନ୍ତୁ।',
      hi: 'छपी सूचियाँ एक जैसी नहीं हैं: कुछ खरमास (धनु मास, मध्य दिसंबर से मध्य जनवरी) छोड़ देती हैं, कुछ उसके दिन देती हैं। यहाँ वे दिन शामिल हैं; घर में खरमास मानते हों तो उन्हें छोड़ दें।',
      en: 'Printed lists differ: some leave out Kharmas (Sun in Dhanu, mid December to mid January), some give days in it. Those days are shown here; leave them out if your family keeps Kharmas.',
    };
  }
  if (kind === 'vivaha' || kind === 'gruhapravesha') {
    return {
      or: 'ରାଜ୍ୟର ଛପା ପାଞ୍ଜିରେ କିଛି ଦିନ ଅଲଗା ହୋଇପାରେ, କାରଣ ନିୟମ ସବୁଠି ଏକା ନୁହେଁ।',
      hi: 'राज्य के छपे पंचांग में कुछ दिन अलग हो सकते हैं, क्योंकि नियम हर जगह एक नहीं हैं।',
      en: 'The printed almanac of your state may give some other days, because the rules are not the same everywhere.',
    };
  }
  if (kind === 'bratopanayana' || kind === 'vyavasaya') {
    return {
      or: 'ଏହି କାମ ପାଇଁ ଛପା ତାଲିକାଗୁଡ଼ିକ ନିଜେ ଅଲଗା ଅଲଗା। ଏଠାରେ କଡ଼ା ନିୟମର ଅଳ୍ପ ଦିନ ଅଛି; ଅନ୍ୟ ତାଲିକାରେ ଅଧିକ ଦିନ ମିଳିପାରେ।',
      hi: 'इस काम की छपी सूचियाँ आपस में ही अलग हैं। यहाँ कड़े नियम के थोड़े दिन हैं; दूसरी सूची में ज़्यादा दिन मिल सकते हैं।',
      en: 'Printed lists for this work differ among themselves. Here are the few days of the strict rule; another list may have more.',
    };
  }
  return null;
}
