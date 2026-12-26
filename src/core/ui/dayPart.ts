/**
 * The word for a time of day in Odia and Hindi ("୦୪:୦୧ ଅପରାହ୍ନ", "०४:०१ अपराह्न"). One table for the whole app,
 * so that the same minute is never "evening" on one screen and "afternoon" on another.
 */
export function dayPart(hour24: number, language: 'or' | 'hi'): string {
  const h = ((Math.floor(hour24) % 24) + 24) % 24;
  const i = h < 4 ? 0 : h < 7 ? 1 : h < 12 ? 2 : h < 17 ? 3 : h < 20 ? 4 : 5;
  return (language === 'or' ? OR_PARTS : HI_PARTS)[i];
}
const OR_PARTS = ['ନିଶୀଥ', 'ପ୍ରାତଃ', 'ପୂର୍ବାହ୍ନ', 'ଅପରାହ୍ନ', 'ସନ୍ଧ୍ୟା', 'ରାତ୍ରି'];
const HI_PARTS = ['निशीथ', 'प्रातः', 'पूर्वाह्न', 'अपराह्न', 'सायं', 'रात्रि'];
