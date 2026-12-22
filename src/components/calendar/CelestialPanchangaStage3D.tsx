import React, { useEffect, useId, useRef, useState } from 'react';
import {
  DynamicOdiaDayInfo,
  ChoghadiyaSlot,
  DailyLagnaInfo,
  NavagrahaSputa,
  RashiGhataInfo,
  YOGA_SHASTRIC_INFO,
  formatOdiaTimeWindow
} from '../../core/panjika/odia_calendar_engine';
import type { DayPanjika } from '../../types/panjika';
import { Language } from '../../localization/i18n';

const RULER_HI_MAP: Record<string, string> = {
  Sun: 'सूर्य',
  Moon: 'चंद्र',
  Mars: 'मंगल',
  Mercury: 'बुध',
  Jupiter: 'गुरु',
  Venus: 'शुक्र',
  Saturn: 'शनि',
};

const CHOGHADIYA_SIG_I18N: Record<string, { hi: string; en: string }> = {
  Amrit: {
    hi: 'सर्वश्रेष्ठ अमृत वेला — सभी मांगलिक, आध्यात्मिक व नवीन कार्यों हेतु उत्तम।',
    en: 'Supreme Amrit window — ideal for all auspicious, spiritual, and new beginnings.',
  },
  Amrita: {
    hi: 'सर्वश्रेष्ठ अमृत वेला — सभी मांगलिक, आध्यात्मिक व नवीन कार्यों हेतु उत्तम।',
    en: 'Supreme Amrit window — ideal for all auspicious, spiritual, and new beginnings.',
  },
  Shubh: {
    hi: 'विवाह, यज्ञ, धार्मिक अनुष्ठान, विद्यारंभ व शुभ कर्म हेतु अत्यंत प्रशस्त।',
    en: 'Highly auspicious for weddings, rituals, education, and sacred ceremonies.',
  },
  Shubha: {
    hi: 'विवाह, यज्ञ, धार्मिक अनुष्ठान, विद्यारंभ व शुभ कर्म हेतु अत्यंत प्रशस्त।',
    en: 'Highly auspicious for weddings, rituals, education, and sacred ceremonies.',
  },
  Labh: {
    hi: 'व्यापार, निवेश, शिक्षा व नवीन उद्योग प्रारंभ करने हेतु लाभप्रद वेला।',
    en: 'Beneficial for business, investments, study, and profitable ventures.',
  },
  Labha: {
    hi: 'व्यापार, निवेश, शिक्षा व नवीन उद्योग प्रारंभ करने हेतु लाभप्रद वेला।',
    en: 'Beneficial for business, investments, study, and profitable ventures.',
  },
  Char: {
    hi: 'यात्रा, आवागमन, वाहन संचालन व गतिशील कार्यों के लिए अनुकूल समय।',
    en: 'Favorable for travel, journeys, movement, and dynamic activities.',
  },
  Chara: {
    hi: 'यात्रा, आवागमन, वाहन संचालन व गतिशील कार्यों के लिए अनुकूल समय।',
    en: 'Favorable for travel, journeys, movement, and dynamic activities.',
  },
  Udveg: {
    hi: 'मानसिक चिंता व अस्थिरता संभव; राजकीय कार्यों के अतिरिक्त शुभ कार्य टालें।',
    en: 'May cause restlessness; avoid auspicious starts except official/govt duties.',
  },
  Udvega: {
    hi: 'मानसिक चिंता व अस्थिरता संभव; राजकीय कार्यों के अतिरिक्त शुभ कार्य टालें।',
    en: 'May cause restlessness; avoid auspicious starts except official/govt duties.',
  },
  Kaal: {
    hi: 'अशुभ काल वेला — महत्वपूर्ण शुभ कार्य एवं यात्रा प्रारंभ करना वर्जित।',
    en: 'Inauspicious Kaal window — avoid starting major ventures or journeys.',
  },
  Kala: {
    hi: 'अशुभ काल वेला — महत्वपूर्ण शुभ कार्य एवं यात्रा प्रारंभ करना वर्जित।',
    en: 'Inauspicious Kaal window — avoid starting major ventures or journeys.',
  },
  Rog: {
    hi: 'विवाद, बाधा व स्वास्थ्य कष्ट की आशंका; कोई मांगलिक कार्य न करें।',
    en: 'Unfavorable (Roga) — postpone auspicious ceremonies and major decisions.',
  },
  Roga: {
    hi: 'विवाद, बाधा व स्वास्थ्य कष्ट की आशंका; कोई मांगलिक कार्य न करें।',
    en: 'Unfavorable (Roga) — postpone auspicious ceremonies and major decisions.',
  },
};

export function localizeChoghadiyaSlot(
  slot: ChoghadiyaSlot,
  language: Language
): { ruler: string; nature: string; significance: string } {
  if (language === 'or') {
    return {
      ruler: slot.rulerOr,
      nature: slot.natureOr,
      significance: slot.significanceOr,
    };
  }
  const ruler = language === 'hi' ? RULER_HI_MAP[slot.rulerEn] || slot.rulerEn : slot.rulerEn;
  const nature =
    slot.nature === 'shubh'
      ? language === 'hi'
        ? 'अत्यंत शुभ'
        : 'Auspicious'
      : slot.nature === 'char'
      ? language === 'hi'
        ? 'सामान्य / चर'
        : 'Movable / Neutral'
      : language === 'hi'
      ? 'अशुभ / वर्जित'
      : 'Inauspicious / Avoid';
  const cleanName = (slot.nameEn || '').split(/\s+/)[0];
  const sigHit = CHOGHADIYA_SIG_I18N[cleanName] || CHOGHADIYA_SIG_I18N[slot.nameEn];
  const significance =
    sigHit?.[language] ||
    (slot.nature === 'shubh'
      ? language === 'hi'
        ? 'शुभ व मांगलिक कार्यों के लिए उत्तम समय।'
        : 'Favorable period for auspicious work and spiritual practices.'
      : slot.nature === 'char'
      ? language === 'hi'
        ? 'यात्रा व सामान्य गतिशील कार्यों के लिए अनुकूल।'
        : 'Suitable for travel and routine movement.'
      : language === 'hi'
      ? 'नए शुभ कार्य प्रारंभ करने से बचें।'
      : 'Avoid initiating major auspicious activities.');
  return { ruler, nature, significance };
}

const ELEMENT_I18N: Record<string, { hi: string; en: string }> = {
  'ଅଗ୍ନି': { hi: 'अग्नि', en: 'Fire' },
  'ପୃଥିବୀ': { hi: 'पृथ्वी', en: 'Earth' },
  'ବାୟୁ': { hi: 'वायु', en: 'Air' },
  'ଜଳ': { hi: 'जल', en: 'Water' },
};

export function localizeLagnaDetails(
  lagna: DailyLagnaInfo,
  language: Language
): { nature: string; element: string; lord: string; suitability: string } {
  if (language === 'or') {
    return {
      nature: lagna.natureOr,
      element: lagna.elementOr,
      lord: lagna.lordOr,
      suitability: lagna.suitabilityOr,
    };
  }
  const nature =
    lagna.nature === 'sthira'
      ? language === 'hi'
        ? 'स्थिर लग्न'
        : 'Fixed (Sthira)'
      : lagna.nature === 'chara'
      ? language === 'hi'
        ? 'चर लग्न'
        : 'Movable (Chara)'
      : language === 'hi'
      ? 'द्विस्वभाव लग्न'
      : 'Dual (Dwiswabhava)';
  const element = ELEMENT_I18N[lagna.elementOr]?.[language] || (language === 'hi' ? 'तत्व' : 'Element');
  const lord = language === 'hi' ? lagna.lordHi || lagna.lordEn : lagna.lordEn;
  const suitability =
    lagna.nature === 'sthira'
      ? language === 'hi'
        ? 'स्थायी कार्यों हेतु श्रेष्ठ — विवाह, गृहप्रवेश, भूमि पूजन एवं प्रतिष्ठा के लिए सर्वोत्तम।'
        : 'Best for lasting milestones — ideal for weddings, housewarming, foundation laying & investments.'
      : lagna.nature === 'chara'
      ? language === 'hi'
        ? 'गतिशील कार्यों हेतु अनुकूल — यात्रा, वाहन क्रय, नवीन कार्य आरंभ व व्यापारिक संवाद।'
        : 'Ideal for dynamic tasks — travel, vehicle purchase, launches & swift negotiations.'
      : language === 'hi'
      ? 'उपनयन, नामकरण, विद्यारंभ, अनुबंध एवं मिश्रित मांगलिक कर्मों हेतु शुभ।'
      : 'Auspicious for education, naming ceremonies, thread rituals, contracts & balanced initiatives.';
  return { nature, element, lord, suitability };
}

/**
 * 3D Shaded Miniature Spherical Lunar Disc powered by real astronomical moonPhase [0..1]
 * and Paksha (Shukla = Waxing light from Right, Krishna = Waning light from Left).
 */
export const LunarSphereMini3D: React.FC<{
  moonPhase: number;
  isShukla: boolean;
  size?: number;
  isHighlighted?: boolean;
}> = ({ moonPhase, isShukla, size = 18, isHighlighted = false }) => {
  const uid = useId().replace(/:/g, '');
  const k = Math.max(0.02, Math.min(0.98, moonPhase));
  const r = 44;
  const cx = 50;
  const cy = 50;

  // Compute SVG terminator path for illuminated hemisphere in screen space
  // Right limb lit when isShukla (waxing), left limb lit when waning (!isShukla)
  const rx = Math.abs(1 - 2 * k) * r;
  const sweepTerminator = k < 0.5 ? (isShukla ? 0 : 1) : (isShukla ? 1 : 0);
  const sweepOuter = isShukla ? 1 : 0;

  const litPath =
    k >= 0.96
      ? `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`
      : k <= 0.04
      ? ''
      : `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweepOuter} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweepTerminator} ${cx} ${cy - r} Z`;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full shrink-0 transition-transform duration-300 ${
        isHighlighted ? 'drop-shadow-[0_0_8px_rgba(251,191,36,0.55)] scale-110' : 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]'
      }`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
        <defs>
          <radialGradient id={`darkSphere_${uid}`} cx="36%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="60%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090d16" />
          </radialGradient>
          <radialGradient id={`litSphere_${uid}`} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="48%" stopColor="#fde68a" />
            <stop offset="85%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </radialGradient>
          <radialGradient id={`specHighlight_${uid}`} cx="32%" cy="28%" r="45%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>

        {isHighlighted && (
          <circle
            cx={cx}
            cy={cy}
            r={r + 5}
            fill="none"
            stroke="rgba(251,191,36,0.45)"
            strokeWidth="2.5"
          />
        )}

        {/* Base 3D shaded lunar sphere (earthshine unlit face) */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={`url(#darkSphere_${uid})`}
          stroke="rgba(148,163,184,0.35)"
          strokeWidth="2"
        />

        {/* Real astronomical illuminated lunar crescent / gibbous / full phase */}
        {litPath && <path d={litPath} fill={`url(#litSphere_${uid})`} />}

        {/* Subtle craters on lit/dark dome for physical 3D depth */}
        <circle cx="42" cy="40" r="6" fill="rgba(15,23,42,0.12)" />
        <circle cx="62" cy="58" r="8" fill="rgba(15,23,42,0.10)" />
        <circle cx="55" cy="34" r="4.5" fill="rgba(15,23,42,0.11)" />

        {/* Spherical glassmorphic specular dome rim */}
        <circle cx={cx} cy={cy} r={r} fill={`url(#specHighlight_${uid})`} />
      </svg>
    </span>
  );
};

/**
 * Interactive 3D Celestial Tithi-Elongation Orrery for the Right Inspector Masthead.
 * Visualizes authentic Sun-Moon elongation angle, lunar kala (1..15), illumination %,
 * Tithi progress arc, and verified Shastric Yoga quality.
 */
export const CelestialTithiOrbStage3D: React.FC<{
  dayInfo: DynamicOdiaDayInfo;
  livePanjika?: DayPanjika | null;
  isToday: boolean;
  language: Language;
  formatNumber: (n: number | string) => string;
  tTithiFromKey: (k: string) => string;
}> = ({ dayInfo, livePanjika, isToday, language, formatNumber, tTithiFromKey }) => {
  const uid = useId().replace(/:/g, '');
  const cardRef = useRef<HTMLDivElement | null>(null);

  const activePanjika = isToday && livePanjika ? livePanjika : dayInfo.panjika;
  const hasTithiTransitioned = Boolean(
    isToday && livePanjika && livePanjika.tithi.nameKey !== dayInfo.panjika.tithi.nameKey
  );
  const activeIsShukla = activePanjika.tithi.paksha === 'Shukla';
  const activeTithiNumber = activePanjika.tithi.number;
  const activeIsPurnima = activeTithiNumber === 15;
  const activeIsAmavasya = activeTithiNumber === 30;
  const activeIsEkadashi = activeTithiNumber === 11 || activeTithiNumber === 26;

  const illumPct = Math.round((activePanjika.moonPhase || 0) * 100);
  const tithiPct = Math.max(0, Math.min(100, activePanjika.tithi.percentage || 0));
  const kalaNum = activeIsShukla ? activeTithiNumber : Math.max(0, 30 - activeTithiNumber);

  // Exact astronomical elongation angle (0..360 deg): 12 deg per Tithi
  const elongDeg = (((activeTithiNumber - 1) + tithiPct / 100) * 12) % 360;
  const elongRad = ((elongDeg - 90) * Math.PI) / 180;
  const orbitR = 46;
  const moonX = 64 + orbitR * Math.cos(elongRad);
  const moonY = 64 + orbitR * Math.sin(elongRad);

  const yogaKey = activePanjika.yoga.nameKey;
  const yogaMeta = YOGA_SHASTRIC_INFO[yogaKey];
  const yogaLabel =
    yogaMeta?.[language] || yogaKey;
  const yogaQuality =
    language === 'or'
      ? yogaMeta?.natureOr || 'ଶାସ୍ତ୍ରୀୟ ଯୋଗ'
      : language === 'hi'
      ? yogaMeta?.natureHi || 'शास्त्रीय योग'
      : yogaMeta?.natureEn || 'Yoga Active';
  const yogaNature = yogaMeta?.nature || 'madhyam';

  const yogaBadgeClass =
    yogaNature === 'shubh'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
      : yogaNature === 'ashubh'
      ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
      : 'bg-sky-500/20 text-sky-300 border-sky-400/40';

  const circ = 2 * Math.PI * 54;
  const dashOffset = circ - (tithiPct / 100) * circ;

  return (
    <div
      ref={cardRef}
      onMouseMove={(e) => {
        const el = cardRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        el.style.transform = `perspective(900px) rotateX(${(-ny * 5).toFixed(2)}deg) rotateY(${(nx * 6).toFixed(2)}deg)`;
      }}
      onMouseLeave={() => {
        if (cardRef.current) {
          cardRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
        }
      }}
      style={{
        transition: 'transform 220ms ease-out',
        background:
          'radial-gradient(circle at 88% 12%, rgba(245,158,11,0.12), transparent 46%), radial-gradient(circle at 10% 92%, rgba(34,211,238,0.1), transparent 46%), linear-gradient(135deg, #131d36, #070b14, #1b1228)'
      }}
      className="relative rounded-2xl p-3 sm:p-4 border border-amber-400/35 shadow-[0_14px_32px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.1)] overflow-hidden"
    >

      <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
        {/* 3D Celestial Elongation Dial */}
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 128 128" className="w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.8)]">
            <defs>
              <linearGradient id={`tithiArc_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
              <radialGradient id={`sunCore_${uid}`} cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#9a3412" />
              </radialGradient>
            </defs>

            {/* Outer 3D Orbital Bezel */}
            <circle cx="64" cy="64" r="59" fill="rgba(15,23,42,0.72)" stroke="rgba(251,191,36,0.22)" strokeWidth="1.5" />

            {/* Tithi Progress Ring */}
            <circle cx="64" cy="64" r="54" fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="4" />
            <circle
              cx="64"
              cy="64"
              r="54"
              fill="none"
              stroke={`url(#tithiArc_${uid})`}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 64 64)"
            />

            {/* Lunar Orbit Track */}
            <circle
              cx="64"
              cy="64"
              r={orbitR}
              fill="none"
              stroke="rgba(56,189,248,0.28)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />

            {/* 12° Sun-to-Moon Chord Line */}
            <line
              x1="64"
              y1="64"
              x2={moonX}
              y2={moonY}
              stroke="rgba(251,191,36,0.35)"
              strokeWidth="1.2"
            />

            {/* Central Surya (Sun Anchor at 0°) */}
            <circle cx="64" cy="18" r="3.2" fill="#f59e0b" opacity="0.85" />
            <circle cx="64" cy="64" r="14" fill={`url(#sunCore_${uid})`} />
            <text
              x="64"
              y="67.5"
              textAnchor="middle"
              fontSize="9"
              fontWeight="800"
              fill="#1e1b4b"
            >
              {formatNumber(Math.round(elongDeg))}°
            </text>

            {/* Orbiting Moon Sphere Marker */}
            <circle cx={moonX} cy={moonY} r="9" fill="#0f172a" stroke="#fde68a" strokeWidth="1.6" />
            <circle
              cx={moonX}
              cy={moonY}
              r="6.2"
              fill={activeIsAmavasya ? '#334155' : '#fef08a'}
              opacity={0.35 + (activePanjika.moonPhase || 0) * 0.65}
            />
          </svg>
        </div>

        {/* Rich Live & Shastric Readouts */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className={`inline-flex items-center gap-1.5 text-[0.6875rem] font-black px-2 py-0.5 rounded-full border ${
              isToday
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.35)]'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isToday ? 'bg-cyan-300 animate-ping' : 'bg-amber-400'}`} />
              <span>
                {isToday
                  ? (language === 'or' ? 'ଏବେ' : language === 'hi' ? 'अभी' : 'Now')
                  : (language === 'or' ? 'ସୂର୍ଯ୍ୟୋଦୟ ସମୟର' : language === 'hi' ? 'सूर्योदय के समय' : 'At sunrise')}
              </span>
            </span>

            <span className={`text-[0.6875rem] font-bold px-2 py-0.5 rounded-full border ${yogaBadgeClass}`}>
              {language === 'or' ? 'ଯୋଗ' : language === 'hi' ? 'योग' : 'Yoga'}: {yogaLabel} ({yogaQuality})
            </span>
          </div>

          <div>
            <h2 className="text-lg sm:text-2xl font-black font-serif text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-200 to-amber-300 py-0.5 leading-snug flex items-center gap-2 flex-wrap">
              <span>{tTithiFromKey(activePanjika.tithi.nameKey)}</span>
              <LunarSphereMini3D moonPhase={activePanjika.moonPhase} isShukla={activeIsShukla} size={24} isHighlighted={activeIsPurnima || activeIsEkadashi} />
            </h2>
            {hasTithiTransitioned && (
              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/35 text-[0.6875rem] font-bold text-indigo-200">
                  <span>🌅</span>
                  <span>
                    {language === 'or'
                      ? `ଉଦୟ ତିଥି (ସୂର୍ଯ୍ୟୋଦୟ): ${tTithiFromKey(dayInfo.panjika.tithi.nameKey)}`
                      : language === 'hi'
                      ? `उदय तिथि (सूर्योदय): ${tTithiFromKey(dayInfo.panjika.tithi.nameKey)}`
                      : `Sunrise Udaya Tithi: ${tTithiFromKey(dayInfo.panjika.tithi.nameKey)}`}
                  </span>
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[0.6875rem]">
            <div className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 shadow-inner">
              <span className="text-slate-400 block text-[0.6875rem]">
                {language === 'or' ? 'ଚନ୍ଦ୍ର କଳା' : language === 'hi' ? 'चंद्र कला' : 'Lunar Kala'}
              </span>
              <span className="text-amber-300 font-black">
                {formatNumber(kalaNum)}/{formatNumber(15)}
              </span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 shadow-inner">
              <span className="text-slate-400 block text-[0.6875rem]">
                {language === 'or' ? 'ଜ୍ୟୋତ୍ସ୍ନା' : language === 'hi' ? 'चंद्र प्रकाश' : 'Illumination'}
              </span>
              <span className="text-cyan-300 font-black">{formatNumber(illumPct)}%</span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 shadow-inner">
              <span className="text-slate-400 block text-[0.6875rem]">
                {language === 'or' ? 'ତିଥି ଭୋଗ' : language === 'hi' ? 'तिथि प्रगति' : 'Elapsed'}
              </span>
              <span className="text-emerald-300 font-black">{formatNumber(tithiPct)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive 3D Ashtakala Solar/Lunar Dial for the 8 Choghadiya slots.
 */
export const ChoghadiyaDial3D: React.FC<{
  slots: ChoghadiyaSlot[];
  period: 'day' | 'night';
  isToday: boolean;
  language: Language;
  formatNumber: (n: number | string) => string;
  selectedSlotIdx: number | null;
  onSelectSlot: (idx: number) => void;
  hasLiveInOtherPeriod?: boolean;
  onSwitchToLivePeriod?: () => void;
}> = ({
  slots,
  period,
  isToday,
  language,
  formatNumber,
  selectedSlotIdx,
  onSelectSlot,
  hasLiveInOtherPeriod = false,
  onSwitchToLivePeriod,
}) => {
  const uid = useId().replace(/:/g, '');
  if (!slots || slots.length === 0) return null;

  const liveIdx = isToday ? slots.findIndex((s) => s.isCurrent) : -1;
  const activeIdx = selectedSlotIdx !== null ? selectedSlotIdx : liveIdx >= 0 ? liveIdx : 0;
  const focusedSlot = slots[activeIdx >= 0 ? activeIdx : 0] || slots[0];
  const focusedLoc = localizeChoghadiyaSlot(focusedSlot, language);

  const cx = 110;
  const cy = 110;
  const outerR = 92;
  const innerR = 52;

  const arcPath = (startAngleDeg: number, endAngleDeg: number, rOut: number, rIn: number) => {
    const rad = (d: number) => ((d - 90) * Math.PI) / 180;
    const s = rad(startAngleDeg);
    const e = rad(endAngleDeg);
    const x1 = cx + rOut * Math.cos(s);
    const y1 = cy + rOut * Math.sin(s);
    const x2 = cx + rOut * Math.cos(e);
    const y2 = cy + rOut * Math.sin(e);
    const x3 = cx + rIn * Math.cos(e);
    const y3 = cy + rIn * Math.sin(e);
    const x4 = cx + rIn * Math.cos(s);
    const y4 = cy + rIn * Math.sin(s);
    return `M ${x1} ${y1} A ${rOut} ${rOut} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 0 0 ${x4} ${y4} Z`;
  };

  const getColors = (nature: ChoghadiyaSlot['nature'], isSelected: boolean, isLive: boolean) => {
    if (isLive) return { fill: '#10b981', stroke: '#fde047', text: '#022c22' };
    if (isSelected) {
      if (nature === 'shubh') return { fill: '#059669', stroke: '#6ee7b7', text: '#ffffff' };
      if (nature === 'ashubh') return { fill: '#e11d48', stroke: '#fda4af', text: '#ffffff' };
      return { fill: '#0284c7', stroke: '#7dd3fc', text: '#ffffff' };
    }
    if (nature === 'shubh') return { fill: 'rgba(16,185,129,0.22)', stroke: 'rgba(52,211,153,0.45)', text: '#a7f3d0' };
    if (nature === 'ashubh') return { fill: 'rgba(244,63,94,0.20)', stroke: 'rgba(251,113,133,0.45)', text: '#fecdd3' };
    return { fill: 'rgba(56,189,248,0.20)', stroke: 'rgba(125,211,252,0.45)', text: '#bae6fd' };
  };

  const labelText = (s: ChoghadiyaSlot) =>
    language === 'or' ? s.nameOr : language === 'hi' ? s.nameHi : s.nameEn;

  return (
    <div className="rounded-2xl p-3 bg-gradient-to-br from-[#0d172c] via-[#060a14] to-[#120e24] border border-amber-500/30 shadow-[0_14px_32px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col sm:flex-row items-center gap-4">
      <div className="relative w-44 h-44 shrink-0">
        <svg viewBox="0 0 220 220" className="w-full h-full drop-shadow-[0_8px_18px_rgba(0,0,0,0.85)]">
          <defs>
            <radialGradient id={`dialHub_${uid}`} cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#050811" />
            </radialGradient>
          </defs>

          <circle cx={cx} cy={cy} r={outerR + 6} fill="rgba(2,6,23,0.8)" stroke="rgba(251,191,36,0.28)" strokeWidth="1.5" />

          {slots.map((slot, i) => {
            const step = 360 / slots.length;
            const a1 = i * step + 1.8;
            const a2 = (i + 1) * step - 1.8;
            const midRad = (((i + 0.5) * step - 90) * Math.PI) / 180;
            const lx = cx + ((outerR + innerR) / 2) * Math.cos(midRad);
            const ly = cy + ((outerR + innerR) / 2) * Math.sin(midRad);
            const isSel = focusedSlot.index === slot.index;
            const isLive = Boolean(isToday && slot.isCurrent);
            const colors = getColors(slot.nature, isSel, isLive);

            return (
              <g
                key={slot.index}
                role="button"
                tabIndex={0}
                aria-label={`${labelText(slot)} ${
                  language === 'or'
                    ? slot.timeRangeOr
                    : language === 'hi'
                    ? formatOdiaTimeWindow(slot.startMinutes, slot.endMinutes).hi
                    : slot.timeRangeEn
                }`}
                onClick={() => onSelectSlot(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSlot(i);
                  }
                }}
                className="cursor-pointer transition-opacity hover:opacity-95 focus:outline-none"
              >
                <path
                  d={arcPath(a1, a2, isSel || isLive ? outerR + 3 : outerR, innerR)}
                  fill={colors.fill}
                  stroke={colors.stroke}
                  strokeWidth={isLive || isSel ? '2' : '1.2'}
                />
                <text
                  x={lx}
                  y={ly + 3}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="800"
                  fill={colors.text}
                >
                  {formatNumber(i + 1)}
                </text>
              </g>
            );
          })}

          {/* 3D Inner Medallion Hub */}
          <circle cx={cx} cy={cy} r={innerR - 4} fill={`url(#dialHub_${uid})`} stroke="rgba(251,191,36,0.45)" strokeWidth="1.5" />
          <text x={cx} y={cy - 10} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fbbf24">
            {period === 'day'
              ? (language === 'or' ? 'ଦିବସ ପ୍ରହର' : language === 'hi' ? 'दिवस प्रहर' : 'DAY SLOT')
              : (language === 'or' ? 'ରାତ୍ରି ପ୍ରହର' : language === 'hi' ? 'रात्रि प्रहर' : 'NIGHT SLOT')}
          </text>
          <text x={cx} y={cy + 6} textAnchor="middle" fontSize="13.5" fontWeight="900" fill="#f8fafc">
            {labelText(focusedSlot)}
          </text>
          <text x={cx} y={cy + 21} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#38bdf8">
            {language === 'or'
              ? `${focusedLoc.ruler} ହୋରା`
              : language === 'hi'
              ? `${focusedLoc.ruler} होरा`
              : `${focusedLoc.ruler} Hora`}
          </text>
        </svg>
      </div>

      {/* Focused Wedge Live Detail Card */}
      <div className="min-w-0 flex-1 space-y-1.5 text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-between gap-2 flex-wrap">
          <span className="text-sm font-black text-amber-200">
            {formatNumber(focusedSlot.index + 1)}. {labelText(focusedSlot)}
          </span>
          {isToday && focusedSlot.isCurrent ? (
            <span className="text-[0.6875rem] px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black animate-pulse">
              {language === 'or' ? 'ବର୍ତ୍ତମାନ ସକ୍ରିୟ' : language === 'hi' ? 'अभी सक्रिय' : 'Active Now'}
            </span>
          ) : (
            <span className="text-[0.6875rem] px-2 py-0.5 rounded-full bg-white/10 text-slate-300 font-semibold">
              {focusedLoc.nature}
            </span>
          )}
        </div>
        <div className="text-xs font-mono font-bold text-cyan-300">
          {language === 'or'
            ? focusedSlot.timeRangeOr
            : language === 'hi'
            ? formatOdiaTimeWindow(focusedSlot.startMinutes, focusedSlot.endMinutes).hi
            : focusedSlot.timeRangeEn}
        </div>
        <p className="text-[11px] text-slate-300 leading-relaxed">
          {focusedLoc.significance}
        </p>
        {isToday && hasLiveInOtherPeriod && onSwitchToLivePeriod ? (
          <button
            type="button"
            onClick={onSwitchToLivePeriod}
            className="inline-flex items-center gap-1.5 text-[10.5px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 cursor-pointer transition-colors"
          >
            <span>{period === 'day' ? '🌙' : '☀️'}</span>
            <span>
              {period === 'day'
                ? language === 'or'
                  ? 'ବର୍ତ୍ତମାନ ରାତ୍ରି ଚୌଘଡ଼ିଆ ଚାଲୁଅଛି — ଦେଖନ୍ତୁ →'
                  : language === 'hi'
                  ? 'अभी रात्रि चौघड़िया सक्रिय है — देखें →'
                  : 'Night Choghadiya is live now — Switch →'
                : language === 'or'
                ? 'ବର୍ତ୍ତମାନ ଦିବା ଚୌଘଡ଼ିଆ ଚାଲୁଅଛି — ଦେଖନ୍ତୁ →'
                : language === 'hi'
                ? 'अभी दिवा चौघड़िया सक्रिय है — देखें →'
                : 'Day Choghadiya is live now — Switch →'}
            </span>
          </button>
        ) : (
          <p className="text-[0.6875rem] text-slate-400">
            {language === 'or'
              ? 'ଅଷ୍ଟପ୍ରହର ଚକ୍ର ଉପରେ କ୍ଲିକ୍ କରି ସମୟ ପରୀକ୍ଷା କରନ୍ତୁ।'
              : language === 'hi'
              ? 'अष्टप्रहर चक्र पर क्लिक कर किसी भी चौघड़िया का समय देखें।'
              : 'Click any dial sector to inspect that Choghadiya window.'}
          </p>
        )}
      </div>
    </div>
  );
};

/**
 * Interactive 3D 12-Rashi Bhachakra (Proportional Ascendant Ring) for Daily Lagnas.
 */
export const BhachakraLagnaRing3D: React.FC<{
  lagnas: DailyLagnaInfo[];
  isToday: boolean;
  language: Language;
  formatNumber: (n: number | string) => string;
}> = ({ lagnas, isToday, language, formatNumber }) => {
  const uid = useId().replace(/:/g, '');
  const [selectedIdx, setSelectedIdx] = useState<number>(() => {
    const cur = lagnas.findIndex((l) => l.isCurrent);
    return cur >= 0 ? cur : 0;
  });

  useEffect(() => {
    const cur = isToday ? lagnas.findIndex((l) => l.isCurrent) : 0;
    setSelectedIdx(cur >= 0 ? cur : 0);
  }, [isToday, lagnas]);

  if (!lagnas || lagnas.length === 0) return null;
  const active = lagnas[selectedIdx] || lagnas[0];
  const activeLoc = localizeLagnaDetails(active, language);

  const cx = 110;
  const cy = 110;
  const outerR = 94;
  const innerR = 54;
  const baseStart = lagnas[0].startMinutes;

  const arcPath = (startAngleDeg: number, endAngleDeg: number, rOut: number, rIn: number) => {
    const rad = (d: number) => ((d - 90) * Math.PI) / 180;
    const s = rad(startAngleDeg);
    const e = rad(endAngleDeg);
    const x1 = cx + rOut * Math.cos(s);
    const y1 = cy + rOut * Math.sin(s);
    const x2 = cx + rOut * Math.cos(e);
    const y2 = cy + rOut * Math.sin(e);
    const x3 = cx + rIn * Math.cos(e);
    const y3 = cy + rIn * Math.sin(e);
    const x4 = cx + rIn * Math.cos(s);
    const y4 = cy + rIn * Math.sin(s);
    return `M ${x1} ${y1} A ${rOut} ${rOut} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 0 0 ${x4} ${y4} Z`;
  };

  return (
    <div className="rounded-2xl p-3 bg-gradient-to-br from-[#071824] via-[#050811] to-[#111827] border border-cyan-500/35 shadow-[0_14px_32px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col sm:flex-row items-center gap-4">
      <div className="w-64 h-64 sm:w-56 sm:h-56 max-w-full shrink-0">
        <svg viewBox="0 0 220 220" className="w-full h-full drop-shadow-[0_8px_18px_rgba(0,0,0,0.85)]">
          <defs>
            <radialGradient id={`lagnaHub_${uid}`} cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#0f293c" />
              <stop offset="100%" stopColor="#030712" />
            </radialGradient>
          </defs>

          <circle cx={cx} cy={cy} r={outerR + 5} fill="rgba(2,6,23,0.8)" stroke="rgba(34,211,238,0.28)" strokeWidth="1.5" />

          {lagnas.map((lagna, idx) => {
            const a1 = ((lagna.startMinutes - baseStart) / 1440) * 360 + 1.2;
            const a2 = ((lagna.endMinutes - baseStart) / 1440) * 360 - 1.2;
            const midRad = ((((a1 + a2) / 2) - 90) * Math.PI) / 180;
            const lx = cx + ((outerR + innerR) / 2) * Math.cos(midRad);
            const ly = cy + ((outerR + innerR) / 2) * Math.sin(midRad);

            const isSel = selectedIdx === idx;
            const isLive = isToday && lagna.isCurrent;
            const baseFill =
              lagna.nature === 'sthira'
                ? isSel || isLive
                  ? '#d97706'
                  : 'rgba(245,158,11,0.22)'
                : lagna.nature === 'dwiswabhava'
                ? isSel || isLive
                  ? '#059669'
                  : 'rgba(16,185,129,0.22)'
                : isSel || isLive
                ? '#0284c7'
                : 'rgba(56,189,248,0.22)';

            return (
              <g
                key={lagna.index}
                role="button"
                tabIndex={0}
                aria-label={language === 'or' ? lagna.rashiNameOr : language === 'hi' ? lagna.rashiNameHi : lagna.rashiNameEn}
                onClick={() => setSelectedIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedIdx(idx);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <path
                  d={arcPath(a1, a2, isSel || isLive ? outerR + 3 : outerR, innerR)}
                  fill={baseFill}
                  stroke={isLive ? '#fde047' : isSel ? '#67e8f9' : 'rgba(148,163,184,0.35)'}
                  strokeWidth={isLive || isSel ? '2' : '1'}
                />
                {/* a sign cut by the sunrise can leave a sliver too thin for its name */}
                {a2 - a1 > 14 && (
                  <text
                    x={lx}
                    y={ly + 3}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="800"
                    fill={isSel || isLive ? '#ffffff' : '#e2e8f0'}
                  >
                    {language === 'or' ? lagna.rashiNameOr : language === 'hi' ? lagna.rashiNameHi : lagna.rashiNameEn.slice(0, 3)}
                  </text>
                )}
              </g>
            );
          })}

          <circle cx={cx} cy={cy} r={innerR - 4} fill={`url(#lagnaHub_${uid})`} stroke="rgba(34,211,238,0.45)" strokeWidth="1.5" />
          <text x={cx} y={cy - 10} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#67e8f9">
            {activeLoc.nature}
          </text>
          <text x={cx} y={cy + 6} textAnchor="middle" fontSize="14" fontWeight="900" fill="#fef08a">
            {language === 'or' ? active.rashiNameOr : language === 'hi' ? active.rashiNameHi : active.rashiNameEn}
          </text>
          <text x={cx} y={cy + 20} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#cbd5e1">
            {formatNumber(active.durationMinutes)} {language === 'or' ? 'ମି.' : language === 'hi' ? 'मि.' : 'min'}
          </text>
        </svg>
      </div>

      <div className="min-w-0 flex-1 space-y-1.5 text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-between gap-2 flex-wrap">
          <span className="text-sm font-black text-cyan-200">
            {language === 'or' ? `${active.rashiNameOr} ଲଗ୍ନ` : language === 'hi' ? `${active.rashiNameHi} लग्न` : `${active.rashiNameEn} Ascendant`}
          </span>
          {isToday && active.isCurrent && (
            <span className="text-[0.6875rem] px-2 py-0.5 rounded-full bg-cyan-400 text-slate-950 font-black animate-pulse">
              {language === 'or' ? 'ବର୍ତ୍ତମାନ ଉଦିତ' : language === 'hi' ? 'अभी उदित' : 'Rising Now'}
            </span>
          )}
        </div>
        <div className="text-xs font-mono font-bold text-amber-300">
          {language === 'or'
            ? active.timeRangeOr
            : language === 'hi'
            ? formatOdiaTimeWindow(active.startMinutes, active.endMinutes).hi
            : active.timeRangeEn}
        </div>
        <div className="text-xs text-emerald-300 font-semibold">
          {language === 'or'
            ? `ଅଧିପତି: ${activeLoc.lord} • ତତ୍ତ୍ୱ: ${activeLoc.element}`
            : language === 'hi'
            ? `अधिपति: ${activeLoc.lord} • तत्व: ${activeLoc.element}`
            : `Lord: ${activeLoc.lord} • Element: ${activeLoc.element}`}
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">{activeLoc.suitability}</p>
        {/* a sign cut by the sunrise is a sliver too thin to tap: these step through all of them */}
        <div className="flex items-center justify-center gap-2 pt-1 sm:justify-start">
          {([[-1, '‹', language === 'or' ? 'ପୂର୍ବ ଲଗ୍ନ' : language === 'hi' ? 'पिछला लग्न' : 'Previous Lagna'], [1, '›', language === 'or' ? 'ପର ଲଗ୍ନ' : language === 'hi' ? 'अगला लग्न' : 'Next Lagna']] as const).map(([step, sign, label]) => (
            <button
              key={step}
              type="button"
              aria-label={label}
              data-testid={step < 0 ? 'lagna-wheel-prev' : 'lagna-wheel-next'}
              onClick={() => setSelectedIdx((i) => (i + step + lagnas.length) % lagnas.length)}
              className="h-11 w-14 rounded-full border border-cyan-400/45 bg-cyan-500/15 text-xl font-bold leading-none text-cyan-100 cursor-pointer active:scale-95"
            >
              {sign}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive 3D Navagraha Sidereal Gochara Mandala plotting all 9 planets at real degreesTotal (0..360°).
 */
export const NavagrahaMandala3D: React.FC<{
  sputa: NavagrahaSputa;
  isToday: boolean;
  language: Language;
  formatNumber: (n: number | string) => string;
}> = ({ sputa, isToday, language, formatNumber }) => {
  const uid = useId().replace(/:/g, '');
  const [focusedId, setFocusedId] = useState<string>('sun');

  const RASHI_SHORT_OR = ['ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା', 'ତୁଳା', 'ବିଛା', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ'];
  const RASHI_SHORT_HI = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'];
  const RASHI_SHORT_EN = ['Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir', 'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis'];

  const focusedGraha = sputa.grahas.find((g) => g.id === focusedId) || sputa.grahas[0];
  const cx = 120;
  const cy = 120;

  return (
    <div className="rounded-2xl p-3 bg-gradient-to-br from-[#120b26] via-[#060913] to-[#0b1729] border border-amber-500/35 shadow-[0_14px_32px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col sm:flex-row items-center gap-4">
      <div className="w-48 h-48 shrink-0">
        <svg viewBox="0 0 240 240" className="w-full h-full drop-shadow-[0_10px_20px_rgba(0,0,0,0.9)]">
          <defs>
            <radialGradient id={`zodiacCore_${uid}`} cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#030712" />
            </radialGradient>
          </defs>

          {/* Outer Rashi Zodiac Ring */}
          <circle cx={cx} cy={cy} r="110" fill={`url(#zodiacCore_${uid})`} stroke="rgba(251,191,36,0.4)" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r="88" fill="none" stroke="rgba(251,191,36,0.25)" strokeWidth="1" />
          <circle cx={cx} cy={cy} r="62" fill="none" stroke="rgba(56,189,248,0.18)" strokeWidth="1" strokeDasharray="3 3" />

          {/* 12 Sidereal Rashi Sectors */}
          {Array.from({ length: 12 }).map((_, i) => {
            const a = ((i * 30 - 90) * Math.PI) / 180;
            const midA = (((i * 30 + 15) - 90) * Math.PI) / 180;
            const x1 = cx + 88 * Math.cos(a);
            const y1 = cy + 88 * Math.sin(a);
            const x2 = cx + 110 * Math.cos(a);
            const y2 = cy + 110 * Math.sin(a);
            const tx = cx + 99 * Math.cos(midA);
            const ty = cy + 99 * Math.sin(midA);
            const lbl =
              language === 'or' ? RASHI_SHORT_OR[i] : language === 'hi' ? RASHI_SHORT_HI[i] : RASHI_SHORT_EN[i];
            const isHighlighted = focusedGraha.rashiIndex === i;

            return (
              <g key={i}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(251,191,36,0.24)" strokeWidth="1" />
                <text
                  x={tx}
                  y={ty + 3}
                  textAnchor="middle"
                  fontSize="7.8"
                  fontWeight="800"
                  fill={isHighlighted ? '#fde047' : '#94a3b8'}
                >
                  {lbl}
                </text>
              </g>
            );
          })}

          {/* 9 Real Grahas at their Astronomical Longitudes (staggered radii to avoid overlap) */}
          {sputa.grahas.map((g, idx) => {
            const rad = ((g.degreesTotal - 90) * Math.PI) / 180;
            // Distribute into 3 nested concentric tracks cleanly
            const trackR = 46 + (idx % 3) * 15;
            const gx = cx + trackR * Math.cos(rad);
            const gy = cy + trackR * Math.sin(rad);
            const isSel = g.id === focusedGraha.id;

            return (
              <g
                key={g.id}
                role="button"
                tabIndex={0}
                aria-label={language === 'or' ? g.nameOr : language === 'hi' ? g.nameHi : g.nameEn}
                onClick={() => setFocusedId(g.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setFocusedId(g.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {isSel && (
                  <line x1={cx} y1={cy} x2={gx} y2={gy} stroke="rgba(251,191,36,0.55)" strokeWidth="1.2" />
                )}
                <circle
                  cx={gx}
                  cy={gy}
                  r={isSel ? 11 : 8.5}
                  fill={isSel ? '#f59e0b' : g.isRetrograde ? '#4c0519' : '#0f172a'}
                  stroke={isSel ? '#fef08a' : g.isRetrograde ? '#fb7185' : '#38bdf8'}
                  strokeWidth={isSel ? '2' : '1.2'}
                />
                <text
                  x={gx}
                  y={gy + 3.5}
                  textAnchor="middle"
                  fontSize={isSel ? '10.5' : '9'}
                  fontWeight="900"
                  fill={isSel ? '#020617' : '#f8fafc'}
                >
                  {g.symbol}
                </text>
              </g>
            );
          })}

          <circle cx={cx} cy={cy} r="24" fill="#050814" stroke="rgba(251,191,36,0.45)" strokeWidth="1.2" />
          <text x={cx} y={cy - 3} textAnchor="middle" fontSize="13" fill="#fde047" fontWeight="900">
            {focusedGraha.symbol}
          </text>
          <text x={cx} y={cy + 11} textAnchor="middle" fontSize="7.5" fill="#94a3b8" fontWeight="700">
            {formatNumber(Math.floor(focusedGraha.degInRashi))}°
          </text>
        </svg>
      </div>

      {/* Focused Planet Readout */}
      <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-between gap-2 flex-wrap">
          <span className="text-sm font-black text-amber-200 flex items-center gap-1.5">
            <span>{focusedGraha.icon}</span>
            <span>
              {language === 'or' ? focusedGraha.nameOr : language === 'hi' ? focusedGraha.nameHi : focusedGraha.nameEn}
            </span>
          </span>
          <span className={`text-[0.6875rem] font-bold px-2 py-0.5 rounded-full border ${
            focusedGraha.isRetrograde
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
          }`}>
            {language === 'or' ? focusedGraha.retrogradeLabelOr : language === 'hi' ? focusedGraha.retrogradeLabelHi : focusedGraha.retrogradeLabelEn}
          </span>
        </div>

        <div className="text-xs font-mono font-bold text-cyan-300">
          {language === 'or' ? focusedGraha.rashiOr : language === 'hi' ? focusedGraha.rashiHi : focusedGraha.rashiEn} •{' '}
          {language === 'or' ? focusedGraha.degMinSecOr : formatNumber(focusedGraha.degMinSecEn)}
        </div>
        <div className="text-[11px] text-slate-300">
          {language === 'or'
            ? `ନକ୍ଷତ୍ର: ${focusedGraha.nakshatraOr} (ପାଦ ${formatNumber(focusedGraha.pada)})`
            : language === 'hi'
            ? `नक्षत्र: ${focusedGraha.nakshatraHi} (पाद ${formatNumber(focusedGraha.pada)})`
            : `Nakshatra: ${focusedGraha.nakshatraEn} (Pada ${focusedGraha.pada})`}
        </div>
        <div className="text-[0.6875rem] text-slate-400">
          {isToday
            ? language === 'or'
              ? 'ବର୍ତ୍ତମାନର ପ୍ରକୃତ ନଭମଣ୍ଡଳ ସ୍ଥିତି (ଚକ୍ରରେ ଗ୍ରହ ବାଛନ୍ତୁ)'
              : language === 'hi'
              ? 'वर्तमान वास्तविक ग्रह स्थिति (चक्र में ग्रह चुनें)'
              : 'Real-time live planetary longitude (tap planet)'
            : language === 'or'
            ? 'ସୂର୍ଯ୍ୟୋଦୟ କାଳୀନ ଗ୍ରହ ସ୍ଫୁଟ (ଚକ୍ରରେ ଗ୍ରହ ବାଛନ୍ତୁ)'
            : language === 'hi'
            ? 'सूर्योदय कालीन ग्रह स्फुट (चक्र में ग्रह चुनें)'
            : 'Sunrise ephemeris snapshot (tap planet)'}
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive 3D 12-Rashi Protection Shield Ring for Ghata Chakra & Chandrashtama.
 */
export const GhataChakraShield3D: React.FC<{
  ghataList: RashiGhataInfo[];
  selectedRashiIdx: number;
  onSelectRashi: (idx: number) => void;
  language: Language;
}> = ({ ghataList, selectedRashiIdx, onSelectRashi, language }) => {
  const uid = useId().replace(/:/g, '');
  if (!ghataList || ghataList.length === 0) return null;

  const selected = ghataList[selectedRashiIdx] || ghataList[0];
  const cx = 105;
  const cy = 105;
  const outerR = 88;
  const innerR = 48;

  const arcPath = (startAngleDeg: number, endAngleDeg: number, rOut: number, rIn: number) => {
    const rad = (d: number) => ((d - 90) * Math.PI) / 180;
    const s = rad(startAngleDeg);
    const e = rad(endAngleDeg);
    const x1 = cx + rOut * Math.cos(s);
    const y1 = cy + rOut * Math.sin(s);
    const x2 = cx + rOut * Math.cos(e);
    const y2 = cy + rOut * Math.sin(e);
    const x3 = cx + rIn * Math.cos(e);
    const y3 = cy + rIn * Math.sin(e);
    const x4 = cx + rIn * Math.cos(s);
    const y4 = cy + rIn * Math.sin(s);
    return `M ${x1} ${y1} A ${rOut} ${rOut} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 0 0 ${x4} ${y4} Z`;
  };

  return (
    <div className="rounded-2xl p-3 bg-gradient-to-br from-[#1f0d16] via-[#060913] to-[#0a1626] border border-rose-500/30 shadow-[0_14px_32px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] flex items-center justify-center">
      <svg viewBox="8 8 194 194" className="h-auto w-full max-w-[19rem] drop-shadow-[0_8px_18px_rgba(0,0,0,0.9)]">
        <defs>
          <radialGradient id={`ghataHub_${uid}`} cx="45%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>

        <circle cx={cx} cy={cy} r={outerR + 5} fill="rgba(2,6,23,0.8)" stroke="rgba(244,63,94,0.28)" strokeWidth="1.2" />

        {ghataList.map((r, i) => {
          const a1 = i * 30 + 1.5;
          const a2 = (i + 1) * 30 - 1.5;
          const midRad = (((i * 30 + 15) - 90) * Math.PI) / 180;
          const lx = cx + ((outerR + innerR) / 2) * Math.cos(midRad);
          const ly = cy + ((outerR + innerR) / 2) * Math.sin(midRad);
          const isSel = selectedRashiIdx === r.rashiIdx;

          const fill =
            r.overallStatus === 'ashubh'
              ? isSel
                ? '#e11d48'
                : 'rgba(244,63,94,0.25)'
              : r.overallStatus === 'madhyam'
              ? isSel
                ? '#d97706'
                : 'rgba(245,158,11,0.25)'
              : isSel
              ? '#059669'
              : 'rgba(16,185,129,0.22)';

          return (
            <g
              key={r.rashiIdx}
              role="button"
              tabIndex={0}
              aria-label={language === 'or' ? r.rashiNameOr : language === 'hi' ? r.rashiNameHi : r.rashiNameEn}
              onClick={() => onSelectRashi(r.rashiIdx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRashi(r.rashiIdx);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <path
                d={arcPath(a1, a2, isSel ? outerR + 3 : outerR, innerR)}
                fill={fill}
                stroke={isSel ? '#fde047' : 'rgba(148,163,184,0.35)'}
                strokeWidth={isSel ? '2' : '1'}
              />
              <text x={lx} y={ly + 3} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#f8fafc">
                {language === 'or' ? r.rashiNameOr : language === 'hi' ? r.rashiNameHi : r.rashiNameEn.slice(0, 3)}
              </text>
            </g>
          );
        })}

        <circle cx={cx} cy={cy} r={innerR - 4} fill={`url(#ghataHub_${uid})`} stroke="rgba(251,191,36,0.4)" strokeWidth="1.2" />
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="12" fontWeight="900" fill="#fde047">
          {language === 'or' ? selected.rashiNameOr : language === 'hi' ? selected.rashiNameHi : selected.rashiNameEn}
        </text>
        <text
          x={cx}
          y={cy + 13}
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          fill={selected.overallStatus === 'ashubh' ? '#fda4af' : selected.overallStatus === 'madhyam' ? '#fcd34d' : '#6ee7b7'}
        >
          {selected.overallStatus === 'ashubh'
            ? (language === 'or' ? 'ସାବଧାନ' : language === 'hi' ? 'सावधान' : 'Caution')
            : selected.overallStatus === 'madhyam'
            ? (language === 'or' ? 'ମଧ୍ୟମ' : language === 'hi' ? 'मध्यम' : 'Moderate')
            : (language === 'or' ? 'ଶୁଭ' : language === 'hi' ? 'शुभ' : 'Favorable')}
        </text>
      </svg>
    </div>
  );
};
