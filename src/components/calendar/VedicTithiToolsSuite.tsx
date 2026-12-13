// Two tools of the Calendar: the Tithi birthday / yearly Shraddha date (with the family card) and
// the Puja shopping list with its printable card. 'status' passes through to the greeting studio.
import React, { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Copy, Download, PlayCircle, Plus, Printer, Share2 } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import type { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import { formatGitaReference, getDailyGitaShloka } from '../../core/panjika/daily_gita_shlokas';
import { calculateVedicTithiAnniversary, FESTIVAL_PUJA_SAMAGRI_KITS, type TithiOccasionMode } from '../../core/panjika/tithiAnniversaryEngine';
import type { StatusPosterTheme, WishOccasionId } from '../../core/social/royalWishCatalog';
import { exportPujaPatrikaImage, exportPujaPatrikaPdf, PATRIKA_THEMES, renderPujaPatrikaDataUrl, type PujaPatrikaInput } from '../../core/social/royalPatrikaRenderer';
import { printImageDataUrl } from '../../core/share/mobilePosterShare';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { StatusStudio, type StudioFormat } from '../studio/StatusStudio';
import { MONTH_NAMES } from './calendarShared';
import { cardClass, Chips, rowButtonClass, Segments } from './calendarUi';
import { FamilyTithiSheetBuilder } from './FamilyTithiSheetBuilder';

export type VedicTithiToolKey = 'status' | 'tithi_calc' | 'puja_kit';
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
      {controlledTool === 'tithi_calc' && <TithiDates {...place} currentYear={currentYear} initialSourceDate={initialSourceDate} onJumpToDate={onJumpToDate} />}
      {controlledTool === 'puja_kit' && <PujaKit {...place} />}
    </section>
  );
});
VedicTithiToolsSuite.displayName = 'VedicTithiToolsSuite';

type PlaceProps = Pick<Props, 'selectedDayInfo' | 'cityLabel' | 'stateLabel' | 'stateEn' | 'editionId' | 'lat' | 'lon'>;

// ── Tithi birthday and yearly Shraddha ─────────────────────────────────────────────
const TithiDates: React.FC<PlaceProps & Pick<Props, 'currentYear' | 'initialSourceDate' | 'onJumpToDate'>> = ({
  selectedDayInfo, cityLabel, stateLabel, stateEn, editionId, lat, lon, currentYear, initialSourceDate, onJumpToDate,
}) => {
  const { language, formatNumber, tVaara } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [mode, setMode] = useState<TithiOccasionMode>('janmatithi');
  const [source, setSource] = useState(initialSourceDate || '');
  const [year, setYear] = useState(currentYear);
  useEffect(() => setYear(currentYear), [currentYear]);
  const [name, setName] = useState('');
  const [addReq, setAddReq] = useState<{ reqId: number; name: string; mode: TithiOccasionMode; sourceDateStr: string } | null>(null);
  const birth = mode === 'janmatithi';

  const res = useMemo(
    () => (source ? calculateVedicTithiAnniversary({ mode, sourceDateStr: source, targetYear: year, lat, lon, editionId, stateEn }) : null),
    [mode, source, year, lat, lon, editionId, stateEn]
  );
  const gita = useMemo(() => {
    const s = getDailyGitaShloka(selectedDayInfo.dateStr);
    return `${formatGitaReference(s, language, formatNumber)} — ${language === 'or' ? s.meaningOr : language === 'hi' ? s.meaningHi : s.meaningEn}`;
  }, [selectedDayInfo.dateStr, language, formatNumber]);
  const d = res?.matchedDayInfo;

  return (
    <div className="space-y-3">
      <Segments
        testId="tithi-mode"
        label={L('ବାଛନ୍ତୁ', 'चुनें', 'Choose')}
        value={mode}
        onChange={setMode}
        items={[
          { id: 'janmatithi', label: L('ତିଥି ଅନୁସାରେ ଜନ୍ମଦିନ', 'तिथि से जन्मदिन', 'Birthday by Tithi') },
          { id: 'shraddha', label: L('ବାର୍ଷିକ ଶ୍ରାଦ୍ଧ', 'वार्षिक श्राद्ध', 'Yearly Shraddha') },
        ]}
      />
      <section className={cardClass}>
        <p data-testid="tithi-calc-explainer" className="text-sm leading-snug text-dj-muted">
          {birth
            ? L(
                'ରାମନବମୀ ଭଳି ବୈଦିକ ଜନ୍ମତିଥି ପ୍ରତିବର୍ଷ ଅଲଗା ତାରିଖରେ ପଡ଼େ। ଜନ୍ମ ତାରିଖ ଦିଅନ୍ତୁ, ଏ ବର୍ଷ କେବେ ପଡ଼ିବ ଜାଣନ୍ତୁ।',
                'रामनवमी की तरह वैदिक जन्मतिथि हर साल अलग तारीख को पड़ती है। जन्म की तारीख डालें और देखें कि इस साल कब है।',
                'Like Ram Navami, a birthday by Tithi falls on a new date every year. Enter the date of birth to see when it is.'
              )
            : L(
                'ସ୍ୱର୍ଗବାସର ତାରିଖ ଦିଅନ୍ତୁ: ସେହି ମାସ ଓ ତିଥିର ବାର୍ଷିକ ଶ୍ରାଦ୍ଧ ତାରିଖ ଏବଂ ଅପରାହ୍ନ ସମୟ ମିଳିବ।',
                'स्वर्गवास की तारीख डालें: उसी मास और तिथि के वार्षिक श्राद्ध की तारीख और अपराह्न का समय मिलेगा।',
                'Enter the date of passing to get the yearly Shraddha date of the same month and Tithi, with its afternoon time.'
              )}
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            {birth ? L('ଜନ୍ମ ତାରିଖ', 'जन्म की तारीख', 'Date of birth') : L('ସ୍ୱର୍ଗବାସର ତାରିଖ', 'स्वर्गवास की तारीख', 'Date of passing')}
            <input type="date" data-testid="tithi-source-date" min="1900-01-01" max="2150-12-31" value={source} onChange={(e) => setSource(e.target.value)} className={`${inputClass} mt-1`} />
          </label>
          <label className="block text-sm font-semibold">
            {L('କେଉଁ ବର୍ଷ ପାଇଁ?', 'किस साल के लिए?', 'For which year?')}
            <select data-testid="tithi-target-year" value={year} onChange={(e) => setYear(Number(e.target.value))} className={`${inputClass} mt-1 font-semibold`}>
              {Array.from({ length: 251 }, (_, i) => 1900 + i).map((y) => (
                <option key={y} value={y}>{formatNumber(y)}</option>
              ))}
            </select>
          </label>
        </div>

        {res && d && (
          <div data-testid="tithi-result" className="mt-3 rounded-2xl bg-dj-surface-2 p-3">
            <p className="text-sm text-dj-muted">
              {birth ? L(`${formatNumber(year)}ରେ ଜନ୍ମତିଥି`, `${formatNumber(year)} में जन्मतिथि`, `Tithi birthday in ${year}`) : L(`${formatNumber(year)}ରେ ଶ୍ରାଦ୍ଧ`, `${formatNumber(year)} में श्राद्ध`, `Shraddha in ${year}`)}
            </p>
            <p className="text-xl font-bold leading-tight text-dj-accent">
              {formatNumber(d.dayOfMonth)} {MONTH_NAMES[language][d.gregorianMonth]} {formatNumber(d.gregorianYear)}
            </p>
            <p className="text-sm font-semibold leading-snug">{tVaara(d.panjika.vaara)} · {res.lunarMonthLabel[language]} · {res.tithiLabel[language]}</p>
            <p className="mt-1 text-sm leading-snug">{res.observanceWindow[language]}</p>
            <p className="mt-1 text-sm leading-snug text-dj-muted">{res.shastricNote[language]}</p>
            {onJumpToDate && (
              <button type="button" onClick={() => onJumpToDate(d.gregorianYear, d.gregorianMonth, d.dayOfMonth)} className={`${rowButtonClass} mt-2 w-full text-dj-accent !bg-dj-surface`}>
                <CalendarIcon className="h-4 w-4" aria-hidden="true" />
                {L('କ୍ୟାଲେଣ୍ଡରରେ ଦେଖନ୍ତୁ', 'कैलेंडर में देखें', 'See in the calendar')}
              </button>
            )}
          </div>
        )}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={L('ନାମ (ଯଥା: ବାପା, ଜେଜେ)', 'नाम (जैसे: पापा, दादाजी)', 'Name (e.g. Father, Grandfather)')} aria-label={L('ନାମ', 'नाम', 'Name')} className={inputClass} />
          <button
            type="button"
            data-testid="tithi-add-to-family-card-btn"
            disabled={!res}
            onClick={() => {
              setAddReq({ reqId: Date.now(), name: name.trim(), mode, sourceDateStr: source });
              setName('');
            }}
            className={`${rowButtonClass} !min-h-[3rem] shrink-0 disabled:opacity-50`}
          >
            <Plus className="h-4 w-4 text-dj-good" aria-hidden="true" />
            {L('ପରିବାର ତାଲିକାରେ ଯୋଡ଼ନ୍ତୁ', 'परिवार सूची में जोड़ें', 'Add to the family list')}
          </button>
        </div>
      </section>

      <FamilyTithiSheetBuilder
        targetYear={year}
        lat={lat}
        lon={lon}
        editionId={editionId}
        stateEn={stateEn}
        cityLabel={cityLabel}
        stateLabel={stateLabel}
        gitaBlessing={gita}
        externalAddRequest={addReq}
        onJumpToDate={onJumpToDate}
      />
    </div>
  );
};

// ── Puja shopping list and card ─────────────────────────────────────────────
const PujaKit: React.FC<PlaceProps> = ({ selectedDayInfo, cityLabel, stateLabel, stateEn }) => {
  const { language, formatNumber, tTithiFromKey } = useI18n();
  useCommerce();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [kitId, setKitId] = useState<string>(FESTIVAL_PUJA_SAMAGRI_KITS[0].id);
  const [devoteeName, setDevoteeName] = useState<string>('');
  const [devoteeGotra, setDevoteeGotra] = useState<string>('');
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [theme, setTheme] = useState<StatusPosterTheme>('palace_jharokha');
  const [preview, setPreview] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [rewardOpen, setRewardOpen] = useState(false);
  const unlocked = entitlementService.isAdFree() || entitlementService.hasRewardedPass('puja_samagri_kit');
  const kit = FESTIVAL_PUJA_SAMAGRI_KITS.find((k) => k.id === kitId) || FESTIVAL_PUJA_SAMAGRI_KITS[0];

  const mantra = useMemo(() => {
    const tithi = tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey);
    if (language === 'or') {
      return `ଓଁ ବିଷ୍ଣୁର୍ବିଷ୍ଣୁର୍ବିଷ୍ଣୁଃ ଅଦ୍ୟ ଶୁଭ ପୁଣ୍ୟତିଥୌ (${selectedDayInfo.lunarMonthName.or}, ${tithi}) ${cityLabel} କ୍ଷେତ୍ରେ ${devoteeGotra.trim() || 'କଶ୍ୟପ'} ଗୋତ୍ରୋତ୍ପନ୍ନଃ ଶ୍ରୀମାନ୍/ଶ୍ରୀମତୀ ${devoteeName.trim() || '(ଯଜମାନ)'} ସପରିବାରସ୍ୟ ଆୟୁରାରୋଗ୍ୟୈଶ୍ୱର୍ଯ୍ୟ ସିଦ୍ଧି ପୂର୍ବକ ${kit.sankalpaDeity.or} ପୂଜନଂ ଅହଂ କରିଷ୍ୟେ॥`;
    }
    if (language === 'hi') {
      return `ॐ विष्णुर्विष्णुर्विष्णुः अद्य शुभ पुण्यतिथौ (${selectedDayInfo.lunarMonthName.hi}, ${tithi}) ${cityLabel} स्थाने ${devoteeGotra.trim() || 'कश्यप'} गोत्रोत्पन्नः श्रीमान्/श्रीमती ${devoteeName.trim() || '(यजमान)'} सपरिवारस्य आयुरारोग्यैश्वर्य सिद्धिपूर्वकं ${kit.sankalpaDeity.hi} पूजनं अहं करिष्ये॥`;
    }
    return `Om Vishnur Vishnur Vishnuh — On this auspicious tithi (${selectedDayInfo.lunarMonthName.en}, ${tithi}) at ${cityLabel}, I, ${devoteeName.trim() || '(Devotee Name)'} of ${devoteeGotra.trim() || 'Kashyapa'} Gotra, with family, resolve to perform ${kit.sankalpaDeity.en} Puja for peace, health & prosperity.`;
  }, [language, selectedDayInfo, cityLabel, devoteeName, devoteeGotra, kit, tTithiFromKey]);

  const card: PujaPatrikaInput = useMemo(
    () => ({
      language,
      cityLabel,
      stateLabel,
      stateEn,
      theme,
      kitId: kit.id,
      kitTitle: kit.title[language],
      tithiHint: kit.tithiHint[language],
      dateHeader: `${formatNumber(selectedDayInfo.dayOfMonth)} ${MONTH_NAMES[language][selectedDayInfo.gregorianMonth]} ${formatNumber(selectedDayInfo.gregorianYear)}`,
      devoteeName: devoteeName.trim() || undefined,
      devoteeGotra: devoteeGotra.trim() || undefined,
      sankalpaMantra: mantra,
      items: kit.items.map((it, i) => ({ label: it[language], checked: Boolean(checked[`${kit.id}_${i}`]) })),
      vidhiSteps: kit.vidhiSteps.map((s) => s[language]),
      showPreviewWatermark: !unlocked,
    }),
    [language, cityLabel, stateLabel, stateEn, theme, kit, selectedDayInfo, devoteeName, devoteeGotra, mantra, checked, unlocked, formatNumber]
  );
  useEffect(() => {
    let off = false;
    const t = window.setTimeout(() => {
      void renderPujaPatrikaDataUrl(card).then((url) => {
        if (!off && url) setPreview(url);
      });
    }, 120);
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
      if (mode === 'pdf') await exportPujaPatrikaPdf(card);
      else if ((await exportPujaPatrikaImage(card, mode === 'share' ? 'share' : 'download')) === 'cancelled') return;
      setNotice(mode === 'share' ? L('କାର୍ଡ ପଠାଗଲା', 'कार्ड भेज दिया गया', 'Card shared') : L('ସେଭ୍ ହେଲା', 'सेव हो गया', 'Saved'));
    } catch {
      setNotice(L('ହୋଇପାରିଲା ନାହିଁ, ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ', 'नहीं हो सका, फिर कोशिश करें', 'That did not work, please try again'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <Chips testId="puja-kit" label={L('ପୂଜା ବାଛନ୍ତୁ', 'पूजा चुनें', 'Choose the puja')} value={kit.id} onChange={setKitId} items={FESTIVAL_PUJA_SAMAGRI_KITS.map((k) => ({ id: k.id, label: k.title[language] }))} />
      <section className={cardClass}>
        <h3 className="text-base font-bold leading-snug">{kit.title[language]}</h3>
        <p data-testid="puja-kit-explainer" className="text-sm leading-snug text-dj-muted">
          {kit.tithiHint[language]}. {L('ଯାହା କିଣିସାରିଲେ, ତାହା ଟିକ୍ କରନ୍ତୁ।', 'जो सामान आ जाए, उस पर टिक लगाएँ।', 'Tick what you already have.')}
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
          <Chips scroll testId="puja-card-theme" label={L('କାର୍ଡର ରଙ୍ଗ', 'कार्ड का रंग', 'Card colour')} value={theme} onChange={setTheme} items={PATRIKA_THEMES.map((t) => ({ id: t.id, label: t.label[language], color: t.dot }))} />
        </div>
        <div data-testid="puja-kit-preview-card" className="dj-no-capture mx-auto mt-3 flex aspect-[210/297] w-full max-w-[20rem] items-center justify-center overflow-hidden rounded-2xl border border-dj-line bg-dj-surface-2">
          {preview ? <img src={preview} alt={L('ପୂଜା କାର୍ଡ', 'पूजा कार्ड', 'Puja card')} draggable={false} className="pointer-events-none h-full w-full select-none object-contain" /> : <span className="text-sm text-dj-muted">{L('କାର୍ଡ ତିଆରି ହେଉଛି…', 'कार्ड बन रहा है…', 'Drawing the card…')}</span>}
        </div>
        {notice && <p role="status" className="mt-2 text-center text-sm font-semibold text-dj-good">{notice}</p>}
        {!unlocked ? (
          <button type="button" data-testid="puja-kit-ad-unlock-btn" onClick={() => setRewardOpen(true)} className={`${primaryClass} mt-3 w-full`}>
            <PlayCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            {L('ଗୋଟିଏ ବିଜ୍ଞାପନ ଦେଖି ମାଗଣାରେ ନିଅନ୍ତୁ (୨୪ ଘଣ୍ଟା)', 'एक विज्ञापन देखकर मुफ़्त पाएँ (२४ घंटे)', 'Watch one ad, free for 24 hours')}
          </button>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" data-testid="puja-kit-share-btn" disabled={busy} onClick={() => void exportCard('share')} className={`${primaryClass} col-span-2`}>
              <Share2 className="h-5 w-5" aria-hidden="true" />WhatsApp
            </button>
            <button type="button" data-testid="puja-kit-download-png-btn" disabled={busy} onClick={() => void exportCard('png')} className={rowButtonClass}>
              <Download className="h-4 w-4" aria-hidden="true" />{L('ଫଟୋ', 'फ़ोटो', 'Picture')}
            </button>
            <button type="button" data-testid="puja-kit-download-pdf-btn" disabled={busy} onClick={() => void exportCard('pdf')} className={rowButtonClass}>
              <Download className="h-4 w-4" aria-hidden="true" />PDF
            </button>
            <button
              type="button"
              onClick={() => void (async () => printImageDataUrl(preview || (await renderPujaPatrikaDataUrl(card)), `DivyaJyoti_Puja_${kit.id}`, () => window.print()))()}
              className={`${rowButtonClass} col-span-2`}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />{L('ପ୍ରିଣ୍ଟ୍', 'प्रिंट', 'Print')}
            </button>
          </div>
        )}
      </section>
      <RewardedAdModal open={rewardOpen} passKey="puja_samagri_kit" rewardTitle={kit.title[language]} onClose={() => setRewardOpen(false)} onUnlocked={() => setRewardOpen(false)} />
    </div>
  );
};
