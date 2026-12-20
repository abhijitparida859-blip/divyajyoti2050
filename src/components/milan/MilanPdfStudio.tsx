// The PDF and sharing part of Kundali Milan, drawn once for phones and wide screens:
// pick a PDF, pick its colour, then four buttons (see, save, send, print) and the card for
// pandits and marriage bureaus. One "Send" button: the phone's own list already has WhatsApp,
// Telegram and Gmail. Where a browser cannot hand over a file, the PDF is saved and the person is
// told to attach it; nothing on screen says a file is attached when it is not.
import React, { useState } from 'react';
import { BookOpen, Building2, Check, ChevronDown, Download, Loader2, Mail, MessageCircle, Palette, Printer, Send } from 'lucide-react';
import type { AcharyaBranding } from '../../core/commerce/entitlementService';
import { MILAN_COVER_PALETTES, milanCoverContents } from './MilanPdfCover';
import type { MilanPdfEdition, MilanPdfTheme } from './MilanPrintSheet';

type Lang = 'or' | 'hi' | 'en';
type Tri = { or: string; hi: string; en: string };

export const MILAN_PDF_EDITIONS: { id: MilanPdfEdition; pages: number; title: Tri }[] = [
  { id: 'summary_1p', pages: 1, title: { or: 'ସଂକ୍ଷିପ୍ତ ମେଳକ', hi: 'छोटा मिलान', en: 'Short match' } },
  { id: 'love_2p', pages: 2, title: { or: 'ପ୍ରେମ ବିବାହ', hi: 'प्रेम विवाह', en: 'Love marriage' } },
  { id: 'grantha_4p', pages: 4, title: { or: 'ପୂରା ମେଳକ ବହି', hi: 'पूरी मिलान किताब', en: 'Full match book' } },
];

/** Where the saved PDF can be taken next. The words never claim that a file is attached. */
export function milanShareLink(app: 'whatsapp' | 'telegram' | 'gmail', title: string): string {
  const text = encodeURIComponent(title);
  if (app === 'whatsapp') return `https://api.whatsapp.com/send?text=${text}`;
  if (app === 'telegram') return `https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${text}`;
  return `https://mail.google.com/mail/?view=cm&fs=1&su=${text}`;
}

/** A small drawing of the PDF in the chosen colour: one sheet, two sheets with a heart, or a book. */
const EditionArt: React.FC<{ id: MilanPdfEdition; theme: MilanPdfTheme }> = ({ id, theme }) => {
  const p = MILAN_COVER_PALETTES[theme] || MILAN_COVER_PALETTES.sindoor_gold;
  const gid = `milan-ed-${id}-${theme}`;
  const back = id === 'summary_1p' ? 0 : id === 'love_2p' ? 1 : 3;
  return (
    <svg viewBox="0 0 72 88" className="h-[5.5rem] w-[4.5rem] shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.deep2} />
          <stop offset="1" stopColor={p.deep} />
        </linearGradient>
      </defs>
      <ellipse cx="36" cy="84" rx="27" ry="3" fill="#000" opacity="0.16" />
      {Array.from({ length: back }, (_, i) => {
        const d = (back - i) * 2.6;
        return <rect key={i} x={8 + d} y={5 + d * 0.7} width="50" height="72" rx="3" fill="#fffaf0" stroke={p.gold} strokeWidth="0.8" />;
      })}
      <rect x="8" y="5" width="50" height="72" rx="3" fill={`url(#${gid})`} stroke={p.gold} strokeWidth="1.2" />
      <rect x="11.5" y="8.5" width="43" height="65" rx="2" fill="none" stroke={p.gold} strokeWidth="0.6" opacity="0.75" />
      {id === 'grantha_4p' && <rect x="8" y="5" width="5" height="72" rx="2" fill={p.gold} opacity="0.55" />}
      {id === 'love_2p' ? (
        <path d="M33 44 C22 35 20 29 24.5 25.5 C28 23 31.5 25 33 28.5 C34.5 25 38 23 41.5 25.5 C46 29 44 35 33 44 Z" fill={p.gold} />
      ) : (
        <>
          <circle cx="33" cy="33" r="11" fill="none" stroke={p.inkSoft} strokeOpacity="0.35" strokeWidth="3.2" />
          <circle cx="33" cy="33" r="11" fill="none" stroke={p.gold} strokeWidth="3.2" strokeLinecap="round" strokeDasharray="50 70" transform="rotate(-90 33 33)" />
        </>
      )}
      {[52, 57, 62].map((y, i) => (
        <rect key={y} x={20 + i * 2} y={y} width={26 - i * 4} height="1.8" rx="0.9" fill={p.goldSoft} opacity={0.9 - i * 0.2} />
      ))}
    </svg>
  );
};

export interface MilanPdfStudioProps {
  language: Lang;
  formatNumber: (v: string | number) => string;
  edition: MilanPdfEdition;
  onEdition: (id: MilanPdfEdition) => void;
  /** Price or "ready" of an edition; null while the whole app is free. */
  editionTag: (id: MilanPdfEdition) => { text: string; ready: boolean } | null;
  theme: MilanPdfTheme;
  themes: { id: MilanPdfTheme; dot: string; label: Tri }[];
  onTheme: (id: MilanPdfTheme) => void;
  busy: 'none' | 'download' | 'share';
  onBook: () => void;
  onSave: () => void;
  onShare: () => void;
  onPrint: () => void;
  /** Set when the PDF was only saved, because this browser could not hand the file over by itself. */
  saved: { canSend: boolean } | null;
  onSendSaved: () => void;
  onOpenApp: (app: 'whatsapp' | 'telegram' | 'gmail') => void;
  brand: AcharyaBranding;
  onBrand: (patch: Partial<AcharyaBranding>) => void;
  /** Paid pack of prints with the pandit's own name; null when it needs no purchase. */
  brandPack: { text: string; onBuy: () => void } | null;
}

export const MilanPdfStudio: React.FC<MilanPdfStudioProps> = (p) => {
  const { language, formatNumber } = p;
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const pick = (o: Tri) => o[language] || o.en;
  const [brandOpen, setBrandOpen] = useState(false);
  const working = p.busy !== 'none';
  const brandOn = p.brand.enabled && p.brand.studioName.trim().length > 0;

  const actions = [
    { id: 'book', icon: BookOpen, main: false, on: p.onBook, label: L('ବହି ଭଳି ଦେଖନ୍ତୁ', 'किताब में देखें', 'See as a book') },
    { id: 'save', icon: Download, main: true, on: p.onSave, label: L('PDF ସେଭ୍ କରନ୍ତୁ', 'PDF सेव करें', 'Save PDF') },
    { id: 'share', icon: Send, main: false, on: p.onShare, label: L('ପଠାନ୍ତୁ', 'भेजें', 'Send') },
    { id: 'print', icon: Printer, main: false, on: p.onPrint, label: L('ପ୍ରିଣ୍ଟ', 'प्रिंट', 'Print') },
  ];
  const fields: { key: 'studioName' | 'astrologerName' | 'phone' | 'address'; max: number; label: string; tel?: boolean }[] = [
    { key: 'studioName', max: 50, label: L('କେନ୍ଦ୍ର ବା ବ୍ୟୁରୋର ନାମ (ଜରୁରୀ)', 'केंद्र या ब्यूरो का नाम (ज़रूरी)', 'Centre or bureau name (needed)') },
    { key: 'astrologerName', max: 45, label: L('ପଣ୍ଡିତ ବା ଆଚାର୍ଯ୍ୟଙ୍କ ନାମ', 'पंडित या आचार्य का नाम', 'Name of the pandit or acharya') },
    { key: 'phone', max: 25, tel: true, label: L('WhatsApp / ଫୋନ୍ ନମ୍ବର', 'WhatsApp / फ़ोन नंबर', 'WhatsApp / phone number') },
    { key: 'address', max: 60, label: L('ସହର ଓ ରାଜ୍ୟ', 'शहर व राज्य', 'City and state') },
  ];

  return (
    <section data-testid="milan-pdf-studio" className="space-y-3">
      {/* 1. Which PDF */}
      <div role="radiogroup" aria-label={L('PDF ବାଛନ୍ତୁ', 'PDF चुनें', 'Pick a PDF')} className="grid gap-2.5 md:grid-cols-3">
        {MILAN_PDF_EDITIONS.map((ed) => {
          const on = p.edition === ed.id;
          const tag = p.editionTag(ed.id);
          return (
            <button
              key={ed.id}
              type="button"
              role="radio"
              aria-checked={on}
              data-testid={`milan-edition-${ed.id}`}
              onClick={() => p.onEdition(ed.id)}
              className={`dj-3d-press relative flex items-center gap-3 rounded-2xl border-2 p-3 text-left cursor-pointer ${on ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface'}`}
            >
              <EditionArt id={ed.id} theme={p.theme} />
              <span className="min-w-0 flex-1">
                <span className="block pr-7 text-base font-bold leading-snug text-dj-text">{pick(ed.title)}</span>
                <span className="block text-xs font-semibold text-dj-accent">
                  {L(`ମଲାଟ + ${formatNumber(ed.pages)} ପୃଷ୍ଠା`, `कवर + ${formatNumber(ed.pages)} पृष्ठ`, `Cover + ${ed.pages} page${ed.pages > 1 ? 's' : ''}`)}
                </span>
                <span className="mt-1 block text-xs leading-snug text-dj-muted">
                  {ed.id === 'grantha_4p'
                    ? L('ସବୁ କିଛି: ଗୁଣ, ଦୋଷ, ଗ୍ରହ, ଶୁଭ ଦିନ ଓ ଉପାୟ', 'सब कुछ: गुण, दोष, ग्रह, शुभ दिन व उपाय', 'Everything: gun, doshas, planets, good days and remedies')
                    : milanCoverContents(ed.id, language).map((c) => c.title).join(' · ')}
                </span>
                {tag && <span className={`mt-1 block text-xs font-bold ${tag.ready ? 'text-dj-good' : 'text-dj-text'}`}>{tag.text}</span>}
              </span>
              {on && (
                <span className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-dj-accent text-dj-on-accent">
                  <Check className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 2. Its colour */}
      <div data-testid="milan-pdf-theme-picker" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-dj-line bg-dj-surface px-3 py-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-dj-muted">
          <Palette className="h-4 w-4 text-dj-accent" aria-hidden="true" />
          {L('PDF ରଙ୍ଗ', 'PDF का रंग', 'PDF colour')}: <span className="text-dj-text">{pick((p.themes.find((s) => s.id === p.theme) || p.themes[0]).label)}</span>
        </span>
        <span className="ml-auto flex gap-1">
          {p.themes.map((sw) => (
            <button
              key={sw.id}
              type="button"
              aria-label={pick(sw.label)}
              aria-pressed={p.theme === sw.id}
              onClick={() => p.onTheme(sw.id)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full cursor-pointer active:scale-95"
            >
              <span className={`h-8 w-8 rounded-full bg-gradient-to-br ${sw.dot} ${p.theme === sw.id ? 'ring-2 ring-dj-accent ring-offset-2 ring-offset-dj-surface' : ''}`} />
            </button>
          ))}
        </span>
      </div>

      {/* 3. What to do with it */}
      <div data-testid="milan-pdf-actions" className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {actions.map((a) => {
          const Icon = a.icon;
          const spin = (a.id === 'save' && p.busy === 'download') || (a.id === 'share' && p.busy === 'share');
          return (
            <button
              key={a.id}
              type="button"
              data-testid={`milan-pdf-${a.id}`}
              onClick={a.on}
              disabled={working}
              className={`dj-3d-press inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-2xl px-3 text-center text-[0.9375rem] font-bold leading-tight cursor-pointer disabled:opacity-60 ${
                a.main ? 'bg-dj-accent text-dj-on-accent' : 'border border-dj-line bg-dj-surface text-dj-text'
              }`}
            >
              {spin ? <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden="true" /> : <Icon className={`h-5 w-5 shrink-0 ${a.main ? '' : 'text-dj-accent'}`} aria-hidden="true" />}
              {spin ? L('ତିଆରି ହେଉଛି…', 'बन रही है…', 'Making it…') : a.label}
            </button>
          );
        })}
      </div>

      {p.saved && (
        <div data-testid="milan-pdf-saved" role="status" className="space-y-2 rounded-2xl border border-dj-good/50 bg-dj-good/10 p-3">
          <p className="text-sm font-semibold leading-snug text-dj-text">
            {L(
              'PDF ଏହି ଡିଭାଇସ୍‌ରେ ସେଭ୍ ହୋଇଛି। ଆପ୍ ଖୋଲି ସେହି ଫାଇଲ୍ ନିଜେ ଯୋଡ଼ି ପଠାନ୍ତୁ।',
              'PDF इस डिवाइस पर सेव हो गई है। ऐप खोलकर वही फ़ाइल ख़ुद जोड़ें और भेजें।',
              'The PDF is saved on this device. Open an app, attach that file yourself and send it.'
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {p.saved.canSend && (
              <button type="button" data-testid="milan-pdf-send-again" onClick={p.onSendSaved} className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl bg-dj-accent px-3 text-sm font-bold text-dj-on-accent cursor-pointer">
                <Send className="h-4 w-4" aria-hidden="true" />
                {L('ଫାଇଲ୍ ପଠାନ୍ତୁ', 'फ़ाइल भेजें', 'Send the file')}
              </button>
            )}
            {([
              ['whatsapp', 'WhatsApp', MessageCircle],
              ['telegram', 'Telegram', Send],
              ['gmail', 'Gmail', Mail],
            ] as const).map(([app, name, Icon]) => (
              <button key={app} type="button" data-testid={`milan-open-${app}`} onClick={() => p.onOpenApp(app)} className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-dj-line bg-dj-surface px-3 text-sm font-semibold text-dj-text cursor-pointer">
                <Icon className="h-4 w-4 text-dj-accent" aria-hidden="true" />
                {name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 4. For pandits and marriage bureaus */}
      <div className="rounded-2xl border border-dj-line bg-dj-surface">
        <button
          type="button"
          data-testid="milan-pandit-pack-btn"
          aria-expanded={brandOpen}
          onClick={() => setBrandOpen((v) => !v)}
          className="flex min-h-[3.75rem] w-full items-center gap-3 px-3 py-2.5 text-left cursor-pointer"
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-dj-accent/15 text-dj-accent">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.9375rem] font-bold text-dj-text">{L('ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ', 'आचार्य स्टूडियो', 'Acharya Studio')}</span>
            <span data-testid="milan-brand-status" className={`block text-xs leading-snug ${brandOn ? 'font-semibold text-dj-good' : 'text-dj-muted'}`}>
              {brandOn
                ? `${L('PDF ରେ ଛାପା ହେବ', 'PDF पर छपेगा', 'Will be on the PDF')}: ${p.brand.studioName.trim()}`
                : L('ପଣ୍ଡିତ ଓ ମ୍ୟାରେଜ୍ ବ୍ୟୁରୋ ପାଇଁ: PDF ରେ ନିଜ ନାମ, ଫୋନ୍ ଓ QR', 'पंडित व मैरिज ब्यूरो के लिए: PDF पर अपना नाम, फ़ोन व QR', 'For pandits and marriage bureaus: your name, phone and QR on the PDF')}
            </span>
          </span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-dj-muted transition-transform ${brandOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {brandOpen && (
          <div data-testid="milan-pandit-studio-panel" className="space-y-3 border-t border-dj-line p-3">
            {p.brandPack && (
              <button type="button" onClick={p.brandPack.onBuy} className="min-h-[2.75rem] w-full rounded-xl bg-dj-accent px-3 text-sm font-bold text-dj-on-accent cursor-pointer">
                {p.brandPack.text}
              </button>
            )}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {fields.map((f) => (
                <label key={f.key} className="block text-xs font-semibold text-dj-muted">
                  {f.label}
                  <input
                    type={f.tel ? 'tel' : 'text'}
                    maxLength={f.max}
                    value={p.brand[f.key]}
                    data-testid={`milan-brand-${f.key}`}
                    onChange={(e) => p.onBrand({ [f.key]: e.target.value, enabled: true })}
                    className="mt-1 block min-h-[2.75rem] w-full rounded-xl border border-dj-line bg-dj-surface-2 px-3 text-base font-semibold text-dj-text outline-none focus:border-dj-accent"
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={brandOn}
              disabled={!p.brand.studioName.trim()}
              data-testid="milan-brand-switch"
              onClick={() => p.onBrand({ enabled: !p.brand.enabled })}
              className="flex min-h-[3rem] w-full items-center gap-3 rounded-xl bg-dj-surface-2 px-3 py-2 text-left cursor-pointer disabled:opacity-60"
            >
              <span className="min-w-0 flex-1 text-sm font-semibold text-dj-text">{L('ମୋ ନାମ PDF ରେ ଛାପନ୍ତୁ', 'मेरा नाम PDF पर छापें', 'Print my name on the PDF')}</span>
              <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${brandOn ? 'bg-dj-accent' : 'bg-dj-line'}`}>
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] ${brandOn ? 'left-6' : 'left-1'}`} />
              </span>
            </button>
            <p className="text-xs leading-snug text-dj-muted">
              {L(
                'QR ସ୍କାନ୍ କଲେ ଏହି ନମ୍ବରର WhatsApp ଖୋଲିବ। ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍‌ର ଛୋଟ ଚିହ୍ନ ମଧ୍ୟ ରହିବ।',
                'QR स्कैन करने पर इसी नंबर का WhatsApp खुलेगा। दिव्यज्योति ऐप का छोटा चिह्न भी रहेगा।',
                'The QR opens WhatsApp for this number. The small DivyaJyoti app mark stays too.'
              )}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
