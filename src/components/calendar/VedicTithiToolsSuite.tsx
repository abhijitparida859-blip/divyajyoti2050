// The Puja shopping list with its printable card. 'status' passes through to the greeting studio.
// The family's Tithi dates live in one place: Family Tithi dates (daily/TithiYaadScreen).
import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Download, Expand, PlayCircle, Printer, Share2 } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { generateVedicSankalpa, type DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import { FESTIVAL_PUJA_SAMAGRI_KITS } from '../../core/panjika/tithiAnniversaryEngine';
import { exportPujaCard, PUJA_CARD_COLOURS, PUJA_CARD_H, PUJA_CARD_W, renderPujaCard, type PujaCardColour, type PujaCardInput } from '../../core/panjika/pujaCard';
import { pujaKitFor } from '../../core/daily/festivalToday';
import { APP_PLAY_STORE_URL } from '../../core/appLinks';
import { getPreviewStampText, type WishOccasionId } from '../../core/social/royalWishCatalog';
import { printImageDataUrl } from '../../core/share/mobilePosterShare';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { StatusStudio, type StudioFormat } from '../studio/StatusStudio';
import { BookScreen, bookActionClass } from '../book/BookScreen';
import { MONTH_NAMES } from './calendarShared';
import { cardClass, Chips, rowButtonClass } from './calendarUi';

export type VedicTithiToolKey = 'status' | 'puja_kit';
interface Props {
  selectedDayInfo: DynamicOdiaDayInfo;
  cityLabel: string;
  stateLabel: string;
  stateEn: string;
  editionId: string;
  lat: number;
  lon: number;
  currentYear: number;
  controlledTool: VedicTithiToolKey;
  toolSignal?: number;
  onJumpToDate?: (year: number, month0: number, day: number) => void;
  initialOccasion?: WishOccasionId;
  initialFormat?: StudioFormat;
  /** Date already in the date box (YYYY-MM-DD); empty by default. */
  initialSourceDate?: string;
  gitaOverride?: { sanskrit: string; meaning: string; reference: string };
  formattedDateLabel?: string;
}

const inputClass = 'min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-base text-dj-text placeholder:text-dj-muted';
const primaryClass =
  'inline-flex min-h-[3rem] items-center justify-center gap-2 rounded-2xl bg-dj-accent px-3 text-base font-bold text-dj-on-accent cursor-pointer active:scale-[0.98] disabled:opacity-50';

export const VedicTithiToolsSuite: React.FC<Props> = React.memo((props) => {
  const { controlledTool, onJumpToDate, initialOccasion, initialFormat, initialSourceDate, gitaOverride, formattedDateLabel, currentYear, ...place } = props;
  return (
    <section id="vedic-tithi-tools-suite" data-testid="vedic-tithi-tools-suite" className="space-y-3 text-dj-text print:hidden">
      {controlledTool === 'status' && (
        <StatusStudio {...place} initialOccasion={initialOccasion} initialFormat={initialFormat} gitaOverride={gitaOverride} formattedDateLabel={formattedDateLabel} host="sheet" />
      )}
      {controlledTool === 'puja_kit' && <PujaKit {...place} />}
    </section>
  );
});
VedicTithiToolsSuite.displayName = 'VedicTithiToolsSuite';

type PlaceProps = Pick<Props, 'selectedDayInfo' | 'cityLabel' | 'stateLabel' | 'stateEn' | 'editionId' | 'lat' | 'lon'>;

// ── Puja shopping list and card ─────────────────────────────────────────────
const PujaKit: React.FC<PlaceProps> = ({ selectedDayInfo, cityLabel, stateEn, lat, lon }) => {
  const { language, formatNumber, formatTime, tTithiFromKey, tVaara } = useI18n();
  useCommerce();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [kitId, setKitId] = useState<string>(() => selectedDayInfo.festivals.map((f) => pujaKitFor(f.id)).find(Boolean)?.id ?? FESTIVAL_PUJA_SAMAGRI_KITS[0].id);
  const [devoteeName, setDevoteeName] = useState<string>('');
  const [devoteeGotra, setDevoteeGotra] = useState<string>('');
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [theme, setTheme] = useState<PujaCardColour>('kesar');
  const [preview, setPreview] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const unlocked = entitlementService.isAdFree() || entitlementService.hasRewardedPass('puja_samagri_kit');
  const kit = FESTIVAL_PUJA_SAMAGRI_KITS.find((k) => k.id === kitId) || FESTIVAL_PUJA_SAMAGRI_KITS[0];

  const mantra = useMemo(() => {
    // A name not written yet is a line to fill in by hand on the printed card
    const line = '…………………';
    const city = { id: 'puja', nameOr: cityLabel, nameHi: cityLabel, nameEn: cityLabel, lat, lon, districtOr: '', stateEn };
    const s = generateVedicSankalpa(selectedDayInfo, city, devoteeName.trim() || line, devoteeGotra.trim() || line, kit.id);
    return L(s.sanskritMantra, s.sanskritMantraHi || s.sanskritMantra, s.sanskritMantraEn || s.sanskritMantra);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, selectedDayInfo, cityLabel, lat, lon, stateEn, devoteeName, devoteeGotra, kit]);

  const card: PujaCardInput = useMemo(() => {
    const day = selectedDayInfo;
    const rahu = day.advanceMuhurtas?.rahuKaal;
    const date = `${formatNumber(day.dayOfMonth)} ${MONTH_NAMES[language][day.gregorianMonth]} ${formatNumber(day.gregorianYear)}`;
    return {
      language,
      colour: theme,
      kitId: kit.id,
      title: kit.title[language],
      hint: `${kit.tithiHint[language]} · ${cityLabel}`,
      facts: [
        { label: tVaara(day.panjika.vaara), value: date },
        { label: L('ସୂର୍ଯ୍ୟୋଦୟର ତିଥି', 'सूर्योदय की तिथि', 'Tithi at sunrise'), value: tTithiFromKey(day.panjika.tithi.nameKey) },
        { label: L('ସୂର୍ଯ୍ୟୋଦୟ – ସୂର୍ଯ୍ୟାସ୍ତ', 'सूर्योदय – सूर्यास्त', 'Sunrise – sunset'), value: `${formatTime(day.panjika.sunrise)} – ${formatTime(day.panjika.sunset)}` },
        ...(rahu ? [{ label: L('ରାହୁ କାଳ (ଛାଡ଼ନ୍ତୁ)', 'राहु काल (छोड़ें)', 'Rahu Kaal (avoid)'), value: rahu[language] }] : []),
      ],
      headings: { sankalpa: L('ସଙ୍କଳ୍ପ', 'संकल्प', 'Sankalpa'), items: L('ପୂଜା ସାମଗ୍ରୀ', 'पूजा सामग्री', 'What you need'), steps: L('ସଂକ୍ଷିପ୍ତ ବିଧି', 'संक्षिप्त विधि', 'In short') },
      sankalpa: mantra,
      items: kit.items.map((it, i) => ({ label: it[language], checked: Boolean(checked[`${kit.id}_${i}`]) })),
      steps: kit.vidhiSteps.map((s) => s[language]),
      number: (n) => formatNumber(n),
      brand: L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang'),
      brandLine: L('ପଞ୍ଚାଙ୍ଗ, କୁଣ୍ଡଳୀ ଓ ପୂଜା ବିଧି', 'पंचांग, कुंडली और पूजा विधि', 'Panchang, Kundali and puja guide'),
      stamp: unlocked ? undefined : getPreviewStampText(language),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, cityLabel, theme, kit, selectedDayInfo, mantra, checked, unlocked]);
  useEffect(() => {
    let off = false;
    const t = window.setTimeout(() => {
      void renderPujaCard(card).then((c) => {
        if (!off && c) setPreview(c.toDataURL('image/jpeg', 0.9));
      });
    }, 200);
    return () => {
      off = true;
      window.clearTimeout(t);
    };
  }, [card]);

  const copyList = async () => {
    const lines = kit.items.map((it, i) => `${checked[`${kit.id}_${i}`] ? '☑' : '☐'} ${it[language]}`).join('\n');
    try {
      await navigator.clipboard.writeText(`${kit.title[language]}\n${lines}\n\n${L('ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', 'दिव्यज्योति वैदिक पंचांग', 'DivyaJyoti Vedic Panchang')}`);
      setNotice(L('ତାଲିକା କପି ହେଲା', 'सूची कॉपी हो गई', 'List copied'));
    } catch {
      setNotice(L('କପି ହୋଇପାରିଲା ନାହିଁ', 'कॉपी नहीं हो सकी', 'Could not copy'));
    }
  };
  const exportCard = async (mode: 'png' | 'share' | 'pdf') => {
    if (!unlocked) return setRewardOpen(true);
    if (busy) return;
    setBusy(true);
    setNotice('');
    try {
      if ((await exportPujaCard(card, mode, `${card.title}\n${card.facts[0].value} · ${cityLabel}\n${APP_PLAY_STORE_URL}`)) === 'cancelled') return;
      setNotice(mode === 'share' ? L('କାର୍ଡ ପଠାଗଲା', 'कार्ड भेज दिया गया', 'Card shared') : L('ସେଭ୍ ହେଲା', 'सेव हो गया', 'Saved'));
    } catch {
      setNotice(L('ହୋଇପାରିଲା ନାହିଁ, ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ', 'नहीं हो सका, फिर कोशिश करें', 'That did not work, please try again'));
    } finally {
      setBusy(false);
    }
  };

  const printCard = () =>
    void (async () => {
      const url = preview || (await renderPujaCard(card))?.toDataURL('image/jpeg', 0.94);
      if (url) printImageDataUrl(url, `DivyaJyoti_Puja_${kit.id}`, () => window.print());
    })();

  return (
    <div className="space-y-3">
      <Chips testId="puja-kit" label={L('ପୂଜା ବାଛନ୍ତୁ', 'पूजा चुनें', 'Choose the puja')} value={kit.id} onChange={setKitId} items={FESTIVAL_PUJA_SAMAGRI_KITS.map((k) => ({ id: k.id, label: k.title[language] }))} />
      <section className={cardClass}>
        <h3 className="text-base font-bold leading-snug">{kit.title[language]}</h3>
        <p data-testid="puja-kit-explainer" className="text-sm leading-snug text-dj-muted">
          {kit.tithiHint[language]} · {L('ଯାହା କିଣିସାରିଲେ, ତାହା ଟିକ୍ କରନ୍ତୁ।', 'जो सामान आ जाए, उस पर टिक लगाएँ।', 'Tick what you already have.')}
        </p>
        <ul className="mt-2 space-y-1.5">
          {kit.items.map((it, i) => {
            const key = `${kit.id}_${i}`;
            return (
              <li key={key}>
                <label className={`flex min-h-[2.75rem] items-center gap-3 rounded-2xl bg-dj-surface-2 px-3 py-2 text-sm leading-snug cursor-pointer ${checked[key] ? 'text-dj-muted line-through' : ''}`}>
                  <input type="checkbox" checked={Boolean(checked[key])} onChange={() => setChecked((p) => ({ ...p, [key]: !p[key] }))} className="h-5 w-5 shrink-0 accent-[rgb(var(--dj-accent))]" />
                  {it[language]}
                </label>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => void copyList()} className={`${rowButtonClass} mt-2 w-full`}>
          <Copy className="h-4 w-4 text-dj-info" aria-hidden="true" />
          {L('ତାଲିକା କପି କରନ୍ତୁ', 'सूची कॉपी करें', 'Copy the list')}
        </button>
        <h4 className="mt-4 text-sm font-semibold">{L('ସଂକ୍ଷିପ୍ତ ବିଧି', 'संक्षिप्त विधि', 'In short')}</h4>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-snug">
          {kit.vidhiSteps.map((s) => <li key={s.en}>{s[language]}</li>)}
        </ol>
      </section>

      <section className={cardClass}>
        <h3 className="text-base font-bold leading-snug">{L('ପୂଜା କାର୍ଡ (ଛାପିବା ବା ପଠାଇବା ପାଇଁ)', 'पूजा कार्ड (छापने या भेजने के लिए)', 'Puja card (to print or send)')}</h3>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input data-testid="puja-devotee-name-input" value={devoteeName} onChange={(e) => setDevoteeName(e.target.value)} placeholder={L('ଯଜମାନଙ୍କ ନାମ', 'यजमान का नाम', 'Name')} aria-label={L('ଯଜମାନଙ୍କ ନାମ', 'यजमान का नाम', 'Name')} className={inputClass} />
          <input data-testid="puja-devotee-gotra-input" value={devoteeGotra} onChange={(e) => setDevoteeGotra(e.target.value)} placeholder={L('ଗୋତ୍ର', 'गोत्र', 'Gotra')} aria-label={L('ଗୋତ୍ର', 'गोत्र', 'Gotra')} className={inputClass} />
        </div>
        <div className="mt-2">
          <Chips scroll testId="puja-card-theme" label={L('କାର୍ଡର ରଙ୍ଗ', 'कार्ड का रंग', 'Card colour')} value={theme} onChange={setTheme} items={PUJA_CARD_COLOURS.map((t) => ({ id: t.id, label: t.label[language], color: t.dot }))} />
        </div>
        <button
          type="button"
          data-testid="puja-kit-preview-card"
          onClick={() => preview && setBookOpen(true)}
          aria-label={L('କାର୍ଡ ବଡ଼ କରି ଦେଖନ୍ତୁ', 'कार्ड बड़ा करके देखें', 'See the card in full')}
          className="dj-no-capture relative mx-auto mt-3 flex aspect-[210/297] w-full max-w-[26rem] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dj-line bg-dj-surface-2"
        >
          {preview ? <img src={preview} alt={L('ପୂଜା କାର୍ଡ', 'पूजा कार्ड', 'Puja card')} draggable={false} className="pointer-events-none h-full w-full select-none object-contain" /> : <span className="text-sm text-dj-muted">{L('କାର୍ଡ ତିଆରି ହେଉଛି…', 'कार्ड बन रहा है…', 'Drawing the card…')}</span>}
          {preview && (
            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-dj-accent px-3 py-1.5 text-sm font-semibold text-dj-on-accent shadow-lg">
              <Expand className="h-4 w-4" aria-hidden="true" />
              {L('ବଡ଼ କରନ୍ତୁ', 'बड़ा देखें', 'Open')}
            </span>
          )}
        </button>
        {notice && <p role="status" className="mt-2 text-center text-sm font-semibold text-dj-good">{notice}</p>}
        {!unlocked ? (
          <button type="button" data-testid="puja-kit-ad-unlock-btn" onClick={() => setRewardOpen(true)} className={`${primaryClass} mt-3 w-full`}>
            <PlayCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            {L('ଗୋଟିଏ ବିଜ୍ଞାପନ ଦେଖି ମାଗଣାରେ ନିଅନ୍ତୁ (୨୪ ଘଣ୍ଟା)', 'एक विज्ञापन देखकर मुफ़्त पाएँ (२४ घंटे)', 'Watch one ad, free for 24 hours')}
          </button>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" data-testid="puja-kit-share-btn" disabled={busy} onClick={() => void exportCard('share')} className={`${primaryClass} col-span-2`}>
              <Share2 className="h-5 w-5" aria-hidden="true" />{L('ପଠାନ୍ତୁ', 'भेजें', 'Send')}
            </button>
            <button type="button" data-testid="puja-kit-download-png-btn" disabled={busy} onClick={() => void exportCard('png')} className={rowButtonClass}>
              <Download className="h-4 w-4" aria-hidden="true" />{L('ଫଟୋ', 'फ़ोटो', 'Picture')}
            </button>
            <button type="button" data-testid="puja-kit-download-pdf-btn" disabled={busy} onClick={() => void exportCard('pdf')} className={rowButtonClass}>
              <Download className="h-4 w-4" aria-hidden="true" />PDF
            </button>
            <button
              type="button"
              onClick={printCard}
              className={`${rowButtonClass} col-span-2`}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />{L('ପ୍ରିଣ୍ଟ୍', 'प्रिंट', 'Print')}
            </button>
          </div>
        )}
      </section>
      <BookScreen
        open={bookOpen}
        onClose={() => setBookOpen(false)}
        title={L('ପୂଜା କାର୍ଡ', 'पूजा कार्ड', 'Puja card')}
        subtitle={kit.title[language]}
        testId="puja-card-book"
        backKey="djPujaCard"
        pages={{
          total: 1,
          width: PUJA_CARD_W,
          height: PUJA_CARD_H,
          render: () => <img src={preview} alt={kit.title[language]} draggable={false} className="block h-full w-full" />,
          title: () => kit.title[language],
        }}
        notice={notice ? { good: true, text: notice } : null}
        actions={
          unlocked ? (
            <>
              <button type="button" disabled={busy} onClick={() => void exportCard('share')} className={bookActionClass(true)}>
                <Share2 className="h-5 w-5" aria-hidden="true" />{L('ପଠାନ୍ତୁ', 'भेजें', 'Send')}
              </button>
              <button type="button" disabled={busy} onClick={() => void exportCard('pdf')} className={bookActionClass()}>
                <Download className="h-5 w-5" aria-hidden="true" />PDF
              </button>
              <button type="button" onClick={printCard} className={bookActionClass()}>
                <Printer className="h-5 w-5" aria-hidden="true" />{L('ପ୍ରିଣ୍ଟ୍', 'प्रिंट', 'Print')}
              </button>
            </>
          ) : undefined
        }
      />
      <RewardedAdModal open={rewardOpen} passKey="puja_samagri_kit" rewardTitle={kit.title[language]} onClose={() => setRewardOpen(false)} onUnlocked={() => setRewardOpen(false)} />
    </div>
  );
};
