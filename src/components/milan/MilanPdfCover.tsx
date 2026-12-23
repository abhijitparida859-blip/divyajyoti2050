// ============================================================================
//  FRONT COVER OF THE MARRIAGE MATCH BOOK (1-page, 2-page and 4-page reports)
//  A book cover in the report's colour theme: double gold frame with drawn corners,
//  the two names, a gold ring with the Guna score, the eight Koota bars, both Moon
//  signs / Nakshatras and the contents of the book. Every value comes from the
//  match result — nothing is made up.
//  Colours are plain hex (a picture copied into the PDF cannot read CSS variables).
//  Letters are HTML, so Odia / Hindi use the page's own font.
// ============================================================================
import React from 'react';
import type { AdvancedMilanResult } from '../../types/milan';
import { gunSure, gunText } from '../../core/milan/gunText';
import type { MilanPdfEdition, MilanPdfTheme } from './MilanPrintSheet';

type Lang = 'or' | 'hi' | 'en';

export interface CoverPalette {
  deep: string;
  deep2: string;
  gold: string;
  goldSoft: string;
  ink: string;
  inkSoft: string;
  panel: string;
}

export const MILAN_COVER_PALETTES: Record<MilanPdfTheme, CoverPalette> = {
  sindoor_gold: { deep: '#3f0a0d', deep2: '#7c1d18', gold: '#e9b949', goldSoft: '#f8dc93', ink: '#fff7e3', inkSoft: '#f3d9a4', panel: '#5a1014' },
  rose_prem: { deep: '#4a0d2b', deep2: '#9d1d55', gold: '#f2c35b', goldSoft: '#fbe0a6', ink: '#fff5f8', inkSoft: '#f9cfe0', panel: '#62113a' },
  kashi_saffron: { deep: '#5c1d07', deep2: '#b3440f', gold: '#f6c445', goldSoft: '#fde3a0', ink: '#fff8ec', inkSoft: '#fcd9a8', panel: '#7a2a0a' },
  royal_indigo: { deep: '#100c3c', deep2: '#2d2a87', gold: '#e6b842', goldSoft: '#f7dd96', ink: '#f8f6ff', inkSoft: '#d7d3f7', panel: '#1d1959' },
};

const T = (lang: Lang, or: string, hi: string, en: string) => (lang === 'or' ? or : lang === 'hi' ? hi : en);

/** Contents of each edition: page number (after the cover) and chapter name. */
export function milanCoverContents(edition: MilanPdfEdition, lang: Lang): { page: number; title: string }[] {
  if (edition === 'summary_1p') {
    return [{ page: 1, title: T(lang, 'ଦୁହିଁଙ୍କ କୁଣ୍ଡଳୀ ଓ ଅଷ୍ଟକୂଟ ଗୁଣ ମେଳକ', 'दोनों की कुण्डली व अष्टकूट गुण मिलान', 'Both charts & Ashtakoota Guna match') }];
  }
  if (edition === 'love_2p') {
    return [
      { page: 1, title: T(lang, 'ଦୁହିଁଙ୍କ କୁଣ୍ଡଳୀ ଓ ଅଷ୍ଟକୂଟ ଗୁଣ ମେଳକ', 'दोनों की कुण्डली व अष्टकूट गुण मिलान', 'Both charts & Ashtakoota Guna match') },
      { page: 2, title: T(lang, 'ଦୋଷ ଯାଞ୍ଚ, ଚନ୍ଦ୍ର ଓ ନବାଂଶ ଚକ୍ର, ଶୁଭ ଦିନ', 'दोष जाँच, चंद्र व नवांश चक्र, शुभ दिन', 'Dosha check, Moon & Navamsha charts, good days') },
    ];
  }
  return [
    { page: 1, title: T(lang, 'ଦୁହିଁଙ୍କ କୁଣ୍ଡଳୀ ଓ ଅଷ୍ଟକୂଟ ଗୁଣ ମେଳକ', 'दोनों की कुण्डली व अष्टकूट गुण मिलान', 'Both charts & Ashtakoota Guna match') },
    { page: 2, title: T(lang, 'ଗ୍ରହ ମଣ୍ଡଳ, ରଜ୍ଜୁ-ବେଧ, ଚନ୍ଦ୍ର ଓ ନବାଂଶ ଚକ୍ର', 'ग्रह मंडल, रज्जु-वेध, चंद्र व नवांश चक्र', 'Mandala, Rajju-Vedha, Moon & Navamsha charts') },
    { page: 3, title: T(lang, 'ଦୋଷ ଯାଞ୍ଚ, ମଙ୍ଗଳଙ୍କ ସ୍ଥାନ ଓ ଦୁହିଁଙ୍କ ନବଗ୍ରହ', 'दोष जाँच, मंगल का स्थान और दोनों के नवग्रह', 'Dosha check, place of Mars, nine planets of both') },
    { page: 4, title: T(lang, 'ଶୁଭ ବିବାହ ଦିନ, ଦୁହିଁଙ୍କ ଦଶା, ପରମ୍ପରାରୁ ଉପାୟ', 'शुभ विवाह दिन, दोनों की दशा, परंपरा के उपाय', 'Good wedding days, dasha of both, traditional remedies') },
  ];
}

export interface MilanCoverProps {
  result: AdvancedMilanResult;
  language: Lang;
  theme: MilanPdfTheme;
  edition: MilanPdfEdition;
  formatNumber: (v: string | number) => string;
  kootaName: (k: AdvancedMilanResult['kootas'][number]) => string;
  rashi: (sign: string) => string;
  nakshatra: (n: string) => string;
  verdict: string;
  invocation: string;
  logoUrl: string;
  groomLine: string;
  brideLine: string;
  /** The pandit's or bureau's own name, over the title; the logo is then shown whole, not in a circle. */
  brand?: { name: string; line: string } | null;
  /** Date the report was made, already formatted. */
  madeOn: string;
}

export const CoverCorner: React.FC<{ pos: 'tl' | 'tr' | 'bl' | 'br'; color: string }> = ({ pos, color }) => {
  const rot = { tl: 0, tr: 90, br: 180, bl: 270 }[pos];
  const place: React.CSSProperties =
    pos === 'tl' ? { top: 10, left: 10 } : pos === 'tr' ? { top: 10, right: 10 } : pos === 'bl' ? { bottom: 10, left: 10 } : { bottom: 10, right: 10 };
  return (
    <div style={{ position: 'absolute', width: 58, height: 58, ...place }}>
      <div style={{ width: '100%', height: '100%', transform: `rotate(${rot}deg)` }}>
        <svg width="58" height="58" viewBox="0 0 58 58" aria-hidden="true">
          <path d="M4 54 V14 Q4 4 14 4 H54" fill="none" stroke={color} strokeWidth="2.2" />
          <path d="M11 54 V19 Q11 11 19 11 H54" fill="none" stroke={color} strokeWidth="1" strokeOpacity="0.7" />
          <circle cx="15" cy="15" r="4.2" fill={color} />
          <path d="M15 24 q6 -3 9 -9 q-6 3 -9 9z M24 15 q-3 6 -9 9" fill={color} fillOpacity="0.85" />
        </svg>
      </div>
    </div>
  );
};

/** A4 portrait front cover, 794 × 1123 px like the other Milan pages. */
export const MilanPdfCover: React.FC<MilanCoverProps> = ({
  result,
  language,
  theme,
  edition,
  formatNumber,
  kootaName,
  rashi,
  nakshatra,
  verdict,
  invocation,
  logoUrl,
  groomLine,
  brideLine,
  madeOn,
  brand,
}) => {
  const p = MILAN_COVER_PALETTES[theme] || MILAN_COVER_PALETTES.sindoor_gold;
  const contents = milanCoverContents(edition, language);
  const score = gunSure(result);
  const scoreText = gunText(result);
  const frac = Math.max(0, Math.min(1, score / 36));
  const R = 96;
  const C = 2 * Math.PI * R;
  const editionTitle =
    edition === 'summary_1p'
      ? T(language, 'ସଂକ୍ଷିପ୍ତ ବିବରଣୀ', 'संक्षिप्त रिपोर्ट', 'Short report')
      : edition === 'love_2p'
      ? T(language, 'ପ୍ରେମ ବିବାହ ବିବରଣୀ', 'प्रेम विवाह रिपोर्ट', 'Love marriage report')
      : T(language, 'ସମ୍ପୂର୍ଣ୍ଣ ମେଳକ ଗ୍ରନ୍ଥ', 'सम्पूर्ण मिलान ग्रन्थ', 'Complete match book');

  const moonChip = (who: string, sign: string, nak: string, pada: number) => (
    <div style={{ flex: 1, background: p.panel, border: `1px solid ${p.gold}`, borderRadius: 12, padding: '12px 12px', textAlign: 'center' }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: p.inkSoft }}>{who}</div>
      <div style={{ fontSize: 18, fontWeight: 900, color: p.ink, marginTop: 3 }}>
        {T(language, 'ଚନ୍ଦ୍ର', 'चंद्र', 'Moon')}: {rashi(sign)}
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: p.goldSoft, marginTop: 2 }}>
        {nakshatra(nak)} · {T(language, 'ପାଦ', 'पाद', 'Pada')} {formatNumber(pada)}
      </div>
    </div>
  );

  return (
    <div
      data-testid="milan-pdf-cover"
      style={{
        position: 'relative',
        flex: 1,
        borderRadius: 10,
        overflow: 'hidden',
        background: `radial-gradient(circle at 50% 30%, ${p.deep2} 0%, ${p.deep} 70%)`,
        color: p.ink,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '52px 60px 40px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ position: 'absolute', inset: 8, border: `2.5px solid ${p.gold}`, borderRadius: 8, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', inset: 16, border: `1px solid ${p.gold}`, borderRadius: 6, opacity: 0.7, pointerEvents: 'none' }} />
      <CoverCorner pos="tl" color={p.gold} />
      <CoverCorner pos="tr" color={p.gold} />
      <CoverCorner pos="bl" color={p.gold} />
      <CoverCorner pos="br" color={p.gold} />

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: p.goldSoft, letterSpacing: language === 'en' ? '0.06em' : 0 }}>{invocation}</div>
      <img
        src={logoUrl}
        alt=""
        width={84}
        height={84}
        loading="eager"
        decoding="sync"
        style={{ width: 84, height: 84, borderRadius: brand ? 14 : 9999, background: brand ? '#ffffff' : undefined, border: `2px solid ${p.gold}`, marginTop: 12, objectFit: 'cover', display: 'block' }}
      />
      {brand && (
        <div data-testid="milan-cover-brand" style={{ textAlign: 'center', marginTop: 6 }}>
          <div style={{ fontSize: 23, fontWeight: 900, color: p.ink, lineHeight: 1.35 }}>{brand.name}</div>
          {brand.line && <div style={{ fontSize: 14, fontWeight: 700, color: p.inkSoft, lineHeight: 1.45 }}>{brand.line}</div>}
        </div>
      )}
      <div style={{ fontSize: brand ? 34 : 40, fontWeight: 900, color: p.gold, marginTop: brand ? 4 : 10, textAlign: 'center', lineHeight: 1.2 }}>
        {T(language, 'ବିବାହ ମେଳକ', 'विवाह मिलान', 'Marriage Match')}
      </div>
      <div style={{ fontSize: 18, fontWeight: 700, color: p.inkSoft, marginTop: 4 }}>{editionTitle}</div>
      </div>

      {/* Couple */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, width: '100%' }}>
        <div style={{ flex: 1, textAlign: 'right' }}>
          <div data-testid="milan-cover-groom" style={{ fontSize: 30, fontWeight: 900, color: p.ink, lineHeight: 1.2 }}>{result.groomName}</div>
          <div style={{ fontSize: 13, color: p.inkSoft, marginTop: 4, lineHeight: 1.4 }}>{formatNumber(groomLine)}</div>
        </div>
        <svg width="48" height="48" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 34 C8 25 3 18 3 12 a8 8 0 0 1 17 -3 a8 8 0 0 1 17 3 c0 6 -5 13 -17 22z" fill={p.gold} />
        </svg>
        <div style={{ flex: 1, textAlign: 'left' }}>
          <div data-testid="milan-cover-bride" style={{ fontSize: 30, fontWeight: 900, color: p.ink, lineHeight: 1.2 }}>{result.brideName}</div>
          <div style={{ fontSize: 13, color: p.inkSoft, marginTop: 4, lineHeight: 1.4 }}>{formatNumber(brideLine)}</div>
        </div>
      </div>

      {/* Score ring + kootas */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 30, width: '100%' }}>
        <div style={{ position: 'relative', width: 232, height: 232, flexShrink: 0 }}>
          <svg width="232" height="232" viewBox="0 0 232 232" aria-hidden="true">
            <circle cx="116" cy="116" r={R} fill={p.panel} stroke={p.deep} strokeWidth="18" />
            <circle
              cx="116"
              cy="116"
              r={R}
              fill="none"
              stroke={p.gold}
              strokeWidth="18"
              strokeLinecap="round"
              strokeDasharray={`${(C * frac).toFixed(1)} ${C.toFixed(1)}`}
              transform="rotate(-90 116 116)"
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div data-testid="milan-cover-score" style={{ fontSize: scoreText.length > 5 ? 34 : 50, fontWeight: 900, color: p.ink, lineHeight: 1, whiteSpace: 'nowrap' }}>
              {formatNumber(scoreText)}
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: p.inkSoft }}>/ {formatNumber(36)} {T(language, 'ଗୁଣ', 'गुण', 'Guna')}</div>
            <div style={{ fontSize: 16, fontWeight: 900, color: p.gold, marginTop: 5, textAlign: 'center', maxWidth: 150 }}>{verdict}</div>
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }}>
          {result.kootas.map((k) => (
            <div key={k.key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 130, fontSize: 14, fontWeight: 700, color: p.ink, textAlign: 'right' }}>{kootaName(k)}</div>
              <div style={{ flex: 1, height: 13, borderRadius: 99, background: p.panel, border: `1px solid ${p.gold}55`, overflow: 'hidden' }}>
                <div style={{ width: `${(k.points / k.maxPoints) * 100}%`, height: '100%', background: p.gold }} />
              </div>
              <div style={{ width: 54, fontSize: 14, fontWeight: 800, color: p.goldSoft }}>
                {formatNumber(k.points)}/{formatNumber(k.maxPoints)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, width: '100%' }}>
        {moonChip(result.groomName, result.groomMoon.sign, result.groomMoon.nakshatra, result.groomMoon.pada)}
        {moonChip(result.brideName, result.brideMoon.sign, result.brideMoon.nakshatra, result.brideMoon.pada)}
      </div>

      {/* Contents */}
      <div style={{ width: '100%', background: p.panel, border: `1px solid ${p.gold}`, borderRadius: 12, padding: '16px 22px' }}>
        <div style={{ fontSize: 17, fontWeight: 900, color: p.gold, marginBottom: 8 }}>{T(language, 'ସୂଚୀ', 'विषय सूची', 'Contents')}</div>
        {contents.map((c) => (
          <div key={c.page} style={{ display: 'flex', alignItems: 'baseline', gap: 8, fontSize: 15, color: p.ink, padding: '5px 0' }}>
            <span style={{ flex: 1 }}>{c.title}</span>
            <span style={{ flex: '0 0 auto', borderBottom: `1px dotted ${p.inkSoft}`, width: 60 }} />
            <span style={{ fontWeight: 800, color: p.goldSoft }}>{formatNumber(c.page)}</span>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 13, color: p.inkSoft, textAlign: 'center' }}>
        {T(language, 'ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍‌ରେ ପ୍ରସ୍ତୁତ', 'दिव्यज्योति ऐप से बनाई गई', 'Made with the DivyaJyoti app')} · {madeOn}
      </div>
    </div>
  );
};
