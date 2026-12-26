// Where the app's data, books, pictures and code come from. Name a source here only when the app
// really uses it, with its licence.
import React from 'react';
import { useI18n, type Language } from '../../localization/i18n';
import { ScrollText } from 'lucide-react';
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
      { name: 'Brihat Jataka, tr. N. Chidambaram Iyer (1885)', what: { or: 'ବଡ଼ କୁଣ୍ଡଳୀ ପୁସ୍ତକ, ଗ୍ରହଙ୍କ ରଙ୍ଗ ଓ ଦିଗ, ଲଗ୍ନ', hi: 'बड़ी कुण्डली पुस्तक, ग्रहों के रंग और दिशा, लग्न', en: 'The big Kundali book, colours and directions of the planets, Lagna' }, licence: 'Public domain' },
      { name: 'Brihat Samhita, tr. N. Chidambaram Iyer (1884)', what: { or: 'ହସ୍ତରେଖା, ରାଶିଫଳ, ହୋରାର କାମ', hi: 'हस्तरेखा, राशिफल, होरा के काम', en: 'Palm reading, Rashifal, works of the Hora' }, licence: 'Public domain' },
      { name: 'Brahma Vaivarta Purana, Brahma Khanda', what: { or: 'ତିଥି ଅନୁସାରେ ଖାଇବା ନିୟମ', hi: 'तिथि के अनुसार खान-पान', en: 'Food rule by Tithi' }, licence: 'Read for facts' },
      { name: 'Muhurta Chintamani, Daivagya Rama; tika of Mahidhar Sharma', what: { or: 'ହୋରା, ଦିଗଶୂଳ, ଲଗ୍ନ', hi: 'होरा, दिशाशूल, लग्न', en: 'Hora, Dishashool, Lagna' }, licence: 'Read for facts' },
      { name: 'Garuda Purana, tr. Manmatha Nath Dutt (1908)', what: { or: 'ହସ୍ତରେଖା', hi: 'हस्तरेखा', en: 'Palm reading' }, licence: 'Public domain' },
      { name: 'Cheiro, Palmistry for All (1916)', what: { or: 'ହସ୍ତରେଖା', hi: 'हस्तरेखा', en: 'Palm reading' }, licence: 'Public domain' },
      { name: 'Brihat Stotra Ratnakara, Nirnayasagar Press (1912)', what: { or: 'ସ୍ତୋତ୍ରର ପାଠ ଯାଞ୍ଚ', hi: 'स्तोत्रों के पाठ की जाँच', en: 'Check of the stotra texts' }, licence: 'Public domain' },
      { name: 'Works of Sri Sankaracharya, vol. 18, Vani Vilas Press (1910)', what: { or: 'ସ୍ତୋତ୍ରର ପାଠ ଯାଞ୍ଚ', hi: 'स्तोत्रों के पाठ की जाँच', en: 'Check of the stotra texts' }, licence: 'Public domain' },
      { name: 'Pancharatna Gita, Durga Saptashati, Vedic Sukta Sangrah, Ramcharitmanas, Hanuman Chalisa', what: { or: 'ଗୀତା, ମନ୍ତ୍ର ଓ ସୂକ୍ତର ପାଠ ଯାଞ୍ଚ', hi: 'गीता, मंत्र और सूक्तों के पाठ की जाँच', en: 'Check of the Gita, mantra and sukta texts' }, licence: 'Gita Press, Gorakhpur' },
      { name: 'Nitya Karma Puja Prakash', what: { or: 'ପୂଜା ସାମଗ୍ରୀ ଓ ବିଧିର ଯାଞ୍ଚ', hi: 'पूजा सामग्री और विधि की जाँच', en: 'Check of the puja items and steps' }, licence: 'Gita Press, Gorakhpur' },
    ],
  },
  {
    id: 'code',
    title: { or: 'ଅକ୍ଷର ଓ ସଫ୍ଟୱେର୍', hi: 'अक्षर और सॉफ़्टवेयर', en: 'Fonts and software' },
    rows: [
      { name: 'Noto Sans and Noto Serif (Devanagari, Oriya), Outfit, Baloo Bhaina 2, Rozha One, Yatra One, Great Vibes; from Google Fonts', what: { or: 'ଅକ୍ଷର', hi: 'अक्षर', en: 'Letters' }, licence: 'SIL OFL 1.1' },
      { name: 'React, Three.js, Tailwind CSS, jsPDF, html2canvas, mp4-muxer', what: { or: 'ଆପର ଅଂଶ', hi: 'ऐप के हिस्से', en: 'Parts of the app' }, licence: 'MIT' },
      { name: 'Vagdhenu Sanskrit voice (prathoshap/vagdhenu, Hugging Face); sample lines: vagdhenu-data', what: { or: 'ଜପ ମାଳାର ମନ୍ତ୍ର ସ୍ୱର (କମ୍ପ୍ୟୁଟରରେ ତିଆରି)', hi: 'जप माला में मंत्रों की आवाज़ (कंप्यूटर से बनी)', en: 'The voice of the mantras in Jap Mala (made by a computer)' }, licence: 'Apache-2.0; CC BY 4.0' },
      { name: 'Lucide', what: { or: 'ଛୋଟ ଚିହ୍ନ', hi: 'छोटे चिह्न', en: 'Small icons' }, licence: 'ISC' },
    ],
  },
];

export const SOURCES_TITLE: Tri = { or: 'ତଥ୍ୟର ଉତ୍ସ ଓ ଶ୍ରେୟ', hi: 'जानकारी के स्रोत और श्रेय', en: 'Sources and credits' };

/**
 * Where the answers of the app come from (owner, 23 Dec 2026: tell the user that no AI makes them up). Say only
 * what is true: some readings (Phal Granth, Jeevan saar) are the app's own rules and name no book yet, so never
 * "everything is from old books"; and never a word about other apps.
 */
export const DATA_NOTE: { title: Tri; lines: Tri[] } = {
  title: { or: 'ଉତ୍ତର କେଉଁଠାରୁ ଆସେ', hi: 'जवाब कहाँ से आते हैं', en: 'Where the answers come from' },
  lines: [
    {
      or: 'ଏହି ଆପରେ AI କୌଣସି ଉତ୍ତର ତିଆରି କରେ ନାହିଁ। ପଞ୍ଚାଙ୍ଗ, କୁଣ୍ଡଳୀ ଓ ମେଳକର ଅଙ୍କ ଆପଣଙ୍କ ଫୋନ୍ ଗଣିତର ସୂତ୍ରରୁ ବାହାର କରେ।',
      hi: 'इस ऐप में AI कोई जवाब नहीं बनाता। पंचांग, कुण्डली और मिलान के अंक आपका फ़ोन गणित के सूत्रों से निकालता है।',
      en: 'No AI makes up answers in this app. Your phone works out the numbers of the Panchang, Kundali and matching from formulas.',
    },
    {
      or: 'ତେଣୁ ସମାନ ବିବରଣୀ ଦେଲେ ପ୍ରତିଥର ସମାନ ଉତ୍ତର ମିଳେ।',
      hi: 'इसलिए वही विवरण डालने पर हर बार वही जवाब मिलता है।',
      en: 'So the same details give the same answer every time.',
    },
    {
      or: 'ଯେଉଁ ଅର୍ଥ କୌଣସି ଗ୍ରନ୍ଥରୁ ନିଆଯାଇଛି, ସେହି ଗ୍ରନ୍ଥର ନାମ ଲେଖା ଅଛି। ଯେଉଁଠି ପଢ଼ନ୍ତୁ, କଥା କେଉଁଠାରୁ ଆସିଛି ତାହା ନିଶ୍ଚୟ ଦେଖନ୍ତୁ।',
      hi: 'जो अर्थ किसी ग्रंथ से लिया है, उस ग्रंथ का नाम लिखा है। आप कहीं भी पढ़ें, बात कहाँ से आई है यह ज़रूर देखें।',
      en: 'Where a meaning is taken from a book, that book is named. Wherever you read, do look at where the words come from.',
    },
  ],
};

export const DataNote: React.FC = () => {
  const { language } = useI18n();
  return (
    <section data-testid="data-note" className="rounded-2xl border border-dj-accent/40 bg-dj-accent/10 p-4">
      <h3 className="flex items-center gap-2 text-base font-semibold leading-snug">
        <ScrollText className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
        {DATA_NOTE.title[language]}
      </h3>
      {DATA_NOTE.lines.map((x) => (
        <p key={x.en} className="mt-1.5 text-sm leading-relaxed">{x[language]}</p>
      ))}
    </section>
  );
};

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
        <DataNote />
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
