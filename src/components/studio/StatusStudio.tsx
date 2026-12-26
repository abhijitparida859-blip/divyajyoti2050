// ============================================================================
//  STATUS STUDIO — phone-first photo + video greeting maker (Dec 2026 redesign)
//  • Today's Panchang poster on a free design is always free.
//  • Everything else (other occasions, your name/photo, premium designs, videos) is
//    shared after an unlock: 1 ad = 1 creation, Shubh Pack, Status VIP, or PRO.
//  • Prices and counts are read from plans.ts; every word is trilingual (or / hi / en).
//  • Same canvas renderers as before (statusCardRenderer + royalWishVideoEngine).
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronRight,
  Crown,
  Download,
  Film,
  Image as ImageIcon,
  ImagePlus,
  LayoutGrid,
  Lock,
  MapPin,
  Maximize2,
  Mountain,
  Music,
  Palette,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Scaling,
  Share2,
  Sparkles,
  UserPen,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import { entitlementService } from '../../core/commerce/entitlementService';
import {
  STATUS_PACK_POSTER_CREDITS,
  STATUS_PACK_VIDEO_CREDITS,
  vipTermOf,
  formatPlanPrice,
  getPlanBySku,
  type PlanSku,
} from '../../core/commerce/plans';
import { calculateOdiaCalendarDay, type DynamicOdiaDayInfo } from '../../core/panjika/odia_calendar_engine';
import { civilDate, getIstCivilDateParts } from '../../core/astronomy/istTime';
import { formatGitaReference, getDailyGitaShloka } from '../../core/panjika/daily_gita_shlokas';
import { formatShortDateI18n } from '../../core/perf/useFrameThrottle';
import { loopWhileSeen } from '../../core/perf/frameLoop';
import {
  ROYAL_WISH_OCCASIONS,
  type StatusPosterTheme,
  type TrilingualString,
  type WishOccasionId,
  getWishOccasionMeta,
} from '../../core/social/royalWishCatalog';
import {
  DAILY_GREETING_PRESETS,
  PHOTO_SCENIC_FRAMES,
  VIDEO_SCENIC_FRAMES,
  getDailyGreetingPreset,
  isPremiumScenicFrame,
  resolveAutoGreetingMode,
  type DailyGreetingId,
  type ScenicCategoryFilter,
} from '../../core/social/scenicFramesCatalog';
import {
  downloadStatusCard,
  renderStatusCardPreviewDataUrl,
  renderStatusCardThumb,
  shareOrDownloadStatusCard,
  type StatusCardInput,
  type PosterShape,
} from '../../core/social/statusCardRenderer';
import {
  ROYAL_VIDEO_DURATION_SEC,
  downloadOrShareRoyalVideo,
  isRoyalVideoRecordingSupported,
  preloadRoyalVideoImages,
  renderRoyalVideoFrame,
  type LoadedRoyalImages,
  type RoyalVideoSpec,
} from '../../core/social/royalWishVideoEngine';
import {
  MUSIC_CATEGORIES,
  STUDIO_MUSIC_TRACKS,
  getRoyalMusicTrack,
  isOriginalMusicTrackId,
  musicCreditLine,
  prepareOriginalMusicTrack,
  subscribeOriginalMusicPreparing,
  startLiveMusicPreview,
  stopLiveMusicPreview,
  type MusicCategoryId,
} from '../../core/social/royalMusicStudio';
import { POSTER_LAYOUTS, isPremiumPosterLayout, type PosterLayoutId } from '../../core/social/posterLayouts';
import { VIDEO_STYLES, defaultVideoStyleFor, type VideoStyleId } from '../../core/social/videoStyles';
import { coupleNameHint, festivalGreetingTitle } from '../../core/social/posterContent';
import { festivalScene, frameOfScene, greetingScene, isQuietCard, layoutFits, videoStyleFits } from '../../core/social/studioScenes';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { scanUpcomingFestivals, type UpcomingFestivalCard } from '../home/UpcomingFestivals';
import { StatusStudioUnlockSheet, type StatusUnlockReason } from './StatusStudioUnlockSheet';
import { ScenicThumb } from './ScenicThumb';
import { FestivalPickerSheet, type FestivalPick } from './FestivalPickerSheet';
import { OccasionEmblem, type EmblemKind } from './OccasionEmblem';
import { BigView, Labelled, NamedPerson, ReadyRow, VideoStyleStrip, type ReadyCard } from './StudioParts';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { setStudioBack } from '../../core/ui/studioBack';
import { bigStore } from '../../core/storage/bigStore';

export type StudioFormat = 'poster_png' | 'royal_video_916';

interface SavedPosterProfile {
  senderName: string;
  senderSubtitle: string;
  photoDataUrl: string;
}

const POSTER_PROFILE_KEY = 'divyajyoti_poster_profile_v1';
const POSTER_SHAPE_KEY = 'divyajyoti_poster_shape_v1';

/** Odia and Hindi digits as plain ones. */
const digitsOf = (s: string) => s.replace(/[\u0966-\u096f]/g, (d) => String(d.charCodeAt(0) - 0x0966)).replace(/[\u0b66-\u0b6f]/g, (d) => String(d.charCodeAt(0) - 0x0b66));
/** A line without its phone number. */
const withoutNumber = (s: string) => digitsOf(s).replace(/\+?(?:\d[\s-]*){8,}/g, '').trim();

function loadPosterProfile(): SavedPosterProfile {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { senderName: '', senderSubtitle: '', photoDataUrl: '' };
    }
    const raw = bigStore.getItem(POSTER_PROFILE_KEY);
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
      bigStore.setItem(POSTER_PROFILE_KEY, JSON.stringify(profile));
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
        if (!ctx) return reject(new Error('no_canvas'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function parseIsoDate(iso: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) } : null;
}

const isWideScreen = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(min-width: 768px)').matches);

function isTodayInIndia(d: DynamicOdiaDayInfo): boolean {
  const now = getIstCivilDateParts(new Date());
  return d.gregorianYear === now.year && d.gregorianMonth === now.month && d.dayOfMonth === now.day;
}

/** Colours of a greeting of the day; the same on the ready card and in the studio. */
const GREETING_THEME: StatusPosterTheme = 'palace_jharokha';
/** Each time of the day has its own tune: flute at dawn, lamps in the evening, a slow one at night. */
const GREETING_TRACK: Record<DailyGreetingId, string> = {
  morning: 'dj_orig_prabhat_bansuri',
  afternoon: 'dj_orig_prabhat_bansuri',
  evening: 'dj_orig_deep_aarti',
  night: 'dj_orig_shiv_dhyan',
};
/** A day kept without joy: slow and calm. "Smaran" stays the tune of a remembrance card. */
const QUIET_DAY_TRACK = 'dj_orig_shiv_dhyan';

const THEME_SWATCHES: readonly {
  id: StatusPosterTheme;
  photoId: string;
  videoId: string;
  dot: string;
  label: { or: string; hi: string; en: string };
}[] = [
  { id: 'blush_rose_royal', photoId: 'photo_04_rose_jharokha', videoId: 'video_04_rose_jharokha', dot: 'linear-gradient(135deg,#f9a8d4,#be185d)', label: { or: 'ଗୋଲାପୀ', hi: 'गुलाबी', en: 'Rose' } },
  { id: 'palace_jharokha', photoId: 'photo_01_puri_sunrise', videoId: 'video_01_puri_sunrise', dot: 'linear-gradient(135deg,#fef3c7,#d97706)', label: { or: 'ରାଜମହଲ', hi: 'राजमहल', en: 'Palace' } },
  { id: 'cosmic_gold', photoId: 'photo_18_cosmic_nakshatra', videoId: 'video_18_cosmic_nakshatra', dot: 'linear-gradient(135deg,#312e81,#f59e0b)', label: { or: 'ସ୍ୱର୍ଣ୍ଣ', hi: 'स्वर्ण', en: 'Gold' } },
  { id: 'sindoor_royal', photoId: 'photo_20_kalash_aarti', videoId: 'video_20_kalash_aarti', dot: 'linear-gradient(135deg,#7f1d1d,#fde047)', label: { or: 'ସିନ୍ଦୂର', hi: 'सिंदूर', en: 'Sindoor' } },
  { id: 'temple_emerald', photoId: 'photo_05_peacock_garden', videoId: 'video_05_peacock_garden', dot: 'linear-gradient(135deg,#065f46,#fcd34d)', label: { or: 'ମନ୍ଦିର', hi: 'मंदिर', en: 'Emerald' } },
];

/** Two steps (owner, 26 Dec 2026): pick the occasion → the card is there, change it and send it on the same page. */
export type StudioStep = 1 | 2;

/** What can be changed on the card; each opens under it, one at a time. */
export type StudioPanel = 'names' | 'design' | 'scene' | 'size' | 'music';

/** The picture each occasion tile shows; picking the tile gives the poster and video the same scene. */
const OCCASION_SCENE: Partial<Record<WishOccasionId, string>> = {
  gita_suvichar: '13_tulsi_chaura',
  birthday: '03_marigold_arch',
  anniversary: '17_moonlit_jasmine',
  festival: '20_kalash_aarti',
  griha_pravesh: '08_hibiscus_temple',
  sanskar_invite: '11_parijat_blossom',
  congrats: '07_sunflower_meadow',
  shraddhanjali: '19_marble_reflection',
};

/** Short names for the picture tiles of the special occasions. */
const TILE_NAME: Partial<Record<WishOccasionId, TrilingualString>> = {
  birthday: { or: 'ଜନ୍ମଦିନ', hi: 'जन्मदिन', en: 'Birthday' },
  anniversary: { or: 'ବିବାହ ବାର୍ଷିକୀ', hi: 'शादी की सालगिरह', en: 'Anniversary' },
  griha_pravesh: { or: 'ଗୃହପ୍ରବେଶ', hi: 'गृह प्रवेश', en: 'Housewarming' },
  sanskar_invite: { or: 'ନାମକରଣ / ବ୍ରତଘର', hi: 'नामकरण / मुंडन', en: 'Naming / Sanskar' },
  congrats: { or: 'ଅଭିନନ୍ଦନ', hi: 'बधाई', en: 'Congratulations' },
  shraddhanjali: { or: 'ଶ୍ରଦ୍ଧାଞ୍ଜଳି', hi: 'श्रद्धांजलि', en: 'Remembrance' },
};
/** Longest name of a person on a card (letters). */
const NAME_MAX = 40;

export interface StatusStudioProps {
  selectedDayInfo: DynamicOdiaDayInfo;
  cityLabel: string;
  stateLabel: string;
  stateEn: string;
  editionId: string;
  lat: number;
  lon: number;
  initialOccasion?: WishOccasionId;
  initialFormat?: StudioFormat;
  gitaOverride?: { sanskrit: string; meaning: string; reference: string };
  /** Photo design chosen at the start. */
  initialLayout?: PosterLayoutId;
  /** Readable date for the caption under the preview (falls back to the selected day). */
  formattedDateLabel?: string;
  /** 'sheet' inside a modal (action bar sticks to the sheet bottom), 'page' on a page (sits above the bottom nav). */
  host?: 'sheet' | 'page';
}

export const StatusStudio: React.FC<StatusStudioProps> = ({
  selectedDayInfo,
  cityLabel,
  stateLabel,
  stateEn,
  editionId,
  lat,
  lon,
  initialOccasion,
  initialFormat,
  gitaOverride,
  initialLayout,
  formattedDateLabel,
  host = 'page',
}) => {
  const { language, formatNumber, tTithiFromKey, tNakshatra } = useI18n();
  const commerce = useCommerce();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const priceForSku = (sku: PlanSku) => {
    const plan = getPlanBySku(sku);
    return plan ? formatNumber(formatPlanPrice(plan)) : '';
  };

  // ── Daily Gita verse for the selected date (or the verse shown on the hero) ──
  const dailyGita = useMemo(() => {
    if (gitaOverride) return gitaOverride;
    const shloka = getDailyGitaShloka(selectedDayInfo.dateStr);
    return {
      sanskrit: language === 'or' ? shloka.saOr : language === 'hi' ? shloka.saHi : shloka.saEn,
      meaning: language === 'or' ? shloka.meaningOr : language === 'hi' ? shloka.meaningHi : shloka.meaningEn,
      reference: formatGitaReference(shloka, language, formatNumber),
    };
  }, [gitaOverride, selectedDayInfo.dateStr, language, formatNumber]);

  // ── Studio state ──
  const [statusBusy, setStatusBusy] = useState<'none' | 'share' | 'download' | 'video_share' | 'video_download'>('none');
  const [videoExportPct, setVideoExportPct] = useState(0);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [occasion, setOccasion] = useState<WishOccasionId>(initialOccasion || 'panchang');
  const [studioFormat, setStudioFormat] = useState<StudioFormat>(initialFormat || 'poster_png');
  const [posterTheme, setPosterTheme] = useState<StatusPosterTheme>('palace_jharokha');
  const [dailyGreeting, setDailyGreeting] = useState<DailyGreetingId>(() => resolveAutoGreetingMode());
  /** True when the user asked for a greeting of the day (Good morning…), not for the Gita verse. */
  const [greetingPicked, setGreetingPicked] = useState(false);
  const posterGreeting = occasion === 'panchang' || greetingPicked ? dailyGreeting : undefined;
  const [scenicPhotoFrameId, setScenicPhotoFrameId] = useState(() => frameOfScene(greetingScene(resolveAutoGreetingMode(), stateEn)).id);
  const [scenicVideoFrameId, setScenicVideoFrameId] = useState(() =>
    frameOfScene(greetingScene(resolveAutoGreetingMode(), stateEn)).id.replace('photo_', 'video_')
  );
  const [scenicFilter, setScenicFilter] = useState<ScenicCategoryFilter>('all');
  /** Whole-poster arrangement (palace arch, mandala, scroll, modern, toran). */
  const [posterLayout, setPosterLayout] = useState<PosterLayoutId>(initialLayout ?? 'bold');
  const [layoutThumbs, setLayoutThumbs] = useState<Partial<Record<PosterLayoutId, string>>>({});
  /** How the video opens (envelope, diyas, petals, mandala, temple doors). */
  const [videoStyle, setVideoStyle] = useState<VideoStyleId>(() => defaultVideoStyleFor(initialOccasion || 'panchang'));
  const [posterProfile, setPosterProfile] = useState<SavedPosterProfile>(() => loadPosterProfile());

  const [customGreetingTitle, setCustomGreetingTitle] = useState('');
  const [customGreetingBlessing, setCustomGreetingBlessing] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhotoDataUrl, setRecipientPhotoDataUrl] = useState('');
  const [partnerOneName, setPartnerOneName] = useState('');
  const [partnerOneParents, setPartnerOneParents] = useState('');
  const [partnerTwoName, setPartnerTwoName] = useState('');
  const [partnerTwoParents, setPartnerTwoParents] = useState('');
  const [eventHashtag, setEventHashtag] = useState('');
  const [eventDateStr, setEventDateStr] = useState(selectedDayInfo.dateStr);
  const [eventTimeStr, setEventTimeStr] = useState('');
  const [eventVenue, setEventVenue] = useState('');
  /** Date of a festival picked from "Coming festivals" (the poster then shows that day's Panchang). */
  const [festivalDateStr, setFestivalDateStr] = useState('');
  /** English name of the picked festival: tells its scene and whether the day is a quiet one. */
  const [festivalNameEn, setFestivalNameEn] = useState('');
  const [festivalSheetOpen, setFestivalSheetOpen] = useState(false);
  const [bigViewOpen, setBigViewOpen] = useState(false);
  const [askNames, setAskNames] = useState(false);
  /** Whose picture could not be read (a broken file, or a kind this phone cannot open). */
  const [photoProblem, setPhotoProblem] = useState<'' | 'sender' | 'recipient'>('');
  const closeBigView = useCallback(() => setBigViewOpen(false), []);
  const [upcomingFests, setUpcomingFests] = useState<UpcomingFestivalCard[]>([]);
  // Start with "which occasion?" unless the page that opened the studio already chose something.
  const [step, setStep] = useState<StudioStep>(() =>
    initialLayout || initialFormat || (initialOccasion && initialOccasion !== 'panchang') ? 2 : 1
  );
  /** Which part of the card is being changed (phones: none = the card alone, large). */
  const [openPanel, setOpenPanel] = useState<StudioPanel | null>(null);
  /** The first step was seen or a card was made: the arrow then goes between the two steps. */
  const [seenFirst, setSeenFirst] = useState(step === 1);
  const [cardMade, setCardMade] = useState(step === 2);
  const toOccasions = useCallback(() => {
    setSeenFirst(true);
    setOpenPanel(null);
    setStep(1);
  }, []);
  const canStepBack = step === 2 && seenFirst;
  useBackToClose(canStepBack, 'djStudioMake', toOccasions);
  useEffect(() => {
    if (!canStepBack) return;
    setStudioBack(toOccasions);
    return () => setStudioBack(null);
  }, [canStepBack, toOccasions]);
  const studioTopRef = useRef<HTMLDivElement | null>(null);
  /** The empty space some screens keep at their bottom: the action bar covers it. */
  const [hostPadBottom, setHostPadBottom] = useState(0);
  useEffect(() => {
    for (let el = studioTopRef.current?.parentElement ?? null; el; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (!/auto|scroll/.test(cs.overflowY)) continue;
      setHostPadBottom(Math.round(parseFloat(cs.paddingBottom) || 0));
      return;
    }
  }, []);
  const stepMountedRef = useRef(false);
  useEffect(() => {
    // Every step starts at its top (not on the first draw)
    if (!stepMountedRef.current) {
      stepMountedRef.current = true;
      return;
    }
    studioTopRef.current?.scrollIntoView?.({ block: 'start' });
  }, [step]);
  const cardTopRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    // Phones: the card and what is being changed come to the top of the screen together
    if (!stepMountedRef.current || isWideScreen()) return;
    (openPanel ? cardTopRef : studioTopRef).current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  }, [openPanel]);

  const [musicCategory, setMusicCategory] = useState<MusicCategoryId>('all');
  const [selectedTrackId, setSelectedTrackId] = useState('dj_orig_prabhat_bansuri');
  const [customAudioUrl, setCustomAudioUrl] = useState('');
  const [customAudioName, setCustomAudioName] = useState('');
  const ownSongRef = useRef('');
  ownSongRef.current = customAudioUrl;
  const [musicPreviewPlaying, setMusicPreviewPlaying] = useState(false);
  // An original tune is made on the phone the first time it plays (about a second).
  const [musicPreparing, setMusicPreparing] = useState(false);
  useEffect(() => subscribeOriginalMusicPreparing(setMusicPreparing), []);

  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoMusicOn, setVideoMusicOn] = useState(true);
  const [videoActLabel, setVideoActLabel] = useState(1);
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoTimeRef = useRef(0);
  const videoAbortRef = useRef<AbortController | null>(null);
  const loadedImagesRef = useRef<LoadedRoyalImages>({ appLogo: null, recipientPhoto: null, senderPhoto: null });

  const [unlockSheetOpen, setUnlockSheetOpen] = useState(false);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [buyBusy, setBuyBusy] = useState<string>('none');

  useEffect(() => {
    setEventDateStr(selectedDayInfo.dateStr);
  }, [selectedDayInfo.dateStr]);

  useEffect(() => () => {
    stopLiveMusicPreview();
    videoAbortRef.current?.abort();
    videoAbortRef.current = null;
    if (ownSongRef.current) URL.revokeObjectURL(ownSongRef.current);
  }, []);

  // Coming festivals for this state (computed after the first paint; the scan runs the real engine day by day).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      try {
        const { upcoming } = scanUpcomingFestivals({
          latitude: lat,
          longitude: lon,
          editionId,
          stateEn,
          maxCount: 8,
          maxDays: 40,
        });
        if (!cancelled) setUpcomingFests(upcoming);
      } catch {
        if (!cancelled) setUpcomingFests([]);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [lat, lon, editionId, stateEn]);

  // ── Access ──
  const posterQuota = entitlementService.getPosterStudioQuota();
  const videoQuota = entitlementService.getVideoStudioQuota();
  const isVideoMode = studioFormat === 'royal_video_916';
  const activeQuota = isVideoMode ? videoQuota : posterQuota;
  const activeMeta = getWishOccasionMeta(occasion);
  const activeFrameId = isVideoMode ? scenicVideoFrameId : scenicPhotoFrameId;
  // Shape of the photo: a 4:5 post, or a full-screen 9:16 picture for WhatsApp Status and stories
  const [posterShape, setPosterShapeState] = useState<PosterShape>(() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(POSTER_SHAPE_KEY) === 'status' ? 'status' : 'post';
    } catch {
      return 'post';
    }
  });
  const setPosterShape = (shape: PosterShape) => {
    setPosterShapeState(shape);
    try {
      localStorage.setItem(POSTER_SHAPE_KEY, shape);
    } catch {
      /* private mode: the choice lasts for this visit */
    }
  };
  const isPremiumDesign = isPremiumScenicFrame(activeFrameId) || (!isVideoMode && isPremiumPosterLayout(posterLayout));
  const hasPersonalTouch = Boolean(
    posterProfile.senderName.trim() || posterProfile.senderSubtitle.trim() || posterProfile.photoDataUrl || recipientPhotoDataUrl
  );
  const quietCard = isQuietCard(occasion, festivalNameEn);
  /** A card for a couple, or for someone who is gone, says nothing without the names. */
  const namesMissing =
    (activeMeta.needsCouple && (!partnerOneName.trim() || !partnerTwoName.trim())) || (occasion === 'shraddhanjali' && !recipientName.trim());
  /** The shop design or a phone number on the picture: that is an advert, only for VIP and PRO. */
  const shopCard =
    (!isVideoMode && posterLayout === 'shop') || /(?:\d[\s-]*){8,}/.test(digitsOf(`${posterProfile.senderName} ${posterProfile.senderSubtitle}`));
  const shopLocked = shopCard && !entitlementService.canPrintShopOnGreeting();
  const isCustomOrPremiumCreation = isVideoMode || occasion !== 'panchang' || isPremiumDesign || hasPersonalTouch;
  const needsStudioUnlock = isCustomOrPremiumCreation && (shopLocked || !activeQuota.canExport);
  const unlockReason: StatusUnlockReason = shopLocked
    ? 'shop'
    : isPremiumDesign
    ? 'premium_design'
    : isVideoMode
    ? 'video'
    : hasPersonalTouch
    ? 'personal'
    : occasion !== 'panchang'
    ? 'occasion'
    : 'plans';
  const isPro = entitlementService.isProOrHigher();
  const statusVipUntil = entitlementService.getStatusVipUntil();

  // ── Which day the poster shows ──
  const effectiveDateStr = activeMeta.needsVenueTime
    ? eventDateStr || selectedDayInfo.dateStr
    : occasion === 'festival' && festivalDateStr
    ? festivalDateStr
    : selectedDayInfo.dateStr;

  const effectiveEventDayInfo = useMemo(() => {
    if (effectiveDateStr !== selectedDayInfo.dateStr) {
      const p = parseIsoDate(effectiveDateStr);
      if (p) return calculateOdiaCalendarDay(new Date(p.y, p.m - 1, p.d), lat, lon, editionId, stateEn);
    }
    return selectedDayInfo;
  }, [effectiveDateStr, selectedDayInfo, lat, lon, editionId, stateEn]);

  const isCardViewingToday = useMemo(() => isTodayInIndia(effectiveEventDayInfo), [effectiveEventDayInfo]);
  /** The page can be opened from another date: then nothing here may say "today". */
  const dayIsToday = useMemo(() => isTodayInIndia(selectedDayInfo), [selectedDayInfo]);

  const tithiLocalized = tTithiFromKey(effectiveEventDayInfo.panjika.tithi.nameKey);
  const nakshatraLocalized = tNakshatra(effectiveEventDayInfo.panjika.nakshatra.nameKey);

  // Caption under the preview: the day the poster shows (a picked festival or event day), else the selected day.
  const headerDate = useMemo(() => {
    const showsOtherDay = effectiveDateStr !== selectedDayInfo.dateStr;
    if (formattedDateLabel && !showsOtherDay) return formattedDateLabel;
    const iso = showsOtherDay ? effectiveDateStr : selectedDayInfo.dateStr;
    const p = parseIsoDate(iso);
    return p ? formatShortDateI18n(civilDate(p.y, p.m - 1, p.d), language, formatNumber) : formatNumber(iso);
  }, [formattedDateLabel, effectiveDateStr, selectedDayInfo.dateStr, language, formatNumber]);

  const cardBase = useMemo<StatusCardInput>(
    () => ({
      dayInfo: effectiveEventDayInfo,
      isViewingToday: isCardViewingToday,
      cityLabel,
      stateLabel,
      stateEn,
      language,
      tithiLabel: tithiLocalized,
      nakshatraLabel: nakshatraLocalized,
      tithiDuration:
        language === 'or'
          ? effectiveEventDayInfo.tithiTiming?.durationStrOr
          : language === 'hi'
          ? effectiveEventDayInfo.tithiTiming?.durationStrHi
          : effectiveEventDayInfo.tithiTiming?.durationStrEn,
      nakshatraDuration:
        language === 'or'
          ? effectiveEventDayInfo.nakshatraTiming?.durationStrOr
          : language === 'hi'
          ? effectiveEventDayInfo.nakshatraTiming?.durationStrHi
          : effectiveEventDayInfo.nakshatraTiming?.durationStrEn,
      shlokaSanskrit: dailyGita.sanskrit,
      shlokaMeaning: dailyGita.meaning,
      shlokaReference: dailyGita.reference,
      occasion,
      posterTheme,
      scenicFrameId: scenicPhotoFrameId,
      posterLayout,
      dailyGreeting: posterGreeting,
      customGreetingTitle: customGreetingTitle.trim() || undefined,
      festivalNameEn: festivalNameEn || undefined,
      customGreetingBlessing: customGreetingBlessing.trim() || undefined,
      recipientName: recipientName.trim() || undefined,
      recipientPhotoDataUrl: recipientPhotoDataUrl || undefined,
      partnerOneName: partnerOneName.trim() || undefined,
      partnerOneParents: partnerOneParents.trim() || undefined,
      partnerTwoName: partnerTwoName.trim() || undefined,
      partnerTwoParents: partnerTwoParents.trim() || undefined,
      hashtag: eventHashtag.trim() || undefined,
      eventDateStr: activeMeta.needsVenueTime ? eventDateStr || undefined : effectiveDateStr,
      eventTimeStr: activeMeta.needsVenueTime ? eventTimeStr.trim() || undefined : undefined,
      eventVenue: activeMeta.needsVenueTime ? eventVenue.trim() || undefined : undefined,
      customSenderName: posterProfile.senderName.trim() || undefined,
      customSenderSubtitle: posterProfile.senderSubtitle.trim() || undefined,
      customSenderPhotoDataUrl: posterProfile.photoDataUrl || undefined,
      posterShape,
    }),
    [
      effectiveEventDayInfo,
      isCardViewingToday,
      cityLabel,
      stateLabel,
      stateEn,
      language,
      tithiLocalized,
      nakshatraLocalized,
      dailyGita,
      occasion,
      posterTheme,
      scenicPhotoFrameId,
      posterLayout,
      posterGreeting,
      customGreetingTitle,
      festivalNameEn,
      customGreetingBlessing,
      recipientName,
      recipientPhotoDataUrl,
      partnerOneName,
      partnerOneParents,
      partnerTwoName,
      partnerTwoParents,
      eventHashtag,
      activeMeta.needsVenueTime,
      eventDateStr,
      effectiveDateStr,
      eventTimeStr,
      eventVenue,
      posterProfile,
      posterShape,
    ]
  );

  const videoBase = useMemo<RoyalVideoSpec>(
    () => ({
      dayInfo: effectiveEventDayInfo,
      cityLabel,
      stateLabel,
      stateEn,
      language,
      occasion,
      theme: posterTheme,
      scenicFrameId: scenicVideoFrameId,
      videoStyle,
      dailyGreeting: posterGreeting,
      tithiLabel: tithiLocalized,
      nakshatraLabel: nakshatraLocalized,
      gitaSanskrit: dailyGita.sanskrit,
      gitaMeaning: dailyGita.meaning,
      gitaReference: dailyGita.reference,
      headline: customGreetingTitle.trim() || undefined,
      festivalNameEn: festivalNameEn || undefined,
      blessing: customGreetingBlessing.trim() || undefined,
      recipientName: recipientName.trim() || undefined,
      recipientPhotoDataUrl: recipientPhotoDataUrl || undefined,
      partnerOneName: partnerOneName.trim() || undefined,
      partnerOneParents: partnerOneParents.trim() || undefined,
      partnerTwoName: partnerTwoName.trim() || undefined,
      partnerTwoParents: partnerTwoParents.trim() || undefined,
      hashtag: eventHashtag.trim() || undefined,
      eventDateStr: activeMeta.needsVenueTime ? eventDateStr || undefined : effectiveDateStr,
      eventTimeStr: activeMeta.needsVenueTime ? eventTimeStr.trim() || undefined : undefined,
      eventVenue: activeMeta.needsVenueTime ? eventVenue.trim() || undefined : undefined,
      senderName: posterProfile.senderName.trim() || undefined,
      senderSubtitle: posterProfile.senderSubtitle.trim() || undefined,
      senderPhotoDataUrl: posterProfile.photoDataUrl || undefined,
      includeMusic: videoMusicOn,
      musicTrackId: selectedTrackId,
      customAudioUrl: customAudioUrl || undefined,
    }),
    [
      effectiveEventDayInfo,
      cityLabel,
      stateLabel,
      stateEn,
      language,
      occasion,
      posterTheme,
      scenicVideoFrameId,
      videoStyle,
      posterGreeting,
      tithiLocalized,
      nakshatraLocalized,
      dailyGita,
      customGreetingTitle,
      festivalNameEn,
      customGreetingBlessing,
      recipientName,
      recipientPhotoDataUrl,
      partnerOneName,
      partnerOneParents,
      partnerTwoName,
      partnerTwoParents,
      eventHashtag,
      activeMeta.needsVenueTime,
      eventDateStr,
      effectiveDateStr,
      eventTimeStr,
      eventVenue,
      posterProfile,
      videoMusicOn,
      selectedTrackId,
      customAudioUrl,
    ]
  );

  // Live photo preview (debounced so typing stays smooth). Locked previews carry the stamp.
  useEffect(() => {
    if (studioFormat !== 'poster_png' || typeof document === 'undefined') return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void renderStatusCardPreviewDataUrl({ ...cardBase, showPreviewWatermark: needsStudioUnlock }).then((url) => {
        if (!cancelled) setPreviewDataUrl(url);
      });
    }, 160);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [studioFormat, cardBase, needsStudioUnlock]);

  // Small pictures of every design with the words of this poster, drawn one by one in the pauses
  // while the design step is open; they are kept until the words, the scene or the day change.
  /** A part that belongs to the other kind (size: photo, music: video) counts as closed. */
  const isVideoFormat = studioFormat !== 'poster_png';
  const panel: StudioPanel | null = (openPanel === 'size' && isVideoFormat) || (openPanel === 'music' && !isVideoFormat) ? null : openPanel;
  const designsSeen = step === 2 && (panel === 'design' || (panel === null && isWideScreen()));
  const thumbKey = [
    scenicPhotoFrameId, posterTheme, occasion, posterGreeting ?? '', customGreetingTitle, customGreetingBlessing, recipientName, partnerOneName, partnerTwoName,
    posterProfile.senderName, posterProfile.senderSubtitle, posterProfile.photoDataUrl.length, recipientPhotoDataUrl.length,
    effectiveEventDayInfo.dateStr, eventTimeStr, eventVenue, language,
  ].join('|');
  const thumbsDrawnFor = useRef('');
  const thumbBaseRef = useRef(cardBase);
  thumbBaseRef.current = cardBase;
  useEffect(() => {
    if (studioFormat !== 'poster_png' || !designsSeen || typeof document === 'undefined' || thumbsDrawnFor.current === thumbKey) return;
    let cancelled = false;
    let timer = 0;
    const draw = (i: number) => {
      const layout = POSTER_LAYOUTS[i]?.id;
      if (!layout) {
        thumbsDrawnFor.current = thumbKey;
        return;
      }
      timer = window.setTimeout(
        () => {
          void renderStatusCardThumb({ ...thumbBaseRef.current, posterLayout: layout, posterShape: 'post' }).then((url) => {
            if (cancelled) return;
            if (url) setLayoutThumbs((prev) => ({ ...prev, [layout]: url }));
            draw(i + 1);
          });
        },
        i === 0 ? 250 : 40
      );
    };
    draw(0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [studioFormat, designsSeen, thumbKey]);

  // Live video preview (canvas loop).
  useEffect(() => {
    if (studioFormat !== 'royal_video_916' || typeof document === 'undefined') return;
    let cancelled = false;
    let endLoop: (() => void) | null = null;
    let lastTs = performance.now();
    const spec: RoyalVideoSpec = { ...videoBase, showPreviewWatermark: needsStudioUnlock };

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
        if (videoPlaying) videoTimeRef.current = (videoTimeRef.current + dt) % ROYAL_VIDEO_DURATION_SEC;
        const t = videoTimeRef.current;
        const act = t < 2.8 ? 1 : t < 6.5 ? 2 : 3;
        setVideoActLabel((prev) => (prev === act ? prev : act));
        renderRoyalVideoFrame(ctx, canvas.width, canvas.height, t, spec, loadedImagesRef.current);
      };
      renderRoyalVideoFrame(ctx, canvas.width, canvas.height, videoTimeRef.current, spec, imgs);
      endLoop = loopWhileSeen(canvas, drawFrame, 1000 / 30);
    });

    return () => {
      cancelled = true;
      endLoop?.();
    };
  }, [studioFormat, videoBase, needsStudioUnlock, videoPlaying]);

  // ── Handlers ──
  /** Picks an occasion's default track and shows its category, so the list never hides the chosen track. */
  const pickOccasionTrack = (trackId: string) => {
    setSelectedTrackId(trackId);
    prepareOriginalMusicTrack(trackId);
    const cat = getRoyalMusicTrack(trackId).category;
    if (musicCategory !== 'all' && musicCategory !== cat) setMusicCategory('all');
  };

  /** The people, words and place of one card never stand on the next one (a birthday name on a remembrance card). */
  const forgetPeople = () => {
    setRecipientName('');
    setRecipientPhotoDataUrl('');
    setPartnerOneName('');
    setPartnerOneParents('');
    setPartnerTwoName('');
    setPartnerTwoParents('');
    setEventHashtag('');
    setEventTimeStr('');
    setEventVenue('');
    setEventDateStr(selectedDayInfo.dateStr);
  };

  const handleSelectOccasion = (nextOcc: WishOccasionId) => {
    if (nextOcc !== occasion) forgetPeople();
    setOccasion(nextOcc);
    const m = getWishOccasionMeta(nextOcc);
    setPosterTheme(m.defaultTheme);
    setVideoStyle(defaultVideoStyleFor(nextOcc));
    pickOccasionTrack(m.defaultTrackId);
    if (musicPreviewPlaying && videoMusicOn) startLiveMusicPreview(m.defaultTrackId, customAudioUrl || undefined);
    setCustomGreetingTitle('');
    setCustomGreetingBlessing('');
    setFestivalDateStr('');
    setFestivalNameEn('');
    setGreetingPicked(false);
    setAskNames(false);
    // The Gita verse has a design of its own
    if (nextOcc === 'gita_suvichar' && posterLayout === 'bold') setPosterLayout('verse');
    else if ((nextOcc !== 'gita_suvichar' && posterLayout === 'verse') || !layoutFits(posterLayout, isQuietCard(nextOcc, ''))) setPosterLayout('bold');
  };

  const handlePickFestival = (f: FestivalPick) => {
    const quiet = isQuietCard('festival', f.nameEn);
    const anew = occasion !== 'festival';
    if (anew) {
      forgetPeople();
      setOccasion('festival');
      setPosterTheme(getWishOccasionMeta('festival').defaultTheme);
      setCustomGreetingBlessing('');
    }
    // A joyful day after a quiet one (or the other way round) also changes the opening and the tune
    if (anew || quietCard !== quiet) {
      setVideoStyle(quiet ? 'deepjyoti' : defaultVideoStyleFor('festival'));
      pickOccasionTrack(quiet ? QUIET_DAY_TRACK : getWishOccasionMeta('festival').defaultTrackId);
    }
    // A festival never keeps the words of a greeting of the day picked before (Good night…)
    setGreetingPicked(false);
    // "… की हार्दिक शुभकामनाएँ", or only the name on a day kept without joy
    setCustomGreetingTitle(festivalGreetingTitle(f.name, f.nameEn, language));
    setFestivalDateStr(f.iso);
    setFestivalNameEn(f.nameEn);
    if (posterLayout === 'verse' || !layoutFits(posterLayout, quiet)) setPosterLayout('bold');
  };

  const sceneOf = (suffix: string | undefined) => (suffix ? PHOTO_SCENIC_FRAMES.find((f) => f.id === `photo_${suffix}`) : undefined);
  const useScene = (photoId: string) => {
    setScenicPhotoFrameId(photoId);
    setScenicVideoFrameId(photoId.replace('photo_', 'video_'));
  };
  /** Opens the card. Where a name, a time or a place belongs on it, that is asked first. */
  const openCard = (panel: StudioPanel | null) => {
    setStatusFeedback('');
    setOpenPanel(panel);
    setCardMade(true);
    setStep(2);
  };
  const pickOccasionTile = (id: WishOccasionId, panel?: StudioPanel | null) => {
    handleSelectOccasion(id);
    const scene = OCCASION_SCENE[id];
    if (scene) useScene(`photo_${scene}`);
    else if (id === 'panchang') useScene(frameOfScene(greetingScene(dailyGreeting, stateEn)).id);
    const m = getWishOccasionMeta(id);
    openCard(panel !== undefined ? panel : m.needsCouple || m.needsRecipient || m.needsVenueTime ? 'names' : null);
  };
  const festivalFrame = (f: FestivalPick) => frameOfScene(festivalScene(f.nameEn, stateEn, Number(f.iso.slice(5, 7)) - 1));
  const pickFestivalTile = (f: FestivalPick, panel: StudioPanel | null = null) => {
    handlePickFestival(f);
    useScene(festivalFrame(f).id);
    openCard(panel);
  };
  const toPick = (f: UpcomingFestivalCard): FestivalPick => ({
    iso: f.iso,
    name: language === 'or' ? f.titleOr : language === 'hi' ? f.titleHi : f.titleEn,
    nameEn: f.titleEn,
  });

  const handleSelectDailyGreeting = (gId: DailyGreetingId) => {
    setDailyGreeting(gId);
    useScene(frameOfScene(greetingScene(gId, stateEn)).id);
    // The words, colours, opening and tune become this greeting's, whatever was chosen before
    if (occasion !== 'gita_suvichar' || !greetingPicked) {
      if (occasion !== 'gita_suvichar') forgetPeople();
      setPosterTheme(GREETING_THEME);
      setVideoStyle(defaultVideoStyleFor('gita_suvichar'));
    }
    pickOccasionTrack(GREETING_TRACK[gId]);
    if (musicPreviewPlaying && videoMusicOn) startLiveMusicPreview(GREETING_TRACK[gId], customAudioUrl || undefined);
    setGreetingPicked(true);
    setOccasion('gita_suvichar');
    setFestivalDateStr('');
    setFestivalNameEn('');
    setAskNames(false);
    if (posterLayout === 'verse') setPosterLayout('bold');
    setCustomGreetingTitle('');
    setCustomGreetingBlessing('');
  };

  const handleSelectFormat = (fmt: StudioFormat) => {
    setStudioFormat(fmt);
    if (fmt === 'royal_video_916') {
      videoTimeRef.current = 0;
      setVideoPlaying(true);
    } else {
      stopLiveMusicPreview();
      setMusicPreviewPlaying(false);
    }
  };

  const handleToggleLiveMusicAudition = () => {
    if (musicPreviewPlaying) {
      stopLiveMusicPreview();
      setMusicPreviewPlaying(false);
    } else if (startLiveMusicPreview(selectedTrackId, customAudioUrl || undefined)) {
      setVideoMusicOn(true);
      setMusicPreviewPlaying(true);
    }
  };

  const handleCustomAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customAudioUrl) {
      try {
        URL.revokeObjectURL(customAudioUrl);
      } catch {
        /* ignore */
      }
    }
    const objUrl = URL.createObjectURL(file);
    setCustomAudioUrl(objUrl);
    setCustomAudioName(file.name);
    setVideoMusicOn(true);
    if (startLiveMusicPreview(selectedTrackId, objUrl)) setMusicPreviewPlaying(true);
    e.target.value = '';
  };

  const clearCustomAudio = () => {
    if (customAudioUrl) {
      try {
        URL.revokeObjectURL(customAudioUrl);
      } catch {
        /* ignore */
      }
    }
    setCustomAudioUrl('');
    setCustomAudioName('');
    if (musicPreviewPlaying) startLiveMusicPreview(selectedTrackId);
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
      setPhotoProblem('');
      updatePosterProfile({ photoDataUrl: await downscalePhotoOffline(file, 280) });
    } catch {
      setPhotoProblem('sender');
    }
    e.target.value = '';
  };

  const handleRecipientPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPhotoProblem('');
      setRecipientPhotoDataUrl(await downscalePhotoOffline(file, 300));
    } catch {
      setPhotoProblem('recipient');
    }
    e.target.value = '';
  };

  const openUnlockSheet = () => setUnlockSheetOpen(true);

  const purchaseMessage = (sku: PlanSku): string => {
    if (sku === 'status_pack_21') {
      const p = formatNumber(STATUS_PACK_POSTER_CREDITS);
      const v = formatNumber(STATUS_PACK_VIDEO_CREDITS);
      return L(
        `✓ ଶୁଭ ପ୍ୟାକ୍ ଚାଲୁ — ${p} ଫଟୋ ଓ ${v} ଭିଡିଓ, ୩ ମାସ ପାଇଁ`,
        `✓ शुभ पैक चालू — ${p} फ़ोटो और ${v} वीडियो, ३ महीने के लिए`,
        `✓ Shubh Pack on — ${p} photos and ${v} videos for 3 months`
      );
    }
    const term = vipTermOf(sku)?.[language] ?? '';
    return L(`✓ ଶୁଭ ବାର୍ତ୍ତା VIP ଚାଲୁ — ${term} ଅସୀମିତ`, `✓ शुभ संदेश VIP चालू — ${term} असीमित`, `✓ Greetings VIP on — unlimited for ${term}`);
  };

  const handleBuy = async (sku: PlanSku) => {
    setBuyBusy(sku);
    setStatusFeedback('');
    try {
      const res = await entitlementService.purchasePlan(sku);
      if (res.success) {
        setStatusFeedback(purchaseMessage(sku));
        setUnlockSheetOpen(false);
      }
    } finally {
      setBuyBusy('none');
    }
  };

  /** Leads to the name fields when the card needs them; true when it may be sent. */
  const namesReady = (): boolean => {
    if (!namesMissing) return true;
    setAskNames(true);
    setOpenPanel('names');
    return false;
  };

  const canExportPoster = (): boolean => {
    if (!namesReady()) return false;
    if (!isCustomOrPremiumCreation) return true;
    if (shopLocked || !entitlementService.getPosterStudioQuota().canExport) {
      openUnlockSheet();
      return false;
    }
    return true;
  };

  const canExportVideo = (): boolean => {
    if (!namesReady()) return false;
    if (shopLocked || !entitlementService.getVideoStudioQuota().canExport) {
      openUnlockSheet();
      return false;
    }
    return true;
  };

  const cancelledMsg = () =>
    L('ପଠାଇବା ବାତିଲ୍ ହେଲା (କ୍ରେଡିଟ୍ କଟିନାହିଁ)।', 'भेजना रद्द हुआ (क्रेडिट नहीं कटा)।', 'Sharing cancelled (no credit used).');

  /** Said when nothing came out of it: never a silent button, never "please wait" for ever. */
  const notMadeMsg = () =>
    L(
      'ଏଥର ହୋଇପାରିଲା ନାହିଁ (କ୍ରେଡିଟ୍ କଟିନାହିଁ)। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
      'इस बार नहीं हो सका (क्रेडिट नहीं कटा)। दोबारा कोशिश करें।',
      'That did not work this time (no credit used). Please try again.'
    );

  const handleSharePoster = async () => {
    if (!canExportPoster()) return;
    setStatusBusy('share');
    setStatusFeedback('');
    try {
      const res = await shareOrDownloadStatusCard({ ...cardBase, showPreviewWatermark: false });
      if (res === 'cancelled') {
        setStatusFeedback(cancelledMsg());
        return;
      }
      if (res === 'unsupported') {
        setStatusFeedback(notMadeMsg());
        return;
      }
      if (isCustomOrPremiumCreation) entitlementService.consumePosterStudioCredit();
      setStatusFeedback(
        res === 'shared'
          ? L('✓ ପଠାଗଲା!', '✓ भेज दिया!', '✓ Sent!')
          : L('✓ ଫୋନରେ ସେଭ୍ ହେଲା!', '✓ फ़ोन में सेव हो गया!', '✓ Saved to your phone!')
      );
    } catch {
      setStatusFeedback(notMadeMsg());
    } finally {
      setStatusBusy('none');
    }
  };

  const handleDownloadPoster = async () => {
    if (!canExportPoster()) return;
    setStatusBusy('download');
    setStatusFeedback('');
    try {
      const res = await downloadStatusCard({ ...cardBase, showPreviewWatermark: false });
      if (res === 'downloaded') {
        if (isCustomOrPremiumCreation) entitlementService.consumePosterStudioCredit();
        setStatusFeedback(L('✓ ଫୋନରେ ସେଭ୍ ହେଲା!', '✓ फ़ोन में सेव हो गया!', '✓ Saved to your phone!'));
      } else setStatusFeedback(notMadeMsg());
    } catch {
      setStatusFeedback(notMadeMsg());
    } finally {
      setStatusBusy('none');
    }
  };

  const handleExportVideo = async (action: 'share' | 'download') => {
    if (!canExportVideo()) return;
    stopLiveMusicPreview();
    setMusicPreviewPlaying(false);
    setStatusBusy(action === 'share' ? 'video_share' : 'video_download');
    setVideoExportPct(4);
    const secs = formatNumber(Math.round(ROYAL_VIDEO_DURATION_SEC));
    setStatusFeedback(
      L(
        `🎬 ଭିଡିଓ ତିଆରି ହେଉଛି (ପ୍ରାୟ ${secs} ସେକେଣ୍ଡ)… ଦୟାକରି ଅପେକ୍ଷା କରନ୍ତୁ।`,
        `🎬 वीडियो बन रहा है (लगभग ${secs} सेकंड)… कृपया रुकें।`,
        `🎬 Making your video (about ${secs} seconds)… please wait.`
      )
    );
    try {
      if (!isRoyalVideoRecordingSupported()) {
        // Old WebViews cannot record a video: save the photo poster instead.
        const fallbackRes = await (action === 'share'
          ? shareOrDownloadStatusCard({ ...cardBase, showPreviewWatermark: false })
          : downloadStatusCard({ ...cardBase, showPreviewWatermark: false }));
        if (fallbackRes === 'cancelled') {
          setStatusFeedback(cancelledMsg());
          return;
        }
        if (fallbackRes === 'unsupported') {
          setStatusFeedback(notMadeMsg());
          return;
        }
        entitlementService.consumeVideoStudioCredit();
        setStatusFeedback(
          L(
            '✓ ଏହି ଫୋନରେ ଭିଡିଓ ବନିପାରିଲା ନାହିଁ, ତେଣୁ ଫଟୋ ସେଭ୍ ହେଲା।',
            '✓ इस फ़ोन पर वीडियो नहीं बन सका, इसलिए फ़ोटो सेव हुई।',
            '✓ This phone cannot make videos here, so the photo was saved.'
          )
        );
        return;
      }
      videoAbortRef.current?.abort();
      const abortCtrl = new AbortController();
      videoAbortRef.current = abortCtrl;
      const res = await downloadOrShareRoyalVideo(
        { ...videoBase, showPreviewWatermark: false },
        action,
        (pct) => {
          if (!abortCtrl.signal.aborted) setVideoExportPct(pct);
        },
        abortCtrl.signal
      );
      if (abortCtrl.signal.aborted) return;
      if (res === 'cancelled') {
        setStatusFeedback(cancelledMsg());
        return;
      }
      if (res === 'unsupported') {
        setStatusFeedback(notMadeMsg());
        return;
      }
      entitlementService.consumeVideoStudioCredit();
      setStatusFeedback(
        res === 'shared'
          ? L('✓ ଭିଡିଓ ପଠାଗଲା!', '✓ वीडियो भेज दिया!', '✓ Video sent!')
          : L('✓ ଭିଡିଓ ଫୋନରେ ସେଭ୍ ହେଲା!', '✓ वीडियो फ़ोन में सेव हो गया!', '✓ Video saved to your phone!')
      );
    } catch {
      setStatusFeedback(notMadeMsg());
    } finally {
      videoAbortRef.current = null;
      setStatusBusy('none');
      setVideoExportPct(0);
    }
  };

  // ── Labels ──
  const relativeDay = (days: number, f: { date: Date }) =>
    days === 0
      ? L('ଆଜି', 'आज', 'Today')
      : days === 1
      ? L('କାଲି', 'कल', 'Tomorrow')
      : formatShortDateI18n(f.date, language, formatNumber);

  // ── Ready to send: today's (or the next) festival, the greeting of this hour, Panchang, Gita ──
  const todayFest = selectedDayInfo.festivals[0];
  const nextFest = upcomingFests.find((f) => f.iso > selectedDayInfo.dateStr);
  const readyFest = useMemo<(FestivalPick & { note: string; dayInfo: DynamicOdiaDayInfo }) | null>(() => {
    if (todayFest) {
      const name = language === 'or' ? todayFest.nameOr : language === 'hi' ? todayFest.nameHi || todayFest.nameEn : todayFest.nameEn;
      return { iso: selectedDayInfo.dateStr, name, nameEn: todayFest.nameEn, note: '', dayInfo: selectedDayInfo };
    }
    if (!nextFest) return null;
    const p = parseIsoDate(nextFest.iso);
    if (!p) return null;
    const name = language === 'or' ? nextFest.titleOr : language === 'hi' ? nextFest.titleHi : nextFest.titleEn;
    return {
      iso: nextFest.iso,
      name,
      nameEn: nextFest.titleEn,
      note: relativeDay(nextFest.daysAway, nextFest),
      dayInfo: calculateOdiaCalendarDay(new Date(p.y, p.m - 1, p.d), lat, lon, editionId, stateEn),
    };
    // relativeDay only words the date in the same language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayFest, nextFest, selectedDayInfo, language, lat, lon, editionId, stateEn]);

  const nowGreeting = useMemo(() => resolveAutoGreetingMode(), []);
  const readyInputs = useMemo(() => {
    const plain: StatusCardInput = {
      dayInfo: selectedDayInfo,
      isViewingToday: dayIsToday,
      cityLabel,
      stateLabel,
      stateEn,
      language,
      tithiLabel: tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey),
      nakshatraLabel: tNakshatra(selectedDayInfo.panjika.nakshatra.nameKey),
      shlokaSanskrit: dailyGita.sanskrit,
      shlokaMeaning: dailyGita.meaning,
      shlokaReference: dailyGita.reference,
      posterTheme: GREETING_THEME,
      posterLayout: 'bold',
      eventDateStr: selectedDayInfo.dateStr,
      customSenderName: posterProfile.senderName.trim() || undefined,
      customSenderSubtitle: posterProfile.senderSubtitle.trim() || undefined,
      customSenderPhotoDataUrl: posterProfile.photoDataUrl || undefined,
      posterShape: 'post',
    } as StatusCardInput;
    const scene = greetingScene(nowGreeting, stateEn);
    return {
      festival: readyFest
        ? {
            ...plain,
            dayInfo: readyFest.dayInfo,
            isViewingToday: dayIsToday && readyFest.iso === selectedDayInfo.dateStr,
            tithiLabel: tTithiFromKey(readyFest.dayInfo.panjika.tithi.nameKey),
            nakshatraLabel: tNakshatra(readyFest.dayInfo.panjika.nakshatra.nameKey),
            eventDateStr: readyFest.iso,
            occasion: 'festival' as const,
            posterTheme: getWishOccasionMeta('festival').defaultTheme,
            customGreetingTitle: festivalGreetingTitle(readyFest.name, readyFest.nameEn, language),
            festivalNameEn: readyFest.nameEn,
            scenicFrameId: frameOfScene(festivalScene(readyFest.nameEn, stateEn, Number(readyFest.iso.slice(5, 7)) - 1)).id,
          }
        : null,
      greeting: { ...plain, occasion: 'gita_suvichar' as const, dailyGreeting: nowGreeting, scenicFrameId: frameOfScene(scene).id },
      panchang: { ...plain, occasion: 'panchang' as const, dailyGreeting: nowGreeting, scenicFrameId: frameOfScene(scene).id },
      gita: {
        ...plain,
        occasion: 'gita_suvichar' as const,
        posterLayout: 'verse' as const,
        posterTheme: getWishOccasionMeta('gita_suvichar').defaultTheme,
        scenicFrameId: `photo_${OCCASION_SCENE.gita_suvichar}`,
      },
    };
  }, [selectedDayInfo, readyFest, cityLabel, stateLabel, stateEn, language, tTithiFromKey, tNakshatra, dailyGita, posterProfile, nowGreeting, dayIsToday]);

  const readyCards = useMemo<ReadyCard[]>(() => {
    const cards: ReadyCard[] = [];
    if (readyFest && readyInputs.festival) {
      cards.push({
        id: 'festival',
        testId: 'studio-ready-festival',
        title: readyFest.name.replace(/\s*\([^)]*\)/g, ''),
        note: readyFest.note || (dayIsToday ? L('ଆଜିର ପର୍ବ', 'आज का त्योहार', "Today's festival") : L('ଏହି ଦିନର ପର୍ବ', 'इस दिन का त्योहार', 'Festival of this day')),
        active: occasion === 'festival' && festivalDateStr === readyFest.iso,
        input: readyInputs.festival,
      });
    }
    cards.push(
      {
        id: 'greeting',
        testId: 'studio-ready-greeting',
        title: getDailyGreetingPreset(nowGreeting).shortLabel[language],
        note: L('ଏହି ସମୟର ଶୁଭେଚ୍ଛା', 'इस समय की शुभकामना', 'For this time of day'),
        active: occasion === 'gita_suvichar' && greetingPicked && dailyGreeting === nowGreeting,
        input: readyInputs.greeting,
      },
      {
        id: 'panchang',
        testId: 'poster-mode-panchang',
        title: dayIsToday ? L('ଆଜିର ପଞ୍ଚାଙ୍ଗ', 'आज का पंचांग', "Today's Panchang") : L('ଏହି ଦିନର ପଞ୍ଚାଙ୍ଗ', 'इस दिन का पंचांग', 'Panchang of this day'),
        note: L('ତିଥି ଓ ସମୟ', 'तिथि और समय', 'Tithi and times'),
        active: occasion === 'panchang',
        free: isAppAllFree() ? undefined : L('ମାଗଣା', 'मुफ़्त', 'Free'),
        input: readyInputs.panchang,
      },
      {
        id: 'gita',
        testId: 'poster-occasion-gita_suvichar',
        title: dayIsToday ? L('ଆଜିର ଗୀତା ଶ୍ଳୋକ', 'आज का गीता श्लोक', "Today's Gita verse") : L('ଗୀତା ଶ୍ଳୋକ', 'गीता श्लोक', 'Gita verse'),
        note: dailyGita.reference,
        active: occasion === 'gita_suvichar' && !greetingPicked,
        input: readyInputs.gita,
      }
    );
    return cards;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyInputs, readyFest, occasion, festivalDateStr, greetingPicked, dailyGreeting, language, nowGreeting, dailyGita, dayIsToday]);

  const pickReady = (id: string, action: 'send' | 'change') => {
    // What is sent is the picture on the card: a photo in its design
    if (isVideoMode) handleSelectFormat('poster_png');
    // Only for this card: the size the user chose stays chosen for the next one
    setPosterShapeState('post');
    const panel: StudioPanel | null = action === 'send' ? null : 'design';
    if (id === 'festival' && readyFest) pickFestivalTile(readyFest, panel);
    else if (id === 'greeting') {
      handleSelectDailyGreeting(nowGreeting);
      openCard(panel);
    } else pickOccasionTile(id === 'gita' ? 'gita_suvichar' : 'panchang', panel);
    setPosterLayout(id === 'gita' ? 'verse' : 'bold');
  };

  /** The Gita reference belongs under the preview only when the verse is on the card. */
  const showsVerse = occasion === 'panchang' || (occasion === 'gita_suvichar' && !greetingPicked);

  const accessPill = (() => {
    if (activeQuota.hasUnlimited) {
      return {
        tone: 'accent' as const,
        icon: <Crown className="w-4 h-4" />,
        text: isAppAllFree()
          ? L('ଏବେ ସବୁ ମାଗଣା', 'अभी सब मुफ़्त', 'All free for now')
          : isPro
          ? L('PRO • ଅସୀମିତ', 'PRO • असीमित', 'PRO • unlimited')
          : statusVipUntil
          ? L('VIP • ଅସୀମିତ', 'VIP • असीमित', 'VIP • unlimited')
          : L('ଅସୀମିତ', 'असीमित', 'Unlimited'),
      };
    }
    if (activeQuota.creditsRemaining > 0 && !shopLocked) {
      const n = formatNumber(activeQuota.creditsRemaining);
      return {
        tone: 'info' as const,
        icon: <Zap className="w-4 h-4" />,
        text: isVideoMode
          ? L(`${n} ଭିଡିଓ ବାକି`, `${n} वीडियो बाकी`, `${n} videos left`)
          : L(`${n} ଫଟୋ ବାକି`, `${n} फ़ोटो बाकी`, `${n} photos left`),
      };
    }
    if (!needsStudioUnlock) {
      return {
        tone: 'good' as const,
        icon: <Sparkles className="w-4 h-4" />,
        text: L('ଏହା ମାଗଣା', 'यह मुफ़्त है', 'This one is free'),
      };
    }
    return {
      tone: 'lock' as const,
      icon: <Lock className="w-4 h-4" />,
      text: L('ନମୁନା • ଖୋଲନ୍ତୁ', 'नमूना • खोलें', 'Preview • unlock'),
    };
  })();

  const pillClass =
    accessPill.tone === 'accent'
      ? 'bg-dj-accent/15 text-dj-accent border-dj-accent/40'
      : accessPill.tone === 'info'
      ? 'bg-dj-info/15 text-dj-info border-dj-info/40'
      : accessPill.tone === 'good'
      ? 'bg-dj-good/15 text-dj-good border-dj-good/40'
      : 'bg-dj-surface-2 text-dj-text border-dj-line';

  const frameList = isVideoMode ? VIDEO_SCENIC_FRAMES : PHOTO_SCENIC_FRAMES;
  const layoutList = POSTER_LAYOUTS.filter((l) => layoutFits(l.id, quietCard));
  const videoStyleList = VIDEO_STYLES.filter((v) => videoStyleFits(v.id, quietCard)).map((v) => v.id);
  const orderedFrames = [...frameList.filter((f) => f.premium), ...frameList.filter((f) => !f.premium)];
  const visibleFrames = scenicFilter === 'all' ? orderedFrames : orderedFrames.filter((f) => f.category === scenicFilter);
  const setActiveFrameId = isVideoMode ? setScenicVideoFrameId : setScenicPhotoFrameId;

  /** Phones show nothing under the card until a part is opened; wide screens start with the designs. */
  const panelCls = (id: StudioPanel) => (step === 2 && panel === id ? '' : step === 2 && panel === null && id === 'design' ? 'hidden md:block' : 'hidden');
  const panelTabs: { id: StudioPanel; name: string; icon: React.ReactNode }[] = [
    {
      id: 'names',
      name: activeMeta.needsVenueTime ? L('ସମୟ-ସ୍ଥାନ', 'समय-जगह', 'Time & place') : L('ନାମ-ଫଟୋ', 'नाम-फ़ोटो', 'Name & photo'),
      icon: <UserPen className="h-6 w-6" aria-hidden="true" />,
    },
    { id: 'design', name: L('ଡିଜାଇନ୍', 'डिज़ाइन', 'Design'), icon: <Palette className="h-6 w-6" aria-hidden="true" /> },
    { id: 'scene', name: L('ଦୃଶ୍ୟ-ରଙ୍ଗ', 'दृश्य-रंग', 'Scene'), icon: <Mountain className="h-6 w-6" aria-hidden="true" /> },
    isVideoMode
      ? { id: 'music', name: L('ସଙ୍ଗୀତ', 'संगीत', 'Music'), icon: <Music className="h-6 w-6" aria-hidden="true" /> }
      : { id: 'size', name: L('ଆକାର', 'आकार', 'Size'), icon: <Scaling className="h-6 w-6" aria-hidden="true" /> },
  ];
  /** Title of an opened part; "Done" (phones) closes it and shows the card large again. */
  const panelHead = (title: React.ReactNode, extra?: React.ReactNode) => (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className={sectionTitle}>{title}</h3>
      <span className="ml-auto flex shrink-0 items-center gap-1.5">
        {extra}
        {panel && (
          <button
            type="button"
            data-testid="studio-panel-done"
            onClick={() => setOpenPanel(null)}
            className="-my-1.5 inline-flex min-h-[2.75rem] cursor-pointer items-center gap-1 rounded-full px-2.5 text-[0.9375rem] font-bold text-dj-accent active:scale-95 md:hidden"
          >
            <Check className="h-5 w-5" aria-hidden="true" />
            {L('ହୋଇଗଲା', 'हो गया', 'Done')}
          </button>
        )}
      </span>
    </div>
  );
  const cardName =
    occasion === 'festival'
      ? L('ପର୍ବ', 'त्योहार', 'Festival')
      : occasion === 'panchang'
      ? L('ପଞ୍ଚାଙ୍ଗ', 'पंचांग', 'Panchang')
      : occasion === 'gita_suvichar' && greetingPicked
      ? getDailyGreetingPreset(dailyGreeting).shortLabel[language]
      : TILE_NAME[occasion]?.[language] ?? (occasion === 'gita_suvichar' ? L('ଗୀତା ଶ୍ଳୋକ', 'गीता श्लोक', 'Gita verse') : activeMeta.label[language]);

  const chip = (active: boolean) =>
    `shrink-0 inline-flex items-center gap-1.5 min-h-[2.75rem] px-3.5 rounded-full border text-sm font-medium cursor-pointer transition-colors active:scale-95 ${
      active
        ? 'bg-dj-accent text-dj-on-accent border-transparent shadow-sm'
        : 'bg-dj-surface border-dj-line text-dj-text hover:bg-dj-surface-2'
    }`;
  const inputCls =
    'w-full min-h-[2.75rem] rounded-xl border border-dj-line bg-dj-bg px-3 text-[0.9375rem] text-dj-text placeholder:text-dj-muted focus:outline-none focus:border-dj-accent';
  const sectionCls = 'rounded-2xl border border-dj-line bg-dj-surface p-3 space-y-2.5';
  const sectionTitle = 'text-[0.9375rem] font-semibold text-dj-text';

  const tileCls = (active: boolean) =>
    `relative overflow-hidden rounded-2xl border text-left cursor-pointer active:scale-[0.98] bg-dj-bg ${
      active ? 'border-dj-accent ring-2 ring-dj-accent/50' : 'border-dj-line'
    }`;

  const occasionNeedsDetails =
    activeMeta.needsCouple || activeMeta.needsRecipient || activeMeta.needsVenueTime || occasion === 'festival';

  const stickyStyle: React.CSSProperties =
    host === 'sheet' ? { bottom: -hostPadBottom } : { bottom: 'var(--dj-bottom-nav-h, 0px)' };

  const selectedMusic = getRoyalMusicTrack(selectedTrackId);
  // Recorded tracks: the published title, artist and source, and what CC0 means in plain words.
  // Promise no more than CC0 gives (nobody can promise a video platform will never flag a track).
  const selectedMusicNote = selectedMusic.credit
    ? `✓ “${selectedMusic.credit.title}” — ${musicCreditLine(selectedMusic.credit)} • ${L(
        'କଳାକାର ସମସ୍ତଙ୍କ ମାଗଣା ବ୍ୟବହାର ପାଇଁ ଦେଇଛନ୍ତି',
        'कलाकार ने सबके मुफ़्त उपयोग हेतु दिया है',
        'free for anyone to use, given by the artist'
      )}`
    : `✓ ${selectedMusic.name[language]} • ${L('ଆପ୍‌ର ନିଜସ୍ୱ ଧୁନ୍', 'ऐप की अपनी धुन', "the app's own tune")}`;

  return (
    <div data-testid="photo-poster-studio" className="flex min-h-full flex-col text-dj-text">
      <div ref={studioTopRef} className="scroll-mt-2" />
      <div className={step === 1 ? 'pb-3' : 'pb-3 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-5 md:items-start'}>
        {/* ── The card: always in sight while it is being changed ── */}
        <div data-testid="studio-preview-col" className={step === 1 ? 'hidden' : 'contents md:sticky md:top-0 md:block md:space-y-3'}>
          <div className="mb-2 flex items-center justify-between gap-2 md:mb-0">
            <h2 data-testid="studio-card-name" className="min-w-0 text-[1.125rem] font-bold leading-snug text-dj-text">{cardName}</h2>
            <button
              type="button"
              data-testid="studio-change-occasion"
              onClick={toOccasions}
              className="inline-flex min-h-[2.75rem] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-dj-line bg-dj-surface px-3.5 text-[0.875rem] font-semibold text-dj-text active:scale-95"
            >
              <LayoutGrid className="h-4 w-4 text-dj-accent" aria-hidden="true" />
              {L('ଅନ୍ୟ ଅବସର', 'दूसरा मौका', 'Other occasion')}
            </button>
          </div>
          <div role="tablist" className="mb-2 grid grid-cols-2 gap-1 rounded-2xl border border-dj-line bg-dj-surface-2 p-1 md:mb-0">
            <button
              type="button"
              role="tab"
              aria-selected={!isVideoMode}
              data-testid="poster-format-png"
              onClick={() => handleSelectFormat('poster_png')}
              className={`min-h-[2.75rem] rounded-xl inline-flex items-center justify-center gap-2 text-[0.9375rem] font-semibold cursor-pointer ${
                !isVideoMode ? 'bg-dj-accent text-dj-on-accent shadow-sm' : 'text-dj-muted'
              }`}
            >
              <ImageIcon className="w-5 h-5" />
              {L('ଫଟୋ', 'फ़ोटो', 'Photo')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isVideoMode}
              data-testid="poster-format-video"
              onClick={() => handleSelectFormat('royal_video_916')}
              className={`min-h-[2.75rem] rounded-xl inline-flex items-center justify-center gap-2 text-[0.9375rem] font-semibold cursor-pointer ${
                isVideoMode ? 'bg-dj-accent text-dj-on-accent shadow-sm' : 'text-dj-muted'
              }`}
            >
              <Film className="w-5 h-5" />
              {L('ଭିଡିଓ', 'वीडियो', 'Video')}
            </button>
          </div>

          <div ref={cardTopRef} className="md:hidden" />
          <div data-testid="studio-card-stage" className="sticky -top-3 z-[9] -mx-3 bg-dj-bg px-3 pb-2 pt-2 sm:-mx-4 sm:px-4 md:static md:mx-0 md:p-0">
          <div className="dj-stage dj-no-capture relative rounded-2xl md:rounded-3xl bg-[#0b1026] p-2 md:p-3 flex flex-col items-center gap-2">
            {isVideoMode ? (
              <>
                <div className={`relative max-w-full md:w-full ${panel ? 'h-[max(9rem,min(34dvh,17rem,calc(100dvh-28rem)))] md:h-auto' : 'h-[clamp(11rem,calc(100dvh-28rem),25rem)] md:h-auto'} md:max-w-[15rem] aspect-[9/16] rounded-xl md:rounded-2xl overflow-hidden border border-white/15 bg-[#2d140c] shadow-xl`}>
                  <canvas
                    ref={videoCanvasRef}
                    width={720}
                    height={1280}
                    data-testid="royal-video-preview-canvas"
                    className="w-full h-full block select-none pointer-events-none"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 text-[0.6875rem] font-semibold text-amber-100">
                    {videoActLabel === 1
                      ? L('ଦୃଶ୍ୟ ୧/୩', 'दृश्य १/३', 'Scene 1/3')
                      : videoActLabel === 2
                      ? L('ଦୃଶ୍ୟ ୨/୩', 'दृश्य २/३', 'Scene 2/3')
                      : L('ଦୃଶ୍ୟ ୩/୩', 'दृश्य ३/३', 'Scene 3/3')}
                  </div>
                </div>
              </>
            ) : (
              <div
                data-testid="poster-preview-frame"
                className={`max-w-full md:w-full ${panel ? 'h-[max(9rem,min(34dvh,17rem,calc(100dvh-28rem)))] md:h-auto' : 'h-[clamp(11rem,calc(100dvh-24rem),25rem)] md:h-auto'} rounded-xl md:rounded-2xl overflow-hidden border border-white/15 bg-[#050738] shadow-xl flex items-center justify-center ${
                  posterShape === 'status'
                    ? 'aspect-[9/16] md:max-w-[15rem]'
                    : 'aspect-[4/5] md:max-w-[21rem]'
                }`}
              >
                {previewDataUrl ? (
                  <img
                    src={previewDataUrl}
                    alt={L('ପୋଷ୍ଟର ନମୁନା', 'पोस्टर का नमूना', 'Poster preview')}
                    draggable={false}
                    className="w-full h-full object-cover select-none pointer-events-none"
                  />
                ) : (
                  <span className="text-sm text-amber-100/80 px-3 text-center">
                    {L('ନମୁନା ତିଆରି ହେଉଛି…', 'नमूना बन रहा है…', 'Making the preview…')}
                  </span>
                )}
              </div>
            )}
            <button
              type="button"
              data-testid="studio-big-btn"
              onClick={() => setBigViewOpen(true)}
              aria-label={L('ବଡ଼ କରି ଦେଖନ୍ତୁ', 'बड़ा करके देखें', 'See it large')}
              className="absolute right-2 top-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/65 text-white active:scale-95"
            >
              <Maximize2 className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {isVideoMode && (
                <div className={`${panel ? 'hidden md:flex' : 'flex'} mt-2 flex-wrap items-center justify-center gap-2`}>
                  <button
                    type="button"
                    onClick={() => setVideoPlaying((p) => !p)}
                    aria-label={videoPlaying ? L('ବିରାମ', 'रोकें', 'Pause') : L('ଚଲାନ୍ତୁ', 'चलाएँ', 'Play')}
                    className="w-11 h-11 rounded-full border border-dj-line bg-dj-surface text-dj-accent flex items-center justify-center cursor-pointer active:scale-95"
                  >
                    {videoPlaying ? <PauseCircle className="w-6 h-6" /> : <PlayCircle className="w-6 h-6" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      videoTimeRef.current = 0;
                      setVideoPlaying(true);
                    }}
                    aria-label={L('ଆରମ୍ଭରୁ ଦେଖନ୍ତୁ', 'शुरू से देखें', 'Play from the start')}
                    className="w-11 h-11 rounded-full border border-dj-line bg-dj-surface text-dj-accent flex items-center justify-center cursor-pointer active:scale-95"
                  >
                    <RotateCcw className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    data-testid="video-live-music-btn"
                    onClick={() => {
                      const nextOn = !videoMusicOn;
                      setVideoMusicOn(nextOn);
                      if (nextOn) {
                        if (startLiveMusicPreview(selectedTrackId, customAudioUrl || undefined)) setMusicPreviewPlaying(true);
                      } else {
                        stopLiveMusicPreview();
                        setMusicPreviewPlaying(false);
                      }
                    }}
                    aria-label={videoMusicOn ? L('ସଙ୍ଗୀତ ବନ୍ଦ', 'संगीत बंद करें', 'Music off') : L('ସଙ୍ଗୀତ ଚାଲୁ', 'संगीत चालू करें', 'Music on')}
                    className={`min-h-[2.75rem] px-3 rounded-full inline-flex items-center gap-1.5 text-sm font-medium cursor-pointer active:scale-95 ${
                      videoMusicOn ? 'border border-dj-good/50 bg-dj-good/10 text-dj-good' : 'border border-dj-line bg-dj-surface text-dj-muted'
                    }`}
                  >
                    {videoMusicOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                    {musicPreviewPlaying ? L('ବାଜୁଛି', 'बज रहा है', 'Playing') : L('ସଙ୍ଗୀତ', 'संगीत', 'Music')}
                  </button>
                </div>
          )}
          <div role="tablist" aria-label={L('କାର୍ଡରେ କଣ ବଦଳାଇବେ', 'कार्ड में क्या बदलना है', 'What to change on the card')} data-testid="studio-panel-tabs" className="mt-2 grid grid-cols-4 gap-1.5">
            {panelTabs.map((t) => {
              const active = panel === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`studio-panel-tab-${t.id}`}
                  onClick={() => setOpenPanel(active ? null : t.id)}
                  className={`relative flex min-h-[3.5rem] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 py-1 active:scale-95 ${
                    active ? 'border-dj-accent bg-dj-accent/15 text-dj-accent ring-1 ring-dj-accent' : `border-dj-line bg-dj-surface text-dj-text ${panel === null && t.id === 'design' ? 'md:border-dj-accent md:text-dj-accent' : ''}`
                  }`}
                >
                  {t.icon}
                  <span className="max-w-full text-center text-[min(0.8125rem,3.3vw)] font-semibold leading-tight">{t.name}</span>
                  {t.id === 'names' && namesMissing && <span data-testid="studio-names-dot" className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-dj-bad" />}
                </button>
              );
            })}
          </div>
          </div>
          {(!isAppAllFree() || showsVerse || !isCardViewingToday) && (
          <div className="flex items-center justify-between gap-2">
            {!isAppAllFree() && (
            <button
              type="button"
              data-testid="poster-open-gate-btn"
              onClick={openUnlockSheet}
              className={`shrink-0 max-w-full inline-flex items-center gap-1.5 min-h-[2.75rem] px-3 rounded-full border text-sm font-semibold cursor-pointer active:scale-95 ${pillClass}`}
            >
              {accessPill.icon}
              <span>{accessPill.text}</span>
            </button>
            )}
            <p data-testid="studio-caption" className="min-w-0 text-[0.8125rem] text-dj-muted leading-snug">
              {headerDate}
              {showsVerse && <> — {dailyGita.reference}</>}
            </p>
          </div>
          )}
        </div>

        {/* ── Controls column ── */}
        <div className="space-y-3 mt-1 md:mt-0">
          <div data-testid="studio-step-occasion" hidden={step !== 1} className="space-y-3">
            <h2 className="text-[1.25rem] font-bold text-dj-text leading-snug px-0.5">
              {L('କେଉଁ ଅବସର ପାଇଁ ପଠାଇବେ?', 'किस मौके के लिए भेजना है?', 'What is the occasion?')}
            </h2>

            <section className="space-y-2">
              <h3 className={`${sectionTitle} px-0.5`}>{dayIsToday ? L('ଆଜି ପାଇଁ ପ୍ରସ୍ତୁତ', 'आज के लिए तैयार', 'Ready for today') : L(`${headerDate} ପାଇଁ ପ୍ରସ୍ତୁତ`, `${headerDate} के लिए तैयार`, `Ready for ${headerDate}`)}</h3>
              <ReadyRow
                cards={readyCards}
                visible={step === 1}
                sendLabel={L('ପଠାନ୍ତୁ', 'भेजें', 'Send')}
                changeLabel={L('ଡିଜାଇନ୍ ବଦଳାନ୍ତୁ', 'डिज़ाइन बदलें', 'Change the design')}
                onPick={pickReady}
              />
            </section>

            <section className={sectionCls}>
              <h3 className={sectionTitle}>{L('ଶୁଭେଚ୍ଛା', 'शुभकामना', 'Greetings of the day')}</h3>
              <div data-testid="daily-greeting-preset-strip" className="grid grid-cols-4 gap-2">
                {DAILY_GREETING_PRESETS.map((gp) => {
                  const active = occasion === 'gita_suvichar' && greetingPicked && dailyGreeting === gp.id;
                  return (
                    <button
                      key={gp.id}
                      type="button"
                      data-testid={`daily-greeting-${gp.id}`}
                      aria-pressed={active}
                      onClick={() => {
                        handleSelectDailyGreeting(gp.id);
                        openCard(null);
                      }}
                      className="min-w-0 cursor-pointer text-center active:scale-95"
                    >
                      <span className={`block aspect-square overflow-hidden rounded-full border-2 md:mx-auto md:max-w-[6.5rem] ${active ? 'border-dj-accent ring-2 ring-dj-accent/50' : 'border-dj-accent/40'}`}>
                        <ScenicThumb frame={frameOfScene(greetingScene(gp.id, stateEn))} className="rounded-none object-cover" />
                      </span>
                      <span className={`mt-1 block text-[min(0.8125rem,3.6vw)] font-semibold leading-tight ${active ? 'text-dj-accent' : 'text-dj-text'}`}>{gp.shortLabel[language]}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section data-testid="studio-festival-strip" className={sectionCls}>
              <h3 className={sectionTitle}>{L('ଆଗାମୀ ପର୍ବ', 'आने वाले पर्व', 'Coming festivals')}</h3>
              <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3 px-3 pb-1">
                {upcomingFests.map((f) => {
                  const pick = toPick(f);
                  return (
                    <button
                      key={`${f.iso}-${f.titleEn}`}
                      type="button"
                      data-testid={`studio-fest-chip-${f.iso}`}
                      aria-pressed={occasion === 'festival' && festivalDateStr === f.iso && festivalNameEn === f.titleEn}
                      onClick={() => pickFestivalTile(pick)}
                      className={`flex w-[8.75rem] shrink-0 flex-col ${tileCls(occasion === 'festival' && festivalDateStr === f.iso && festivalNameEn === f.titleEn)}`}
                    >
                      <span className="relative block h-[5rem] w-full">
                        <ScenicThumb frame={festivalFrame(pick)} className="rounded-none" />
                        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[0.75rem] font-bold text-white">{relativeDay(f.daysAway, f)}</span>
                      </span>
                      <span className="block px-2.5 py-2 text-[0.875rem] font-semibold leading-snug text-dj-text line-clamp-3">{pick.name}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  data-testid="poster-mode-festival"
                  onClick={() => setFestivalSheetOpen(true)}
                  className="flex w-[8.75rem] shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-dj-accent/60 bg-dj-accent/10 px-2 py-3 text-center active:scale-[0.98]"
                >
                  <OccasionEmblem kind="festival" className="h-14 w-14" />
                  <span className="text-[0.875rem] font-bold leading-snug text-dj-text">{L('ବର୍ଷର ସବୁ ପର୍ବ', 'साल के सारे त्योहार', 'All festivals of the year')}</span>
                </button>
              </div>
            </section>

            <section className={sectionCls}>
              <h3 className={sectionTitle}>{L('ବିଶେଷ ଅବସର', 'ख़ास मौके', 'Special occasions')}</h3>
              <div data-testid="royal-occasion-strip" className="grid grid-cols-3 gap-2 md:grid-cols-6">
                {/* No weddings here (owner, 23 Dec 2026): their card and video live on the Marriage Match page */}
                {ROYAL_WISH_OCCASIONS.filter((item) => TILE_NAME[item.id]).map((item) => {
                  const active = occasion === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`poster-occasion-${item.id}`}
                      aria-pressed={active}
                      aria-label={item.label[language]}
                      onClick={() => pickOccasionTile(item.id)}
                      className={`min-w-0 ${tileCls(active)}`}
                    >
                      <span className="relative block h-[4.75rem]">
                        <ScenicThumb frame={sceneOf(OCCASION_SCENE[item.id]) || PHOTO_SCENIC_FRAMES[0]} className="rounded-none" />
                        <span className="absolute inset-0 flex items-center justify-center">
                          <OccasionEmblem kind={item.id as EmblemKind} className="h-[3.5rem] w-[3.5rem]" />
                        </span>
                      </span>
                      <span className="flex min-h-[2.75rem] items-center justify-center px-1 py-1 text-center text-[min(0.8125rem,3.7vw)] font-semibold leading-tight text-dj-text">{TILE_NAME[item.id]?.[language]}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
          <div data-testid="studio-panel-design" className={`space-y-3 ${panelCls('design')}`}>
          {!isVideoMode && (
            <section className={sectionCls}>
              {panelHead(L(`ଡିଜାଇନ୍ ବାଛନ୍ତୁ (${formatNumber(layoutList.length)}ଟି)`, `डिज़ाइन चुनें (${formatNumber(layoutList.length)})`, `Choose a design (${layoutList.length})`))}
              <div
                data-testid="studio-layout-strip"
                className="grid grid-flow-col auto-cols-[6.75rem] gap-2.5 overflow-x-auto no-scrollbar -mx-3 px-3 pb-1 [@media(min-height:880px)]:grid-rows-2 md:mx-0 md:px-0 md:grid-flow-row md:!grid-rows-none md:grid-cols-[repeat(auto-fill,minmax(6.75rem,1fr))]"
              >
                {layoutList.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    data-testid={`studio-layout-${pl.id}`}
                    aria-pressed={posterLayout === pl.id}
                    onClick={() => {
                      setPosterLayout(pl.id);
                      // The full-screen design is made for the Status shape
                      if (pl.id === 'fullstatus') setPosterShapeState('status');
                    }}
                    className="min-w-0 text-center cursor-pointer active:scale-95"
                  >
                    <span
                      className={`block aspect-[4/5] overflow-hidden rounded-xl border-2 bg-[#0b1026] ${
                        posterLayout === pl.id ? 'border-dj-accent ring-2 ring-dj-accent/40' : 'border-dj-line'
                      }`}
                    >
                      {layoutThumbs[pl.id] ? (
                        <img src={layoutThumbs[pl.id]} alt="" draggable={false} className="h-full w-full object-cover" />
                      ) : (
                        <span aria-hidden="true" className="flex h-full items-center justify-center text-2xl motion-safe:animate-pulse">
                          {pl.emoji}
                        </span>
                      )}
                    </span>
                    <span className={`mt-1 block text-[0.8125rem] font-semibold leading-tight ${posterLayout === pl.id ? 'text-dj-accent' : 'text-dj-text'}`}>
                      {pl.label[language]}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* The style changes the whole video, not just its colours */}
          {isVideoMode && (
            <section className={sectionCls}>
              {panelHead(L(`ଭିଡିଓ ଶୈଳୀ ବାଛନ୍ତୁ (${formatNumber(videoStyleList.length)}ଟି)`, `वीडियो की शैली चुनें (${formatNumber(videoStyleList.length)})`, `Choose a video style (${videoStyleList.length})`))}
              <VideoStyleStrip
                styles={videoStyleList}
                value={videoStyle}
                spec={videoBase}
                visible={designsSeen}
                language={language}
                onPick={(id) => {
                  setVideoStyle(id);
                  videoTimeRef.current = 0;
                  setVideoPlaying(true);
                }}
              />
            </section>
          )}

          </div>
          <div data-testid="studio-panel-scene" className={panelCls('scene')}>
          <section className={sectionCls}>
            {panelHead(L('ଦୃଶ୍ୟ ଓ ରଙ୍ଗ', 'दृश्य और रंग', 'Scene & colour'))}
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
              {(
                [
                  ['all', L('ସବୁ', 'सभी', 'All')],
                  ['morning', L('🌅 ପ୍ରଭାତ', '🌅 सुबह', '🌅 Morning')],
                  ['nature', L('🌸 ଫୁଲ-ପକ୍ଷୀ', '🌸 फूल-पक्षी', '🌸 Nature')],
                  ['evening', L('🪔 ସନ୍ଧ୍ୟା', '🪔 शाम', '🪔 Evening')],
                  ['night', L('🌙 ରାତି', '🌙 रात', '🌙 Night')],
                ] as [ScenicCategoryFilter, string][]
              ).map(([cid, label]) => (
                <button key={cid} type="button" onClick={() => setScenicFilter(cid)} className={chip(scenicFilter === cid)}>
                  {label}
                </button>
              ))}
            </div>
            <div
              data-testid={isVideoMode ? 'studio-video-frames-grid' : 'studio-photo-frames-grid'}
              className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1"
            >
              {visibleFrames.map((fr) => {
                const selected = activeFrameId === fr.id;
                return (
                  <button
                    key={fr.id}
                    type="button"
                    data-testid={`scenic-frame-${fr.id}`}
                    aria-pressed={selected}
                    onClick={() => setActiveFrameId(fr.id)}
                    className={`shrink-0 w-[6.5rem] text-left rounded-2xl p-1.5 border cursor-pointer active:scale-95 ${
                      selected ? 'border-dj-accent ring-2 ring-dj-accent/50 bg-dj-accent/10' : 'border-dj-line bg-dj-bg'
                    }`}
                  >
                    <span
                      className="relative block h-16 rounded-xl overflow-hidden"
                      style={{ background: `linear-gradient(160deg, ${fr.palette.skyTop}, ${fr.palette.skyMid}, ${fr.palette.skyBot})` }}
                    >
                      <ScenicThumb frame={fr} />
                      {fr.premium && !isAppAllFree() && (
                        <span
                          data-testid="studio-premium-badge"
                          className="absolute top-1 left-1/2 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/60 text-amber-200 text-[0.6875rem] font-semibold leading-none"
                        >
                          <Crown className="w-3 h-3" />
                          {L('ପ୍ରିମିୟମ୍', 'प्रीमियम', 'Premium')}
                        </span>
                      )}
                    </span>
                    <span className="block mt-1 px-0.5 text-[0.75rem] font-medium text-dj-text leading-tight line-clamp-2 min-h-[2rem]">
                      {fr.label[language]}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1" aria-label={L('ରଙ୍ଗ', 'रंग', 'Colour')}>
              {THEME_SWATCHES.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  data-testid={`poster-theme-${th.id}`}
                  onClick={() => {
                    setPosterTheme(th.id);
                    setScenicPhotoFrameId(th.photoId);
                    setScenicVideoFrameId(th.videoId);
                  }}
                  className={chip(posterTheme === th.id && activeFrameId === (isVideoMode ? th.videoId : th.photoId))}
                >
                  <span className="w-4 h-4 rounded-full border border-white/40" style={{ background: th.dot }} />
                  <span>{th.label[language]}</span>
                </button>
              ))}
            </div>
          </section>

          </div>
          {!isVideoMode && (
            <div data-testid="studio-panel-size" className={panelCls('size')}>
            <section className={sectionCls}>
              {panelHead(L('ଫଟୋର ଆକାର', 'फ़ोटो का आकार', 'Photo size'))}
            <div role="group" aria-label={L('ଫଟୋର ଆକାର', 'फ़ोटो का आकार', 'Photo size')} data-testid="poster-shape" className="grid grid-cols-2 gap-2">
              {([
                ['post', L('ପୋଷ୍ଟ', 'पोस्ट', 'Post'), L('ଚାଟ୍ ଓ ଫିଡ୍ ପାଇଁ', 'चैट व फ़ीड के लिए', 'For chats and feeds')],
                ['status', L('ଷ୍ଟାଟସ୍', 'स्टेटस', 'Status'), L('ପୂରା ସ୍କ୍ରିନ୍', 'पूरी स्क्रीन', 'Full screen')],
              ] as const).map(([id, name, note]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={posterShape === id}
                  data-testid={`poster-shape-${id}`}
                  onClick={() => setPosterShape(id)}
                  className={`min-h-[2.75rem] rounded-xl border-2 px-2 py-1 text-left cursor-pointer active:scale-[0.98] ${
                    posterShape === id ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface-2'
                  }`}
                >
                  <span className="block text-[0.875rem] font-semibold text-dj-text leading-tight">{name}</span>
                  <span className="block text-[0.75rem] text-dj-muted leading-tight">{note}</span>
                </button>
              ))}
            </div>
            </section>
            </div>
          )}
          <div data-testid="studio-panel-names" className={`space-y-3 ${panelCls('names')}`}>
          {occasionNeedsDetails && (
            <section className={sectionCls}>
              {panelHead(L('ବିବରଣୀ', 'विवरण', 'Details'))}

              {askNames && namesMissing && (
                <p data-testid="studio-names-needed" role="alert" className="rounded-xl border border-dj-bad/50 bg-dj-bad/10 px-3 py-2 text-[0.9375rem] font-semibold text-dj-text">
                  {activeMeta.needsCouple
                    ? L('ପଠାଇବା ପୂର୍ବରୁ ଦୁହିଁଙ୍କ ନାମ ଲେଖନ୍ତୁ।', 'भेजने से पहले दोनों के नाम लिखें।', 'Write both names before sending.')
                    : L('ପଠାଇବା ପୂର୍ବରୁ ନାମ ଲେଖନ୍ତୁ।', 'भेजने से पहले नाम लिखें।', 'Write the name before sending.')}
                </p>
              )}

              {occasion === 'festival' && (
                <>
                  <Labelled label={L('କାର୍ଡର ଶୀର୍ଷକ', 'कार्ड का शीर्षक', 'Heading of the card')}>
                    <input
                      type="text"
                      data-testid="poster-festival-title-input"
                      value={customGreetingTitle}
                      maxLength={80}
                      onChange={(e) => setCustomGreetingTitle(e.target.value)}
                      placeholder={activeMeta.defaultHeadline[language]}
                      className={inputCls}
                    />
                  </Labelled>
                  <button
                    type="button"
                    data-testid="studio-change-festival"
                    onClick={() => setFestivalSheetOpen(true)}
                    className="inline-flex min-h-[2.75rem] cursor-pointer items-center gap-1.5 rounded-full border border-dj-line bg-dj-bg px-3.5 text-sm font-medium text-dj-text"
                  >
                    <CalendarDays className="w-4 h-4 text-dj-accent" />
                    {festivalDateStr ? L('ଅନ୍ୟ ପର୍ବ ବାଛନ୍ତୁ', 'दूसरा त्योहार चुनें', 'Pick another festival') : L('ପର୍ବ ବାଛନ୍ତୁ', 'त्योहार चुनें', 'Pick the festival')}
                  </button>
                </>
              )}

              {activeMeta.needsCouple && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <NamedPerson
                    language={language}
                    value={partnerOneName}
                    onChange={setPartnerOneName}
                    maxLength={NAME_MAX}
                    label={coupleNameHint(occasion, 1, language)}
                    inputTestId="poster-partner1-input"
                    micTestId="poster-partner1-mic"
                  />
                  <NamedPerson
                    language={language}
                    value={partnerTwoName}
                    onChange={setPartnerTwoName}
                    maxLength={NAME_MAX}
                    label={coupleNameHint(occasion, 2, language)}
                    inputTestId="poster-partner2-input"
                    micTestId="poster-partner2-mic"
                  />
                  <Labelled label={L('ହ୍ୟାସଟ୍ୟାଗ୍ (ଇଚ୍ଛାଧୀନ)', 'हैशटैग (वैकल्पिक)', 'Hashtag (optional)')} className="sm:col-span-2">
                    <input type="text" value={eventHashtag} maxLength={40} onChange={(e) => setEventHashtag(e.target.value)} placeholder="#" className={inputCls} />
                  </Labelled>
                </div>
              )}

              {activeMeta.needsRecipient && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <NamedPerson
                    language={language}
                    value={recipientName}
                    onChange={setRecipientName}
                    maxLength={NAME_MAX}
                    label={
                      occasion === 'birthday'
                        ? L('ଯାହାଙ୍କ ଜନ୍ମଦିନ, ତାଙ୍କ ନାମ', 'जिनका जन्मदिन है, उनका नाम', 'Birthday person’s name')
                        : occasion === 'shraddhanjali'
                        ? L('ଦିବଙ୍ଗତ ବ୍ୟକ୍ତିଙ୍କ ନାମ', 'दिवंगत आत्मा का नाम', 'Name of the departed')
                        : L('ବ୍ୟକ୍ତି / ଶିଶୁଙ୍କ ନାମ', 'व्यक्ति / शिशु का नाम', 'Person / child name')
                    }
                    inputTestId="poster-recipient-input"
                    micTestId="poster-recipient-mic"
                  />
                  <Labelled label={L('ଶୀର୍ଷକ ବଦଳାନ୍ତୁ (ଇଚ୍ଛାଧୀନ)', 'शीर्षक बदलें (वैकल्पिक)', 'Change the heading (optional)')}>
                    <input
                      type="text"
                      value={customGreetingTitle}
                      maxLength={80}
                      onChange={(e) => setCustomGreetingTitle(e.target.value)}
                      placeholder={activeMeta.defaultHeadline[language]}
                      className={inputCls}
                    />
                  </Labelled>
                </div>
              )}

              {activeMeta.needsVenueTime && (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <Labelled label={L('ତାରିଖ', 'तारीख़', 'Date')}>
                      <input
                        type="date"
                        value={eventDateStr}
                        onChange={(e) => e.target.value && setEventDateStr(e.target.value)}
                        aria-label={L('ତାରିଖ', 'तारीख़', 'Date')}
                        className={inputCls}
                      />
                    </Labelled>
                    <Labelled label={L('ସମୟ (ଇଚ୍ଛାଧୀନ)', 'समय (वैकल्पिक)', 'Time (optional)')}>
                      <input
                        type="text"
                        data-testid="poster-time-input"
                        value={eventTimeStr}
                        maxLength={40}
                        onChange={(e) => setEventTimeStr(e.target.value)}
                        placeholder={L('ଯଥା: ସକାଳ ୧୦:୩୦', 'जैसे: सुबह 10:30', 'e.g. 10:30 AM')}
                        className={inputCls}
                      />
                    </Labelled>
                    <Labelled label={L('ସ୍ଥାନ / ଠିକଣା', 'स्थान / पता', 'Venue / address')}>
                      <input
                        type="text"
                        data-testid="poster-venue-input"
                        value={eventVenue}
                        maxLength={120}
                        onChange={(e) => setEventVenue(e.target.value)}
                        className={inputCls}
                      />
                    </Labelled>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={(() => {
                        const startYmd = eventDateStr.replace(/-/g, '');
                        const p = parseIsoDate(eventDateStr);
                        const endYmd = p
                          ? (() => {
                              const nd = new Date(p.y, p.m - 1, p.d + 1);
                              return `${nd.getFullYear()}${String(nd.getMonth() + 1).padStart(2, '0')}${String(nd.getDate()).padStart(2, '0')}`;
                            })()
                          : startYmd;
                        return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                          (customGreetingTitle || activeMeta.defaultHeadline[language]) +
                            (partnerOneName || partnerTwoName ? ` (${[partnerOneName, partnerTwoName].filter((x) => x.trim()).join(' & ')})` : '')
                        )}&dates=${startYmd}/${endYmd}&location=${encodeURIComponent(eventVenue || `${cityLabel}, ${stateLabel}`)}`;
                      })()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[2.75rem] px-3 rounded-full border border-dj-line bg-dj-bg text-sm font-medium text-dj-text"
                    >
                      <CalendarDays className="w-4 h-4 text-dj-accent" />
                      {L('କ୍ୟାଲେଣ୍ଡରରେ ରଖନ୍ତୁ', 'कैलेंडर में जोड़ें', 'Add to calendar')}
                    </a>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(eventVenue || `${cityLabel}, ${stateLabel}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[2.75rem] px-3 rounded-full border border-dj-line bg-dj-bg text-sm font-medium text-dj-text"
                    >
                      <MapPin className="w-4 h-4 text-dj-accent" />
                      {L('ମାନଚିତ୍ରରେ ଦେଖନ୍ତୁ', 'नक्शे में देखें', 'Open in maps')}
                    </a>
                  </div>
                </div>
              )}

              {occasion !== 'panchang' && occasion !== 'gita_suvichar' && (
                <Labelled label={L('ନିଜ ଶୁଭେଚ୍ଛା ସନ୍ଦେଶ (ଇଚ୍ଛାଧୀନ)', 'अपना संदेश (वैकल्पिक)', 'Your own message (optional)')}>
                  <input
                    type="text"
                    value={customGreetingBlessing}
                    maxLength={220}
                    onChange={(e) => setCustomGreetingBlessing(e.target.value)}
                  placeholder={activeMeta.defaultBlessing[language]}
                    className={inputCls}
                  />
                </Labelled>
              )}

              {(activeMeta.needsRecipient || activeMeta.needsCouple) && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 min-h-[2.75rem] px-3.5 rounded-full border border-dj-line bg-dj-bg text-sm font-medium text-dj-text cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-dj-accent" />
                    {recipientPhotoDataUrl
                      ? L('ଫଟୋ ବଦଳାନ୍ତୁ', 'फ़ोटो बदलें', 'Change photo')
                      : activeMeta.needsCouple
                      ? L('ଯୋଡ଼ିଙ୍କ ଫଟୋ', 'जोड़े की फ़ोटो', 'Couple photo')
                      : L('ତାଙ୍କ ଫଟୋ', 'उनकी फ़ोटो', 'Their photo')}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleRecipientPhotoUpload(e)} />
                  </label>
                  {recipientPhotoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setRecipientPhotoDataUrl('')}
                      aria-label={L('ଫଟୋ ହଟାନ୍ତୁ', 'फ़ोटो हटाएँ', 'Remove photo')}
                      className="w-11 h-11 rounded-full border border-dj-line bg-dj-bg text-dj-bad flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
              {photoProblem === 'recipient' && (
                <p role="alert" data-testid="studio-photo-problem" className="text-[0.875rem] text-dj-bad">
                  {L('ଏହି ଫଟୋ ଖୋଲିଲା ନାହିଁ। ଆଉ ଏକ ଫଟୋ (JPG କିମ୍ବା PNG) ବାଛନ୍ତୁ।', 'यह फ़ोटो नहीं खुली। कोई दूसरी फ़ोटो (JPG या PNG) चुनें।', 'This photo could not be opened. Please pick another one (JPG or PNG).')}
                </p>
              )}
            </section>
          )}

          <section className={sectionCls}>
            {occasionNeedsDetails ? <h3 className={sectionTitle}>{L('କିଏ ପଠାଉଛନ୍ତି? (ଇଚ୍ଛାଧୀନ)', 'कौन भेज रहा है? (वैकल्पिक)', 'Who is sending it? (optional)')}</h3> : panelHead(L('କିଏ ପଠାଉଛନ୍ତି? (ଇଚ୍ଛାଧୀନ)', 'कौन भेज रहा है? (वैकल्पिक)', 'Who is sending it? (optional)'))}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Labelled label={L('ନାମ / ପରିବାର / ଦୋକାନ', 'नाम / परिवार / दुकान', 'Name / family / shop')}>
                <input
                  type="text"
                  data-testid="poster-sender-name-input"
                  value={posterProfile.senderName}
                  maxLength={60}
                  onChange={(e) => updatePosterProfile({ senderName: e.target.value })}
                  className={inputCls}
                />
              </Labelled>
              <Labelled label={L('ମୋବାଇଲ୍ / ସହର', 'मोबाइल / शहर', 'Mobile / city')}>
                <input
                  type="text"
                  data-testid="poster-sender-sub-input"
                  value={posterProfile.senderSubtitle}
                  maxLength={60}
                  onChange={(e) => updatePosterProfile({ senderSubtitle: e.target.value })}
                  className={inputCls}
                />
              </Labelled>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 min-h-[2.75rem] px-3.5 rounded-full border border-dj-line bg-dj-bg text-sm font-medium text-dj-text cursor-pointer">
                <ImagePlus className="w-4 h-4 text-dj-accent" />
                {posterProfile.photoDataUrl
                  ? L('ନିଜ ଫଟୋ ବଦଳାନ୍ତୁ', 'अपनी फ़ोटो बदलें', 'Change your photo')
                  : L('ନିଜ ଫଟୋ / ଲୋଗୋ', 'अपनी फ़ोटो / लोगो', 'Your photo / logo')}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleSenderPhotoUpload(e)} />
              </label>
              {posterProfile.photoDataUrl && (
                <button
                  type="button"
                  onClick={() => updatePosterProfile({ photoDataUrl: '' })}
                  className="inline-flex items-center gap-1 min-h-[2.75rem] px-3 rounded-full border border-dj-line bg-dj-bg text-sm font-medium text-dj-bad cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  {L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}
                </button>
              )}
            </div>
              {photoProblem === 'sender' && (
                <p role="alert" data-testid="studio-photo-problem" className="text-[0.875rem] text-dj-bad">
                  {L('ଏହି ଫଟୋ ଖୋଲିଲା ନାହିଁ। ଆଉ ଏକ ଫଟୋ (JPG କିମ୍ବା PNG) ବାଛନ୍ତୁ।', 'यह फ़ोटो नहीं खुली। कोई दूसरी फ़ोटो (JPG या PNG) चुनें।', 'This photo could not be opened. Please pick another one (JPG or PNG).')}
                </p>
              )}
            {!isAppAllFree() && (<p className="text-[0.8125rem] text-dj-muted">
              {L(
                'ନାମ ଓ ଫଟୋ ଥିବା ପୋଷ୍ଟର ଶୁଭ ପ୍ୟାକ୍, VIP କିମ୍ବା ବିଜ୍ଞାପନ ଦେଖି ମିଳେ।',
                'नाम और फ़ोटो वाला पोस्टर शुभ पैक, VIP या विज्ञापन देखकर मिलता है।',
                'Posters with your name and photo come with the Shubh Pack, VIP, or by watching an ad.'
              )}
            </p>)}
          </section>

          </div>
          {isVideoMode && (
            <section data-testid="royal-music-picker" className={`${sectionCls} ${panelCls('music')}`}>
              {panelHead(
                L('ସଙ୍ଗୀତ', 'संगीत', 'Music'),
                <button
                  type="button"
                  data-testid="music-preview-toggle-btn"
                  onClick={handleToggleLiveMusicAudition}
                  className={chip(musicPreviewPlaying)}
                >
                  {musicPreviewPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  {musicPreviewPlaying ? L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Listen')}
                </button>
              )}
              <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
                {MUSIC_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`music-cat-${cat.id}`}
                    onClick={() => {
                      setMusicCategory(cat.id);
                      if (cat.id !== 'all') {
                        const current = STUDIO_MUSIC_TRACKS.find((t) => t.id === selectedTrackId);
                        if (!current || current.category !== cat.id) {
                          const first = STUDIO_MUSIC_TRACKS.find((t) => t.category === cat.id);
                          if (first) {
                            setSelectedTrackId(first.id);
                            prepareOriginalMusicTrack(first.id);
                          }
                        }
                      }
                    }}
                    className={chip(musicCategory === cat.id)}
                  >
                    {cat.emoji} {cat.label[language]}
                  </button>
                ))}
              </div>
              <select
                data-testid="royal-music-select"
                value={selectedTrackId}
                aria-label={L('ଗୀତ ବାଛନ୍ତୁ', 'गाना चुनें', 'Choose a track')}
                onChange={(e) => {
                  const nextId = e.target.value;
                  clearCustomAudio();
                  setSelectedTrackId(nextId);
                  setVideoMusicOn(true);
                  if (startLiveMusicPreview(nextId)) setMusicPreviewPlaying(true);
                }}
                className={`${inputCls} cursor-pointer`}
              >
                {(musicCategory === 'all'
                  ? STUDIO_MUSIC_TRACKS
                  : STUDIO_MUSIC_TRACKS.filter((t) => t.category === musicCategory)
                ).map((tr, i) => (
                  <option key={tr.id} value={tr.id}>
                    {formatNumber(i + 1)}. {tr.name[language]} — {tr.moodTag[language]}
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="status-studio-audio-input"
                  data-testid="custom-audio-upload-label"
                  className="inline-flex items-center gap-1.5 min-h-[2.75rem] px-3.5 rounded-full border border-dj-line bg-dj-bg text-sm font-medium text-dj-text cursor-pointer"
                >
                  <Music className="w-4 h-4 text-dj-accent" />
                  {customAudioName
                    ? L('ଗୀତ ବଦଳାନ୍ତୁ', 'गाना बदलें', 'Change song')
                    : L('ଫୋନରୁ ଗୀତ', 'फ़ोन से गाना', 'Song from phone')}
                  <input
                    id="status-studio-audio-input"
                    type="file"
                    data-testid="custom-audio-file-input"
                    accept="audio/*,.mp3,.m4a,.wav,.ogg"
                    onChange={handleCustomAudioUpload}
                    className="hidden"
                  />
                </label>
                {customAudioName && (
                  <button
                    type="button"
                    data-testid="clear-custom-audio-btn"
                    onClick={clearCustomAudio}
                    className="inline-flex items-center gap-1 min-h-[2.75rem] px-3 rounded-full border border-dj-line bg-dj-bg text-sm font-medium text-dj-bad cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    {L('ହଟାନ୍ତୁ', 'हटाएँ', 'Remove')}
                  </button>
                )}
              </div>
              <p data-testid="studio-music-note" className="text-[0.8125rem] text-dj-muted leading-snug break-words">
                {customAudioName
                  ? `✓ ${customAudioName}`
                  : musicPreparing && isOriginalMusicTrackId(selectedTrackId)
                  ? `♪ ${L('ଧୁନ୍ ପ୍ରସ୍ତୁତ ହେଉଛି…', 'धुन तैयार हो रही है…', 'Preparing the tune…')}`
                  : selectedMusicNote}
              </p>
            </section>
          )}

          <div data-testid="studio-step-send" hidden={step !== 2 || Boolean(panel)} className="space-y-3">
          {needsStudioUnlock && (
            <section data-testid="poster-unlock-strip" className="rounded-2xl border-2 border-dj-accent/60 bg-dj-accent/10 p-3 space-y-2.5 dj-gloss">
              <p className="text-[0.9375rem] font-semibold text-dj-text inline-flex items-start gap-2">
                <Lock className="w-5 h-5 text-dj-accent shrink-0 mt-0.5" />
                <span>
                  {unlockReason === 'premium_design'
                    ? L('ଏହା ପ୍ରିମିୟମ୍ ଡିଜାଇନ୍ — ଏବେ ନମୁନା ଦେଖାଯାଉଛି।', 'यह प्रीमियम डिज़ाइन है — अभी नमूना दिख रहा है।', 'This is a premium design — you are seeing a preview.')
                    : isVideoMode
                    ? L('ଭିଡିଓ ଏବେ ନମୁନା — ଖୋଲିଲେ ବିନା ଛାପରେ ପଠାନ୍ତୁ।', 'वीडियो अभी नमूना है — खोलकर बिना ठप्पे के भेजें।', 'The video is a preview — unlock to send it without the stamp.')
                    : L('ପୋଷ୍ଟର ଏବେ ନମୁନା — ଖୋଲିଲେ ବିନା ଛାପରେ ପଠାନ୍ତୁ।', 'पोस्टर अभी नमूना है — खोलकर बिना ठप्पे के भेजें।', 'The poster is a preview — unlock to send it without the stamp.')}
                </span>
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  data-testid="poster-ad-unlock-btn"
                  onClick={() => (shopLocked ? openUnlockSheet() : setAdModalOpen(true))}
                  className="min-h-[3rem] rounded-xl bg-dj-surface border border-dj-line px-2 text-[0.8125rem] font-semibold text-dj-text inline-flex flex-col items-center justify-center cursor-pointer active:scale-95"
                >
                  <PlayCircle className="w-4 h-4 text-dj-good" />
                  {L('ବିଜ୍ଞାପନ = ମାଗଣା', 'विज्ञापन = मुफ़्त', 'Ad = free')}
                </button>
                <button
                  type="button"
                  data-testid="poster-buy-pack-btn"
                  disabled={buyBusy !== 'none'}
                  onClick={() => (shopLocked ? openUnlockSheet() : void handleBuy('status_pack_21'))}
                  className="min-h-[3rem] rounded-xl bg-dj-surface border border-dj-line px-2 text-[0.8125rem] font-semibold text-dj-text inline-flex flex-col items-center justify-center cursor-pointer active:scale-95 disabled:opacity-60"
                >
                  <span>{buyBusy === 'status_pack_21' ? '…' : priceForSku('status_pack_21')}</span>
                  <span className="text-[0.6875rem] font-medium text-dj-muted">{L('ଶୁଭ ପ୍ୟାକ୍', 'शुभ पैक', 'Shubh Pack')}</span>
                </button>
                <button
                  type="button"
                  data-testid="poster-buy-vip-btn"
                  disabled={buyBusy !== 'none'}
                  onClick={openUnlockSheet}
                  className="min-h-[3rem] rounded-xl bg-dj-accent text-dj-on-accent px-2 text-[0.8125rem] font-semibold inline-flex flex-col items-center justify-center cursor-pointer active:scale-95 disabled:opacity-60"
                >
                  <span>{L(`${priceForSku('status_vip_3m_101')} ରୁ`, `${priceForSku('status_vip_3m_101')} से`, `From ${priceForSku('status_vip_3m_101')}`)}</span>
                  <span className="text-[0.6875rem] font-medium opacity-90">{L('VIP • ଅସୀମିତ', 'VIP • असीमित', 'VIP • unlimited')}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={openUnlockSheet}
                className="w-full min-h-[2.75rem] text-sm font-semibold text-dj-accent cursor-pointer"
              >
                {L('ସବୁ ବିକଳ୍ପ ଦେଖନ୍ତୁ', 'सारे विकल्प देखें', 'See all options')}
              </button>
            </section>
          )}

          </div>
        </div>
      </div>

      {/* ── Sticky actions ── */}
      {step === 1 && cardMade && (
        <div data-testid="studio-resume-bar" className="sticky z-10 -mx-3 sm:-mx-4 mt-auto px-3 sm:px-4 py-3 bg-dj-bg border-t border-dj-line" style={stickyStyle}>
          <button
            type="button"
            data-testid="studio-resume-btn"
            onClick={() => openCard(null)}
            className="flex w-full min-h-[3rem] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-dj-accent bg-dj-surface text-[0.9375rem] font-semibold text-dj-accent active:scale-[0.98]"
          >
            {L('ମୋ କାର୍ଡକୁ ଫେରନ୍ତୁ', 'अपने कार्ड पर लौटें', 'Back to my card')}: {cardName}
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div
        data-testid="studio-send-bar"
        hidden={step !== 2}
        className="sticky z-10 -mx-3 sm:-mx-4 mt-auto space-y-2 px-3 sm:px-4 py-3 bg-dj-bg border-t border-dj-line"
        style={stickyStyle}
      >
          {videoExportPct > 0 && (
            <div className="space-y-1" role="progressbar" aria-valuenow={videoExportPct} aria-valuemin={0} aria-valuemax={100}>
              <div className="w-full h-2 rounded-full bg-dj-surface-2 overflow-hidden">
                <div className="h-full bg-dj-accent transition-all duration-150" style={{ width: `${videoExportPct}%` }} />
              </div>
              <p className="text-[0.8125rem] font-medium text-dj-muted">
                {L(`ଭିଡିଓ: ${formatNumber(videoExportPct)}%`, `वीडियो: ${formatNumber(videoExportPct)}%`, `Video: ${videoExportPct}%`)}
              </p>
            </div>
          )}

          {statusFeedback && (
            <p role="status" className="text-[0.875rem] font-semibold leading-snug text-dj-good">
              {statusFeedback}
            </p>
          )}
        <div className="flex gap-2">
        {isVideoMode ? (
          <>
            <button
              type="button"
              data-testid="royal-video-share-btn"
              disabled={statusBusy !== 'none'}
              onClick={() => void handleExportVideo('share')}
              className="flex-1 min-h-[3rem] rounded-2xl bg-dj-accent text-dj-on-accent text-[0.9375rem] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-60"
            >
              <Share2 className="w-5 h-5" />
              <span className="flex min-w-0 flex-col items-start leading-tight">
                <span className="text-[min(1rem,4.6vw)] font-bold">{statusBusy === 'video_share' ? L('ଭିଡିଓ ତିଆରି ହେଉଛି…', 'वीडियो बन रहा है…', 'Making video…') : L('ଭିଡିଓ ପଠାନ୍ତୁ', 'वीडियो भेजें', 'Send the video')}</span>
                <span className="max-w-full truncate text-[min(0.6875rem,3.1vw)] font-medium opacity-90">WhatsApp, Telegram, Gmail…</span>
              </span>
            </button>
            <button
              type="button"
              data-testid="royal-video-download-btn"
              disabled={statusBusy !== 'none'}
              onClick={() => void handleExportVideo('download')}
              aria-label={L('ଭିଡିଓ ସେଭ୍ କରନ୍ତୁ', 'वीडियो सेव करें', 'Save video')}
              className="min-h-[3.25rem] min-w-[3.75rem] px-2 rounded-2xl border border-dj-line bg-dj-surface text-dj-text font-semibold inline-flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-[0.98] disabled:opacity-60"
            >
              <Download className="w-5 h-5" />
              <span className="text-[0.75rem] leading-none">
                {statusBusy === 'video_download' ? L('ସେଭ୍…', 'सेव…', 'Saving…') : L('ସେଭ୍', 'सेव', 'Save')}
              </span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              data-testid="status-card-share-btn"
              disabled={statusBusy !== 'none'}
              onClick={() => void handleSharePoster()}
              className="flex-1 min-h-[3rem] rounded-2xl bg-dj-accent text-dj-on-accent text-[0.9375rem] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-60"
            >
              <Share2 className="w-5 h-5" />
              <span className="flex min-w-0 flex-col items-start leading-tight">
                <span className="text-[min(1rem,4.6vw)] font-bold">{statusBusy === 'share' ? L('ତିଆରି ହେଉଛି…', 'बन रहा है…', 'Preparing…') : L('ଫଟୋ ପଠାନ୍ତୁ', 'फ़ोटो भेजें', 'Send the photo')}</span>
                <span className="max-w-full truncate text-[min(0.6875rem,3.1vw)] font-medium opacity-90">WhatsApp, Telegram, Gmail…</span>
              </span>
            </button>
            <button
              type="button"
              data-testid="status-card-download-btn"
              disabled={statusBusy !== 'none'}
              onClick={() => void handleDownloadPoster()}
              aria-label={L('ଫୋନରେ ସେଭ୍ କରନ୍ତୁ', 'फ़ोन में सेव करें', 'Save to phone')}
              className="min-h-[3.25rem] min-w-[3.75rem] px-2 rounded-2xl border border-dj-line bg-dj-surface text-dj-text font-semibold inline-flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-[0.98] disabled:opacity-60"
            >
              <Download className="w-5 h-5" />
              <span className="text-[0.75rem] leading-none">
                {statusBusy === 'download' ? L('ସେଭ୍…', 'सेव…', 'Saving…') : L('ସେଭ୍', 'सेव', 'Save')}
              </span>
            </button>
          </>
        )}
        </div>
      </div>

      <FestivalPickerSheet
        open={festivalSheetOpen}
        onClose={() => setFestivalSheetOpen(false)}
        onPick={(f) => {
          setFestivalSheetOpen(false);
          pickFestivalTile(f, step === 2 ? openPanel : null);
        }}
        place={{ lat, lon, editionId, stateEn }}
        cityLabel={cityLabel}
      />
      <BigView
        open={bigViewOpen}
        onClose={closeBigView}
        imageUrl={previewDataUrl}
        videoCanvas={videoCanvasRef}
        isVideo={isVideoMode}
        title={L('ବଡ଼ କରି ଦେଖନ୍ତୁ', 'बड़ा करके देखें', 'See it large')}
        closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
      />

      <StatusStudioUnlockSheet
        open={unlockSheetOpen}
        mode={isVideoMode ? 'video' : 'poster'}
        reason={unlockReason}
        busySku={buyBusy}
        posterCredits={posterQuota.creditsRemaining}
        videoCredits={videoQuota.creditsRemaining}
        packUntil={entitlementService.getShubhPackUntil()}
        onClose={() => setUnlockSheetOpen(false)}
        onWithoutShop={() => {
          updatePosterProfile({ senderName: withoutNumber(posterProfile.senderName), senderSubtitle: withoutNumber(posterProfile.senderSubtitle) });
          if (posterLayout === 'shop') setPosterLayout('bold');
          setUnlockSheetOpen(false);
        }}
        onWatchAd={() => {
          setUnlockSheetOpen(false);
          setAdModalOpen(true);
        }}
        onBuy={(sku) => void handleBuy(sku)}
        onOpenProPlans={() => {
          setUnlockSheetOpen(false);
          entitlementService.openModal({ tab: 'plans', focusSku: 'pro_12m_999' });
        }}
      />

      <RewardedAdModal
        open={adModalOpen}
        passKey={isVideoMode ? 'video_single_ad_reward' : 'poster_single_ad_reward'}
        rewardKind="one_item"
        rewardTitle={
          isVideoMode
            ? L('୧ଟି ଭିଡିଓ ମାଗଣା', '१ वीडियो मुफ़्त', '1 free video')
            : L('୧ଟି ଫଟୋ ମାଗଣା', '१ फ़ोटो मुफ़्त', '1 free photo')
        }
        onClose={() => setAdModalOpen(false)}
        onUnlocked={() => {
          if (isVideoMode) entitlementService.grantVideoStudioAdCredit(1);
          else entitlementService.grantPosterStudioAdCredit(1);
          setAdModalOpen(false);
          setStatusFeedback(
            L(
              '✓ ୧ଟି ମାଗଣା ମିଳିଲା — ଏବେ ପଠାନ୍ତୁ କିମ୍ବା ସେଭ୍ କରନ୍ତୁ।',
              '✓ १ मुफ़्त मिल गया — अब भेजें या सेव करें।',
              '✓ You got 1 free — send or save it now.'
            )
          );
        }}
      />
    </div>
  );
};
