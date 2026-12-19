// The family's Tithi dates of one year on one card (picture or A4 PDF), drawn from the same list as
// "Family Tithi dates" — the only family list in the app. The dates come from the app's engine
// (calculateVedicTithiAnniversary) at the saved place; a year before the event itself is left out.
import React, { useEffect, useMemo, useState } from 'react';
import { Crown, Download, Image as ImageIcon, PlayCircle, Printer, Share2 } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { formatPlanPrice, getPlanBySku } from '../../core/commerce/plans';
import { calculateVedicTithiAnniversary } from '../../core/panjika/tithiAnniversaryEngine';
import { getStateTrilingualName } from '../../core/panjika/indianStateFestivals';
import { formatGitaReference, getDailyGitaShloka } from '../../core/panjika/daily_gita_shlokas';
import type { StatusPosterTheme } from '../../core/social/royalWishCatalog';
import {
  type FamilyPatrikaInput,
  type FamilyPatrikaRow,
  PATRIKA_THEMES,
  exportFamilyPatrikaImage,
  exportFamilyPatrikaPdf,
  renderFamilyPatrikaDataUrl,
} from '../../core/social/royalPatrikaRenderer';
import { printImageDataUrl } from '../../core/share/mobilePosterShare';
import type { TithiYaadEntry } from '../../core/family/tithiYaad';
import type { DailyPlace } from '../../core/daily/dailyCommon';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { Chips, Segments, rowButtonClass } from '../calendar/calendarUi';

/** The card has room for this many names (royalPatrikaRenderer draws the first ones only). */
export const FAMILY_CARD_ROWS = 10;

const inputClass = 'min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface-2 px-3 text-base text-dj-text placeholder:text-dj-muted';
const primaryClass =
  'inline-flex min-h-[3rem] items-center justify-center gap-2 rounded-2xl bg-dj-accent px-3 text-base font-bold text-dj-on-accent cursor-pointer active:scale-[0.98] disabled:opacity-50';

/** Card rows of `year` for the list, in date order; entries the engine cannot place are left out. */
export function familyCardRows(entries: readonly TithiYaadEntry[], year: number, place: DailyPlace, lang: 'or' | 'hi' | 'en'): FamilyPatrikaRow[] {
  const rows: FamilyPatrikaRow[] = [];
  for (const e of entries) {
    const res = calculateVedicTithiAnniversary({
      mode: e.kind === 'shraddha' ? 'shraddha' : 'janmatithi',
      sourceDateStr: e.sourceDateStr,
      targetYear: year,
      lat: place.lat,
      lon: place.lon,
      editionId: place.editionId,
      stateEn: place.stateEn,
    });
    if (!res || res.matchedDateStr <= e.sourceDateStr) continue;
    rows.push({
      id: e.id,
      name: e.relation?.trim() ? `${e.name} (${e.relation.trim()})` : e.name,
      mode: e.kind,
      sourceDateStr: e.sourceDateStr,
      matchedDateStr: res.matchedDateStr,
      lunarMonthLabel: res.lunarMonthLabel[lang],
      tithiLabel: res.tithiLabel[lang],
      observanceWindow: res.observanceWindow[lang],
    });
  }
  return rows.sort((a, b) => (a.matchedDateStr < b.matchedDateStr ? -1 : 1));
}

export const FamilyTithiCard: React.FC<{ entries: readonly TithiYaadEntry[]; place: DailyPlace; thisYear: number }> = ({ entries, place, thisYear }) => {
  const { language, formatNumber } = useI18n();
  const commerce = useCommerce();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [year, setYear] = useState(thisYear);
  const [heading, setHeading] = useState('');
  const [theme, setTheme] = useState<StatusPosterTheme>('palace_jharokha');
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState<'none' | 'pdf' | 'png' | 'buy'>('none');
  const [notice, setNotice] = useState('');
  const [rewardOpen, setRewardOpen] = useState(false);
  const isUnlocked = entitlementService.hasFamilyTithiSheetPass();
  const plan = getPlanBySku('family_tithi_sheet_29');
  const priceLabel = plan ? formatNumber(formatPlanPrice(plan, commerce.currency)) : '';

  const rows = useMemo(() => familyCardRows(entries, year, place, language), [entries, year, place, language]);
  const gita = useMemo(() => {
    const s = getDailyGitaShloka(`${year}-01-01`);
    return `${formatGitaReference(s, language, formatNumber)} — ${language === 'or' ? s.meaningOr : language === 'hi' ? s.meaningHi : s.meaningEn}`;
  }, [year, language, formatNumber]);
  const input: FamilyPatrikaInput = useMemo(
    () => ({
      targetYear: year,
      language,
      cityLabel: place.name[language],
      stateLabel: getStateTrilingualName(place.stateEn)[language],
      stateEn: place.stateEn,
      theme,
      familyHeading: heading,
      gitaBlessing: gita,
      showPreviewWatermark: !isUnlocked,
      rows,
    }),
    [year, language, place, theme, heading, gita, isUnlocked, rows]
  );

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      void renderFamilyPatrikaDataUrl(input).then((url) => {
        if (!cancelled && url) setPreview(url);
      });
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [input]);

  const fileName = `DivyaJyoti_Family_Tithi_${year}`;
  const printIt = async () => printImageDataUrl(preview || (await renderFamilyPatrikaDataUrl(input)), fileName, () => window.print());
  const run = async (kind: 'pdf' | 'png', channel: 'download' | 'share') => {
    if (!isUnlocked) {
      setRewardOpen(true);
      return;
    }
    if (busy !== 'none') return;
    setBusy(kind);
    setNotice('');
    try {
      const outcome = kind === 'pdf' ? await exportFamilyPatrikaPdf(input, channel) : await exportFamilyPatrikaImage(input, channel);
      if (outcome === 'cancelled') return;
      if (outcome === 'unsupported') {
        await printIt();
        return;
      }
      setNotice(channel === 'share' ? L('✓ ପଠାଗଲା', '✓ भेज दिया गया', '✓ Shared') : L('✓ ସେଭ୍ ହେଲା', '✓ सेव हो गया', '✓ Saved'));
    } catch {
      await printIt();
    } finally {
      setBusy('none');
    }
  };
  const buy = async () => {
    setBusy('buy');
    try {
      const res = await entitlementService.purchasePlan('family_tithi_sheet_29');
      if (res.success) setNotice(L('✓ ପରିବାର କାର୍ଡ ସବୁଦିନ ପାଇଁ ଖୋଲିଲା', '✓ परिवार कार्ड हमेशा के लिए खुल गया', '✓ The family card is yours for good'));
    } finally {
      setBusy('none');
    }
  };

  return (
    <section data-testid="tithi-yaad-card" className="space-y-3 rounded-2xl border border-dj-line bg-dj-surface p-3">
      <div>
        <h3 className="text-base font-semibold">{L('ପରିବାର କାର୍ଡ', 'परिवार कार्ड', 'Family card')}</h3>
        <p className="mt-0.5 text-sm leading-snug text-dj-muted">
          {L(
            'ବର୍ଷର ସବୁ ତିଥି ଗୋଟିଏ କାର୍ଡରେ: WhatsApp ରେ ପଠାନ୍ତୁ ବା ଛାପନ୍ତୁ।',
            'साल की सारी तिथियाँ एक कार्ड पर: WhatsApp पर भेजें या छापें।',
            "The year's dates on one card: send it on WhatsApp or print it."
          )}
        </p>
      </div>
      <Segments
        testId="tithi-yaad-card-year"
        label={L('ବର୍ଷ', 'साल', 'Year')}
        value={String(year)}
        onChange={(v) => setYear(Number(v))}
        items={[thisYear, thisYear + 1].map((y) => ({ id: String(y), label: formatNumber(y) }))}
      />
      {rows.length === 0 ? (
        <p data-testid="tithi-yaad-card-empty" className="text-sm text-dj-muted">
          {L('ଏହି ବର୍ଷ ପାଇଁ କୌଣସି ତିଥି ନାହିଁ।', 'इस साल के लिए कोई तिथि नहीं है।', 'No dates fall in this year.')}
        </p>
      ) : (
        <>
          <input
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            placeholder={L('କାର୍ଡର ଶିରୋନାମା (ଯଥା: ପଟ୍ଟନାୟକ ପରିବାର)', 'कार्ड का शीर्षक (जैसे: शर्मा परिवार)', 'Card heading (e.g. Sharma family)')}
            aria-label={L('କାର୍ଡର ଶିରୋନାମା', 'कार्ड का शीर्षक', 'Card heading')}
            className={inputClass}
          />
          <Chips scroll testId="tithi-yaad-card-theme" label={L('କାର୍ଡର ରଙ୍ଗ', 'कार्ड का रंग', 'Card colour')} value={theme} onChange={setTheme} items={PATRIKA_THEMES.map((th) => ({ id: th.id, label: th.label[language], color: th.dot }))} />
          {rows.length > FAMILY_CARD_ROWS && (
            <p data-testid="tithi-yaad-card-left-out" role="note" className="rounded-xl bg-dj-surface-2 px-3 py-2 text-sm">
              {L(
                `କାର୍ଡରେ ପ୍ରଥମ ${formatNumber(FAMILY_CARD_ROWS)}ଟି ତିଥି ଆସିବ; ବାକି ${formatNumber(rows.length - FAMILY_CARD_ROWS)}ଟି ତାଲିକାରେ ଅଛି।`,
                `कार्ड पर पहली ${formatNumber(FAMILY_CARD_ROWS)} तिथियाँ आएँगी; बाकी ${formatNumber(rows.length - FAMILY_CARD_ROWS)} सूची में हैं।`,
                `The card shows the first ${FAMILY_CARD_ROWS} dates; the other ${rows.length - FAMILY_CARD_ROWS} are in the list above.`
              )}
            </p>
          )}
          <div className="dj-no-capture relative mx-auto flex aspect-[210/297] w-full max-w-[24rem] items-center justify-center overflow-hidden rounded-2xl border border-dj-line bg-dj-surface-2">
            {preview ? (
              <img src={preview} alt={L('ପରିବାର ତିଥି କାର୍ଡ', 'परिवार तिथि कार्ड', 'Family Tithi card')} draggable={false} className="pointer-events-none h-full w-full select-none object-contain" />
            ) : (
              <span className="text-sm text-dj-muted">{L('କାର୍ଡ ତିଆରି ହେଉଛି…', 'कार्ड बन रहा है…', 'Drawing the card…')}</span>
            )}
          </div>
          {!isUnlocked ? (
            <div className="space-y-2">
              <button type="button" data-testid="tithi-yaad-card-ad" onClick={() => setRewardOpen(true)} className={`${primaryClass} w-full`}>
                <PlayCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                {L('ଗୋଟିଏ ବିଜ୍ଞାପନ ଦେଖି ମାଗଣାରେ ନିଅନ୍ତୁ (୨୪ ଘଣ୍ଟା)', 'एक विज्ञापन देखकर मुफ़्त पाएँ (२४ घंटे)', 'Watch one ad, free for 24 hours')}
              </button>
              {priceLabel && (
                <button type="button" data-testid="tithi-yaad-card-buy" disabled={busy !== 'none'} onClick={() => void buy()} className={`${rowButtonClass} w-full disabled:opacity-50`}>
                  <Crown className="h-4 w-4 shrink-0 text-dj-accent" aria-hidden="true" />
                  {L(`${priceLabel}ରେ ସବୁଦିନ ପାଇଁ`, `${priceLabel} में हमेशा के लिए`, `${priceLabel} once, yours for good`)}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" data-testid="tithi-yaad-card-share" disabled={busy !== 'none'} onClick={() => void run('png', 'share')} className={`${primaryClass} col-span-2`}>
                <Share2 className="h-5 w-5" aria-hidden="true" />
                {L('WhatsApp ରେ ପଠାନ୍ତୁ', 'WhatsApp पर भेजें', 'Send on WhatsApp')}
              </button>
              <button type="button" data-testid="tithi-yaad-card-pdf" disabled={busy !== 'none'} onClick={() => void run('pdf', 'download')} className={rowButtonClass}>
                <Download className="h-4 w-4" aria-hidden="true" />
                {busy === 'pdf' ? L('ତିଆରି ହେଉଛି…', 'बन रही है…', 'Making…') : 'PDF'}
              </button>
              <button type="button" data-testid="tithi-yaad-card-png" disabled={busy !== 'none'} onClick={() => void run('png', 'download')} className={rowButtonClass}>
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                {L('ଫଟୋ', 'फ़ोटो', 'Picture')}
              </button>
              <button type="button" onClick={() => void printIt()} className={`${rowButtonClass} col-span-2`}>
                <Printer className="h-4 w-4" aria-hidden="true" />
                {L('ପ୍ରିଣ୍ଟ୍', 'प्रिंट', 'Print')}
              </button>
            </div>
          )}
        </>
      )}
      {notice && <p role="status" className="text-center text-sm font-semibold text-dj-good">{notice}</p>}
      <RewardedAdModal
        open={rewardOpen}
        passKey="family_tithi_sheet_pdf"
        rewardTitle={L('ପରିବାର ତିଥି କାର୍ଡ', 'परिवार तिथि कार्ड', 'Family Tithi card')}
        onClose={() => setRewardOpen(false)}
        onUnlocked={() => {
          setRewardOpen(false);
          setNotice(L('✓ ୨୪ ଘଣ୍ଟା ପାଇଁ ଖୋଲିଲା।', '✓ २४ घंटे के लिए खुल गया।', '✓ Open for 24 hours.'));
        }}
      />
    </section>
  );
};
