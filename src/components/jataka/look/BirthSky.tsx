// "Janm ka Aakash": the sky at the minute and place of birth. The colours follow the height of the Sun at
// that minute; the wheel is cut by the horizon at the Lagna; the shrine of the birth state stands on it.
// Stars, clouds and grass are only there for beauty.
import React from 'react';
import type { BirthChartData } from '../../../types/jataka';
import { skyBodiesAt } from '../../../core/astronomy/skyNow';
import { moonElongation } from '../../../core/jataka/kundaliLook';
import { drawLandmark, LANDMARK_BASE } from '../../home/sky/landmarks';
import { skyMood, type SkyMood } from '../../home/sky/skyPaint';
import { STATE_LOOKS } from '../../home/sky/stateLooks';
import { seededRandom } from '../../../core/ui/starfield';
import { KundaliWheel, bodiesOf } from './KundaliWheel';
import { say, type Lang } from './lookWords';

const SUNRISE = 360;
const SUNSET = 1080;

/** Light of the sky at the birth. The day is drawn as if it had 12 hours: only the colours come from it. */
export function birthMood(chart: Pick<BirthChartData, 'dateTime' | 'latitude' | 'longitude'>): SkyMood {
  const sun = skyBodiesAt(new Date(chart.dateTime), chart.latitude, chart.longitude).sun;
  let now: number;
  if (sun.altitude > -0.8 && sun.path >= 0 && sun.path <= 1) now = SUNRISE + sun.path * (SUNSET - SUNRISE);
  // About 4.3 minutes for each degree below the horizon
  else if (sun.path > 0.5) now = SUNSET + Math.min(300, Math.max(0, -sun.altitude) * 4.3);
  else now = SUNRISE - Math.min(300, Math.max(0, -sun.altitude) * 4.3);
  return skyMood({ now, sunrise: SUNRISE, sunset: SUNSET });
}

/** The shrine of a state as a picture for an <image>; drawings of the app are painted once. */
const drawn = new Map<string, string>();
export function shrineOf(stateEn: string | undefined): { href: string; ratio: number } | null {
  const look = stateEn ? STATE_LOOKS[stateEn] : undefined;
  if (!look) return null;
  if ('picture' in look.art) return { href: look.art.picture, ratio: 1.15 };
  if (typeof document === 'undefined') return null;
  const id = look.art.drawing;
  if (!drawn.has(id)) {
    const canvas = document.createElement('canvas');
    canvas.width = 408;
    canvas.height = 300;
    const c = canvas.getContext('2d');
    if (!c || !LANDMARK_BASE[id]) return null;
    drawLandmark(c, id, 204, 300, 286);
    drawn.set(id, canvas.toDataURL('image/png'));
  }
  return { href: drawn.get(id)!, ratio: 1.36 };
}

const CX = 195;
const CY = 184;
const R = 128;

export const BirthSky: React.FC<{ chart: BirthChartData; language: Lang; stateEn?: string }> = ({ chart, language, stateEn }) => {
  const id = `dj-bsky-${React.useId().replace(/[^a-zA-Z0-9]/g, '_')}`;
  const mood = React.useMemo(() => birthMood(chart), [chart]);
  const bodies = React.useMemo(() => bodiesOf(chart.planets, language), [chart, language]);
  const shrine = React.useMemo(() => shrineOf(stateEn), [stateEn]);
  const stars = React.useMemo(() => {
    const rnd = seededRandom(19);
    return Array.from({ length: 210 }, (_, i) => ({
      x: rnd() * 1000 - 305,
      y: i < 90 ? CY - 330 + rnd() * 300 : CY + 10 + rnd() * 330,
      r: 0.35 + rnd() * 1.05,
      a: 0.25 + rnd() * 0.7,
      up: i < 90,
    }));
  }, []);
  const [top, middle, low] = mood.colours;
  const h = 104;
  const w = shrine ? h * shrine.ratio : 0;
  return (
    <svg
      data-testid="birth-sky"
      data-sky={mood.night ? 'night' : mood.glow > 0.3 ? 'glow' : 'day'}
      viewBox="0 6 390 346"
      className="mx-auto block h-auto w-full max-w-[34rem]"
      style={{ overflow: 'visible' }}
      role="img"
      aria-label={say(language, 'ଜନ୍ମ ସମୟର ଆକାଶ: ରାଶି ଚକ୍ର ଓ ନଅ ଗ୍ରହ', 'जन्म के क्षण का आकाश: राशि चक्र और नौ ग्रह', 'The sky at birth: the zodiac and the nine grahas')}
    >
      <defs>
        <linearGradient id={`${id}-up`} gradientUnits="userSpaceOnUse" x1="0" y1={CY - 330} x2="0" y2={CY}>
          <stop offset="0" stopColor={top} />
          <stop offset=".3" stopColor={top} />
          <stop offset=".75" stopColor={middle} />
          <stop offset="1" stopColor={low} />
        </linearGradient>
        <linearGradient id={`${id}-down`} gradientUnits="userSpaceOnUse" x1="0" y1={CY} x2="0" y2={CY + 260}>
          <stop offset="0" stopColor="#2b2350" />
          <stop offset=".5" stopColor="#141236" />
          <stop offset="1" stopColor="#0a0a22" />
        </linearGradient>
        <radialGradient id={`${id}-warm`}>
          <stop offset="0" stopColor={mood.night ? '#8fa2ff' : '#ffe9a8'} stopOpacity={mood.night ? 0.2 : 0.5} />
          <stop offset="1" stopColor={mood.night ? '#8fa2ff' : '#ffe9a8'} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={-1200} y={CY - 700} width={2800} height={701} fill={`url(#${id}-up)`} />
      <circle cx={CX} cy={CY} r={220} fill={`url(#${id}-warm)`} />
      <rect x={-1200} y={CY} width={2800} height={900} fill={`url(#${id}-down)`} />
      {stars.map((s, i) => {
        const a = s.up ? s.a * (mood.night ? 1 : mood.day < 0.25 ? 0.3 : 0) : s.a;
        return a > 0.05 ? <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={a.toFixed(2)} /> : null;
      })}
      {!mood.night &&
        [[52, CY - 60, 1], [334, CY - 92, 0.8], [252, CY - 156, 0.6]].map(([x, y, k]) => (
          <g key={x} fill={mood.tone('#787dbe', '#ffd2b8', '#ffffff')} opacity={0.42} transform={`translate(${x} ${y}) scale(${k})`}>
            <ellipse rx="46" ry="8" />
            <ellipse cx="-12" cy="-7" rx="20" ry="10" />
            <ellipse cx="14" cy="-9" rx="24" ry="13" />
          </g>
        ))}
      {shrine && <image href={shrine.href} x={CX - w / 2} y={CY + 3 - h} width={w} height={h} preserveAspectRatio="xMidYMax meet" opacity={mood.night ? 0.82 : 1} />}
      <path d={`M-1200 ${CY}H-80q70 -7 140 -2t130 0 140 -1t120 2H1600v9H-1200z`} fill={mood.tone('#17223f', '#4a3047', '#3c6a3a')} />
      <path d={`M-1200 ${CY + 2}H1600`} stroke="#ffe2a0" strokeWidth={1.6} />
      <KundaliWheel
        language={language}
        ascendant={chart.ascendantDegree}
        litSign={chart.ascendantSignIndex}
        look="aakash"
        cx={CX}
        cy={CY}
        r={R}
        bodies={bodies}
        moonPhase={moonElongation(chart)}
        keepFree={shrine ? [{ x0: CX - 30, x1: CX + 30, y0: CY - 92, y1: CY }] : undefined}
      />
      <g fontSize={11} fontWeight={700} fill="#ffe9b8" stroke="#141236" strokeWidth={2.5} style={{ paintOrder: 'stroke' }}>
        <text x={6} y={CY + 16}>{say(language, 'ପୂର୍ବ', 'पूर्व', 'East')}</text>
        <text x={6} y={CY + 30}>{say(language, 'ଲଗ୍ନ', 'लग्न', 'Lagna')}</text>
        <text x={384} y={CY + 16} textAnchor="end">{say(language, 'ପଶ୍ଚିମ', 'पश्चिम', 'West')}</text>
      </g>
    </svg>
  );
};
