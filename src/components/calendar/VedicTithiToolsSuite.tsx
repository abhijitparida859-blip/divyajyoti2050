import React, { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import { formatGitaReference, getDailyGitaShloka } from '../../core/panjika/daily_gita_shlokas';
import {
  FESTIVAL_PUJA_SAMAGRI_KITS,
  TithiOccasionMode,
  calculateVedicTithiAnniversary,
} from '../../core/panjika/tithiAnniversaryEngine';
import { StatusPosterTheme, WishOccasionId } from '../../core/social/royalWishCatalog';
import {
  PATRIKA_THEMES,
  PujaPatrikaInput,
  exportPujaPatrikaImage,
  exportPujaPatrikaPdf,
  renderPujaPatrikaDataUrl,
} from '../../core/social/royalPatrikaRenderer';
import { printImageDataUrl } from '../../core/share/mobilePosterShare';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { StatusStudio, type StudioFormat } from '../studio/StatusStudio';
import { FamilyTithiSheetBuilder } from './FamilyTithiSheetBuilder';
import {
  Share2,
  Download,
  Sparkles,
  CalendarHeart,
  Flame,
  PlayCircle,
  CheckCircle2,
  Printer,
  Calendar as CalendarIcon,
  Film,
  Copy,
  Plus,
} from 'lucide-react';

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
  controlledTool?: VedicTithiToolKey;
  toolSignal?: number;
  onJumpToDate?: (year: number, month0: number, day: number) => void;
  initialOccasion?: WishOccasionId;
  initialFormat?: StudioFormat;
  compactModalHost?: boolean;
  gitaOverride?: { sanskrit: string; meaning: string; reference: string };
  formattedDateLabel?: string;
}

export const VedicTithiToolsSuite: React.FC<Props> = React.memo(({
  selectedDayInfo,
  cityLabel,
  stateLabel,
  stateEn,
  editionId,
  lat,
  lon,
  currentYear,
  controlledTool,
  toolSignal,
  onJumpToDate,
  initialOccasion,
  initialFormat,
  compactModalHost = false,
  gitaOverride,
  formattedDateLabel,
}) => {
  const { language, formatNumber, tTithiFromKey, tNakshatra } = useI18n();
  useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [activeTool, setActiveTool] = useState<VedicTithiToolKey>(controlledTool || 'status');

  useEffect(() => {
    if (controlledTool) {
      setActiveTool(controlledTool);
    }
  }, [controlledTool, toolSignal]);

  // Auto-Synced Daily Bhagavad Gita Shloka for selected calendar date (or card-specific override)!
  const dailyGita = useMemo(() => {
    if (gitaOverride) return gitaOverride;
    const shloka = getDailyGitaShloka(selectedDayInfo.dateStr);
    return {
      sanskrit: language === 'or' ? shloka.saOr : language === 'hi' ? shloka.saHi : shloka.saEn,
      meaning: language === 'or' ? shloka.meaningOr : language === 'hi' ? shloka.meaningHi : shloka.meaningEn,
      reference: formatGitaReference(shloka, language, formatNumber),
    };
  }, [gitaOverride, selectedDayInfo.dateStr, language, formatNumber]);

  // 2. Janmatithi & Pitru Shraddha Calculator state (1900–2150)
  const [tithiMode, setTithiMode] = useState<TithiOccasionMode>('janmatithi');
  const [sourceDateStr, setSourceDateStr] = useState<string>('1995-08-18');
  const [targetCalcYear, setTargetCalcYear] = useState<number>(currentYear);
  useEffect(() => {
    setTargetCalcYear(currentYear);
  }, [currentYear]);
  const [quickFamilyName, setQuickFamilyName] = useState<string>('');
  const [familyExternalAddReq, setFamilyExternalAddReq] = useState<{
    reqId: number;
    name: string;
    mode: TithiOccasionMode;
    sourceDateStr: string;
  } | null>(null);

  const anniversaryRes = useMemo(
    () =>
      calculateVedicTithiAnniversary({
        mode: tithiMode,
        sourceDateStr,
        targetYear: targetCalcYear,
        lat,
        lon,
        editionId,
        stateEn,
      }),
    [tithiMode, sourceDateStr, targetCalcYear, lat, lon, editionId, stateEn]
  );

  // 3. Festival Puja Samagri & Sankalpa Patrika state
  const [selectedKitId, setSelectedKitId] = useState<string>(FESTIVAL_PUJA_SAMAGRI_KITS[0].id);
  const [devoteeName, setDevoteeName] = useState<string>('');
  const [devoteeGotra, setDevoteeGotra] = useState<string>('');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [pujaCardTheme, setPujaCardTheme] = useState<StatusPosterTheme>('palace_jharokha');
  const [pujaPatrikaPreviewUrl, setPujaPatrikaPreviewUrl] = useState<string>('');
  const [pujaNotice, setPujaNotice] = useState<string>('');
  const [pujaExportBusy, setPujaExportBusy] = useState<'none' | 'png' | 'share' | 'pdf'>('none');
  const [rewardModalOpen, setRewardModalOpen] = useState(false);

  const isPujaKitUnlocked =
    entitlementService.isAdFree() || entitlementService.hasRewardedPass('puja_samagri_kit');
  const activeKit =
    FESTIVAL_PUJA_SAMAGRI_KITS.find((k) => k.id === selectedKitId) || FESTIVAL_PUJA_SAMAGRI_KITS[0];

  const sankalpaMantraText = useMemo(() => {
    const tName = tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey);
    if (language === 'or') {
      return `ଓଁ ବିଷ୍ଣୁର୍ବିଷ୍ଣୁର୍ବିଷ୍ଣୁଃ ଅଦ୍ୟ ଶୁଭ ପୁଣ୍ୟତିଥୌ (${selectedDayInfo.lunarMonthName.or}, ${tName}) ${cityLabel} କ୍ଷେତ୍ରେ ${devoteeGotra.trim() || 'କଶ୍ୟପ'} ଗୋତ୍ରୋତ୍ପନ୍ନଃ ଶ୍ରୀମାନ୍/ଶ୍ରୀମତୀ ${devoteeName.trim() || '(ଯଜମାନ)'} ସପରିବାରସ୍ୟ ଆୟୁରାରୋଗ୍ୟୈଶ୍ୱର୍ଯ୍ୟ ସିଦ୍ଧି ପୂର୍ବକ ${activeKit.sankalpaDeity.or} ପୂଜନଂ ଅହଂ କରିଷ୍ୟେ॥`;
    }
    if (language === 'hi') {
      return `ॐ विष्णुर्विष्णुर्विष्णुः अद्य शुभ पुण्यतिथौ (${selectedDayInfo.lunarMonthName.hi}, ${tName}) ${cityLabel} स्थाने ${devoteeGotra.trim() || 'कश्यप'} गोत्रोत्पन्नः श्रीमान्/श्रीमती ${devoteeName.trim() || '(यजमान)'} सपरिवारस्य आयुरारोग्यैश्वर्य सिद्धिपूर्वकं ${activeKit.sankalpaDeity.hi} पूजनं अहं करिष्ये॥`;
    }
    return `Om Vishnur Vishnur Vishnuh — On this auspicious tithi (${selectedDayInfo.lunarMonthName.en}, ${tName}) at ${cityLabel}, I, ${devoteeName.trim() || '(Devotee Name)'} of ${devoteeGotra.trim() || 'Kashyapa'} Gotra, with family, resolve to perform ${activeKit.sankalpaDeity.en} Puja for peace, health & prosperity.`;
  }, [language, selectedDayInfo, cityLabel, devoteeName, devoteeGotra, activeKit, tTithiFromKey]);

  const pujaPatrikaInput: PujaPatrikaInput = useMemo(
    () => ({
      language,
      cityLabel,
      stateLabel,
      stateEn,
      theme: pujaCardTheme,
      kitId: activeKit.id,
      kitTitle: activeKit.title[language],
      tithiHint: activeKit.tithiHint[language],
      dateHeader: formatNumber(selectedDayInfo.dateStr),
      devoteeName: devoteeName.trim() || undefined,
      devoteeGotra: devoteeGotra.trim() || undefined,
      sankalpaMantra: sankalpaMantraText,
      items: activeKit.items.map((it, idx) => ({
        label: it[language],
        checked: Boolean(checkedItems[`${activeKit.id}_${idx}`]),
      })),
      vidhiSteps: activeKit.vidhiSteps.map((s) => s[language]),
      showPreviewWatermark: !isPujaKitUnlocked,
    }),
    [language, cityLabel, stateLabel, stateEn, pujaCardTheme, activeKit, selectedDayInfo.dateStr, devoteeName, devoteeGotra, sankalpaMantraText, checkedItems, isPujaKitUnlocked, formatNumber]
  );

  useEffect(() => {
    if (activeTool !== 'puja_kit' || typeof document === 'undefined') return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      void renderPujaPatrikaDataUrl(pujaPatrikaInput).then((url) => {
        if (!cancelled && url) setPujaPatrikaPreviewUrl(url);
      });
    }, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [activeTool, pujaPatrikaInput]);

  const handleCopySankalpaOrList = async (kind: 'sankalpa' | 'shopping') => {
    const shoppingLines = activeKit.items
      .map((it, idx) => `${checkedItems[`${activeKit.id}_${idx}`] ? '☑' : '☐'} ${it[language]}`)
      .join('\n');
    const txt =
      kind === 'sankalpa'
        ? `🕉️ ${activeKit.title[language]}\n\n${sankalpaMantraText}`
        : `🪔 ${activeKit.title[language]} (${cityLabel}):\n${shoppingLines}\n\n${L('✨ ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ', '✨ दिव्यज्योति वैदिक पंचांग', '✨ DivyaJyoti Vedic Panchang')}`;
    try {
      await navigator.clipboard?.writeText(txt);
      setPujaNotice(
        kind === 'sankalpa'
          ? L('✓ ସଂକଳ୍ପ ମନ୍ତ୍ର କପି ହେଲା!', '✓ संकल्प मंत्र कॉपी हो गया!', '✓ Sankalpa Mantra copied!')
          : L('✓ ପୂଜା ସାମଗ୍ରୀ ତାଲିକା କପି ହେଲା — WhatsApp ରେ ପେଷ୍ଟ କରନ୍ତୁ!', '✓ बाज़ार सूची कॉपी हो गई — WhatsApp में पेस्ट करें!', '✓ Shopping list copied — paste into WhatsApp!')
      );
    } catch {
      setPujaNotice(L('ତାଲିକା ପ୍ରସ୍ତୁତ ଅଛି।', 'सूची तैयार है।', 'List ready above.'));
    }
  };

  const handleExportPujaPatrika = async (mode: 'png' | 'share' | 'pdf') => {
    if (!isPujaKitUnlocked) {
      setRewardModalOpen(true);
      return;
    }
    if (pujaExportBusy !== 'none') return;
    setPujaExportBusy(mode);
    setPujaNotice('');
    try {
      if (mode === 'pdf') {
        await exportPujaPatrikaPdf(pujaPatrikaInput);
        setPujaNotice(L('✓ ପୂଜା ପତ୍ରିକା A4 PDF ଡାଉନଲୋଡ଼ ହେଲା!', '✓ शाही पूजा पत्रिका A4 PDF डाउनलोड हुई!', '✓ Royal Puja Patrika A4 PDF saved!'));
      } else {
        const res = await exportPujaPatrikaImage(pujaPatrikaInput, mode === 'share' ? 'share' : 'download');
        if (res === 'cancelled') return;
        setPujaNotice(
          res === 'shared'
            ? L('✓ ପୂଜା କାର୍ଡ WhatsApp ରେ ସେୟାର୍ ହେଲା!', '✓ शाही पूजा कार्ड WhatsApp पर शेयर हुआ!', '✓ Royal Puja Card shared!')
            : L('✓ ପୂଜା କାର୍ଡ (PNG) ଡାଉନଲୋଡ଼ ହେଲା!', '✓ शाही पूजा कार्ड (PNG) डाउनलोड हुआ!', '✓ Royal Puja Card (PNG) saved!')
        );
      }
    } finally {
      setPujaExportBusy('none');
    }
  };

  return (
    <section
      id="vedic-tithi-tools-suite"
      data-testid="vedic-tithi-tools-suite"
      className={
        compactModalHost
          ? 'space-y-3 print:hidden'
          : 'rounded-3xl border border-amber-400/30 bg-gradient-to-br from-cosmic-950/95 via-[#0b132b]/95 to-cosmic-950/95 p-4 sm:p-5 shadow-2xl space-y-4 print:hidden scroll-mt-32'
      }
    >
      {/* Top Switcher Bar */}
      {!compactModalHost && (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <h3 className="text-sm sm:text-base font-black text-amber-200">
            {L(
              'ଦିବ୍ୟଜ୍ୟୋତି ଶୁଭେଚ୍ଛା ଷ୍ଟୁଡିଓ (9:16 ଭିଡିଓ ଓ ପୋଷ୍ଟର • ଜନ୍ମତିଥି PDF • ପୂଜା କିଟ୍)',
              'दिव्यज्योति शाही स्टूडियो (9:16 वीडियो व पोस्टर • परिवार जन्मतिथि PDF • पूजा किट)',
              'DivyaJyoti Royal Studio (9:16 Video & Wishes • Family Tithi PDF • Puja Kit)'
            )}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTool('status')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTool === 'status'
                ? 'bg-emerald-400 text-slate-950 font-black shadow'
                : 'bg-white/5 border border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>{L('ଶୁଭେଚ୍ଛା ପୋଷ୍ଟର ଓ 9:16 ଭିଡିଓ', 'शाही पोस्टर व 9:16 वीडियो', 'Royal Poster & 9:16 Video')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('tithi_calc')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTool === 'tithi_calc'
                ? 'bg-amber-400 text-slate-950 font-black shadow'
                : 'bg-white/5 border border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <CalendarHeart className="w-3.5 h-3.5" />
            <span>{L('ଜନ୍ମତିଥି ଓ ଶ୍ରାଦ୍ଧ (୧୯୦୦–୨୧୫୦)', 'जन्मतिथि व श्राद्ध (१९००–२१५०)', 'Janmatithi & Shraddha')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool('puja_kit')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTool === 'puja_kit'
                ? 'bg-orange-400 text-slate-950 font-black shadow'
                : 'bg-white/5 border border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{L('ପୂଜା ସାମଗ୍ରୀ ଓ ସଂକଳ୍ପ', 'पूजा सामग्री व संकल्प', 'Puja Samagri Kit')}</span>
          </button>
        </div>
      </div>
      )}

      {/* TOOL 1: STATUS STUDIO (photo + video greetings) — src/components/studio/StatusStudio.tsx */}
      {activeTool === 'status' && (
        <StatusStudio
          selectedDayInfo={selectedDayInfo}
          cityLabel={cityLabel}
          stateLabel={stateLabel}
          stateEn={stateEn}
          editionId={editionId}
          lat={lat}
          lon={lon}
          initialOccasion={initialOccasion}
          initialFormat={initialFormat}
          gitaOverride={gitaOverride}
          formattedDateLabel={formattedDateLabel}
          host={compactModalHost ? 'sheet' : 'page'}
        />
      )}

      {/* TOOL 2: VEDIC JANMATITHI & ANNUAL PITRU SHRADDHA CALCULATOR (1900–2150) + ROYAL PATRIKA */}
      {activeTool === 'tithi_calc' && (
        <div className="space-y-3 bg-black/35 border border-amber-500/25 rounded-2xl p-4">
          {/* Plain-Language 3-Second Visual Explainer Banner */}
          <div
            data-testid="tithi-calc-explainer"
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]"
          >
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-2.5 space-y-1">
              <div className="font-black text-amber-200">
                🎂 {L('ବୈଦିକ ଜନ୍ମତିଥି କ’ଣ?', 'वैदिक जन्मतिथि (पंचांग जन्मदिन) क्या है?', 'What is Vedic Janmatithi?')}
              </div>
              <p className="text-slate-300 leading-relaxed">
                {L(
                  'ଶ୍ରୀରାମ ନବମୀ ଓ ଜନ୍ମାଷ୍ଟମୀ ଭଳି ଆମ ଅସଲି ଜନ୍ମଦିନ ପ୍ରତିବର୍ଷ ନୂଆ ଇଂରାଜୀ ତାରିଖରେ ପଡ଼େ — ଏଠାରେ ତାରିଖ ଦେଇ ସଠିକ୍ ପଞ୍ଚାଙ୍ଗ ଜନ୍ମଦିନ ଜାଣନ୍ତୁ।',
                  'जैसे रामनवमी और जन्माष्टमी हर साल नई अंग्रेज़ी तारीख़ को आती हैं — वैसे ही यहाँ अपनी जन्म तारीख़ डालकर किसी भी साल का असली पंचांग जन्मदिन जानें।',
                  'Like Ram Navami or Janmashtami, traditional birthdays follow your lunar Tithi — find the exact calendar date for any year (1900–2150).'
                )}
              </p>
            </div>
            <div className="rounded-xl bg-rose-500/10 border border-rose-400/25 p-2.5 space-y-1">
              <div className="font-black text-rose-200">
                🪷 {L('ପିତୃ ଶ୍ରାଦ୍ଧ ତିଥି କ’ଣ?', 'वार्षिक पितृ श्राद्ध / बरसी तिथि क्या है?', 'What is Pitru Shraddha Tithi?')}
              </div>
              <p className="text-slate-300 leading-relaxed">
                {L(
                  'ପୂର୍ବପୁରୁଷଙ୍କ ଦେହାବସାନ ତାରିଖ ଦିଅନ୍ତୁ — ଏହି ଟୁଲ୍ ପ୍ରତିବର୍ଷ ପିତୃପକ୍ଷ/ମାସର ସଠିକ୍ ଶ୍ରାଦ୍ଧ ତାରିଖ ଓ ଅପରାହ୍ନ ତର୍ପଣ ସମୟ ଜଣାଇବ।',
                  'पूर्वजों के स्वर्गवास की तारीख़ चुनें — यह अपने-आप बताएगा कि चुने गए वर्ष में पितृ श्राद्ध किस तारीख़ और किस दोपहर के मुहूर्त में करना है।',
                  'Enter an ancestor’s passing date to automatically compute their annual Pitru Shraddha date and Aparahna Tarpana window.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTithiMode('janmatithi')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                tithiMode === 'janmatithi'
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'bg-white/5 text-slate-300 border border-white/10'
              }`}
            >
              🎂 {L('ବୈଦିକ ଜନ୍ମତିଥି (ତିଥି ଜନ୍ମଦିନ)', 'वैदिक जन्मतिथि (तिथि जन्मदिन)', 'Vedic Janmatithi Birthday')}
            </button>
            <button
              type="button"
              onClick={() => setTithiMode('shraddha')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                tithiMode === 'shraddha'
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'bg-white/5 text-slate-300 border border-white/10'
              }`}
            >
              🪷 {L('ବାର୍ଷିକ ପିତୃ ଶ୍ରାଦ୍ଧ ତିଥି', 'वार्षिक पितृ श्राद्ध तिथि', 'Annual Pitru Shraddha Tithi')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                {tithiMode === 'janmatithi'
                  ? L('ଜନ୍ମର ଇଂରାଜୀ ତାରିଖ (୧୯୦୦–୨୧୫୦):', 'जन्म की अंग्रेज़ी तारीख़ (१९००–२१५०):', 'Birth Date (1900–2150):')
                  : L('ପୂର୍ବଜଙ୍କ ପ୍ରୟାଣ ତାରିଖ (୧୯୦୦–୨୧୫୦):', 'पुण्यतिथि / निधन की तारीख़ (१९००–२१५०):', 'Ancestor Demise Date (1900–2150):')}
              </label>
              <input
                type="date"
                min="1900-01-01"
                max="2150-12-31"
                value={sourceDateStr}
                onChange={(e) => {
                  if (e.target.value) setSourceDateStr(e.target.value);
                }}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-white font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                {L('କେଉଁ ବର୍ଷର ତାରିଖ ଦେଖିବାକୁ ଚାହୁଁଛନ୍ତି:', 'किस वर्ष की पंचांग तारीख़ देखनी है:', 'Check Observance Date for Year:')}
              </label>
              <select
                value={targetCalcYear}
                onChange={(e) => setTargetCalcYear(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-amber-300 font-bold cursor-pointer"
              >
                {Array.from({ length: 251 }, (_, i) => 1900 + i).map((yr) => (
                  <option key={yr} value={yr} className="bg-slate-950 text-white">
                    {formatNumber(yr)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {anniversaryRes && (
            <div className="rounded-xl bg-gradient-to-br from-amber-500/15 via-slate-950/60 to-amber-500/10 border border-amber-400/40 p-3.5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10.5px] uppercase font-black text-amber-300 block">
                    {tithiMode === 'janmatithi'
                      ? L(`${formatNumber(targetCalcYear)} ବର୍ଷର ବୈଦିକ ଜନ୍ମତିଥି`, `वर्ष ${formatNumber(targetCalcYear)} में वैदिक जन्मतिथि`, `Vedic Janmatithi in ${targetCalcYear}`)
                      : L(`${formatNumber(targetCalcYear)} ବର୍ଷର ବାର୍ଷିକ ଶ୍ରାଦ୍ଧ ତିଥି`, `वर्ष ${formatNumber(targetCalcYear)} में वार्षिक श्राद्ध तिथि`, `Annual Shraddha Date in ${targetCalcYear}`)}
                  </span>
                  <div className="text-base sm:text-lg font-black text-white mt-0.5">
                    🗓️ {formatNumber(anniversaryRes.matchedDateStr)} • {anniversaryRes.lunarMonthLabel[language]} ({anniversaryRes.tithiLabel[language]})
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {onJumpToDate && (
                    <button
                      type="button"
                      onClick={() => {
                        const [yy, mm, dd] = anniversaryRes.matchedDateStr.split('-').map(Number);
                        onJumpToDate(yy, mm - 1, dd);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <CalendarIcon className="w-3.5 h-3.5" />
                      <span>{L('କ୍ୟାଲେଣ୍ଡରରେ ଦେଖନ୍ତୁ', 'कैलेंडर में देखें', 'View in Calendar')}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="text-emerald-300 font-bold">⏰ {anniversaryRes.observanceWindow[language]}</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">{anniversaryRes.shastricNote[language]}</p>

              {/* Quick 1-Click Add to Royal Wedding-Card Family Patrika Below */}
              <div className="pt-2 border-t border-amber-400/20 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={quickFamilyName}
                  onChange={(e) => setQuickFamilyName(e.target.value)}
                  placeholder={L(
                    'ନାମ ଲେଖନ୍ତୁ (ଯଥା: ମୋ ଜନ୍ମଦିନ / ଜେଜେବାପା)',
                    'नाम लिखें (जैसे: पापा, दादाजी, मेरा नाम)',
                    'Name to save (e.g. Father, Grandmother)'
                  )}
                  className="flex-1 bg-slate-950/90 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-white text-xs"
                />
                <button
                  type="button"
                  data-testid="tithi-add-to-family-card-btn"
                  onClick={() => {
                    setFamilyExternalAddReq({
                      reqId: Date.now(),
                      name: quickFamilyName.trim(),
                      mode: tithiMode,
                      sourceDateStr,
                    });
                    setQuickFamilyName('');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{L('ପରିବାର ପତ୍ରିକାରେ ଯୋଡ଼ନ୍ତୁ', 'शाही परिवार कार्ड में जोड़ें', 'Add to Royal Family Card')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Royal Wedding-Card Styled Family Janmatithi & Pitru Shraddha Patrika Builder */}
          <FamilyTithiSheetBuilder
            targetYear={targetCalcYear}
            lat={lat}
            lon={lon}
            editionId={editionId}
            stateEn={stateEn}
            cityLabel={cityLabel}
            stateLabel={stateLabel}
            gitaBlessing={`${dailyGita.reference} — ${dailyGita.meaning}`}
            externalAddRequest={familyExternalAddReq}
            onJumpToDate={onJumpToDate}
          />
        </div>
      )}

      {/* TOOL 3: PUJA GUIDE, INTERACTIVE SHOPPING LIST, LIVE SANKALPA & ROYAL PUJA PATRIKA CARD */}
      {activeTool === 'puja_kit' && (
        <div className="space-y-3 bg-black/35 border border-orange-500/25 rounded-2xl p-4">
          {/* Plain-Language Explainer Strip so every user understands in 3 seconds */}
          <div
            data-testid="puja-kit-explainer"
            className="rounded-xl bg-orange-500/10 border border-orange-400/30 p-3 text-[11px] text-orange-100 leading-relaxed"
          >
            <span className="font-black text-amber-300">
              🪔 {L('ଏହି ପୂଜା ଗାଇଡ୍ କ’ଣ?', 'यह पूजा सामग्री व संकल्प कार्ड कैसे काम करता है?', 'What is Puja Guide & Royal Patrika?')}
            </span>{' '}
            {L(
              'ଘରେ ଯେକୌଣସି ପୂଜା ପୂର୍ବରୁ ୧) ବଜାର ସାମଗ୍ରୀ ଲିଷ୍ଟ୍ ଟିକ୍ କରନ୍ତୁ, ୨) ନିଜ ନାମ-ଗୋତ୍ରର ଶାସ୍ତ୍ରୀୟ ସଂକଳ୍ପ ମନ୍ତ୍ର ପାଆନ୍ତୁ, ଏବଂ ୩) ବିବାହ କାର୍ଡ ଭଳି ସୁନ୍ଦର ପୂଜା ପତ୍ରିକା WhatsApp ରେ ପଠାନ୍ତୁ ବା ପ୍ରିଣ୍ଟ୍ କରନ୍ତୁ।',
              'घर में किसी भी पूजा से पहले १) बाज़ार की सामान लिस्ट टिक करें, २) अपने नाम-गोत्र का पंडित-जी जैसा संकल्प मंत्र बोलें, और ३) शादी के कार्ड जैसी सुंदर पूजा पत्रिका WhatsApp पर भेजें या प्रिंट करें!',
              'Before any puja: 1) Check off shopping items, 2) Speak your personalized Name & Gotra Sankalpa Mantra, and 3) Print or share an ornate Wedding-Card Puja Patrika!'
            )}
          </div>

          {/* 5 Festival Puja Kit Selector Pills */}
          <div className="flex flex-wrap gap-1.5">
            {FESTIVAL_PUJA_SAMAGRI_KITS.map((kit) => (
              <button
                key={kit.id}
                type="button"
                onClick={() => setSelectedKitId(kit.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  selectedKitId === kit.id
                    ? 'bg-orange-400 text-slate-950 font-black'
                    : 'bg-white/5 text-slate-300 border border-white/10 hover:border-orange-400/40'
                }`}
              >
                {kit.title[language]}
              </button>
            ))}
          </div>

          {/* Interactive Workspace + Ornate Royal Puja Card Side-by-Side (NO BLIND LOCK!) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            {/* Left Controls: Live Name/Gotra + Instant Sankalpa + Interactive Shopping Checklist */}
            <div className="md:col-span-7 space-y-3 text-xs min-w-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  data-testid="puja-devotee-name-input"
                  value={devoteeName}
                  onChange={(e) => setDevoteeName(e.target.value)}
                  placeholder={L('ଯଜମାନଙ୍କ ନାମ ଲେଖନ୍ତୁ', 'यजमान का नाम लिखें (जैसे: राहुल)', 'Enter Devotee Name')}
                  className="bg-slate-950 border border-slate-700 focus:border-orange-400 rounded-xl px-3 py-2 text-white font-semibold"
                />
                <input
                  type="text"
                  data-testid="puja-devotee-gotra-input"
                  value={devoteeGotra}
                  onChange={(e) => setDevoteeGotra(e.target.value)}
                  placeholder={L('ଗୋତ୍ର ଲେଖନ୍ତୁ (ଯଥା: କଶ୍ୟପ ଗୋତ୍ର)', 'गोत्र लिखें (जैसे: कश्यप / भारद्वाज)', 'Enter Gotra (e.g. Kashyapa)')}
                  className="bg-slate-950 border border-slate-700 focus:border-orange-400 rounded-xl px-3 py-2 text-white font-semibold"
                />
              </div>

              {/* Live Auto-Generated Sankalpa Card with 1-Tap Copy */}
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black text-amber-300 uppercase">
                    🕉️ {L('ଆପଣଙ୍କ ନାମ-ଗୋତ୍ର ସଂକଳ୍ପ ମନ୍ତ୍ର (ଲାଇଭ୍):', 'आपका व्यक्तिगत संकल्प मंत्र (लाइव):', 'Your Live Personalized Sankalpa Mantra:')}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopySankalpaOrList('sankalpa')}
                    className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-200 font-bold text-[10.5px] flex items-center gap-1 cursor-pointer hover:bg-amber-400/30"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{L('ମନ୍ତ୍ର କପି', 'मंत्र कॉपी', 'Copy Mantra')}</span>
                  </button>
                </div>
                <p className="text-amber-100 font-serif leading-relaxed text-xs">
                  {sankalpaMantraText}
                </p>
              </div>

              {/* Interactive Shopping List Checklist (Tick Off Items Live!) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-orange-200">
                    🛒 {L('ବଜାର ପୂଜା ସାମଗ୍ରୀ ଲିଷ୍ଟ୍ (ଟିକ୍ କରନ୍ତୁ):', 'बाज़ार पूजा सामान लिस्ट (टिक करें):', 'Puja Shopping Checklist (Tap to Check):')}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopySankalpaOrList('shopping')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold text-[10.5px] flex items-center gap-1 cursor-pointer hover:bg-emerald-500/30"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>{L('ଲିଷ୍ଟ୍ କପି / WhatsApp', 'लिस्ट कॉपी / WhatsApp', 'Copy Shopping List')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeKit.items.map((it, idx) => {
                    const ckKey = `${activeKit.id}_${idx}`;
                    const done = Boolean(checkedItems[ckKey]);
                    return (
                      <label
                        key={ckKey}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                          done
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 line-through'
                            : 'bg-slate-950/70 border-slate-800 text-slate-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => setCheckedItems((p) => ({ ...p, [ckKey]: !p[ckKey] }))}
                          className="accent-emerald-400"
                        />
                        <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${done ? 'text-emerald-400' : 'text-slate-600'}`} />
                        <span>{it[language]}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Quick Vidhi Steps + 5 Royal Card Theme Selector */}
              <div className="rounded-xl bg-slate-950/70 border border-white/10 p-2.5 space-y-1.5">
                <div className="text-[10.5px] font-black text-slate-300">
                  ✨ {L('ସଂକ୍ଷିପ୍ତ ପୂଜା ବିଧି:', 'संक्षिप्त पूजा विधि:', 'Quick Puja Vidhi Steps:')}
                </div>
                <div className="text-[11px] text-slate-300 leading-relaxed">
                  {activeKit.vidhiSteps.map((s, i) => `${formatNumber(i + 1)}. ${s[language]}`).join('  ')}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10.5px] font-bold text-amber-200/80 mr-1">
                  {L('ପୂଜା କାର୍ଡ ଥିମ୍:', 'कार्ड थीम:', 'Card Style:')}
                </span>
                {PATRIKA_THEMES.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setPujaCardTheme(th.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer border ${
                      pujaCardTheme === th.id
                        ? 'bg-orange-400 text-slate-950 border-orange-200 font-black'
                        : 'bg-white/5 text-slate-300 border-white/10'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: th.dot }} />
                    <span>{th.label[language]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Right Preview & Print/Download Royal Wedding-Card Puja Patrika */}
            <div className="md:col-span-5 flex flex-col items-center space-y-2.5">
              <div
                data-testid="puja-kit-preview-card"
                className="w-full max-w-[310px] aspect-[210/297] rounded-2xl overflow-hidden border-2 border-amber-400/50 bg-[#2d140c] shadow-2xl relative dj-no-capture flex items-center justify-center"
              >
                {!isPujaKitUnlocked && (
                  <div className="pointer-events-none select-none absolute inset-x-0 top-2.5 z-20 flex justify-center">
                    <span className="px-2 py-0.5 rounded-full bg-amber-950/85 border border-amber-400/50 text-[9px] font-black text-amber-200 uppercase">
                      🔒 DIVYAJYOTI PREVIEW
                    </span>
                  </div>
                )}

                {pujaPatrikaPreviewUrl ? (
                  <img
                    src={pujaPatrikaPreviewUrl}
                    alt="Royal Puja Patrika Card"
                    draggable={false}
                    className="w-full h-full object-contain select-none pointer-events-none"
                  />
                ) : (
                  <div className="w-full h-full p-4 bg-gradient-to-b from-[#fffaf0] to-[#f6dfc5] text-[#3e1f14] flex flex-col justify-between text-center border-4 border-[#c9922c]/70 rounded-xl">
                    <div className="space-y-1">
                      <div className="text-[10px] font-black text-[#9a5b13]">
                        {L('॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ ॥', '॥ श्री गणेशाय नमः ॥', '|| OM SRI GANESHAYA NAMAH ||')}
                      </div>
                      <div className="text-sm font-black font-serif">{activeKit.title[language]}</div>
                      <div className="text-[10px] text-[#6b3a24]">{activeKit.tithiHint[language]}</div>
                    </div>
                    <div className="text-[10px] p-2 rounded-lg bg-white/80 border border-[#c9922c]/40 font-serif line-clamp-4">
                      {sankalpaMantraText}
                    </div>
                    <div className="text-[9.5px] font-bold text-[#6b3a24]">
                      {L('ପବିତ୍ର ପୂଜା ପତ୍ରିକା • ଦିବ୍ୟଜ୍ୟୋତି', 'शाही पूजा पत्रिका • दिव्यज्योति', 'Royal Puja Patrika • DivyaJyoti')}
                    </div>
                  </div>
                )}
              </div>

              {pujaNotice && <div className="text-[11px] font-bold text-emerald-300 text-center">{pujaNotice}</div>}

              {!isPujaKitUnlocked ? (
                <button
                  type="button"
                  data-testid="puja-kit-ad-unlock-btn"
                  onClick={() => setRewardModalOpen(true)}
                  className="w-full max-w-[310px] justify-center px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {L(
                      '୧ ଆଡ୍ = ପୂଜା କାର୍ଡ ଓ A4 PDF (୨୪ ଘଣ୍ଟା ମାଗଣା)',
                      '१ विज्ञापन = शाही पूजा कार्ड व A4 PDF (२४ घंटे मुफ़्त)',
                      'Watch 1 Ad — Free Royal Puja Card & PDF (24h)'
                    )}
                  </span>
                </button>
              ) : (
                <div className="w-full max-w-[310px] grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="puja-kit-download-png-btn"
                    disabled={pujaExportBusy !== 'none'}
                    onClick={() => void handleExportPujaPatrika('png')}
                    className="px-2.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>{L('HD ପୂଜା କାର୍ଡ', 'HD पूजा कार्ड', 'HD Card PNG')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="puja-kit-share-btn"
                    disabled={pujaExportBusy !== 'none'}
                    onClick={() => void handleExportPujaPatrika('share')}
                    className="px-2.5 py-2 rounded-xl bg-emerald-500/25 border border-emerald-400/55 text-emerald-200 font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    data-testid="puja-kit-download-pdf-btn"
                    disabled={pujaExportBusy !== 'none'}
                    onClick={() => void handleExportPujaPatrika('pdf')}
                    className="px-2.5 py-2 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-200 font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>{L('A4 PDF', 'शाही A4 PDF', 'A4 PDF')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void (async () => {
                        const imgUrl = pujaPatrikaPreviewUrl || (await renderPujaPatrikaDataUrl(pujaPatrikaInput));
                        printImageDataUrl(imgUrl, `DivyaJyoti_Puja_${activeKit.id}`, () => window.print());
                      })();
                    }}
                    className="px-2.5 py-2 rounded-xl bg-white/10 border border-white/20 text-amber-200 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span>{L('ପ୍ରିଣ୍ଟ', 'प्रिंट', 'Print')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <RewardedAdModal
        open={rewardModalOpen}
        passKey="puja_samagri_kit"
        rewardTitle={activeKit.title[language]}
        onClose={() => setRewardModalOpen(false)}
        onUnlocked={() => setRewardModalOpen(false)}
      />
    </section>
  );
});
