// Where the app's data, books, pictures and code come from. Name a source here only when the app
// really uses it, with its licence.
import React from 'react';
import { useI18n, type Language } from '../../localization/i18n';
import { BottomSheet } from '../ui/BottomSheet';

type Tri = Record<Language, string>;

const GROUPS: { id: string; title: Tri; rows: { name: string; what: Tri; licence: string }[] }[] = [
  {
    id: 'places',
    title: { or: 'ସ୍ଥାନ', hi: 'जगहें', en: 'Places' },
    rows: [
      { name: 'India Post, All India Pincode Directory (data.gov.in)', what: { or: 'ଡାକଘର ଓ ପିନ୍', hi: 'डाकघर और पिन', en: 'Post offices and PIN codes' }, licence: 'GODL-India' },
      { name: 'GeoNames (geonames.org)', what: { or: 'ସହର ଓ ଗାଁ', hi: 'शहर और गाँव', en: 'Towns and villages' }, licence: 'CC BY 4.0' },
    ],
  },
  {
    id: 'sky',
    title: { or: 'ଆକାଶ', hi: 'आकाश', en: 'The sky' },
    rows: [
      { name: 'NASA/JPL Horizons, DE441', what: { or: 'ଗ୍ରହ ସ୍ଥିତିର ଯାଞ୍ଚ', hi: 'ग्रहों की स्थिति की जाँच', en: 'Check of the planet positions' }, licence: 'NASA/JPL' },
      { name: 'Jean Meeus, Astronomical Algorithms', what: { or: 'ଗଣନାର ସୂତ୍ର', hi: 'गणना के सूत्र', en: 'Formulas of the calculation' }, licence: 'Willmann-Bell' },
    ],
  },
  {
    id: 'books',
    title: { or: 'ଗ୍ରନ୍ଥ', hi: 'ग्रंथ', en: 'Books' },
    rows: [
      { name: 'Brihat Jataka, tr. N. Chidambaram Iyer (1885)', what: { or: 'ବଡ଼ କୁଣ୍ଡଳୀ ପୁସ୍ତକ', hi: 'बड़ी कुण्डली पुस्तक', en: 'The big Kundali book' }, licence: 'Public domain' },
      { name: 'Brihat Samhita, tr. N. Chidambaram Iyer (1884)', what: { or: 'ହସ୍ତରେଖା', hi: 'हस्तरेखा', en: 'Palm reading' }, licence: 'Public domain' },
      { name: 'Cheiro, Palmistry for All (1916)', what: { or: 'ହସ୍ତରେଖା', hi: 'हस्तरेखा', en: 'Palm reading' }, licence: 'Public domain' },
    ],
  },
  {
    id: 'code',
    title: { or: 'ଅକ୍ଷର ଓ ସଫ୍ଟୱେର୍', hi: 'अक्षर और सॉफ़्टवेयर', en: 'Fonts and software' },
    rows: [
      { name: 'Google Noto Fonts', what: { or: 'ଅକ୍ଷର', hi: 'अक्षर', en: 'Letters' }, licence: 'SIL OFL 1.1' },
      { name: 'React, Three.js, Tailwind CSS, jsPDF, html2canvas, mp4-muxer', what: { or: 'ଆପର ଅଂଶ', hi: 'ऐप के हिस्से', en: 'Parts of the app' }, licence: 'MIT' },
      { name: 'Lucide', what: { or: 'ଛୋଟ ଚିହ୍ନ', hi: 'छोटे चिह्न', en: 'Small icons' }, licence: 'ISC' },
    ],
  },
];

export const SOURCES_TITLE: Tri = { or: 'ତଥ୍ୟର ଉତ୍ସ ଓ ଶ୍ରେୟ', hi: 'जानकारी के स्रोत और श्रेय', en: 'Sources and credits' };

export const SourcesSheet: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { language } = useI18n();
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={SOURCES_TITLE[language]}
      closeLabel={language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'बंद करें' : 'Close'}
      testId="sources-sheet"
      backKey="djSources"
      zClass="z-[10045]"
    >
      <div className="space-y-4">
        {GROUPS.map((g) => (
          <section key={g.id}>
            <h3 className="mb-1.5 text-base font-semibold text-dj-accent">{g.title[language]}</h3>
            <dl className="divide-y divide-dj-line rounded-2xl border border-dj-line bg-dj-surface px-4">
              {g.rows.map((r) => (
                <div key={r.name} className="py-2.5">
                  <dt data-no-translit="true" className="text-sm font-semibold leading-snug">{r.name}</dt>
                  <dd className="text-sm leading-snug text-dj-muted">{r.what[language]} · <span data-no-translit="true">{r.licence}</span></dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <p className="text-sm leading-relaxed text-dj-muted">
          {language === 'or'
            ? 'ରେକର୍ଡ ହୋଇଥିବା ସଙ୍ଗୀତର ଶିଳ୍ପୀ ଓ ଉତ୍ସ ଶୁଭ ବାର୍ତ୍ତାରେ ପ୍ରତି ଧୁନ୍ ତଳେ ଲେଖା ଅଛି।'
            : language === 'hi'
              ? 'रिकॉर्ड किए संगीत के कलाकार और स्रोत शुभ संदेश में हर धुन के नीचे लिखे हैं।'
              : 'The artist and source of each recorded tune stand below it in Greetings.'}
        </p>
      </div>
    </BottomSheet>
  );
};
