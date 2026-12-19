// The "State style" page: the month laid out the way wall calendars are usually printed in the
// reader's region (see PRINT_STYLES in calendarPrint.ts). Every value comes from the Panchang engine;
// the border motifs are drawn here by the app and copy no printer's design.
import React from 'react';
import {
  EDGE, GAP, Heading, Lists, Moon, NameBand, Names, PAGE_H, PAGE_W, PICTURE_BOX, Picture, Source,
  bandSpace, fitLine, page, tri, type MonthPageProps,
} from './CalendarPrintPages';
import { printWeeks, type PrintDay, type PrintInk, type PrintLang, type PrintMonth, type PrintStyle, type PrintStyleId } from './calendarPrint';

const FRAME = 3;
const PAD = 5;
/** Width inside the coloured frame. */
export const INNER_W = PAGE_W - EDGE * 2 - FRAME * 2 - PAD * 2;
const INNER_H = PAGE_H - EDGE * 2 - FRAME * 2 - PAD * 2;
const MOTIF_TOP = 22;
const MOTIF_BOTTOM = 14;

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
const RegionalCell: React.FC<{ d: PrintDay; style: PrintStyle; ink: PrintInk; room: number; width: number }> = ({ d, style, ink, room, width }) => {
  const roomy = room >= 72;
  // The North Indian wall calendar is read from across the room: its dates are the largest
  const big = style.id === 'north' && room >= 66;
  const top = big ? 42 : 36;
  const both = style.cell === 'both';
  const infoSize = both ? (roomy ? 11 : 10) : roomy ? 12.5 : 11;
  const infoH = Math.round(infoSize * 1.28);
  const info = both ? [d.tithi, d.nakshatra] : [style.cell === 'nakshatra' ? d.nakshatra : d.tithi];
  const box = style.solarBox && d.regional;
  const nameSize = roomy ? 11 : 10;
  return (
    <>
      <div style={{ display: 'flex', height: top, gap: 4 }}>
        <div style={{ fontSize: big ? 40 : 32, lineHeight: `${top}px`, fontWeight: 800, color: d.holiday ? ink.red : ink.text }}>{d.num}</div>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, paddingTop: 3 }}>
          {box && (
            <div style={{ minWidth: 18, height: 19, lineHeight: '17px', padding: '0 4px', boxSizing: 'border-box', textAlign: 'center', fontSize: 13, fontWeight: 800, color: ink.main, border: `1.5px solid ${ink.gold}`, borderRadius: 4, background: ink.tint, whiteSpace: 'nowrap' }}>{d.regional}</div>
          )}
          {d.moon && <Moon kind={d.moon} size={12} />}
        </div>
      </div>
      {info.map((line, i) => (
        <div key={i} style={{ fontSize: fitLine(line, width, infoSize, 8.5), lineHeight: `${infoH}px`, height: infoH, color: i || style.cell === 'nakshatra' ? STAR_BLUE : '#4b3b2d', fontWeight: i || style.cell === 'nakshatra' ? 600 : 500, whiteSpace: 'nowrap', overflow: 'hidden' }}>
          {line}
        </div>
      ))}
      <Names names={d.names} lines={Math.max(1, Math.floor((room - top - infoH * info.length) / Math.round(nameSize * 1.28)))} size={nameSize} width={width} color={ink.red} />
    </>
  );
};

// ── Bottom parts ────────────────────────────────────────────────────────────
const FestList: React.FC<{ m: PrintMonth; ink: PrintInk; width: number; height: number }> = ({ m, ink, width, height }) => {
  const rows = Math.max(1, Math.floor((height - 12) / 16));
  const cols = m.festivals.length <= rows ? [m.festivals] : [m.festivals.slice(0, rows), m.festivals.slice(rows, rows * 2)];
  const textW = (cols.length > 1 ? (width - 20 - 8) / 2 : width - 20) - 22 - 2;
  return (
    <div style={{ width, height, flexShrink: 0, display: 'flex', gap: 8, borderRadius: 8, background: ink.tint, border: `1px solid ${ink.gold}`, padding: '5px 10px', boxSizing: 'border-box', overflow: 'hidden', fontSize: 11, lineHeight: '16px', color: ink.text }}>
      {cols.filter((c) => c.length).map((c, i) => (
        <div key={i} style={{ flex: 1, minWidth: 0 }}>
          {c.map((f, j) => (
            <div key={j} style={{ height: 16, whiteSpace: 'nowrap', overflow: 'hidden', color: f.holiday ? ink.red : ink.text, fontWeight: f.holiday ? 700 : 500 }}>
              <span style={{ display: 'inline-block', width: 22, fontWeight: 800 }}>{f.num}</span>
              <span style={{ fontSize: fitLine(f.text, textW, 11, 7.5, f.holiday ? 700 : 500) }}>{f.text}</span>
            </div>
          ))}
        </div>
      ))}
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
    <div data-print-part="kaal" style={{ width, height, flexShrink: 0, boxSizing: 'border-box', border: `1px solid ${ink.main}`, borderRadius: 8, overflow: 'hidden', color: ink.text }}>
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
    <div data-print-part="choghadiya" style={{ width, height, flexShrink: 0, boxSizing: 'border-box', border: `1px solid ${ink.main}`, borderRadius: 8, overflow: 'hidden', color: ink.text }}>
      <div style={{ display: 'flex', height: headH, background: ink.main, color: '#ffffff', textAlign: 'center' }}>
        <div style={{ width: dayW, fontSize: 11, lineHeight: `${headH}px`, fontWeight: 800 }}>{tri(lang, 'ଚୌଘଡ଼ିଆ', 'चौघड़िया', 'Choghadiya')}</div>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} style={{ width: colW, overflow: 'hidden' }}>
            <div style={{ fontSize: 10, lineHeight: '14px', fontWeight: 800 }}>{i + 1}</div>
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

const FactsStrip: React.FC<{ facts: [string, string][]; ink: PrintInk; width: number }> = ({ facts, ink, width }) => {
  const text = facts.map(([k, v]) => `${k}: ${v}`).join('   ·   ');
  return (
    <div style={{ width, height: 24, lineHeight: '22px', boxSizing: 'border-box', borderRadius: 6, border: `1px solid ${ink.gold}`, background: ink.tint, padding: '0 10px', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', color: ink.text, fontSize: fitLine(text, width - 24, 11, 7.5, 600), fontWeight: 600 }}>
      {text}
    </div>
  );
};

const NotesBox: React.FC<{ ink: PrintInk; lang: PrintLang; width: number; height: number }> = ({ ink, lang, width, height }) => {
  const lines = Math.max(1, Math.floor((height - 18) / 18));
  return (
    <div data-print-part="notes" style={{ width, height, boxSizing: 'border-box', borderRadius: 8, border: `1px solid ${ink.gold}`, padding: '3px 10px', overflow: 'hidden' }}>
      <div style={{ fontSize: 11, lineHeight: '14px', fontWeight: 800, color: ink.main }}>{tri(lang, 'ଟିପ୍ପଣୀ', 'नोट्स', 'Notes')}</div>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} style={{ height: 18, borderBottom: '1px dashed #c9b79c' }} />
      ))}
    </div>
  );
};

/** Height the bottom part of a style takes. */
const BOTTOM_H: Record<PrintStyle['bottom'], number> = { lists: 110, kaal: 140, choghadiya: 170 + GAP + 24, notes: 110 + GAP + 56 };

/** Facts listed under the grid for a style. */
function factsFor(style: PrintStyle, m: PrintMonth, lang: PrintLang): [string, string][] {
  const ek: [string, string] = [tri(lang, 'ଏକାଦଶୀ', 'एकादशी', 'Ekadashi'), m.ekadashi || '—'];
  const wed: [string, string] = [tri(lang, 'ବିବାହ ମୁହୂର୍ତ୍ତ', 'विवाह मुहूर्त', 'Wedding days'), m.wedding || '—'];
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
  if (style.solarBox && m.solarStarts) {
    // In Odisha the Sankranti day is day 1 of the solar month; elsewhere it is simply the new month's first day
    const label = style.id === 'odia' ? tri(lang, 'ସଂକ୍ରାନ୍ତି', 'संक्रांति', 'Sankranti') : tri(lang, 'ନୂଆ ମାସ', 'नया मास', 'New month');
    return [[label, m.solarStarts], ek, ...moons, wed];
  }
  return [ek, ...moons, wed, home];
}

// ── The page ────────────────────────────────────────────────────────────────
export const RegionalPage: React.FC<MonthPageProps & { style: PrintStyle }> = ({ m, ink, lang, owner, place, picture, style }) => {
  const weeks = printWeeks(m.days);
  const band = 96;
  const picH = PICTURE_BOX.regional.h;
  const bottomH = BOTTOM_H[style.bottom];
  // The page is a column of: motif, picture, heading, grid, bottom part, name band, source line, motif
  const fixed = MOTIF_TOP + picH + 66 + 30 + bottomH + 13 + MOTIF_BOTTOM + GAP * 6 + bandSpace(owner, band);
  const rowH = Math.floor((INNER_H - fixed) / weeks.length);
  const colW = INNER_W / 7;
  const facts = factsFor(style, m, lang);
  const kaalW = 470;
  let bottom: React.ReactNode;
  if (style.bottom === 'kaal') {
    bottom = (
      <div style={{ display: 'flex', gap: 8, height: bottomH }}>
        <KaalTable m={m} ink={ink} lang={lang} width={kaalW} height={bottomH} />
        <FestList m={m} ink={ink} width={INNER_W - kaalW - 8} height={bottomH} />
      </div>
    );
  } else if (style.bottom === 'choghadiya') {
    bottom = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: GAP, height: bottomH }}>
        <ChoghaTable m={m} ink={ink} lang={lang} width={INNER_W} height={170} />
        <FactsStrip facts={facts} ink={ink} width={INNER_W} />
      </div>
    );
  } else if (style.bottom === 'notes') {
    bottom = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: GAP, height: bottomH }}>
        <Lists m={m} ink={ink} lang={lang} height={110} facts={facts} width={INNER_W} />
        <NotesBox ink={ink} lang={lang} width={INNER_W} height={56} />
      </div>
    );
  } else {
    bottom = <Lists m={m} ink={ink} lang={lang} height={bottomH} facts={facts} width={INNER_W} />;
  }
  return (
    <div data-print-page="regional" data-print-style={style.id} style={{ ...page, padding: EDGE, color: ink.text }}>
      <div style={{ width: PAGE_W - EDGE * 2, height: PAGE_H - EDGE * 2, boxSizing: 'border-box', border: `${FRAME}px solid ${ink.main}`, borderRadius: 10, padding: PAD, display: 'flex', flexDirection: 'column', gap: GAP, overflow: 'hidden', boxShadow: `inset 0 0 0 1.5px ${ink.gold}` }}>
        <Motif id={style.id} w={INNER_W} h={MOTIF_TOP} ink={ink} />
        <Picture src={picture} h={picH} gold={ink.gold} w={INNER_W} />
        <Heading m={m} ink={ink} />
        <div style={{ border: `1px solid ${ink.main}`, borderRadius: 8, overflow: 'hidden' }}>
          <div style={{ display: 'flex', background: ink.tint, height: 28 }}>
            {m.weekdays.map((w, i) => (
              <div key={w} style={{ width: colW, textAlign: 'center', lineHeight: '28px', fontWeight: 800, fontSize: 13, color: i === 0 ? ink.red : ink.main, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {w}
                {m.local && m.local.weekdays[i] !== w && <span style={{ fontSize: 11, fontWeight: 600, color: ink.text }}> {m.local.weekdays[i]}</span>}
              </div>
            ))}
          </div>
          {weeks.map((week, r) => (
            <div key={r} style={{ display: 'flex', height: rowH }}>
              {week.map((d, c) => (
                <div key={c} style={{ width: colW, height: rowH, boxSizing: 'border-box', borderTop: `1px solid ${ink.gold}`, borderLeft: c ? `1px solid ${ink.gold}` : 'none', padding: '2px 5px', background: d?.holiday ? ink.tint : '#ffffff', overflow: 'hidden' }}>
                  {d && <RegionalCell d={d} style={style} ink={ink} room={rowH - 4} width={colW - 12} />}
                </div>
              ))}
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

