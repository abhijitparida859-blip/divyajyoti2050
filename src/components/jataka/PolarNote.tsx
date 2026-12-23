import React from 'react';
import { Info } from 'lucide-react';
import { useI18n } from '../../localization/i18n';

/** Inside the polar circles Placidus has no answer and the Sun may not rise or set at all. */
export const isPolarBirth = (latitude: number): boolean => Math.abs(latitude) >= 66;

export const POLAR_NOTE = {
  or: 'ଏହି ଜନ୍ମସ୍ଥାନ ମେରୁ ପାଖରେ। ସେଠାରେ କିଛି ଦିନ ସୂର୍ଯ୍ୟ ଉଏଁ ନାହିଁ ବା ଅସ୍ତ ହୁଏ ନାହିଁ, ଆଉ ପ୍ଲାସିଡସ୍ ଭାବ ବାହାରେ ନାହିଁ। ତେଣୁ ଭାବ ଚଳିତ, KP ଭାବ, ବଳ ଓ ସୂର୍ଯ୍ୟୋଦୟରୁ ଗଣା ଲଗ୍ନ ଏଠାରେ କେବଳ ଆନୁମାନିକ। ଗ୍ରହଙ୍କ ରାଶି, ନକ୍ଷତ୍ର ଓ ଦଶା ଠିକ୍ ଅଛି।',
  hi: 'यह जन्म स्थान ध्रुव के पास है। वहाँ कुछ दिन सूर्य उगता या डूबता ही नहीं, और प्लेसिडस भाव नहीं निकलते। इसलिए भाव चलित, KP भाव, बल और सूर्योदय से गिने लग्न यहाँ केवल अनुमानित हैं। ग्रहों की राशि, नक्षत्र और दशा ठीक हैं।',
  en: 'This birthplace is close to a pole. On some days the Sun does not rise or set there, and Placidus houses do not exist. So Bhava Chalit, KP houses, the strengths and the Lagnas counted from sunrise are only approximate here. The signs, nakshatras and dashas are not affected.',
};

export const PolarNote: React.FC<{ latitude: number }> = ({ latitude }) => {
  const { language } = useI18n();
  if (!isPolarBirth(latitude)) return null;
  return (
    <p data-testid="kundali-polar-note" className="flex items-start gap-2 rounded-xl border border-dj-info/40 bg-dj-info/10 px-3 py-2 text-xs leading-relaxed text-dj-text">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-dj-info" aria-hidden="true" />
      <span>{POLAR_NOTE[language]}</span>
    </p>
  );
};
