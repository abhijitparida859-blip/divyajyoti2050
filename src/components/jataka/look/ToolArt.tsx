// The picture at the top of every Kundali tool. Each one is drawn from the chart: a place, a length or a
// lit star always stands for a number of this Kundali. No readings here.
import React from 'react';
import { useI18n } from '../../../localization/i18n';
import type { BirthChartData, PlanetName, ZodiacSign } from '../../../types/jataka';
import { moonElongationAt } from '../../../core/astronomy/skyNow';
import { buildMaitriTable } from '../../../core/jataka/grahaMaitri';
import { BAL_GRAHAS, GRAHA_COLOUR, MANDAL_GRAHAS, moonElongation } from '../../../core/jataka/kundaliLook';
import type { KundaliToolId } from '../JatakaPhoneHome';
import type { ToolLockId } from '../../../core/commerce/toolLocks';
import { useToolOpen } from '../../commerce/ToolLock';
import { GoldGradient, Petals, Pillar, useGoldId } from './GoldArt';
import { GrahaGem, GrahaGlobe, moonShadow } from './GrahaArt';
import { DASHA_TREE_H, DashaTree, Flower, PAINT, PaintedColumn, PaintedGlobe } from './PaintArt';
import { KundaliWheel, bodiesOf, type WheelBody, type WheelStyle } from './KundaliWheel';
import { GRAHA_NAME, SIGN_NAME, lang3, monthName, say, yearOf, type Lang } from './lookWords';

const SIGNS: readonly ZodiacSign[] = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const signNo = (s: ZodiacSign): number => Math.max(0, SIGNS.indexOf(s));
/** Lords of the 27 nakshatras in order, from Ashwini. */
const STAR_LORDS: readonly PlanetName[] = ['Ketu', 'Shukra', 'Surya', 'Chandra', 'Mangala', 'Rahu', 'Guru', 'Shani', 'Budha'];

interface Scene {
  chart: BirthChartData;
  l: Lang;
  look: WheelStyle;
  num: (n: number | string) => string;
  now: number;
}

/** Colours that change with the look (set in index.css for the gem and the painted look). */
const GOLD = 'var(--ta-gold, #ffdf97)';
const SOFT = 'var(--ta-soft, #c9cdf2)';
const PANEL = 'var(--ta-panel, #141a4d)';
const EDGE = 'var(--ta-edge, #0b0f30)';
const INK = 'var(--ta-ink, #fff)';
/** Unlit part of a small Moon. */
const DARK = 'var(--ta-dark, var(--ta-panel, #141a4d))';
const FRIEND = 'var(--ta-friend, #ffd257)';
const ENEMY = 'var(--ta-enemy, #ff6b7c)';

const bare = (text: string): string => text.split(' (')[0].split(' / ')[0].trim();

/** White words with a dark edge, so they read on every part of the sky (ink with a paper edge in the painted look). */
const T: React.FC<{ x: number; y: number; size?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number; turn?: number; children: React.ReactNode }> = ({
  x, y, size = 13, fill = INK, anchor = 'middle', weight = 700, turn, children,
}) => (
  <text
    x={x}
    y={y}
    fontSize={size}
    fontWeight={weight}
    fill={fill}
    textAnchor={anchor}
    stroke={EDGE}
    strokeOpacity={0.75}
    strokeWidth={2.4}
    style={{ paintOrder: 'stroke' }}
    transform={turn ? `rotate(${turn} ${x} ${y})` : undefined}
  >
    {children}
  </text>
);

const Mark: React.FC<{ look: WheelStyle; planet: PlanetName; x: number; y: number; r: number; phase?: number; glow?: boolean }> = ({ look, planet, x, y, r, phase, glow }) =>
  look === 'ratna' ? (
    <g>
      <GrahaGem planet={planet} x={x} y={y} r={r} />
      {/* a large pearl also shows the phase of the Moon */}
      {planet === 'Chandra' && phase !== undefined && r > 24 && <path d={moonShadow(x, y, r + 0.3, phase)} fill="#2a0615" opacity={0.72} />}
    </g>
  ) : look === 'patrika' ? (
    <PaintedGlobe planet={planet} x={x} y={y} r={planet === 'Shani' ? r * 1.2 : r} phase={phase} />
  ) : (
    <GrahaGlobe planet={planet} x={x} y={y} r={r} phase={phase} glow={glow} />
  );

const Frame: React.FC<{ h: number; label: string; children: React.ReactNode }> = ({ h, label, children }) => (
  <svg viewBox={`0 0 390 ${h}`} className="mx-auto block h-auto w-full max-w-[34rem]" style={{ overflow: 'visible' }} role="img" aria-label={label}>
    {children}
  </svg>
);


interface Column {
  key: string;
  planet?: PlanetName;
  name: string;
  value: number;
  text: string;
  colour: string;
  turned?: boolean;
}

/** Glowing columns (gold pillars in the gem look, blocks with diamonds in the painted one); a dashed line shows the amount that is needed (or the average). */
const Columns: React.FC<{ s: Scene; items: readonly Column[]; max: number; line?: number; lineText?: string; h?: number; id: string }> = ({ s, items, max, line, lineText, h = 330, id }) => {
  const gold = useGoldId();
  const shaft = useGoldId();
  const turned = items.some((i) => i.turned);
  const foot = h - (turned ? 58 : 34);
  const top = lineText ? 78 : 62;
  const step = 366 / items.length;
  const w = Math.min(28, step * 0.62);
  const y = (v: number) => foot - (Math.max(0, v) / max) * (foot - top);
  return (
    <>
      {s.look === 'ratna' && <GoldGradient id={gold} />}
      {s.look === 'ratna' && <GoldGradient id={shaft} across />}
      {items.map((it, i) => {
        const x = 12 + step * (i + 0.5);
        const yy = Math.min(foot - 4, y(it.value));
        if (s.look === 'ratna') {
          return (
            <g key={it.key}>
              <Pillar x={x} top={yy} foot={foot} w={w} shaft={`url(#${shaft})`} gold={`url(#${gold})`} />
              {/* without a gem on top the colour of the column is a stone in the pillar */}
              {!it.planet && foot - yy > 34 && <circle cx={x} cy={yy + 21} r={w * 0.3} fill={it.colour} stroke="#5a340c" strokeWidth={1.2} />}
            </g>
          );
        }
        if (s.look === 'patrika') return <PaintedColumn key={it.key} x={x} top={yy} foot={foot} w={w} colour={it.colour} />;
        return (
          <g key={it.key}>
            <linearGradient id={`${id}-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={it.colour} />
              <stop offset="1" stopColor={it.colour} stopOpacity=".18" />
            </linearGradient>
            <rect x={x - w / 2} y={yy} width={w} height={foot - yy} fill={`url(#${id}-${i})`} />
            <ellipse cx={x} cy={yy} rx={w / 2} ry={w * 0.19} fill={it.colour} />
            <ellipse cx={x} cy={yy} rx={w / 2} ry={w * 0.19} fill="#fff" opacity={0.38} />
          </g>
        );
      })}
      {line !== undefined && <path d={`M10 ${y(line)}H380`} stroke={GOLD} strokeWidth={1.4} strokeDasharray="6 5" />}
      {lineText && <T x={380} y={20} size={12} fill={GOLD} anchor="end">{lineText}</T>}
      {items.map((it, i) => {
        const x = 12 + step * (i + 0.5);
        const yy = Math.min(foot - 4, y(it.value));
        let ty = it.planet ? yy - 37 : yy - 8;
        // never struck through by the dashed line
        if (line !== undefined && ty > y(line) - 5 && ty - 11 < y(line) + 3) ty = y(line) - 6;
        return (
          <g key={it.key}>
            {it.planet && <Mark look={s.look} planet={it.planet} x={x} y={yy - 18} r={items.length > 7 ? 11.5 : 13.5} glow={false} />}
            <T x={x} y={ty} size={items.length > 9 ? 12 : 13}>{it.text}</T>
            {it.turned ? (
              <T x={x + 5} y={foot + 16} size={12} anchor="end" turn={-48}>{it.name}</T>
            ) : (
              <T x={x} y={foot + 21} size={s.l === 'en' ? (items.length > 7 ? 11 : 12) : 13}>{it.name}</T>
            )}
          </g>
        );
      })}
    </>
  );
};

// ── one picture per tool ─────────────────────────────────────────────────────────────────────────

const BirthMoon: React.FC<Scene> = ({ chart, l, look, num }) => {
  const e = moonElongation(chart);
  const tithi = Math.floor(e / 12);
  const R = 116;
  return (
    <Frame h={296} label={say(l, 'ଜନ୍ମ ସମୟର ଚନ୍ଦ୍ର', 'जन्म के समय का चंद्र', 'The Moon at birth')}>
      {Array.from({ length: 30 }, (_, i) => {
        // new moon at the bottom, full moon on top, growing on the left as in the sky's month
        const a = ((90 + i * 12 + 6) * Math.PI) / 180;
        const x = 195 + R * Math.cos(a);
        const y = 140 + R * Math.sin(a);
        const on = i === tithi;
        return (
          <g key={i} opacity={on ? 1 : 0.75}>
            {on && <circle cx={x} cy={y} r={14} fill={GOLD} opacity={0.35} />}
            {on && <circle cx={x} cy={y} r={11.5} fill="none" stroke={GOLD} strokeWidth={2} />}
            <circle cx={x} cy={y} r={on ? 8.5 : 6.5} fill="#fff3c9" />
            <path d={moonShadow(x, y, on ? 8.8 : 6.8, i * 12 + 6)} fill={DARK} />
          </g>
        );
      })}
      <circle cx={195} cy={140} r={84} fill="#cfd6ff" opacity={0.08} />
      <Mark look={look} planet="Chandra" x={195} y={140} r={62} phase={e} />
      <T x={195} y={286} size={14}>
        {bare(chart.janmaPanchanga.tithi.value[l])} • {say(l, `ଚନ୍ଦ୍ର ${num(Math.round(((1 - Math.cos((e * Math.PI) / 180)) / 2) * 100))}% ଆଲୋକିତ`, `चंद्र ${num(Math.round(((1 - Math.cos((e * Math.PI) / 180)) / 2) * 100))}% प्रकाशित`, `Moon ${num(Math.round(((1 - Math.cos((e * Math.PI) / 180)) / 2) * 100))}% lit`)}
      </T>
    </Frame>
  );
};

const Avakhada: React.FC<Scene> = ({ chart, l, look }) => {
  const a = chart.avakhada;
  const items: Array<[string, string]> = [
    [say(l, 'ବର୍ଣ୍ଣ', 'वर्ण', 'Varna'), a.varna[l]],
    [say(l, 'ବଶ୍ୟ', 'वश्य', 'Vashya'), a.vashya[l]],
    [say(l, 'ଯୋନି', 'योनि', 'Yoni'), a.yoni[l]],
    [say(l, 'ଗଣ', 'गण', 'Gana'), a.gana[l]],
    [say(l, 'ନାଡ଼ୀ', 'नाड़ी', 'Nadi'), a.nadi[l]],
    [say(l, 'ତତ୍ତ୍ୱ', 'तत्त्व', 'Tattva'), a.tatwa[l]],
  ];
  const spots = [[70, 48], [195, 30], [320, 48], [70, 214], [195, 238], [320, 214]];
  return (
    <Frame h={274} label={say(l, 'ଜନ୍ମ ଚନ୍ଦ୍ରରୁ ଅବକହଡ଼ା', 'जन्म चंद्र से अवकहड़ा', 'Avakhada from the birth Moon')}>
      {spots.map(([x, y], i) => (
        <path key={i} d={`M195 132L${x} ${y}`} stroke={GOLD} strokeOpacity={0.35} strokeDasharray="2 5" strokeWidth={1.5} />
      ))}
      <Mark look={look} planet="Chandra" x={195} y={132} r={36} phase={moonElongation(chart)} />
      {items.map(([k, v], i) => (
        <g key={k}>
          <rect x={spots[i][0] - 57} y={spots[i][1] - 24} width={114} height={48} rx={16} fill={PANEL} stroke={GOLD} strokeOpacity={0.55} />
          <T x={spots[i][0]} y={spots[i][1] - 6} size={12} fill={SOFT} weight={600}>{k}</T>
          <T x={spots[i][0]} y={spots[i][1] + 13} size={bare(v).length > 14 ? 11.5 : 14}>{bare(v)}</T>
        </g>
      ))}
    </Frame>
  );
};

const WHEEL = { cx: 195, cy: 172, r: 128 };
/** The gem wheel leaves room for its petals. */
const JEWEL = { cx: 195, cy: 181, r: 122 };
const wheelOf = (look: WheelStyle) => (look === 'aakash' ? WHEEL : JEWEL);
/** The painted wheel lies on a paper disc with a ring of flowers. */
const FlowerRim: React.FC = () => (
  <g>
    {Array.from({ length: 24 }, (_, i) => {
      const a = (i * Math.PI) / 12;
      return <Flower key={i} x={JEWEL.cx + (JEWEL.r + 48) * Math.cos(a)} y={JEWEL.cy + (JEWEL.r + 48) * Math.sin(a)} r={i % 2 ? 6 : 8.4} petal={i % 2 ? PAINT.green : PAINT.red} />;
    })}
    <circle cx={JEWEL.cx} cy={JEWEL.cy} r={JEWEL.r + 39} fill={PAINT.paper} stroke={PAINT.red} strokeWidth={2.4} />
  </g>
);
const JewelRim: React.FC = () => {
  const gold = useGoldId();
  return (
    <g>
      <GoldGradient id={gold} />
      <Petals cx={JEWEL.cx} cy={JEWEL.cy} r={JEWEL.r + 41} count={32} length={15} fill={`url(#${gold})`} />
      <circle cx={JEWEL.cx} cy={JEWEL.cy} r={JEWEL.r + 39} fill="#33081b" stroke={`url(#${gold})`} strokeWidth={3.4} />
    </g>
  );
};
const Wheel: React.FC<{ s: Scene; bodies: readonly WheelBody[]; label: string; phase?: number; hub?: React.ReactNode; hubRadius?: number; note?: string; size?: number }> = ({ s, bodies, label, phase, hub, hubRadius, note, size }) => (
  <Frame h={(note ? 366 : 346) + (s.look === 'aakash' ? 0 : 16)} label={label}>
    {s.look === 'ratna' && <JewelRim />}
    {s.look === 'patrika' && <FlowerRim />}
    <KundaliWheel
      language={s.l}
      look={s.look}
      ascendant={s.chart.ascendantDegree}
      litSign={s.chart.ascendantSignIndex}
      {...wheelOf(s.look)}
      bodies={bodies}
      moonPhase={phase}
      hub={hub}
      hubRadius={hubRadius}
      size={size}
    />
    <path d={`M${s.look === 'aakash' ? 20 : 37} ${wheelOf(s.look).cy}l9 -5.5v11z`} fill={s.look === 'aakash' ? GOLD : '#fff6d6'} stroke={s.look === 'patrika' ? PAINT.ink : undefined} />
    {note && <T x={195} y={s.look === 'aakash' ? 358 : 375} size={12.5} fill={SOFT} weight={600}>{note}</T>}
  </Frame>
);

const SpecialLagnas: React.FC<Scene> = (s) => {
  const { chart, l } = s;
  const bodies = React.useMemo<WheelBody[]>(() => {
    const d = chart.specialLagnas;
    const lon = (x: { sign: ZodiacSign; degreeInSign: number }) => signNo(x.sign) * 30 + x.degreeInSign;
    return [
      { id: 'lagna', longitude: chart.ascendantDegree, label: say(l, 'ଲଗ୍ନ', 'लग्न', 'Lagna'), colour: '#ffd257' },
      { id: 'sri', longitude: lon(d.sriLagna), label: say(l, 'ଶ୍ରୀ', 'श्री', 'Sri'), colour: '#ff9ad0' },
      { id: 'indu', longitude: lon(d.induLagna), label: say(l, 'ଇନ୍ଦୁ', 'इंदु', 'Indu'), colour: '#cfe6ff' },
      { id: 'hora', longitude: lon(d.horaLagna), label: say(l, 'ହୋରା', 'होरा', 'Hora'), colour: '#ffb35c' },
      { id: 'ghati', longitude: lon(d.ghatiLagna), label: say(l, 'ଘଟୀ', 'घटी', 'Ghati'), colour: '#7fe3c3' },
      { id: 'prana', longitude: lon(d.pranapadaLagna), label: say(l, 'ପ୍ରାଣପଦ', 'प्राणपद', 'Prana'), colour: '#b8a4ff' },
      { id: 'mandi', longitude: lon(d.mandi), label: say(l, 'ମାନ୍ଦି', 'मांदी', 'Mandi'), colour: '#8f9bb8' },
      { id: 'gulika', longitude: lon(d.gulika), label: say(l, 'ଗୁଳିକ', 'गुलिक', 'Gulika'), colour: '#8f9bb8' },
    ];
  }, [chart, l]);
  return <Wheel s={s} bodies={bodies} size={9} label={say(l, 'ବିଶେଷ ଲଗ୍ନ ଚକ୍ର', 'विशेष लग्न चक्र', 'Wheel of the special Lagnas')} note={say(l, 'ବିଶେଷ ଲଗ୍ନଗୁଡ଼ିକର ସ୍ଥାନ', 'विशेष लग्नों के स्थान', 'Where the special Lagnas stand')} />;
};

const Tree: React.FC<Scene> = ({ chart, l }) => {
  const at = chart.planets.Chandra.nakshatraIndex - 1;
  const tree = chart.nakshatraSacred.sacredTree;
  const name = bare(tree.localizedName?.[l] ?? (l === 'or' ? tree.odiaName : tree.englishName));
  return (
    <Frame h={286} label={say(l, 'ଜନ୍ମ ନକ୍ଷତ୍ରର ବୃକ୍ଷ', 'जन्म नक्षत्र का वृक्ष', 'Tree of the birth nakshatra')}>
      {Array.from({ length: 27 }, (_, i) => {
        const a = ((i * (360 / 27) - 90) * Math.PI) / 180;
        const x = 195 + 118 * Math.cos(a);
        const y = 132 + 118 * Math.sin(a);
        const on = i === at;
        const r = on ? 11 : 4.5;
        return (
          <g key={i}>
            {on && <circle cx={x} cy={y} r={18} fill={GOLD} opacity={0.3} />}
            <path d={`M${x} ${y - r}l${r * 0.28} ${r * 0.72} ${r * 0.72} ${r * 0.28} ${-r * 0.72} ${r * 0.28} ${-r * 0.28} ${r * 0.72} ${-r * 0.28} ${-r * 0.72} ${-r * 0.72} ${-r * 0.28} ${r * 0.72} ${-r * 0.28}z`} fill={on ? '#ffe9a8' : 'var(--ta-star, #d5d9ff)'} />
          </g>
        );
      })}
      <ellipse cx={195} cy={206} rx={76} ry={11} fill="#2f6b3c" />
      <path d="M187 206C190 176 184 160 176 146M203 206C201 178 207 162 216 148M195 206V136" stroke="#6b4426" strokeWidth={11} strokeLinecap="round" fill="none" />
      {[[156, 128, 30, '#2f7d43'], [234, 128, 30, '#2c7440'], [178, 98, 32, '#3b9150'], [214, 98, 32, '#378a4b'], [196, 122, 36, '#46a45c'], [196, 78, 24, '#57b96c']].map(([x, y, r, c]) => (
        <circle key={`${x}-${y}`} cx={x as number} cy={y as number} r={r as number} fill={c as string} />
      ))}
      {[[164, 116], [186, 84], [212, 92], [230, 122], [200, 112], [178, 134], [214, 136]].map(([x, y]) => (
        <circle key={`f${x}`} cx={x} cy={y} r={2.6} fill="#ffe08a" />
      ))}
      <T x={195} y={280} size={14.5}>{bare(chart.nakshatraSacred.nakshatraName[l])} • {name}</T>
    </Frame>
  );
};

const Planets: React.FC<Scene> = ({ chart, l, look, num }) => (
  <Frame h={318} label={say(l, 'ନଅ ଗ୍ରହ ଓ ସେମାନଙ୍କ ରାଶି', 'नौ ग्रह और उनकी राशि', 'The nine grahas and their signs')}>
    {MANDAL_GRAHAS.map((p, i) => {
      const x = 70 + (i % 3) * 125;
      const y = 34 + Math.floor(i / 3) * 106;
      const pos = chart.planets[p];
      return (
        <g key={p}>
          <Mark look={look} planet={p} x={x} y={y} r={p === 'Shani' ? 17 : 21} phase={p === 'Chandra' ? moonElongation(chart) : undefined} glow={false} />
          <T x={x} y={y + 42} size={14}>{GRAHA_NAME[l][p]}{pos.isRetrograde && p !== 'Rahu' && p !== 'Ketu' ? ` ${say(l, '(ବକ୍ରୀ)', '(वक्री)', '(R)')}` : ''}</T>
          <T x={x} y={y + 59} size={12} fill={GOLD} weight={600}>{SIGN_NAME[l][pos.signIndex]} {num(pos.deg)}°{num(String(pos.min).padStart(2, '0'))}′</T>
        </g>
      );
    })}
  </Frame>
);

const Ages: React.FC<Scene> = ({ chart, l, look }) => {
  const stages = ['Bala', 'Kumara', 'Yuva', 'Vriddha', 'Mrita'] as const;
  const names = say(l, 'ବାଲ|କୁମାର|ଯୁବା|ବୃଦ୍ଧ|ମୃତ', 'बाल|कुमार|युवा|वृद्ध|मृत', 'Bala|Kumara|Yuva|Vriddha|Mrita').split('|');
  const groups = stages.map((st) => MANDAL_GRAHAS.filter((p) => chart.planetaryAvasthas.avasthas[p]?.baladiAvastha === st));
  const most = Math.max(3, ...groups.map((g) => g.length));
  const step = most > 5 ? 30 : 46;
  const foot = 34 + most * step;
  return (
    <Frame h={foot + 44} label={say(l, 'ବାଲାଦି ଅବସ୍ଥା', 'बालादि अवस्था', 'Baladi states')}>
      {groups.map((g, i) => {
        const x = 43 + i * 76;
        return (
          <g key={stages[i]}>
            <rect x={x - 34} y={8} width={68} height={foot} rx={18} fill={i === 2 ? GOLD : INK} fillOpacity={i === 2 ? 0.2 : 0.07} stroke={i === 2 ? GOLD : INK} strokeOpacity={i === 2 ? 0.7 : 0.18} />
            {g.map((p, k) => {
              const y = foot - 14 - k * step;
              return step === 46 ? (
                <g key={p}>
                  <Mark look={look} planet={p} x={x} y={y - 14} r={p === 'Shani' ? 10 : 12.5} glow={false} />
                  <T x={x} y={y + 12} size={11.5}>{GRAHA_NAME[l][p]}</T>
                </g>
              ) : (
                <Mark key={p} look={look} planet={p} x={x} y={y} r={11} glow={false} />
              );
            })}
            <T x={x} y={foot + 30} size={13} fill={i === 2 ? GOLD : INK}>{names[i]}</T>
          </g>
        );
      })}
    </Frame>
  );
};

const Chalit: React.FC<Scene> = (s) => {
  const { chart, l, num } = s;
  const shifted = chart.bhavaChalit.shiftedPlanets.map((p) => p.planet);
  const bodies = React.useMemo(
    () => bodiesOf(chart.planets, l).map((b) => (shifted.includes(b.planet as PlanetName) ? { ...b, label: `${b.label} ★` } : b)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chart, l]
  );
  const C = wheelOf(s.look);
  const at = (lon: number, r: number): [number, number] => {
    const a = ((180 + lon - chart.ascendantDegree) * Math.PI) / 180;
    return [C.cx + r * Math.cos(a), C.cy - r * Math.sin(a)];
  };
  const hub = (
    <g>
      {chart.bhavaChalit.cusps.map((c) => {
        const [x1, y1] = at(c.bhavaArambha, 45);
        const [x2, y2] = at(c.bhavaArambha, C.r + 12);
        const [tx, ty] = at(c.bhavaMadhya, 34);
        return (
          <g key={c.houseNumber}>
            <path d={`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`} stroke={GOLD} strokeOpacity={0.5} strokeDasharray="3 4" />
            <text x={tx} y={ty + 4} fontSize={11} fontWeight={700} fill={GOLD} textAnchor="middle">{num(c.houseNumber)}</text>
          </g>
        );
      })}
      <circle cx={C.cx} cy={C.cy} r={45} fill="none" stroke={GOLD} strokeOpacity={0.6} />
    </g>
  );
  return (
    <Wheel
      s={s}
      bodies={bodies}
      hub={hub}
      hubRadius={46}
      size={10}
      phase={moonElongation(chart)}
      label={say(l, 'ଭାବ ଚଳିତ ଚକ୍ର', 'भाव चलित चक्र', 'Bhava Chalit wheel')}
      note={
        shifted.length
          ? say(l, '★ = ଚଳିତରେ ଅନ୍ୟ ଭାବକୁ ଗଲା', '★ = चलित में दूसरे भाव में गया', '★ = moved to another house in Chalit')
          : say(l, 'ଚଳିତରେ କୌଣସି ଗ୍ରହ ଭାବ ବଦଳାଇ ନାହିଁ', 'चलित में किसी ग्रह ने भाव नहीं बदला', 'No graha changes its house in Chalit')
      }
    />
  );
};

const Kp: React.FC<Scene> = (s) => {
  const { chart, l } = s;
  const C = wheelOf(s.look);
  const bodies = React.useMemo(() => bodiesOf(chart.planets, l), [chart, l]);
  const hub = (
    <g>
      {Array.from({ length: 27 }, (_, i) => {
        const w = 360 / 27;
        const p = (lon: number, r: number) => {
          const a = ((180 + lon - chart.ascendantDegree) * Math.PI) / 180;
          return `${(C.cx + r * Math.cos(a)).toFixed(2)} ${(C.cy - r * Math.sin(a)).toFixed(2)}`;
        };
        return <path key={i} d={`M${p(i * w, 40)}A40 40 0 0 0 ${p(i * w + w, 40)}L${p(i * w + w, 24)}A24 24 0 0 1 ${p(i * w, 24)}z`} fill={GRAHA_COLOUR[STAR_LORDS[i % 9]]} stroke={EDGE} strokeWidth={0.8} />;
      })}
      <text x={C.cx} y={C.cy + 5} fontSize={14} fontWeight={800} fill={INK} textAnchor="middle">KP</text>
    </g>
  );
  return (
    <Wheel
      s={s}
      bodies={bodies}
      hub={hub}
      hubRadius={42}
      size={10}
      phase={moonElongation(chart)}
      label={say(l, 'KP ଚକ୍ର', 'KP चक्र', 'KP wheel')}
      note={say(l, 'ମଝି ଚକ୍ର: ୨୭ ନକ୍ଷତ୍ର, ସ୍ୱାମୀଙ୍କ ରଙ୍ଗରେ', 'बीच का घेरा: २७ नक्षत्र, स्वामी के रंग में', 'Inner ring: 27 nakshatras in the colour of their lord')}
    />
  );
};

const KARAKA: Record<string, [string, string, string]> = {
  AK: ['ଆତ୍ମ', 'आत्म', 'Atma'], AmK: ['ଅମାତ୍ୟ', 'अमात्य', 'Amatya'], BK: ['ଭ୍ରାତୃ', 'भ्रातृ', 'Bhratri'], MK: ['ମାତୃ', 'मातृ', 'Matri'],
  PK: ['ପୁତ୍ର', 'पुत्र', 'Putra'], GK: ['ଜ୍ଞାତି', 'ज्ञाति', 'Gnati'], DK: ['ଦାରା', 'दारा', 'Dara'],
};
const Jaimini: React.FC<Scene> = (s) => {
  const items = s.chart.jaimini.charaKarakas.map<Column>((k) => ({
    key: k.karaka,
    planet: k.planet,
    name: say(s.l, ...KARAKA[k.karaka]),
    value: k.degreeInSign,
    text: `${s.num(Math.floor(k.degreeInSign))}°`,
    colour: GRAHA_COLOUR[k.planet],
  }));
  return (
    <Frame h={286} label={say(s.l, 'ସାତ ଚର କାରକ', 'सात चर कारक', 'The seven Chara Karakas')}>
      <Columns s={s} id="dj-ta-jai" items={items} max={30} h={286} lineText={say(s.l, 'ରାଶିରେ ଅଂଶ (୩୦ ମଧ୍ୟରୁ)', 'राशि में अंश (३० में से)', 'Degrees in the sign (of 30)')} />
    </Frame>
  );
};

const Shadbala: React.FC<Scene> = (s) => {
  const v = (p: PlanetName) => s.chart.shadbala.planets[p].strengthPercentage;
  const items = BAL_GRAHAS.map<Column>((p) => ({ key: p, planet: p, name: GRAHA_NAME[s.l][p], value: v(p), text: `${s.num(Math.round(v(p)))}%`, colour: GRAHA_COLOUR[p] }));
  return (
    <Frame h={330} label={say(s.l, 'ଷଡ଼ବଳ', 'षड्बल', 'Shadbala')}>
      <Columns s={s} id="dj-ta-sb" items={items} max={Math.max(140, ...items.map((i) => i.value))} line={100} lineText={say(s.l, '- - - ଯେତିକି ବଳ ଦରକାର (୧୦୦%)', '- - - जितना बल चाहिए (१००%)', '- - - strength needed (100%)')} />
    </Frame>
  );
};

const Ashtakavarga: React.FC<Scene> = (s) => {
  const sav = s.chart.ashtakavarga.sarvashtakavarga;
  const items = sav.map<Column>((v, i) => ({
    key: String(i),
    name: SIGN_NAME[s.l][i],
    value: v,
    text: s.num(v),
    colour: v >= 28 ? '#4ccf9a' : v >= 25 ? '#f0c04e' : '#f0808a',
    turned: true,
  }));
  return (
    <Frame h={300} label={say(s.l, 'ସର୍ବାଷ୍ଟକବର୍ଗ ବିନ୍ଦୁ', 'सर्वाष्टकवर्ग बिंदु', 'Sarvashtakavarga points')}>
      <Columns s={s} id="dj-ta-av" items={items} max={Math.max(42, ...sav)} line={337 / 12} h={300} lineText={say(s.l, '- - - ହାରାହାରି ୨୮ (ମୋଟ ୩୩୭)', '- - - औसत २८ (कुल ३३७)', '- - - average 28 (total 337)')} />
    </Frame>
  );
};

const Friends: React.FC<Scene> = ({ chart, l, look }) => {
  const rows = React.useMemo(() => {
    const signOf = Object.fromEntries(MANDAL_GRAHAS.map((p) => [p, chart.planets[p].signIndex])) as Record<PlanetName, number>;
    return buildMaitriTable(signOf);
  }, [chart]);
  const feel = (a: PlanetName, b: PlanetName) => {
    const r = rows.find((x) => x.planet === a)?.cells.find((c) => c.other === b)?.panchadha;
    return r === 'adhiMitra' || r === 'mitra' ? 1 : r === 'shatru' || r === 'adhiShatru' ? -1 : 0;
  };
  const at = (i: number, r = 104): [number, number] => {
    const a = ((i * (360 / 7) - 90) * Math.PI) / 180;
    return [195 + r * 1.18 * Math.cos(a), 136 + r * Math.sin(a)];
  };
  return (
    <Frame h={306} label={say(l, 'ଗ୍ରହମାନଙ୍କ ମିତ୍ରତା', 'ग्रहों की मित्रता', 'Friendship of the grahas')}>
      {BAL_GRAHAS.flatMap((a, i) =>
        BAL_GRAHAS.slice(i + 1).map((b, k) => {
          const both = feel(a, b) + feel(b, a);
          if (Math.abs(both) < 2) return null;
          const [x1, y1] = at(i);
          const [x2, y2] = at(i + 1 + k);
          return <path key={a + b} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={both > 0 ? FRIEND : ENEMY} strokeWidth={both > 0 ? 2.6 : 1.8} strokeDasharray={both > 0 ? undefined : '3 5'} strokeOpacity={0.85} />;
        })
      )}
      {BAL_GRAHAS.map((p, i) => {
        const [x, y] = at(i);
        return (
          <g key={p}>
            <circle cx={x} cy={y} r={24} fill={PANEL} />
            <Mark look={look} planet={p} x={x} y={y - 3} r={p === 'Shani' ? 12 : 15} glow={false} />
            <T x={x} y={y + 30} size={13}>{GRAHA_NAME[l][p]}</T>
          </g>
        );
      })}
      <path d="M42 294h22" stroke={FRIEND} strokeWidth={3} />
      <T x={70} y={298} size={12} anchor="start" weight={600}>{say(l, 'ଦୁହେଁ ମିତ୍ର', 'दोनों मित्र', 'friends both ways')}</T>
      <path d="M216 294h22" stroke={ENEMY} strokeWidth={2.4} strokeDasharray="3 4" />
      <T x={244} y={298} size={12} anchor="start" weight={600}>{say(l, 'ଦୁହେଁ ଶତ୍ରୁ', 'दोनों शत्रु', 'enemies both ways')}</T>
    </Frame>
  );
};

const Vimsopaka: React.FC<Scene> = (s) => {
  const items = BAL_GRAHAS.map<Column>((p) => {
    const v = s.chart.vimsopakaBala.planets[p].vimsopakaScore;
    return { key: p, planet: p, name: GRAHA_NAME[s.l][p], value: v, text: s.num(v.toFixed(1)), colour: GRAHA_COLOUR[p] };
  });
  return (
    <Frame h={310} label={say(s.l, 'ବିଂଶୋପକ ବଳ', 'विंशोपक बल', 'Vimsopaka strength')}>
      <Columns s={s} id="dj-ta-vi" items={items} max={20} h={310} lineText={say(s.l, '୨୦ ମଧ୍ୟରୁ ଅଙ୍କ', '२० में से अंक', 'Points out of 20')} />
    </Frame>
  );
};

const Vargottama: React.FC<Scene> = ({ chart, l, look }) => {
  const same = MANDAL_GRAHAS.filter((p) => chart.planets[p].sign === chart.planets[p].navamshaSign);
  return (
    <Frame h={250} label={say(l, 'ବର୍ଗୋତ୍ତମ ଗ୍ରହ', 'वर्गोत्तम ग्रह', 'Vargottama grahas')}>
      {MANDAL_GRAHAS.map((p, i) => {
        const on = same.includes(p);
        const row = i < 5 ? 0 : 1;
        const x = row === 0 ? 45 + i * 75 : 82 + (i - 5) * 75;
        const y = 44 + row * 92;
        return (
          <g key={p}>
            {on && <circle cx={x} cy={y} r={30} fill={GOLD} opacity={0.28} />}
            {on && <circle cx={x} cy={y} r={27} fill="none" stroke={GOLD} strokeWidth={2} />}
            <g opacity={on ? 1 : 0.42}>
              <Mark look={look} planet={p} x={x} y={y} r={p === 'Shani' ? 13 : 17} glow={false} />
            </g>
            <T x={x} y={y + 45} size={13} fill={on ? GOLD : INK}>{GRAHA_NAME[l][p]}</T>
          </g>
        );
      })}
      <T x={195} y={236} size={13} fill={SOFT} weight={600}>
        {same.length
          ? say(l, 'ଉଜ୍ଜ୍ୱଳ = D1 ଓ D9 ରେ ସମାନ ରାଶି', 'चमकते हुए = D1 और D9 में एक ही राशि', 'Lit = same sign in D1 and D9')
          : say(l, 'କୌଣସି ଗ୍ରହ ବର୍ଗୋତ୍ତମ ନୁହେଁ', 'कोई ग्रह वर्गोत्तम नहीं', 'No graha is Vargottama')}
      </T>
    </Frame>
  );
};

const DashaPath: React.FC<Scene> = ({ chart, l, look, num, now }) => {
  const list = chart.dashas.filter((d) => d.startMs !== undefined && d.endMs !== undefined).slice(0, 9);
  // from the bottom left up to the top right, three bends
  const spots = [[56, 390], [152, 362], [252, 326], [322, 260], [214, 214], [116, 188], [106, 118], [202, 78], [320, 46]].slice(0, list.length);
  // where the name stands, so that it never lies on a neighbour
  const side = ['below', 'below', 'below', 'left', 'above', 'left', 'left', 'below', 'below'];
  const path = spots.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const [px, py] = spots[i - 1];
    const [ax, ay] = spots[i - 2] ?? [px, py];
    const [nx, ny] = spots[i + 1] ?? [x, y];
    return `${d}C${(px + (x - ax) / 5).toFixed(1)} ${(py + (y - ay) / 5).toFixed(1)} ${(x - (nx - px) / 5).toFixed(1)} ${(y - (ny - py) / 5).toFixed(1)} ${x} ${y}`;
  }, '');
  return (
    <Frame h={446} label={say(l, 'ମହାଦଶା ପଥ', 'महादशा का रास्ता', 'The path of the Mahadashas')}>
      <path d={path} fill="none" stroke="#fff" strokeOpacity={0.2} strokeWidth={22} strokeLinecap="round" />
      <path d={path} fill="none" stroke={GOLD} strokeWidth={2.4} strokeDasharray="1 8" strokeLinecap="round" />
      {list.map((d, i) => {
        const [x, y] = spots[i];
        const run = (d.startMs as number) <= now && now < (d.endMs as number);
        const past = (d.endMs as number) <= now;
        const r = run ? 21 : 14;
        const reach = r + (run ? 12 : 0) + (d.planet === 'Shani' ? 12 : 8);
        const from = Math.max(yearOf(d.startMs as number), i === 0 ? yearOf(new Date(chart.dateTime).getTime()) : 0);
        const lx = side[i] === 'left' ? x - reach : x;
        const ly = side[i] === 'left' ? y - 2 : side[i] === 'below' ? y + r + (run ? 27 : 18) : y - r - (run ? 32 : 24);
        const anchor = side[i] === 'left' ? 'end' : 'middle';
        return (
          <g key={d.planet} opacity={past ? 0.72 : 1} data-testid={run ? 'dasha-path-now' : undefined}>
            {run && <circle cx={x} cy={y} r={r + 13} fill="#fff" opacity={0.18} />}
            {run && <circle cx={x} cy={y} r={r + 8} fill="none" stroke="#fff" strokeWidth={2.4} />}
            <Mark look={look} planet={d.planet} x={x} y={y} r={d.planet === 'Shani' ? r * 0.82 : r} glow={false} />
            <T x={lx} y={ly} size={run ? 16 : 14} anchor={anchor} fill={run ? GOLD : '#fff'}>{GRAHA_NAME[l][d.planet]}</T>
            <T x={lx} y={ly + 16} size={12} anchor={anchor} weight={600} fill="#e9e6ff">{num(from)}–{num(yearOf(d.endMs as number))}</T>
          </g>
        );
      })}
    </Frame>
  );
};

/** The Mahadashas as a wheel (gem look): the birth on top, clockwise; the white hand points at today. */
const DashaWheel: React.FC<Scene> = ({ chart, l, num, now }) => {
  const gold = useGoldId();
  const list = chart.dashas.filter((d) => d.startMs !== undefined && d.endMs !== undefined).slice(0, 9);
  if (list.length === 0) return null;
  const birth = Math.max(list[0].startMs as number, Math.min(new Date(chart.dateTime).getTime(), list[0].endMs as number));
  const end = list[list.length - 1].endMs as number;
  const X = 195;
  const Y = 193;
  const angle = (ms: number) => ((ms - birth) / (end - birth)) * 360 - 90;
  const at = (r: number, a: number) => `${(X + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(Y + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`;
  const inside = now >= birth && now < end;
  const years = Math.floor((now - birth) / (365.2425 * 864e5));
  let last = -999;
  return (
    <Frame h={396} label={say(l, 'ଜୀବନର ଦଶା ଚକ୍ର', 'जीवन का दशा चक्र', 'The dasha wheel of a life')}>
      <GoldGradient id={gold} />
      <Petals cx={X} cy={Y} r={171} count={36} length={17} fill={`url(#${gold})`} opacity={0.9} />
      <circle cx={X} cy={Y} r={169} fill="#2a0615" stroke={`url(#${gold})`} strokeWidth={3.6} />
      {list.map((d) => {
        const a0 = angle(Math.max(d.startMs as number, birth));
        const a1 = angle(d.endMs as number);
        const run = inside && (d.startMs as number) <= now && now < (d.endMs as number);
        const r = run ? 148 : 142;
        const big = a1 - a0 > 180 ? 1 : 0;
        const mid = (a0 + a1) / 2;
        const [mx, my] = at(108, mid).split(' ').map(Number);
        const showYear = a0 - last > 13 && 270 - a0 > 10;
        if (showYear) last = a0;
        const flip = a0 > 0 && a0 < 180;
        const [tx, ty] = at(157, a0).split(' ').map(Number);
        return (
          <g key={d.planet} data-testid={run ? 'dasha-wheel-now' : undefined}>
            <path d={`M${at(68, a0)}L${at(r, a0)}A${r} ${r} 0 ${big} 1 ${at(r, a1)}L${at(68, a1)}A68 68 0 ${big} 0 ${at(68, a0)}z`} fill={GRAHA_COLOUR[d.planet]} fillOpacity={run ? 0.85 : 0.36} stroke={`url(#${gold})`} strokeWidth={1.6} />
            {showYear && (
              <text x={tx} y={ty} fontSize={12} fontWeight={700} fill="#ffe9b8" textAnchor="middle" dominantBaseline="central" transform={`rotate(${(a0 + (flip ? -90 : 90)).toFixed(1)} ${tx} ${ty})`}>
                {num(yearOf(Math.max(d.startMs as number, birth)))}
              </text>
            )}
            {a1 - a0 > 11 && (
              <>
                <GrahaGem planet={d.planet} x={mx} y={my - 8} r={run ? 14 : 10} />
                <T x={mx} y={my + (run ? 24 : 19)} size={run ? 14 : 12.5}>{GRAHA_NAME[l][d.planet]}</T>
              </>
            )}
          </g>
        );
      })}
      <circle cx={X} cy={Y} r={68} fill="#2f0719" stroke={`url(#${gold})`} strokeWidth={2.6} />
      {inside && (
        <g transform={`rotate(${angle(now).toFixed(2)} ${X} ${Y})`}>
          <path d={`M${X + 68} ${Y}H${X + 147}`} stroke="#fff" strokeWidth={2} />
          <path d={`M${X + 70} ${Y}l-12 -6v12z`} fill="#fff" />
        </g>
      )}
      <T x={X} y={Y - 14} size={13} fill={SOFT} weight={600}>{say(l, 'ଜନ୍ମରୁ ଆଜି', 'जन्म से आज', 'Since birth')}</T>
      <T x={X} y={Y + 14} size={24} fill={GOLD}>{num(years)}</T>
      <T x={X} y={Y + 34} size={13} fill={SOFT} weight={600}>{say(l, 'ବର୍ଷ', 'वर्ष', years === 1 ? 'year' : 'years')}</T>
    </Frame>
  );
};

/** The Mahadashas as a painted tree (Patrika look). */
const PaintedDashas: React.FC<Scene> = ({ chart, l, num, now }) => (
  <Frame h={DASHA_TREE_H + 8} label={say(l, 'ମହାଦଶା ବୃକ୍ଷ', 'महादशा का वृक्ष', 'The tree of the Mahadashas')}>
    <DashaTree chart={chart} l={l} num={num} now={now} />
  </Frame>
);

const TwoMoons: React.FC<Scene> = ({ chart, l, look, num, now }) => {
  const g = chart.dailyGuide;
  const count = g.chandrabala.houseFromNatalMoon;
  return (
    <Frame h={206} label={say(l, 'ଜନ୍ମ ଚନ୍ଦ୍ର ଓ ଆଜିର ଚନ୍ଦ୍ର', 'जन्म चंद्र और आज का चंद्र', 'Birth Moon and today’s Moon')}>
      <path d="M96 74Q195 6 294 74" fill="none" stroke={GOLD} strokeWidth={2.2} strokeDasharray="1 8" strokeLinecap="round" />
      <Mark look={look} planet="Chandra" x={96} y={98} r={40} phase={moonElongation(chart)} />
      <Mark look={look} planet="Chandra" x={294} y={98} r={40} phase={moonElongationAt(new Date(now))} />
      <circle cx={195} cy={44} r={19} fill={PANEL} stroke={GOLD} strokeWidth={1.6} />
      <T x={195} y={50} size={17} fill={GOLD}>{num(count)}</T>
      <T x={96} y={162} size={13} fill={SOFT} weight={600}>{say(l, 'ଜନ୍ମ ଚନ୍ଦ୍ର', 'जन्म चंद्र', 'Birth Moon')}</T>
      <T x={96} y={182} size={16}>{SIGN_NAME[l][chart.planets.Chandra.signIndex]}</T>
      <T x={294} y={162} size={13} fill={SOFT} weight={600}>{say(l, 'ଆଜିର ଚନ୍ଦ୍ର', 'आज का चंद्र', 'Moon today')}</T>
      <T x={294} y={182} size={16}>{SIGN_NAME[l][signNo(g.transitMoonSign)]}</T>
      <T x={195} y={88} size={12} fill={SOFT} weight={600}>{say(l, 'ଜନ୍ମ ରାଶିରୁ', 'जन्म राशि से', 'from birth sign')}</T>
    </Frame>
  );
};

const Transits: React.FC<Scene> = (s) => {
  const { chart, l } = s;
  const bodies = React.useMemo<WheelBody[]>(() => {
    const g = chart.gochara.planets;
    return [
      ...MANDAL_GRAHAS.filter((p) => g[p]).map((p) => ({ id: p, planet: p, longitude: g[p].signIndex * 30 + g[p].degreeInSign, label: GRAHA_NAME[l][p] })),
      { id: 'natal-moon', longitude: chart.planets.Chandra.longitude, label: say(l, 'ଜନ୍ମ ଚନ୍ଦ୍ର', 'जन्म चंद्र', 'Birth Moon'), colour: '#ffe08a' },
    ];
  }, [chart, l]);
  return (
    <Wheel
      s={s}
      bodies={bodies}
      size={10}
      phase={moonElongationAt(new Date(s.now))}
      label={say(l, 'ଆଜିର ଗୋଚର ଚକ୍ର', 'आज का गोचर चक्र', 'Wheel of today’s transits')}
      note={say(l, 'ଆଜିର ଗ୍ରହ, ଆପଣଙ୍କ ଲଗ୍ନରୁ', 'आज के ग्रह, आपके लग्न से', 'Today’s grahas from your Lagna')}
    />
  );
};

const YearRing: React.FC<Scene> = ({ l, look, num, now }) => {
  const month = new Date(now + 5.5 * 3600_000).getUTCMonth();
  return (
    <Frame h={262} label={say(l, 'ବର୍ଷ ଚକ୍ର', 'वर्ष चक्र', 'The year')}>
      <circle cx={195} cy={130} r={98} fill="none" stroke={GOLD} strokeOpacity={0.4} strokeDasharray="2 6" />
      <Mark look={look} planet="Surya" x={195} y={118} r={30} />
      <T x={195} y={176} size={17} fill={GOLD}>{num(yearOf(now))}</T>
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i * 30 - 90) * Math.PI) / 180;
        const x = 195 + 98 * 1.35 * Math.cos(a);
        const y = 130 + 98 * Math.sin(a);
        const on = i === month;
        return (
          <g key={i}>
            <rect x={x - 27} y={y - 14} width={54} height={28} rx={14} fill={on ? '#ffd257' : PANEL} stroke={GOLD} strokeOpacity={on ? 1 : 0.45} />
            <text x={x} y={y + 4.5} fontSize={12.5} fontWeight={700} fill={on ? '#2a1a05' : INK} textAnchor="middle">{monthName(i, l)}</text>
          </g>
        );
      })}
    </Frame>
  );
};

const Book: React.FC<Scene> = ({ chart, l, look }) => (
  <Frame h={176} label={say(l, 'ଖୋଲା ଗ୍ରନ୍ଥ', 'खुला ग्रंथ', 'An open book')}>
    <ellipse cx={195} cy={158} rx={132} ry={9} fill="#000" opacity={0.3} />
    <path d="M70 46Q130 26 195 48Q260 26 320 46V150Q260 132 195 154Q130 132 70 150z" fill="#7b3a14" />
    <path d="M78 40Q134 22 195 44V146Q134 126 78 142z" fill="#fff6dd" />
    <path d="M312 40Q256 22 195 44V146Q256 126 312 142z" fill="#fdeec6" />
    <path d="M195 44V146" stroke="#b98a4a" strokeWidth={2} />
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M92 ${104 + i * 9}Q138 ${92 + i * 9} 182 ${108 + i * 9}`} stroke="#c79c62" strokeOpacity={0.75} strokeWidth={1.8} fill="none" />
    ))}
    <Mark look={look} planet={chart.shadbala.strongestPlanet} x={138} y={70} r={chart.shadbala.strongestPlanet === 'Shani' ? 13 : 16} glow={false} />
    <g transform="translate(222 58)" stroke="#a63a1e" strokeWidth={1.7} fill="none">
      <path d="M0 0H62V62H0zM0 0L62 62M62 0L0 62M31 0L62 31L31 62L0 31z" />
    </g>
  </Frame>
);

const Gems: React.FC<Scene> = ({ chart, l }) => {
  const gems = chart.remedies.gemstones.slice(0, 3);
  return (
    <Frame h={186} label={say(l, 'ରତ୍ନ', 'रत्न', 'Gems')}>
      {gems.map((g, i) => {
        const x = 195 + (i - (gems.length - 1) / 2) * 124;
        const name = bare(g.gemstone[l]);
        return (
          <g key={`${g.type}-${i}`}>
            <circle cx={x} cy={66} r={52} fill={GRAHA_COLOUR[g.rulingPlanet]} opacity={0.2} />
            <GrahaGem planet={g.rulingPlanet} x={x} y={66} r={34} />
            <T x={x} y={136} size={name.length > 12 ? 12 : 14}>{name}</T>
            <T x={x} y={155} size={12} fill={SOFT} weight={600}>{GRAHA_NAME[l][g.rulingPlanet]}</T>
          </g>
        );
      })}
    </Frame>
  );
};

const ART: Partial<Record<KundaliToolId, React.FC<Scene>>> = {
  panchanga: BirthMoon,
  avakhada: Avakhada,
  specialLagnas: SpecialLagnas,
  sacredNakshatra: Tree,
  planets: Planets,
  avasthas: Ages,
  chalit: Chalit,
  kp: Kp,
  jaimini: Jaimini,
  shadbala: Shadbala,
  ashtakavarga: Ashtakavarga,
  maitri: Friends,
  vimsopaka: Vimsopaka,
  vargottama: Vargottama,
  dashas: (s) => (s.look === 'ratna' ? <DashaWheel {...s} /> : s.look === 'patrika' ? <PaintedDashas {...s} /> : <DashaPath {...s} />),
  dailyGuide: TwoMoons,
  gochara: Transits,
  yearly: YearRing,
  overview: Book,
  granth: Book,
  remedies: Gems,
};

/** Pictures that show what a locked tool holds: they stay away until the tool is open. */
const ART_LOCK: Partial<Record<KundaliToolId, ToolLockId>> = {
  specialLagnas: 'kundali:lagnas',
  avasthas: 'kundali:avastha',
  chalit: 'kundali:chalit',
  kp: 'kundali:kp',
  jaimini: 'kundali:jaimini',
  vimsopaka: 'kundali:vimsopaka',
};

/** The picture of a tool, or nothing (the chart screen shows the chart itself). */
export const ToolArt: React.FC<{ tool: KundaliToolId; chart: BirthChartData; look: WheelStyle; nowMs?: number }> = ({ tool, chart, look, nowMs }) => {
  const { language, formatNumber } = useI18n();
  const [now] = React.useState(() => nowMs ?? Date.now());
  const open = useToolOpen(ART_LOCK[tool]);
  const Art = ART[tool];
  if (!Art || !open) return null;
  return (
    <div data-testid={`kundali-art-${tool}`} className="dj-tool-art pt-3">
      <Art chart={chart} l={lang3(language)} look={look} num={formatNumber} now={now} />
    </div>
  );
};
