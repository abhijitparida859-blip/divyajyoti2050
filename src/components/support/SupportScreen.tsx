// "Support the app": a gift to the maker by UPI, opened from the Services menu and Settings.
// Rules in core/support/support.ts: nothing is given back for it, and the app never says a payment
// has arrived, because it cannot know.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarCheck, Check, Copy, Download, Info, MessageCircle, QrCode, Smartphone, Sparkles, Star } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
import { generateQrSvgData } from '../../core/qr/offlineQrGenerator';
import { savePosterImage } from '../../core/share/mobilePosterShare';
import { lampsFor, readAmount, SUPPORT_AMOUNTS, SUPPORT_MAX, SUPPORT_PAYEE, supportUpiLink, type SupportPayee } from '../../core/support/support';
import { FeedbackSheet } from '../settings/FeedbackSheet';
import { DetailScreen } from '../ui/DetailScreen';
import { DeepDaanPicture } from './DeepDaanPicture';
import { drawSupportQrCard } from './supportQrCard';

type Tri = { or: string; hi: string; en: string };

const card = 'rounded-3xl border border-dj-line bg-dj-surface p-4 shadow-sm';
const quiet =
  'inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-sm font-semibold cursor-pointer active:scale-[0.98]';

const payeeNotes = (name: string): Tri[] => [
  {
    or: `ଟଙ୍କା ପଠାଇବା ପୂର୍ବରୁ ଆପଣଙ୍କ UPI ଆପରେ ନାମ “${name}” ଦେଖାଯାଉଛି କି ନାହିଁ ଦେଖନ୍ତୁ।`,
    hi: `पैसे भेजने से पहले अपने UPI ऐप में नाम “${name}” देख लें।`,
    en: `Before you send, check that your UPI app shows the name “${name}”.`,
  },
  {
    or: 'ଏହା ଆପ୍ ତିଆରି କରିବା ଲୋକଙ୍କୁ ଦିଆଯାଉଥିବା ଉପହାର, କୌଣସି ଦାତବ୍ୟ ସଂସ୍ଥାକୁ ଦାନ ନୁହେଁ। ତେଣୁ ଟିକସ ଛାଡ଼ (80G) ରସିଦ ମିଳେ ନାହିଁ।',
    hi: 'यह ऐप बनाने वाले को उपहार है, किसी धर्मार्थ संस्था को दान नहीं। इसलिए टैक्स छूट (80G) की रसीद नहीं मिलती।',
    en: 'This is a gift to the maker of the app, not a donation to a charity, so there is no 80G tax receipt.',
  },
  {
    or: 'ସହଯୋଗ ଦେଲେ ଆପରେ କିଛି ଅଧିକ ଖୋଲେ ନାହିଁ, ନ ଦେଲେ କିଛି ବନ୍ଦ ହୁଏ ନାହିଁ।',
    hi: 'सहयोग देने से ऐप में कुछ अलग नहीं खुलता, और न देने से कुछ बंद नहीं होता।',
    en: 'Giving opens nothing extra in the app, and not giving closes nothing.',
  },
  {
    or: 'ଦେୟ ଆପଣଙ୍କ UPI ଆପରେ ହୁଏ। ଏହି ଆପ୍ ଆପଣଙ୍କ ବ୍ୟାଙ୍କ ବିବରଣୀ ବା ଦେୟର ଖବର ଜାଣେ ନାହିଁ।',
    hi: 'भुगतान आपके UPI ऐप में होता है। यह ऐप न आपके बैंक की जानकारी देखता है, न भुगतान की ख़बर पाता है।',
    en: 'You pay inside your own UPI app. This app sees neither your bank details nor whether a payment was made.',
  },
];

/** What the maker uses the support for (the owner's words, 22 Dec 2026). No promise of a date or a feature. */
const USES: { Icon: typeof Star; text: Tri }[] = [
  {
    Icon: Sparkles,
    text: {
      or: 'ଆପ୍‌କୁ ଆହୁରି ଉନ୍ନତ କରିବା: ନୂଆ ସୁବିଧା ଓ ଆହୁରି ସୁନ୍ଦର ଡିଜାଇନ୍',
      hi: 'ऐप को और उन्नत बनाना: नई सुविधाएँ और ज़्यादा सुंदर डिज़ाइन',
      en: 'Making the app more advanced: new features and better design',
    },
  },
  {
    Icon: CalendarCheck,
    text: {
      or: 'ସବୁ ରାଜ୍ୟର ତିଥି, ପର୍ବ ଓ ସ୍ଥାନର ତଥ୍ୟ ଯାଞ୍ଚ ଓ ସୁଧାର',
      hi: 'हर राज्य की तिथि, पर्व और जगहों के डेटा की जाँच और सुधार',
      en: 'Checking and correcting the dates, festivals and places of every state',
    },
  },
  {
    Icon: Smartphone,
    text: {
      or: 'ନୂଆ ଓ ପୁରୁଣା ସବୁ ଫୋନରେ ଆପ୍ ଠିକ୍ ଚାଲୁ, ସେଥିପାଇଁ ପରୀକ୍ଷା',
      hi: 'नए-पुराने हर फ़ोन पर ऐप ठीक चले, इसके लिए जाँच',
      en: 'Testing, so that the app runs well on new and old phones',
    },
  },
];

/** A phone or tablet can hand over to a payment app; a computer shows the code to scan. */
const isTouchDevice = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

export const SupportBody: React.FC<{ payee: SupportPayee; amount: number | null; typed: string; onPick: (n: number | null) => void; onType: (s: string) => void; opened: boolean }> = ({
  payee, amount, typed, onPick, onType, opened,
}) => {
  const { language, formatNumber } = useI18n();
  const pick = (x: Tri) => x[language];
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState<'yes' | 'no' | null>(null);
  const [feedback, setFeedback] = useState(false);
  const link = supportUpiLink(amount, payee);
  const qr = useMemo(() => generateQrSvgData(link, 4), [link]);
  const rupees = (n: number) => `₹${formatNumber(n)}`;
  const typedWrong = typed.trim() !== '' && readAmount(typed) === null;
  useEffect(() => setSaved(null), [link]);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(payee.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false); // the ID stays selectable on screen
    }
  };
  const saveQr = async () => {
    const png = await drawSupportQrCard(link, {
      title: pick({ or: 'ଦିବ୍ୟଜ୍ୟୋତି ସହଯୋଗ', hi: 'दिव्यज्योति सहयोग', en: 'Support DivyaJyoti' }),
      amount: amount ? rupees(amount) : null,
      name: payee.name,
      upiId: payee.upiId,
      foot: pick({ or: 'ଯେକୌଣସି UPI ଆପରେ ସ୍କାନ୍ କରନ୍ତୁ', hi: 'किसी भी UPI ऐप से स्कैन करें', en: 'Scan with any UPI app' }),
    });
    if (!png) return setSaved('no');
    try {
      await savePosterImage(png, 'DivyaJyoti_support_QR.png');
      setSaved('yes');
    } catch {
      setSaved('no');
    }
  };
  const tellFriend = `https://wa.me/?text=${encodeURIComponent(
    `${pick({
      or: 'ମୁଁ ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ଆପ୍ ବ୍ୟବହାର କରୁଛି: ପାଞ୍ଜି, କ୍ୟାଲେଣ୍ଡର, କୁଣ୍ଡଳୀ ଓ ଶୁଭ ମୁହୂର୍ତ୍ତ।',
      hi: 'मैं दिव्यज्योति वैदिक पंचांग ऐप इस्तेमाल करता/करती हूँ: पंचांग, कैलेंडर, कुंडली और शुभ मुहूर्त।',
      en: 'I use the DivyaJyoti Vedic Panchang app: Panchang, calendar, Kundali and good times.',
    })}\n${APP_PLAY_STORE_URL}`
  )}`;

  return (
    <>
      <section className="overflow-hidden rounded-3xl border border-dj-line bg-dj-surface shadow-sm">
        <DeepDaanPicture
          lamps={lampsFor(amount)}
          label={pick({ or: 'ରାତିର ନଦୀରେ ଭାସୁଥିବା ଦୀପ', hi: 'रात की नदी पर तैरते दीये', en: 'Lamps floating on a river at night' })}
        />
        <div className="px-4 pb-4 pt-3 text-center">
          <h3 className="text-xl font-bold leading-snug">{pick({ or: 'ଆପଣଙ୍କ ତରଫରୁ ଗୋଟିଏ ଦୀପ', hi: 'एक दीया आपकी ओर से', en: 'A lamp from you' })}</h3>
          <p className="mt-1.5 text-base leading-relaxed text-dj-muted">
            {pick({
              or: 'ଦିବ୍ୟଜ୍ୟୋତି ଆପଣଙ୍କ କାମରେ ଆସୁଛି? ମନ ହେଲେ ନିଜ ଇଚ୍ଛାରେ ସହଯୋଗ ଦିଅନ୍ତୁ। ଏହା ସିଧା ଆପ୍ ତିଆରି କରିବା ଲୋକଙ୍କ ପାଖରେ ପହଞ୍ଚେ।',
              hi: 'दिव्यज्योति आपके काम आता है? मन हो तो अपनी इच्छा से सहयोग दें। यह सीधे ऐप बनाने वाले तक पहुँचता है।',
              en: 'Is DivyaJyoti useful to you? If you wish, support it with any amount. It goes straight to the maker of the app.',
            })}
          </p>
        </div>
      </section>

      {opened && (
        <section role="status" data-testid="support-thanks" className="rounded-3xl border border-dj-good/40 bg-dj-good/10 p-4">
          <p className="text-base font-bold text-dj-good">{pick({ or: 'ପଠାଇ ଦେଇଥିଲେ, ହୃଦୟରୁ ଧନ୍ୟବାଦ!', hi: 'भेज दिया हो, तो दिल से धन्यवाद!', en: 'If you have sent it, thank you from the heart!' })}</p>
          <p className="mt-1 text-sm leading-relaxed">
            {pick({
              or: 'UPI ଆପ୍ ଖୋଲିଲା ନାହିଁ ବା ଦେୟ ହେଲା ନାହିଁ? ତଳର QR କିମ୍ବା UPI ID ବ୍ୟବହାର କରନ୍ତୁ।',
              hi: 'UPI ऐप नहीं खुला या भुगतान नहीं हुआ? नीचे का QR या UPI ID इस्तेमाल करें।',
              en: 'Did no UPI app open, or did the payment not go through? Use the QR code or the UPI ID below.',
            })}
          </p>
        </section>
      )}

      <section className={card} data-testid="support-uses">
        <h3 className="text-base font-bold">{pick({ or: 'ଆପଣଙ୍କ ସହଯୋଗ କେଉଁଥିରେ ଲାଗେ', hi: 'आपका सहयोग किस काम आता है', en: 'What your support is used for' })}</h3>
        <ul className="mt-3 space-y-2.5">
          {USES.map(({ Icon, text }) => (
            <li key={text.en} className="flex items-start gap-3">
              <span className="shrink-0 rounded-xl bg-dj-accent/10 p-2 text-dj-accent">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="pt-1 text-base leading-snug">{pick(text)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm leading-relaxed text-dj-muted">
          {pick({
            or: '₹୧୧ ହେଉ କି ₹୫୦୧, ପ୍ରତ୍ୟେକ ସହଯୋଗ ଆମ ପାଇଁ ମୂଲ୍ୟବାନ।',
            hi: '₹११ हो या ₹५०१, हर सहयोग हमारे लिए क़ीमती है।',
            en: 'Be it ₹11 or ₹501, every bit of support matters to us.',
          })}
        </p>
      </section>

      <section className={card}>
        <h3 className="text-base font-bold">{pick({ or: 'କେତେ ଦେବେ?', hi: 'कितना देना चाहेंगे?', en: 'How much would you like to give?' })}</h3>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group">
          {SUPPORT_AMOUNTS.map((a) => (
            <button
              key={a}
              type="button"
              data-testid={`support-amount-${a}`}
              aria-pressed={amount === a && !typed}
              onClick={() => onPick(amount === a && !typed ? null : a)}
              className={`min-h-[3.25rem] rounded-2xl border text-lg font-bold cursor-pointer active:scale-[0.97] ${
                amount === a && !typed ? 'border-dj-accent bg-dj-accent text-dj-on-accent' : 'border-dj-line bg-dj-surface-2 text-dj-text'
              }`}
            >
              {rupees(a)}
            </button>
          ))}
        </div>
        <label className="mt-3 block">
          <span className="text-sm text-dj-muted">{pick({ or: 'କିମ୍ବା ନିଜ ଇଚ୍ଛାର ରାଶି ଲେଖନ୍ତୁ', hi: 'या अपनी इच्छा की राशि लिखें', en: 'Or write your own amount' })}</span>
          <span className="mt-1 flex items-center rounded-2xl border border-dj-line bg-dj-bg px-4 focus-within:border-dj-accent">
            <span className="text-lg font-bold text-dj-muted" aria-hidden="true">₹</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              autoComplete="off"
              value={typed}
              data-testid="support-own-amount"
              aria-invalid={typedWrong}
              onChange={(e) => onType(e.target.value)}
              className="min-h-[3rem] w-full min-w-0 bg-transparent px-2 text-lg font-semibold text-dj-text outline-none"
            />
          </span>
          {typedWrong && (
            <span role="alert" className="mt-1 block text-sm text-dj-bad">
              {pick({
                or: `₹୧ ରୁ ${rupees(SUPPORT_MAX)} ଭିତରେ ପୂର୍ଣ୍ଣ ଟଙ୍କା ଲେଖନ୍ତୁ।`,
                hi: `₹१ से ${rupees(SUPPORT_MAX)} तक पूरे रुपये लिखें।`,
                en: `Write whole rupees between ₹1 and ${rupees(SUPPORT_MAX)}.`,
              })}
            </span>
          )}
        </label>
      </section>

      <section className={card}>
        <h3 className="flex items-center gap-2 text-base font-bold">
          <QrCode className="h-5 w-5 text-dj-accent" aria-hidden="true" />
          {pick({ or: 'QR କିମ୍ବା UPI ID ରେ', hi: 'QR या UPI ID से', en: 'By QR code or UPI ID' })}
        </h3>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <div className="mx-auto w-44 shrink-0 rounded-2xl border border-dj-line bg-white p-1.5">
            <svg viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`} className="block w-full" role="img" aria-label="UPI QR" data-testid="support-qr" data-link={link} shapeRendering="crispEdges">
              <path d={qr.pathD} fill="#000000" />
            </svg>
          </div>
          <div className="min-w-[12rem] flex-1 space-y-2.5">
            <div>
              <div className="text-lg font-bold leading-snug" data-no-translit="">{payee.name}</div>
              <div className="select-all break-all text-base font-semibold text-dj-accent" data-testid="support-upi-id" data-no-translit="">{payee.upiId}</div>
              {amount && <div className="text-sm text-dj-muted">{pick({ or: 'ରାଶି', hi: 'राशि', en: 'Amount' })}: <b className="text-dj-text">{rupees(amount)}</b></div>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copyId} data-testid="support-copy" className={`${quiet} flex-1 whitespace-nowrap`}>
                {copied ? <Check className="h-4 w-4 text-dj-good" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                {copied ? pick({ or: 'କପି ହେଲା', hi: 'कॉपी हुआ', en: 'Copied' }) : pick({ or: 'ID କପି', hi: 'ID कॉपी', en: 'Copy ID' })}
              </button>
              <button type="button" onClick={saveQr} data-testid="support-save-qr" className={`${quiet} flex-1 whitespace-nowrap`}>
                <Download className="h-4 w-4" aria-hidden="true" />
                {pick({ or: 'QR ସେଭ୍', hi: 'QR सेव', en: 'Save QR' })}
              </button>
            </div>
          </div>
        </div>
        <p role={saved ? 'status' : undefined} className={`mt-3 text-sm leading-relaxed ${saved === 'no' ? 'text-dj-bad' : 'text-dj-muted'}`}>
          {saved === 'yes'
            ? pick({
                or: 'QR ସେଭ୍ ହୋଇଗଲା। UPI ଆପ୍ ଖୋଲନ୍ତୁ → ସ୍କାନ୍ → ଗ୍ୟାଲେରିରୁ ଏହି ଫଟୋ ବାଛନ୍ତୁ।',
                hi: 'QR सेव हो गया। UPI ऐप खोलें → स्कैन → गैलरी से यह फ़ोटो चुनें।',
                en: 'The QR is saved. Open your UPI app → Scan → pick this photo from the gallery.',
              })
            : saved === 'no'
              ? pick({ or: 'QR ସେଭ୍ ହେଲା ନାହିଁ। ଉପରର UPI ID କପି କରନ୍ତୁ।', hi: 'QR सेव नहीं हुआ। ऊपर की UPI ID कॉपी करें।', en: 'The QR could not be saved. Copy the UPI ID above.' })
              : pick({
                  or: 'ଅନ୍ୟ ଫୋନରୁ ସ୍କାନ୍ କରନ୍ତୁ, କିମ୍ବା QR ସେଭ୍ କରି ନିଜ UPI ଆପରେ ଗ୍ୟାଲେରିରୁ ବାଛନ୍ତୁ।',
                  hi: 'दूसरे फ़ोन से स्कैन करें, या QR सेव करके अपने UPI ऐप में गैलरी से चुनें।',
                  en: 'Scan it from another phone, or save it and pick it from the gallery in your UPI app.',
                })}
        </p>
      </section>

      <section className={card} data-testid="support-notes">
        <h3 className="flex items-center gap-2 text-base font-bold">
          <Info className="h-5 w-5 text-dj-accent" aria-hidden="true" />
          {pick({ or: 'ଜାଣି ରଖନ୍ତୁ', hi: 'यह जान लें', en: 'Good to know' })}
        </h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-dj-muted">
          {payeeNotes(payee.name).map((n) => (
            <li key={n.en}>{pick(n)}</li>
          ))}
        </ul>
      </section>

      <section className={card}>
        <h3 className="text-base font-bold">{pick({ or: 'ଟଙ୍କା ବିନା ମଧ୍ୟ ସାହାଯ୍ୟ', hi: 'बिना पैसे के भी मदद', en: 'Help without money' })}</h3>
        <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
          <a href={tellFriend} target="_blank" rel="noopener noreferrer" data-testid="support-tell" className={`${quiet} text-center`}>
            <MessageCircle className="h-4 w-4 shrink-0 text-dj-good" aria-hidden="true" />
            {pick({ or: 'ସାଙ୍ଗଙ୍କୁ କୁହନ୍ତୁ', hi: 'दोस्त को बताएँ', en: 'Tell a friend' })}
          </a>
          <button type="button" onClick={() => setFeedback(true)} data-testid="support-feedback" className={quiet}>
            <Star className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
            {pick({ or: 'ମୂଲ୍ୟାଙ୍କନ ଓ ମତାମତ', hi: 'रेटिंग व सुझाव', en: 'Rate and feedback' })}
          </button>
        </div>
      </section>
      <FeedbackSheet open={feedback} onClose={() => setFeedback(false)} />
    </>
  );
};

export const SupportScreen: React.FC<{ onClose: () => void; payee?: SupportPayee }> = ({ onClose, payee = SUPPORT_PAYEE }) => {
  const { language, formatNumber } = useI18n();
  const pick = (x: Tri) => x[language];
  const [picked, setPicked] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [opened, setOpened] = useState(false);
  const [touch] = useState(isTouchDevice);
  const wrong = typed.trim() !== '' && readAmount(typed) === null;
  const amount = typed.trim() ? readAmount(typed) : picked;
  const top = useRef<HTMLDivElement | null>(null);

  return (
    <DetailScreen
      language={language}
      title={pick({ or: 'ଆପ୍‌କୁ ସହଯୋଗ', hi: 'ऐप को सहयोग', en: 'Support the app' })}
      onClose={onClose}
      testId="support-screen"
      zClass="z-[10036]"
      footer={
        touch ? (
          <a
            href={wrong ? undefined : supportUpiLink(amount, payee)}
            aria-disabled={wrong}
            data-testid="support-pay"
            onClick={(e) => {
              if (wrong) return e.preventDefault();
              setOpened(true);
              top.current?.scrollIntoView({ block: 'start' });
            }}
            className={`flex min-h-[3.25rem] w-full items-center justify-center rounded-2xl bg-dj-accent px-3 text-center text-base font-bold text-dj-on-accent active:scale-[0.99] ${wrong ? 'opacity-50' : ''}`}
          >
            {amount
              ? pick({ or: `₹${formatNumber(amount)} · UPI ଆପ୍ ଖୋଲନ୍ତୁ`, hi: `₹${formatNumber(amount)} · UPI ऐप खोलें`, en: `₹${amount} · Open UPI app` })
              : pick({ or: 'UPI ଆପ୍ ଖୋଲନ୍ତୁ', hi: 'UPI ऐप खोलें', en: 'Open UPI app' })}
          </a>
        ) : undefined
      }
    >
      <div ref={top} className="space-y-3">
        <SupportBody
          payee={payee}
          amount={amount}
          typed={typed}
          opened={opened}
          onPick={(n) => {
            setPicked(n);
            setTyped('');
          }}
          onType={setTyped}
        />
      </div>
    </DetailScreen>
  );
};
