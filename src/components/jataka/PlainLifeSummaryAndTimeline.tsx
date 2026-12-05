import React, { useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import { BirthChartData, PlanetName } from '../../types/jataka';
import { RASHI_LORDS } from '../../core/jataka/kundali_engine';
import { formatHouseOrdinal, getLocalizedPlanet, getLocalizedSign } from '../../core/jataka/jataka_localization';
import { entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import {
  Briefcase,
  Coins,
  Crown,
  Gem,
  Heart,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
} from 'lucide-react';

interface Props {
  chartData: BirthChartData;
  onUnlockViaAd: (passKey: string, title: string) => void;
  onGoTab: (tabId: string) => void;
}

interface GoldenWindowItem {
  id: string;
  category: { en: string; hi: string; or: string };
  ageRange: string;
  yearRange: string;
  planetPair: string;
  summary: { en: string; hi: string; or: string };
  badgeCls: string;
}

const MS_PER_SOLAR_YEAR = 365.2425 * 86400000;

export const PlainLifeSummaryAndTimeline: React.FC<Props> = ({
  chartData,
  onUnlockViaAd,
  onGoTab,
}) => {
  const { language, formatNumber } = useI18n();
  useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const isTimelineUnlocked =
    entitlementService.isProOrHigher() || entitlementService.hasRewardedPass('jataka_golden_years');

  const summaryCards = useMemo(() => {
    const ascSign = chartData.ascendantSign;
    const moonSign = chartData.planets.Chandra.sign;
    const ascLord = RASHI_LORDS[ascSign];
    const h7Lord = RASHI_LORDS[chartData.houses[6]?.sign || 'Tula'];
    const h10Lord = RASHI_LORDS[chartData.houses[9]?.sign || 'Makara'];
    const sav = chartData.ashtakavarga.sarvashtakavarga;

    // 1. Job vs Business mathematical comparison (6H + 10H + Sun/Saturn vs 7H + 11H + 3H + Mercury/Mars/Rahu)
    const h6Sav = sav[(chartData.ascendantSignIndex + 5) % 12] ?? 28;
    const h10Sav = sav[(chartData.ascendantSignIndex + 9) % 12] ?? 28;
    const h7Sav = sav[(chartData.ascendantSignIndex + 6) % 12] ?? 28;
    const h11Sav = sav[(chartData.ascendantSignIndex + 10) % 12] ?? 28;
    const h3Sav = sav[(chartData.ascendantSignIndex + 2) % 12] ?? 28;
    const sunStrong = (chartData.shadbala.planets.Surya?.strengthPercentage ?? 100) >= 105;
    const mercStrong = (chartData.shadbala.planets.Budha?.strengthPercentage ?? 100) >= 105;

    const jobScore = h6Sav + h10Sav + (sunStrong ? 6 : 0);
    const bizScore = Math.round((h7Sav + h11Sav + h3Sav) * 0.68) + (mercStrong ? 6 : 0);

    const careerVerdict =
      jobScore >= bizScore + 4
        ? {
            badge: {
              or: 'ଚାକିରି ଓ ଉଚ୍ଚ ପଦବୀ ଶ୍ରେଷ୍ଠ',
              hi: 'नौकरी व उच्च पद श्रेष्ठ',
              en: 'Job & Executive Post Stronger',
            },
            body: {
              or: `ଆପଣଙ୍କ ୧୦ମ ଭାବ (${formatNumber(h10Sav)} ବିନ୍ଦୁ) ଓ ୬ଷ୍ଠ ଭାବ (${formatNumber(h6Sav)} ବିନ୍ଦୁ) ସୁଦୃଢ଼ ଥିବାରୁ ସରକାରୀ/କର୍ପୋରେଟ୍ ଚାକିରି, ପ୍ରଶାସନ ବା ପରାମର୍ଶ କ୍ଷେତ୍ରରେ ସ୍ଥିର ଉନ୍ନତି ମିଳିବ।`,
              hi: `आपके दशम भाव (${formatNumber(h10Sav)} बिंदु) व षष्ठ भाव (${formatNumber(h6Sav)} बिंदु) की मजबूती से सरकारी/प्राइवेट उच्च नौकरी, प्रबंधन या विशेषज्ञ सेवा में बड़ी सफलता मिलेगी।`,
              en: `Strong 10th house (${h10Sav} bindus) & 6th house (${h6Sav} bindus) favour stable leadership in salaried, government, corporate, or specialist roles governed by ${getLocalizedPlanet(h10Lord, 'en')}.`,
            },
          }
        : bizScore >= jobScore + 4
        ? {
            badge: {
              or: 'ବ୍ୟବସାୟ ଓ ସ୍ୱାଧୀନ ଉଦ୍ୟୋଗ ଶ୍ରେଷ୍ଠ',
              hi: 'व्यापार व स्वतंत्र कार्य श्रेष्ठ',
              en: 'Business & Independent Work Stronger',
            },
            body: {
              or: `୭ମ ଭାବ (${formatNumber(h7Sav)} ବିନ୍ଦୁ) ଓ ୧୧ଶ ଲାଭ ଭାବ (${formatNumber(h11Sav)} ବିନ୍ଦୁ) ପ୍ରବଳ ଥିବାରୁ ନିଜ ବ୍ୟବସାୟ, ଏଜେନ୍ସି ବା ସ୍ୱାଧୀନ ବୃତ୍ତିରେ ଅଧିକ ଧନ ଓ ସ୍ୱାଧୀନତା ମିଳିବ।`,
              hi: `सप्तम (${formatNumber(h7Sav)} बिंदु) व एकादश लाभ भाव (${formatNumber(h11Sav)} बिंदु) प्रबल होने से स्वयं का व्यापार, एजेंसी या स्वतंत्र उद्यम आपको अधिक धन व नाम देगा।`,
              en: `Fortified 7th (${h7Sav} bindus) and 11th gains house (${h11Sav} bindus) strongly reward entrepreneurship, trade, agency, or independent consulting.`,
            },
          }
        : {
            badge: {
              or: 'ଚାକିରି + ସାଇଡ୍ ବ୍ୟବସାୟ ଉଭୟ ଶୁଭ',
              hi: 'नौकरी के साथ स्वतंत्र आय शुभ',
              en: 'Job First, Then Own Venture',
            },
            body: {
              or: `କର୍ମ (${formatNumber(h10Sav)}) ଓ ଲାଭ (${formatNumber(h11Sav)}) ଉଭୟ ସନ୍ତୁଳିତ — ପ୍ରଥମେ ଅଭିଜ୍ଞତା ଓ ଚାକିରିରୁ ଆରମ୍ଭ କରି ପରେ ନିଜ ବ୍ୟବସାୟ ବା ଦ୍ୱିତୀୟ ଆୟ ଗଢ଼ିବା ସର୍ବୋତ୍ତମ।`,
              hi: `कर्म (${formatNumber(h10Sav)}) और लाभ (${formatNumber(h11Sav)}) दोनों संतुलित हैं — पहले नौकरी/कौशल से अनुभव लेकर बाद में अपना कार्य या अतिरिक्त आय शुरू करना सर्वोत्तम रहेगा।`,
              en: `Balanced 10th (${h10Sav}) and 11th (${h11Sav}) houses favour building career capital in a strong role first, then scaling an independent venture or second income stream.`,
            },
          };

    // 2. Wealth & Home/Property summary
    const h2Sav = sav[(chartData.ascendantSignIndex + 1) % 12] ?? 28;
    const h4Sav = sav[(chartData.ascendantSignIndex + 3) % 12] ?? 28;
    const induTier = chartData.specialLagnas.induLagna.wealthTier;
    const wealthEasy = {
      badge:
        induTier === 'Koti Yoga (Billionaire)' || induTier === 'Maha Dhana (High Wealth)'
          ? { or: 'ପ୍ରବଳ ଧନ ଓ ଭୂମି ଯୋଗ', hi: 'प्रबल धन व संपत्ति योग', en: 'High Wealth & Asset Yoga' }
          : { or: 'ସ୍ଥିର ସଞ୍ଚୟ ଓ ଗୃହ ସୁଖ', hi: 'स्थिर बचत व गृह सुख', en: 'Steady Savings & Property' },
      body: {
        or: `ଇନ୍ଦୁ ଲଗ୍ନ (${getLocalizedSign(chartData.specialLagnas.induLagna.sign, 'or')}) ଓ ୪ର୍ଥ ଭାବ (${formatNumber(h4Sav)} ବିନ୍ଦୁ) ନିଜ ପରିଶ୍ରମରେ ସ୍ଥାୟୀ ଘର, ଯାନବାହନ ଓ ଦୀର୍ଘମିଆଦୀ ସଞ୍ଚୟର ସ୍ପଷ୍ଟ ଯୋଗ ଦେଉଛି (ଧନ ଭାବ: ${formatNumber(h2Sav)} ବିନ୍ଦୁ)।`,
        hi: `इन्दु लग्न (${getLocalizedSign(chartData.specialLagnas.induLagna.sign, 'hi')}) एवं चतुर्थ भाव (${formatNumber(h4Sav)} बिंदु) स्व-परिश्रम से अपना घर, वाहन और सुरक्षित जमा-पूंजी का मजबूत योग बनाते हैं (धन भाव: ${formatNumber(h2Sav)} बिंदु)।`,
        en: `Indu Lagna in ${getLocalizedSign(chartData.specialLagnas.induLagna.sign, 'en')} alongside ${h4Sav} bindus in 4th house and ${h2Sav} in 2nd house supports self-earned property, vehicle comfort, and compounding savings.`,
      },
    };

    // 3. Marriage & Family Harmony
    const manglik = chartData.manglik;
    const marriageEasy = {
      badge: manglik.isManglik
        ? { or: 'କୁଣ୍ଡଳୀ ମେଳକ ସହ ସୁଖମୟ ବିବାହ', hi: 'मिलान के साथ सुखमय विवाह', en: 'Match Charts for Blissful Union' }
        : { or: 'ନିର୍ଦୋଷ ଓ ସୁଖମୟ ଦାମ୍ପତ୍ୟ', hi: 'निर्दोष व सुखद दांपत्य योग', en: 'Harmonious Marriage Yoga' },
      body: {
        or: `୭ମ ପତି ${getLocalizedPlanet(h7Lord, 'or')} ଓ ଉପପଦ ଲଗ୍ନ (${getLocalizedSign(chartData.jaimini.upapadaLagna.sign, 'or')}) ଅନୁଯାୟୀ ବୁଝାମଣାପୂର୍ଣ୍ଣ ଜୀବନସାଥୀ ମିଳିବେ। ${
          manglik.isManglik
            ? 'ଆଂଶିକ ମାଙ୍ଗଳିକ ପ୍ରଭାବ ଥିବାରୁ ବିବାହ ପୂର୍ବରୁ ଗୁଣ ମେଳକ କରିବା ଶୁଭ।'
            : 'କୁଣ୍ଡଳୀରେ କୌଣସି କଠିନ ମାଙ୍ଗଳିକ ବାଧା ନାହିଁ।'
        }`,
        hi: `सप्तमेश ${getLocalizedPlanet(h7Lord, 'hi')} और उपपद लग्न (${getLocalizedSign(chartData.jaimini.upapadaLagna.sign, 'hi')}) समझदार व सहयोगी जीवनसाथी दर्शाते हैं। ${
          manglik.isManglik
            ? 'मांगलिक प्रभाव होने से विवाह पूर्व कुंडली मिलान अवश्य करें।'
            : 'कुंडली में कोई बाधक मांगलिक दोष नहीं है।'
        }`,
        en: `7th Lord ${getLocalizedPlanet(h7Lord, 'en')} and Upapada Lagna in ${getLocalizedSign(chartData.jaimini.upapadaLagna.sign, 'en')} indicate a loyal, supportive partner. ${
          manglik.isManglik
            ? 'Perform Ashtakoota matching before marriage to harmonize Mars energy.'
            : 'No obstructive Manglik Dosha blocks matrimonial peace.'
        }`,
      },
    };

    // 4. Safe Gem & Daily Power Key
    const primaryGem =
      chartData.remedies.gemstones.find(g => g.wearingMode !== 'trial_or_mantra') ||
      chartData.remedies.gemstones[0];
    const gemSafeEasy = {
      badge:
        primaryGem?.wearingMode === 'trial_or_mantra'
          ? { or: 'ମନ୍ତ୍ର ଓ ୩-ଦିନ ପରୀକ୍ଷଣ', hi: 'मंत्र व ३-दिन रत्न परीक्षण', en: '3-Day Trial / Mantra First' }
          : { or: 'ସୁରକ୍ଷିତ ଭାଗ୍ୟ ରତ୍ନ', hi: 'सुरक्षित शुभ रत्न', en: 'Verified Safe Gemstone' },
      body: {
        or: `ଶୁଭ ରତ୍ନ: ${primaryGem?.gemstone?.or || '—'} (${primaryGem?.dayToWear?.or || '—'}) • ଶୁଭ ରଙ୍ଗ: ${chartData.dailyGuide.luckyGuidelines.color.or} • ଶୁଭ ଅଙ୍କ: ${formatNumber(chartData.dailyGuide.luckyGuidelines.number)} • ଲଗ୍ନେଶ: ${getLocalizedPlanet(ascLord, 'or')} (${getLocalizedSign(moonSign, 'or')})।`,
        hi: `शुभ रत्न: ${primaryGem?.gemstone?.hi || '—'} (${primaryGem?.dayToWear?.hi || '—'}) • शुभ रंग: ${chartData.dailyGuide.luckyGuidelines.color.hi} • शुभ अंक: ${formatNumber(chartData.dailyGuide.luckyGuidelines.number)} • लग्नेश: ${getLocalizedPlanet(ascLord, 'hi')} (${getLocalizedSign(moonSign, 'hi')})।`,
        en: `Top Gem: ${primaryGem?.gemstone?.en || '—'} (${primaryGem?.dayToWear?.en || '—'}) • Lucky Color: ${chartData.dailyGuide.luckyGuidelines.color.en} • Lucky No: ${chartData.dailyGuide.luckyGuidelines.number} • Lagna Lord: ${getLocalizedPlanet(ascLord, 'en')}.`,
      },
    };

    return { careerVerdict, wealthEasy, marriageEasy, gemSafeEasy };
  }, [chartData, formatNumber]);

  // Real mathematical Golden Years from native's 5-tier Vimshottari Mahadasha + Antardasha periods up to 2150
  const goldenWindows: GoldenWindowItem[] = useMemo(() => {
    const birthYear = Number(chartData.dateTime.slice(0, 4)) || 2000;
    const birthMs = Date.UTC(
      birthYear,
      Math.max(0, (Number(chartData.dateTime.slice(5, 7)) || 1) - 1),
      Math.max(1, Number(chartData.dateTime.slice(8, 10)) || 1)
    );
    const lordOf = (h: number): PlanetName =>
      RASHI_LORDS[chartData.houses[(h - 1) % 12]?.sign || 'Mesha'];

    const l1 = lordOf(1);
    const l2 = lordOf(2);
    const l4 = lordOf(4);
    const l5 = lordOf(5);
    const l7 = lordOf(7);
    const l9 = lordOf(9);
    const l10 = lordOf(10);
    const l11 = lordOf(11);

    const findBestAntarWindow = (
      favoredPlanets: PlanetName[],
      minAge: number,
      maxAge: number,
      fallbackAgeStart: number
    ) => {
      let best: { startYr: number; endYr: number; ageA: number; ageB: number; maha: PlanetName; antar: PlanetName; score: number } | null = null;
      for (const md of chartData.dashas) {
        for (const ad of md.subDashas ?? []) {
          const sMs = typeof ad.startMs === 'number' ? ad.startMs : Date.parse(ad.startDate + 'T00:00:00Z');
          const eMs = typeof ad.endMs === 'number' ? ad.endMs : Date.parse(ad.endDate + 'T23:59:59Z');
          const ageA = Math.round((sMs - birthMs) / MS_PER_SOLAR_YEAR);
          const ageB = Math.max(ageA + 1, Math.round((eMs - birthMs) / MS_PER_SOLAR_YEAR));
          if (ageB < minAge || ageA > maxAge) continue;
          let sc = 0;
          if (favoredPlanets.includes(md.planet)) sc += 5;
          if (favoredPlanets.includes(ad.planet)) sc += 6;
          const dignity = chartData.planets[ad.planet]?.dignity;
          if (dignity === 'Exalted' || dignity === 'Own' || dignity === 'Moolatrikona') sc += 3;
          if (!best || sc > best.score) {
            best = {
              startYr: Math.max(1900, Math.min(2150, birthYear + Math.max(minAge, ageA))),
              endYr: Math.max(1900, Math.min(2150, birthYear + Math.min(maxAge + 2, ageB))),
              ageA: Math.max(minAge, ageA),
              ageB: Math.min(maxAge + 2, ageB),
              maha: md.planet,
              antar: ad.planet,
              score: sc,
            };
          }
        }
      }
      if (best) return best;
      return {
        startYr: Math.min(2150, birthYear + fallbackAgeStart),
        endYr: Math.min(2150, birthYear + fallbackAgeStart + 3),
        ageA: fallbackAgeStart,
        ageB: fallbackAgeStart + 3,
        maha: chartData.currentDasha.mahadasha,
        antar: chartData.currentDasha.antardasha,
        score: 5,
      };
    };

    const eduWin = findBestAntarWindow([l5, 'Budha', 'Guru'], 16, 25, 19);
    const careerWin = findBestAntarWindow([l10, l9, 'Surya', 'Guru'], 23, 36, 26);
    const marriageWin = findBestAntarWindow([l7, 'Shukra', 'Guru'], 22, 33, 25);
    const propWin = findBestAntarWindow([l4, l11, 'Shukra', 'Mangala'], 28, 46, 32);
    const wealthWin = findBestAntarWindow([l2, l11, l9, l1], 34, 58, 38);

    const fmtPair = (m: PlanetName, a: PlanetName) =>
      `${getLocalizedPlanet(m, language)} – ${getLocalizedPlanet(a, language)}`;

    return [
      {
        id: 'career_rise',
        category: { or: '🚀 କର୍ମ ଓ ଭାଗ୍ୟୋଦୟ କାଳ', hi: '🚀 करियर व भाग्योदय काल', en: '🚀 Career Breakthrough' },
        ageRange: `${formatNumber(careerWin.ageA)}–${formatNumber(careerWin.ageB)} ${L('ବର୍ଷ', 'वर्ष', 'yrs')}`,
        yearRange: `${formatNumber(careerWin.startYr)}–${formatNumber(careerWin.endYr)}`,
        planetPair: fmtPair(careerWin.maha, careerWin.antar),
        summary: {
          or: 'ଉଚ୍ଚ ପଦୋନ୍ନତି, ନୂତନ ଦାୟିତ୍ୱ ଓ କର୍ମକ୍ଷେତ୍ରରେ ବିଶେଷ ପ୍ରତିଷ୍ଠା ପ୍ରାପ୍ତିର ସୁବର୍ଣ୍ଣ ସମୟ।',
          hi: 'पदोन्नति, नई ज़िम्मेदारी और कार्यक्षेत्र में अपनी अलग पहचान बनाने का सबसे सुनहरा समय।',
          en: 'Prime Dasha window for career promotion, leadership recognition, and decisive professional rise.',
        },
        badgeCls: 'border-amber-400/45 bg-amber-500/12 text-amber-200',
      },
      {
        id: 'marriage_harmony',
        category: { or: '💍 ବିବାହ ଓ ଶୁଭ ସମ୍ପର୍କ ଯୋଗ', hi: '💍 विवाह व शुभ संबंध योग', en: '💍 Marriage & Family Harmony' },
        ageRange: `${formatNumber(marriageWin.ageA)}–${formatNumber(marriageWin.ageB)} ${L('ବର୍ଷ', 'वर्ष', 'yrs')}`,
        yearRange: `${formatNumber(marriageWin.startYr)}–${formatNumber(marriageWin.endYr)}`,
        planetPair: fmtPair(marriageWin.maha, marriageWin.antar),
        summary: {
          or: 'ସପ୍ତମେଶ ଓ ଶୁକ୍ର/ଗୁରୁଙ୍କ ଦଶା ପ୍ରଭାବରୁ ବିବାହ, ମାଙ୍ଗଳିକ କାର୍ଯ୍ୟ ବା ପାରିବାରିକ ଉନ୍ନତିର ପ୍ରବଳ ଯୋଗ।',
          hi: 'सप्तमेश व शुक्र/गुरु की अंतर्दशा से विवाह, शुभ मांगलिक कार्य एवं पारिवारिक आनंद का प्रबल योग।',
          en: '7th-house & Venus/Jupiter Dasha activation supporting marriage, auspicious alliance, or family joy.',
        },
        badgeCls: 'border-rose-400/45 bg-rose-500/12 text-rose-200',
      },
      {
        id: 'education_skill',
        category: { or: '🎓 ବିଦ୍ୟା ଓ ପରୀକ୍ଷା ସଫଳତା', hi: '🎓 विद्या व प्रतियोगी सफलता', en: '🎓 Education & Exam Peak' },
        ageRange: `${formatNumber(eduWin.ageA)}–${formatNumber(eduWin.ageB)} ${L('ବର୍ଷ', 'वर्ष', 'yrs')}`,
        yearRange: `${formatNumber(eduWin.startYr)}–${formatNumber(eduWin.endYr)}`,
        planetPair: fmtPair(eduWin.maha, eduWin.antar),
        summary: {
          or: 'ଉଚ୍ଚ ଶିକ୍ଷା, ପ୍ରତିଯୋଗିତାମୂଳକ ପରୀକ୍ଷା ଓ ନୂତନ କୌଶଳ ଶିଖିବା ପାଇଁ ଶ୍ରେଷ୍ଠ ବୁଦ୍ଧି-ଯୋଗ ସମୟ।',
          hi: 'उच्च शिक्षा, प्रतियोगी परीक्षा एवं नए तकनीकी कौशल में सफलता का श्रेष्ठ समय।',
          en: '5th-house intellect activation ideal for degrees, competitive exams, and specialized mastery.',
        },
        badgeCls: 'border-cyan-400/45 bg-cyan-500/12 text-cyan-200',
      },
      {
        id: 'property_vehicle',
        category: { or: '🏡 ଗୃହ, ଭୂମି ଓ ବାହନ ସୁଖ', hi: '🏡 अपना घर, भूमि व वाहन योग', en: '🏡 Home, Land & Vehicle Yoga' },
        ageRange: `${formatNumber(propWin.ageA)}–${formatNumber(propWin.ageB)} ${L('ବର୍ଷ', 'वर्ष', 'yrs')}`,
        yearRange: `${formatNumber(propWin.startYr)}–${formatNumber(propWin.endYr)}`,
        planetPair: fmtPair(propWin.maha, propWin.antar),
        summary: {
          or: 'ଚତୁର୍ଥ ଓ ଲାଭ ଭାବ ସକ୍ରିୟ ହେବାରୁ ନିଜ ଘର ନିର୍ମାଣ, ଜମି କ୍ରୟ ବା ନୂତନ ବାହନ ପ୍ରାପ୍ତିର ଶୁଭ ସମୟ।',
          hi: 'चतुर्थ (सुख) व लाभ भाव सक्रिय होने से स्वयं का मकान, भूमि या वाहन लेने का प्रबल योग।',
          en: '4th & 11th house Dasha synergy favouring home construction, land purchase, and vehicle acquisition.',
        },
        badgeCls: 'border-emerald-400/45 bg-emerald-500/12 text-emerald-200',
      },
      {
        id: 'wealth_zenith',
        category: { or: '👑 ମହାଧନ ଓ ଆର୍ଥିକ ଶିଖର କାଳ', hi: '👑 महाधन व आर्थिक शिखर काल', en: '👑 Peak Wealth & Legacy Era' },
        ageRange: `${formatNumber(wealthWin.ageA)}–${formatNumber(wealthWin.ageB)} ${L('ବର୍ଷ', 'वर्ष', 'yrs')}`,
        yearRange: `${formatNumber(wealthWin.startYr)}–${formatNumber(wealthWin.endYr)}`,
        planetPair: fmtPair(wealthWin.maha, wealthWin.antar),
        summary: {
          or: 'ଧନେଶ-ଲାଭେଶ ଦଶା ସଂଯୋଗରୁ ସର୍ବାଧିକ ଆର୍ଥିକ ସମୃଦ୍ଧି, ସଞ୍ଚୟ ଓ ସାମାଜିକ ସମ୍ମାନ ପ୍ରାପ୍ତି।',
          hi: 'धनेश-लाभेश दशा संयोग से सर्वाधिक आर्थिक समृद्धि, स्थायी संपत्ति और सामाजिक प्रतिष्ठा का काल।',
          en: '2nd & 11th lord Dasha confluence bringing peak financial compounding, investments, and social honour.',
        },
        badgeCls: 'border-purple-400/45 bg-purple-500/12 text-purple-200',
      },
    ];
  }, [chartData, language, formatNumber]);

  const visibleWindows = isTimelineUnlocked ? goldenWindows : goldenWindows.slice(0, 2);

  return (
    <div className="space-y-5">
      {/* 1. Plain-Language Life Summary (Zero Complex Jargon — Instant Joy & Clarity for Every Indian User) */}
      <div
        data-testid="jataka-plain-life-summary"
        className="rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#131b38] via-[#0b1124] to-[#070b17] p-4 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.65)] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 pb-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/35 px-3 py-0.5 text-[10.5px] font-black text-amber-200">
              <Sparkles className="w-3 h-3 text-amber-300" />
              {L('ସରଳ ଭାଷାରେ ଜୀବନ ସାରାଂଶ', 'सरल भाषा में जीवन सार', 'Plain-Language Horoscope Summary')}
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-white mt-1.5">
              {L(
                '୧ ମିନିଟ୍‌ରେ ଜାଣନ୍ତୁ ଆପଣଙ୍କ କୁଣ୍ଡଳୀର ୪ଟି ସବୁଠୁ ବଡ଼ ସତ୍ୟ',
                '१ मिनट में जानें आपकी कुंडली के ४ सबसे महत्वपूर्ण उत्तर',
                'Your 4 Most Important Life Answers (100% Mathematical BPHS Synthesis)'
              )}
            </h3>
          </div>
          <span className="text-[11px] font-bold text-emerald-300 bg-emerald-500/12 border border-emerald-400/35 px-3 py-1 rounded-xl flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            {chartData.janmaPanchanga.elementalBalance.dominantElement[language]}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Card 1: Job vs Business */}
          <div className="rounded-2xl border border-amber-400/30 bg-[#080e20]/90 p-4 space-y-2 hover:border-amber-400/60 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                <Briefcase className="w-4 h-4" />
                {L('ଚାକିରି ନା ବ୍ୟବସାୟ?', 'नौकरी या व्यापार?', 'Job vs Business?')}
              </span>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-100">
                {summaryCards.careerVerdict.badge[language]}
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {summaryCards.careerVerdict.body[language]}
            </p>
          </div>

          {/* Card 2: Wealth & Property */}
          <div className="rounded-2xl border border-emerald-400/30 bg-[#080e20]/90 p-4 space-y-2 hover:border-emerald-400/60 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                <Coins className="w-4 h-4" />
                {L('ଧନ, ଘର ଓ ବାହନ ଯୋଗ', 'धन, घर व वाहन योग', 'Wealth, Home & Vehicle')}
              </span>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-100">
                {summaryCards.wealthEasy.badge[language]}
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {summaryCards.wealthEasy.body[language]}
            </p>
          </div>

          {/* Card 3: Marriage & Relationships */}
          <div className="rounded-2xl border border-rose-400/30 bg-[#080e20]/90 p-4 space-y-2 hover:border-rose-400/60 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-rose-300 flex items-center gap-1.5">
                <Heart className="w-4 h-4" />
                {L('ବିବାହ ଓ ଦାମ୍ପତ୍ୟ ସୁଖ', 'विवाह व पारिवारिक सुख', 'Marriage & Spouse')}
              </span>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-100">
                {summaryCards.marriageEasy.badge[language]}
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {summaryCards.marriageEasy.body[language]}
            </p>
          </div>

          {/* Card 4: Safe Gemstone & Lucky Key */}
          <button
            type="button"
            onClick={() => onGoTab('remedies')}
            className="w-full text-left rounded-2xl border border-cyan-400/30 bg-[#080e20]/90 p-4 space-y-2 hover:border-cyan-400/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                <Gem className="w-4 h-4" />
                {L('ଶୁଭ ରତ୍ନ ଓ ଭାଗ୍ୟ ଚାବିକାଠି', 'शुभ रत्न व भाग्य कुंजी', 'Safe Gem & Lucky Key')}
              </span>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-100">
                {summaryCards.gemSafeEasy.badge[language]}
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {summaryCards.gemSafeEasy.body[language]}
            </p>
          </button>
        </div>
      </div>

      {/* 2. Golden Years Destiny Timeline (1900–2150 Real Dasha-Antardasha Windows) */}
      <div
        data-testid="jataka-golden-years-card"
        className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#101730] via-[#090e1f] to-[#060914] p-4 sm:p-6 shadow-xl space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-300 uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5" />
              {L('ଜୀବନର ସୁବର୍ଣ୍ଣ ଭାଗ୍ୟୋଦୟ ବର୍ଷ (୧୯୦୦–୨୧୫୦)', 'जीवन के सुनहरे भाग्योदय वर्ष (१९००–२१५०)', 'Golden Destiny Years Timeline (1900–2150)')}
            </span>
            <p className="text-xs text-slate-400 mt-0.5">
              {L(
                'ଆପଣଙ୍କ ପ୍ରକୃତ ବିଂଶୋତ୍ତରୀ ମହାଦଶା-ଅନ୍ତର୍ଦ୍ଦଶା ଗଣନାରୁ ବାହାରିଥିବା ସବୁଠୁ ଶୁଭ ସମୟ',
                'आपकी वास्तविक विंशोत्तरी महादशा-अंतर्दशा गणना से निकले सबसे शुभ वर्ष',
                'Computed directly from your natal Vimshottari Mahadasha & Antardasha planetary periods'
              )}
            </p>
          </div>
          <Sun className="w-5 h-5 text-amber-400 shrink-0 hidden sm:block" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleWindows.map((w) => (
            <div
              key={w.id}
              className="rounded-2xl border border-slate-700/80 bg-[#070c1a] p-3.5 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-extrabold text-white">{w.category[language]}</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${w.badgeCls}`}>
                    {w.yearRange}
                  </span>
                </div>
                <div className="text-[11px] font-bold text-amber-300 mb-1">
                  {L('ବୟସ:', 'आयु:', 'Age:')} {w.ageRange} • {w.planetPair}
                </div>
                <p className="text-[11.5px] text-slate-300 leading-relaxed">{w.summary[language]}</p>
              </div>
            </div>
          ))}

          {!isTimelineUnlocked && (
            <div className="rounded-2xl border border-dashed border-amber-400/55 bg-gradient-to-br from-amber-500/12 via-[#091024] to-amber-500/5 p-4 flex flex-col items-center justify-center text-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-amber-200">
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {L(
                    '+୩ଟି ସୁବର୍ଣ୍ଣ କାଳ ଅନଲକ୍ କରନ୍ତୁ (ଗୃହ, ବିଦ୍ୟା ଓ ମହାଧନ)',
                    '+३ सुनहरे काल अनलॉक करें (घर-वाहन, शिक्षा व महाधन)',
                    'Unlock +3 Golden Eras (Education, Property & Peak Wealth)'
                  )}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-testid="unlock-golden-years-ad-btn"
                  onClick={() =>
                    onUnlockViaAd(
                      'jataka_golden_years',
                      L('ସମ୍ପୂର୍ଣ୍ଣ ସୁବର୍ଣ୍ଣ ଭାଗ୍ୟୋଦୟ ବର୍ଷ', 'संपूर्ण सुनहरे भाग्योदय वर्ष', 'All 5 Golden Destiny Windows')
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-[11px] cursor-pointer shadow-md"
                >
                  <Play className="w-3 h-3 fill-slate-950" />
                  <span>{L('୧ ଛୋଟ Ad ଦେଖନ୍ତୁ (Free)', '१ छोटा Ad देखें (Free)', 'Watch 1 Ad (Free 24h)')}</span>
                </button>
                <button
                  type="button"
                  data-testid="unlock-golden-years-pro-btn"
                  onClick={() => entitlementService.openModal({ tab: 'plans', focusSku: 'pro_annual' })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-[11px] cursor-pointer shadow-md"
                >
                  <Crown className="w-3 h-3" />
                  <span>PRO</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
