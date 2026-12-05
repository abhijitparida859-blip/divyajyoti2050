export interface PanjikaSource {
  id: string;
  name: {
    en: string;
    hi: string;
    or: string;
  };
  tradition: string;
  authority: string;
  description: {
    en: string;
    hi: string;
    or: string;
  };
}

export const ODIA_PANJIKA_SOURCES: PanjikaSource[] = [
  {
    id: 'mukti_mandap',
    name: {
      en: 'Puri Shri Mandira Mukti Mandap Panjika',
      hi: 'पुरी श्री मंदिर मुक्ति मण्डप पंचांग',
      or: 'ପୁରୀ ଶ୍ରୀମନ୍ଦିର ମୁକ୍ତିମଣ୍ଡପ ପାଞ୍ଜି'
    },
    tradition: 'Jagannath Temple Tradition',
    authority: 'Shree Jagannath Temple Administration, Puri',
    description: {
      en: 'Supreme spiritual authority for all rituals, Nitis, and festivals of Lord Jagannath in Puri.',
      hi: 'पुरी में महाप्रभु श्री जगन्नाथ के सभी उत्सवों, नीति एवं अनुष्ठानों का सर्वोच्च प्रामाणिक पंचांग।',
      or: 'ପୁରୀ ଶ୍ରୀମନ୍ଦିରର ସମସ୍ତ ନୀତିକାନ୍ତି, ଯାତ୍ରା ଓ ପର୍ବପର୍ବାଣି ପାଇଁ ସର୍ବୋଚ୍ଚ ପ୍ରାମାଣିକ ପାଞ୍ଜି।'
    }
  },
  {
    id: 'kohinoor',
    name: {
      en: 'Kohinoor Press Panjika (Cuttack)',
      hi: 'कोहिनूर प्रेस पंचांग (कटक)',
      or: 'କୋହିନୂର ପ୍ରେସ ପାଞ୍ଜି (କଟକ)'
    },
    tradition: 'Classical Odisha Grihastha Tradition',
    authority: 'Kohinoor Press, Cuttack (Est. 1935)',
    description: {
      en: 'Most trusted and widely followed traditional Odia almanac across every household in Odisha.',
      hi: 'ओडिशा के प्रत्येक घर में सर्वाधिक प्रचलित एवं विश्वसनीय पारंपरिक ओड़िया पंचांग।',
      or: 'ସମଗ୍ର ଓଡ଼ିଶାର ପ୍ରତି ଘରେ ସର୍ବାଧିକ ପଠିତ ଓ ସର୍ବଜନସ୍ୱୀକୃତ ପ୍ରାମାଣିକ ପାଞ୍ଜି।'
    }
  },
  {
    id: 'biraja',
    name: {
      en: 'Biraja Panjika (Jajpur Shaktipeeth)',
      hi: 'बिरजा पंचांग (जाजपुर शक्तिपीठ)',
      or: 'ବିରଜା ପାଞ୍ଜି (ଯାଜପୁର ଶକ୍ତିପୀଠ)'
    },
    tradition: 'Shakta & Tantric Siddhanta',
    authority: 'Maa Biraja Kshetra, Jajpur',
    description: {
      en: 'Ancient Shakta almanac followed for Durga Puja, Navaratri, and auspicious Shakta muhurtas.',
      hi: 'मां बिरजा शक्तिपीठ द्वारा अनुमोदित प्राचीन शाक्त एवं तांत्रिक गणना पंचांग।',
      or: 'ମା’ ବିରଜା କ୍ଷେତ୍ରର ପ୍ରାଚୀନ ଶାକ୍ତ ପରମ୍ପରା ଓ ଦୁର୍ଗାପୂଜା ପାଇଁ ବିଶେଷ ପ୍ରସିଦ୍ଧ ପାଞ୍ଜି।'
    }
  },
  {
    id: 'radharaman',
    name: {
      en: 'Radharaman Press Panjika',
      hi: 'राधारमण प्रेस पंचांग',
      or: 'ରାଧାରମଣ ପ୍ରେସ ପାଞ୍ଜି'
    },
    tradition: 'Siddhanta Jyotisha Tradition',
    authority: 'Radharaman Press, Cuttack',
    description: {
      en: 'Renowned for accurate mathematical planetary ephemeris and wedding muhurtas.',
      hi: 'सटीक गणितीय ग्रह गणना तथा विवाह, उपनयन मुहूर्तों के लिए प्रसिद्ध।',
      or: 'ସଠିକ୍ ଗ୍ରହ ସ୍ଫୁଟ, ବିବାହ, ବ୍ରତୋପନୟନ ଓ ଶୁଭ ମୁହୂର୍ତ୍ତ ନିର୍ଣ୍ଣୟ ପାଇଁ ପ୍ରସିଦ୍ଧ।'
    }
  },
  {
    id: 'khadiratna',
    name: {
      en: 'Asali Khadiratna Panjika',
      hi: 'असली खड़िरत्न पंचांग',
      or: 'ଅସଲି ଖଡ଼ିରତ୍ନ ପାଞ୍ଜି'
    },
    tradition: 'Pandit Khadiratna Hereditary Lineage',
    authority: 'Jyotirvid Parishad, Odisha',
    description: {
      en: 'Ancient astrological almanac preserving authentic palm-leaf manuscript calculations.',
      hi: 'ताड़पत्र पांडुलिपियों की प्राचीन गणनाओं को संजोने वाला प्रामाणिक पंचांग।',
      or: 'ପ୍ରାଚୀନ ତାଳପୋଥି ସିଦ୍ଧାନ୍ତ ଜ୍ୟୋତିଷ ଉପରେ ଆଧାରିତ ପାରମ୍ପରିକ ଗଣନା।'
    }
  },
  {
    id: 'drik_lahiri',
    name: {
      en: 'Rashtriya Drik Siddhanta (Govt of India)',
      hi: 'राष्ट्रीय दृक सिद्धांत पंचांग',
      or: 'ରାଷ୍ଟ୍ରୀୟ ଦୃକ୍ ସିଦ୍ଧାନ୍ତ ପାଞ୍ଜି'
    },
    tradition: 'Modern Astronomical Ephemeris',
    authority: 'Positional Astronomy Centre (IMD)',
    description: {
      en: 'Modern high-precision telescope-verified scientific Nirayana calendar.',
      hi: 'आधुनिक दूरबीन एवं खगोलीय वेधशाला द्वारा सत्यापित वैज्ञानिक पंचांग।',
      or: 'ଆଧୁନିକ ମହାକାଶ ବିଜ୍ଞାନ ଓ ବୈଜ୍ଞାନିକ ଦୃକ୍-ଗଣିତ ଦ୍ୱାରା ପ୍ରମାଣିତ ପାଞ୍ଜି।'
    }
  }
];

export const ODIA_MONTHS = [
  { id: 'baisakha', en: 'Baisakha', hi: 'वैशाख', or: 'ବୈଶାଖ', season: { en: 'Summer', hi: 'ग्रीष्म', or: 'ଗ୍ରୀଷ୍ମ' } },
  { id: 'jyestha', en: 'Jyestha', hi: 'ज्येष्ठ', or: 'ଜ୍ୟେଷ୍ଠ', season: { en: 'Summer', hi: 'ग्रीष्म', or: 'ଗ୍ରୀଷ୍ମ' } },
  { id: 'asadha', en: 'Asadha', hi: 'आषाढ़', or: 'ଆଷାଢ଼', season: { en: 'Monsoon', hi: 'वर्षा', or: 'ବର୍ଷା' } },
  { id: 'sravana', en: 'Sravana', hi: 'श्रावण', or: 'ଶ୍ରାବଣ', season: { en: 'Monsoon', hi: 'वर्षा', or: 'ବର୍ଷା' } },
  { id: 'bhadraba', en: 'Bhadraba', hi: 'भाद्रपद', or: 'ଭାଦ୍ରବ', season: { en: 'Autumn', hi: 'शरद', or: 'ଶରତ' } },
  { id: 'aswina', en: 'Aswina', hi: 'अश्विन', or: 'ଆଶ୍ୱିନ', season: { en: 'Autumn', hi: 'शरद', or: 'ଶରତ' } },
  { id: 'kartika', en: 'Kartika', hi: 'कार्तिक', or: 'କାର୍ତ୍ତିକ', season: { en: 'Late Autumn', hi: 'हेमंत', or: 'ହେମନ୍ତ' } },
  { id: 'margasira', en: 'Margasira', hi: 'मार्गशीर्ष', or: 'ମାର୍ଗଶୀର', season: { en: 'Winter', hi: 'हेमंत', or: 'ହେମନ୍ତ' } },
  { id: 'pausha', en: 'Pausha', hi: 'पौष', or: 'ପୌଷ', season: { en: 'Winter', hi: 'शिशिर', or: 'ଶିଶିର' } },
  { id: 'magha', en: 'Magha', hi: 'माघ', or: 'ମାଘ', season: { en: 'Winter', hi: 'शिशिर', or: 'ଶିଶିର' } },
  { id: 'phalguna', en: 'Phalguna', hi: 'फाल्गुन', or: 'ଫାଲ୍ଗୁନ', season: { en: 'Spring', hi: 'वसंत', or: 'ବସନ୍ତ' } },
  { id: 'chaitra', en: 'Chaitra', hi: 'चैत्र', or: 'ଚୈତ୍ର', season: { en: 'Spring', hi: 'वसंत', or: 'ବସନ୍ତ' } },
];

// NOTE: All Odisha and All-India festivals are computed dynamically from real astronomy
// in `odia_calendar_engine.ts` and `indianStateFestivals.ts` (1900–2150+), replacing legacy fixed-date lists.
