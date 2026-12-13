// The family's Tithi birthdays and yearly Shraddha days: a list on the phone and a card (PDF / picture).
import React, { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { formatPlanPrice, getPlanBySku } from '../../core/commerce/plans';
import {
  TithiOccasionMode,
  calculateVedicTithiAnniversary,
} from '../../core/panjika/tithiAnniversaryEngine';
import { StatusPosterTheme } from '../../core/social/royalWishCatalog';
import {
  FamilyPatrikaInput,
  PATRIKA_THEMES,
  exportFamilyPatrikaImage,
  exportFamilyPatrikaPdf,
  renderFamilyPatrikaDataUrl,
} from '../../core/social/royalPatrikaRenderer';
import { printImageDataUrl } from '../../core/share/mobilePosterShare';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { Calendar as CalendarIcon, Crown, Download, Image as ImageIcon, PlayCircle, Plus, Printer, Share2, Trash2 } from 'lucide-react';
import { TwinkleStars } from '../common/TwinkleStars';
import { SevaBadge } from '../layout/SevaIcons';
import { MONTH_NAMES } from './calendarShared';
import { cardClass, Chips, rowButtonClass, Segments } from './calendarUi';

const inputClass = 'min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-base text-dj-text placeholder:text-dj-muted';
const primaryClass =
  'inline-flex min-h-[3rem] items-center justify-center gap-2 rounded-2xl bg-dj-accent px-3 text-base font-bold text-dj-on-accent cursor-pointer active:scale-[0.98] disabled:opacity-50';

export interface FamilyTithiEntry {
  id: string;
  name: string;
  defaultRole?: 'father' | 'mother';
  mode: TithiOccasionMode;
  sourceDateStr: string;
}

const STORAGE_KEY = 'divyajyoti_family_tithi_sheet_v1';

function loadSavedEntries(): FamilyTithiEntry[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is FamilyTithiEntry =>
          x &&
          typeof x.id === 'string' &&
          typeof x.name === 'string' &&
          (x.mode === 'janmatithi' || x.mode === 'shraddha') &&
          typeof x.sourceDateStr === 'string' &&
          // the example parents older versions filled in by themselves
          !((x.id === 'sample_1' || x.id === 'sample_2') && !x.name.trim())
      )
      .slice(0, 10);
  } catch {
    return [];
  }
}

function saveEntries(entries: FamilyTithiEntry[]) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 10)));
    }
  } catch {
    /* ignore storage quota */
  }
}

interface Props {
  targetYear: number;
  lat: number;
  lon: number;
  editionId: string;
  stateEn: string;
  cityLabel: string;
  stateLabel: string;
  gitaBlessing?: string;
  externalAddRequest?: {
    reqId: number;
    name: string;
    mode: TithiOccasionMode;
    sourceDateStr: string;
  } | null;
  onJumpToDate?: (year: number, month0: number, day: number) => void;
}

export const FamilyTithiSheetBuilder: React.FC<Props> = React.memo(({
  targetYear,
  lat,
  lon,
  editionId,
  stateEn,
  cityLabel,
  stateLabel,
  gitaBlessing,
  externalAddRequest,
  onJumpToDate,
}) => {
  const { language, formatNumber } = useI18n();
  const commerce = useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;
  const lifetimePlan = getPlanBySku('family_tithi_sheet_29');
  const lifetimePriceLabel = lifetimePlan
    ? formatNumber(formatPlanPrice(lifetimePlan, commerce.currency))
    : L('₹୨୯', '₹२९', '₹29');

  const [entries, setEntries] = useState<FamilyTithiEntry[]>(loadSavedEntries);

  const resolveMemberLabel = (entry: FamilyTithiEntry): string => {
    if (entry.name.trim()) return entry.name;
    if (entry.defaultRole === 'father') return L('ପିତା', 'पिताजी', 'Father');
    if (entry.defaultRole === 'mother') return L('ମାତା', 'माताजी', 'Mother');
    return L('ସଦସ୍ୟ', 'सदस्य', 'Member');
  };

  const [memberName, setMemberName] = useState('');
  const [memberMode, setMemberMode] = useState<TithiOccasionMode>('janmatithi');
  const [memberDate, setMemberDate] = useState('');
  const [familyHeading, setFamilyHeading] = useState('');
  const [patrikaTheme, setPatrikaTheme] = useState<StatusPosterTheme>('palace_jharokha');
  const [patrikaPreviewUrl, setPatrikaPreviewUrl] = useState('');
  const [rewardOpen, setRewardOpen] = useState(false);
  const [buyBusy, setBuyBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState<'none' | 'pdf_dl' | 'pdf_share' | 'png_dl' | 'png_share'>('none');
  const [notice, setNotice] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lastExternalReqId, setLastExternalReqId] = useState(0);

  const isUnlocked = entitlementService.hasFamilyTithiSheetPass();

  // Support 1-click "Add to Family Card" directly from top single calculator
  useEffect(() => {
    if (!externalAddRequest || externalAddRequest.reqId === lastExternalReqId) return;
    setLastExternalReqId(externalAddRequest.reqId);
    if (entries.length >= 10) {
      setNotice(L('ଅଧିକତମ ୧୦ ସଦସ୍ୟ ପୂର୍ଣ୍ଣ ହୋଇଛି।', 'अधिकतम १० सदस्य पूरे हो चुके हैं।', 'Maximum 10 family members reached.'));
      return;
    }
    const cleanName =
      externalAddRequest.name.trim() ||
      (externalAddRequest.mode === 'janmatithi'
        ? L('ପରିବାର ସଦସ୍ୟ', 'परिवार सदस्य', 'Family Member')
        : L('ପୂର୍ବପୁରୁଷ', 'पूर्वज (पितृ)', 'Ancestor'));
    const next: FamilyTithiEntry[] = [
      ...entries,
      {
        id: `fam_${Date.now().toString(36)}`,
        name: cleanName.slice(0, 48),
        mode: externalAddRequest.mode,
        sourceDateStr: externalAddRequest.sourceDateStr,
      },
    ];
    setEntries(next);
    saveEntries(next);
    setNotice(
      L(`✓ ${cleanName} ତାଲିକାରେ ଯୋଡ଼ାଗଲା`, `✓ ${cleanName} सूची में जुड़ गए`, `✓ ${cleanName} added to the list`)
    );
  }, [externalAddRequest, lastExternalReqId, entries, language]);

  const computedRows = useMemo(() => {
    return entries
      .map((entry) => {
        const res = calculateVedicTithiAnniversary({
          mode: entry.mode,
          sourceDateStr: entry.sourceDateStr,
          targetYear,
          lat,
          lon,
          editionId,
          stateEn,
        });
        return { entry, res };
      })
      .filter((row) => Boolean(row.res))
      .sort((a, b) => (a.res!.matchedDateStr < b.res!.matchedDateStr ? -1 : 1));
  }, [entries, targetYear, lat, lon, editionId, stateEn]);

  const patrikaInput: FamilyPatrikaInput = useMemo(
    () => ({
      targetYear,
      language,
      cityLabel,
      stateLabel,
      stateEn,
      theme: patrikaTheme,
      familyHeading,
      gitaBlessing,
      showPreviewWatermark: !isUnlocked,
      rows: computedRows.map(({ entry, res }) => ({
        id: entry.id,
        name: resolveMemberLabel(entry),
        mode: entry.mode,
        sourceDateStr: entry.sourceDateStr,
        matchedDateStr: res!.matchedDateStr,
        lunarMonthLabel: res!.lunarMonthLabel[language],
        tithiLabel: res!.tithiLabel[language],
        observanceWindow: res!.observanceWindow[language],
      })),
    }),
    [targetYear, language, cityLabel, stateLabel, stateEn, patrikaTheme, familyHeading, gitaBlessing, isUnlocked, computedRows]
  );

  // Render crisp 1240×1754 Wedding-Card Patrika live preview asynchronously
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      void renderFamilyPatrikaDataUrl(patrikaInput).then((url) => {
        if (!cancelled && url) setPatrikaPreviewUrl(url);
      });
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [patrikaInput]);

  const handleAddMember = () => {
    const clean = memberName.trim();
    if (!clean || !memberDate || entries.length >= 10) return;
    const next: FamilyTithiEntry[] = [
      ...entries,
      {
        id: `fam_${Date.now().toString(36)}`,
        name: clean.slice(0, 48),
        mode: memberMode,
        sourceDateStr: memberDate,
      },
    ];
    setEntries(next);
    saveEntries(next);
    setMemberName('');
  };

  const handleRemoveMember = (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    const next = entries.filter((e) => e.id !== id);
    setEntries(next);
    saveEntries(next);
    setConfirmDeleteId(null);
  };

  const handleBuyLifetime = async () => {
    setBuyBusy(true);
    setNotice('');
    try {
      const res = await entitlementService.purchasePlan('family_tithi_sheet_29');
      if (res.success) {
        setNotice(
          L(
            '✓ ପରିବାର କାର୍ଡ ସବୁଦିନ ପାଇଁ ଖୋଲିଲା',
            '✓ परिवार कार्ड हमेशा के लिए खुल गया',
            '✓ The family card is yours for good'
          )
        );
      }
    } finally {
      setBuyBusy(false);
    }
  };

  const handleExportPdf = async (channel: 'download' | 'share') => {
    if (!isUnlocked) {
      setRewardOpen(true);
      return;
    }
    if (exportBusy !== 'none') return;
    setExportBusy(channel === 'share' ? 'pdf_share' : 'pdf_dl');
    setNotice('');
    try {
      const outcome = await exportFamilyPatrikaPdf(patrikaInput, channel);
      if (outcome === 'cancelled') return;
      if (outcome === 'unsupported') {
        const imgUrl = patrikaPreviewUrl || (await renderFamilyPatrikaDataUrl(patrikaInput));
        printImageDataUrl(imgUrl, `DivyaJyoti_Family_Patrika_${targetYear}`, () => window.print());
        return;
      }
      setNotice(channel === 'share' ? L('✓ PDF ପଠାଗଲା', '✓ PDF भेज दी गई', '✓ PDF shared') : L('✓ PDF ସେଭ୍ ହେଲା', '✓ PDF सेव हो गई', '✓ PDF saved'));
    } catch {
      const imgUrl = patrikaPreviewUrl || (await renderFamilyPatrikaDataUrl(patrikaInput));
      printImageDataUrl(imgUrl, `DivyaJyoti_Family_Patrika_${targetYear}`, () => window.print());
    } finally {
      setExportBusy('none');
    }
  };

  const handleExportImage = async (channel: 'download' | 'share') => {
    if (!isUnlocked) {
      setRewardOpen(true);
      return;
    }
    if (exportBusy !== 'none') return;
    setExportBusy(channel === 'share' ? 'png_share' : 'png_dl');
    setNotice('');
    try {
      const outcome = await exportFamilyPatrikaImage(patrikaInput, channel);
      if (outcome === 'cancelled') return;
      setNotice(channel === 'share' ? L('✓ କାର୍ଡ ପଠାଗଲା', '✓ कार्ड भेज दिया गया', '✓ Card shared') : L('✓ ଫଟୋ ସେଭ୍ ହେଲା', '✓ फ़ोटो सेव हो गई', '✓ Picture saved'));
    } finally {
      setExportBusy('none');
    }
  };

  const full = entries.length >= 10;
  return (
    <section data-testid="family-tithi-sheet-builder" className={`${cardClass} space-y-3`}>
      <div>
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <SevaBadge id="family" />
          {L('ପରିବାର ତିଥି ତାଲିକା', 'परिवार की तिथि सूची', 'Family Tithi list')}
          <TwinkleStars seed={53} />
          <span className="ml-auto text-sm font-normal tabular-nums text-dj-muted">{formatNumber(entries.length)}/{formatNumber(10)}</span>
        </h3>
        <p className="mt-1 text-sm leading-snug text-dj-muted">
          {L(
            `ଘରର ସମସ୍ତଙ୍କ ଜନ୍ମତିଥି ଓ ପିତୃ ଶ୍ରାଦ୍ଧ ${formatNumber(targetYear)}ରେ କେବେ, ଗୋଟିଏ କାର୍ଡରେ। ନାମ କେବଳ ଏହି ଫୋନରେ ରହେ।`,
            `घर में सबकी जन्मतिथि और पितृ श्राद्ध ${formatNumber(targetYear)} में कब हैं, एक कार्ड पर। नाम सिर्फ़ इसी फ़ोन में रहते हैं।`,
            `Everyone's Tithi birthday and Shraddha day of ${targetYear} on one card. The names stay on this phone.`
          )}
        </p>
      </div>

      {computedRows.length > 0 && (
        <ul className="space-y-2" data-testid="family-member-list">
          {computedRows.map(({ entry, res }) => {
            const [yy, mm, dd] = res!.matchedDateStr.split('-').map(Number);
            const sure = confirmDeleteId === entry.id;
            return (
              <li key={entry.id} className="flex items-center gap-2 rounded-2xl bg-dj-surface-2 py-1.5 pl-3 pr-1.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold leading-snug break-words">{resolveMemberLabel(entry)}</span>
                  <span className="block text-sm leading-snug text-dj-muted">
                    {entry.mode === 'janmatithi' ? L('ଜନ୍ମତିଥି', 'जन्मतिथि', 'Tithi birthday') : L('ଶ୍ରାଦ୍ଧ', 'श्राद्ध', 'Shraddha')} · {formatNumber(dd)} {MONTH_NAMES[language][mm - 1]} {formatNumber(yy)}
                  </span>
                </span>
                {onJumpToDate && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      onJumpToDate(yy, mm - 1, dd);
                    }}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-dj-accent cursor-pointer"
                    aria-label={L('କ୍ୟାଲେଣ୍ଡରରେ ଦେଖନ୍ତୁ', 'कैलेंडर में देखें', 'See in the calendar')}
                  >
                    <CalendarIcon className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveMember(entry.id)}
                  onBlur={() => {
                    if (sure) setConfirmDeleteId(null);
                  }}
                  className={`inline-flex h-11 min-w-[2.75rem] shrink-0 items-center justify-center gap-1 rounded-xl px-2 text-sm font-bold cursor-pointer ${sure ? 'bg-dj-bad text-dj-bg' : 'text-dj-bad'}`}
                  aria-label={sure ? L('ହଟାଇବାକୁ ନିଶ୍ଚିତ କରନ୍ତୁ', 'हटाने की पुष्टि करें', 'Confirm remove member') : L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove member')}
                >
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                  {sure && L('ହଟାଇବା?', 'हटाएँ?', 'Remove?')}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="space-y-2 rounded-2xl border border-dj-line p-2.5">
        <input
          data-testid="family-member-name-input"
          value={memberName}
          onChange={(e) => setMemberName(e.target.value)}
          placeholder={L('ନୂଆ ସଦସ୍ୟଙ୍କ ନାମ', 'नए सदस्य का नाम', 'Name of a new member')}
          aria-label={L('ସଦସ୍ୟଙ୍କ ନାମ', 'सदस्य का नाम', 'Member name')}
          className={inputClass}
        />
        <Segments
          testId="family-member-mode"
          label={L('ପ୍ରକାର', 'प्रकार', 'Kind')}
          value={memberMode}
          onChange={setMemberMode}
          items={[
            { id: 'janmatithi', label: L('ଜନ୍ମତିଥି', 'जन्मतिथि', 'Tithi birthday') },
            { id: 'shraddha', label: L('ଶ୍ରାଦ୍ଧ', 'श्राद्ध', 'Shraddha') },
          ]}
        />
        <div className="flex gap-2">
          <input
            type="date"
            data-testid="family-member-date-input"
            min="1900-01-01"
            max="2150-12-31"
            value={memberDate}
            onChange={(e) => setMemberDate(e.target.value)}
            aria-label={memberMode === 'janmatithi' ? L('ଜନ୍ମ ତାରିଖ', 'जन्म की तारीख', 'Date of birth') : L('ସ୍ୱର୍ଗବାସର ତାରିଖ', 'स्वर्गवास की तारीख', 'Date of passing')}
            className={`${inputClass} min-w-0 flex-1`}
          />
          <button type="button" data-testid="family-member-add-btn" disabled={!memberName.trim() || !memberDate || full} onClick={handleAddMember} className={`${primaryClass} shrink-0`}>
            <Plus className="h-5 w-5" aria-hidden="true" />
            {L('ଯୋଡ଼ନ୍ତୁ', 'जोड़ें', 'Add')}
          </button>
        </div>
        {full && <p className="text-sm text-dj-muted">{L('ସର୍ବାଧିକ ୧୦ ଜଣ।', 'अधिकतम १० सदस्य।', 'Up to 10 members.')}</p>}
      </div>

      {notice && <p role="status" className="text-center text-sm font-semibold text-dj-good">{notice}</p>}

      {computedRows.length > 0 && (
        <>
          <input
            value={familyHeading}
            onChange={(e) => setFamilyHeading(e.target.value)}
            placeholder={L('କାର୍ଡର ଶିରୋନାମା (ଯଥା: ପଟ୍ଟନାୟକ ପରିବାର)', 'कार्ड का शीर्षक (जैसे: शर्मा परिवार)', 'Card heading (e.g. Sharma family)')}
            aria-label={L('କାର୍ଡର ଶିରୋନାମା', 'कार्ड का शीर्षक', 'Card heading')}
            className={inputClass}
          />
          <Chips scroll testId="family-patrika-theme" label={L('କାର୍ଡର ରଙ୍ଗ', 'कार्ड का रंग', 'Card colour')} value={patrikaTheme} onChange={setPatrikaTheme} items={PATRIKA_THEMES.map((th) => ({ id: th.id, label: th.label[language], color: th.dot }))} />
          <div className="dj-no-capture relative mx-auto flex aspect-[210/297] w-full max-w-[24rem] items-center justify-center overflow-hidden rounded-2xl border border-dj-line bg-dj-surface-2">
            {!isUnlocked && (
              <span data-testid="family-sheet-locked-watermark" aria-hidden="true" className="pointer-events-none absolute top-3 z-10 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white">
                {L('ନମୁନା', 'नमूना', 'Preview')}
              </span>
            )}
            {patrikaPreviewUrl ? (
              <img src={patrikaPreviewUrl} alt={L('ପରିବାର ତିଥି କାର୍ଡ', 'परिवार तिथि कार्ड', 'Family Tithi card')} draggable={false} className="pointer-events-none h-full w-full select-none object-contain" />
            ) : (
              <span className="text-sm text-dj-muted">{L('କାର୍ଡ ତିଆରି ହେଉଛି…', 'कार्ड बन रहा है…', 'Drawing the card…')}</span>
            )}
          </div>
          {!isUnlocked ? (
            <div className="space-y-2">
              <button type="button" data-testid="family-sheet-ad-unlock-btn" onClick={() => setRewardOpen(true)} className={`${primaryClass} w-full`}>
                <PlayCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                {L('ଗୋଟିଏ ବିଜ୍ଞାପନ ଦେଖି ମାଗଣାରେ ନିଅନ୍ତୁ (୨୪ ଘଣ୍ଟା)', 'एक विज्ञापन देखकर मुफ़्त पाएँ (२४ घंटे)', 'Watch one ad, free for 24 hours')}
              </button>
              <button type="button" data-testid="family-sheet-buy-29-btn" disabled={buyBusy} onClick={() => void handleBuyLifetime()} className={`${rowButtonClass} w-full disabled:opacity-50`}>
                <Crown className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
                {buyBusy ? '…' : L(`${lifetimePriceLabel}ରେ ସବୁଦିନ ପାଇଁ`, `${lifetimePriceLabel} में हमेशा के लिए`, `${lifetimePriceLabel} once, yours for good`)}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" data-testid="family-sheet-share-pdf-btn" disabled={exportBusy !== 'none'} onClick={() => void handleExportPdf('share')} className={`${primaryClass} col-span-2`}>
                <Share2 className="h-5 w-5" aria-hidden="true" />
                {L('PDF ପଠାନ୍ତୁ', 'PDF भेजें', 'Share PDF')}
              </button>
              <button type="button" data-testid="family-sheet-download-pdf-btn" disabled={exportBusy !== 'none'} onClick={() => void handleExportPdf('download')} className={rowButtonClass}>
                <Download className="h-4 w-4" aria-hidden="true" />
                {exportBusy === 'pdf_dl' ? L('ତିଆରି ହେଉଛି…', 'बन रही है…', 'Making…') : 'PDF'}
              </button>
              <button type="button" data-testid="family-sheet-download-png-btn" disabled={exportBusy !== 'none'} onClick={() => void handleExportImage('download')} className={rowButtonClass}>
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                {L('ଫଟୋ', 'फ़ोटो', 'Picture')}
              </button>
              <button
                type="button"
                onClick={() => void (async () => printImageDataUrl(patrikaPreviewUrl || (await renderFamilyPatrikaDataUrl(patrikaInput)), `DivyaJyoti_Family_Patrika_${targetYear}`, () => window.print()))()}
                className={`${rowButtonClass} col-span-2`}
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                {L('ପ୍ରିଣ୍ଟ୍', 'प्रिंट', 'Print')}
              </button>
            </div>
          )}
        </>
      )}

      <RewardedAdModal
        open={rewardOpen}
        passKey="family_tithi_sheet_pdf"
        rewardTitle={L('ପରିବାର ତିଥି କାର୍ଡ', 'परिवार तिथि कार्ड', 'Family Tithi card')}
        onClose={() => setRewardOpen(false)}
        onUnlocked={() => {
          setRewardOpen(false);
          setNotice(L('✓ ୨୪ ଘଣ୍ଟା ପାଇଁ ଖୋଲିଲା। ଏବେ PDF ବା ଫଟୋ ନିଅନ୍ତୁ।', '✓ २४ घंटे के लिए खुल गया। अब PDF या फ़ोटो लें।', '✓ Open for 24 hours. Now take the PDF or the picture.'));
        }}
      />
    </section>
  );
});
