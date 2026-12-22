// The extra pages of a 12-month calendar book: front cover, the year on one page, a notes page and
// the back page (the shop's own advert, or the family's dates of the year). Same paper rules as the
// month pages: A4 at 96 dpi, px sizes, only styles html2canvas can draw, everything from the engine.
import React from 'react';
import { OfflineQrBadge } from '../common/DivyaJyotiCoBrandStamp';
import { resolveSmartQrTarget } from '../../core/qr/offlineQrGenerator';
import { ArchPicture, DATE_FONT, FAMILY_COLOR, Heart, Kalash, Leaf, MiniMonthBox, MoonPhase, SunMark, weekdayLetters } from './CalendarPrintArt';
import { EDGE, GAP, NameBand, PAGE_H, PAGE_W, PICTURE_BOX, Source, fitLine, page, tri, wrapLines, type PrintOwner } from './CalendarPrintPages';
import { serviceLines, type ShopBackDesign } from '../../core/print/printShops';
import type { PrintGlance, PrintInk, PrintLang, PrintMiniMonth } from './calendarPrint';

const FRAME = 3;
const PAD = 12;
const INNER_W = PAGE_W - EDGE * 2 - FRAME * 2 - PAD * 2;
const INNER_H = PAGE_H - EDGE * 2 - FRAME * 2 - PAD * 2;
const PAPER = '#fffaf1';

const Frame: React.FC<{ ink: PrintInk; kind: string; children: React.ReactNode }> = ({ ink, kind, children }) => (
  <div data-print-page={kind} style={{ ...page, padding: EDGE }}>
    <div style={{ width: PAGE_W - EDGE * 2, height: PAGE_H - EDGE * 2, boxSizing: 'border-box', border: `${FRAME}px solid ${ink.main}`, borderRadius: 10, padding: PAD, display: 'flex', flexDirection: 'column', gap: GAP, overflow: 'hidden', background: PAPER, boxShadow: `inset 0 0 0 1.5px ${ink.gold}`, color: ink.text }}>
      {children}
    </div>
  </div>
);

const PageTitle: React.FC<{ ink: PrintInk; title: string; sub: string }> = ({ ink, title, sub }) => (
  <div style={{ height: 64, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', borderRadius: 10, background: ink.main, color: '#ffffff', flexShrink: 0 }}>
    <div style={{ fontFamily: DATE_FONT, fontSize: fitLine(title, INNER_W - 40, 30, 18, 800), lineHeight: '40px', fontWeight: 800, color: '#ffe9b0', whiteSpace: 'nowrap' }}>{title}</div>
    <div style={{ fontSize: fitLine(sub, INNER_W - 40, 13, 9), lineHeight: '18px', whiteSpace: 'nowrap' }}>{sub}</div>
  </div>
);

// ── Front cover ─────────────────────────────────────────────────────────────
export const coverBoxFor = (kind: PrintOwner['kind']) => (kind === 'home' ? PICTURE_BOX.coverHome : kind === 'shop' ? PICTURE_BOX.coverShop : PICTURE_BOX.cover);

export interface CoverProps {
  ink: PrintInk;
  lang: PrintLang;
  owner: PrintOwner;
  place: string;
  picture: string;
  /** "२०२७" or "२०२७–२८" when the 12 months cross a year. */
  yearLabel: string;
  /** The 12 month names of the book, in order. */
  months: string[];
  /** "Chaitra to Phalguna", "Pana Sankranti to Chaitra"… or '' for January to December. */
  span: string;
}

export const CoverPage: React.FC<CoverProps> = ({ ink, lang, owner, place, picture, yearLabel, months, span }) => {
  const w = PAGE_W - EDGE * 2;
  const h = PAGE_H - EDGE * 2;
  const inner = w - 2 * 22;
  const features: [React.ReactNode, string][] = [
    [<MoonPhase key="m" tithi={11} size={22} lit="#fff4d6" dark={ink.main} ring={ink.gold} />, tri(lang, 'ତିଥି ଓ ଚନ୍ଦ୍ର', 'तिथि व चंद्र', 'Tithi and Moon')],
    [<SunMark key="s" size={22} color={ink.gold} />, tri(lang, 'ପର୍ବ ଓ ଛୁଟି', 'पर्व व छुट्टियाँ', 'Festivals and holidays')],
    [<Kalash key="k" size={22} color={ink.gold} />, tri(lang, 'ବିବାହ ଓ ଗୃହ ପ୍ରବେଶ', 'विवाह व गृह प्रवेश', 'Wedding and housewarming')],
    [<Leaf key="l" size={20} />, tri(lang, 'ଏକାଦଶୀ ଓ ବ୍ରତ', 'एकादशी व व्रत', 'Ekadashi and vrats')],
  ];
  const calendarWord = tri(lang, 'ପାଞ୍ଜି କ୍ୟାଲେଣ୍ଡର', 'पंचांग कैलेंडर', 'Panchang calendar');
  // A shop's cover carries its own name as the big title; "Panchang calendar" moves to the top line
  const shopName = owner.kind === 'shop' ? owner.shop.name.trim() || tri(lang, 'ଆପଣଙ୍କ ଦୋକାନର ନାମ', 'आपकी दुकान का नाम', 'Your shop name') : '';
  const title = shopName || (owner.kind === 'home' && owner.family.trim() ? owner.family.trim() : calendarWord);
  const titleMax = shopName ? 48 : 36;
  const chipW = (inner - 5 * 8) / 6;
  // A home cover has no name band at the bottom, so its picture takes that room (no empty band)
  const box = coverBoxFor(owner.kind);
  return (
    <div data-no-translit="true" data-print-page="cover" style={{ ...page, padding: EDGE, background: ink.main }}>
      <div style={{ width: w, height: h, boxSizing: 'border-box', border: `4px solid ${ink.gold}`, borderRadius: 14, padding: 18, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, overflow: 'hidden', boxShadow: `inset 0 0 0 3px ${ink.main}, inset 0 0 0 5px ${ink.gold}` }}>
        <div style={{ height: 22, lineHeight: '22px', fontSize: 14, fontWeight: 700, color: ink.gold, whiteSpace: 'nowrap', letterSpacing: 0 }}>
          {owner.kind === 'shop' ? calendarWord : owner.kind === 'blank' ? '' : tri(lang, 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang')}
        </div>
        <ArchPicture src={picture} width={box.w + 24} height={box.h + 24} picW={box.w} picH={box.h} ink={ink} />
        <div data-print-part="cover-year" style={{ fontFamily: DATE_FONT, fontSize: 92, lineHeight: '104px', fontWeight: 800, color: '#ffd77a', whiteSpace: 'nowrap' }}>{yearLabel}</div>
        <div data-print-part="cover-title" style={{ fontFamily: DATE_FONT, fontSize: fitLine(title, inner, titleMax, 20, 800), lineHeight: shopName ? '70px' : '52px', fontWeight: 800, color: shopName ? '#ffe9b0' : '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', maxWidth: inner }}>{title}</div>
        <div style={{ fontSize: fitLine(span ? `${place} · ${span}` : place, inner, 17, 11, 600), lineHeight: '22px', fontWeight: 600, color: '#ffe9b0', whiteSpace: 'nowrap', overflow: 'hidden', maxWidth: inner }}>
          {span ? `${place} · ${span}` : place}
        </div>
        <div style={{ display: 'flex', gap: 8, width: inner }}>
          {features.map(([icon, text]) => (
            <div key={text} style={{ flex: 1, minWidth: 0, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 17, border: `1.5px solid ${ink.gold}`, color: '#ffffff', overflow: 'hidden', whiteSpace: 'nowrap' }}>
              {icon}
              <span style={{ fontSize: fitLine(text, inner / 4 - 40, 12.5, 8.5, 600), fontWeight: 600 }}>{text}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, width: inner }}>
          {months.map((m) => (
            <div key={m} style={{ width: chipW, height: 28, lineHeight: '26px', boxSizing: 'border-box', borderRadius: 8, background: 'rgba(255,255,255,0.12)', border: `1px solid ${ink.gold}`, color: '#ffffff', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', fontSize: fitLine(m, chipW - 8, 13, 8.5, 700), fontWeight: 700 }}>{m}</div>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        {owner.kind !== 'home' && (
          <div style={{ width: inner }}>
            <NameBand owner={owner} ink={ink} lang={lang} height={110} width={inner} noName={!!shopName} />
          </div>
        )}
      </div>
    </div>
  );
};

// ── The year on one page ────────────────────────────────────────────────────
export const YearGlancePage: React.FC<{ glance: PrintGlance; weekdays: readonly string[]; ink: PrintInk; lang: PrintLang; place: string; yearLabel: string }> = ({ glance, weekdays, ink, lang, place, yearLabel }) => {
  const letters = weekdayLetters(weekdays);
  const gap = 10;
  const boxW = (INNER_W - gap * 3) / 4;
  const boxH = 176;
  const colW = (boxW - 10) / 7;
  const listH = INNER_H - 64 - (boxH * 3 + gap * 2) - 22 - 13 - GAP * 4;
  const rows = Math.max(1, Math.floor((listH - 30) / 15));
  const list = glance.holidays.slice(0, rows * 2);
  // Two even columns (the left one takes the odd one out)
  const split = Math.ceil(list.length / 2);
  const halves = [list.slice(0, split), list.slice(split)];
  const more = glance.holidays.length - list.length;
  return (
    <Frame ink={ink} kind="glance">
      <PageTitle ink={ink} title={tri(lang, `${yearLabel} · ବର୍ଷ ଏକ ନଜରରେ`, `${yearLabel} · साल एक नज़र में`, `${yearLabel} at a glance`)} sub={place} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap }}>
        {glance.months.map((m) => {
          const cells: (number | null)[] = [...Array<null>(m.firstWd).fill(null), ...m.nums.map((_, i) => i)];
          while (cells.length % 7) cells.push(null);
          const lh = Math.floor((boxH - 20 - 8) / (cells.length / 7 + 1));
          return (
            <div key={`${m.year}-${m.month}`} data-print-part="glance-month" style={{ width: boxW, height: boxH, boxSizing: 'border-box', border: `1.5px solid ${ink.gold}`, borderRadius: 10, background: '#ffffff', padding: '3px 5px', overflow: 'hidden' }}>
              <div style={{ height: 20, lineHeight: '20px', borderRadius: 6, background: ink.main, color: '#ffffff', textAlign: 'center', fontSize: fitLine(m.title, boxW - 16, 13, 9, 800), fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden' }}>{m.title}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', width: boxW - 10 }}>
                {letters.map((w, i) => (
                  <div key={`w${i}`} style={{ width: colW, height: lh, lineHeight: `${lh}px`, textAlign: 'center', fontSize: 9, fontWeight: 800, color: i ? '#6b5a4a' : ink.red }}>{w}</div>
                ))}
                {cells.map((c, i) => {
                  if (c === null) return <div key={i} style={{ width: colW, height: lh }} />;
                  const mark = m.marks[c];
                  const moon = m.moons[c];
                  const d = Math.min(colW, lh) - 2;
                  return (
                    <div key={i} style={{ width: colW, height: lh, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                      <div
                        style={{
                          width: d,
                          height: d,
                          lineHeight: `${d}px`,
                          borderRadius: d / 2,
                          textAlign: 'center',
                          fontSize: 9.5,
                          fontWeight: mark ? 800 : 500,
                          background: mark === 'h' ? ink.red : 'transparent',
                          color: mark === 'h' ? '#ffffff' : mark === 'f' || i % 7 === 0 ? ink.red : '#3a2a20',
                          boxSizing: 'border-box',
                          borderBottom: mark === 'f' ? `1.5px solid ${ink.red}` : undefined,
                        }}
                      >
                        {m.nums[c]}
                      </div>
                      {moon && <div style={{ position: 'absolute', right: 0, top: 1, width: 5, height: 5, borderRadius: 3, boxSizing: 'border-box', background: moon === 'full' ? '#f4d47a' : '#3a2e2a', border: '1px solid #9b7b3a' }} />}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div data-print-part="holidays" style={{ height: listH, boxSizing: 'border-box', border: `1.5px solid ${ink.gold}`, borderRadius: 10, background: '#ffffff', padding: '4px 10px', overflow: 'hidden' }}>
        <div style={{ height: 22, lineHeight: '22px', fontSize: 13, fontWeight: 800, color: ink.main, borderBottom: `1px solid ${ink.gold}`, marginBottom: 4 }}>{tri(lang, 'ସରକାରୀ ଛୁଟି', 'सरकारी छुट्टियाँ', 'Public holidays')}</div>
        <div style={{ display: 'flex', gap: 16 }}>
          {halves.map((half, i) => (
            <div key={i} style={{ flex: 1, minWidth: 0 }}>
              {half.map((h) => (
                <div key={h.when + h.text} style={{ display: 'flex', height: 15, lineHeight: '15px', whiteSpace: 'nowrap', overflow: 'hidden', fontSize: 10.5 }}>
                  <span style={{ width: 92, flexShrink: 0, fontWeight: 800, color: ink.red, fontSize: fitLine(h.when, 88, 10.5, 8, 800) }}>{h.when}</span>
                  <span style={{ flex: 1, minWidth: 0, fontSize: fitLine(h.text, (INNER_W - 36) / 2 - 96, 10.5, 7.5) }}>{h.text}</span>
                </div>
              ))}
              {i === 1 && more > 0 && <div style={{ height: 15, lineHeight: '15px', fontSize: 10, fontWeight: 700, color: ink.main }}>{tri(lang, `ଆଉ ${more}ଟି: ମାସ ପୃଷ୍ଠାରେ`, `और ${more}: महीने के पन्नों पर`, `${more} more on the month pages`)}</div>}
            </div>
          ))}
        </div>
        {!glance.holidays.length && <div style={{ fontSize: 11, color: '#6b5b4b' }}>{tri(lang, 'ଏହି ସ୍ଥାନ ପାଇଁ କୌଣସି ଛୁଟି ତାଲିକା ନାହିଁ', 'इस जगह के लिए छुट्टियों की सूची नहीं है', 'No holiday list for this place')}</div>}
      </div>
      <div style={{ height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, fontSize: 10.5, color: '#4a3426', whiteSpace: 'nowrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 7, background: ink.red }} />
          {tri(lang, 'ଛୁଟି', 'छुट्टी', 'Holiday')}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ display: 'inline-block', width: 14, height: 0, borderBottom: `2px solid ${ink.red}` }} />
          {tri(lang, 'ପର୍ବ', 'पर्व', 'Festival')}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: '#f4d47a', border: '1px solid #9b7b3a' }} />
          {tri(lang, 'ପୂର୍ଣ୍ଣିମା', 'पूर्णिमा', 'Full moon')}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: '#3a2e2a', border: '1px solid #9b7b3a' }} />
          {tri(lang, 'ଅମାବାସ୍ୟା', 'अमावस्या', 'New moon')}
        </span>
      </div>
      <Source lang={lang} place={place} />
    </Frame>
  );
};

// ── Notes ───────────────────────────────────────────────────────────────────
export const NotesPage: React.FC<{ ink: PrintInk; lang: PrintLang; place: string; yearLabel: string }> = ({ ink, lang, place, yearLabel }) => {
  const bodyH = INNER_H - 64 - 13 - GAP * 2;
  const leftW = 250;
  const lines = Math.floor((bodyH - 34) / 30);
  const col = (title: string, width: number, dateCol: boolean) => (
    <div style={{ width, height: bodyH, boxSizing: 'border-box', border: `1.5px solid ${ink.gold}`, borderRadius: 10, background: '#ffffff', padding: '4px 12px', overflow: 'hidden' }}>
      <div style={{ height: 26, lineHeight: '26px', fontSize: 14, fontWeight: 800, color: ink.main, borderBottom: `1.5px solid ${ink.gold}` }}>{title}</div>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} style={{ height: 30, boxSizing: 'border-box', borderBottom: '1px solid #d9c9ad', display: 'flex' }}>
          {dateCol && <div style={{ width: 64, borderRight: '1px solid #d9c9ad' }} />}
        </div>
      ))}
    </div>
  );
  return (
    <Frame ink={ink} kind="notes">
      <PageTitle ink={ink} title={tri(lang, 'ଟିପ୍ପଣୀ', 'नोट्स', 'Notes')} sub={`${yearLabel} · ${place}`} />
      <div style={{ display: 'flex', gap: 10 }}>
        {col(tri(lang, 'ଜରୁରୀ ତାରିଖ', 'ज़रूरी तारीख़ें', 'Dates to remember'), leftW, true)}
        {col(tri(lang, 'ଟିପ୍ପଣୀ', 'नोट्स', 'Notes'), INNER_W - leftW - 10, false)}
      </div>
      <Source lang={lang} place={place} />
    </Frame>
  );
};

// ── Back page ───────────────────────────────────────────────────────────────
export interface FamilyDate {
  /** "12 April 2027" as printed. */
  when: string;
  name: string;
  /** "Birthday (Tithi)", "Shraddha"… */
  what: string;
}

/** Biggest size (max to min) at which the text, wrapped, fits the box. */
function fitBlock(text: string, width: number, height: number, max: number, min: number, weight = 800, lead = 1.3): number {
  for (let size = max; size > min; size -= 1) if (wrapLines(text, width, size, weight) * size * lead <= height) return size;
  return min;
}

export const BackPage: React.FC<{ ink: PrintInk; lang: PrintLang; owner: PrintOwner; place: string; yearLabel: string; family: FamilyDate[]; months?: PrintMiniMonth[]; weekdays?: readonly string[]; design?: ShopBackDesign }> = ({ ink, lang, owner, place, yearLabel, family, months = [], weekdays = [], design = 'year' }) => {
  if (owner.kind === 'shop') {
    const { shop } = owner;
    const name = shop.name.trim() || tri(lang, 'ଆପଣଙ୍କ ଦୋକାନର ନାମ', 'आपकी दुकान का नाम', 'Your shop name');
    const qr = shop.link.trim() || shop.phone.trim() ? resolveSmartQrTarget(shop.link.trim() || undefined, shop.phone) : '';
    const w = PAGE_W - EDGE * 2;
    const pad = 26;
    const inner = w - pad * 2 - 8;
    const gap = 12;
    const offer = shop.offer.trim();
    const services = serviceLines(shop);
    // Fixed parts first; the design's own part takes what is left, so the page is always full
    const parts: number[] = [24, 84];
    if (shop.logo) parts.push(120);
    if (shop.line.trim()) parts.push(34);
    const pill = offer && design !== 'offer';
    if (pill) parts.push(46);
    const smallPhoto = shop.photo && design !== 'offer';
    if (smallPhoto) parts.push(design === 'services' ? 180 : 220);
    const bottomH = qr ? 160 : shop.address.trim() || shop.phone.trim() ? 90 : 0;
    if (bottomH) parts.push(bottomH);
    parts.push(16);
    const bodyH = PAGE_H - EDGE * 2 - 8 - pad * 2;
    // The design's part counts as one more item between gaps
    const left = bodyH - parts.reduce((a, b) => a + b, 0) - gap * parts.length;
    const showYear = design === 'year' && months.length === 12 && left >= 230;
    const cols = left > 420 ? 4 : 6;
    const rows = 12 / cols;
    const miniGap = 8;
    const miniW = (inner - 20 - miniGap * (cols - 1)) / cols;
    const miniH = Math.floor((left - 20 - 30 - miniGap * (rows - 1)) / rows);
    const letters = weekdayLetters(weekdays);
    const contact = (
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, textAlign: qr ? 'left' : 'center' }}>
        {shop.address.trim() && <div style={{ fontSize: fitLine(shop.address, qr ? inner - 200 : inner, 19, 11), lineHeight: 1.35 }}>{shop.address}</div>}
        {shop.phone.trim() && <div style={{ fontSize: fitLine(shop.phone, qr ? inner - 200 : inner, 36, 20, 800), lineHeight: '42px', fontWeight: 800, color: '#ffe9b0', whiteSpace: 'nowrap' }}>{shop.phone}</div>}
      </div>
    );
    const photoBox = (height: number) => (
      <div data-print-part="back-photo" style={{ width: inner, height, flexShrink: 0, boxSizing: 'border-box', borderRadius: 14, border: `3px solid ${ink.gold}`, background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <img src={shop.photo} alt="" style={{ maxWidth: inner - 6, maxHeight: height - 6, display: 'block' }} />
      </div>
    );

    // ── The design's own part ──
    let body: React.ReactNode = <div style={{ flex: 1 }} />;
    if (showYear) {
      body = (
        <div data-print-part="back-year" style={{ width: inner, height: left, flexShrink: 0, boxSizing: 'border-box', borderRadius: 12, background: '#fffaf1', padding: 10, color: ink.text }}>
          <div style={{ height: 30, lineHeight: '24px', fontSize: 15, fontWeight: 800, color: ink.main, whiteSpace: 'nowrap' }}>{tri(lang, `${yearLabel} କ୍ୟାଲେଣ୍ଡର`, `${yearLabel} का कैलेंडर`, `${yearLabel} calendar`)}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: miniGap }}>
            {months.map((m) => (
              <MiniMonthBox key={`${m.year}-${m.month}`} mini={m} letters={letters} ink={ink} width={miniW} height={miniH} size={Math.max(9.5, Math.min(13, miniH / 12))} />
            ))}
          </div>
        </div>
      );
    } else if (design === 'offer') {
      // A big offer card; the photo, when there is one, takes the rest of the page
      const text = offer || tri(lang, `ନୂଆ ବର୍ଷ ${yearLabel}ର ଶୁଭେଚ୍ଛା`, `नव वर्ष ${yearLabel} की शुभकामनाएँ`, `Happy new year ${yearLabel}`);
      const cardH = shop.photo ? Math.min(300, Math.max(200, Math.round(left * 0.42))) : left;
      const photoH = left - cardH - gap;
      const textW = inner - 60;
      // Big Devanagari needs about 1.45x line height, or the top of ि and the anusvara are cut
      const size = fitBlock(text, textW, cardH - 90, shop.photo ? 60 : 84, 22, 800, 1.45);
      body = (
        <>
          <div data-print-part="back-offer" style={{ width: inner, height: cardH, flexShrink: 0, boxSizing: 'border-box', borderRadius: 18, background: ink.gold, color: ink.main, border: '3px solid #ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, padding: '0 30px', overflow: 'hidden' }}>
            <SunMark size={40} color={ink.main} />
            <div style={{ fontFamily: DATE_FONT, fontSize: size, lineHeight: 1.45, fontWeight: 800, maxWidth: textW }}>{text}</div>
          </div>
          {shop.photo && photoH >= 160 && photoBox(photoH)}
        </>
      );
    } else if (design === 'services') {
      const twoCols = services.length > 8;
      const listRows = twoCols ? Math.ceil(services.length / 2) : services.length;
      const headH = 40;
      const avail = left - 24 - headH;
      const rowH = Math.min(64, Math.floor(avail / Math.max(listRows, 8)));
      // The rest of a short list is ruled lines to write on by hand, so the card never looks empty
      const blankRows = twoCols ? 0 : Math.max(0, Math.floor(avail / rowH) - listRows);
      const colW = twoCols ? (inner - 24 - 14) / 2 : inner - 24;
      const fitted = services.length ? Math.min(...services.map((l) => fitLine(l, colW - 30, Math.min(26, rowH * 0.48), 11, 700))) : 20;
      body = (
        <div data-print-part="back-services" style={{ width: inner, height: left, flexShrink: 0, boxSizing: 'border-box', borderRadius: 14, background: '#fffaf1', padding: 12, color: ink.text, textAlign: 'left', overflow: 'hidden' }}>
          <div style={{ height: headH, lineHeight: '36px', fontSize: 24, fontWeight: 800, color: ink.main, borderBottom: `2px solid ${ink.gold}`, whiteSpace: 'nowrap', textAlign: 'center' }}>{tri(lang, 'ଆମର ସେବା', 'हमारी सेवाएँ', 'What we offer')}</div>
          {/* Two plain columns side by side (html2canvas draws a wrapped flex column badly) */}
          <div style={{ display: 'flex', gap: 14 }}>
            {(twoCols ? [services.slice(0, listRows), services.slice(listRows)] : [services]).map((col, c) => (
              <div key={c} style={{ width: colW }}>
                {col.map((l, i) => (
                  <div key={i} data-print-part="back-service" style={{ height: rowH, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #e6d9c2', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                    <span style={{ width: 12, height: 12, flexShrink: 0, borderRadius: 3, background: ink.gold, transform: 'rotate(45deg)' }} />
                    <span style={{ fontSize: fitted, lineHeight: `${rowH}px`, fontWeight: 700 }}>{l}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          {Array.from({ length: blankRows }, (_, i) => (
            <div key={`b${i}`} style={{ height: rowH, boxSizing: 'border-box', borderBottom: '1px solid #e6d9c2' }} />
          ))}
        </div>
      );
    }

    return (
      <div data-no-translit="true" data-print-page="back" data-print-back={design} style={{ ...page, padding: EDGE, background: ink.main }}>
        <div style={{ width: w, height: PAGE_H - EDGE * 2, boxSizing: 'border-box', border: `4px solid ${ink.gold}`, borderRadius: 14, padding: pad, display: 'flex', flexDirection: 'column', alignItems: 'center', gap, color: '#ffffff', textAlign: 'center', overflow: 'hidden', boxShadow: `inset 0 0 0 3px ${ink.main}, inset 0 0 0 5px ${ink.gold}` }}>
          <div style={{ height: 24, fontSize: 18, lineHeight: '24px', fontWeight: 700, color: ink.gold }}>{tri(lang, 'ଶୁଭେଚ୍ଛା ସହିତ', 'शुभकामनाओं सहित', 'With best wishes from')}</div>
          {shop.logo && (
            <div style={{ width: 120, height: 120, flexShrink: 0, borderRadius: 14, background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              <img src={shop.logo} alt="" style={{ maxWidth: 112, maxHeight: 112, display: 'block' }} />
            </div>
          )}
          <div data-print-part="back-shop-name" style={{ height: 84, display: 'flex', alignItems: 'center', fontFamily: DATE_FONT, fontSize: fitLine(name, inner, 56, 26, 800), lineHeight: '84px', fontWeight: 800, color: '#ffe9b0', maxWidth: inner, whiteSpace: 'nowrap', overflow: 'hidden' }}>{name}</div>
          {shop.line.trim() && <div style={{ height: 34, fontSize: fitLine(shop.line, inner, 26, 13, 600), lineHeight: '34px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', maxWidth: inner }}>{shop.line}</div>}
          {pill && (
            <div style={{ height: 46, boxSizing: 'border-box', maxWidth: inner, padding: '0 22px', borderRadius: 23, background: ink.gold, color: ink.main, fontWeight: 800, fontSize: fitLine(offer, inner - 44, 22, 12, 800), lineHeight: '46px', whiteSpace: 'nowrap', overflow: 'hidden' }}>{offer}</div>
          )}
          {smallPhoto && photoBox(design === 'services' ? 180 : 220)}
          {body}
          {bottomH > 0 && (
            <div style={{ width: inner, height: bottomH, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 20 }}>
              {contact}
              {qr && (
                <div style={{ width: 160, height: 160, flexShrink: 0, borderRadius: 14, background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <OfflineQrBadge value={qr} size={146} />
                </div>
              )}
            </div>
          )}
          <div style={{ height: 16, lineHeight: '16px', fontSize: 12, color: ink.gold }}>{`${yearLabel} · ${place}`}</div>
        </div>
      </div>
    );
  }
  // Home: the family's own dates of the year, each found by its Tithi at this place
  const rowH = 26;
  const listH = INNER_H - 64 - 13 - GAP * 2;
  const rows = Math.floor((listH - 40) / rowH);
  const shown = family.slice(0, rows);
  const emptyLines = Math.max(0, Math.min(rows - shown.length, 12));
  return (
    <Frame ink={ink} kind="back">
      <PageTitle ink={ink} title={tri(lang, 'ପରିବାରର ତିଥି ତାରିଖ', 'परिवार की तिथि-तारीख़ें', 'Family Tithi dates')} sub={`${yearLabel} · ${place}`} />
      <div data-print-part="family-dates" style={{ height: listH, boxSizing: 'border-box', border: `1.5px solid ${ink.gold}`, borderRadius: 10, background: '#ffffff', padding: '6px 14px', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: 30, borderBottom: `1.5px solid ${ink.gold}`, fontSize: 12.5, fontWeight: 800, color: ink.main }}>
          <Heart size={14} />
          <span style={{ width: 170 }}>{tri(lang, 'ତାରିଖ', 'तारीख़', 'Date')}</span>
          <span style={{ width: 230 }}>{tri(lang, 'ନାମ', 'नाम', 'Name')}</span>
          <span style={{ flex: 1 }}>{tri(lang, 'ଅବସର', 'अवसर', 'Occasion')}</span>
        </div>
        {shown.map((f, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, height: rowH, borderBottom: '1px solid #e6d9c2', fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden' }}>
            <span style={{ width: 14 }} />
            <span style={{ width: 170, fontWeight: 800, color: FAMILY_COLOR, fontSize: fitLine(f.when, 166, 12, 8.5, 800) }}>{f.when}</span>
            <span style={{ width: 230, fontWeight: 700, fontSize: fitLine(f.name, 226, 12, 8.5, 700) }}>{f.name}</span>
            <span style={{ flex: 1, minWidth: 0, fontSize: fitLine(f.what, INNER_W - 470, 12, 8) }}>{f.what}</span>
          </div>
        ))}
        {Array.from({ length: emptyLines }, (_, i) => (
          <div key={`e${i}`} style={{ height: rowH, borderBottom: '1px solid #e6d9c2' }} />
        ))}
        {family.length > rows && (
          <div style={{ height: 18, lineHeight: '18px', fontSize: 10.5, fontWeight: 700, color: ink.main }}>{tri(lang, `ଆଉ ${family.length - rows}ଟି ତାରିଖ ଆପ୍‌ରେ`, `और ${family.length - rows} तारीख़ें ऐप में`, `${family.length - rows} more dates in the app`)}</div>
        )}
      </div>
      <Source lang={lang} place={place} />
    </Frame>
  );
};
