// The "Name and advert" page: a wall calendar given away in someone's name. The name stands large on
// top, the month has a wide band with the eras and the Sun's times, weekdays run down the left side,
// a festival column stands on the right and the advert, a table of the region or ruled lines below.
// Only this general order is common to such calendars: every drawing here is the app's own, and every
// value comes from the Panchang engine for the chosen place.
import React from 'react';
import { OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';
import { serviceLines } from '../../core/print/printShops';
import { EDGE, FestColumns, Names, PAGE_H, PAGE_W, PICTURE_BOX, Source, fitLine, page, tri, wrapLines, type MonthPageProps, type PrintOwner } from './CalendarPrintPages';
import { DATE_FONT, FAMILY_COLOR, Heart, HouseMark, Kalash, Leaf, MiniMonthBox, MoonPhase, SunMark, weekdayLetters } from './CalendarPrintArt';
import { ChoghaTable, KaalTable, Motif, NotesBox } from './CalendarPrintRegional';
import { WEEKDAYS_EN, defaultShow, fiveColumns, type PrintDay, type PrintInk, type PrintLang, type PrintMonth, type PrintShow, type PrintStyle } from './calendarPrint';

const FRAME = 5;
const LINE = 2;
const PAD = 5;
const GAP = 5;
const EDGE_OUT = EDGE - 6;
const W = PAGE_W - EDGE_OUT * 2 - (FRAME + LINE + PAD) * 2;
const H = PAGE_H - EDGE_OUT * 2 - (FRAME + LINE + PAD) * 2;
const HEAD_H = PICTURE_BOX.agent.h;
const BAND_H = 78;
const STRIP_H = 22;
const DAYS_H = 26;
const SOURCE_H = 13;
const MOTIF_H = 12;
const PANEL_W = 166;
const DAY_W = 66;
/** Marigold strip under the month: the same in every colour, dark words on it. */
const MARIGOLD = '#ffdc73';
const DARK = '#2b1a12';
const STAR_BLUE = '#1f5f7a';

// ── Drawings of the empty boxes ─────────────────────────────────────────────
const petals = (n: number, from: number, to: number, cx: number, cy: number, len: number, wide: number, fill: string, key: string) =>
  Array.from({ length: n }, (_, i) => {
    const a = from + ((to - from) * i) / Math.max(1, n - 1);
    return <path key={`${key}${i}`} d={`M0,0 C${-wide},${-len * 0.45} ${-wide * 0.6},${-len * 0.85} 0,${-len} C${wide * 0.6},${-len * 0.85} ${wide},${-len * 0.45} 0,0Z`} fill={fill} stroke="#ffffff" strokeWidth={0.7} transform={`translate(${cx} ${cy}) rotate(${a})`} />;
  });
const flame = (x: number, y: number, k = 1) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0,0 C-7,-6 -5,-13 0,-22 C5,-13 7,-6 0,0Z" fill="#f59e0b" />
    <path d="M0,-1 C-3,-5 -2.500,-9 0,-14 C2.500,-9 3,-5 0,-1Z" fill="#fff3b0" />
  </g>
);
const DRAWINGS: ReadonlyArray<(ink: PrintInk) => React.ReactNode> = [
  // Lotus on water
  () => (
    <>
      <path d="M8,64 Q20,59 32,64 T56,64 T92,64" fill="none" stroke="#7fb8c9" strokeWidth={2} />
      <path d="M18,71 Q30,67 42,71 T66,71 T84,71" fill="none" stroke="#a9d3df" strokeWidth={2} />
      {petals(7, -78, 78, 50, 60, 36, 9, '#f4a6bd', 'a')}
      {petals(5, -48, 48, 50, 60, 40, 9, '#ec6f95', 'b')}
      {petals(3, -18, 18, 50, 60, 38, 8, '#d9466f', 'c')}
    </>
  ),
  // Diya
  (ink) => (
    <>
      <circle cx={50} cy={32} r={23} fill="#fff1c4" />
      {flame(50, 48, 1.35)}
      <path d="M20,47 C26,66 40,70 50,70 C60,70 74,66 80,47 C68,53 60,53 50,53 C40,53 32,53 20,47Z" fill={ink.main} />
      <path d="M27,55 Q50,65 73,55" fill="none" stroke="#ffd873" strokeWidth={1.8} strokeDasharray="2 3" />
      <ellipse cx={50} cy={72} rx={13} ry={3} fill={ink.gold} />
    </>
  ),
  // Kalash with mango leaves and coconut
  (ink) => (
    <>
      {[-62, -36, 36, 62].map((a) => <path key={a} d="M0,0 C-6,-9 -5,-19 0,-27 C5,-19 6,-9 0,0Z" fill="#2f7d3f" transform={`translate(50 34) rotate(${a})`} />)}
      <path d="M50,6 C61,13 62,26 50,34 C38,26 39,13 50,6Z" fill="#9a5a24" />
      <path d="M38,34h24l-3,6h-18z" fill={ink.gold} />
      <path d="M41,40h18c14,5 17,15 12,23c-4,6 -11,8 -21,8s-17,-2 -21,-8c-5,-8 -2,-18 12,-23z" fill={ink.gold} />
      <path d="M50,46v17M42,54h16M44,48c0,6 12,6 12,12M56,48c0,6 -12,6 -12,12" stroke={ink.main} strokeWidth={1.8} fill="none" />
    </>
  ),
  // Peacock feather
  () => (
    <>
      <path d="M22,74 Q38,50 54,34" fill="none" stroke="#5b7a2c" strokeWidth={2} />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${24 + i * 3.2},${71 - i * 4.2} q${-10 + i * 0.4},-3 ${-13 + i * 0.5},-11`} fill="none" stroke="#6f9a3a" strokeWidth={1.2} />)}
      {Array.from({ length: 9 }, (_, i) => <path key={`r${i}`} d={`M${26 + i * 3.200},${69 - i * 4.200} q8,2 14,-3`} fill="none" stroke="#6f9a3a" strokeWidth={1.2} />)}
      <ellipse cx={60} cy={27} rx={15} ry={20} fill="#7aa23f" transform="rotate(38 60 27)" />
      <ellipse cx={60} cy={27} rx={11} ry={15} fill="#c98d14" transform="rotate(38 60 27)" />
      <ellipse cx={60} cy={28} rx={8} ry={10.500} fill="#1497a3" transform="rotate(38 60 28)" />
      <ellipse cx={59} cy={29} rx={4.500} ry={6} fill="#1b2f7a" transform="rotate(38 59 29)" />
    </>
  ),
  // Rangoli
  (ink) => (
    <>
      {petals(8, 0, 315, 50, 40, 33, 8, ink.gold, 'a')}
      {petals(8, 22.5, 337.5, 50, 40, 25, 6, ink.red, 'b')}
      {petals(8, 0, 315, 50, 40, 15, 4.500, '#ffffff', 'c')}
      <circle cx={50} cy={40} r={5} fill={ink.main} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = ((i * 45 + 22.5) * Math.PI) / 180;
        return <circle key={i} cx={50 + Math.sin(a) * 33} cy={40 - Math.cos(a) * 33} r={2.200} fill={ink.main} />;
      })}
    </>
  ),
  // Marigold string with a bell
  (ink) => (
    <>
      <path d="M8,12 Q50,46 92,12" fill="none" stroke="#2f7d3f" strokeWidth={2} />
      {Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        const x = 8 + 84 * t;
        const y = 12 + 34 * 2 * t * (1 - t);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={6} fill={i % 2 ? '#ea6a12' : '#f7a81b'} />
            <circle cx={x} cy={y} r={2.400} fill="#fff0b8" />
          </g>
        );
      })}
      <path d="M50,34v7" stroke={ink.main} strokeWidth={2} />
      <path d="M50,41c10,0 10,14 15,20h-30c5,-6 5,-20 15,-20z" fill={ink.gold} />
      <circle cx={50} cy={65} r={3.500} fill={ink.main} />
    </>
  ),
];
const Drawing: React.FC<{ n: number; w: number; h: number; ink: PrintInk }> = ({ n, w, h, ink }) => {
  const k = Math.min(w / 100, h / 80);
  return (
    <svg width={Math.round(100 * k)} height={Math.round(80 * k)} viewBox="0 0 100 80" style={{ display: 'block' }} data-print-drawing={n % DRAWINGS.length}>
      {DRAWINGS[n % DRAWINGS.length](ink)}
    </svg>
  );
};

/** The frame of a day box: cut corners with a small flower in each. */
const BoxFrame: React.FC<{ w: number; h: number; fill: string; line: string; flower: string }> = ({ w, h, fill, line, flower }) => {
  const n = 7;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0, display: 'block' }}>
      <path d={`M${n + 1},1.500H${w - n - 1}A${n},${n} 0 0 0 ${w - 1.5},${n + 1}V${h - n - 1}A${n},${n} 0 0 0 ${w - n - 1},${h - 1.5}H${n + 1}A${n},${n} 0 0 0 1.500,${h - n - 1}V${n + 1}A${n},${n} 0 0 0 ${n + 1},1.500Z`} fill={fill} stroke={line} strokeWidth={1.3} />
      {[[2.6, 2.6], [w - 2.6, 2.6], [2.6, h - 2.6], [w - 2.6, h - 2.6]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={2.200} fill={flower} />)}
    </svg>
  );
};

// ── The name on top ─────────────────────────────────────────────────────────
const Head: React.FC<{ owner: PrintOwner; ink: PrintInk; lang: PrintLang; picture: string; place: string }> = ({ owner, ink, lang, picture, place }) => {
  const shop = owner.kind === 'shop' ? owner.shop : null;
  const side = HEAD_H - 20;
  const sideW = side + 16;
  const name = shop ? shop.name.trim() || tri(lang, 'ଆପଣଙ୍କ ନାମ', 'आपका नाम', 'Your name') : owner.kind === 'home' ? owner.family.trim() : '';
  const plateW = W - sideW * 2 - 4;
  const inner = plateW - 28;
  const lines: { key: string; text: string; size: number; h: number; weight: number; color: string }[] = [];
  if (shop) {
    const phone = shop.phone.trim();
    const more = [shop.line.trim(), shop.address.trim(), phone].filter(Boolean).length;
    const nameH = more > 2 ? 42 : 54;
    const nameLines = [...(more > 2 ? [] : [42, 39]), 36, 33, 30, 28].find((s) => wrapLines(name, inner, s, 800) === 1);
    lines.push({ key: 'n', text: name, size: nameLines ?? fitLine(name, inner, 28, 17, 800), h: nameH, weight: 800, color: ink.main });
    if (shop.line.trim()) lines.push({ key: 'l', text: shop.line, size: fitLine(shop.line, inner, 18, 10, 700), h: 22, weight: 700, color: ink.red });
    if (shop.address.trim()) lines.push({ key: 'a', text: shop.address, size: fitLine(shop.address, inner, 14.5, 9, 600), h: 18, weight: 600, color: DARK });
    if (phone) lines.push({ key: 'p', text: phone, size: fitLine(phone, inner, 20, 12, 800), h: 24, weight: 800, color: ink.main });
  } else if (name) {
    lines.push({ key: 'n', text: name, size: fitLine(name, inner, 40, 16, 800), h: 60, weight: 800, color: ink.main });
    lines.push({ key: 'l', text: place, size: 15, h: 22, weight: 600, color: DARK });
  }
  const frame = (src: string) => (
    <div style={{ width: side, height: side, boxSizing: 'border-box', border: `3px solid ${ink.gold}`, borderRadius: 12, background: '#ffffff', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <img src={src} alt="" style={{ maxWidth: side - 6, maxHeight: side - 6, display: 'block' }} />
    </div>
  );
  const plate = owner.kind === 'blank' || lines.length > 0;
  return (
    <div data-print-part="agent-head" data-no-translit="true" style={{ position: 'relative', width: W, height: HEAD_H, borderRadius: 10, overflow: 'hidden', background: ink.tint, border: `2px solid ${ink.gold}`, boxSizing: 'border-box' }}>
      {picture && <img src={picture} alt="" style={{ position: 'absolute', left: -2, top: -2, width: PICTURE_BOX.agent.w, height: PICTURE_BOX.agent.h, display: 'block' }} />}
      {shop?.logo && <div style={{ position: 'absolute', left: 9, top: 8 }}>{frame(shop.logo)}</div>}
      {shop?.photo && <div style={{ position: 'absolute', right: 9, top: 8 }}>{frame(shop.photo)}</div>}
      {plate && (
        <div data-print-band={owner.kind} style={{ position: 'absolute', left: sideW, top: 5, width: plateW, height: HEAD_H - 14, boxSizing: 'border-box', border: `2px solid ${ink.main}`, borderRadius: 12, background: '#fffdf6', boxShadow: `inset 0 0 0 2px #fffdf6, inset 0 0 0 3px ${ink.gold}`, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center' }}>
          {lines.map((l) => (
            <div key={l.key} style={{ height: l.h, lineHeight: `${l.h}px`, fontSize: l.size, fontWeight: l.weight, color: l.color, whiteSpace: 'nowrap', overflow: 'hidden', padding: '0 12px', fontFamily: l.key === 'n' ? DATE_FONT : undefined }}>{l.text}</div>
          ))}
        </div>
      )}
    </div>
  );
};

// ── The month ───────────────────────────────────────────────────────────────
const SUN_W = 232;
const ERA_W = 168;
const SunTimes: React.FC<{ m: PrintMonth; lang: PrintLang }> = ({ m, lang }) => {
  // The first, tenth, twentieth and last day, as such tables are read
  const picks = [0, 9, 19, m.days.length - 1].map((i) => m.days[i]);
  const labelW = 46;
  const colW = (SUN_W - labelW - 4) / 4;
  const row = (label: React.ReactNode, get: (d: PrintDay) => string, bg: string, color: string, h: number) => (
    <div style={{ display: 'flex', height: h, lineHeight: `${h}px`, background: bg, color, fontWeight: 800 }}>
      <span style={{ width: labelW, textAlign: 'center', fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden' }}>{label}</span>
      {picks.map((d) => <span key={d.d} style={{ width: colW, textAlign: 'center', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden' }}>{get(d)}</span>)}
    </div>
  );
  return (
    <div data-print-part="agent-sun" style={{ width: SUN_W, height: BAND_H - 12, boxSizing: 'border-box', border: '2px solid #ffffff', borderRadius: 8, overflow: 'hidden' }}>
      {row(tri(lang, 'ତାରିଖ', 'तारीख', 'Date'), (d) => d.num, '#ffffff', DARK, 18)}
      {row(tri(lang, 'ଉଦୟ', 'उदय', 'Sunrise'), (d) => d.sunrise, '#1c7a45', '#ffffff', 22)}
      {row(tri(lang, 'ଅସ୍ତ', 'अस्त', 'Sunset'), (d) => d.sunset, '#b3261e', '#ffffff', 22)}
    </div>
  );
};

const MonthBand: React.FC<{ m: PrintMonth; ink: PrintInk; lang: PrintLang }> = ({ m, ink, lang }) => {
  const mid = W - ERA_W - SUN_W - 40;
  const big = m.local ? m.local.months[m.month] : m.monthName;
  const second = m.local || lang === 'en' ? `${m.monthName} ${m.yearNum}` : `${m.monthNameEn.toUpperCase()} ${m.yearNum}`;
  const eraH = Math.min(17, Math.floor((BAND_H - 16) / Math.max(1, m.eras.length)));
  return (
    <div data-print-part="agent-month" style={{ height: BAND_H, boxSizing: 'border-box', borderRadius: 10, background: ink.main, color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px' }}>
      <div style={{ width: ERA_W, height: BAND_H - 12, boxSizing: 'border-box', borderRadius: 8, border: `1.5px solid ${MARIGOLD}`, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center' }}>
        {m.eras.map((e) => <div key={e} style={{ height: eraH, lineHeight: `${eraH}px`, fontSize: fitLine(e, ERA_W - 10, eraH < 15 ? 10.5 : 12.5, 8, 700), fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden' }}>{e}</div>)}
      </div>
      <div style={{ width: mid, textAlign: 'center' }}>
        <div style={{ height: 48, lineHeight: '54px', fontFamily: DATE_FONT, fontSize: fitLine(big, mid, 36, 20, 800), fontWeight: 800, color: MARIGOLD, whiteSpace: 'nowrap' }}>{big}</div>
        <div style={{ height: 24, lineHeight: '24px', fontSize: fitLine(second, mid, 19, 11, 800), fontWeight: 800, whiteSpace: 'nowrap' }}>{second}</div>
      </div>
      <SunTimes m={m} lang={lang} />
    </div>
  );
};

// ── A day ───────────────────────────────────────────────────────────────────
const TOP = 34;
const DayBox: React.FC<{ d: PrintDay; m: PrintMonth; style: PrintStyle; show: PrintShow; ink: PrintInk; lang: PrintLang; w: number; h: number }> = ({ d, m, style, show, ink, lang, w, h }) => {
  const red = d.wd === 0 || Boolean(d.holidayName);
  const inner = w - 14;
  const starFirst = style.id === 'tamil' || style.id === 'kerala' || style.id === 'deccan';
  const tithi = show.tithi && { key: 't', text: d.tithi, color: '#4a3426', node: null };
  const star = show.nakshatra && { key: 'n', text: d.nakshatra, color: STAR_BLUE, node: null };
  const rows: { key: string; text: string; color: string; node: React.ReactNode }[] = [];
  for (const x of starFirst ? [star, tithi] : [tithi, star]) if (x) rows.push(x);
  if (show.sun && d.sunrise) rows.push({ key: 's', text: `${d.sunrise}–${d.sunset}`, color: '#7a4a10', node: <SunMark size={9} /> });
  if (show.rahu && d.rahu) rows.push({ key: 'r', text: `${tri(lang, 'ରାହୁ', 'राहु', 'Rahu')} ${d.rahu}`, color: '#8a3b12', node: null });
  if (show.family && d.family.length) rows.push({ key: 'f', text: d.family.join(', '), color: FAMILY_COLOR, node: <Heart size={9} /> });
  const lh = rows.length > 3 ? 12 : h >= 92 ? 14 : 13;
  const nameH = h - 2 - TOP - rows.length * lh;
  const names = show.fest ? d.names : [];
  const marks = [
    show.wedding && d.wedding && <Kalash key="k" size={13} color={ink.gold} />,
    show.wedding && d.housewarming && <HouseMark key="h" size={12} color={ink.main} />,
    show.fest && d.ekadashi && <Leaf key="l" size={12} />,
  ].filter(Boolean);
  const marksW = marks.length * 14;
  // One short name is written larger; longer ones share two lines
  const nameSize = [11.5, 11, 10.5].find((s) => wrapLines(names.join(', '), (inner + 5) * 0.92, s, 700) <= Math.floor(nameH / Math.round(s * 1.28))) ?? 9.5;
  // Two figures leave about 50 px beside them for the solar day, the Moon and its sign
  const right = inner - (Array.from(d.num).length > 1 ? 44 : 24);
  const badge = show.moon && d.moon;
  const fill = d.moon === 'full' ? '#fff6cf' : d.moon === 'new' ? '#e9e7f2' : d.holidayName ? '#fdecea' : d.wd === 0 ? ink.tint : '#ffffff';
  return (
    <div data-agent-day={d.d} style={{ position: 'relative', width: w, height: h, overflow: 'hidden' }}>
      <BoxFrame w={w} h={h} fill={fill} line={red ? ink.red : ink.main} flower={ink.gold} />
      <div style={{ position: 'absolute', left: 7, top: 2, width: inner, height: h - 2, overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', height: TOP }}>
          <span style={{ fontFamily: DATE_FONT, fontSize: 30, height: TOP, lineHeight: `${TOP + 3}px`, fontWeight: 800, color: red ? ink.red : ink.text, whiteSpace: 'nowrap' }}>{d.num}</span>
          <div style={{ width: right, paddingTop: 2, textAlign: 'right' }}>
            <div style={{ height: 18, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 3 }}>
              {show.moon && <MoonPhase tithi={d.tithiNo} size={badge ? 18 : 12} />}
              {style.solarBox && d.regional && (
                <span style={{ minWidth: 17, height: 17, lineHeight: '15px', boxSizing: 'border-box', padding: '0 2px', textAlign: 'center', fontSize: 11.5, fontWeight: 800, color: d.newMonth ? '#ffffff' : ink.main, background: d.newMonth ? ink.main : '#ffffff', border: `1.3px solid ${ink.gold}`, borderRadius: 5, whiteSpace: 'nowrap' }}>{d.regional}</span>
              )}
            </div>
            <div style={{ height: 14, lineHeight: '14px', fontSize: fitLine(d.moonSign, right, 11, 8, 700), fontWeight: 700, color: '#6b3fa0', whiteSpace: 'nowrap', overflow: 'hidden' }}>{d.moonSign}</div>
          </div>
        </div>
        {rows.map((r, i) => (
          <div key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 2, height: lh, lineHeight: `${lh}px`, whiteSpace: 'nowrap' }}>
            {r.node}
            <span style={{ fontSize: fitLine(r.text, inner - (r.node ? 11 : 0) - (i ? 0 : marksW), Math.min(13, lh - 1), 8, 700), fontWeight: 700, color: r.color }}>{r.text}</span>
          </div>
        ))}
        {names.length > 0 && nameH >= 12 && <Names names={names} lines={Math.max(1, Math.floor(nameH / Math.round(nameSize * 1.28)))} size={nameSize} width={inner + 5} color={ink.red} />}
      </div>
      {marks.length > 0 && <div style={{ position: 'absolute', right: 5, top: TOP + 3, display: 'flex', gap: 1 }}>{marks}</div>}
      {d.bankSaturday && !d.holidayName && names.length === 0 && nameH >= 12 && (
        <div style={{ position: 'absolute', left: 8, bottom: 4, height: 12, lineHeight: '12px', fontSize: 9, fontWeight: 700, color: ink.red, whiteSpace: 'nowrap' }}>{tri(lang, 'ବ୍ୟାଙ୍କ ବନ୍ଦ', 'बैंक बंद', 'Bank closed')}</div>
      )}
    </div>
  );
};

// ── Right column, good days, advert ─────────────────────────────────────────
const Panel: React.FC<{ m: PrintMonth; ink: PrintInk; lang: PrintLang; height: number }> = ({ m, ink, lang, height }) => {
  const facts: [string, string][] = [
    [tri(lang, 'ଏକାଦଶୀ', 'एकादशी', 'Ekadashi'), m.ekadashi],
    [tri(lang, 'ପୂର୍ଣ୍ଣିମା', 'पूर्णिमा', 'Purnima'), m.purnima],
    [tri(lang, 'ଅମାବାସ୍ୟା', 'अमावस्या', 'Amavasya'), m.amavasya],
  ];
  const miniH = 112;
  const factsH = facts.length * 17 + 8;
  const listH = height - 28 - factsH - miniH - 14;
  return (
    <div data-print-part="agent-festivals" style={{ width: PANEL_W, height, boxSizing: 'border-box', borderRadius: 10, border: `2px solid ${ink.main}`, background: '#fffbe9', overflow: 'hidden' }}>
      <div style={{ height: 26, lineHeight: '26px', background: MARIGOLD, color: ink.main, textAlign: 'center', fontSize: 15, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden' }}>{tri(lang, 'ପର୍ବପର୍ବାଣି', 'पर्व-त्योहार', 'Festivals')}</div>
      <div style={{ height: listH, padding: '4px 7px 0', boxSizing: 'border-box', overflow: 'hidden' }}>
        <FestColumns groups={m.dayList} ink={ink} lang={lang} num={m.numOf} width={PANEL_W - 18} height={listH - 4} oneColumn />
      </div>
      <div style={{ height: factsH, boxSizing: 'border-box', padding: '4px 7px', borderTop: `1px solid ${ink.gold}` }}>
        {facts.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', height: 17, lineHeight: '17px', whiteSpace: 'nowrap', overflow: 'hidden' }}>
            <span style={{ width: 66, flexShrink: 0, fontSize: 11.5, fontWeight: 700, color: ink.main }}>{k}</span>
            <span style={{ fontSize: fitLine(v || '—', PANEL_W - 86, 13, 8, 800), fontWeight: 800, color: ink.text }}>{v || '—'}</span>
          </div>
        ))}
      </div>
      <div style={{ padding: '2px 5px' }}>
        <MiniMonthBox mini={m.next} letters={weekdayLetters(m.weekdays)} ink={ink} width={PANEL_W - 14} height={miniH} size={10.5} />
      </div>
    </div>
  );
};

const Advert: React.FC<{ owner: Extract<PrintOwner, { kind: 'shop' }>; ink: PrintInk; lang: PrintLang; w: number; h: number }> = ({ owner, ink, lang, w, h }) => {
  const { shop } = owner;
  const qr = shop.link.trim() || shop.phone.trim() ? resolveSmartQrTarget(shop.link.trim() || undefined, shop.phone) : '';
  const qrBox = Math.min(h - 34, 92);
  const room = w - 24 - (qr ? qrBox + 10 : 0);
  const offer = shop.offer.trim() || tri(lang, 'ଆପଣଙ୍କ ସେବାରେ ସର୍ବଦା', 'आपकी सेवा में सदैव', 'Always at your service');
  const services = serviceLines(shop);
  const size = [24, 22, 20, 18, 16, 15, 14, 13, 12, 11].find((s) => wrapLines(offer, room * 0.95, s, 800) <= (services.length ? 2 : 3)) ?? 10;
  const lh = Math.round(size * 1.34);
  const offerH = lh * Math.min(services.length ? 2 : 3, wrapLines(offer, room * 0.95, size, 800));
  const listH = h - 16 - offerH;
  // Services in two columns, as many as have room; the back page of the year book lists them all
  const rows = Math.max(0, Math.floor(listH / 16));
  const shown = services.slice(0, rows * 2);
  return (
    <div data-print-part="agent-advert" data-no-translit="true" style={{ width: w, height: h, boxSizing: 'border-box', borderRadius: 10, background: ink.main, border: `2px solid ${ink.gold}`, color: '#ffffff', padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
      <div style={{ width: room, textAlign: 'center' }}>
        <div style={{ fontSize: size, lineHeight: `${lh}px`, maxHeight: offerH, overflow: 'hidden', fontWeight: 800, color: MARIGOLD }}>{offer}</div>
        {shown.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 3 }}>
            {shown.map((s) => <div key={s} style={{ width: room / 2, height: 16, lineHeight: '16px', fontSize: fitLine(`• ${s}`, room / 2 - 4, 12, 8, 600), fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textAlign: 'left' }}>• {s}</div>)}
          </div>
        )}
      </div>
      {qr && (
        <div style={{ width: qrBox, flexShrink: 0, textAlign: 'center' }}>
          <div style={{ width: qrBox, height: qrBox, borderRadius: 8, background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><OfflineQrBadge value={qr} size={qrBox - 8} /></div>
          <div style={{ height: 15, lineHeight: '15px', fontSize: 9.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden' }}>{tri(lang, 'ସ୍କାନ୍ କରନ୍ତୁ', 'स्कैन करें', 'Scan')}</div>
        </div>
      )}
    </div>
  );
};

/** Height of the part below the good days for a style. */
const bottomFor = (style: PrintStyle, owner: PrintOwner) => (style.bottom === 'choghadiya' ? 142 : style.bottom === 'kaal' ? 126 : owner.kind === 'shop' ? 116 : 84);

export const AgentPage: React.FC<MonthPageProps & { style: PrintStyle }> = ({ m, ink, lang, owner, place, picture, style, show: own }) => {
  const show = own ?? defaultShow(style, 'agent');
  const columns = fiveColumns(m.days);
  const bottomH = bottomFor(style, owner);
  const rowH = Math.floor((H - MOTIF_H - HEAD_H - BAND_H - STRIP_H - DAYS_H - bottomH - SOURCE_H - GAP * 7) / 7);
  const gridH = rowH * 7;
  const colW = Math.floor((W - PANEL_W - GAP - DAY_W) / columns.length);
  const gridW = DAY_W + colW * columns.length;
  const first = m.days[0];
  const last = m.days[m.days.length - 1];
  const span = first.regional && last.regional
    ? tri(
        lang,
        `${first.regionalMonth} ${first.regional} ରୁ ${last.regionalMonth} ${last.regional} ପର୍ଯ୍ୟନ୍ତ`,
        `${first.regionalMonth} ${first.regional} से ${last.regionalMonth} ${last.regional} तक`,
        `${first.regionalMonth} ${first.regional} to ${last.regionalMonth} ${last.regional}`
      )
    : m.regionalSpan;
  const strip = [m.eras.some((e) => e.includes(m.samvatsara)) ? '' : m.samvatsara, span].filter(Boolean).join('  ·  ');
  const none = tri(lang, 'ନାହିଁ', 'नहीं', 'none');
  const good: { icon: React.ReactNode; label: string; dates: string }[] = [
    { icon: <Kalash size={14} color={ink.gold} />, label: tri(lang, 'ବିବାହ', 'विवाह', 'Weddings'), dates: m.wedding || none },
    { icon: <HouseMark size={13} color={ink.main} />, label: tri(lang, 'ଗୃହ ପ୍ରବେଶ', 'गृह प्रवेश', 'Housewarming'), dates: m.housewarming || none },
    { icon: <SunMark size={13} color={ink.red} />, label: tri(lang, 'ବ୍ରତଘର', 'उपनयन', 'Upanayana'), dates: m.upanayana || none },
  ];
  const goodW = (W - 4) / good.length;
  const tableW = style.bottom === 'choghadiya' ? 480 : 420;
  const table = style.bottom === 'choghadiya' ? <ChoghaTable m={m} ink={ink} lang={lang} width={tableW} height={bottomH} /> : style.bottom === 'kaal' ? <KaalTable m={m} ink={ink} lang={lang} width={tableW} height={bottomH} /> : null;
  const restW = table ? W - tableW - GAP : W;
  const advertW = table ? restW : Math.round(W * 0.62);
  let empty = m.month;
  return (
    <div data-no-translit="true" data-print-page="agent" data-print-style={style.id} style={{ ...page, padding: EDGE_OUT, color: ink.text }}>
      <div style={{ width: PAGE_W - EDGE_OUT * 2, height: PAGE_H - EDGE_OUT * 2, boxSizing: 'border-box', border: `${FRAME}px solid ${ink.main}`, borderRadius: 12, background: MARIGOLD, padding: LINE, overflow: 'hidden' }}>
        <div style={{ width: W + PAD * 2, height: H + PAD * 2, boxSizing: 'border-box', borderRadius: 7, background: '#ffffff', padding: PAD, display: 'flex', flexDirection: 'column', gap: GAP, overflow: 'hidden' }}>
          <Motif id={style.id} w={W} h={MOTIF_H} ink={ink} />
          <Head owner={owner} ink={ink} lang={lang} picture={picture} place={place} />
          <MonthBand m={m} ink={ink} lang={lang} />
          <div data-print-part="agent-strip" style={{ height: STRIP_H, lineHeight: `${STRIP_H}px`, borderRadius: 7, background: MARIGOLD, color: DARK, textAlign: 'center', fontSize: fitLine(strip, W - 20, 14, 9, 800), fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden' }}>{strip}</div>
          <div style={{ display: 'flex', gap: W - gridW - PANEL_W, height: gridH }}>
            <div style={{ width: gridW }}>
              {m.weekdays.map((wd, r) => {
                const second = m.local ? m.local.weekdays[r] : lang === 'en' ? '' : WEEKDAYS_EN[r].toUpperCase();
                return (
                  <div key={wd} style={{ display: 'flex', height: rowH }}>
                    <div style={{ width: DAY_W - 3, height: rowH - 3, marginRight: 3, borderRadius: 8, background: r === 0 ? ink.red : ink.main, color: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      <div style={{ height: 30, lineHeight: '30px', fontSize: fitLine(wd, DAY_W - 9, 21, 11, 800), fontWeight: 800, whiteSpace: 'nowrap' }}>{wd}</div>
                      {second && <div style={{ height: 18, lineHeight: '18px', fontSize: fitLine(second, DAY_W - 9, 13, 8, 700), fontWeight: 700, color: MARIGOLD, whiteSpace: 'nowrap' }}>{second}</div>}
                    </div>
                    {columns.map((week, c) => {
                      const d = week[r];
                      return (
                        <div key={c} style={{ width: colW, height: rowH }}>
                          {d ? (
                            <DayBox d={d} m={m} style={style} show={show} ink={ink} lang={lang} w={colW - 2} h={rowH - 3} />
                          ) : (
                            <div style={{ width: colW - 2, height: rowH - 3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Drawing n={empty++} w={colW - 8} h={rowH - 8} ink={ink} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <Panel m={m} ink={ink} lang={lang} height={gridH - 3} />
          </div>
          <div data-print-part="agent-good-days" style={{ height: DAYS_H, boxSizing: 'border-box', borderRadius: 8, border: `1.5px solid ${ink.gold}`, background: ink.tint, display: 'flex', alignItems: 'center' }}>
            {good.map((g) => {
              const text = `${g.label}: ${g.dates}`;
              return (
                <div key={g.label} style={{ width: goodW, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                  {g.icon}
                  <span style={{ fontSize: fitLine(text, goodW - 28, 13, 8, 800), fontWeight: 800, color: ink.text, lineHeight: '21px' }}>{text}</span>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: GAP, height: bottomH }}>
            {table}
            {owner.kind === 'shop' ? <Advert owner={owner} ink={ink} lang={lang} w={advertW} h={bottomH} /> : null}
            {owner.kind !== 'shop' ? <NotesBox ink={ink} lang={lang} width={restW} height={bottomH} /> : !table ? <NotesBox ink={ink} lang={lang} width={W - advertW - GAP} height={bottomH} /> : null}
          </div>
          <Source lang={lang} place={place} />
        </div>
      </div>
    </div>
  );
};
