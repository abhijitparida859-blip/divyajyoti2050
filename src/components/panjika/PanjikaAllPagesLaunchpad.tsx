// ============================================================================
//  PANJIKA ALL-8-PAGES LIVE CURIOSITY LAUNCHPAD ("ଅଷ୍ଟ-ସିଦ୍ଧି ଦିବ୍ୟ ସେବା ଦ୍ୱାର")
//  • Solves mobile hidden-tab discovery: surfaces ALL 8 other modules right on Page #1
//  • Dynamic live Panchanga hook copy using today's Vaara, Nakshatra & state context
//  • Zero Odisha leakage when user selects any non-Odisha state (all 36 States/UTs)
// ============================================================================
import React from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import type { NavTab } from '../layout/NavigationBar';

interface Props {
  vaaraLabel: string;
  vaaraLordLabel: string;
  nakshatraLabel: string;
  isOdishaState: boolean;
  isViewingToday?: boolean;
  onNavigate: (tab: NavTab) => void;
}

interface PortalCardSpec {
  tab: NavTab;
  emoji: string;
  tag: { or: string; hi: string; en: string };
  title: { or: string; hi: string; en: string };
  hook: { or: string; hi: string; en: string };
  cta: { or: string; hi: string; en: string };
  border: string;
  tagStyle: string;
  bg: string;
  featured?: boolean;
}

export const PanjikaAllPagesLaunchpad: React.FC<Props> = ({
  vaaraLabel,
  vaaraLordLabel,
  nakshatraLabel,
  isOdishaState,
  isViewingToday = true,
  onNavigate,
}) => {
  const { language } = useI18n();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const cards: PortalCardSpec[] = [
    {
      tab: 'palm',
      emoji: '🖐️',
      tag: { or: '🔥 ୩ଡି ସ୍କାନ୍', hi: '🔥 ३डी स्कैन', en: '🔥 3D SCAN' },
      title: {
        or: '୩ଡି ହସ୍ତରେଖା ବିଚାର',
        hi: '३डी हस्तरेखा स्कैन',
        en: '3D Palm Reading',
      },
      hook: {
        or: '୧୦ ସେକେଣ୍ଡରେ ହାତ ଫଟୋରୁ ରାଜଯୋଗ, ଧନ ରେଖା ଓ ଭବିଷ୍ୟତ ଜାଣନ୍ତୁ',
        hi: '१० सेकंड में हथेली की फोटो से राजयोग, धन रेखा व भविष्य जानें',
        en: 'Scan your palm in 10s to unlock Raja Yoga, career & destiny lines',
      },
      cta: { or: 'କ୍ୟାମେରା ଖୋଲନ୍ତୁ', hi: 'अभी स्कैन करें', en: 'Scan Palm Now' },
      border: 'border-pink-400/50 hover:border-pink-300',
      tagStyle: 'bg-pink-500/20 text-pink-200 border-pink-400/45',
      bg: 'linear-gradient(145deg, rgba(131,24,67,0.52) 0%, rgba(13,16,38,0.94) 65%)',
      featured: true,
    },
    {
      tab: 'jataka',
      emoji: '🔮',
      tag: { or: '📄 ୨୯-ପୃଷ୍ଠା', hi: '📄 २९-पेज', en: '📄 29P PDF' },
      title: {
        or: 'ଜନ୍ମ କୁଣ୍ଡଳୀ ଓ ଜାତକ',
        hi: 'जन्म कुंडली व जातक',
        en: 'Birth Chart (Kundali)',
      },
      hook: {
        or: 'ଷୋଡ଼ଶ ବର୍ଗ, ମହାଦଶା, ସାଢ଼େସାତୀ ଓ ସମ୍ପୂର୍ଣ୍ଣ ଜାତକ ଗ୍ରନ୍ଥ ପ୍ରସ୍ତୁତ କରନ୍ତୁ',
        hi: 'षोडश वर्ग, महादशा, साढ़ेसाती व संपूर्ण जन्मपत्रिका ग्रंथ पाएं',
        en: 'Generate 16 divisional charts, Mahadasha, Sade Sati & full PDF book',
      },
      cta: { or: 'କୁଣ୍ଡଳୀ ତିଆରି କରନ୍ତୁ', hi: 'कुंडली बनाएं', en: 'Make Kundali' },
      border: 'border-purple-400/50 hover:border-purple-300',
      tagStyle: 'bg-purple-500/20 text-purple-200 border-purple-400/45',
      bg: 'linear-gradient(145deg, rgba(76,29,149,0.52) 0%, rgba(13,16,38,0.94) 65%)',
      featured: true,
    },
    {
      tab: 'milan',
      emoji: '❤️',
      tag: { or: '💍 ୩୬ ଗୁଣ', hi: '💍 ३६ गुण', en: '💍 36 GUNA' },
      title: {
        or: 'ବିବାହ ଯୋଟକ ଓ ପ୍ରେମ ମେଳକ',
        hi: 'विवाह व लव मिलान',
        en: 'Marriage & Love Match',
      },
      hook: {
        or: 'ଅଷ୍ଟକୂଟ ୩୬-ଗୁଣ, ମଙ୍ଗଳ ଦୋଷ ଓ ନାମରୁ କପଲ୍ ଲଭ୍ ସ୍କୋର୍ ଯାଞ୍ଚ କରନ୍ତୁ',
        hi: '३६-गुण अष्टकूट, मंगल दोष और नाम से कपल लव स्कोर तुरंत जांचें',
        en: 'Instant 36-Guna Ashtakoota, Mangal Dosha & Couple Love Score card',
      },
      cta: { or: 'ମେଳକ ଯାଞ୍ଚ କରନ୍ତୁ', hi: 'मिलान जांचें', en: 'Check Match' },
      border: 'border-rose-400/50 hover:border-rose-300',
      tagStyle: 'bg-rose-500/20 text-rose-200 border-rose-400/45',
      bg: 'linear-gradient(145deg, rgba(136,19,55,0.5) 0%, rgba(13,16,38,0.94) 65%)',
      featured: true,
    },
    {
      tab: 'mala',
      emoji: '📿',
      tag: { or: '📿 ୧୦୮ ଜପ', hi: '📿 १०८ जप', en: '📿 108 JAPA' },
      title: {
        or: '୧୦୮ ରୁଦ୍ରାକ୍ଷ ଜପ ମାଳା',
        hi: '१०८ रुद्राक्ष जप माला',
        en: '108 Rudraksha Mala',
      },
      hook: isViewingToday
        ? {
            or: `ଆଜି ${vaaraLabel} (${vaaraLordLabel}) — ଆଜିର ସିଦ୍ଧ ମନ୍ତ୍ର ୧୦୮ ଥର ଜପ କରନ୍ତୁ`,
            hi: `आज ${vaaraLabel} (${vaaraLordLabel}) — आज का सिद्ध वार-मंत्र १०८ बार जपें`,
            en: `Today is ${vaaraLabel} (${vaaraLordLabel}) — chant today's 108 bead sankalpa`,
          }
        : {
            or: `${vaaraLabel} (${vaaraLordLabel}) — ସିଦ୍ଧ ବାର-ମନ୍ତ୍ର ୧୦୮ ଥର ଜପ କରନ୍ତୁ`,
            hi: `${vaaraLabel} (${vaaraLordLabel}) — सिद्ध वार-मंत्र १०८ बार जपें`,
            en: `${vaaraLabel} (${vaaraLordLabel}) — chant the sacred 108 bead sankalpa`,
          },
      cta: { or: 'ଜପ ଆରମ୍ଭ କରନ୍ତୁ', hi: '१०८ जप शुरू करें', en: 'Start 108 Japa' },
      border: 'border-amber-400/50 hover:border-amber-300',
      tagStyle: 'bg-amber-500/20 text-amber-200 border-amber-400/45',
      bg: 'linear-gradient(145deg, rgba(120,53,15,0.52) 0%, rgba(13,16,38,0.94) 65%)',
    },
    {
      tab: 'meditation',
      emoji: '🧘',
      tag: { or: '🎵 ୪୩୨ ହର୍ଜ୍ଜ୍', hi: '🎵 ४३२ हर्ट्ज़', en: '🎵 432Hz' },
      title: {
        or: 'ଧ୍ୟାନ ଓ ଗ୍ରହ-ଶାନ୍ତି ନାଦ',
        hi: 'ध्यान व ग्रह-शांति नाद',
        en: 'Dhyana & Sound Lab',
      },
      hook: isViewingToday
        ? {
            or: `ଆଜିର ${nakshatraLabel} ନକ୍ଷତ୍ର ପାଇଁ ୫-ମିନିଟ୍ ପ୍ରାଣାୟାମ ଓ ପବିତ୍ର ଧ୍ୱନି`,
            hi: `आज के ${nakshatraLabel} नक्षत्र हेतु ५-मिनट मानसिक शांति ध्वनि व प्राणायाम`,
            en: `5-min guided Pranayama & cosmic frequencies synced to ${nakshatraLabel}`,
          }
        : {
            or: `${nakshatraLabel} ନକ୍ଷତ୍ର ପାଇଁ ୫-ମିନିଟ୍ ପ୍ରାଣାୟାମ ଓ ପବିତ୍ର ଧ୍ୱନି`,
            hi: `${nakshatraLabel} नक्षत्र हेतु ५-मिनट मानसिक शांति ध्वनि व प्राणायाम`,
            en: `5-min guided Pranayama & cosmic frequencies synced to ${nakshatraLabel}`,
          },
      cta: { or: 'ଧ୍ୟାନ ଖୋଲନ୍ତୁ', hi: 'ध्यान शुरू करें', en: 'Enter Dhyana' },
      border: 'border-emerald-400/45 hover:border-emerald-300',
      tagStyle: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45',
      bg: 'linear-gradient(145deg, rgba(6,78,59,0.5) 0%, rgba(13,16,38,0.94) 65%)',
    },
    {
      tab: 'todo',
      emoji: '✅',
      tag: { or: '⏰ ମୁହୂର୍ତ୍ତ', hi: '⏰ मुहूर्त', en: '⏰ MUHURTA' },
      title: {
        or: 'ଶୁଭ କାର୍ଯ୍ୟ ଓ ମୁହୂର୍ତ୍ତ ଯୋଜନା',
        hi: 'शुभ मुहूर्त व कार्य प्लानर',
        en: 'Muhurta & Task Planner',
      },
      hook: isViewingToday
        ? {
            or: 'ବାହନ, ଗୃହପ୍ରବେଶ, ବ୍ୟବସାୟ ମୁହୂର୍ତ୍ତ ଓ ଆଜିର ଶୁଭ ହୋରା ଦେଖନ୍ତୁ',
            hi: 'वाहन, प्रॉपर्टी, गृहप्रवेश मुहूर्त खोजें व आज की शुभ होरा प्लान करें',
            en: 'Find vehicle, property & Griha Pravesh dates + plan by live Hora',
          }
        : {
            or: 'ବାହନ, ଗୃହପ୍ରବେଶ, ବ୍ୟବସାୟ ମୁହୂର୍ତ୍ତ ଓ ଶୁଭ ହୋରା ଯୋଜନା କରନ୍ତୁ',
            hi: 'वाहन, प्रॉपर्टी, गृहप्रवेश मुहूर्त खोजें व शुभ होरा प्लान करें',
            en: 'Find vehicle, property & Griha Pravesh dates + plan by Vedic Hora',
          },
      cta: { or: 'ମୁହୂର୍ତ୍ତ ଖୋଜନ୍ତୁ', hi: 'मुहूर्त खोजें', en: 'Find Muhurta' },
      border: 'border-orange-400/45 hover:border-orange-300',
      tagStyle: 'bg-orange-500/20 text-orange-200 border-orange-400/45',
      bg: 'linear-gradient(145deg, rgba(124,45,18,0.48) 0%, rgba(13,16,38,0.94) 65%)',
    },
    {
      tab: 'calendar',
      emoji: '🗓️',
      tag: { or: '🖨️ ପ୍ରିଣ୍ଟ', hi: '🖨️ प्रिंट', en: '🖨️ WALL PDF' },
      title: {
        or: isOdishaState ? 'ବୈଦିକ ଓ ଓଡ଼ିଆ କ୍ୟାଲେଣ୍ଡର' : 'ବୈଦିକ ମାସିକ କ୍ୟାଲେଣ୍ଡର',
        hi: 'वैदिक मासिक कैलेंडर',
        en: 'Vedic Wall Calendar',
      },
      hook: {
        or: isOdishaState
          ? '୧୯୦୦–୨୧୫୦+ ପର୍ବପର୍ବାଣି, ସରକାରୀ ଛୁଟି ଓ ପ୍ରିଣ୍ଟ କାନ୍ଥ କ୍ୟାଲେଣ୍ଡର'
          : '୧୯୦୦–୨୧୫୦+ ସାରା ବର୍ଷର ପର୍ବ, ସରକାରୀ ଛୁଟି ଓ ପ୍ରିଣ୍ଟେବଲ୍ କ୍ୟାଲେଣ୍ଡର',
        hi: '१९००–२१५०+ पूरे साल के पर्व-त्योहार, बैंक छुट्टियाँ व प्रिंटेबल दीवार कैलेंडर',
        en: 'Perpetual 1900–2150 festivals, bank holidays & printable wall calendar PDF',
      },
      cta: { or: 'କ୍ୟାଲେଣ୍ଡର ଖୋଲନ୍ତୁ', hi: 'कैलेंडर खोलें', en: 'Open Calendar' },
      border: 'border-teal-400/45 hover:border-teal-300',
      tagStyle: 'bg-teal-500/20 text-teal-200 border-teal-400/45',
      bg: 'linear-gradient(145deg, rgba(17,94,89,0.5) 0%, rgba(13,16,38,0.94) 65%)',
    },
    {
      tab: 'cosmos',
      emoji: '🪐',
      tag: { or: '🌌 ୩ଡି ଆକାଶ', hi: '🌌 ३डी दर्शन', en: '🌌 3D SKY' },
      title: {
        or: 'ବ୍ରହ୍ମାଣ୍ଡ ଓ ନବଗ୍ରହ ୩ଡି',
        hi: '३डी ब्रह्मांड दर्शन',
        en: '3D Brahmanda Sky',
      },
      hook: isViewingToday
        ? {
            or: 'ଅନ୍ତରୀକ୍ଷରେ ଆଜିର ନବଗ୍ରହ, ୨୭ ନକ୍ଷତ୍ର ଓ ପୃଥିବୀକୁ ୩ଡି ରେ ଘୂରାଇ ଦେଖନ୍ତୁ',
            hi: 'अंतरिक्ष में आज के नवग्रह, २७ नक्षत्र और पृथ्वी को ३डी में घुमाकर देखें',
            en: 'Explore live 3D solar orbits, 27 Nakshatras & interactive Earth globe',
          }
        : {
            or: 'ଅନ୍ତରୀକ୍ଷରେ ନବଗ୍ରହ, ୨୭ ନକ୍ଷତ୍ର ଓ ପୃଥିବୀକୁ ୩ଡି ରେ ଘୂରାଇ ଦେଖନ୍ତୁ',
            hi: 'अंतरिक्ष में नवग्रह, २७ नक्षत्र और पृथ्वी को ३डी में घुमाकर देखें',
            en: 'Explore 3D planetary orbits, 27 Nakshatras & interactive Earth globe',
          },
      cta: { or: '୩ଡି ଦର୍ଶନ କରନ୍ତୁ', hi: '३डी दर्शन करें', en: 'Launch 3D Sky' },
      border: 'border-sky-400/45 hover:border-sky-300',
      tagStyle: 'bg-sky-500/20 text-sky-200 border-sky-400/45',
      bg: 'linear-gradient(145deg, rgba(12,74,110,0.52) 0%, rgba(13,16,38,0.94) 65%)',
    },
  ];

  return (
    <section
      data-testid="panjika-all-pages-launchpad"
      className="relative overflow-hidden rounded-3xl border border-amber-300/35 bg-gradient-to-b from-[#0c1229]/95 via-[#080d20]/95 to-[#0a0f24]/95 p-4 sm:p-5 shadow-[0_24px_70px_-18px_rgba(0,0,0,0.9)]"
    >
      <div className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />

      {/* Section Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/45 bg-gradient-to-br from-amber-500/25 to-orange-500/15">
            <Sparkles className="h-4.5 w-4.5 text-amber-300" />
          </div>
          <div>
            <h3 className="font-serif text-base sm:text-lg font-black text-amber-100 leading-snug">
              {L(
                'ଅଷ୍ଟ-ସିଦ୍ଧି ଦିବ୍ୟ ସେବା ଦ୍ୱାର — ଗୋଟିଏ କ୍ଲିକ୍‌ରେ ସମ୍ପୂର୍ଣ୍ଣ ଆପ୍',
                'अष्ट-सिद्धि दिव्य सेवा द्वार — एक क्लिक में सभी ८ सेवाएँ',
                '8 Sacred Vedic Studios — Explore Everything in 1 Tap'
              )}
            </h3>
            <p className="text-[11px] text-slate-300">
              {L(
                'ହସ୍ତରେଖା ସ୍କାନ୍, ଜନ୍ମ କୁଣ୍ଡଳୀ, ବିବାହ ମେଳକ, ୧୦୮ ଜପ ମାଳା, ଧ୍ୟାନ ଓ ଶୁଭ ମୁହୂର୍ତ୍ତ ସିଧାସଳଖ ଖୋଲନ୍ତୁ',
                '३डी हस्तरेखा स्कैन, २९-पेज कुंडली, विवाह मिलान, १०८ जप माला, ध्यान व शुभ मुहूर्त तुरंत खोलें',
                'Jump straight into 3D Palm Scan, 29-Page Kundali, Marriage Match, 108 Mala, Dhyana & Muhurta'
              )}
            </p>
          </div>
        </div>

        <span className="rounded-full border border-amber-300/35 bg-amber-400/12 px-3 py-1 text-[10.5px] font-black text-amber-200">
          {L('✨ ୮ଟି ବିଶେଷ ବିଭାଗ', '✨ ८ विशेष विभाग', '✨ All 8 Suites Live')}
        </span>
      </div>

      {/* 8-Card Mobile-First Curiosity Grid (2x4 on phones -> 4x2 on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {cards.map((c) => (
          <button
            key={c.tab}
            type="button"
            data-testid={`launchpad-card-${c.tab}`}
            onClick={() => onNavigate(c.tab)}
            style={{ background: c.bg }}
            className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border ${c.border} p-3 sm:p-3.5 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer active:scale-[0.98]`}
          >
            <div>
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black/35 text-lg sm:text-xl shadow-inner group-hover:scale-110 transition-transform">
                  {c.emoji}
                </span>
                <span className={`rounded-full border px-1.5 sm:px-2 py-0.5 text-[8.5px] sm:text-[9.5px] font-black tracking-wide whitespace-nowrap shrink-0 ${c.tagStyle}`}>
                  {c.tag[language]}
                </span>
              </div>

              <h4 className="mt-2 sm:mt-2.5 font-serif text-[13px] sm:text-[15px] font-black text-white group-hover:text-amber-200 transition-colors leading-snug">
                {c.title[language]}
              </h4>
              <p className="mt-1 text-[10.5px] sm:text-[11px] text-slate-300 leading-relaxed line-clamp-2">
                {c.hook[language]}
              </p>
            </div>

            <div className="mt-2.5 sm:mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[10.5px] sm:text-[11px] font-extrabold text-amber-200 group-hover:text-amber-100">
              <span className="truncate pr-1">{c.cta[language]}</span>
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 group-hover:bg-amber-400/25 group-hover:border-amber-300/60 transition-all">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

export default PanjikaAllPagesLaunchpad;
