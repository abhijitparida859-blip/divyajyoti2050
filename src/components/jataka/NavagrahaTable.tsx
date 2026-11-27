import React, { useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { PlanetName, PlanetPosition, KpSystemData, JaiminiData, VimsopakaBalaData } from '../../types/jataka';
import { formatSignDMS } from '../../core/jataka/jataka_localization';
import { Award, Flame } from 'lucide-react';

interface Props {
  planets: Record<string, PlanetPosition>;
  kpSystem?: KpSystemData;
  jaimini?: JaiminiData;
  vimsopakaBala?: VimsopakaBalaData;
}

const PLANET_DEITIES: Record<
  string,
  {
    en: string; hi: string; or: string;
    element: { en: string; hi: string; or: string };
    gender: { en: string; hi: string; or: string };
  }
> = {
  Surya: {
    en: 'Lord Shiva / Agni', hi: 'शिव / अग्नि देव', or: 'ଶିବ ଓ ଅଗ୍ନି ଦେବ',
    element: { en: 'Fire', hi: 'अग्नि', or: 'ତେଜ' },
    gender: { en: 'Male', hi: 'पुरुष', or: 'ପୁରୁଷ' }
  },
  Chandra: {
    en: 'Goddess Parvati / Varuna', hi: 'पार्वती / वरुण देव', or: 'ମା’ ପାର୍ବତୀ ଓ ବରୁଣ',
    element: { en: 'Water', hi: 'जल', or: 'ଜଳ' },
    gender: { en: 'Female', hi: 'स्त्री', or: 'ସ୍ତ୍ରୀ' }
  },
  Mangala: {
    en: 'Lord Kartikeya / Narasimha', hi: 'कार्तिकेय / नरसिंह', or: 'କାର୍ତ୍ତିକେୟ ଓ ନୃସିଂହ',
    element: { en: 'Fire', hi: 'अग्नि', or: 'ତେଜ' },
    gender: { en: 'Male', hi: 'पुरुष', or: 'ପୁରୁଷ' }
  },
  Budha: {
    en: 'Lord Vishnu / Narayana', hi: 'विष्णु / नारायण', or: 'ଭଗବାନ ବିଷ୍ଣୁ',
    element: { en: 'Earth', hi: 'पृथ्वी', or: 'ପୃଥିବୀ' },
    gender: { en: 'Neuter', hi: 'नपुंसक', or: 'କ୍ଲୀବ' }
  },
  Guru: {
    en: 'Lord Indra / Dakshinamurthy', hi: 'इन्द्र / दक्षिणामूर्ति', or: 'ଇନ୍ଦ୍ର ଓ ଦକ୍ଷିଣାମୂର୍ତ୍ତି',
    element: { en: 'Ether', hi: 'आकाश', or: 'ଆକାଶ' },
    gender: { en: 'Male', hi: 'पुरुष', or: 'ପୁରୁଷ' }
  },
  Shukra: {
    en: 'Goddess Lakshmi / Indrani', hi: 'महालक्ष्मी / इन्द्राणी', or: 'ମା’ ମହାଲକ୍ଷ୍ମୀ',
    element: { en: 'Water', hi: 'जल', or: 'ଜଳ' },
    gender: { en: 'Female', hi: 'स्त्री', or: 'ସ୍ତ୍ରୀ' }
  },
  Shani: {
    en: 'Lord Yama / Prajapati', hi: 'यमराज / प्रजापति', or: 'ଯମରାଜ ଓ ପ୍ରଜାପତି',
    element: { en: 'Air', hi: 'वायु', or: 'ବାୟୁ' },
    gender: { en: 'Neuter', hi: 'नपुंसक', or: 'କ୍ଲୀବ' }
  },
  Rahu: {
    en: 'Goddess Durga / Sarpa', hi: 'दुर्गा / सर्प देव', or: 'ମା’ ଦୁର୍ଗା ଓ ସର୍ପ',
    element: { en: 'Air', hi: 'वायु', or: 'ବାୟୁ' },
    gender: { en: 'Female', hi: 'स्त्री', or: 'ସ୍ତ୍ରୀ' }
  },
  Ketu: {
    en: 'Lord Ganesha / Chitragupta', hi: 'गणेश / चित्रगुप्त', or: 'ଭଗବାନ ଗଣେଶ',
    element: { en: 'Fire', hi: 'अग्नि', or: 'ତେଜ' },
    gender: { en: 'Neuter', hi: 'नपुंसक', or: 'କ୍ଲୀବ' }
  }
};

const NATURAL_BENEFICS = ['Guru', 'Shukra', 'Budha', 'Chandra'];

const KARAKA_SHORT_LOCAL: Record<string, { en: string; hi: string; or: string }> = {
  AK:  { en: 'AK',  hi: 'आ.का.',  or: 'ଆ.କା.' },
  AmK: { en: 'AmK', hi: 'अमा.',   or: 'ଅମା.' },
  BK:  { en: 'BK',  hi: 'भ्रा.',  or: 'ଭ୍ରା.' },
  MK:  { en: 'MK',  hi: 'मा.',    or: 'ମା.' },
  PK:  { en: 'PK',  hi: 'पु.',    or: 'ପୁ.' },
  GK:  { en: 'GK',  hi: 'ज्ञा.',  or: 'ଜ୍ଞା.' },
  DK:  { en: 'DK',  hi: 'दा.',    or: 'ଦା.' },
};

export const NavagrahaTable: React.FC<Props> = ({ planets, kpSystem, jaimini, vimsopakaBala }) => {
  const { t, formatNumber, tRashi, tGraha, tNakshatra, tDignity, language } = useI18n();
  const [filterType, setFilterType] = useState<'all' | 'benefics' | 'malefics' | 'retrograde' | 'combust'>('all');
  const pick = <T,>(obj: { en: T; hi: T; or: T }): T => obj[language] || obj.or;

  const sunLong = planets.Surya ? planets.Surya.longitude : 0;

  const karakaMap: Record<string, string> = {};
  if (jaimini && jaimini.charaKarakas) {
    jaimini.charaKarakas.forEach(k => {
      karakaMap[k.planet] = k.karaka;
    });
  }

  const planetList = Object.values(planets).filter(p => {
    if (filterType === 'benefics') return NATURAL_BENEFICS.includes(p.planet);
    if (filterType === 'malefics') return !NATURAL_BENEFICS.includes(p.planet);
    if (filterType === 'retrograde') return p.isRetrograde;
    if (filterType === 'combust') return p.isCombust;
    return true;
  });

  return (
    <div className="bg-cosmic-900/85 border border-cosmic-gold/30 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4">
      {/* Header and Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2 font-serif">
            <Award className="w-5 h-5 text-cosmic-gold" />
            <span>{pick({
              en: 'Navagraha Real Planetary Sphutas & Astrometric Ledger',
              hi: 'नवग्रह वास्तविक ग्रह स्फुट एवं खगोलीय सारणी',
              or: 'ନବଗ୍ରହ ବାସ୍ତବ ଗ୍ରହ ସ୍ଫୁଟ ଓ ଜ୍ୟୋତିଷ ସାରଣୀ'
            })}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {pick({
              en: 'DMS Precision • KP Sub-Lord • Combustion Orb • Chara Karaka • Tatwa',
              hi: 'अंश-कला-विकला • KP उप-स्वामी • अस्त अंतर • चर कारक • तत्त्व',
              or: 'ଡିଗ୍ରୀ-କଳା-ବିକଳା • KP ଉପ-ପତି • ଅସ୍ତ ଅନ୍ତର • ଚର କାରକ • ତତ୍ତ୍ୱ'
            })}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 max-w-full">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-2.5 py-1 text-xs rounded-xl font-bold transition-colors shrink-0 cursor-pointer ${
              filterType === 'all' ? 'bg-cosmic-gold text-cosmic-950 shadow-md' : 'bg-cosmic-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {pick({ en: 'All (9)', hi: 'सभी (९)', or: 'ସମସ୍ତ (୯)' })}
          </button>
          <button
            type="button"
            onClick={() => setFilterType('benefics')}
            className={`px-2.5 py-1 text-xs rounded-xl font-bold transition-colors shrink-0 cursor-pointer ${
              filterType === 'benefics' ? 'bg-emerald-400 text-cosmic-950 shadow-md' : 'bg-cosmic-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {pick({ en: 'Benefics', hi: 'शुभ ग्रह', or: 'ଶୁଭ ଗ୍ରହ' })}
          </button>
          <button
            type="button"
            onClick={() => setFilterType('malefics')}
            className={`px-2.5 py-1 text-xs rounded-xl font-bold transition-colors shrink-0 cursor-pointer ${
              filterType === 'malefics' ? 'bg-rose-500 text-white shadow-md' : 'bg-cosmic-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {pick({ en: 'Malefics', hi: 'क्रूर ग्रह', or: 'ପାପ ଗ୍ରହ' })}
          </button>
          <button
            type="button"
            onClick={() => setFilterType('retrograde')}
            className={`px-2.5 py-1 text-xs rounded-xl font-bold transition-colors shrink-0 cursor-pointer ${
              filterType === 'retrograde' ? 'bg-amber-400 text-cosmic-950 shadow-md' : 'bg-cosmic-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {pick({ en: 'Retrograde', hi: 'वक्री', or: 'ବକ୍ରୀ' })}
          </button>
          <button
            type="button"
            onClick={() => setFilterType('combust')}
            className={`px-2.5 py-1 text-xs rounded-xl font-bold transition-colors shrink-0 cursor-pointer ${
              filterType === 'combust' ? 'bg-orange-500 text-white shadow-md' : 'bg-cosmic-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {pick({ en: 'Combust', hi: 'अस्त', or: 'ଅସ୍ତ' })}
          </button>
        </div>
      </div>

      {/* Mobile Phone Card View (<768px) — zero horizontal overflow */}
      <div className="md:hidden space-y-2.5" data-testid="navagraha-mobile-cards">
        {planetList.map((p) => {
          const kpInfo = kpSystem?.planets[p.planet as PlanetName];
          const karaka = karakaMap[p.planet];
          const vb = vimsopakaBala?.planets[p.planet as PlanetName];
          const deityInfo = PLANET_DEITIES[p.planet];
          let sunDist = Math.abs(p.longitude - sunLong);
          if (sunDist > 180) sunDist = 360 - sunDist;

          return (
            <div
              key={`mob-${p.planet}`}
              className="rounded-2xl bg-cosmic-950/90 border border-slate-800/90 p-3 space-y-2.5 shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    p.dignity === 'Exalted' ? 'bg-emerald-400' :
                    p.dignity === 'Moolatrikona' || p.dignity === 'Own' ? 'bg-indigo-400' :
                    p.dignity === 'Debilitated' ? 'bg-rose-500' : 'bg-cosmic-gold'
                  }`} />
                  <div className="min-w-0">
                    <div className="text-sm font-black text-slate-100 leading-tight">{tGraha(p.planet)}</div>
                    <div className="text-[10px] text-slate-400">
                      {p.planet === 'Surya' || p.planet === 'Chandra'
                        ? pick({ en: 'Luminary', hi: 'ज्योति पिंड', or: 'ଜ୍ୟୋତି ପିଣ୍ଡ' })
                        : p.planet === 'Rahu' || p.planet === 'Ketu'
                        ? pick({ en: 'Shadow Node', hi: 'छाया ग्रह', or: 'ଛାୟା ଗ୍ରହ' })
                        : pick({ en: 'Planet', hi: 'तारा ग्रह', or: 'ତାରା ଗ୍ରହ' })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                  {karaka && (
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                      karaka === 'AK' ? 'bg-amber-400 text-cosmic-950' :
                      karaka === 'AmK' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' :
                      karaka === 'DK' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      {KARAKA_SHORT_LOCAL[karaka]?.[language] ?? karaka}{karaka === 'AK' ? ' 👑' : ''}
                    </span>
                  )}
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    p.dignity === 'Exalted' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                    p.dignity === 'Moolatrikona' || p.dignity === 'Own' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' :
                    p.dignity === 'Debilitated' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                    p.dignity === 'Friendly' ? 'bg-cyan-500/20 text-cyan-300' :
                    'bg-slate-800 text-slate-300'
                  }`}>
                    {tDignity(p.dignity)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl bg-slate-900/75 border border-slate-800/80 px-2.5 py-1.5">
                  <div className="text-[9.5px] text-slate-400">{t('rashi_col')} & {pick({ en: 'DMS', hi: 'अंश', or: 'ଅଂଶ' })}</div>
                  <div className="font-bold text-cosmic-celestial">{tRashi(p.sign)}</div>
                  <div className="font-mono text-[10px] text-amber-300">{formatSignDMS(p.longitude, true, formatNumber)}</div>
                </div>
                <div className="rounded-xl bg-slate-900/75 border border-slate-800/80 px-2.5 py-1.5">
                  <div className="text-[9.5px] text-slate-400">{t('nakshatra_col')}</div>
                  <div className="font-bold text-slate-200 truncate">{tNakshatra(p.nakshatra)}</div>
                  <div className="text-[10px] text-cosmic-gold font-bold">{t('pada_label')} {formatNumber(p.pada)}</div>
                </div>
                <div className="rounded-xl bg-slate-900/75 border border-slate-800/80 px-2.5 py-1.5">
                  <div className="text-[9.5px] text-slate-400">{pick({ en: 'House & D9', hi: 'भाव एवं नवांश', or: 'ଭାବ ଓ ନବାଂଶ' })}</div>
                  <div className="font-bold text-cosmic-gold">
                    {pick({ en: `H${p.house}`, hi: `भाव ${formatNumber(p.house)}`, or: `${formatNumber(p.house)} ଭାବ` })}
                  </div>
                  <div className="text-[10px] text-cosmic-saffron">{pick({ en: 'D9', hi: 'नवांश', or: 'ନବାଂଶ' })}: {tRashi(p.navamshaSign)}</div>
                </div>
                <div className="rounded-xl bg-slate-900/75 border border-slate-800/80 px-2.5 py-1.5">
                  <div className="text-[9.5px] text-slate-400">{pick({ en: 'KP Star / Sub', hi: 'KP नक्षत्र / उप', or: 'KP ନକ୍ଷତ୍ର / ଉପ' })}</div>
                  {kpInfo ? (
                    <>
                      <div className="text-[10.5px] text-cosmic-gold font-bold truncate">
                        {pick({ en: 'St', hi: 'न', or: 'ନ' })}: {tGraha(kpInfo.starLord)}
                      </div>
                      <div className="text-[10.5px] text-cosmic-celestial font-bold truncate">
                        {pick({ en: 'Sub', hi: 'उ', or: 'ଉ' })}: {tGraha(kpInfo.subLord)}
                      </div>
                    </>
                  ) : (
                    <span className="text-slate-600">—</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-800/70 text-[10px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {p.isRetrograde ? (
                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded font-bold">
                      {pick({ en: 'Ⓡ Retrograde', hi: 'Ⓡ वक्री', or: 'Ⓡ ବକ୍ରୀ' })}
                    </span>
                  ) : (
                    <span className="text-slate-400">{pick({ en: 'Direct', hi: 'मार्गी', or: 'ମାର୍ଗୀ' })}</span>
                  )}
                  {p.isCombust ? (
                    <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 py-0.5 rounded font-bold inline-flex items-center gap-0.5">
                      <Flame className="w-2.5 h-2.5" />
                      {pick({ en: 'Combust', hi: 'अस्त', or: 'ଅସ୍ତ' })} ({formatNumber(sunDist.toFixed(1))}°)
                    </span>
                  ) : p.planet !== 'Surya' ? (
                    <span className="text-slate-500 font-mono">
                      {pick({ en: 'Sun', hi: 'सूर्य', or: 'ସୂର୍ଯ୍ୟ' })}: {formatNumber(sunDist.toFixed(1))}°
                    </span>
                  ) : null}
                </div>
                <div className="text-slate-400 font-medium">
                  {vb ? `${pick({ en: 'Vim', hi: 'विंशो', or: 'ବିଂଶୋ' })}: ${formatNumber(vb.vimsopakaScore)}/${formatNumber(20)}` : ''}
                  {deityInfo ? ` • ${deityInfo.element[language]}` : ''}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop & Tablet Responsive Table (md+) */}
      <div className="hidden md:block overflow-x-auto mobile-touch-scroll">
        <table className="w-full text-left text-xs text-slate-200 min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
              <th className="pb-3">{t('planet_col')}</th>
              <th className="pb-3">{t('rashi_col')}</th>
              <th className="pb-3">{pick({ en: 'Sign DMS', hi: 'अंश (DMS)', or: 'ଅଂଶ (DMS)' })}</th>
              <th className="pb-3">{t('nakshatra_col')} & {t('pada_label')}</th>
              <th className="pb-3">{pick({ en: 'Star / Sub (KP)', hi: 'नक्षत्र / उप (KP)', or: 'ନକ୍ଷତ୍ର / ଉପ (KP)' })}</th>
              <th className="pb-3">{pick({ en: 'Karaka', hi: 'कारक', or: 'କାରକ' })}</th>
              <th className="pb-3">{pick({ en: 'House & D9', hi: 'भाव एवं D9', or: 'ଭାବ ଓ D9' })}</th>
              <th className="pb-3">{t('dignity_col')}</th>
              <th className="pb-3">{pick({ en: 'Asta / Motion', hi: 'अस्त / गति', or: 'ଅସ୍ତ / ଗତି' })}</th>
              <th className="pb-3">{pick({ en: 'Deity & Element', hi: 'देवता व तत्त्व', or: 'ଦେବତା ଓ ତତ୍ତ୍ୱ' })}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {planetList.map((p) => {
              const kpInfo = kpSystem?.planets[p.planet as PlanetName];
              const karaka = karakaMap[p.planet];
              const vb = vimsopakaBala?.planets[p.planet as PlanetName];
              const deityInfo = PLANET_DEITIES[p.planet];

              let sunDist = Math.abs(p.longitude - sunLong);
              if (sunDist > 180) sunDist = 360 - sunDist;

              return (
                <tr key={p.planet} className="hover:bg-white/5 transition-colors">
                  <td className="py-3 font-bold text-slate-100">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${
                        p.dignity === 'Exalted' ? 'bg-emerald-400' :
                        p.dignity === 'Moolatrikona' || p.dignity === 'Own' ? 'bg-indigo-400' :
                        p.dignity === 'Debilitated' ? 'bg-rose-500' : 'bg-cosmic-gold'
                      }`} />
                      <div>
                        <div className="font-bold text-slate-100">{tGraha(p.planet)}</div>
                        <span className="text-[10px] text-slate-400">
                          {p.planet === 'Surya' || p.planet === 'Chandra'
                            ? pick({ en: 'Luminary', hi: 'ज्योति पिंड', or: 'ଜ୍ୟୋତି ପିଣ୍ଡ' })
                            : p.planet === 'Rahu' || p.planet === 'Ketu'
                            ? pick({ en: 'Shadow Node', hi: 'छाया ग्रह', or: 'ଛାୟା ଗ୍ରହ' })
                            : pick({ en: 'Planet', hi: 'तारा ग्रह', or: 'ତାରା ଗ୍ରହ' })}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3">
                    <div className="font-semibold text-cosmic-celestial">{tRashi(p.sign)}</div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      #{formatNumber(p.signIndex + 1)}
                    </span>
                  </td>

                  <td className="py-3 font-mono">
                    <div className="text-amber-300 font-bold">
                      {formatSignDMS(p.longitude, true, formatNumber)}
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {pick({ en: 'Abs', hi: 'स्पष्ट', or: 'ସ୍ପଷ୍ଟ' })}: {formatNumber(p.longitude.toFixed(2))}°
                    </span>
                  </td>

                  <td className="py-3">
                    <div className="text-slate-200 font-medium">{tNakshatra(p.nakshatra)}</div>
                    <span className="text-[10px] text-cosmic-gold font-bold">
                      {t('pada_label')} {formatNumber(p.pada)}
                    </span>
                  </td>

                  <td className="py-3 font-mono text-[11px]">
                    {kpInfo ? (
                      <div>
                        <div className="text-slate-300">
                          <span className="text-slate-500">{pick({ en: 'St', hi: 'न', or: 'ନ' })}: </span>
                          <strong className="text-cosmic-gold font-sans">{tGraha(kpInfo.starLord)}</strong>
                        </div>
                        <div className="text-slate-400">
                          <span className="text-slate-500">{pick({ en: 'Sub', hi: 'उ', or: 'ଉ' })}: </span>
                          <strong className="text-cosmic-celestial font-sans">{tGraha(kpInfo.subLord)}</strong>
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>

                  <td className="py-3">
                    {karaka ? (
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                        karaka === 'AK' ? 'bg-amber-400 text-cosmic-950 shadow' :
                        karaka === 'AmK' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' :
                        karaka === 'DK' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' :
                        'bg-slate-800 text-slate-300'
                      }`}>
                        {KARAKA_SHORT_LOCAL[karaka]?.[language] ?? karaka} {karaka === 'AK' && '👑'}
                      </span>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>

                  <td className="py-3 text-[11px]">
                    <div className="font-bold text-cosmic-gold">
                      {pick({ en: `H${p.house}`, hi: `भाव ${formatNumber(p.house)}`, or: `${formatNumber(p.house)} ଭାବ` })}
                    </div>
                    <div className="text-cosmic-saffron text-[10px]">
                      {pick({ en: 'D9', hi: 'नवांश', or: 'ନବାଂଶ' })}: {tRashi(p.navamshaSign)}
                    </div>
                  </td>

                  <td className="py-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold block w-fit ${
                      p.dignity === 'Exalted' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                      p.dignity === 'Moolatrikona' || p.dignity === 'Own' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' :
                      p.dignity === 'Debilitated' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                      p.dignity === 'Friendly' ? 'bg-cyan-500/20 text-cyan-300' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      {tDignity(p.dignity)}
                    </span>
                    {vb && (
                      <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                        {pick({ en: 'Vim', hi: 'विंशो', or: 'ବିଂଶୋ' })}: {formatNumber(vb.vimsopakaScore)}/{formatNumber(20)}
                      </span>
                    )}
                  </td>

                  <td className="py-3">
                    <div className="flex flex-col gap-1">
                      {p.isRetrograde ? (
                        <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded font-bold w-fit">
                          {pick({ en: 'Ⓡ Retrograde', hi: 'Ⓡ वक्री', or: 'Ⓡ ବକ୍ରୀ' })}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">
                          {pick({ en: 'Direct', hi: 'मार्गी', or: 'ମାର୍ଗୀ' })}
                        </span>
                      )}

                      {p.isCombust ? (
                        <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 py-0.5 rounded font-bold w-fit flex items-center gap-1">
                          <Flame className="w-2.5 h-2.5" />
                          <span>{pick({ en: 'Combust', hi: 'अस्त', or: 'ଅସ୍ତ' })} ({formatNumber(sunDist.toFixed(1))}°)</span>
                        </span>
                      ) : (
                        p.planet !== 'Surya' && (
                          <span className="text-[10px] text-slate-500 font-mono">
                            {pick({ en: 'Sun', hi: 'सूर्य', or: 'ସୂର୍ଯ୍ୟ' })}: {formatNumber(sunDist.toFixed(1))}°
                          </span>
                        )
                      )}
                    </div>
                  </td>

                  <td className="py-3 text-[10px]">
                    <div className="text-slate-300 font-medium">
                      {deityInfo ? deityInfo[language] : '—'}
                    </div>
                    <span className="text-slate-400">
                      {deityInfo ? `${deityInfo.element[language]} • ${deityInfo.gender[language]}` : ''}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
