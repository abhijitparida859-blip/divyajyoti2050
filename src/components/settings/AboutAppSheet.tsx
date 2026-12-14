// The one place for the notes about the app: how it works things out, what to confirm yourself,
// privacy. Opened from Settings. No page carries its own disclaimer at the bottom any more.
import React from 'react';
import { CalendarDays, ChevronRight, FileText, HandHeart, Headphones, Landmark, ShieldCheck, Sparkles, SunMedium } from 'lucide-react';
import { useI18n, type Language } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { DivyaJyotiBrandLogo } from '../common/DivyaJyotiBrandLogo';
import { BottomSheet } from '../ui/BottomSheet';

type Tri = Record<Language, string>;

const NOTES: { id: string; icon: React.ReactNode; title: Tri; text: Tri }[] = [
  {
    id: 'method',
    icon: <SunMedium className="h-5 w-5" />,
    title: { or: 'ସମୟ କିପରି ବାହାରେ', hi: 'समय कैसे निकलते हैं', en: 'How the times are worked out' },
    text: {
      or: 'ସବୁ ସମୟ, ତିଥି ଓ ପର୍ବ ଆପଣଙ୍କ ସ୍ଥାନର ସୂର୍ଯ୍ୟୋଦୟ ଓ ଲାହିଡ଼ୀ ଅୟନାଂଶରୁ ଏହି ଆପ୍ ନିଜେ ଗଣନା କରେ।',
      hi: 'सभी समय, तिथि और पर्व यह ऐप आपकी जगह के सूर्योदय और लाहिड़ी अयनांश से ख़ुद निकालता है।',
      en: 'The app works out every time, Tithi and festival itself, from the sunrise of your place and the Lahiri ayanamsa.',
    },
  },
  {
    id: 'regional',
    icon: <CalendarDays className="h-5 w-5" />,
    title: { or: 'ପର୍ବ-ବ୍ରତର ତାରିଖ', hi: 'पर्व-व्रत की तारीख़', en: 'Dates of festivals and vrats' },
    text: {
      or: 'ଅଞ୍ଚଳ ଓ ସମ୍ପ୍ରଦାୟ ଅନୁସାରେ କିଛି ବ୍ରତ-ପର୍ବ ଗୋଟିଏ ଦିନ ଆଗ-ପଛ ହୋଇପାରେ।',
      hi: 'क्षेत्र और संप्रदाय के अनुसार कुछ व्रत-पर्व एक दिन आगे-पीछे हो सकते हैं।',
      en: 'Some vrats and festivals can fall a day apart by region and tradition.',
    },
  },
  {
    id: 'ceremony',
    icon: <HandHeart className="h-5 w-5" />,
    title: { or: 'ବଡ଼ ଶୁଭ କାର୍ଯ୍ୟ ପୂର୍ବରୁ', hi: 'बड़े शुभ कार्य से पहले', en: 'Before a big ceremony' },
    text: {
      or: 'ବିବାହ, ଉପନୟନ, ଗୃହପ୍ରବେଶ ବା ଶ୍ରାଦ୍ଧ ପୂର୍ବରୁ ନିଜ ପଣ୍ଡିତଙ୍କୁ ଥରେ ପଚାରନ୍ତୁ।',
      hi: 'विवाह, उपनयन, गृहप्रवेश या श्राद्ध से पहले अपने पंडित जी से एक बार पूछ लें।',
      en: 'Please ask your own priest once before a wedding, Upanayana, housewarming or Shraddha.',
    },
  },
  {
    id: 'holidays',
    icon: <Landmark className="h-5 w-5" />,
    title: { or: 'ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି', hi: 'सरकारी व बैंक छुट्टियाँ', en: 'Government and bank holidays' },
    text: {
      or: 'କେବଳ ସୂଚନା ପାଇଁ: ରାଜ୍ୟ ସରକାର ଓ ନିଜ ବ୍ୟାଙ୍କର ତାଲିକା ଦେଖି ନିଶ୍ଚିତ କରନ୍ତୁ।',
      hi: 'सिर्फ़ जानकारी के लिए हैं: राज्य सरकार और अपने बैंक की सूची से पक्का कर लें।',
      en: 'For information only: please confirm them with your state government and your bank.',
    },
  },
  {
    id: 'jyotish',
    icon: <Sparkles className="h-5 w-5" />,
    title: { or: 'କୁଣ୍ଡଳୀ, ମିଳନ, ରାଶିଫଳ, ହସ୍ତରେଖା', hi: 'कुंडली, मिलान, राशिफल, हस्तरेखा', en: 'Kundali, matching, Rashifal, palm reading' },
    text: {
      or: 'ଏହା ପରମ୍ପରା ଓ ଶ୍ରଦ୍ଧାର କଥା, ନିଶ୍ଚିତ ଭବିଷ୍ୟତ ନୁହେଁ। ସ୍ୱାସ୍ଥ୍ୟ, ଟଙ୍କା ବା ଆଇନର ନିଷ୍ପତ୍ତି ପାଇଁ ସେହି ବିଷୟର ଜାଣକାରଙ୍କୁ ପଚାରନ୍ତୁ।',
      hi: 'ये परंपरा और श्रद्धा की बातें हैं, पक्का भविष्य नहीं। सेहत, पैसे या क़ानून के फ़ैसले के लिए उस विषय के जानकार से पूछें।',
      en: 'These are matters of tradition and faith, not a certain future. For health, money or legal decisions, ask someone qualified.',
    },
  },
  {
    id: 'dhyana',
    icon: <Headphones className="h-5 w-5" />,
    title: { or: 'ଧ୍ୟାନର ସ୍ୱର', hi: 'ध्यान की ध्वनियाँ', en: 'Sounds for meditation' },
    text: {
      or: 'ମନ ଶାନ୍ତ କରିବା ପାଇଁ ଏହି ଆପ୍ ନିଜେ ଏହି ସ୍ୱର ତିଆରି କରେ। ଏହା କୌଣସି ଚିକିତ୍ସା ନୁହେଁ।',
      hi: 'मन शांत करने के लिए ये ध्वनियाँ ऐप ख़ुद बनाता है। यह कोई इलाज नहीं है।',
      en: 'The app makes these sounds itself, to help you sit calmly. They are not a medical treatment.',
    },
  },
];

const rowClass =
  'flex w-full min-h-[3.25rem] items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 py-2.5 text-left text-base font-medium cursor-pointer hover:bg-dj-surface-2';

export const AboutAppBody: React.FC<{ onOpenCredits?: () => void }> = ({ onOpenCredits }) => {
  const { language, t } = useI18n();
  const pick = (x: Tri) => x[language];
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <DivyaJyotiBrandLogo size="sm" className="shrink-0" />
        <div className="text-lg font-bold leading-tight text-dj-accent">{t('app_name')}</div>
      </div>
      <ul data-testid="app-disclaimer" className="divide-y divide-dj-line rounded-2xl border border-dj-line bg-dj-surface px-4">
        {NOTES.map((n) => (
          <li key={n.id} className="flex gap-3 py-3">
            <span className="mt-0.5 shrink-0 text-dj-accent">{n.icon}</span>
            <div className="min-w-0">
              <h3 className="text-base font-semibold leading-snug">{pick(n.title)}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-dj-muted">{pick(n.text)}</p>
            </div>
          </li>
        ))}
      </ul>
      <a href="/privacy-policy.html" target="_blank" rel="noopener noreferrer" data-testid="about-privacy-link" className={rowClass}>
        <ShieldCheck className="h-5 w-5 shrink-0 text-dj-accent" />
        <span className="flex-1">{pick({ or: 'ଗୋପନୀୟତା ନୀତି ଓ ନିୟମ', hi: 'गोपनीयता नीति व नियम', en: 'Privacy policy and terms' })}</span>
        <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" />
      </a>
      <button type="button" data-testid="about-credits-btn" onClick={onOpenCredits} className={rowClass}>
        <FileText className="h-5 w-5 shrink-0 text-dj-accent" />
        <span className="flex-1">{pick({ or: 'ଆଇନଗତ ସୂଚନା ଓ ଶ୍ରେୟ', hi: 'कानूनी सूचना व श्रेय', en: 'Legal notes and credits' })}</span>
        <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" />
      </button>
    </div>
  );
};

export const AboutAppSheet: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { language } = useI18n();
  const pick = (x: Tri) => x[language];
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={pick({ or: 'ଆପ୍ ବିଷୟରେ ଓ ସୂଚନା', hi: 'ऐप के बारे में व सूचना', en: 'About the app and notes' })}
      closeLabel={pick({ or: 'ବନ୍ଦ କରନ୍ତୁ', hi: 'बंद करें', en: 'Close' })}
      testId="about-app-sheet"
      backKey="djAboutApp"
    >
      <AboutAppBody
        onOpenCredits={() => {
          onClose();
          entitlementService.openModal({ tab: 'about' });
        }}
      />
    </BottomSheet>
  );
};