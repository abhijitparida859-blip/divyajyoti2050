// Acharya Studio: where a pandit, acharya or marriage bureau fills in what is printed on their PDFs.
// The page they will hand over is drawn on top and changes with every letter typed.
import React, { useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, Check, ImagePlus, Maximize2, Minimize2, Plus, Trash2, X } from 'lucide-react';
import { DetailScreen } from '../ui/DetailScreen';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { compressProfilePhotoFile } from '../common/imageCompress';
import type { AcharyaBranding } from '../../core/commerce/entitlementService';
import { BRAND_MESSAGES, BRAND_SERVICES, MAX_SERVICES, MAX_SERVICE_LENGTH, brandName, brandQrs, cleanServices, hasCardPage, hasPhone, isEmail, isUpiId, logoFromFile, printedBrand, signatureFromFile } from '../../core/commerce/acharyaBrand';
import type { CoverPalette } from '../milan/MilanPdfCover';
import { AcharyaCardPage } from './AcharyaCardPage';

type Lang = 'or' | 'hi' | 'en';
type TextKey = 'studioName' | 'astrologerName' | 'title' | 'tagline' | 'phone' | 'phone2' | 'email' | 'website' | 'address' | 'upiId';
type PictureKey = 'logoDataUrl' | 'photoDataUrl' | 'signatureDataUrl';

interface Props {
  language: Lang;
  brand: AcharyaBranding;
  onBrand: (patch: Partial<AcharyaBranding>) => void;
  palette: CoverPalette;
  /** Opens the whole PDF as a book; with true on the pandit's own page. */
  onBook: (ownPage: boolean) => void;
  /** Opened before any couple is filled in: the button then leads to the birth details. */
  onFillCouple?: () => void;
  onClose: () => void;
}

const PAGE_W = 794;
const PAGE_H = 1123;

/** The A4 page at any width. */
const PagePreview: React.FC<{ width: number; children: React.ReactNode }> = ({ width, children }) => (
  <div className="shrink-0 overflow-hidden rounded-lg shadow-lg" style={{ width, height: (width * PAGE_H) / PAGE_W }} aria-hidden="true">
    <div style={{ width: PAGE_W, height: PAGE_H, display: 'flex', transform: `scale(${width / PAGE_W})`, transformOrigin: 'top left' }}>{children}</div>
  </div>
);

export const AcharyaStudioScreen: React.FC<Props> = ({ language, brand, onBrand, palette, onBook, onFillCouple, onClose }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  useBackToClose(true, 'djAcharyaStudio', onClose);
  const [big, setBig] = useState(false);
  const [ownService, setOwnService] = useState('');
  const [working, setWorking] = useState<PictureKey | null>(null);
  const [problem, setProblem] = useState<{ key: PictureKey; text: string } | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [room, setRoom] = useState(320);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setRoom(el.clientWidth);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const seeLarge = () => {
    setBig(true);
    boxRef.current?.scrollIntoView({ block: 'start' });
  };

  const services = cleanServices(brand.services);
  const named = brandName(brand).length > 0;
  const on = brand.enabled && named;
  const ownPage = on && hasCardPage(brand);
  const design = brand.cardDesign || 'royal';
  const full = services.length >= MAX_SERVICES;

  const setText = (key: TextKey, value: string) =>
    // The first letter of the name switches printing on; after that only the switch decides
    onBrand((key === 'studioName' || key === 'astrologerName') && !named && value.trim() ? { [key]: value, enabled: true } : { [key]: value });

  const toggleService = (s: string) => onBrand({ services: services.includes(s) ? services.filter((x) => x !== s) : cleanServices([...services, s]) });
  const addOwn = () => {
    if (!ownService.trim() || full) return;
    onBrand({ services: cleanServices([...services, ownService]) });
    setOwnService('');
  };

  const pickPicture = async (key: PictureKey, file?: File) => {
    if (!file) return;
    setProblem(null);
    setWorking(key);
    try {
      const out =
        key === 'photoDataUrl' ? (await compressProfilePhotoFile(file, 380, 110_000)) || '' : key === 'logoDataUrl' ? await logoFromFile(file) : await signatureFromFile(file);
      if (out) onBrand({ [key]: out });
      else
        setProblem({
          key,
          text:
            key === 'signatureDataUrl'
              ? L('ଏହି ଫଟୋରେ ହସ୍ତାକ୍ଷର ମିଳିଲା ନାହିଁ। ଧଳା କାଗଜରେ ଗାଢ଼ କଲମରେ ଲେଖି ପୁଣି ଫଟୋ ନିଅନ୍ତୁ।', 'इस फ़ोटो में हस्ताक्षर नहीं मिला। सफ़ेद काग़ज़ पर गहरे पेन से लिखकर फिर फ़ोटो लें।', 'No signature was found in this photo. Sign on white paper with a dark pen and take it again.')
              : L('ଏହି ଫଟୋ ଖୋଲିଲା ନାହିଁ। ଅନ୍ୟ ଫଟୋ ବାଛନ୍ତୁ।', 'यह फ़ोटो नहीं खुली। दूसरी फ़ोटो चुनें।', 'This picture could not be opened. Pick another one.'),
        });
    } finally {
      setWorking(null);
    }
  };

  const hint: Partial<Record<TextKey, string>> = {
    phone: brand.phone.trim() && !hasPhone(brand.phone) ? L('ପୂରା ୧୦ ଅଙ୍କର ନମ୍ବର ଲେଖିଲେ WhatsApp QR ଆସିବ।', 'पूरा १० अंकों का नंबर लिखने पर WhatsApp QR आएगा।', 'The WhatsApp QR comes with a full 10-digit number.') : '',
    upiId: (brand.upiId || '').trim() && !isUpiId(brand.upiId) ? L('UPI ID ଏପରି ହୁଏ: name@bank', 'UPI ID ऐसी होती है: name@bank', 'A UPI ID looks like this: name@bank') : '',
    email: (brand.email || '').trim() && !isEmail(brand.email) ? L('ଇମେଲ୍ ପୂରା ନୁହେଁ।', 'ईमेल पूरा नहीं है।', 'The email is not complete.') : '',
  };

  const qrs = brandQrs(brand);

  // Plain functions, not components: a component made inside this one would lose the keyboard at every letter
  const field = (key: TextKey, label: string, max: number, opts: { type?: string; place?: string; wide?: boolean } = {}) => (
    <label key={key} className={`block text-sm font-semibold text-dj-muted ${opts.wide ? 'sm:col-span-2' : ''}`}>
      {label}
      <input
        type={opts.type || 'text'}
        maxLength={max}
        value={brand[key] || ''}
        placeholder={opts.place}
        autoCapitalize={opts.type || key === 'upiId' || key === 'website' ? 'none' : undefined}
        data-testid={`milan-brand-${key}`}
        onChange={(e) => setText(key, e.target.value)}
        className="mt-1 block min-h-[2.75rem] w-full rounded-xl border border-dj-line bg-dj-surface-2 px-3 text-base font-semibold text-dj-text outline-none placeholder:font-normal placeholder:text-dj-muted/70 focus:border-dj-accent"
      />
      {hint[key] && <span className="mt-1 block text-xs font-semibold text-dj-bad">{hint[key]}</span>}
    </label>
  );

  const picture = (key: PictureKey, label: string, note: string) => {
    const src = brand[key];
    return (
      <div key={key} className="rounded-2xl border border-dj-line bg-dj-surface-2 p-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dj-line bg-white">
            {src ? <img src={src} alt="" className={`h-full w-full ${key === 'signatureDataUrl' ? 'object-contain p-1' : 'object-cover'}`} /> : <ImagePlus className="h-6 w-6 text-slate-400" aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-dj-text">{label}</div>
            <div className="text-xs leading-snug text-dj-muted">{note}</div>
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          <label className="inline-flex min-h-[2.75rem] flex-1 cursor-pointer items-center justify-center rounded-xl border border-dj-line bg-dj-surface px-3 text-sm font-bold text-dj-text focus-within:border-dj-accent">
            {working === key ? L('ତିଆରି ହେଉଛି…', 'बन रहा है…', 'Working…') : src ? L('ବଦଳାନ୍ତୁ', 'बदलें', 'Change') : L('ଫଟୋ ବାଛନ୍ତୁ', 'फ़ोटो चुनें', 'Pick a picture')}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              data-testid={`acharya-pick-${key}`}
              disabled={working !== null}
              onChange={(e) => {
                void pickPicture(key, e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {src && (
            <button type="button" aria-label={`${L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}: ${label}`} onClick={() => onBrand({ [key]: '' })} className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-dj-line bg-dj-surface text-dj-bad cursor-pointer">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        {problem?.key === key && <p role="alert" className="mt-2 text-xs font-semibold leading-snug text-dj-bad">{problem.text}</p>}
      </div>
    );
  };

  const part = (title: string, body: React.ReactNode, testId: string) => (
    <section data-testid={testId} className="space-y-3 rounded-2xl border border-dj-line bg-dj-surface p-3">
      <h3 className="text-base font-bold text-dj-text">{title}</h3>
      {body}
    </section>
  );

  const chip = (text: string, picked: boolean, onClick: () => void, key = text, off = false) => (
    <button
      key={key}
      type="button"
      aria-pressed={picked}
      disabled={off}
      onClick={onClick}
      className={`inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border px-3.5 text-left text-sm font-semibold cursor-pointer disabled:opacity-50 ${picked ? 'border-dj-accent bg-dj-accent/15 text-dj-text' : 'border-dj-line bg-dj-surface-2 text-dj-text'}`}
    >
      {picked && <Check className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />}
      {text}
    </button>
  );

  const toggle = (label: string, value: boolean, change: () => void, testId: string, off = false) => (
    <button type="button" role="switch" aria-checked={value} disabled={off} data-testid={testId} onClick={change} className="flex min-h-[3rem] w-full items-center gap-3 rounded-xl bg-dj-surface-2 px-3 py-2 text-left cursor-pointer disabled:opacity-60">
      <span className="min-w-0 flex-1 text-sm font-semibold text-dj-text">{label}</span>
      <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${value ? 'bg-dj-accent' : 'bg-dj-line'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] ${value ? 'left-6' : 'left-1'}`} />
      </span>
    </button>
  );

  const suggested = BRAND_SERVICES.map((s) => s[language]);
  const own = services.filter((s) => !suggested.includes(s));
  const shown: AcharyaBranding = named ? printedBrand(brand) : { ...brand, studioName: L('ଆପଣଙ୍କ କେନ୍ଦ୍ରର ନାମ', 'आपके केंद्र का नाम', 'Your centre’s name') };
  const small = Math.min(148, Math.round(room * 0.42));
  const nameFirst = () => document.querySelector<HTMLInputElement>('[data-testid="milan-brand-studioName"]')?.focus();
  // What happens next, always in sight: nobody has to guess where the details have gone
  const next = !named
    ? { head: L('ପ୍ରଥମେ ନାମ ଲେଖନ୍ତୁ', 'पहले नाम लिखें', 'Write the name first'), note: L('ଲେଖିବା ମାତ୍ରେ ଆପଣଙ୍କ ପୃଷ୍ଠା ଏଠାରେ ଦେଖାଯିବ', 'लिखते ही आपका पन्ना यहाँ दिखेगा', 'Your page shows here as you type') }
    : !on
      ? { head: L('ନାମ ଛାପିବା ବନ୍ଦ ଅଛି', 'नाम छापना बंद है', 'Printing your name is off'), note: L('ଚାଲୁ କରନ୍ତୁ, ତା’ପରେ PDF ରେ ଆସିବ', 'चालू करें, तब PDF में आएगा', 'Switch it on to have it on the PDF') }
      : ownPage
        ? { head: L('ସେଭ୍ ହୋଇଛି, ଆପଣଙ୍କ ପୃଷ୍ଠା ପ୍ରସ୍ତୁତ', 'सेव हो गया, आपका पन्ना तैयार है', 'Saved, your page is ready'), note: L('ଏହା PDF ର ଶେଷ ପୃଷ୍ଠା; ନାମ ମଲାଟରେ ମଧ୍ୟ', 'यह PDF का आख़िरी पन्ना है; नाम कवर पर भी है', 'It is the last page of the PDF; your name is on the cover too') }
        : { head: L('ସେଭ୍ ହୋଇଛି, ନାମ ମଲାଟରେ ଛପିବ', 'सेव हो गया, नाम कवर पर छपेगा', 'Saved, your name is on the cover'), note: brand.cardPage === false ? L('ଶେଷ ପୃଷ୍ଠା ଆପଣ ବନ୍ଦ ରଖିଛନ୍ତି', 'आख़िरी पन्ना आपने बंद रखा है', 'You have switched the last page off') : L('ଫୋନ୍ କିମ୍ବା ସେବା ଲେଖିଲେ ଶେଷ ପୃଷ୍ଠା ମଧ୍ୟ ଆସିବ', 'फ़ोन या सेवा लिखने पर आख़िरी पन्ना भी आएगा', 'Add a phone or a service to get your own last page') };

  return (
    <DetailScreen
      language={language}
      title={L('ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ', 'आचार्य स्टूडियो', 'Acharya Studio')}
      subtitle={L('PDF ରେ ଆପଣଙ୍କ ନାମ ଓ ପରିଚୟ', 'PDF पर आपका नाम और परिचय', 'Your name and details on the PDF')}
      onClose={onClose}
      testId="acharya-studio"
      zClass="z-[10034]"
      wide
      footer={
        <div className="flex items-center gap-3">
          <button type="button" data-testid="acharya-mini" aria-label={L('ବଡ଼ କରି ଦେଖନ୍ତୁ', 'बड़ा करके देखें', 'See it larger')} onClick={seeLarge} className="shrink-0 cursor-pointer lg:hidden">
            <PagePreview width={62}>
              <AcharyaCardPage brand={shown} language={language} palette={palette} />
            </PagePreview>
          </button>
          <div className="min-w-0 flex-1 space-y-1.5 lg:flex lg:items-center lg:gap-4 lg:space-y-0">
            <div role="status" data-testid="acharya-next" className="min-w-0 flex-1 leading-snug">
              <div className={`text-sm font-bold ${on ? 'text-dj-good' : 'text-dj-text'}`}>{next.head}</div>
              <div className="text-xs text-dj-muted">{next.note}</div>
            </div>
            <button
              type="button"
              data-testid="acharya-see-book"
              onClick={() => (!named ? nameFirst() : !on ? onBrand({ enabled: true }) : onFillCouple ? onFillCouple() : onBook(ownPage))}
              className="inline-flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl bg-dj-accent px-3 text-sm font-bold leading-tight text-dj-on-accent cursor-pointer lg:w-auto lg:px-6"
            >
              {on ? <BookOpen className="h-5 w-5 shrink-0" aria-hidden="true" /> : null}
              {!named ? L('ନାମ ଲେଖନ୍ତୁ', 'नाम लिखें', 'Write the name') : !on ? L('ଚାଲୁ କରନ୍ତୁ', 'चालू करें', 'Switch on') : onFillCouple ? L('ଏବେ ଯୋଡ଼ିର ଜନ୍ମ ବିବରଣୀ ଦିଅନ୍ତୁ', 'अब जोड़ी का जन्म विवरण भरें', "Now enter the couple's birth details") : L('PDF ଦେଖନ୍ତୁ, ସେଭ୍ କରନ୍ତୁ, ପଠାନ୍ତୁ', 'PDF देखें, सेव करें, भेजें', 'See, save or send the PDF')}
            </button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start">
        {/* The page itself */}
        <div className="space-y-3 rounded-2xl border border-dj-line bg-dj-surface p-3 lg:sticky lg:top-0">
          <div ref={boxRef}>
            <div className={big ? 'space-y-3' : 'flex gap-3 lg:block lg:space-y-3'}>
              <button type="button" data-testid="acharya-preview" aria-label={big ? L('ଛୋଟ କରନ୍ତୁ', 'छोटा करें', 'Make it smaller') : L('ବଡ଼ କରି ଦେଖନ୍ତୁ', 'बड़ा करके देखें', 'See it larger')} onClick={() => setBig((v) => !v)} className="block cursor-pointer text-left lg:pointer-events-none">
                <span className="lg:hidden">
                  <PagePreview width={big ? Math.min(room, 560) : small}>
                    <AcharyaCardPage brand={shown} language={language} palette={palette} />
                  </PagePreview>
                </span>
                <span className="hidden lg:block">
                  <PagePreview width={room}>
                    <AcharyaCardPage brand={shown} language={language} palette={palette} />
                  </PagePreview>
                </span>
              </button>
              <div className="min-w-0 flex-1 space-y-2">
                <div role="radiogroup" aria-label={L('ରୂପ', 'रूप', 'Look')} className={big ? 'grid grid-cols-3 gap-2' : 'grid gap-2 lg:grid-cols-3'}>
                  {(
                    [
                      ['royal', L('ରାଜସୀ', 'राजसी', 'Royal')],
                      ['cream', L('ଧଳା କାଗଜ', 'उजला काग़ज़', 'Light paper')],
                      ['modern', L('ଆଧୁନିକ', 'आधुनिक', 'Modern')],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={design === id}
                      data-testid={`acharya-design-${id}`}
                      onClick={() => onBrand({ cardDesign: id })}
                      className={`min-h-[2.75rem] rounded-xl border-2 px-2 text-sm font-bold leading-tight text-dj-text cursor-pointer ${design === id ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface-2'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => setBig((v) => !v)} className="inline-flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-dj-accent cursor-pointer lg:hidden">
                  {big ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
                  {big ? L('ଛୋଟ କରନ୍ତୁ', 'छोटा करें', 'Smaller') : L('ବଡ଼ କରି ଦେଖନ୍ତୁ', 'बड़ा देखें', 'See larger')}
                </button>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            {toggle(L('ମୋ ନାମ PDF ରେ ଛାପନ୍ତୁ', 'मेरा नाम PDF पर छापें', 'Print my name on the PDF'), on, () => onBrand({ enabled: !brand.enabled }), 'milan-brand-switch', !named)}
            {toggle(L('PDF ଶେଷରେ ଏହି ପୃଷ୍ଠା ଯୋଡ଼ନ୍ତୁ', 'PDF के आख़िर में यह पन्ना जोड़ें', 'Add this page at the end of the PDF'), on && brand.cardPage !== false, () => onBrand({ cardPage: brand.cardPage === false }), 'acharya-card-switch', !on)}
            {!named && <p className="text-xs font-semibold leading-snug text-dj-muted">{L('କେନ୍ଦ୍ର କିମ୍ବା ନିଜ ନାମ ଲେଖିଲେ ଛପା ଚାଲୁ ହେବ।', 'केंद्र का या अपना नाम लिखते ही छपाई चालू हो जाएगी।', 'Printing switches on as soon as you type your centre’s or your own name.')}</p>}
          </div>
        </div>

        <div className="space-y-3">
          {part(
            L('୧. ପରିଚୟ', '१. पहचान', '1. Who you are'),
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {field('studioName', L('କେନ୍ଦ୍ର ବା ବ୍ୟୁରୋର ନାମ', 'केंद्र या ब्यूरो का नाम', 'Centre or bureau name'), 50)}
                {field('astrologerName', L('ପଣ୍ଡିତ ବା ଆଚାର୍ଯ୍ୟଙ୍କ ନାମ', 'पंडित या आचार्य का नाम', 'Name of the pandit or acharya'), 45)}
                {field('title', L('ଉପାଧି ବା ଅନୁଭବ', 'उपाधि या अनुभव', 'Degree or experience'), 70, { place: L('ଯେପରି: ଜ୍ୟୋତିଷାଚାର୍ଯ୍ୟ', 'जैसे: ज्योतिषाचार्य', 'e.g. Jyotishacharya') })}
                {field('tagline', L('ଛୋଟ ପରିଚୟ ଲାଇନ୍', 'छोटी परिचय पंक्ति', 'A short line about you'), 70)}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {picture('photoDataUrl', L('ଆପଣଙ୍କ ଫଟୋ', 'आपकी फ़ोटो', 'Your photo'), L('ଗୋଲ ଫ୍ରେମ୍‌ରେ ଆସିବ', 'गोल घेरे में आएगी', 'Shown in a round frame'))}
                {picture('logoDataUrl', L('ଲୋଗୋ', 'लोगो', 'Logo'), L('ମଲାଟରେ ମଧ୍ୟ ଛାପା ହେବ', 'कवर पर भी छपेगा', 'Also printed on the cover'))}
              </div>
            </>,
            'acharya-part-who'
          )}
          {part(
            L('୨. ଯୋଗାଯୋଗ ଓ QR', '२. संपर्क और QR', '2. Contact and QR'),
            <div className="grid gap-3 sm:grid-cols-2">
              {field('phone', L('WhatsApp ନମ୍ବର', 'WhatsApp नंबर', 'WhatsApp number'), 25, { type: 'tel' })}
              {field('phone2', L('ଅନ୍ୟ ଫୋନ୍ ନମ୍ବର', 'दूसरा फ़ोन नंबर', 'Second phone number'), 25, { type: 'tel' })}
              {field('address', L('ପୂରା ଠିକଣା', 'पूरा पता', 'Full address'), 120, { wide: true })}
              {field('email', L('ଇମେଲ୍', 'ईमेल', 'Email'), 60, { type: 'email' })}
              {field('website', L('ୱେବସାଇଟ୍', 'वेबसाइट', 'Website'), 80, { type: 'url', place: 'example.com' })}
              {field('upiId', L('UPI ID (ଦକ୍ଷିଣା ପାଇଁ QR)', 'UPI ID (दक्षिणा के लिए QR)', 'UPI ID (QR for payments)'), 60, { place: 'name@bank', wide: true })}
              {qrs.length > 0 && (
                <div data-testid="acharya-qr-check" className="space-y-2 rounded-2xl border border-dj-line bg-dj-surface-2 p-3 sm:col-span-2">
                  <div className="text-sm font-bold text-dj-text">{L('QR କେଉଁଠାକୁ ଯାଏ', 'QR कहाँ ले जाता है', 'Where each QR goes')}</div>
                  {qrs.map((q) => (
                    <div key={q.id} className="flex items-center gap-3">
                      <div className="min-w-0 flex-1 text-sm leading-snug text-dj-muted">
                        <span className="block break-all font-semibold text-dj-text">{q.shown}</span>
                        {q.id === 'whatsapp'
                          ? L('ସ୍କାନ୍ କଲେ ଆପଣଙ୍କ ଏହି ନମ୍ବରର WhatsApp ଚାଟ୍ ଖୋଲିବ।', 'स्कैन करने पर आपके इसी नंबर की WhatsApp चैट खुलेगी।', 'A scan opens a WhatsApp chat with this number of yours.')
                          : q.id === 'upi'
                            ? L('ସ୍କାନ୍ କଲେ PhonePe, Google Pay ଭଳି ଆପ୍ ଖୋଲିବ, ଟଙ୍କା ସିଧା ଆପଣଙ୍କ UPI ID କୁ ଯିବ। ଟଙ୍କା ଦେବା ଲୋକ ନିଜେ ପରିମାଣ ଲେଖିବେ।', 'स्कैन करने पर PhonePe, Google Pay जैसा ऐप खुलेगा और पैसा सीधे आपकी UPI ID पर जाएगा। रकम देने वाला ख़ुद लिखेगा।', 'A scan opens PhonePe, Google Pay or the like; the money goes straight to your UPI ID. The payer types the amount.')
                            : L('ସ୍କାନ୍ କଲେ ଆପଣଙ୍କ ୱେବସାଇଟ୍ ଖୋଲିବ।', 'स्कैन करने पर आपकी वेबसाइट खुलेगी।', 'A scan opens your website.')}
                      </div>
                      <a
                        href={q.value}
                        target={q.id === 'upi' ? undefined : '_blank'}
                        rel="noopener noreferrer"
                        data-testid={`acharya-qr-try-${q.id}`}
                        className="inline-flex min-h-[2.75rem] shrink-0 items-center rounded-xl border border-dj-line bg-dj-surface px-3 text-sm font-bold text-dj-text"
                      >
                        {L('ପରଖନ୍ତୁ', 'जाँचें', 'Try it')}
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>,
            'acharya-part-contact'
          )}
          {part(
            `${L('୩. ସେବା', '३. सेवाएँ', '3. Services')} (${services.length}/${MAX_SERVICES})`,
            <>
              <div className="flex flex-wrap gap-2">
                {suggested.map((s) => chip(s, services.includes(s), () => toggleService(s), s, full && !services.includes(s)))}
                {own.map((s) => (
                  <button key={s} type="button" onClick={() => toggleService(s)} aria-label={`${L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}: ${s}`} className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-dj-accent bg-dj-accent/15 px-3.5 text-sm font-semibold text-dj-text cursor-pointer">
                    {s}
                    <X className="h-4 w-4 shrink-0 text-dj-muted" aria-hidden="true" />
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ownService}
                  maxLength={MAX_SERVICE_LENGTH}
                  disabled={full}
                  data-testid="acharya-own-service"
                  placeholder={L('ନିଜ ସେବା ଲେଖନ୍ତୁ', 'अपनी सेवा लिखें', 'Type your own service')}
                  aria-label={L('ନିଜ ସେବା ଲେଖନ୍ତୁ', 'अपनी सेवा लिखें', 'Type your own service')}
                  onChange={(e) => setOwnService(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addOwn();
                  }}
                  className="min-h-[2.75rem] min-w-0 flex-1 rounded-xl border border-dj-line bg-dj-surface-2 px-3 text-base font-semibold text-dj-text outline-none placeholder:font-normal placeholder:text-dj-muted/70 focus:border-dj-accent disabled:opacity-50"
                />
                <button type="button" data-testid="acharya-add-service" aria-label={L('ଯୋଡ଼ନ୍ତୁ', 'जोड़ें', 'Add')} disabled={full || !ownService.trim()} onClick={addOwn} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-dj-accent text-dj-on-accent cursor-pointer disabled:opacity-50">
                  <Plus className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </>,
            'acharya-part-services'
          )}
          {part(
            L('୪. ଆଶୀର୍ବାଦ ଓ ହସ୍ତାକ୍ଷର', '४. आशीर्वाद और हस्ताक्षर', '4. Blessing and signature'),
            <>
              <div className="flex flex-wrap gap-2">{BRAND_MESSAGES.map((m) => chip(m[language], brand.message === m[language], () => onBrand({ message: brand.message === m[language] ? '' : m[language] })))}</div>
              <label className="block text-sm font-semibold text-dj-muted">
                {L('ନିଜ ସନ୍ଦେଶ', 'अपना संदेश', 'Your own message')}
                <textarea
                  rows={2}
                  maxLength={160}
                  value={brand.message || ''}
                  data-testid="milan-brand-message"
                  onChange={(e) => onBrand({ message: e.target.value })}
                  className="mt-1 block w-full rounded-xl border border-dj-line bg-dj-surface-2 px-3 py-2 text-base font-semibold text-dj-text outline-none focus:border-dj-accent"
                />
              </label>
              {picture('signatureDataUrl', L('ହସ୍ତାକ୍ଷର ବା ମୋହର', 'हस्ताक्षर या मोहर', 'Signature or stamp'), L('ଧଳା କାଗଜର ଫଟୋ ନିଅନ୍ତୁ; କାଗଜ ହଟି କେବଳ ଲେଖା ରହିବ', 'सफ़ेद काग़ज़ की फ़ोटो लें; काग़ज़ हट जाएगा, सिर्फ़ लिखावट रहेगी', 'Photograph it on white paper; the paper is removed and only the ink stays'))}
            </>,
            'acharya-part-sign'
          )}
          <p className="px-1 text-xs leading-snug text-dj-muted">
            {L('ଏହି ସବୁ ତଥ୍ୟ କେବଳ ଏହି ଫୋନରେ ରହେ ଏବଂ ଆପଣଙ୍କ PDF ରେ ଛାପା ହୁଏ। ଦିବ୍ୟଜ୍ୟୋତି ଆପ୍‌ର ଛୋଟ ନାମ ମଧ୍ୟ ରହେ।', 'यह सारी जानकारी सिर्फ़ इसी फ़ोन में रहती है और आपकी PDF पर छपती है। दिव्यज्योति ऐप का छोटा नाम भी रहता है।', 'All of this stays on this phone and is printed on your PDFs. The small DivyaJyoti app name stays too.')}
          </p>
        </div>
      </div>
    </DetailScreen>
  );
};
