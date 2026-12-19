// Ghata Chakra and Chandrashtama of the shown date for one Moon sign, with the 3D shield.
// Lives on the Panchang page next to My Rashifal (the Calendar keeps only a link here).
import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { getGhataItemI18n, type DynamicOdiaDayInfo, type RashiGhataInfo } from '../../core/panjika/odia_calendar_engine';
import { hasSavedUserRashi, loadSavedUserRashiIndex } from '../../core/panjika/dailyRashiEngine';
import { GhataChakraShield3D } from '../calendar/CelestialPanchangaStage3D';
import { cardClass } from '../calendar/calendarUi';
import { pickTri } from '../calendar/calendarShared';

const TITHI_WORDS: Record<string, { hi: string; en: string }> = {
  'ପ୍ରତିପଦ': { hi: 'प्रतिपदा', en: 'Pratipada' }, 'ପ୍ରତିପଦା': { hi: 'प्रतिपदा', en: 'Pratipada' },
  'ଦ୍ୱିତୀୟା': { hi: 'द्वितीया', en: 'Dwitiya' }, 'ତୃତୀୟା': { hi: 'तृतीया', en: 'Tritiya' },
  'ଚତୁର୍ଥୀ': { hi: 'चतुर्थी', en: 'Chaturthi' }, 'ପଞ୍ଚମୀ': { hi: 'पंचमी', en: 'Panchami' },
  'ଷଷ୍ଠୀ': { hi: 'षष्ठी', en: 'Shashthi' }, 'ସପ୍ତମୀ': { hi: 'सप्तमी', en: 'Saptami' },
  'ଅଷ୍ଟମୀ': { hi: 'अष्टमी', en: 'Ashtami' }, 'ନବମୀ': { hi: 'नवमी', en: 'Navami' },
  'ଦଶମୀ': { hi: 'दशमी', en: 'Dashami' }, 'ଏକାଦଶୀ': { hi: 'एकादशी', en: 'Ekadashi' },
  'ଦ୍ୱାଦଶୀ': { hi: 'द्वादशी', en: 'Dwadashi' }, 'ତ୍ରୟୋଦଶୀ': { hi: 'त्रयोदशी', en: 'Trayodashi' },
  'ଚତୁର୍ଦ୍ଦଶୀ': { hi: 'चतुर्दशी', en: 'Chaturdashi' }, 'ପୂର୍ଣ୍ଣିମା': { hi: 'पूर्णिमा', en: 'Purnima' },
  'ଅମାବାସ୍ୟା': { hi: 'अमावस्या', en: 'Amavasya' },
  '(ନନ୍ଦା)': { hi: '(नंदा)', en: '(Nanda)' }, '(ଭଦ୍ରା)': { hi: '(भद्रा)', en: '(Bhadra)' },
  '(ଜୟା)': { hi: '(जया)', en: '(Jaya)' }, '(ରିକ୍ତା)': { hi: '(रिक्ता)', en: '(Rikta)' }, '(ପୂର୍ଣ୍ଣା)': { hi: '(पूर्णा)', en: '(Purna)' },
};
export const ghataTithiText = (or: string, language: 'or' | 'hi' | 'en') =>
  language === 'or'
    ? or
    : or.split(/[,،\s]+/).filter(Boolean).map((w) => TITHI_WORDS[w]?.[language] || w).join(', ').replace(/, \(/g, ' (');

interface Props {
  day: DynamicOdiaDayInfo;
  /** The Panchang page passes the list worked out from the Tithi and Nakshatra now (today). */
  list?: RashiGhataInfo[];
  isToday: boolean;
  isOdisha: boolean;
}

export const GhataChakraScreen: React.FC<Props> = ({ day, list: listNow, isToday, isOdisha }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => pickTri(language, or, hi, en);
  const [rashi, setRashi] = useState(() => (hasSavedUserRashi() ? loadSavedUserRashiIndex() : 0));
  const list = listNow || day.ghataChakra || [];
  const info = list[rashi];
  if (!info) return null;
  const rashiName = (r: typeof info) => L(r.rashiNameOr, r.rashiNameHi, r.rashiNameEn);
  const tri = getGhataItemI18n(info, isToday, day.panjika.muhurtas.abhijit.isAuspicious !== false, isOdisha);
  const checks: Array<{ id: string; name: string; value: string; hit: boolean }> = [
    { id: 'moon', name: L('ଚନ୍ଦ୍ରାଷ୍ଟମ', 'चंद्राष्टम', 'Chandrashtama'), value: L('ଚନ୍ଦ୍ର ରାଶିରୁ ୮ମ', 'राशि से आठवाँ चंद्र', 'Moon in the 8th sign'), hit: info.isChandrashtama },
    { id: 'vara', name: L('ଘାତ ବାର', 'घात वार', 'Ghata day'), value: tri.vara[language], hit: info.isGhataVara },
    { id: 'tithi', name: L('ଘାତ ତିଥି', 'घात तिथि', 'Ghata Tithi'), value: ghataTithiText(info.ghataTithiNameOr, language), hit: info.isGhataTithi },
    { id: 'nak', name: L('ଘାତ ନକ୍ଷତ୍ର', 'घात नक्षत्र', 'Ghata Nakshatra'), value: tri.nak[language], hit: info.isGhataNakshatra },
  ];
  const hits = checks.filter((c) => c.hit);

  return (
    <div className="space-y-3">
      <div className="dj-stage overflow-hidden rounded-3xl p-2">
        <GhataChakraShield3D ghataList={list} selectedRashiIdx={rashi} onSelectRashi={setRashi} language={language} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-semibold">{L('ନିଜ ଜନ୍ମ ରାଶି ବାଛନ୍ତୁ', 'अपनी जन्म राशि चुनें', 'Choose your birth Rashi')}</p>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4" data-testid="ghata-rashis">
          {list.map((r) => (
            <button
              key={r.rashiIdx}
              type="button"
              aria-pressed={r.rashiIdx === rashi}
              onClick={() => setRashi(r.rashiIdx)}
              className={`min-h-[2.75rem] rounded-2xl border px-1 text-sm font-semibold cursor-pointer ${r.rashiIdx === rashi ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2'}`}
            >
              {rashiName(r)}
            </button>
          ))}
        </div>
      </div>
      <section data-testid="ghata-result" className={cardClass}>
        <h3 className={`flex items-start gap-2 text-base font-bold leading-snug ${hits.length ? 'text-dj-bad' : 'text-dj-good'}`}>
          {hits.length ? <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />}
          <span>
            {rashiName(info)}:{' '}
            {hits.length
              ? `${hits.map((c) => c.name).join(', ')} ${L('ଅଛି', 'है', 'on this day')}`
              : L('ଏହି ଦିନ କୌଣସି ଘାତ ନାହିଁ', 'इस दिन कोई घात नहीं', 'no Ghata on this day')}
          </span>
        </h3>
        <ul className="mt-2 space-y-1.5 text-sm">
          {checks.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 rounded-2xl bg-dj-surface-2 px-3 py-2">
              <span className="min-w-0">
                <span className="block font-semibold leading-snug">{c.name}</span>
                <span className="block leading-snug text-dj-muted">{c.value}</span>
              </span>
              <span className={`shrink-0 text-sm font-bold ${c.hit ? 'text-dj-bad' : 'text-dj-good'}`}>
                {c.hit ? L('ହଁ', 'हाँ', 'Yes') : L('ନାହିଁ', 'नहीं', 'No')}
              </span>
            </li>
          ))}
        </ul>
        {hits.length > 0 && (
          <p className="mt-2 text-sm leading-snug">
            <span className="font-semibold text-dj-accent">{L('ପରମ୍ପରାରେ କୁହାଯାଏ', 'परंपरा में कहा जाता है', 'What tradition suggests')}: </span>
            {tri.remedy[language]}
          </p>
        )}
      </section>
      <p className="text-xs leading-snug text-dj-muted">
        {L(
          'ଘାତ ଚକ୍ର ପୁରୁଣା ମୁହୂର୍ତ୍ତ ପରମ୍ପରା: ଯାତ୍ରା ବା ନୂଆ କାମ ପାଇଁ ଦିନ ବାଛିବାରେ ଦେଖାଯାଏ। ଏହା ଭବିଷ୍ୟବାଣୀ ନୁହେଁ।',
          'घात चक्र पुरानी मुहूर्त परंपरा है: यात्रा या नया काम शुरू करने का दिन चुनते समय देखा जाता है। यह भविष्यवाणी नहीं है।',
          'Ghata Chakra is an old Muhurta custom, looked at when choosing a day for travel or new work. It is not a prediction.'
        )}
      </p>
    </div>
  );
};
