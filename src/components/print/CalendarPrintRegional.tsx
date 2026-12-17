// The "State style" page: the month laid out the way wall calendars are usually printed in the
// reader's region (see PRINT_STYLES in calendarPrint.ts). Every value comes from the Panchang engine;
// the border motifs are drawn here by the app and copy no printer's design.
import React from 'react';
import {
  EDGE, GAP, NameBand, Names, PAGE_H, PAGE_W, PICTURE_BOX, Source, bandSpace, fitLine, page, paperTextWidth, tri, type MonthPageProps,
} from './CalendarPrintPages';
import { ArchPicture, DATE_FONT, FAMILY_COLOR, HouseMark, Heart, Kalash, Leaf, MiniMonthBox, MoonPhase, Star, SunMark, weekdayLetters } from './CalendarPrintArt';
import { defaultShow, printWeeks, type PrintDay, type PrintInk, type PrintLang, type PrintMonth, type PrintShow, type PrintStyle, type PrintStyleId } from './calendarPrint';

const FRAME = 3;
const PAD = 5;
/** Width inside the coloured frame. */
export const INNER_W = PAGE_W - EDGE * 2 - FRAME * 2 - PAD * 2;
const INNER_H = PAGE_H - EDGE * 2 - FRAME * 2 - PAD * 2;
const MOTIF_TOP = 22;
const MOTIF_BOTTOM = 14;
/** Warm paper inside the frame; the day boxes stay white. */
const PAPER = '#fffaf1';

// ── Border motifs, one per style ────────────────────────────────────────────
const LEAF = '#2f7d32';
const MARIGOLD = '#f59e0b';
const MARIGOLD_IN = '#c2410c';
const CREAM = '#fbf3df';
/** Nakshatra names: a colour of their own, so they never read as a festival (red). */
const STAR_BLUE = '#1f5f7a';

export const Motif: React.FC<{ id: PrintStyleId; w: number; h: number; ink: PrintInk }> = ({ id, w, h, ink }) => {
  const parts: React.ReactNode[] = [];
  let bg = ink.main;
  const unit = id === 'tamil' ? 24 : id === 'north' ? 30 : 22;
  const count = Math.ceil(w / unit) + 1;
  const mid = h / 2;
  for (let i = 0; i < count; i++) {
    const x = i * unit;
    const c = x + unit / 2;
    const k = `${id}-${i}`;
    switch (id) {
      case 'odia':
        parts.push(<polygon key={`${k}a`} points={`${x},2 ${c},${h - 5} ${x + unit},2`} fill={ink.gold} />);
        parts.push(<circle key={`${k}b`} cx={x} cy={h - 5} r={1.8} fill="#fff3d6" />);
        break;
      case 'purba':
        parts.push(<circle key={`${k}a`} cx={c} cy={mid} r={h * 0.26} fill="none" stroke="#ffffff" strokeWidth={1.4} />);
        for (const [dx, dy] of [[0, -h * 0.4], [0, h * 0.4], [-h * 0.4, 0], [h * 0.4, 0]]) parts.push(<circle key={`${k}${dx}${dy}`} cx={c + dx} cy={mid + dy} r={1.6} fill="#ffffff" />);
        parts.push(<circle key={`${k}c`} cx={c} cy={mid} r={1.8} fill={ink.gold} />);
        break;
      case 'tamil':
        bg = ink.tint;
        parts.push(<path key={`${k}a`} d={`M${x},${mid} Q${x + 6},2 ${x + 12},${mid} Q${x + 18},${h - 2} ${x + 24},${mid}`} fill="none" stroke={ink.main} strokeWidth={1.4} />);
        parts.push(<circle key={`${k}b`} cx={x + 6} cy={mid} r={1.7} fill={ink.main} />);
        parts.push(<circle key={`${k}c`} cx={x + 18} cy={mid} r={1.7} fill={ink.main} />);
        break;
      case 'kerala':
        bg = CREAM;
        if (i === 0) {
          parts.push(<rect key="s1" x={0} y={2} width={w} height={4} fill={ink.gold} />);
          parts.push(<rect key="s2" x={0} y={h - 6} width={w} height={4} fill={ink.gold} />);
          parts.push(<rect key="s3" x={0} y={h - 9} width={w} height={1.2} fill={ink.red} />);
        }
        parts.push(<polygon key={k} points={`${x + 4},${h - 10} ${c},${8} ${x + unit - 4},${h - 10}`} fill={ink.gold} />);
        break;
      case 'deccan':
        bg = ink.tint;
        parts.push(<polygon key={`${k}a`} points={`${c},2 ${x + unit - 2},${mid} ${c},${h - 2} ${x + 2},${mid}`} fill="none" stroke={ink.main} strokeWidth={1.3} />);
        parts.push(<circle key={`${k}b`} cx={c} cy={mid} r={2} fill={ink.gold} />);
        break;
      case 'marathi':
        parts.push(<path key={k} d={`M${c},3 C${c + 6},${mid - 2} ${c + 5},${h - 3} ${c},${h - 3} C${c - 5},${h - 3} ${c - 6},${mid - 2} ${c},3 Z`} fill={ink.gold} />);
        parts.push(<circle key={`${k}d`} cx={x} cy={mid} r={1.6} fill="#ffffff" />);
        break;
      case 'gujarati':
        for (const [dx, dy] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) parts.push(<circle key={`${k}${dx}${dy}`} cx={c + dx} cy={mid + dy} r={1.6} fill="#ffffff" />);
        parts.push(<circle key={`${k}c`} cx={c} cy={mid} r={1.7} fill={ink.gold} />);
        break;
      case 'punjabi':
        parts.push(<rect key={`${k}a`} x={c - 6} y={mid - 6} width={12} height={12} fill={ink.gold} />);
        parts.push(<polygon key={`${k}b`} points={`${c},${mid - 8.5} ${c + 8.5},${mid} ${c},${mid + 8.5} ${c - 8.5},${mid}`} fill={MARIGOLD} />);
        parts.push(<circle key={`${k}c`} cx={c} cy={mid} r={2.2} fill={ink.main} />);
        break;
      case 'north':
        bg = '#ffffff';
        if (i === 0) parts.push(<rect key="string" x={0} y={1} width={w} height={2} fill={ink.gold} />);
        parts.push(<path key={`${k}l`} d={`M${x + 8},3 C${x + 14},8 ${x + 12},${h - 4} ${x + 8},${h - 1} C${x + 4},${h - 4} ${x + 2},8 ${x + 8},3 Z`} fill={LEAF} />);
        parts.push(<circle key={`${k}m`} cx={x + 22} cy={8} r={5} fill={MARIGOLD} />);
        parts.push(<circle key={`${k}n`} cx={x + 22} cy={8} r={2} fill={MARIGOLD_IN} />);
        break;
    }
  }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block', borderRadius: 4, background: bg }} data-print-motif={id}>
      {parts}
    </svg>
  );
};

// ── A day ───────────────────────────────────────────────────────────────────
const SANKRANTI = /sankranti|sangrand|संक्रांति|संगरांद|ସଂକ୍ରାନ୍ତି|ସଂଗ୍ରାନ୍ଦ/i;
/** Styles that read the Nakshatra first (South India). */
const STAR_FIRST: ReadonlySet<PrintStyleId> = new Set(['tamil', 'kerala', 'deccan']);
const LINE = 13;

const RegionalCell: React.FC<{ d: PrintDay; style: PrintStyle; show: PrintShow; ink: PrintInk; lang: PrintLang; room: number; width: number }> = ({ d, style, show, ink, lang, room, width }) => {
  // The North Indian wall calendar is read from across the room: its dates are the largest
  const big = style.id === 'north' && room >= 80;
  const top = big ? 42 : 36;
  const red = d.wd === 0 || Boolean(d.holidayName);
  const round = style.id === 'tamil' || style.id === 'kerala';
  const box = style.solarBox && d.regional;
  const ribbon = show.fest && d.holidayName ? 15 : 0;
  const marks = [
    show.wedding && d.wedding && <Kalash key="k" size={14} color={ink.gold} />,
    show.wedding && d.housewarming && <HouseMark key="h" size={12} color={ink.main} />,
    show.fest && d.ekadashi && <Leaf key="l" size={12} />,
  ].filter(Boolean);
  const newMonth = style.solarBox && d.newMonth && !d.names.some((n) => SANKRANTI.test(n)) ? tri(lang, `${d.newMonth} ଆରମ୍ଭ`, `${d.newMonth} शुरू`, `${d.newMonth} begins`) : '';
  const info: { key: string; node: React.ReactNode; color: string; weight: number; text: string }[] = [];
  const tithi = show.tithi && { key: 't', node: null, color: '#4a3426', weight: 600, text: d.tithi };
  const star = show.nakshatra && { key: 'n', node: <Star size={9} color={STAR_BLUE} />, color: STAR_BLUE, weight: 700, text: d.nakshatra };
  for (const x of STAR_FIRST.has(style.id) ? [star, tithi] : [tithi, star]) if (x) info.push(x);
  if (show.sun && d.sunrise) info.push({ key: 's', node: <SunMark size={9} />, color: '#7a4a10', weight: 500, text: `${d.sunrise}–${d.sunset}` });
  if (show.rahu && d.rahu) info.push({ key: 'r', node: null, color: '#8a3b12', weight: 500, text: `${tri(lang, 'ରାହୁ', 'राहु', 'Rahu')} ${d.rahu}` });
  const family = show.family ? d.family : [];
  const names = show.fest ? d.names.filter((n) => !ribbon || n !== d.holidayName) : [];
  const nameSize = room >= 84 ? 10.5 : 10;
  const nameLh = Math.round(nameSize * 1.28);
  const used = top + (newMonth ? 12 : 0) + info.length * LINE + (family.length ? LINE : 0) + ribbon + (marks.length ? 13 : 0);
  const nameLines = Math.floor((room - used) / nameLh);
  const line = (x: (typeof info)[number]) => (
    <div key={x.key} style={{ display: 'flex', alignItems: 'center', gap: 2, height: LINE, lineHeight: `${LINE}px`, overflow: 'hidden', whiteSpace: 'nowrap' }}>
      {x.node}
      <span style={{ fontSize: fitLine(x.text, width - (x.node ? 11 : 0), 11, 8, x.weight), fontWeight: x.weight, color: x.color }}>{x.text}</span>
    </div>
  );
  return (
    <>
      <div style={{ display: 'flex', height: top, gap: 3 }}>
        <div style={{ fontFamily: DATE_FONT, fontSize: big ? 40 : 33, lineHeight: `${top}px`, fontWeight: 800, color: red ? ink.red : ink.text }}>{d.num}</div>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, paddingTop: 2 }}>
          {box &&
            (round ? (
              <div style={{ width: 24, height: 24, borderRadius: 12, lineHeight: '24px', textAlign: 'center', fontSize: d.regional.length > 1 ? 11.5 : 13, fontWeight: 800, color: '#ffe9b0', background: d.newMonth ? ink.gold : ink.main }}>{d.regional}</div>
            ) : (
              <div style={{ minWidth: 20, height: 19, lineHeight: '16px', padding: '0 4px', boxSizing: 'border-box', textAlign: 'center', fontSize: 12, fontWeight: 800, color: ink.main, border: `1.5px solid ${ink.gold}`, borderRadius: 6, background: d.newMonth ? ink.tint : '#fffaf1', whiteSpace: 'nowrap' }}>{d.regional}</div>
            ))}
          {show.moon && <MoonPhase tithi={d.tithiNo} size={box && round ? 10 : d.moon ? 15 : 12} />}
        </div>
      </div>
      {newMonth && <div style={{ height: 12, lineHeight: '12px', fontSize: fitLine(newMonth, width, 9.5, 7.5, 800), fontWeight: 800, color: ink.gold, whiteSpace: 'nowrap', overflow: 'hidden' }}>{newMonth}</div>}
      {info.map(line)}
      {family.length > 0 && line({ key: 'f', node: <Heart size={9} />, color: FAMILY_COLOR, weight: 700, text: family.join(', ') })}
      {nameLines > 0 && names.length > 0 && <Names names={names} lines={nameLines} size={nameSize} width={width} color={ink.red} />}
      {marks.length > 0 && <div style={{ position: 'absolute', right: 3, bottom: ribbon + 2, display: 'flex', gap: 2 }}>{marks}</div>}
      {ribbon > 0 && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: ribbon, lineHeight: `${ribbon}px`, background: ink.red, color: '#ffffff', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', fontWeight: 700, fontSize: fitLine(d.holidayName, width + 6, 10, 7, 700) }}>{d.holidayName}</div>
      )}
    </>
  );
};

// ── Bottom parts ────────────────────────────────────────────────────────────
const BoxTitle: React.FC<{ icon: React.ReactNode; ink: PrintInk; children: string }> = ({ icon, ink, children }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 5, height: 18, borderBottom: `1px solid ${ink.gold}`, marginBottom: 3, fontSize: 12, fontWeight: 800, color: ink.main, whiteSpace: 'nowrap', overflow: 'hidden' }}>
    {icon}
    <span>{children}</span>
  </div>
);
const box = (ink: PrintInk, width: number, height: number): React.CSSProperties => ({ width, height, flexShrink: 0, boxSizing: 'border-box', border: `1.5px solid ${ink.gold}`, borderRadius: 10, background: '#ffffff', padding: '4px 8px', overflow: 'hidden', color: ink.text });

/** Festivals of the month; a name that comes back every week is written once with its dates. */
export const FestBox: React.FC<{ m: PrintMonth; ink: PrintInk; lang: PrintLang; width: number; height: number; legend?: string[] }> = ({ m, ink, lang, width, height, legend = [] }) => {
  const rowH = 15;
  const rows = Math.max(1, Math.floor((height - 8 - 21 - legend.length * 13) / rowH));
  const all = m.festGroups;
  const two = all.length > rows;
  const cap = rows * (two ? 2 : 1);
  const shown = all.length > cap ? all.slice(0, cap - 1) : all;
  const more = all.length - shown.length;
  const cols = two ? [shown.slice(0, rows), shown.slice(rows)] : [shown];
  const colW = (width - 18 - (two ? 8 : 0)) / cols.length;
  return (
    <div data-print-part="festivals" style={box(ink, width, height)}>
      <BoxTitle icon={<SunMark size={13} color={ink.main} />} ink={ink}>{tri(lang, 'ଏହି ମାସର ପର୍ବ', 'इस महीने के पर्व', 'Festivals this month')}</BoxTitle>
      <div style={{ display: 'flex', gap: 8 }}>
        {cols.map((c, i) => (
          <div key={i} style={{ width: colW }}>
            {c.map((f, j) => {
              const numW = Math.min(colW * 0.42, Math.max(20, paperTextWidth(f.nums, 10.5, 800) + 4));
              return (
                <div key={j} style={{ display: 'flex', height: rowH, lineHeight: `${rowH}px`, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                  <span style={{ width: numW, flexShrink: 0, fontWeight: 800, color: ink.main, fontSize: fitLine(f.nums, numW - 3, 10.5, 7.5, 800) }}>{f.nums}</span>
                  <span style={{ flex: 1, minWidth: 0, color: f.holiday ? ink.red : ink.text, fontWeight: f.holiday ? 700 : 500, fontSize: fitLine(f.text, colW - numW - 2, 10.5, 7.5, f.holiday ? 700 : 500) }}>{f.text}</span>
                </div>
              );
            })}
            {more > 0 && i === cols.length - 1 && (
              <div style={{ height: rowH, lineHeight: `${rowH}px`, fontSize: 10, fontWeight: 700, color: ink.main }}>{tri(lang, `ଆଉ ${m.partNums[0] && more}ଟି ଦିନରେ ଅଛି`, `और ${more}: दिन के खाने में`, `${more} more: see the day boxes`)}</div>
            )}
          </div>
        ))}
      </div>
      {legend.map((l) => (
        <div key={l} style={{ height: 13, lineHeight: '13px', fontSize: 9.5, color: '#6b4a2a', whiteSpace: 'nowrap', overflow: 'hidden' }}>{l}</div>
      ))}
    </div>
  );
};

/** Good days of the month and the vrats, with what the small drawings in the boxes mean. */
const GoodDaysBox: React.FC<{ facts: [string, string][]; ink: PrintInk; lang: PrintLang; width: number; height: number; family: boolean }> = ({ facts, ink, lang, width, height, family }) => {
  const labelW = Math.min(96, Math.max(...facts.map(([k]) => paperTextWidth(k, 10.5, 700))) + 6);
  const legendH = 16;
  const lh = Math.min(17, Math.floor((height - 8 - 21 - legendH) / facts.length));
  const item = (icon: React.ReactNode, text: string) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
      {icon}
      {text}
    </span>
  );
  return (
    <div data-print-part="good-days" style={box(ink, width, height)}>
      <BoxTitle icon={<Kalash size={13} color={ink.gold} />} ink={ink}>{tri(lang, 'ଶୁଭ ଦିନ ଓ ବ୍ରତ', 'शुभ दिन व व्रत', 'Good days and vrats')}</BoxTitle>
      {facts.map(([k, v]) => (
        <div key={k} style={{ display: 'flex', gap: 4, height: lh, lineHeight: `${lh}px`, whiteSpace: 'nowrap', overflow: 'hidden' }}>
          <span style={{ width: labelW, flexShrink: 0, fontWeight: 700, color: ink.main, fontSize: 10.5 }}>{k}</span>
          <span style={{ flex: 1, minWidth: 0, fontSize: fitLine(v, width - 18 - labelW - 4, 10.5, 7.5) }}>{v}</span>
        </div>
      ))}
      <div style={{ height: legendH, display: 'flex', alignItems: 'center', gap: 7, fontSize: 9.5, color: '#6b4a2a', whiteSpace: 'nowrap', overflow: 'hidden' }}>
        {item(<Kalash size={11} color={ink.gold} />, tri(lang, 'ବିବାହ', 'विवाह', 'Wedding'))}
        {item(<HouseMark size={10} color={ink.main} />, tri(lang, 'ଗୃହ ପ୍ରବେଶ', 'गृह प्रवेश', 'Home'))}
        {item(<Leaf size={10} />, tri(lang, 'ଏକାଦଶୀ', 'एकादशी', 'Ekadashi'))}
        {family && item(<Heart size={10} />, tri(lang, 'ପରିବାର', 'परिवार', 'Family'))}
      </div>
    </div>
  );
};

const SunBox: React.FC<{ m: PrintMonth; ink: PrintInk; lang: PrintLang; width: number; height: number }> = ({ m, ink, lang, width, height }) => {
  const lh = Math.min(19, Math.floor((height - 8 - 21 - 15) / Math.max(1, m.sunRows.length)));
  const colW = (width - 18 - 24) / 2;
  const cell: React.CSSProperties = { width: colW, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden' };
  return (
    <div data-print-part="sun" style={box(ink, width, height)}>
      <BoxTitle icon={<SunMark size={13} />} ink={ink}>{tri(lang, 'ସୂର୍ଯ୍ୟୋଦୟ · ଅସ୍ତ', 'सूर्योदय · सूर्यास्त', 'Sunrise · sunset')}</BoxTitle>
      <div style={{ display: 'flex', height: 15, lineHeight: '15px', fontSize: 9.5, fontWeight: 700, color: '#6b4a2a' }}>
        <span style={{ width: 24 }} />
        <span style={cell}>{tri(lang, 'ଉଦୟ', 'उदय', 'Rise')}</span>
        <span style={cell}>{tri(lang, 'ଅସ୍ତ', 'अस्त', 'Set')}</span>
      </div>
      {m.sunRows.map((r) => (
        <div key={r.num} style={{ display: 'flex', height: lh, lineHeight: `${lh}px`, fontSize: 10.5 }}>
          <span style={{ width: 24, fontWeight: 800, color: ink.main }}>{r.num}</span>
          <span style={{ ...cell, fontSize: fitLine(r.rise, colW - 2, 10.5, 7.5) }}>{r.rise}</span>
          <span style={{ ...cell, fontSize: fitLine(r.set, colW - 2, 10.5, 7.5) }}>{r.set}</span>
        </div>
      ))}
    </div>
  );
};

/** Festivals, good days and the sun: the bottom of most state pages. */
const ThreeBoxes: React.FC<{ m: PrintMonth; ink: PrintInk; lang: PrintLang; facts: [string, string][]; height: number; family: boolean }> = ({ m, ink, lang, facts, height, family }) => {
  const w = INNER_W - 16;
  return (
    <div style={{ display: 'flex', gap: 8, height }}>
      <FestBox m={m} ink={ink} lang={lang} width={Math.round(w * 0.42)} height={height} />
      <GoodDaysBox facts={facts} ink={ink} lang={lang} width={Math.round(w * 0.33)} height={height} family={family} />
      <SunBox m={m} ink={ink} lang={lang} width={w - Math.round(w * 0.42) - Math.round(w * 0.33)} height={height} />
    </div>
  );
};

const KaalTable: React.FC<{ m: PrintMonth; ink: PrintInk; lang: PrintLang; width: number; height: number }> = ({ m, ink, lang, width, height }) => {
  const headH = 18;
  const rowH = Math.floor((height - headH - 4) / 7);
  const dayW = 84;
  const colW = (width - dayW - 4) / 3;
  const heads = [tri(lang, 'ରାହୁ କାଳ', 'राहु काल', 'Rahu Kaal'), tri(lang, 'ଯମଗଣ୍ଡ', 'यमगंड', 'Yamaganda'), tri(lang, 'ଗୁଳିକ', 'गुलिक', 'Gulika')];
  const cell: React.CSSProperties = { width: colW, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden' };
  return (
    <div data-print-part="kaal" style={{ width, height, flexShrink: 0, boxSizing: 'border-box', border: `1.5px solid ${ink.main}`, borderRadius: 10, overflow: 'hidden', color: ink.text, background: '#ffffff' }}>
      <div style={{ display: 'flex', height: headH, lineHeight: `${headH}px`, background: ink.main, color: '#ffffff', fontSize: 11, fontWeight: 800 }}>
        <div style={{ width: dayW, textAlign: 'center' }}>{tri(lang, 'ବାର (ତାରିଖ)', 'वार (तारीख)', 'Day (date)')}</div>
        {heads.map((h) => <div key={h} style={cell}>{h}</div>)}
      </div>
      {m.kaal.map((r, i) => (
        <div key={r.wd} style={{ display: 'flex', height: rowH, lineHeight: `${rowH}px`, fontSize: 10.5, background: i % 2 ? ink.tint : '#ffffff' }}>
          <div style={{ width: dayW, textAlign: 'center', fontWeight: 700, color: r.wd === 0 ? ink.red : ink.main, whiteSpace: 'nowrap', overflow: 'hidden' }}>{m.weekdays[r.wd]} ({r.date})</div>
          {[r.rahu, r.yama, r.gulika].map((t, j) => (
            <div key={j} style={{ ...cell, fontSize: fitLine(t, colW - 4, 10.5, 8) }}>{t}</div>
          ))}
        </div>
      ))}
    </div>
  );
};

const NATURE_COLOR = { shubh: '#15703f', ashubh: '#b91c1c', char: '#1e3a8a' } as const;
const ChoghaTable: React.FC<{ m: PrintMonth; ink: PrintInk; lang: PrintLang; width: number; height: number }> = ({ m, ink, lang, width, height }) => {
  const headH = 30;
  const noteH = 13;
  const rowH = Math.floor((height - headH - noteH - 4) / 7);
  const dayW = 70;
  const colW = (width - dayW - 4) / 8;
  const times = m.choghaTimes;
  return (
    <div data-print-part="choghadiya" style={{ width, height, flexShrink: 0, boxSizing: 'border-box', border: `1.5px solid ${ink.main}`, borderRadius: 10, overflow: 'hidden', color: ink.text, background: '#ffffff' }}>
      <div style={{ display: 'flex', height: headH, background: ink.main, color: '#ffffff', textAlign: 'center' }}>
        <div style={{ width: dayW, fontSize: 11, lineHeight: `${headH}px`, fontWeight: 800 }}>{tri(lang, 'ଚୌଘଡ଼ିଆ', 'चौघड़िया', 'Choghadiya')}</div>
        {m.partNums.map((n, i) => (
          <div key={i} style={{ width: colW, overflow: 'hidden' }}>
            <div style={{ fontSize: 10, lineHeight: '14px', fontWeight: 800 }}>{n}</div>
            <div style={{ fontSize: 9, lineHeight: '14px', color: '#ffe9b0', whiteSpace: 'nowrap' }}>{times?.starts[i] ?? ''}</div>
          </div>
        ))}
      </div>
      {m.chogha.map((r, i) => (
        <div key={r.wd} style={{ display: 'flex', height: rowH, lineHeight: `${rowH}px`, fontSize: 10.5, background: i % 2 ? ink.tint : '#ffffff' }}>
          <div style={{ width: dayW, textAlign: 'center', fontWeight: 800, color: r.wd === 0 ? ink.red : ink.main, whiteSpace: 'nowrap', overflow: 'hidden' }}>{m.weekdays[r.wd]}</div>
          {r.slots.map((s, j) => (
            <div key={j} style={{ width: colW, textAlign: 'center', fontWeight: 700, color: NATURE_COLOR[s.nature], whiteSpace: 'nowrap', overflow: 'hidden', fontSize: fitLine(s.name, colW - 4, 10.5, 8, 700) }}>{s.name}</div>
          ))}
        </div>
      ))}
      <div style={{ height: noteH, lineHeight: `${noteH}px`, fontSize: 8.5, textAlign: 'center', color: '#6b5b4b', whiteSpace: 'nowrap', overflow: 'hidden' }}>
        {times
          ? tri(
              lang,
              `ସମୟ ${times.date} ତାରିଖର; ପ୍ରତି ଭାଗ ସୂର୍ଯ୍ୟୋଦୟରୁ ଦିନମାନର ଆଠ ଭାଗରୁ ଏକ ଭାଗ`,
              `समय ${times.date} तारीख़ के; हर भाग सूर्योदय से दिनमान का आठवाँ हिस्सा`,
              `Times are for the ${times.date}th; each part is one eighth of daylight from sunrise`
            )
          : ''}
      </div>
    </div>
  );
};

const FactsStrip: React.FC<{ facts: [string, string][]; ink: PrintInk; lang: PrintLang; width: number }> = ({ facts, ink, lang, width }) => {
  const text = facts.map(([k, v]) => `${k}: ${v}`).join('   ·   ');
  const legendW = 150;
  return (
    <div style={{ width, height: 24, display: 'flex', alignItems: 'center', boxSizing: 'border-box', borderRadius: 8, border: `1.5px solid ${ink.gold}`, background: '#ffffff', padding: '0 10px', whiteSpace: 'nowrap', overflow: 'hidden', color: ink.text }}>
      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', fontSize: fitLine(text, width - 24 - legendW, 11, 7.5, 600), fontWeight: 600 }}>{text}</span>
      <span style={{ width: legendW, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 6, fontSize: 9.5, color: '#6b4a2a' }}>
        <Kalash size={11} color={ink.gold} />
        {tri(lang, 'ବିବାହ', 'विवाह', 'Wedding')}
        <HouseMark size={10} color={ink.main} />
        {tri(lang, 'ଗୃହ', 'गृह', 'Home')}
        <Leaf size={10} />
        {tri(lang, 'ଏକାଦଶୀ', 'एकादशी', 'Ekadashi')}
      </span>
    </div>
  );
};

const NotesBox: React.FC<{ ink: PrintInk; lang: PrintLang; width: number; height: number }> = ({ ink, lang, width, height }) => {
  const lines = Math.max(1, Math.floor((height - 18) / 18));
  return (
    <div data-print-part="notes" style={{ ...box(ink, width, height), padding: '3px 10px' }}>
      <div style={{ fontSize: 11, lineHeight: '14px', fontWeight: 800, color: ink.main }}>{tri(lang, 'ଟିପ୍ପଣୀ', 'नोट्स', 'Notes')}</div>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} style={{ height: 18, borderBottom: '1px dashed #c9b79c' }} />
      ))}
    </div>
  );
};

/** Height the bottom part of a style takes. */
const BOTTOM_H: Record<PrintStyle['bottom'], number> = { lists: 150, kaal: 150, choghadiya: 170 + GAP + 24, notes: 122 + GAP + 54 };

/** Facts listed under the grid for a style. */
function factsFor(style: PrintStyle, m: PrintMonth, lang: PrintLang): [string, string][] {
  const ek: [string, string] = [tri(lang, 'ଏକାଦଶୀ', 'एकादशी', 'Ekadashi'), m.ekadashi || '—'];
  const wed: [string, string] = [tri(lang, 'ବିବାହ', 'विवाह', 'Wedding'), m.wedding || '—'];
  const home: [string, string] = [tri(lang, 'ଗୃହ ପ୍ରବେଶ', 'गृह प्रवेश', 'Housewarming'), m.housewarming || '—'];
  if (style.id === 'punjabi') {
    return [
      [tri(lang, 'ସଂଗ୍ରାନ୍ଦ', 'संगरांद', 'Sangrand'), m.solarStarts || '—'],
      [tri(lang, 'ପୂରନମାସୀ', 'पूरनमाशी', 'Puranmashi'), m.purnima || '—'],
      [tri(lang, 'ମସ୍ୟା', 'मस्या', 'Masya'), m.amavasya || '—'],
      ek,
      wed,
    ];
  }
  const moons: [string, string][] = [
    [tri(lang, 'ପୂର୍ଣ୍ଣିମା', 'पूर्णिमा', 'Purnima'), m.purnima || '—'],
    [tri(lang, 'ଅମାବାସ୍ୟା', 'अमावस्या', 'Amavasya'), m.amavasya || '—'],
  ];
  if (style.solarBox && m.solarStarts && style.id !== 'odia') {
    return [wed, home, [tri(lang, 'ନୂଆ ମାସ', 'नया मास', 'New month'), m.solarStarts], ek, ...moons];
  }
  return [wed, home, ek, ...moons];
}

// ── The top of the page ─────────────────────────────────────────────────────
const ARCH_W = 440;
const Header: React.FC<{ m: PrintMonth; ink: PrintInk; lang: PrintLang; place: string; picture: string; height: number; brand: boolean }> = ({ m, ink, lang, place, picture, height, brand }) => {
  const w = INNER_W - ARCH_W - 12;
  const roomy = height >= 226;
  const big = m.local ? m.local.months[m.month] : m.monthName;
  const second = m.local ? `${m.monthName} ${m.yearNum}` : m.yearNum;
  const firstSolar = m.days.find((d) => d.newMonth);
  const solarNote = firstSolar ? tri(lang, `${firstSolar.newMonth} ${firstSolar.num}ରୁ`, `${firstSolar.newMonth} ${firstSolar.num} से`, `${firstSolar.newMonth} from ${firstSolar.num}`) : '';
  const kick = height >= 240 && brand;
  const spanLine = solarNote ? `${m.regionalSpan} · ${solarNote}` : m.regionalSpan;
  const textH = (kick ? 15 : 0) + (roomy ? 52 : 44) + (roomy ? 36 : 30) + 17 + 15;
  const miniH = height - textH - 4;
  const letters = weekdayLetters(m.weekdays);
  const bigSize = fitLine(big, w, roomy ? 42 : 36, 22, 800);
  return (
    <div style={{ display: 'flex', gap: 12, height }}>
      <ArchPicture src={picture} width={ARCH_W} height={height} picW={PICTURE_BOX.regional.w} picH={PICTURE_BOX.regional.h} ink={ink} />
      <div style={{ width: w, display: 'flex', flexDirection: 'column', gap: 0, overflow: 'hidden' }}>
        {kick && (
          <div style={{ height: 15, lineHeight: '15px', fontSize: 10.5, fontWeight: 700, color: ink.gold, whiteSpace: 'nowrap', overflow: 'hidden' }}>
            {tri(lang, `ଦିବ୍ୟଜ୍ୟୋତି ପାଞ୍ଜି · ${place}`, `दिव्यज्योति पंचांग · ${place}`, `DivyaJyoti Panchang · ${place}`)}
          </div>
        )}
        <div style={{ height: roomy ? 52 : 44, lineHeight: `${roomy ? 52 : 44}px`, fontFamily: DATE_FONT, fontSize: bigSize, fontWeight: 800, color: ink.main, whiteSpace: 'nowrap' }}>{big}</div>
        <div style={{ height: roomy ? 36 : 30, lineHeight: `${roomy ? 36 : 30}px`, fontFamily: DATE_FONT, fontSize: fitLine(second, w, roomy ? 32 : 26, 16, 800), fontWeight: 800, color: m.local ? ink.text : ink.gold, whiteSpace: 'nowrap' }}>{second}</div>
        <div style={{ height: 17, lineHeight: '17px', fontSize: fitLine(spanLine, w, 12.5, 8, 700), fontWeight: 700, color: ink.red, whiteSpace: 'nowrap', overflow: 'hidden' }}>{spanLine}</div>
        <div style={{ height: 15, lineHeight: '15px', fontSize: fitLine(m.era, w, 11, 7.5), color: '#6b4a2a', whiteSpace: 'nowrap', overflow: 'hidden' }}>{m.era}</div>
        {miniH >= 70 && (
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <MiniMonthBox mini={m.prev} letters={letters} ink={ink} width={(w - 8) / 2} height={miniH} size={miniH < 84 ? 8.5 : 9.5} />
            <MiniMonthBox mini={m.next} letters={letters} ink={ink} width={(w - 8) / 2} height={miniH} size={miniH < 84 ? 8.5 : 9.5} />
          </div>
        )}
      </div>
    </div>
  );
};

// ── The page ────────────────────────────────────────────────────────────────
export const RegionalPage: React.FC<MonthPageProps & { style: PrintStyle }> = ({ m, ink, lang, owner, place, picture, style, show: own }) => {
  const show = own ?? defaultShow(style);
  const weeks = printWeeks(m.days);
  const band = 96;
  const bottomH = BOTTOM_H[style.bottom];
  const weekH = m.local ? 36 : 26;
  // Column: motif, header, weekdays, grid, bottom part, name band, source line, motif
  const fixed = MOTIF_TOP + weekH + 3 + bottomH + 13 + MOTIF_BOTTOM + GAP * 6 + bandSpace(owner, band);
  const headH = Math.max(196, Math.min(260, INNER_H - fixed - weeks.length * 104));
  const rowH = Math.floor((INNER_H - fixed - headH) / weeks.length);
  const colW = INNER_W / 7;
  const facts = factsFor(style, m, lang);
  const family = show.family && m.days.some((d) => d.family.length > 0);
  const legend = [
    ...(show.nakshatra && style.cell !== 'tithi' ? [tri(lang, '★ ନୀଳ ଧାଡ଼ି = ସେଦିନର ନକ୍ଷତ୍ର', '★ नीली पंक्ति = उस दिन का नक्षत्र', '★ Blue line = the day’s Nakshatra')] : []),
    ...(style.solarBox ? [tri(lang, 'ଛୋଟ ଘରେ ଅଙ୍କ = ସୌର ମାସର ଦିନ', 'छोटे घेरे का अंक = सौर मास का दिन', 'Small box = day of the solar month')] : []),
  ];
  const kaalW = 470;
  let bottom: React.ReactNode;
  if (style.bottom === 'kaal') {
    bottom = (
      <div style={{ display: 'flex', gap: 8, height: bottomH }}>
        <KaalTable m={m} ink={ink} lang={lang} width={kaalW} height={bottomH} />
        <FestBox m={m} ink={ink} lang={lang} width={INNER_W - kaalW - 8} height={bottomH} legend={legend} />
      </div>
    );
  } else if (style.bottom === 'choghadiya') {
    bottom = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: GAP, height: bottomH }}>
        <ChoghaTable m={m} ink={ink} lang={lang} width={INNER_W} height={170} />
        <FactsStrip facts={facts} ink={ink} lang={lang} width={INNER_W} />
      </div>
    );
  } else if (style.bottom === 'notes') {
    bottom = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: GAP, height: bottomH }}>
        <ThreeBoxes m={m} ink={ink} lang={lang} facts={facts} height={122} family={family} />
        <NotesBox ink={ink} lang={lang} width={INNER_W} height={54} />
      </div>
    );
  } else {
    bottom = <ThreeBoxes m={m} ink={ink} lang={lang} facts={facts} height={bottomH} family={family} />;
  }
  const ghost = (text: string, c: number, key: string) => (
    <div key={key} style={{ width: colW, height: rowH, boxSizing: 'border-box', borderRight: c < 6 ? `1.5px solid ${ink.gold}` : 'none', borderTop: `1.5px solid ${ink.gold}`, background: '#f6efe2', padding: '2px 5px' }}>
      <div style={{ fontFamily: DATE_FONT, fontSize: 21, lineHeight: '28px', fontWeight: 700, color: '#cdbb9c' }}>{text}</div>
    </div>
  );
  return (
    <div data-print-page="regional" data-print-style={style.id} style={{ ...page, padding: EDGE, color: ink.text }}>
      <div style={{ width: PAGE_W - EDGE * 2, height: PAGE_H - EDGE * 2, boxSizing: 'border-box', border: `${FRAME}px solid ${ink.main}`, borderRadius: 10, padding: PAD, display: 'flex', flexDirection: 'column', gap: GAP, overflow: 'hidden', background: PAPER, boxShadow: `inset 0 0 0 1.5px ${ink.gold}` }}>
        <Motif id={style.id} w={INNER_W} h={MOTIF_TOP} ink={ink} />
        <Header m={m} ink={ink} lang={lang} place={place} picture={picture} height={headH} brand={owner.kind !== 'shop'} />
        <div style={{ display: 'flex', gap: 3, height: weekH }}>
          {m.weekdays.map((w, i) => (
            <div key={w} style={{ width: colW - 3, borderRadius: 7, background: i === 0 ? ink.red : ink.main, color: '#ffffff', textAlign: 'center', overflow: 'hidden', whiteSpace: 'nowrap', paddingTop: m.local ? 3 : 0, boxSizing: 'border-box' }}>
              <div style={{ fontSize: 12.5, lineHeight: m.local ? '16px' : `${weekH}px`, fontWeight: 800 }}>{w}</div>
              {m.local && <div style={{ fontSize: 10.5, lineHeight: '14px', fontWeight: 600, color: '#ffe3a8' }}>{m.local.weekdays[i]}</div>}
            </div>
          ))}
        </div>
        <div style={{ border: `1.5px solid ${ink.gold}`, borderRadius: 6, overflow: 'hidden', background: '#ffffff' }}>
          {weeks.map((week, r) => (
            <div key={r} style={{ display: 'flex', height: rowH }}>
              {week.map((d, c) => {
                if (!d) {
                  const lead = r === 0 ? m.lead[c] : undefined;
                  const trail = r === weeks.length - 1 ? m.trail[c - (7 - m.trail.length)] : undefined;
                  return ghost(lead ?? trail ?? '', c, `g${c}`);
                }
                const tint = d.holidayName ? '#fdecea' : d.wd === 0 ? ink.tint : '#ffffff';
                return (
                  <div key={c} style={{ position: 'relative', width: colW, height: rowH, boxSizing: 'border-box', borderTop: r ? `1.5px solid ${ink.gold}` : 'none', borderRight: c < 6 ? `1.5px solid ${ink.gold}` : 'none', padding: '2px 5px', background: tint, overflow: 'hidden' }}>
                    <RegionalCell d={d} style={style} show={show} ink={ink} lang={lang} room={rowH - 4} width={colW - 12} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {bottom}
        <NameBand owner={owner} ink={ink} lang={lang} height={band} width={INNER_W} />
        <Source lang={lang} place={place} />
        <Motif id={style.id} w={INNER_W} h={MOTIF_BOTTOM} ink={ink} />
      </div>
    </div>
  );
};
