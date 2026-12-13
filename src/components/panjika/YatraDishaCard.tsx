// ============================================================================
//  YATRA DISHA CARD — 8-direction wheel (good / medium / avoid) for the day
//  Dishashool (weekday) + Yogini Vasa (Tithi); rules in core/panjika/yatraDisha.ts.
//  Tap a direction to see why. The wheel is fixed, north up; the button opens the
//  full-screen compass (components/compass/FullCompass.tsx), which turns with the phone.
// ============================================================================
import React, { useMemo, useState } from 'react';
import { Check, Compass, X } from 'lucide-react';
import type { Language } from '../../localization/i18n';
import { DISHAS, computeYatraDisha, type DishaVerdict, type YoginiSide } from '../../core/panjika/yatraDisha';
import { openCompass } from '../../core/ui/compass';
import { TwinkleStars } from '../common/TwinkleStars';
import { SevaBadge } from '../layout/SevaIcons';

type Tr = { or: string; hi: string; en: string };

export const VERDICT: Record<DishaVerdict, { fill: string; text: string; label: Tr }> = {
  good: { fill: '#15803d', text: 'text-dj-good', label: { or: 'ଯାଇପାରିବେ', hi: 'जा सकते हैं', en: 'Good to go' } },
  medium: { fill: '#a16207', text: 'text-dj-accent', label: { or: 'ମଧ୍ୟମ', hi: 'मध्यम', en: 'Medium' } },
  avoid: { fill: '#b91c1c', text: 'text-dj-bad', label: { or: 'ଟାଳନ୍ତୁ', hi: 'टालें', en: 'Avoid' } },
};

export const SIDE_LABEL: Record<YoginiSide, Tr> = {
  front: { or: 'ସାମ୍ନାରେ', hi: 'सामने', en: 'in front' },
  'front-right': { or: 'ସାମ୍ନା-ଡାହାଣରେ', hi: 'सामने-दाहिने', en: 'front-right' },
  right: { or: 'ଡାହାଣରେ', hi: 'दाहिने', en: 'on the right' },
  'back-right': { or: 'ପଛ-ଡାହାଣରେ', hi: 'पीछे-दाहिने', en: 'back-right' },
  back: { or: 'ପଛରେ', hi: 'पीछे', en: 'behind' },
  'back-left': { or: 'ପଛ-ବାମରେ', hi: 'पीछे-बाएँ', en: 'back-left' },
  left: { or: 'ବାମରେ', hi: 'बाएँ', en: 'on the left' },
  'front-left': { or: 'ସାମ୍ନା-ବାମରେ', hi: 'सामने-बाएँ', en: 'front-left' },
};

const R_OUT = 96;
const R_IN = 50;
const polar = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)].map((v) => v.toFixed(2)).join(' ');
};
const sectorPath = (i: number) => {
  const a = i * 45 - 21.6;
  const b = i * 45 + 21.6;
  return `M${polar(R_OUT, a)} A${R_OUT} ${R_OUT} 0 0 1 ${polar(R_OUT, b)} L${polar(R_IN, b)} A${R_IN} ${R_IN} 0 0 0 ${polar(R_IN, a)} Z`;
};

interface Props {
  language: Language;
  /** 0 = Sunday */
  weekday: number;
  tithiNumber: number;
  /** "04:48 PM" — when this Tithi (and so the Yogini's direction) changes; already localized. */
  tithiEndLabel?: string;
  remedy?: string;
}

export const YatraDishaCard: React.FC<Props> = ({ language, weekday, tithiNumber, tithiEndLabel, remedy }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const data = useMemo(() => computeYatraDisha(weekday, tithiNumber), [weekday, tithiNumber]);
  const nextYogini = useMemo(() => computeYatraDisha(weekday, (tithiNumber % 30) + 1).yogini, [weekday, tithiNumber]);
  const [picked, setPicked] = useState<number | null>(null);
  const names = (v: DishaVerdict) =>
    data.directions.filter((d) => d.verdict === v).map((d) => DISHAS[d.index].label[language]).join(', ');

  const reason = (i: number) => {
    const d = data.directions[i];
    const parts: string[] = [];
    if (d.isDishashool) parts.push(L('ଦିଗଶୂଳ', 'दिशाशूल', 'Dishashool'));
    parts.push(`${L('ଯୋଗିନୀ', 'योगिनी', 'Yogini')} ${SIDE_LABEL[d.side][language]}`);
    return parts.join(' · ');
  };

  return (
    <section
      id="panjika-yatra-disha"
      style={{ scrollMarginTop: '8.5rem' }}
      data-testid="panjika-yatra-disha-card"
      className="dj-gloss rounded-3xl border border-dj-line bg-dj-surface text-dj-text p-4 sm:p-5"
    >
      <h3 data-card-title="" className="text-base font-semibold flex items-center gap-2">
        <SevaBadge id="disha" />
        {L('ଦିଗଶୂଳ ଓ ଯାତ୍ରା', 'दिशाशूल व यात्रा', 'Dishashool and travel')}
        <TwinkleStars seed={21} />
      </h3>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
        <div className="relative w-[12.5rem] max-w-full aspect-square shrink-0">
          <svg viewBox="0 0 200 200" className="w-full h-full" role="group" aria-label={L('୮ ଦିଗ ଚକ୍ର', '8 दिशाओं का चक्र', 'Wheel of 8 directions')}>
            <g>
              {data.directions.map((d) => {
                const angle = d.index * 45;
                const [x, y] = polar(73, angle).split(' ').map(Number);
                const isShown = picked === d.index;
                return (
                  <g
                    key={d.index}
                    role="button"
                    tabIndex={0}
                    data-testid={`yatra-disha-${d.index}`}
                    data-verdict={d.verdict}
                    aria-label={`${DISHAS[d.index].label[language]}: ${VERDICT[d.verdict].label[language]}`}
                    onClick={() => setPicked(d.index)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPicked(d.index);
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    <path
                      d={sectorPath(d.index)}
                      fill={VERDICT[d.verdict].fill}
                      stroke={isShown ? 'rgb(var(--dj-text))' : 'none'}
                      strokeWidth={isShown ? 3.5 : 0}
                    />
                    <text
                      x={x}
                      y={y}
                      fill="#fff"
                      fontSize="17"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      {DISHAS[d.index].short[language]}
                    </text>
                  </g>
                );
              })}
              {/* Yogini (circle) and Dishashool (!) marks on the rim */}
              {([
                [data.yogini, '●', 10],
                [data.dishashool, '!', -10],
              ] as const).map(([dir, mark, off]) => {
                const [x, y] = polar(91, dir * 45 + off).split(' ').map(Number);
                return (
                  <g key={mark} aria-hidden="true" pointerEvents="none">
                    <circle cx={x} cy={y} r="8" fill="#fff7e6" stroke="#7c2d12" strokeWidth="1.5" />
                    <text x={x} y={y} fill="#7c2d12" fontSize="11" fontWeight="800" textAnchor="middle" dominantBaseline="central">
                      {mark}
                    </text>
                  </g>
                );
              })}
              {/* Compass needle: the red half always points north */}
              <g aria-hidden="true">
                <circle cx="100" cy="100" r="45" fill="rgb(var(--dj-surface-2))" stroke="rgb(var(--dj-line))" strokeWidth="1.5" />
                {Array.from({ length: 24 }, (_, i) => {
                  const [x1, y1] = polar(43, i * 15).split(' ');
                  const [x2, y2] = polar(i % 6 === 0 ? 36 : 39.5, i * 15).split(' ');
                  return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgb(var(--dj-muted))" strokeWidth="1.2" />;
                })}
                <path d="M100 66 L108 100 L92 100 Z" fill="#dc2626" />
                <path d="M100 134 L108 100 L92 100 Z" fill="rgb(var(--dj-muted))" />
                <circle cx="100" cy="100" r="4.5" fill="#fff7e6" stroke="#7c2d12" strokeWidth="1.5" />
              </g>
            </g>
          </svg>
        </div>

        <div className="flex-1 min-w-[10.5rem] space-y-2 text-sm leading-snug">
          <div data-testid="yatra-disha-good">
            <div className="flex items-center gap-1.5 font-semibold text-dj-good"><Check className="w-4 h-4" aria-hidden="true" />{VERDICT.good.label[language]}</div>
            <div className="font-medium">{names('good') || '—'}</div>
          </div>
          <div data-testid="yatra-disha-avoid">
            <div className="flex items-center gap-1.5 font-semibold text-dj-bad"><X className="w-4 h-4" aria-hidden="true" />{VERDICT.avoid.label[language]}</div>
            <div className="font-medium">{names('avoid')}</div>
          </div>
          {names('medium') && (
            <div className="text-dj-muted">
              {VERDICT.medium.label[language]}: {names('medium')}
            </div>
          )}
        </div>
      </div>

      {picked !== null && (
        <div data-testid="yatra-disha-picked" className="mt-3 rounded-2xl bg-dj-surface-2 px-3 py-2.5 text-sm leading-snug" aria-live="polite">
          <span className="font-semibold">
            {DISHAS[picked].label[language]} — <span className={VERDICT[data.directions[picked].verdict].text}>{VERDICT[data.directions[picked].verdict].label[language]}</span>
          </span>
          <div className="text-dj-muted">{reason(picked)}</div>
        </div>
      )}

      <ul className="mt-3 space-y-1.5 text-sm leading-snug">
        <li>
          <span className="font-semibold">! {L('ଦିଗଶୂଳ', 'दिशाशूल', 'Dishashool')}:</span> {DISHAS[data.dishashool].label[language]}{' '}
          <span className="text-dj-muted">({L('ବାର ଅନୁସାରେ', 'वार के अनुसार', 'by weekday')})</span>
          {remedy && (
            <div className="text-dj-muted">
              {L('ଯିବାକୁ ପଡ଼ିଲେ', 'जाना ज़रूरी हो तो', 'If you must go')}: {remedy}
            </div>
          )}
        </li>
        <li data-testid="yatra-yogini-line">
          <span className="font-semibold">● {L('ଯୋଗିନୀ', 'योगिनी', 'Yogini')}:</span> {DISHAS[data.yogini].label[language]}
          {tithiEndLabel && (
            <>
              {' '}
              {L(`${tithiEndLabel} ପର୍ଯ୍ୟନ୍ତ`, `${tithiEndLabel} तक`, `until ${tithiEndLabel}`)},{' '}
              {L('ତା’ପରେ', 'फिर', 'then')} {DISHAS[nextYogini].label[language]}
            </>
          )}
          <div className="text-dj-muted">
            {L(
              'ଯୋଗିନୀ ବାମ ବା ପଛରେ ଥିଲେ ଶୁଭ; ସାମ୍ନା ବା ଡାହାଣରେ ଥିଲେ ଟାଳନ୍ତି। କିଛି ପରମ୍ପରାରେ ନିୟମ ଭିନ୍ନ।',
              'योगिनी बाएँ या पीछे हो तो शुभ; सामने या दाहिने हो तो टालते हैं। कुछ परंपराओं में नियम अलग है।',
              'Yogini on the left or behind is good; in front or on the right is avoided. Some traditions differ.'
            )}
          </div>
        </li>
      </ul>

      <button
        type="button"
        data-testid="yatra-compass-btn"
        onClick={openCompass}
        className="mt-3 w-full min-h-[2.75rem] inline-flex items-center justify-center gap-2 rounded-2xl border border-dj-line px-3 text-sm font-semibold text-dj-accent hover:bg-dj-surface-2 cursor-pointer active:scale-[0.99]"
      >
        <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
        {L('ବଡ଼ କମ୍ପାସ୍ ଖୋଲନ୍ତୁ', 'बड़ा कंपास खोलें', 'Open the full compass')}
      </button>
    </section>
  );
};
