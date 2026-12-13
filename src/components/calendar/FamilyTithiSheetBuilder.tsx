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
import { DivyaJyotiBrandLogo } from '../common/DivyaJyotiBrandLogo';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import {
  Plus,
  Trash2,
  Download,
  Share2,
  Printer,
  Lock,
  PlayCircle,
  Crown,
  Users,
  Calendar as CalendarIcon,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';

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
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(STORAGE_KEY);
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
          typeof x.sourceDateStr === 'string'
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

  const [entries, setEntries] = useState<FamilyTithiEntry[]>(() => {
    const saved = loadSavedEntries();
    if (saved.length > 0) return saved;
    return [
      { id: 'sample_1', name: '', defaultRole: 'father', mode: 'janmatithi', sourceDateStr: '1968-05-12' },
      { id: 'sample_2', name: '', defaultRole: 'mother', mode: 'janmatithi', sourceDateStr: '1972-10-04' },
    ];
  });

  const resolveMemberLabel = (entry: FamilyTithiEntry): string => {
    if (entry.name.trim()) return entry.name;
    if (entry.defaultRole === 'father') return L('ପିତା', 'पिताजी', 'Father');
    if (entry.defaultRole === 'mother') return L('ମାତା', 'माताजी', 'Mother');
    return L('ସଦସ୍ୟ', 'सदस्य', 'Member');
  };

  const [memberName, setMemberName] = useState('');
  const [memberMode, setMemberMode] = useState<TithiOccasionMode>('janmatithi');
  const [memberDate, setMemberDate] = useState('1992-07-15');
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
      L(
        `✓ "${cleanName}" ପରିବାର ପତ୍ରିକାରେ ଯୋଡ଼ାଗଲା!`,
        `✓ "${cleanName}" आपकी शाही परिवार पत्रिका में जुड़ गए!`,
        `✓ "${cleanName}" added to your Royal Family Patrika!`
      )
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
            '✓ ଆଜୀବନ ପରିବାର ପତ୍ରିକା ପାସ୍ ଅନଲକ୍ ହେଲା!',
            '✓ आजीवन शाही परिवार पत्रिका पास अनलॉक हो गया!',
            '✓ Lifetime Royal Family Patrika unlocked!'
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
      setNotice(
        channel === 'share'
          ? L('✓ ପରିବାର ପତ୍ରିକା PDF ସେୟାର୍ ହେଲା!', '✓ शाही परिवार पत्रिका PDF शेयर हो गया!', '✓ Royal Family Patrika PDF shared!')
          : L('✓ ପରିବାର ପତ୍ରିକା PDF ଡାଉନଲୋଡ଼ ହେଲା!', '✓ शाही परिवार पत्रिका PDF डाउनलोड हो गया!', '✓ Royal Family Patrika PDF saved!')
      );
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
      setNotice(
        channel === 'share'
          ? L('✓ HD ପରିବାର କାର୍ଡ WhatsApp ସେୟାର୍ ହେଲା!', '✓ HD शाही पत्रिका कार्ड शेयर हुआ!', '✓ Royal Patrika Card shared!')
          : L('✓ HD ପରିବାର କାର୍ଡ (PNG) ଡାଉନଲୋଡ଼ ହେଲା!', '✓ HD शाही पत्रिका कार्ड (PNG) डाउनलोड हुआ!', '✓ Royal Patrika Card (PNG) saved!')
      );
    } finally {
      setExportBusy('none');
    }
  };

  return (
    <div
      data-testid="family-tithi-sheet-builder"
      className="mt-4 pt-4 border-t border-amber-400/25 space-y-3"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs sm:text-sm font-black text-amber-200 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {L(
                `ସୁନ୍ଦର ବିବାହ-କାର୍ଡ ଷ୍ଟାଇଲ୍ ପରିବାର ପତ୍ରିକା (${formatNumber(targetYear)})`,
                `शाही वेडिंग-कार्ड स्टाइल परिवार जन्मतिथि व श्राद्ध पत्रिका (${formatNumber(targetYear)})`,
                `Royal Wedding-Card Family Tithi & Shraddha Patrika (${targetYear})`
              )}
            </span>
          </div>
          <p className="text-[11px] text-slate-300 mt-0.5">
            {L(
              'ପରିବାରର ୧୦ ସଦସ୍ୟଙ୍କ ନାମ ଯୋଡ଼ନ୍ତୁ — ରାଜକୀୟ ବିବାହ କାର୍ଡ ଭଳି ସୁନ୍ଦର A4 ପତ୍ରିକା PDF ଓ HD କାର୍ଡ ତିଆରି ହୋଇଯିବ।',
              'परिवार के १० सदस्यों तक की जन्मतिथि व पितृ श्राद्ध जोड़ें — शादी के कार्ड जैसी सुंदर शाही पत्रिका A4 PDF व HD इमेज बन जाएगी।',
              'Add up to 10 family members to craft an ornate Royal Wedding-Card Patrika printable as A4 PDF or WhatsApp HD Card.'
            )}
          </p>
        </div>

        <span className="text-[10.5px] font-black px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300">
          {formatNumber(entries.length)} / {formatNumber(10)}
        </span>
      </div>

      {/* Add Member Compact Form */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
        <input
          type="text"
          data-testid="family-member-name-input"
          value={memberName}
          onChange={(e) => setMemberName(e.target.value)}
          placeholder={L('ସଦସ୍ୟଙ୍କ ନାମ (ଯଥା: ପିତା, ଜେଜେବାପା)', 'सदस्य का नाम (जैसे: पिताजी, दादाजी)', 'Member Name (e.g. Father, Grandfather)')}
          className="sm:col-span-4 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-white font-semibold"
        />
        <select
          value={memberMode}
          onChange={(e) => setMemberMode(e.target.value as TithiOccasionMode)}
          className="sm:col-span-3 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-2.5 py-2 text-amber-200 font-bold cursor-pointer"
        >
          <option value="janmatithi" className="bg-slate-950 text-white">
            🎂 {L('ଜନ୍ମତିଥି', 'जन्मतिथि', 'Janmatithi')}
          </option>
          <option value="shraddha" className="bg-slate-950 text-white">
            🪷 {L('ପିତୃ ଶ୍ରାଦ୍ଧ', 'पितृ श्राद्ध', 'Pitru Shraddha')}
          </option>
        </select>
        <input
          type="date"
          min="1900-01-01"
          max="2150-12-31"
          value={memberDate}
          onChange={(e) => {
            if (e.target.value) setMemberDate(e.target.value);
          }}
          className="sm:col-span-3 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-2.5 py-2 text-white font-bold"
        />
        <button
          type="button"
          data-testid="family-member-add-btn"
          disabled={!memberName.trim() || entries.length >= 10}
          onClick={handleAddMember}
          className="sm:col-span-2 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45"
        >
          <Plus className="w-4 h-4" />
          <span>{L('ଯୋଡ଼ନ୍ତୁ', 'जोड़ें', 'Add')}</span>
        </button>
      </div>

      {/* Custom Patrika Family Heading + 5 Royal Card Theme Selector */}
      <div className="space-y-2">
        <input
          type="text"
          value={familyHeading}
          onChange={(e) => setFamilyHeading(e.target.value)}
          placeholder={L(
            'ପତ୍ରିକା ଶୀର୍ଷକ (ଇଚ୍ଛାଧୀନ — ଯଥା: ଶର୍ମା / ପଟ୍ଟନାୟକ ପରିବାର)',
            'पत्रिका शीर्षक (वैकल्पिक — जैसे: शर्मा परिवार की शाही पत्रिका)',
            'Family Patrika Heading (optional — e.g. Sharma Family Patrika)'
          )}
          className="w-full bg-slate-950/90 border border-slate-800 focus:border-amber-400 rounded-xl px-3 py-1.5 text-xs text-slate-200"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10.5px] font-bold text-amber-200/80 flex items-center gap-1 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            {L('କାର୍ଡ ଡିଜାଇନ୍:', 'कार्ड डिज़ाइन:', 'Card Theme:')}
          </span>
          {PATRIKA_THEMES.map((th) => (
            <button
              key={th.id}
              type="button"
              data-testid={`family-patrika-theme-${th.id}`}
              onClick={() => setPatrikaTheme(th.id)}
              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                patrikaTheme === th.id
                  ? 'bg-amber-400 text-slate-950 border-amber-200 font-black shadow'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:border-amber-400/40'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full border border-black/30 shrink-0" style={{ backgroundColor: th.dot }} />
              <span>{th.label[language]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Compact Quick Member Manager Chips */}
      {computedRows.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {computedRows.map(({ entry, res }) => (
            <div
              key={entry.id}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950/85 border border-amber-500/30 text-[11px] text-amber-100"
            >
              <span>{entry.mode === 'janmatithi' ? '🎂' : '🪷'}</span>
              <span className="font-bold">{resolveMemberLabel(entry)}</span>
              <span className="text-amber-300/90 font-semibold">• {formatNumber(res!.matchedDateStr)}</span>
              {onJumpToDate && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    const [yy, mm, dd] = res!.matchedDateStr.split('-').map(Number);
                    onJumpToDate(yy, mm - 1, dd);
                  }}
                  className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-100 cursor-pointer ml-1"
                  title={L('କ୍ୟାଲେଣ୍ଡରରେ ଦେଖନ୍ତୁ', 'कैलेंडर में देखें', 'View in Calendar')}
                  aria-label={L('କ୍ୟାଲେଣ୍ଡରରେ ଦେଖନ୍ତୁ', 'कैलेंडर में देखें', 'View in Calendar')}
                >
                  <CalendarIcon className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => handleRemoveMember(entry.id)}
                onBlur={() => {
                  if (confirmDeleteId === entry.id) setConfirmDeleteId(null);
                }}
                className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center gap-1 rounded-lg px-2 cursor-pointer transition-colors ${
                  confirmDeleteId === entry.id
                    ? 'bg-rose-500 text-white font-black text-[10px]'
                    : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-rose-100'
                }`}
                title={
                  confirmDeleteId === entry.id
                    ? L('ହଟାଇବାକୁ ପୁଣି ଟ୍ୟାପ୍ କରନ୍ତୁ', 'हटाने के लिए फिर टैप करें', 'Tap again to remove')
                    : L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')
                }
                aria-label={
                  confirmDeleteId === entry.id
                    ? L('ହଟାଇବାକୁ ନିଶ୍ଚିତ କରନ୍ତୁ', 'हटाने की पुष्टि करें', 'Confirm remove member')
                    : L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove member')
                }
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                {confirmDeleteId === entry.id && (
                  <span>{L('ନିଶ୍ଚିତ?', 'हटाएँ?', 'Remove?')}</span>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Protected Live Royal Wedding-Card Patrika Stage (Anti-Screenshot Protected) */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-amber-400/50 bg-[#2d140c] shadow-2xl dj-no-capture max-w-[390px] mx-auto aspect-[210/297] flex items-center justify-center">
        {!isUnlocked && (
          <div
            aria-hidden="true"
            data-testid="family-sheet-locked-watermark"
            className="pointer-events-none select-none absolute inset-x-0 top-3 z-20 flex justify-center"
          >
            <span className="px-2.5 py-0.5 rounded-full bg-amber-950/85 border border-amber-400/50 text-[9.5px] font-black tracking-wider text-amber-200 uppercase shadow">
              🔒 {L('ଦିବ୍ୟଜ୍ୟୋତି ପ୍ରିଭ୍ୟୁ', 'दिव्यज्योति प्रीव्यू', 'DIVYAJYOTI PREVIEW')}
            </span>
          </div>
        )}

        {patrikaPreviewUrl ? (
          <img
            src={patrikaPreviewUrl}
            alt="Royal Family Patrika Preview"
            draggable={false}
            className="w-full h-full object-contain select-none pointer-events-none"
          />
        ) : (
          /* Ornate SSR / Initial Palace Card Fallback while canvas paints */
          <div className="w-full h-full p-4 bg-gradient-to-b from-[#fffaf0] via-[#fdf2dc] to-[#f6dfc5] text-[#3e1f14] flex flex-col justify-between border-4 border-[#c9922c]/70 rounded-xl">
            <div className="text-center space-y-1 border-b border-[#c9922c]/50 pb-2">
              <div className="flex justify-center">
                <DivyaJyotiBrandLogo size="sm" />
              </div>
              <div className="text-[10px] font-black uppercase tracking-wider text-[#9a5b13]">
                {L('॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥', '॥ श्री गणेशाय नमः ॥', '|| OM SRI GANESHAYA NAMAH ||')}
              </div>
              <h4 className="text-sm font-black font-serif leading-tight">
                {familyHeading.trim() ||
                  L(
                    `ଆମ ପରିବାରର ବୈଦିକ ତିଥି ଓ ଶ୍ରାଦ୍ଧ ପତ୍ରିକା (${formatNumber(targetYear)})`,
                    `पारिवारिक वैदिक जन्मतिथि एवं पितृ श्राद्ध पत्रिका (${formatNumber(targetYear)})`,
                    `Family Vedic Janmatithi & Pitru Shraddha Sheet (${targetYear})`
                  )}
              </h4>
              <div className="text-[10px] font-bold text-[#6b3a24]">📍 {cityLabel}, {stateLabel}</div>
            </div>

            <div className="space-y-1.5 my-2 flex-1 overflow-hidden">
              {computedRows.slice(0, 5).map(({ entry, res }) => (
                <div
                  key={entry.id}
                  className="p-2 rounded-xl bg-white/80 border border-[#c9922c]/50 text-[10.5px]"
                >
                  <div className="font-black text-[#3e1f14] flex items-center justify-between gap-1">
                    <span>{entry.mode === 'janmatithi' ? '🎂' : '🪷'} {resolveMemberLabel(entry)}</span>
                    <span className="text-[9.5px] text-[#9a5b13]">({formatNumber(entry.sourceDateStr)})</span>
                  </div>
                  <div className="font-bold text-[#881337]">
                    🗓️ {formatNumber(res!.matchedDateStr)} • {res!.lunarMonthLabel[language]} ({res!.tithiLabel[language]})
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-1.5 border-t border-[#c9922c]/50 flex items-center justify-between text-[9px] font-bold text-[#6b3a24]">
              <span>{L('ଦିବ୍ୟଜ୍ୟୋତି ପରିବାର ପତ୍ରିକା', 'दिव्यज्योति शाही पत्रिका', 'DivyaJyoti Royal Patrika')}</span>
              <span>{formatNumber(targetYear)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Notice & Action / Unlock Bar */}
      {notice && <div className="text-xs font-bold text-emerald-300 text-center">{notice}</div>}

      {!isUnlocked ? (
        <div className="rounded-xl border border-amber-400/35 bg-amber-950/30 p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="text-[11px] text-amber-100 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {L(
                'ବିନା ୱାଟରମାର୍କ A4 PDF, HD କାର୍ଡ ଓ WhatsApp ସେୟାର୍ ଅନଲକ୍ କରନ୍ତୁ:',
                'बिना वॉटरमार्क शाही A4 PDF, HD कार्ड इमेज व WhatsApp शेयर अनलॉक करें:',
                'Unlock watermark-free Royal Patrika A4 PDF, HD Card PNG & WhatsApp Share:'
              )}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="family-sheet-ad-unlock-btn"
              onClick={() => setRewardOpen(true)}
              className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <PlayCircle className="w-4 h-4 shrink-0" />
              <span>{L('୧ ଆଡ୍ = ମାଗଣା PDF', '१ विज्ञापन = मुफ़्त PDF', '1 Ad = Free 24h PDF')}</span>
            </button>
            <button
              type="button"
              data-testid="family-sheet-buy-29-btn"
              disabled={buyBusy}
              onClick={() => void handleBuyLifetime()}
              className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-105 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span>
                {buyBusy
                  ? '...'
                  : L(
                      `${lifetimePriceLabel} ଆଜୀବନ ଅନଲକ୍`,
                      `${lifetimePriceLabel} आजीवन अनलॉक`,
                      `${lifetimePriceLabel} Lifetime PDF`
                    )}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            data-testid="family-sheet-download-pdf-btn"
            disabled={exportBusy !== 'none' || computedRows.length === 0}
            onClick={() => void handleExportPdf('download')}
            className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>
              {exportBusy === 'pdf_dl'
                ? L('PDF ପ୍ରସ୍ତୁତ...', 'PDF बन रहा...', 'Creating PDF...')
                : L('A4 PDF ଡାଉନଲୋଡ଼', 'शाही A4 PDF डाउनलोड', 'Download A4 PDF')}
            </span>
          </button>
          <button
            type="button"
            data-testid="family-sheet-download-png-btn"
            disabled={exportBusy !== 'none' || computedRows.length === 0}
            onClick={() => void handleExportImage('download')}
            className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <ImageIcon className="w-4 h-4 shrink-0" />
            <span>
              {exportBusy === 'png_dl'
                ? '...'
                : L('HD କାର୍ଡ ଇମେଜ୍', 'HD कार्ड इमेज (PNG)', 'HD Card PNG')}
            </span>
          </button>
          <button
            type="button"
            data-testid="family-sheet-share-pdf-btn"
            disabled={exportBusy !== 'none' || computedRows.length === 0}
            onClick={() => void handleExportPdf('share')}
            className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl bg-emerald-500/25 border border-emerald-400/55 text-emerald-200 font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>{L('ସେୟାର୍ PDF', 'शेयर PDF', 'Share PDF')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              void (async () => {
                const imgUrl = patrikaPreviewUrl || (await renderFamilyPatrikaDataUrl(patrikaInput));
                printImageDataUrl(imgUrl, `DivyaJyoti_Family_Patrika_${targetYear}`, () => window.print());
              })();
            }}
            className="px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-amber-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>{L('ପ୍ରିଣ୍ଟ', 'प्रिंट', 'Print')}</span>
          </button>
        </div>
      )}

      <RewardedAdModal
        open={rewardOpen}
        passKey="family_tithi_sheet_pdf"
        rewardTitle={L(
          'ପରିବାର ଜନ୍ମତିଥି ଓ ଶ୍ରାଦ୍ଧ ପତ୍ରିକା A4 PDF (୨୪ ଘଣ୍ଟା)',
          'शाही परिवार जन्मतिथि व श्राद्ध पत्रिका A4 PDF (२४ घंटे)',
          'Royal Family Janmatithi & Shraddha Patrika (24h Free)'
        )}
        onClose={() => setRewardOpen(false)}
        onUnlocked={() => {
          setRewardOpen(false);
          setNotice(
            L(
              '✓ ୨୪ ଘଣ୍ଟା ପାଇଁ ପରିବାର ପତ୍ରିକା ଅନଲକ୍ ହେଲା! ଏବେ ଡାଉନଲୋଡ଼ କରନ୍ତୁ।',
              '✓ २४ घंटे हेतु शाही परिवार पत्रिका अनलॉक हो गई! अब डाउनलोड करें।',
              '✓ Royal Family Patrika unlocked for 24h! Tap Download PDF or HD Card now.'
            )
          );
        }}
      />
    </div>
  );
});
