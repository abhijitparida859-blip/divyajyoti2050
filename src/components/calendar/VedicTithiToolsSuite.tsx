import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  FESTIVAL_QUICK_PRESETS,
  ROYAL_WISH_OCCASIONS,
  StatusPosterTheme,
  WishOccasionId,
  getWishOccasionMeta,
} from '../../core/social/royalWishCatalog';
import {
  downloadStatusCard,
  renderStatusCardPreviewDataUrl,
  shareOrDownloadStatusCard,
} from '../../core/social/statusCardRenderer';
import {
  LoadedRoyalImages,
  ROYAL_VIDEO_DURATION_SEC,
  RoyalVideoSpec,
  downloadOrShareRoyalVideo,
  isRoyalVideoRecordingSupported,
  preloadRoyalVideoImages,
  renderRoyalVideoFrame,
} from '../../core/social/royalWishVideoEngine';
import {
  MUSIC_CATEGORIES,
  MusicCategoryId,
  ROYAL_MUSIC_TRACKS,
  getRoyalMusicTrack,
  startLiveMusicPreview,
  stopLiveMusicPreview,
} from '../../core/social/royalMusicStudio';
import {
  PATRIKA_THEMES,
  PujaPatrikaInput,
  exportPujaPatrikaImage,
  exportPujaPatrikaPdf,
  renderPujaPatrikaDataUrl,
} from '../../core/social/royalPatrikaRenderer';
import { triggerNativeOrBrowserPrint } from '../../core/share/mobilePosterShare';
import { PlanSku } from '../../core/commerce/plans';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { RoyalPosterAccessGateModal } from './RoyalPosterAccessGateModal';
import { FamilyTithiSheetBuilder } from './FamilyTithiSheetBuilder';
import {
  Share2,
  Download,
  Sparkles,
  CalendarHeart,
  Flame,
  Lock,
  PlayCircle,
  PauseCircle,
  RotateCcw,
  CheckCircle2,
  Printer,
  Calendar as CalendarIcon,
  ImagePlus,
  Crown,
  Zap,
  Film,
  Image as ImageIcon,
  Volume2,
  VolumeX,
  BookOpen,
  Music,
  MapPin,
  X,
  Copy,
  Plus,
} from 'lucide-react';

export type VedicTithiToolKey = 'status' | 'tithi_calc' | 'puja_kit';
type StudioFormat = 'poster_png' | 'royal_video_916';

interface SavedPosterProfile {
  senderName: string;
  senderSubtitle: string;
  photoDataUrl: string;
}

const POSTER_PROFILE_KEY = 'divyajyoti_poster_profile_v1';

function loadPosterProfile(): SavedPosterProfile {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { senderName: '', senderSubtitle: '', photoDataUrl: '' };
    }
    const raw = window.localStorage.getItem(POSTER_PROFILE_KEY);
    if (!raw) return { senderName: '', senderSubtitle: '', photoDataUrl: '' };
    const p = JSON.parse(raw) as Partial<SavedPosterProfile>;
    return {
      senderName: typeof p.senderName === 'string' ? p.senderName : '',
      senderSubtitle: typeof p.senderSubtitle === 'string' ? p.senderSubtitle : '',
      photoDataUrl: typeof p.photoDataUrl === 'string' && p.photoDataUrl.length <= 180000 ? p.photoDataUrl : '',
    };
  } catch {
    return { senderName: '', senderSubtitle: '', photoDataUrl: '' };
  }
}

function savePosterProfile(profile: SavedPosterProfile) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(POSTER_PROFILE_KEY, JSON.stringify(profile));
    }
  } catch {
    /* ignore storage quota */
  }
}

function downscalePhotoOffline(file: File, maxDim = 280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_err'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('img_err'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(32, Math.round(img.width * scale));
        const h = Math.max(32, Math.round(img.height * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) return resolve(rawUrl.slice(0, 140000));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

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

  // Auto-Synced Daily Bhagavad Gita Shloka for selected calendar date!
  const dailyGita = useMemo(() => {
    const dt = new Date(
      selectedDayInfo.gregorianYear,
      selectedDayInfo.gregorianMonth,
      selectedDayInfo.dayOfMonth
    );
    const shloka = getDailyGitaShloka(dt);
    return {
      sanskrit: language === 'or' ? shloka.saOr : language === 'hi' ? shloka.saHi : shloka.saEn,
      meaning: language === 'or' ? shloka.meaningOr : language === 'hi' ? shloka.meaningHi : shloka.meaningEn,
      reference: formatGitaReference(shloka, language, formatNumber),
    };
  }, [selectedDayInfo.gregorianYear, selectedDayInfo.gregorianMonth, selectedDayInfo.dayOfMonth, language, formatNumber]);

  // 1. Royal All-Occasion Poster & 9:16 Luxury Video Studio State
  const [statusBusy, setStatusBusy] = useState<'none' | 'share' | 'download' | 'video_share' | 'video_download'>('none');
  const [videoExportPct, setVideoExportPct] = useState<number>(0);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [occasion, setOccasion] = useState<WishOccasionId>('panchang');
  const [studioFormat, setStudioFormat] = useState<StudioFormat>('poster_png');
  const [posterTheme, setPosterTheme] = useState<StatusPosterTheme>('palace_jharokha');
  const [posterProfile, setPosterProfile] = useState<SavedPosterProfile>(() => loadPosterProfile());

  // Personalized / Occasion-Specific Fields
  const [customGreetingTitle, setCustomGreetingTitle] = useState<string>('');
  const [customGreetingBlessing, setCustomGreetingBlessing] = useState<string>('');
  const [recipientName, setRecipientName] = useState<string>('');
  const [recipientPhotoDataUrl, setRecipientPhotoDataUrl] = useState<string>('');
  const [partnerOneName, setPartnerOneName] = useState<string>('');
  const [partnerOneParents, setPartnerOneParents] = useState<string>('');
  const [partnerTwoName, setPartnerTwoName] = useState<string>('');
  const [partnerTwoParents, setPartnerTwoParents] = useState<string>('');
  const [eventHashtag, setEventHashtag] = useState<string>('');
  const [weddingFunctions, setWeddingFunctions] = useState<string>('');
  const [dressCode, setDressCode] = useState<string>('');
  const [eventDateStr, setEventDateStr] = useState<string>(selectedDayInfo.dateStr);
  const [eventTimeStr, setEventTimeStr] = useState<string>('07:30 PM');
  const [eventVenue, setEventVenue] = useState<string>('');

  // 30 Copyright-Free Studio MP3s + Phone Song Upload State
  const [musicCategory, setMusicCategory] = useState<MusicCategoryId>('all');
  const [selectedTrackId, setSelectedTrackId] = useState<string>('wed_bollywood_groove');
  const [customAudioUrl, setCustomAudioUrl] = useState<string>('');
  const [customAudioName, setCustomAudioName] = useState<string>('');
  const [musicPreviewPlaying, setMusicPreviewPlaying] = useState<boolean>(false);

  // Live Preview & Video Playback State
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState<boolean>(true);
  const [videoMusicOn, setVideoMusicOn] = useState<boolean>(true);
  const [videoActLabel, setVideoActLabel] = useState<number>(1);
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoTimeRef = useRef<number>(0);
  const loadedImagesRef = useRef<LoadedRoyalImages>({ appLogo: null, recipientPhoto: null, senderPhoto: null });

  // Format-Aware Upfront 3-Option Smart Gate Modal + Rewarded Ad Modal
  const [gateModalOpen, setGateModalOpen] = useState(false);
  const [gateMode, setGateMode] = useState<'poster' | 'video'>('poster');
  const [posterAdModalOpen, setPosterAdModalOpen] = useState(false);
  const [hasPromptedPosterGate, setHasPromptedPosterGate] = useState(false);
  const [hasPromptedVideoGate, setHasPromptedVideoGate] = useState(false);
  const [posterBuyBusy, setPosterBuyBusy] = useState<string>('none');

  useEffect(() => {
    setEventDateStr(selectedDayInfo.dateStr);
  }, [selectedDayInfo.dateStr]);

  useEffect(() => {
    return () => {
      stopLiveMusicPreview();
    };
  }, []);

  const posterQuota = entitlementService.getPosterStudioQuota();
  const videoQuota = entitlementService.getVideoStudioQuota();
  const isVideoMode = studioFormat === 'royal_video_916';
  const activeQuota = isVideoMode ? videoQuota : posterQuota;
  const activeMeta = getWishOccasionMeta(occasion);
  const isCustomOrPremiumCreation =
    isVideoMode ||
    occasion !== 'panchang' ||
    Boolean(posterProfile.senderName.trim() || posterProfile.photoDataUrl || recipientPhotoDataUrl);
  const needsStudioUnlock = isCustomOrPremiumCreation && !activeQuota.canExport;

  // 2. Janmatithi & Pitru Shraddha Calculator state (1900–2150)
  const [tithiMode, setTithiMode] = useState<TithiOccasionMode>('janmatithi');
  const [sourceDateStr, setSourceDateStr] = useState<string>('1995-08-18');
  const [targetCalcYear, setTargetCalcYear] = useState<number>(currentYear);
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
        : `🪔 ${activeKit.title[language]} (${cityLabel}):\n${shoppingLines}\n\n✨ DivyaJyoti Vedic Panchang`;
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
        setPujaNotice(L('✓ ଶାହୀ ପୂଜା ପତ୍ରିକା A4 PDF ଡାଉନଲୋଡ଼ ହେଲା!', '✓ शाही पूजा पत्रिका A4 PDF डाउनलोड हुई!', '✓ Royal Puja Patrika A4 PDF saved!'));
      } else {
        const res = await exportPujaPatrikaImage(pujaPatrikaInput, mode === 'share' ? 'share' : 'download');
        setPujaNotice(
          res === 'shared'
            ? L('✓ ଶାହୀ ପୂଜା କାର୍ଡ WhatsApp ରେ ସେୟାର୍ ହେଲା!', '✓ शाही पूजा कार्ड WhatsApp पर शेयर हुआ!', '✓ Royal Puja Card shared!')
            : L('✓ ଶାହୀ ପୂଜା କାର୍ଡ (PNG) ଡାଉନଲୋଡ଼ ହେଲା!', '✓ शाही पूजा कार्ड (PNG) डाउनलोड हुआ!', '✓ Royal Puja Card (PNG) saved!')
        );
      }
    } finally {
      setPujaExportBusy('none');
    }
  };

  const promptGateFirstIfLocked = (targetMode: 'poster' | 'video') => {
    const q = targetMode === 'video' ? videoQuota : posterQuota;
    if (q.canExport) return;
    if (targetMode === 'video' && !hasPromptedVideoGate) {
      setHasPromptedVideoGate(true);
      setGateMode('video');
      setGateModalOpen(true);
    } else if (targetMode === 'poster' && !hasPromptedPosterGate) {
      setHasPromptedPosterGate(true);
      setGateMode('poster');
      setGateModalOpen(true);
    }
  };

  const handleSelectOccasion = (nextOcc: WishOccasionId) => {
    setOccasion(nextOcc);
    const m = getWishOccasionMeta(nextOcc);
    setPosterTheme(m.defaultTheme);
    setSelectedTrackId(m.defaultTrackId);
    if (musicPreviewPlaying && videoMusicOn) {
      startLiveMusicPreview(m.defaultTrackId, customAudioUrl || undefined);
    }
    setCustomGreetingTitle('');
    setCustomGreetingBlessing('');
    if (nextOcc === 'wedding_invite') {
      setStudioFormat('royal_video_916');
      promptGateFirstIfLocked('video');
    } else if (nextOcc !== 'panchang') {
      promptGateFirstIfLocked(isVideoMode ? 'video' : 'poster');
    }
  };

  const handleSelectFormat = (fmt: StudioFormat) => {
    setStudioFormat(fmt);
    if (fmt === 'royal_video_916') {
      videoTimeRef.current = 0;
      setVideoPlaying(true);
      promptGateFirstIfLocked('video');
    } else {
      stopLiveMusicPreview();
      setMusicPreviewPlaying(false);
    }
  };

  const handleToggleLiveMusicAudition = (trackIdOverride?: string) => {
    const id = trackIdOverride || selectedTrackId;
    if (trackIdOverride && trackIdOverride !== selectedTrackId) {
      setSelectedTrackId(trackIdOverride);
      if (startLiveMusicPreview(id, customAudioUrl || undefined)) {
        setVideoMusicOn(true);
        setMusicPreviewPlaying(true);
      }
      return;
    }
    if (musicPreviewPlaying) {
      stopLiveMusicPreview();
      setMusicPreviewPlaying(false);
    } else if (startLiveMusicPreview(id, customAudioUrl || undefined)) {
      setVideoMusicOn(true);
      setMusicPreviewPlaying(true);
    }
  };

  const handleCustomAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customAudioUrl) {
      try { URL.revokeObjectURL(customAudioUrl); } catch { /* ignore */ }
    }
    const objUrl = URL.createObjectURL(file);
    setCustomAudioUrl(objUrl);
    setCustomAudioName(file.name);
    setVideoMusicOn(true);
    if (startLiveMusicPreview(selectedTrackId, objUrl)) {
      setMusicPreviewPlaying(true);
    }
    e.target.value = '';
  };

  const clearCustomAudio = () => {
    if (customAudioUrl) {
      try { URL.revokeObjectURL(customAudioUrl); } catch { /* ignore */ }
    }
    setCustomAudioUrl('');
    setCustomAudioName('');
    if (musicPreviewPlaying) {
      startLiveMusicPreview(selectedTrackId);
    }
  };

  const updatePosterProfile = (patch: Partial<SavedPosterProfile>) => {
    setPosterProfile((prev) => {
      const next = { ...prev, ...patch };
      savePosterProfile(next);
      return next;
    });
  };

  const handleSenderPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await downscalePhotoOffline(file, 280);
      updatePosterProfile({ photoDataUrl: dataUrl });
      if (occasion === 'panchang') setOccasion('festival');
      promptGateFirstIfLocked(isVideoMode ? 'video' : 'poster');
    } catch {
      /* ignore invalid file */
    }
    e.target.value = '';
  };

  const handleRecipientPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await downscalePhotoOffline(file, 300);
      setRecipientPhotoDataUrl(dataUrl);
      promptGateFirstIfLocked(isVideoMode ? 'video' : 'poster');
    } catch {
      /* ignore invalid file */
    }
    e.target.value = '';
  };

  const tithiLocalized = tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey);
  const nakshatraLocalized = tNakshatra(selectedDayInfo.panjika.nakshatra.nameKey);

  const buildCardPayload = (forPreview = false) => ({
    dayInfo: selectedDayInfo,
    cityLabel,
    stateLabel,
    stateEn,
    language,
    tithiLabel: tithiLocalized,
    nakshatraLabel: nakshatraLocalized,
    tithiDuration:
      language === 'or'
        ? selectedDayInfo.tithiTiming?.durationStrOr
        : language === 'hi'
        ? selectedDayInfo.tithiTiming?.durationStrHi
        : selectedDayInfo.tithiTiming?.durationStrEn,
    nakshatraDuration:
      language === 'or'
        ? selectedDayInfo.nakshatraTiming?.durationStrOr
        : language === 'hi'
        ? selectedDayInfo.nakshatraTiming?.durationStrHi
        : selectedDayInfo.nakshatraTiming?.durationStrEn,
    shlokaSanskrit: dailyGita.sanskrit,
    shlokaMeaning: dailyGita.meaning,
    shlokaReference: dailyGita.reference,
    occasion,
    posterTheme,
    customGreetingTitle: customGreetingTitle.trim() || undefined,
    customGreetingBlessing: customGreetingBlessing.trim() || undefined,
    recipientName: recipientName.trim() || undefined,
    recipientPhotoDataUrl: recipientPhotoDataUrl || undefined,
    partnerOneName: partnerOneName.trim() || undefined,
    partnerOneParents: partnerOneParents.trim() || undefined,
    partnerTwoName: partnerTwoName.trim() || undefined,
    partnerTwoParents: partnerTwoParents.trim() || undefined,
    hashtag: eventHashtag.trim() || undefined,
    weddingFunctions: weddingFunctions.trim() || undefined,
    dressCode: dressCode.trim() || undefined,
    eventDateStr: eventDateStr || undefined,
    eventTimeStr: eventTimeStr.trim() || undefined,
    eventVenue: eventVenue.trim() || undefined,
    customSenderName: posterProfile.senderName.trim() || undefined,
    customSenderSubtitle: posterProfile.senderSubtitle.trim() || undefined,
    customSenderPhotoDataUrl: posterProfile.photoDataUrl || undefined,
    showPreviewWatermark: forPreview && needsStudioUnlock,
  });

  const buildVideoSpec = (forPreview = false): RoyalVideoSpec => ({
    dayInfo: selectedDayInfo,
    cityLabel,
    stateLabel,
    stateEn,
    language,
    occasion,
    theme: posterTheme,
    tithiLabel: tithiLocalized,
    nakshatraLabel: nakshatraLocalized,
    gitaSanskrit: dailyGita.sanskrit,
    gitaMeaning: dailyGita.meaning,
    gitaReference: dailyGita.reference,
    headline: customGreetingTitle.trim() || undefined,
    blessing: customGreetingBlessing.trim() || undefined,
    recipientName: recipientName.trim() || undefined,
    recipientPhotoDataUrl: recipientPhotoDataUrl || undefined,
    partnerOneName: partnerOneName.trim() || undefined,
    partnerOneParents: partnerOneParents.trim() || undefined,
    partnerTwoName: partnerTwoName.trim() || undefined,
    partnerTwoParents: partnerTwoParents.trim() || undefined,
    hashtag: eventHashtag.trim() || undefined,
    weddingFunctions: weddingFunctions.trim() || undefined,
    dressCode: dressCode.trim() || undefined,
    eventDateStr: eventDateStr || undefined,
    eventTimeStr: eventTimeStr.trim() || undefined,
    eventVenue: eventVenue.trim() || undefined,
    senderName: posterProfile.senderName.trim() || undefined,
    senderSubtitle: posterProfile.senderSubtitle.trim() || undefined,
    senderPhotoDataUrl: posterProfile.photoDataUrl || undefined,
    showPreviewWatermark: forPreview && needsStudioUnlock,
    includeMusic: videoMusicOn,
    musicTrackId: selectedTrackId,
    customAudioUrl: customAudioUrl || undefined,
  });

  // Debounced live static HD Poster thumbnail preview (keeps typing 144Hz smooth!)
  useEffect(() => {
    if (activeTool !== 'status' || studioFormat !== 'poster_png' || typeof document === 'undefined') return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void renderStatusCardPreviewDataUrl(buildCardPayload(true)).then((url) => {
        if (!cancelled) setPreviewDataUrl(url);
      });
    }, 160);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    activeTool,
    studioFormat,
    selectedDayInfo,
    cityLabel,
    stateLabel,
    stateEn,
    language,
    occasion,
    posterTheme,
    dailyGita.sanskrit,
    customGreetingTitle,
    customGreetingBlessing,
    recipientName,
    recipientPhotoDataUrl,
    partnerOneName,
    partnerOneParents,
    partnerTwoName,
    partnerTwoParents,
    eventHashtag,
    weddingFunctions,
    dressCode,
    eventDateStr,
    eventTimeStr,
    eventVenue,
    posterProfile.senderName,
    posterProfile.senderSubtitle,
    posterProfile.photoDataUrl,
    needsStudioUnlock,
  ]);

  // Live Interactive 9:16 Luxury Palace Video Preview Player (30fps canvas loop!)
  useEffect(() => {
    if (activeTool !== 'status' || studioFormat !== 'royal_video_916' || typeof document === 'undefined') return;
    let cancelled = false;
    let rafId = 0;
    let lastTs = performance.now();
    const spec = buildVideoSpec(true);

    void preloadRoyalVideoImages(spec).then((imgs) => {
      if (cancelled) return;
      loadedImagesRef.current = imgs;
      const canvas = videoCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const drawFrame = (now: number) => {
        if (cancelled) return;
        const dt = Math.min(0.1, (now - lastTs) / 1000);
        lastTs = now;
        if (videoPlaying) {
          videoTimeRef.current = (videoTimeRef.current + dt) % ROYAL_VIDEO_DURATION_SEC;
        }
        const t = videoTimeRef.current;
        const act = t < 2.8 ? 1 : t < 6.5 ? 2 : 3;
        setVideoActLabel((prev) => (prev === act ? prev : act));
        renderRoyalVideoFrame(ctx, canvas.width, canvas.height, t, spec, loadedImagesRef.current);
        rafId = requestAnimationFrame(drawFrame);
      };

      renderRoyalVideoFrame(ctx, canvas.width, canvas.height, videoTimeRef.current, spec, imgs);
      rafId = requestAnimationFrame(drawFrame);
    });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [
    activeTool,
    studioFormat,
    videoPlaying,
    selectedDayInfo,
    cityLabel,
    stateLabel,
    stateEn,
    language,
    occasion,
    posterTheme,
    dailyGita.sanskrit,
    customGreetingTitle,
    customGreetingBlessing,
    recipientName,
    recipientPhotoDataUrl,
    partnerOneName,
    partnerOneParents,
    partnerTwoName,
    partnerTwoParents,
    eventHashtag,
    weddingFunctions,
    dressCode,
    eventDateStr,
    eventTimeStr,
    eventVenue,
    posterProfile.senderName,
    posterProfile.senderSubtitle,
    posterProfile.photoDataUrl,
    needsStudioUnlock,
  ]);

  const getUnlockFeedbackMessage = (sku: PlanSku): string => {
    if (sku === 'poster_pack_10_rs2') {
      return L(
        '✓ ₹୨ ପ୍ୟାକ୍ ଅନଲକ୍ ହେଲା — ୧୦ଟି HD ପୋଷ୍ଟର କ୍ରେଡିଟ୍ ଯୋଗ ହେଲା!',
        '✓ ₹2 पैक अनलॉक हुआ — १० HD पोस्टर क्रेडिट जुड़ गए!',
        '✓ ₹2 Pack Unlocked — 10 HD Poster Credits added!'
      );
    }
    if (sku === 'festival_poster_annual') {
      return L(
        '✓ ₹୧୦୧/ବର୍ଷ ପୋଷ୍ଟର VIP ପାସ୍ ଅନଲକ୍ ହେଲା!',
        '✓ ₹101/वर्ष पोस्टर VIP पास अनलॉक हुआ!',
        '✓ ₹101/Year Unlimited HD Posters Pass unlocked!'
      );
    }
    if (sku === 'video_pack_10_rs5') {
      return L(
        '✓ ₹୫ ପ୍ୟାକ୍ ଅନଲକ୍ ହେଲା — ୧୦ଟି ଶାହୀ 9:16 ଭିଡିଓ କ୍ରେଡିଟ୍ ଯୋଗ ହେଲା!',
        '✓ ₹5 पैक अनलॉक हुआ — १० शाही 9:16 वीडियो क्रेडिट जुड़ गए!',
        '✓ ₹5 Pack Unlocked — 10 Luxury 9:16 Video Credits added!'
      );
    }
    return L(
      '✓ ₹୫୦୧/ବର୍ଷ ଅସୀମିତ 9:16 ଭିଡିଓ VIP ପାସ୍ ଅନଲକ୍ ହେଲା!',
      '✓ ₹501/वर्ष असीमित 9:16 वीडियो VIP पास अनलॉक हुआ!',
      '✓ ₹501/Year Unlimited Luxury 9:16 Video Pass unlocked!'
    );
  };

  const handleDirectPurchase = async (sku: PlanSku) => {
    setPosterBuyBusy(sku);
    setStatusFeedback('');
    try {
      const res = await entitlementService.purchasePlan(sku);
      if (res.success) {
        setStatusFeedback(getUnlockFeedbackMessage(sku));
      }
    } finally {
      setPosterBuyBusy('none');
    }
  };

  const ensurePosterUnlockedAndConsume = (): boolean => {
    if (!isCustomOrPremiumCreation) return true;
    const q = entitlementService.getPosterStudioQuota();
    if (!q.canExport || !entitlementService.consumePosterStudioCredit().ok) {
      setGateMode('poster');
      setGateModalOpen(true);
      return false;
    }
    return true;
  };

  const ensureVideoUnlockedAndConsume = (): boolean => {
    const q = entitlementService.getVideoStudioQuota();
    if (!q.canExport || !entitlementService.consumeVideoStudioCredit().ok) {
      setGateMode('video');
      setGateModalOpen(true);
      return false;
    }
    return true;
  };

  const handleShareStatusCard = async () => {
    if (!ensurePosterUnlockedAndConsume()) return;
    setStatusBusy('share');
    setStatusFeedback('');
    try {
      const res = await shareOrDownloadStatusCard(buildCardPayload(false));
      if (res === 'shared') {
        setStatusFeedback(L('✓ WhatsApp / ସୋସିଆଲ୍ କାର୍ଡ ସେୟାର୍ ହେଲା!', '✓ WhatsApp / स्टेटस कार्ड शेयर हो गया!', '✓ HD Status Card shared!'));
      } else if (res === 'downloaded') {
        setStatusFeedback(L('✓ HD PNG ପୋଷ୍ଟର ଡାଉନଲୋଡ଼ ହେଲା!', '✓ HD PNG पोस्टर डाउनलोड हो गया!', '✓ HD PNG Poster downloaded!'));
      }
    } finally {
      setStatusBusy('none');
    }
  };

  const handleDownloadStatusCardOnly = async () => {
    if (!ensurePosterUnlockedAndConsume()) return;
    setStatusBusy('download');
    setStatusFeedback('');
    try {
      const res = await downloadStatusCard(buildCardPayload(false));
      if (res === 'downloaded') {
        setStatusFeedback(L('✓ HD PNG ପୋଷ୍ଟର ଗ୍ୟାଲେରୀରେ ସେଭ୍ ହେଲା!', '✓ HD PNG पोस्टर गैलरी में सेव हो गया!', '✓ HD PNG Poster saved!'));
      }
    } finally {
      setStatusBusy('none');
    }
  };

  const handleExportRoyalVideo = async (action: 'share' | 'download') => {
    if (!ensureVideoUnlockedAndConsume()) return;
    stopLiveMusicPreview();
    setMusicPreviewPlaying(false);
    setStatusBusy(action === 'share' ? 'video_share' : 'video_download');
    setVideoExportPct(4);
    setStatusFeedback(
      L(
        '🎬 ଶାହୀ 9:16 ଭିଡିଓ ରେକର୍ଡ ହେଉଛି (୧୦ ସେକେଣ୍ଡ)... ଦୟାକରି ଅପେକ୍ଷା କରନ୍ତୁ।',
        '🎬 शाही 9:16 वीडियो बन रहा है (१० सेकंड)... कृपया प्रतीक्षा करें।',
        '🎬 Rendering Luxury 9:16 Royal Video (10s)... Please wait.'
      )
    );
    try {
      if (!isRoyalVideoRecordingSupported()) {
        // Clean automatic fallback to HD Poster PNG on legacy WebViews
        await (action === 'share' ? shareOrDownloadStatusCard(buildCardPayload(false)) : downloadStatusCard(buildCardPayload(false)));
        setStatusFeedback(
          L(
            '✓ ଏହି ବ୍ରାଉଜର୍‌ରେ HD ପୋଷ୍ଟର ସେଭ୍ ହେଲା (ଭିଡିଓ ପାଇଁ Chrome/APK ବ୍ୟବହାର କରନ୍ତୁ)।',
            '✓ इस ब्राउज़र में HD पोस्टर सेव हुआ (9:16 वीडियो हेतु Chrome/APK उपयोग करें)।',
            '✓ Saved crisp HD Poster (use Chrome / Android App for 9:16 video recording).'
          )
        );
        return;
      }
      const res = await downloadOrShareRoyalVideo(buildVideoSpec(false), action, (pct) => setVideoExportPct(pct));
      if (res === 'shared') {
        setStatusFeedback(L('✓ ଶାହୀ 9:16 ଭିଡିଓ WhatsApp ରେ ସେୟାର୍ ହେଲା!', '✓ शाही 9:16 वीडियो WhatsApp पर शेयर हो गया!', '✓ Luxury 9:16 Royal Video shared!'));
      } else if (res === 'downloaded') {
        setStatusFeedback(L('✓ ଶାହୀ 9:16 ଭିଡିଓ ଡାଉନଲୋଡ଼ ହେଲା!', '✓ शाही 9:16 वीडियो डाउनलोड हो गया!', '✓ Luxury 9:16 Royal Video downloaded!'));
      }
    } finally {
      setStatusBusy('none');
      setVideoExportPct(0);
    }
  };

  const todayFestLabel =
    selectedDayInfo.festivals.length > 0
      ? selectedDayInfo.festivals[0][language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']
      : '';

  return (
    <section
      id="vedic-tithi-tools-suite"
      data-testid="vedic-tithi-tools-suite"
      className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-cosmic-950/95 via-[#0b132b]/95 to-cosmic-950/95 p-4 sm:p-5 shadow-2xl space-y-4 print:hidden scroll-mt-32"
    >
      {/* Top Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <h3 className="text-sm sm:text-base font-black text-amber-200">
            {L(
              'ଦିବ୍ୟଜ୍ୟୋତି ଶାହୀ ଷ୍ଟୁଡିଓ (9:16 ଭିଡିଓ ଓ ପୋଷ୍ଟର • ଜନ୍ମତିଥି PDF • ପୂଜା କିଟ୍)',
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
            <span>{L('ଶାହୀ ପୋଷ୍ଟର ଓ 9:16 ଭିଡିଓ', 'शाही पोस्टर व 9:16 वीडियो', 'Royal Poster & 9:16 Video')}</span>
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

      {/* TOOL 1: ALL-OCCASION ROYAL WISHES, DAILY GITA & 9:16 LUXURY VIDEO STUDIO */}
      {activeTool === 'status' && (
        <div
          data-testid="photo-poster-studio"
          className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-black/35 border border-emerald-500/25 rounded-2xl p-3.5 sm:p-4 items-start"
        >
          {/* Left Studio Controls */}
          <div className="md:col-span-8 space-y-3 min-w-0">
            {/* Title + Live Credit / VIP Pass Status Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs sm:text-sm font-black text-emerald-300">
                  ✨ {L(
                    `${formatNumber(selectedDayInfo.dateStr)} — ଶାହୀ 9:16 ଭିଡିଓ, ବିବାହ, ଜନ୍ମଦିନ, ପର୍ବ ଓ ଗୀତା ପୋଷ୍ଟର ଷ୍ଟୁଡିଓ`,
                    `${formatNumber(selectedDayInfo.dateStr)} — शाही 9:16 वीडियो, विवाह, जन्मदिन, पर्व व गीता पोस्टर स्टूडियो`,
                    `${selectedDayInfo.dateStr} — Royal 9:16 Video, Wedding, Birthday, Wishes & Daily Gita Studio`
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-amber-200/90">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 font-bold">
                    <BookOpen className="w-3 h-3 text-amber-300" />
                    <span>
                      {L('ଦୈନିକ ଗୀତା ସିଙ୍କ୍:', 'दैनिक गीता सिंक:', 'Daily Gita Synced:')} {dailyGita.reference}
                    </span>
                  </span>
                </div>
              </div>

              {/* Live Credits / VIP Status Pill (Format-Aware: ₹2/₹101 Poster vs ₹5/₹501 Video) */}
              <button
                type="button"
                data-testid="poster-open-gate-btn"
                onClick={() => {
                  setGateMode(isVideoMode ? 'video' : 'poster');
                  setGateModalOpen(true);
                }}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-black flex items-center gap-1.5 border cursor-pointer shrink-0 ${
                  activeQuota.hasUnlimited
                    ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                    : activeQuota.creditsRemaining > 0
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-amber-500/15 border-amber-400/50 text-amber-200 hover:bg-amber-500/25'
                }`}
              >
                {activeQuota.hasUnlimited ? (
                  <>
                    <Crown className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {isVideoMode
                        ? L('ଭିଡିଓ VIP ୧-ବର୍ଷ ଅସୀମିତ', 'वीडियो VIP १-वर्ष असीमित', 'Video VIP 1-Yr Unlimited')
                        : L('ପୋଷ୍ଟର VIP ୧-ବର୍ଷ ଅସୀମିତ', 'पोस्टर VIP १-वर्ष असीमित', 'Poster VIP 1-Yr Unlimited')}
                    </span>
                  </>
                ) : activeQuota.creditsRemaining > 0 ? (
                  <>
                    <Zap className="w-3.5 h-3.5 text-cyan-300" />
                    <span>
                      {isVideoMode
                        ? L(
                            `${formatNumber(activeQuota.creditsRemaining)} ଭିଡିଓ କ୍ରେଡିଟ୍`,
                            `${formatNumber(activeQuota.creditsRemaining)} वीडियो क्रेडिट`,
                            `${activeQuota.creditsRemaining} Video Credits`
                          )
                        : L(
                            `${formatNumber(activeQuota.creditsRemaining)} ପୋଷ୍ଟର କ୍ରେଡିଟ୍`,
                            `${formatNumber(activeQuota.creditsRemaining)} पोस्टर क्रेडिट`,
                            `${activeQuota.creditsRemaining} Poster Credits`
                          )}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {isVideoMode
                        ? L('୧ ଆଡ୍ / ₹୫ (୧୦) / ₹୫୦୧', '१ एड / ₹5 (१०) / ₹501', '1 Ad / ₹5 (10) / ₹501')
                        : L('୧ ଆଡ୍ / ₹୨ (୧୦) / ₹୧୦୧', '१ एड / ₹2 (१०) / ₹101', '1 Ad / ₹2 (10) / ₹101')}
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* 10 All-Occasion Royal Wishes Selector (Swipeable single row on mobile!) */}
            <div
              data-testid="royal-occasion-strip"
              className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 mobile-touch-scroll-x"
            >
              {ROYAL_WISH_OCCASIONS.map((item) => {
                const active = occasion === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={
                      item.id === 'festival'
                        ? 'poster-mode-festival'
                        : item.id === 'panchang'
                        ? 'poster-mode-panchang'
                        : `poster-occasion-${item.id}`
                    }
                    onClick={() => handleSelectOccasion(item.id)}
                    className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-amber-200 font-black shadow'
                        : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-amber-400/50 hover:text-white'
                    }`}
                  >
                    <span>{item.emoji}</span>
                    <span>{item.label[language]}</span>
                  </button>
                );
              })}
            </div>

            {/* Format Toggle (HD Poster vs Luxury 9:16 Animated Video) + 4 Royal Themes */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-xl bg-slate-950 border border-slate-800 gap-1">
                <button
                  type="button"
                  data-testid="poster-format-png"
                  onClick={() => handleSelectFormat('poster_png')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    studioFormat === 'poster_png'
                      ? 'bg-emerald-400 text-slate-950 font-black'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{L('HD ପୋଷ୍ଟର (PNG)', 'HD पोस्टर (PNG)', 'HD Poster (PNG)')}</span>
                </button>
                <button
                  type="button"
                  data-testid="poster-format-video"
                  onClick={() => handleSelectFormat('royal_video_916')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    studioFormat === 'royal_video_916'
                      ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-black'
                      : 'text-amber-200 hover:text-white'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>{L('ଶାହୀ 9:16 ଭିଡିଓ (Reels)', 'शाही 9:16 वीडियो (Reels)', 'Royal 9:16 Video')}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  { id: 'blush_rose_royal', dot: 'bg-pink-300 border-rose-500', label: L('ଗୁଲାବୀ', 'गुलाबी महल', 'Rose Arch') },
                  { id: 'palace_jharokha', dot: 'bg-amber-100 border-amber-500', label: L('ରାଜମହଲ', 'राजमहल', 'Palace') },
                  { id: 'cosmic_gold', dot: 'bg-indigo-700 border-amber-400', label: L('ସ୍ୱର୍ଣ୍ଣ', 'स्वर्ण', 'Gold') },
                  { id: 'sindoor_royal', dot: 'bg-red-800 border-yellow-300', label: L('ସିନ୍ଦୂର', 'सिंदूर', 'Sindoor') },
                  { id: 'temple_emerald', dot: 'bg-emerald-800 border-amber-300', label: L('ମନ୍ଦିର', 'मंदिर', 'Emerald') },
                ] as { id: StatusPosterTheme; dot: string; label: string }[]).map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    data-testid={`poster-theme-${th.id}`}
                    onClick={() => setPosterTheme(th.id)}
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border flex items-center gap-1 cursor-pointer ${
                      posterTheme === th.id
                        ? 'bg-amber-500/20 border-amber-300 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full border ${th.dot}`} />
                    <span>{th.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Context-Smart Inputs by Occasion */}
            {activeMeta.needsCouple && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs p-2.5 rounded-xl bg-amber-950/20 border border-amber-400/25">
                <input
                  type="text"
                  data-testid="poster-partner1-input"
                  value={partnerOneName}
                  onChange={(e) => setPartnerOneName(e.target.value)}
                  placeholder={L('ବର / ପାର୍ଟନର୍ ୧ ନାମ (ଯଥା: ଶୁଭମ୍)', 'वर / पार्टनर १ नाम (जैसे: अथर्व)', 'Groom / Partner 1 Name (e.g. Atharv)')}
                  className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-white font-semibold"
                />
                <input
                  type="text"
                  data-testid="poster-partner2-input"
                  value={partnerTwoName}
                  onChange={(e) => setPartnerTwoName(e.target.value)}
                  placeholder={L('କନ୍ୟା / ପାର୍ଟନର୍ ୨ ନାମ (ଯଥା: ଅନନ୍ୟା)', 'वधू / पार्टनर २ नाम (जैसे: अनन्या)', 'Bride / Partner 2 Name (e.g. Anaya)')}
                  className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-white font-semibold"
                />
                {occasion === 'wedding_invite' && (
                  <>
                    <input
                      type="text"
                      value={partnerOneParents}
                      onChange={(e) => setPartnerOneParents(e.target.value)}
                      placeholder={L('ବରଙ୍କ ମାତା-ପିତା (ଇଚ୍ଛାଧୀନ)', 'वर के माता-पिता (वैकल्पिक)', 'Groom Parents (S/o ... optional)')}
                      className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-white"
                    />
                    <input
                      type="text"
                      value={partnerTwoParents}
                      onChange={(e) => setPartnerTwoParents(e.target.value)}
                      placeholder={L('କନ୍ୟାଙ୍କ ମାତା-ପିତା (ଇଚ୍ଛାଧୀନ)', 'वधू के माता-पिता (वैकल्पिक)', 'Bride Parents (D/o ... optional)')}
                      className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-white"
                    />
                    <input
                      type="text"
                      data-testid="poster-wedding-functions-input"
                      value={weddingFunctions}
                      onChange={(e) => setWeddingFunctions(e.target.value)}
                      placeholder={L('କାର୍ଯ୍ୟକ୍ରମ (ଯଥା: ହଳଦୀ • ମେହେନ୍ଦୀ • ବରଯାତ୍ରୀ • ରିସେପ୍ସନ୍)', 'समारोह (जैसे: हल्दी • मेहंदी • बारात • रिसेप्शन)', 'Events (Haldi • Mehendi • Baraat • Reception)')}
                      className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-white"
                    />
                    <input
                      type="text"
                      data-testid="poster-dresscode-input"
                      value={dressCode}
                      onChange={(e) => setDressCode(e.target.value)}
                      placeholder={L('ଡ୍ରେସ୍ କୋଡ୍ (ଯଥା: ପାରମ୍ପରିକ ନାଲି ଓ ସୁନେଲି)', 'ड्रेस कोड (जैसे: पारंपरिक लाल व सुनहरा)', 'Dress Code (e.g. Festive Red & Gold)')}
                      className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-white"
                    />
                  </>
                )}
                <input
                  type="text"
                  value={eventHashtag}
                  onChange={(e) => setEventHashtag(e.target.value)}
                  placeholder={L('ହ୍ୟାସ୍‌ଟ୍ୟାଗ୍ (ଯଥା: #ShubhVivah)', 'हैशटैग (जैसे: #TalesOfAthAya)', 'Hashtag (e.g. #TalesOfAthAya)')}
                  className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-white sm:col-span-2"
                />
              </div>
            )}

            {activeMeta.needsRecipient && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  data-testid="poster-recipient-input"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder={
                    occasion === 'birthday'
                      ? L('ଯାହାଙ୍କ ଜନ୍ମଦିନ ତାଙ୍କର ନାମ (ଯଥା: ରାହୁଲ୍)', 'जिनका जन्मदिन है उनका नाम लिखें', 'Birthday Person Name (e.g. Rahul)')
                      : occasion === 'shraddhanjali'
                      ? L('ଦିବଙ୍ଗତ ବ୍ୟକ୍ତିଙ୍କ ନାମ', 'दिवंगत पुण्यात्मा का नाम', 'Name of Departed Soul')
                      : L('ବ୍ୟକ୍ତି / ଶିଶୁଙ୍କ ନାମ', 'व्यक्ति / शिशु का नाम', 'Recipient / Child Name')
                  }
                  className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-white font-semibold"
                />
                <input
                  type="text"
                  value={customGreetingTitle}
                  onChange={(e) => setCustomGreetingTitle(e.target.value)}
                  placeholder={L('ଶୀର୍ଷକ ବଦଳାନ୍ତୁ (ଇଚ୍ଛାଧୀନ)', 'शीर्षक बदलें (वैकल्पिक)', 'Custom Headline (optional)')}
                  className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-white"
                />
              </div>
            )}

            {activeMeta.needsVenueTime && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <input
                    type="date"
                    value={eventDateStr}
                    onChange={(e) => e.target.value && setEventDateStr(e.target.value)}
                    className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-white font-bold"
                  />
                  <input
                    type="text"
                    value={eventTimeStr}
                    onChange={(e) => setEventTimeStr(e.target.value)}
                    placeholder={L('ଶୁଭ ମୁହୂର୍ତ୍ତ ସମୟ (07:30 PM)', 'शुभ समय (07:30 PM)', 'Muhurta Time (07:30 PM)')}
                    className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-white"
                  />
                  <input
                    type="text"
                    data-testid="poster-venue-input"
                    value={eventVenue}
                    onChange={(e) => setEventVenue(e.target.value)}
                    placeholder={L('ସ୍ଥାନ / ହୋଟେଲ୍ / ଠିକଣା', 'स्थल / होटल / पता', 'Venue / Palace / Address')}
                    className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-white"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <a
                    href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                      (customGreetingTitle || activeMeta.defaultHeadline[language]) + (partnerOneName ? ` (${partnerOneName} & ${partnerTwoName})` : '')
                    )}&dates=${eventDateStr.replace(/-/g, '')}/${eventDateStr.replace(/-/g, '')}&location=${encodeURIComponent(eventVenue || `${cityLabel}, ${stateLabel}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-emerald-500/40 text-emerald-200 font-bold hover:bg-emerald-950/50"
                  >
                    <CalendarIcon className="w-3 h-3" />
                    <span>{L('Google Calendar ରେ ସେଭ୍', 'Google Calendar में सेव करें', 'Add to Google Calendar')}</span>
                  </a>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(eventVenue || `${cityLabel}, ${stateLabel}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-cyan-500/40 text-cyan-200 font-bold hover:bg-cyan-950/50"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>{L('Google Maps ସ୍ଥାନ ଦେଖନ୍ତୁ', 'Google Maps लोकेशन खोलें', 'Open Venue in Google Maps')}</span>
                  </a>
                </div>
              </div>
            )}

            {/* Festival Quick Presets */}
            {occasion === 'festival' && (
              <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 mobile-touch-scroll-x">
                {todayFestLabel && (
                  <button
                    type="button"
                    onClick={() => setCustomGreetingTitle(todayFestLabel)}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-black border cursor-pointer ${
                      customGreetingTitle === todayFestLabel
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                    }`}
                  >
                    ⭐ {todayFestLabel}
                  </button>
                )}
                {FESTIVAL_QUICK_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setCustomGreetingTitle(p.label[language])}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                      customGreetingTitle === p.label[language]
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-amber-400/50'
                    }`}
                  >
                    ✨ {p.label[language]}
                  </button>
                ))}
              </div>
            )}

            {/* Sender Name, Mobile & Custom Blessing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <input
                type="text"
                data-testid="poster-sender-name-input"
                value={posterProfile.senderName}
                onChange={(e) => updatePosterProfile({ senderName: e.target.value })}
                placeholder={L('ଆପଣଙ୍କ ନାମ / ପରିବାର / ଦୋକାନ ନାମ', 'आपका नाम / परिवार / दुकान का नाम', 'Your Name / Family / Shop Name')}
                className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-white font-semibold"
              />
              <input
                type="text"
                data-testid="poster-sender-sub-input"
                value={posterProfile.senderSubtitle}
                onChange={(e) => updatePosterProfile({ senderSubtitle: e.target.value })}
                placeholder={L('ମୋବାଇଲ୍ ନଂ / ସହର / ଟ୍ୟାଗଲାଇନ୍', 'मोबाइल नं. / शहर / स्लोगन', 'Mobile No. / City / Tagline')}
                className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-white"
              />
            </div>

            {occasion !== 'panchang' && occasion !== 'gita_suvichar' && (
              <input
                type="text"
                value={customGreetingBlessing}
                onChange={(e) => setCustomGreetingBlessing(e.target.value)}
                placeholder={L('ନିଜର ବିଶେଷ ଶୁଭେଚ୍ଛା ବାର୍ତ୍ତା (ଇଚ୍ଛାଧୀନ)', 'अपना विशेष शुभकामना संदेश लिखें (वैकल्पिक)', 'Custom Blessing Message (optional)')}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-1.5 text-xs text-white"
              />
            )}

            {/* Photo Uploads (Recipient/Couple Photo + Sender Photo) */}
            <div className="flex flex-wrap items-center gap-2">
              {(activeMeta.needsRecipient || activeMeta.needsCouple) && (
                <>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/45 text-fuchsia-200 font-bold text-xs cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {recipientPhotoDataUrl
                        ? L('ବ୍ୟକ୍ତି/ଯୋଡ଼ି ଫଟୋ ବଦଳାନ୍ତୁ', 'व्यक्ति/कपल फ़ोटो बदलें', 'Change Featured Photo')
                        : activeMeta.needsCouple
                        ? L('ବର-କନ୍ୟା / ଯୋଡ଼ି ଫଟୋ', 'वर-वधू / कपल फ़ोटो लगाएँ', 'Add Couple Photo')
                        : L('ଜନ୍ମଦିନ / ବ୍ୟକ୍ତି ଫଟୋ', 'जन्मदिन / व्यक्ति फ़ोटो', 'Add Person Photo')}
                    </span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleRecipientPhotoUpload(e)} />
                  </label>
                  {recipientPhotoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setRecipientPhotoDataUrl('')}
                      className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-[11px] font-bold cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </>
              )}

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 font-bold text-xs cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {posterProfile.photoDataUrl
                    ? L('ନିଜ ଫଟୋ ବଦଳାନ୍ତୁ', 'अपनी फ़ोटो बदलें', 'Change Your Photo')
                    : L('ନିଜ ଫଟୋ / ଲୋଗୋ ଯୋଡ଼ନ୍ତୁ', 'अपनी फ़ोटो / लोगो लगाएँ', 'Add Your Photo / Logo')}
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleSenderPhotoUpload(e)} />
              </label>

              {posterProfile.photoDataUrl && (
                <button
                  type="button"
                  onClick={() => updatePosterProfile({ photoDataUrl: '' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-[11px] font-bold cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>{L('ଫଟୋ ହଟାନ୍ତୁ', 'फ़ोटो हटाएँ', 'Remove')}</span>
                </button>
              )}
            </div>

            {/* 30 Real Studio CC0 Tracks + Phone MP3 Upload (Always visible in 9:16 Video Mode!) */}
            {isVideoMode && (
              <div
                data-testid="royal-music-picker"
                className="rounded-xl border border-amber-400/35 bg-slate-950/75 p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-amber-200">
                    <Music className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      {L(
                        '୩୦ଟି ଅସଲି ଷ୍ଟୁଡିଓ CC0 ସଙ୍ଗୀତ କିମ୍ବା ଫୋନରୁ ନିଜ MP3 ଲଗାନ୍ତୁ',
                        '३० असली स्टूडियो-रिकॉर्डेड CC0 संगीत या फ़ोन से अपना MP3 लगाएँ',
                        '30 Studio-Recorded CC0 Tracks or Your Own Phone MP3'
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="music-preview-toggle-btn"
                    onClick={() => handleToggleLiveMusicAudition()}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer border ${
                      musicPreviewPlaying
                        ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                        : 'bg-amber-500/20 border-amber-400/50 text-amber-200 hover:bg-amber-500/30'
                    }`}
                  >
                    {musicPreviewPlaying ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>
                      {musicPreviewPlaying
                        ? L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Stop Audio')
                        : L('▶ ଏବେ ଶୁଣନ୍ତୁ', '▶ अभी सुनें', '▶ Listen Live')}
                    </span>
                  </button>
                </div>

                {/* Mood Category Tabs */}
                <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 mobile-touch-scroll-x">
                  {MUSIC_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      data-testid={`music-cat-${cat.id}`}
                      onClick={() => setMusicCategory(cat.id)}
                      className={`shrink-0 px-2 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer ${
                        musicCategory === cat.id
                          ? 'bg-emerald-400 text-slate-950 border-emerald-200 font-black'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {cat.emoji} {cat.label[language]}
                    </button>
                  ))}
                </div>

                {/* Dropdown selector across filtered tracks + Phone MP3 upload */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs">
                  <select
                    data-testid="royal-music-select"
                    value={selectedTrackId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      clearCustomAudio();
                      setSelectedTrackId(nextId);
                      setVideoMusicOn(true);
                      if (startLiveMusicPreview(nextId)) {
                        setMusicPreviewPlaying(true);
                      }
                    }}
                    className="flex-1 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-amber-100 font-bold cursor-pointer"
                  >
                    {(musicCategory === 'all'
                      ? ROYAL_MUSIC_TRACKS
                      : ROYAL_MUSIC_TRACKS.filter((t) => t.category === musicCategory)
                    ).map((tr, i) => (
                      <option key={tr.id} value={tr.id} className="bg-slate-950 text-white">
                        {formatNumber(i + 1)}. {tr.name[language]} — {tr.moodTag[language]}
                      </option>
                    ))}
                  </select>

                  <label className="px-3 py-2 rounded-xl border border-indigo-400/50 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-100 font-bold cursor-pointer flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap">
                    <Music className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                    <span>
                      {customAudioName
                        ? L('MP3 ବଦଳାନ୍ତୁ', 'MP3 बदलें', 'Change MP3')
                        : L('ଫୋନ୍ MP3 ଲଗାନ୍ତୁ', 'फ़ोन से अपना MP3', 'Phone MP3')}
                    </span>
                    <input
                      type="file"
                      data-testid="custom-audio-file-input"
                      accept="audio/*,.mp3,.m4a,.wav,.ogg"
                      onChange={handleCustomAudioUpload}
                      className="sr-only"
                    />
                  </label>

                  {customAudioName && (
                    <button
                      type="button"
                      data-testid="clear-custom-audio-btn"
                      onClick={() => clearCustomAudio()}
                      className="px-2.5 py-2 rounded-xl border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 font-bold cursor-pointer shrink-0"
                    >
                      ✕ {L('ହଟାନ୍ତୁ', 'हटाएँ', 'Clear')}
                    </button>
                  )}
                </div>

                <div className="text-[10px] text-emerald-300/90 font-semibold flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate max-w-full">
                    {customAudioName
                      ? `✓ ${L('ନିଜ ଫୋନ୍ ଗୀତ', 'फ़ोन का गाना', 'Phone MP3')}: ${customAudioName}`
                      : `✓ ${getRoyalMusicTrack(selectedTrackId).name[language]} • ${getRoyalMusicTrack(selectedTrackId).moodTag[language]}`}
                  </span>
                  <span className="shrink-0 text-amber-300/90">
                    {customAudioName
                      ? L('ବ୍ୟକ୍ତିଗତ ଅଡିଓ ମୋଡ୍', 'व्यक्तिगत ऑडियो', 'Personal Audio')
                      : L('୦% କପିରାଇଟ୍ (CC0 ଷ୍ଟୁଡିଓ)', '०% कॉपीराइट (CC0 स्टूडियो)', '100% Copyright-Safe (CC0)')}
                  </span>
                </div>
              </div>
            )}

            {/* Inline Smart 3-Option Monetization Strip when Locked (Format-Aware: ₹2/₹101 vs ₹5/₹501) */}
            {needsStudioUnlock && (
              <div
                data-testid="poster-unlock-strip"
                className="rounded-xl border border-amber-400/40 bg-amber-950/35 p-3 space-y-2"
              >
                <div className="text-[11px] text-amber-100 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>
                    {isVideoMode
                      ? L(
                          'ଶାହୀ 9:16 ଭିଡିଓ (ବିନା ୱାଟରମାର୍କ + ୩୦ ସଙ୍ଗୀତ) ପାଇଁ: ୧ ଆଡ୍ (ମାଗଣା) • ₹୫ (୧୦ ଭିଡିଓ) • ₹୫୦୧/ବର୍ଷ (ଅସୀମିତ)',
                          'शाही 9:16 वीडियो (बिना वॉटरमार्क + ३० संगीत) हेतु: १ विज्ञापन (मुफ़्त) • ₹5 (१० वीडियो) • ₹501/वर्ष (असीमित)',
                          'Unlock Luxury 9:16 Videos (30 Tracks, No Watermark): 1 Ad (Free) • ₹5 (10 Videos) • ₹501/yr (Unlimited)'
                        )
                      : L(
                          'ବିନା ୱାଟରମାର୍କ HD ପୋଷ୍ଟର ପାଇଁ ବାଛନ୍ତୁ: ୧ ଆଡ୍ (ମାଗଣା) • ₹୨ (୧୦ ପୋଷ୍ଟର) • ₹୧୦୧/ବର୍ଷ (ଅସୀମିତ)',
                          'बिना वॉटरमार्क HD पोस्टर हेतु चुनें: १ विज्ञापन (मुफ़्त) • ₹2 (१० पोस्टर) • ₹101/वर्ष (असीमित)',
                          'Unlock watermark-free HD Posters: 1 Short Ad (Free) • ₹2 (10 Posters) • ₹101/yr (Unlimited)'
                        )}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="poster-ad-unlock-btn"
                    onClick={() => {
                      setGateMode(isVideoMode ? 'video' : 'poster');
                      setPosterAdModalOpen(true);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{L('୧ ଆଡ୍ = ମାଗଣା', '१ विज्ञापन = मुफ़्त', '1 Ad = Free')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid={isVideoMode ? 'poster-buy-5-btn' : 'poster-buy-2-btn'}
                    disabled={posterBuyBusy !== 'none'}
                    onClick={() => void handleDirectPurchase(isVideoMode ? 'video_pack_10_rs5' : 'poster_pack_10_rs2')}
                    className="px-2.5 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {posterBuyBusy === 'video_pack_10_rs5' || posterBuyBusy === 'poster_pack_10_rs2'
                        ? '...'
                        : isVideoMode
                        ? L('₹୫ = ୧୦ ଭିଡିଓ', '₹5 = १० वीडियो', '₹5 = 10 Videos')
                        : L('₹୨ = ୧୦ ପୋଷ୍ଟର', '₹2 = १० पोस्टर', '₹2 = 10 Posters')}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid={isVideoMode ? 'poster-buy-501-btn' : 'poster-buy-101-btn'}
                    disabled={posterBuyBusy !== 'none'}
                    onClick={() => void handleDirectPurchase(isVideoMode ? 'royal_video_annual_501' : 'festival_poster_annual')}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Crown className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {posterBuyBusy === 'royal_video_annual_501' || posterBuyBusy === 'festival_poster_annual'
                        ? '...'
                        : isVideoMode
                        ? L('₹୫୦୧/ବର୍ଷ ଅସୀମିତ', '₹501/वर्ष असीमित', '₹501/yr Unlimited')
                        : L('₹୧୦୧/ବର୍ଷ ଅସୀମିତ', '₹101/वर्ष असीमित', '₹101/yr Unlimited')}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Video Recording Progress Bar */}
            {videoExportPct > 0 && (
              <div className="space-y-1">
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400 transition-all duration-150"
                    style={{ width: `${videoExportPct}%` }}
                  />
                </div>
                <div className="text-[10.5px] font-bold text-amber-300">
                  🎬 {L(`ଭିଡିଓ ପ୍ରସ୍ତୁତ ହେଉଛି: ${formatNumber(videoExportPct)}%`, `वीडियो बन रहा है: ${formatNumber(videoExportPct)}%`, `Rendering 9:16 Video: ${videoExportPct}%`)}
                </div>
              </div>
            )}

            {statusFeedback && <div className="text-xs font-bold text-amber-300">{statusFeedback}</div>}

            {/* Primary Export Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {studioFormat === 'royal_video_916' ? (
                <>
                  <button
                    type="button"
                    data-testid="royal-video-share-btn"
                    disabled={statusBusy !== 'none'}
                    onClick={() => void handleExportRoyalVideo('share')}
                    className="flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-105 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>
                      {statusBusy === 'video_share'
                        ? L('ଭିଡିଓ ବନୁଛି...', 'वीडियो बन रहा है...', 'Recording Video...')
                        : L('9:16 ଭିଡିଓ WhatsApp ସେୟାର୍', '9:16 वीडियो WhatsApp शेयर', 'Share 9:16 Royal Video')}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="royal-video-download-btn"
                    disabled={statusBusy !== 'none'}
                    onClick={() => void handleExportRoyalVideo('download')}
                    className="flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-400/50 text-emerald-200 font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>
                      {statusBusy === 'video_download'
                        ? L('ସେଭ୍ ହେଉଛି...', 'सेव हो रहा...', 'Saving Video...')
                        : L('9:16 ଭିଡିଓ ଡାଉନଲୋଡ଼', '9:16 वीडियो डाउनलोड', 'Download 9:16 Video')}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    data-testid="status-card-share-btn"
                    disabled={statusBusy !== 'none'}
                    onClick={() => void handleShareStatusCard()}
                    className="flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>
                      {statusBusy === 'share'
                        ? L('ପ୍ରସ୍ତୁତ ହେଉଛି...', 'बन रहा है...', 'Sharing...')
                        : L('WhatsApp ସେୟାର୍', 'WhatsApp शेयर', 'WhatsApp Share')}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="status-card-download-btn"
                    disabled={statusBusy !== 'none'}
                    onClick={() => void handleDownloadStatusCardOnly()}
                    className="flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>
                      {statusBusy === 'download'
                        ? L('ସେଭ୍ ହେଉଛି...', 'सेव हो रहा...', 'Saving...')
                        : L('HD PNG ଡାଉନଲୋଡ଼', 'HD PNG डाउनलोड', 'Download HD PNG')}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right Live Protected Preview Stage (Static 4:5 HD Poster OR Interactive 9:16 Palace Video Player!) */}
          <div className="md:col-span-4 flex flex-col items-center justify-center dj-no-capture space-y-2">
            {studioFormat === 'royal_video_916' ? (
              <>
                <div className="w-full max-w-[232px] aspect-[9/16] rounded-2xl overflow-hidden border-2 border-amber-400/60 bg-[#2d140c] shadow-2xl relative">
                  <canvas
                    ref={videoCanvasRef}
                    width={720}
                    height={1280}
                    data-testid="royal-video-preview-canvas"
                    className="w-full h-full block select-none pointer-events-none"
                  />
                  {/* Live Scene Indicator Pill */}
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 border border-amber-400/40 text-[9.5px] font-black text-amber-200">
                    {videoActLabel === 1
                      ? L('ଦୃଶ୍ୟ ୧/୩ • ଲଫାଫା', 'दृश्य १/३ • शाही लिफ़ाफ़ा', 'Act 1/3 • Envelope')
                      : videoActLabel === 2
                      ? L('ଦୃଶ୍ୟ ୨/୩ • ରାଜମହଲ', 'दृश्य २/३ • राजमहल', 'Act 2/3 • Spotlight')
                      : L('ଦୃଶ୍ୟ ୩/୩ • ତାରିଖ ଓ ସ୍ଥାନ', 'दृश्य ३/३ • तिथि व स्थल', 'Act 3/3 • Date & Venue')}
                  </div>
                </div>

                {/* Live Interactive Video Controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVideoPlaying((p) => !p)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-400/40 text-amber-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {videoPlaying ? <PauseCircle className="w-3.5 h-3.5" /> : <PlayCircle className="w-3.5 h-3.5" />}
                    <span>{videoPlaying ? L('ବିରାମ', 'रोकें', 'Pause') : L('ଚଲାନ୍ତୁ', 'चलाएँ', 'Play')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      videoTimeRef.current = 0;
                      setVideoPlaying(true);
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                    title="Replay from Envelope"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    data-testid="video-live-music-btn"
                    onClick={() => {
                      const nextOn = !videoMusicOn;
                      setVideoMusicOn(nextOn);
                      if (nextOn) {
                        if (startLiveMusicPreview(selectedTrackId, customAudioUrl || undefined)) {
                          setMusicPreviewPlaying(true);
                        }
                      } else {
                        stopLiveMusicPreview();
                        setMusicPreviewPlaying(false);
                      }
                    }}
                    className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold flex items-center gap-1 cursor-pointer ${
                      videoMusicOn
                        ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {videoMusicOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    <span>
                      {musicPreviewPlaying
                        ? L('ବାଜୁଛି ♪', 'बज रहा है ♪', 'Playing ♪')
                        : L('ସଙ୍ଗୀତ', 'संगीत', 'Music')}
                    </span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w-full max-w-[236px] aspect-[4/5] rounded-2xl overflow-hidden border-2 border-amber-400/50 bg-[#050738] shadow-xl flex items-center justify-center relative">
                  {previewDataUrl ? (
                    <img
                      src={previewDataUrl}
                      alt="HD Poster Preview"
                      draggable={false}
                      className="w-full h-full object-cover select-none pointer-events-none"
                    />
                  ) : (
                    <div className="text-[11px] text-amber-200/80 font-bold text-center px-3">
                      ✨ {L('HD ପ୍ରିଭ୍ୟୁ ପ୍ରସ୍ତୁତ ହେଉଛି...', 'HD प्रीव्यू बन रहा है...', 'Rendering HD Preview...')}
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 font-semibold text-center">
                  🔒 {L('ଅଫିସିଆଲ୍ ଲୋଗୋ + ଦୈନିକ ଗୀତା HD ପ୍ରିଭ୍ୟୁ (1080×1350)', 'ऑफ़िशियल लोगो + दैनिक गीता HD प्रीव्यू (1080×1350)', 'Official Logo + Daily Gita HD Preview (1080×1350)')}
                </span>
              </>
            )}
          </div>
        </div>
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
              🎂 {L('ବୈଦିକ ଜନ୍ମତିଥି (Tithi Birthday)', 'वैदिक जन्मतिथि (तिथि जन्मदिन)', 'Vedic Janmatithi Birthday')}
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
                  <span>{L('ଶାହୀ ପରିବାର କାର୍ଡରେ ଯୋଡ଼ନ୍ତୁ', 'शाही परिवार कार्ड में जोड़ें', 'Add to Royal Family Card')}</span>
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
                      {L('ଶାହୀ ପୂଜା ପତ୍ରିକା • ଦିବ୍ୟଜ୍ୟୋତି', 'शाही पूजा पत्रिका • दिव्यज्योति', 'Royal Puja Patrika • DivyaJyoti')}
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
                      '୧ ଆଡ୍ = ଶାହୀ ପୂଜା କାର୍ଡ ଓ PDF (୨୪ ଘଣ୍ଟା ମାଗଣା)',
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
                    onClick={() =>
                      triggerNativeOrBrowserPrint(`DivyaJyoti_Puja_${activeKit.id}`, () => window.print())
                    }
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

      {/* Format-Aware Upfront 3-Option Gate Modal (Poster: 1 Ad / ₹2 / ₹101 vs Video: 1 Ad / ₹5 / ₹501) */}
      <RoyalPosterAccessGateModal
        open={gateModalOpen}
        mode={gateMode}
        onClose={() => setGateModalOpen(false)}
        onChooseWatchAd={(m) => {
          setGateMode(m);
          setPosterAdModalOpen(true);
        }}
        onUnlockedViaPurchase={(sku) => {
          setStatusFeedback(getUnlockFeedbackMessage(sku));
        }}
      />

      {/* 1 Short Ad = +1 Free Creation Credit Modal (Separate Poster vs Video Rewards) */}
      <RewardedAdModal
        open={posterAdModalOpen}
        passKey={gateMode === 'video' ? 'video_single_ad_reward' : 'poster_single_ad_reward'}
        rewardTitle={
          gateMode === 'video'
            ? L(
                '୧ଟି ଶାହୀ 9:16 ଭିଡିଓ (୩୦ ସଙ୍ଗୀତ) ମାଗଣା ଅନଲକ୍',
                '१ शाही 9:16 वीडियो (३० संगीत) मुफ़्त अनलॉक',
                '1 Free Watermark-Free 9:16 Royal Video'
              )
            : L(
                '୧ଟି HD ପୋଷ୍ଟର ମାଗଣା ଅନଲକ୍',
                '१ HD पोस्टर मुफ़्त अनलॉक',
                '1 Free Watermark-Free HD Poster'
              )
        }
        onClose={() => setPosterAdModalOpen(false)}
        onUnlocked={() => {
          if (gateMode === 'video') {
            entitlementService.grantVideoStudioAdCredit(1);
          } else {
            entitlementService.grantPosterStudioAdCredit(1);
          }
          setPosterAdModalOpen(false);
          setStatusFeedback(
            L(
              '✓ +୧ ମାଗଣା କ୍ରେଡିଟ୍ ଅନଲକ୍ ହେଲା! ଏବେ ବିନା ୱାଟରମାର୍କରେ ସେୟାର୍ ବା ଡାଉନଲୋଡ଼ କରନ୍ତୁ।',
              '✓ +१ मुफ़्त क्रेडिट अनलॉक हो गया! अब बिना वॉटरमार्क शेयर या डाउनलोड करें।',
              '✓ +1 Free Credit unlocked! Tap Share or Download now.'
            )
          );
        }}
      />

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
