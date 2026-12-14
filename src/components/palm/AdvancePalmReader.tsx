import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useI18n } from '../../localization/i18n';
import {
  judgeRekha,
  RekhaKey,
  RekhaObs,
  PalmLang,
  REKHA_TITLES,
  REKHA_SHLOKA,
  REKHA_GRAHA,
  REKHA_MANTRA,
} from './palmShastra1';
import {
  judgeParvat,
  judgeHasta,
  overallNirnaya,
  detectSamudrikaYogas,
  AUSPICIOUS_CHINHAS,
  PARVAT_SHLOKA,
  ParvatKey,
  ParvatObs,
  HastaType,
  AnguliTip,
  PARVAT_T,
} from './palmShastra2';
import { analyzePalmImage, toRekhaObs, AutoPalm } from './palmAutoScan';
import { Palm3D } from './PalmHero3D';
import { usePalmStorage } from './usePalmStorage';
import { useToast } from '../../components/ui/useToast';
import {
  FREE_PALM_REKHA_KEYS,
  computeCouplePalmCompatibility,
  computeLifeQuestionInsights,
  computePalmKundaliCrossCheck,
  getHandGenderContext,
  isFreePalmRekha,
  type PalmGender,
  type PalmHandSide,
} from './palmShastraPro';
import { ViralPalmCardModal } from './ViralPalmCardModal';
import { PalmPatrikaPdfModal } from './PalmPatrikaPdfModal';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import {
  ALL_30_ODISHA_DISTRICTS,
  LOCATION_CHANGED_EVENT,
  getSavedUserLocation,
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import {
  Camera,
  Upload,
  Sparkles,
  Share2,
  Download,
  CheckCircle2,
  Shield,
  Scroll,
  Eye,
  Sliders,
  History,
  Flame,
  Layers,
  Hand,
  Compass,
  BookOpen,
  Activity,
  Award,
  Lock,
  Crown,
  MapPin,
  Users,
  FileText,
} from 'lucide-react';

const MARK_T: Record<string, Record<PalmLang, string>> = {
  cross: { or: 'କ୍ରସ୍ (+)', hi: 'क्रॉस (+)', en: 'Cross (+)' },
  star: { or: 'ତାରା (★)', hi: 'तारा (★)', en: 'Star (★)' },
  island: { or: 'ଦ୍ୱୀପ (⬭)', hi: 'द्वीप (⬭)', en: 'Island (⬭)' },
  triangle: { or: 'ତ୍ରିକୋଣ (▲)', hi: 'त्रिकोण (▲)', en: 'Triangle (▲)' },
  square: { or: 'ଚତୁର୍ଭୁଜ (■)', hi: 'चतुर्भुज (■)', en: 'Square (■)' },
  dot: { or: 'ବିନ୍ଦୁ (•)', hi: 'बिंदु (•)', en: 'Dot (•)' },
  chain: { or: 'ଶୃଙ୍ଖଳ (☍)', hi: 'शृंखला (☍)', en: 'Chain (☍)' },
  fork: { or: 'ଦ୍ୱିଶାଖା (⑂)', hi: 'द्विशाखा (⑂)', en: 'Fork (⑂)' },
};

const REKHA_KEYS: RekhaKey[] = ['ayu', 'buddhi', 'hridaya', 'bhagya', 'surya', 'vivaha', 'swasthya'];
const PARVAT_KEYS: ParvatKey[] = [
  'guru',
  'shani',
  'surya',
  'budha',
  'mangalPos',
  'mangalNeg',
  'chandra',
  'shukra',
  'ketuRahu',
];
const MARKS = ['cross', 'star', 'island', 'triangle', 'square', 'dot', 'chain', 'fork'];

const PLANET_META: Record<
  ParvatKey,
  { symbol: string; color: string; labelOr: string; labelHi: string; labelEn: string }
> = {
  guru: { symbol: '♃', color: '#eab308', labelOr: 'ବୃହସ୍ପତି (ଗୁରୁ)', labelHi: 'बृहस्पति (गुरु)', labelEn: 'Jupiter' },
  shani: { symbol: '♄', color: '#38bdf8', labelOr: 'ଶନି ଦେବ', labelHi: 'शनि देव', labelEn: 'Saturn' },
  surya: { symbol: '☉', color: '#f59e0b', labelOr: 'ସୂର୍ଯ୍ୟ ଦେବ', labelHi: 'सूर्य देव', labelEn: 'Sun' },
  budha: { symbol: '☿', color: '#10b981', labelOr: 'ବୁଧ ଗ୍ରହ', labelHi: 'बुध ग्रह', labelEn: 'Mercury' },
  mangalPos: { symbol: '♂+', color: '#ef4444', labelOr: 'ଉଚ୍ଚ ମଙ୍ଗଳ', labelHi: 'उच्च मंगल', labelEn: 'Upper Mars' },
  mangalNeg: { symbol: '♂-', color: '#f97316', labelOr: 'ନୀଚ ମଙ୍ଗଳ', labelHi: 'निम्न मंगल', labelEn: 'Lower Mars' },
  chandra: { symbol: '☽', color: '#c084fc', labelOr: 'ଚନ୍ଦ୍ର ଦେବ', labelHi: 'चन्द्र देव', labelEn: 'Moon' },
  shukra: { symbol: '♀', color: '#f43f5e', labelOr: 'ଶୁକ୍ର ଗ୍ରହ', labelHi: 'शुक्र ग्रह', labelEn: 'Venus' },
  ketuRahu: { symbol: '☊☋', color: '#94a3b8', labelOr: 'ରାହୁ-କେତୁ', labelHi: 'राहु-केतु', labelEn: 'Rahu-Ketu' },
};

const REKHA_META: Record<RekhaKey, { color: string; shortOr: string; shortHi: string; shortEn: string }> = {
  ayu: { color: '#f59e0b', shortOr: 'ଆୟୁ ରେଖା', shortHi: 'आयु रेखा', shortEn: 'Life Line' },
  buddhi: { color: '#10b981', shortOr: 'ବୁଦ୍ଧି ରେଖା', shortHi: 'बुद्धि रेखा', shortEn: 'Head Line' },
  hridaya: { color: '#f43f5e', shortOr: 'ହୃଦୟ ରେଖା', shortHi: 'हृदय रेखा', shortEn: 'Heart Line' },
  bhagya: { color: '#38bdf8', shortOr: 'ଭାଗ୍ୟ ରେଖା', shortHi: 'भाग्य रेखा', shortEn: 'Fate Line' },
  surya: { color: '#fbbf24', shortOr: 'ସୂର୍ଯ୍ୟ ରେଖା', shortHi: 'सूर्य रेखा', shortEn: 'Sun Line' },
  vivaha: { color: '#fb7185', shortOr: 'ବିବାହ ରେଖା', shortHi: 'विवाह रेखा', shortEn: 'Marriage Line' },
  swasthya: { color: '#06b6d4', shortOr: 'ସ୍ୱାସ୍ଥ୍ୟ ରେଖା', shortHi: 'स्वास्थ्य रेखा', shortEn: 'Health Line' },
};

// Generates a realistic anatomical calibration palm image on an HTML5 Canvas so users without a webcam can test the real pixel-level CV scanner anytime
function renderCalibrationPalmDataUrl(): string {
  const W = 480;
  const H = 600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deep temple obsidian background (non-skin)
  ctx.fillStyle = '#070a1c';
  ctx.fillRect(0, 0, W, H);

  // Draw realistic warm skin palm + 5 fingers (YCbCr compliant warm skin tone: R=224, G=174, B=142)
  ctx.fillStyle = 'rgb(224, 174, 142)';
  ctx.beginPath();
  // Palm body
  ctx.roundRect(108, 225, 268, 305, 48);
  ctx.fill();

  // Thumb lobe
  ctx.beginPath();
  ctx.roundRect(68, 315, 75, 165, 34);
  ctx.fill();

  // 4 Fingers (Index, Middle, Ring, Little)
  ctx.beginPath();
  ctx.roundRect(118, 86, 52, 165, 24); // Index
  ctx.roundRect(180, 62, 54, 188, 25); // Middle
  ctx.roundRect(244, 78, 52, 172, 24); // Ring
  ctx.roundRect(306, 118, 48, 134, 22); // Little
  ctx.fill();

  // Subtle finger joint creases
  ctx.strokeStyle = 'rgb(168, 118, 92)';
  ctx.lineWidth = 2.5;
  [138, 182].forEach((fy) => {
    ctx.beginPath();
    ctx.moveTo(124, fy);
    ctx.lineTo(164, fy);
    ctx.moveTo(186, fy - 12);
    ctx.lineTo(228, fy - 12);
    ctx.moveTo(250, fy - 4);
    ctx.lineTo(290, fy - 4);
    ctx.moveTo(312, fy + 16);
    ctx.lineTo(348, fy + 16);
    ctx.stroke();
  });

  // Draw the 7 anatomical palm creases (darker ridge tone: R=105, G=66, B=52)
  const drawCrease = (x0: number, y0: number, x1: number, y1: number, width: number) => {
    ctx.strokeStyle = 'rgb(102, 64, 50)';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  // 1. Hridaya Rekha (Heart Line - upper horizontal)
  drawCrease(145, 292, 360, 290, 4.2);
  // 2. Buddhi Rekha (Head Line - middle horizontal)
  drawCrease(136, 368, 346, 372, 4.0);
  // 3. Ayu Rekha (Life Line - left thumb side vertical/curved band)
  drawCrease(136, 285, 142, 505, 4.5);
  // 4. Bhagya Rekha (Fate Line - central vertical column)
  drawCrease(236, 272, 238, 510, 3.8);
  // 5. Surya Rekha (Sun Line - under ring finger)
  drawCrease(292, 282, 292, 445, 3.4);
  // 6. Vivaha Rekha (Marriage Line - outer Mercury edge)
  drawCrease(325, 272, 370, 272, 3.4);
  // 7. Swasthya Rekha (Health Line)
  drawCrease(192, 320, 194, 480, 3.0);

  // 3 Manibandha Wrist Bracelet Lines at bottom
  drawCrease(155, 514, 325, 514, 3.2);
  drawCrease(160, 522, 320, 522, 2.8);

  return canvas.toDataURL('image/jpeg', 0.95);
}

type PalmDataSource = 'unscanned' | 'camera_scan' | 'calibration_sample' | 'manual';

const TIP_LABELS: Record<AnguliTip, Record<PalmLang, string>> = {
  pointed: { or: 'ନୁକିଲା', hi: 'नुकीला', en: 'Pointed' },
  conic: { or: 'ଶଙ୍ଖାକାର', hi: 'शंखाकार', en: 'Conic' },
  square: { or: 'ଚତୁଃସ୍କନ୍ଧ', hi: 'चौकोर', en: 'Square' },
  spatulate: { or: 'ଚାପଟା', hi: 'चपटा', en: 'Spatulate' },
  mixed: { or: 'ମିଶ୍ର', hi: 'मिश्र', en: 'Mixed' },
};

const INITIAL_NEUTRAL_REKHA: Record<RekhaKey, RekhaObs> = {
  ayu: { visible: 'faint', length: 'medium', depth: 'medium', marks: [], conf: 0 },
  buddhi: { visible: 'faint', length: 'medium', depth: 'medium', marks: [], conf: 0 },
  hridaya: { visible: 'faint', length: 'medium', depth: 'medium', marks: [], conf: 0 },
  bhagya: { visible: 'faint', length: 'medium', depth: 'shallow', marks: [], conf: 0 },
  surya: { visible: 'faint', length: 'short', depth: 'shallow', marks: [], conf: 0 },
  vivaha: { visible: 'faint', length: 'short', depth: 'shallow', marks: [], conf: 0 },
  swasthya: { visible: 'absent', length: 'short', depth: 'shallow', marks: [], conf: 0 },
};

const INITIAL_NEUTRAL_PARVAT: Record<ParvatKey, ParvatObs> = {
  guru: { level: 'normal', marks: [] },
  shani: { level: 'normal', marks: [] },
  surya: { level: 'normal', marks: [] },
  budha: { level: 'normal', marks: [] },
  mangalPos: { level: 'normal', marks: [] },
  mangalNeg: { level: 'normal', marks: [] },
  chandra: { level: 'normal', marks: [] },
  shukra: { level: 'normal', marks: [] },
  ketuRahu: { level: 'normal', marks: [] },
};

const mapHeartVisibleToSync = (vis: RekhaObs['visible']): 'clear' | 'faint' | 'broken' =>
  vis === 'broken' ? 'broken' : vis === 'clear' ? 'clear' : 'faint';

const mapMountLevelToSync = (level: ParvatObs['level'] | undefined): 'raised' | 'normal' | 'flat' =>
  level === 'raised' ? 'raised' : level === 'normal' ? 'normal' : 'flat';

export type PalmStudioMode = 'camera' | 'chakra' | 'manual' | 'shastra' | 'couple_kundali';

export interface AdvancePalmReaderProps {
  onNavigate?: (tab: 'jataka' | 'milan') => void;
  initialMode?: PalmStudioMode;
}

export const AdvancePalmReader: React.FC<AdvancePalmReaderProps> = ({ onNavigate, initialMode = 'camera' }) => {
  const { language, formatNumber } = useI18n();
  const L = (language === 'or' || language === 'hi' ? language : 'en') as PalmLang;
  const tx = (or: string, hi: string, en: string) => (L === 'or' ? or : L === 'hi' ? hi : en);
  const { show: showToast } = useToast();
  const { history, favorites, addReading, clearHistory, toggleFav } = usePalmStorage();
  const commerce = useCommerce();

  // Location & Identity State
  const [locVersion, setLocVersion] = useState(0);
  const [locPickerOpen, setLocPickerOpen] = useState(false);
  useEffect(() => {
    const onLoc = () => setLocVersion(v => v + 1);
    window.addEventListener(LOCATION_CHANGED_EVENT, onLoc);
    return () => window.removeEventListener(LOCATION_CHANGED_EVENT, onLoc);
  }, []);
  const activeLocation = useMemo(() => {
    void locVersion;
    return getSavedUserLocation() ?? ALL_30_ODISHA_DISTRICTS[0];
  }, [locVersion]);
  const activeCityLabel = L === 'or' ? activeLocation.nameOr : L === 'hi' ? activeLocation.nameHi : activeLocation.nameEn;

  const [seekerName, setSeekerName] = useState(() => commerce.vault[0]?.nativeName || '');
  const [handSide, setHandSide] = useState<PalmHandSide>('right');
  const [gender, setGender] = useState<PalmGender>('male');

  // Entitlement Gates (Respectful 0-Cost Rewarded Ads + Sachet Packs + PRO)
  const isPro = entitlementService.isProOrHigher();
  const canUseDeepInsights = entitlementService.canUseDeepPalmInsights();
  const canUseDual3D = entitlementService.canUsePalmDualAnd3DModes();
  const canUseCoupleKundali = entitlementService.canUsePalmCoupleOrKundaliSync();

  const [rewardModal, setRewardModal] = useState<{
    open: boolean;
    passKey: string;
    title: string;
    onUnlocked?: () => void;
  }>({ open: false, passKey: 'palm_deep_scan_24h', title: '' });

  const promptReward = (passKey: string, title: string, onUnlocked?: () => void) => {
    setRewardModal({ open: true, passKey, title, onUnlocked });
  };

  // Studio Mode Selection
  const [activeMode, setActiveMode] = useState<PalmStudioMode>(initialMode);
  const [showHistory, setShowHistory] = useState(false);
  const [showOverlayOnPhoto, setShowOverlayOnPhoto] = useState(true);
  const [showViralCard, setShowViralCard] = useState(false);
  const [patrikaPdfModal, setPatrikaPdfModal] = useState<{ open: boolean; mode: 'single' | 'couple_kundali' }>({
    open: false,
    mode: 'single',
  });

  // Partner B state for Couple 2-Palm Hasta Milan
  const [partnerBName, setPartnerBName] = useState('');
  const [partnerBHasta, setPartnerBHasta] = useState<HastaType>('jala');
  const [partnerBHeart, setPartnerBHeart] = useState<'clear' | 'faint' | 'broken'>('clear');
  const [partnerBVenus, setPartnerBVenus] = useState<'raised' | 'normal' | 'flat'>('raised');
  const [partnerBGuru, setPartnerBGuru] = useState<'raised' | 'normal' | 'flat'>('raised');
  const [partnerBPhoto, setPartnerBPhoto] = useState('');
  const [partnerBScanning, setPartnerBScanning] = useState(false);
  const [partnerBScanSource, setPartnerBScanSource] = useState<'manual' | 'photo'>('manual');
  const [partnerBScanErr, setPartnerBScanErr] = useState('');

  const openLinkedTab = (tab: 'jataka' | 'milan') => {
    if (onNavigate) {
      onNavigate(tab);
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.hash = tab;
    }
  };

  // Explicit Honest Data Source State (NEVER pretend unscanned defaults are real scanned data!)
  const [dataSource, setDataSource] = useState<PalmDataSource>('unscanned');
  const hasActiveData = dataSource !== 'unscanned';

  // Camera & Image state
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camOn, setCamOn] = useState(false);
  const [camErr, setCamErr] = useState('');
  const [photo, setPhoto] = useState('');
  const [scanning, setScanning] = useState(false);

  // Interactive 3D & 2D Chakra map selection (null initially so unscanned 3D palm looks balanced & clean)
  const [selectedElement, setSelectedElement] = useState<{ type: 'rekha' | 'parvat'; key: string } | null>(null);

  // Live Palm State (neutral baseline until real pixel scan OR explicit manual observation)
  const [hasta, setHasta] = useState<HastaType>('akasha');
  const [flex, setFlex] = useState<'flexible' | 'medium' | 'stiff'>('medium');
  const [tip, setTip] = useState<AnguliTip>('mixed');
  const [knots, setKnots] = useState<'smooth' | 'knotted' | 'mixed'>('mixed');
  const [manibandhaCount, setManibandhaCount] = useState<number>(0);

  const [rekha, setRekha] = useState<Record<RekhaKey, RekhaObs>>(INITIAL_NEUTRAL_REKHA);
  const [parvat, setParvat] = useState<Record<ParvatKey, ParvatObs>>(INITIAL_NEUTRAL_PARVAT);

  // Output & Real CV Telemetry
  const [auto, setAuto] = useState<AutoPalm | null>(null);
  const [autoErr, setAutoErr] = useState('');
  const reportRef = useRef<HTMLDivElement>(null);

  // Dynamically compute the Shastric Report & Yogas in real time from current state & language
  const liveVerdict = useMemo(() => {
    const r = REKHA_KEYS.map((k) => judgeRekha(k, rekha[k], L));
    const p = PARVAT_KEYS.map((k) => judgeParvat(k, parvat[k], L));
    const h = judgeHasta(hasta, flex, tip, knots, L);
    const yogas = detectSamudrikaYogas(rekha, parvat, hasta, manibandhaCount, L);
    const sum = overallNirnaya(r, L);
    return { r, p, h, yogas, sum };
  }, [rekha, parvat, hasta, flex, tip, knots, manibandhaCount, L]);

  const [out, setOut] = useState<{ r: any[]; p: any[]; h: any[]; yogas?: any[]; sum: string } | null>(null);

  // Keep `out` synchronized with language switches if already generated
  useEffect(() => {
    if (out) {
      setOut(liveVerdict);
    }
  }, [L]);

  // Camera Management
  const startCamera = async () => {
    try {
      setCamErr('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCamOn(true);
      }
    } catch {
      setCamErr(
        tx(
          'କ୍ୟାମେରା ଅନୁମତି ମିଳିଲା ନାହିଁ — ଦୟାକରି ଫଟୋ ଅପଲୋଡ୍ କିମ୍ବା ପ୍ରାମାଣିକ ହସ୍ତ ପରୀକ୍ଷଣ ବଟନ୍ ବ୍ୟବହାର କରନ୍ତୁ।',
          'कैमरा अनुमति नहीं मिली — कृपया फोटो अपलोड या प्रमाणिक हस्त परीक्षण बटन का उपयोग करें।',
          'Camera permission denied — please use Photo Upload or the Calibration Sample Palm button.'
        )
      );
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setCamOn(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const capturePhoto = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    setPhoto(dataUrl);
    stopCamera();
    executeScan(dataUrl, 'camera_scan');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      setPhoto(url);
      executeScan(url, 'camera_scan');
    };
    reader.readAsDataURL(file);
  };

  const handleRunCalibrationPalm = () => {
    const sampleUrl = renderCalibrationPalmDataUrl();
    if (!sampleUrl) return;
    setPhoto(sampleUrl);
    executeScan(sampleUrl, 'calibration_sample');
  };

  const loadImg = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = src;
    });

  // Shared pixel-level CV analyzer used by both Partner-1 (Hero/Camera) and Partner-2 (Couple Sync)
  const extractAutoPalmFromUrl = async (srcUrl: string): Promise<AutoPalm> => {
    const img = await loadImg(srcUrl);
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 640 / Math.max(1, img.width));
    canvas.width = Math.max(2, Math.round(img.width * scale));
    canvas.height = Math.max(2, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas context failed');

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return analyzePalmImage({ data: imgData.data, width: canvas.width, height: canvas.height });
  };

  const handlePartnerBFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const url = String(reader.result);
      setPartnerBPhoto(url);
      setPartnerBScanErr('');
      setPartnerBScanning(true);
      try {
        const ap = await extractAutoPalmFromUrl(url);
        if (ap.quality === 'poor') {
          setPartnerBScanErr(
            tx(
              'ସାଥୀଙ୍କ ହାତ ଠିକ୍ ଭାବେ ଚିହ୍ନଟ ହେଲା ନାହିଁ — ସ୍ପଷ୍ଟ ଆଲୋକରେ ପୁନର୍ବାର ଫଟୋ ନିଅନ୍ତୁ ବା ତଳେ ମାନୁଆଲ୍ ବାଛନ୍ତୁ।',
              'पार्टनर का हाथ ठीक से पहचाना नहीं जा सका — स्पष्ट रोशनी में फोटो लें या नीचे मैनुअल चुनें।',
              'Partner palm not clearly detected — retake in even lighting or select manually below.'
            )
          );
          setPartnerBScanning(false);
          return;
        }
        const heartObs = ap.lines.hridaya
          ? toRekhaObs(ap.lines.hridaya)
          : { visible: 'faint' as const, length: 'medium' as const, depth: 'shallow' as const, marks: [], conf: 0 };
        setPartnerBHasta(ap.hasta);
        setPartnerBHeart(mapHeartVisibleToSync(heartObs.visible));
        setPartnerBVenus(mapMountLevelToSync(ap.mounts.shukra?.level));
        setPartnerBGuru(mapMountLevelToSync(ap.mounts.guru?.level));
        setPartnerBScanSource('photo');
        setPartnerBScanning(false);
        showToast(
          tx(
            'ସାଥୀ (ପାର୍ଟନର-୨) ପାପୁଲି ସ୍କାନ୍ ସମ୍ପୂର୍ଣ୍ଣ!',
            'पार्टनर-२ हथेली स्कैन पूर्ण!',
            'Partner-2 Palm Pixel Scan Complete!'
          )
        );
      } catch {
        setPartnerBScanErr(
          tx(
            'ଫଟୋ ପଢ଼ିବାରେ ତ୍ରୁଟି ଘଟିଲା — ଦୟାକରି ପୁନର୍ବାର ଚେଷ୍ଟା କରନ୍ତୁ।',
            'फोटो पढ़ने में त्रुटि हुई — कृपया पुनः प्रयास करें।',
            'Failed to read photo — please try again.'
          )
        );
        setPartnerBScanning(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // 100% Real Pixel & Geometry Biometric Scan (Zero Fake Timers, Zero Hardcoded Fallbacks)
  const executeScan = async (srcUrl?: string, sourceKind: 'camera_scan' | 'calibration_sample' = 'camera_scan') => {
    const targetSrc = srcUrl || photo;
    setAutoErr('');

    if (!targetSrc) {
      setAutoErr(
        tx(
          'ପ୍ରଥମେ ହାତର ଫଟୋ ଉଠାନ୍ତୁ ବା ଅପଲୋଡ୍ କରନ୍ତୁ।',
          'पहले हाथ का फोटो लें या अपलोड करें।',
          'Please capture or upload a palm photo first.'
        )
      );
      return;
    }

    setScanning(true);

    try {
      const ap = await extractAutoPalmFromUrl(targetSrc);
      setAuto(ap);

      if (ap.quality === 'poor') {
        setAutoErr(
          tx(
            'ହାତ ଠିକ୍ ଭାବେ ଚିହ୍ନଟ ହୋଇପାରିଲା ନାହିଁ। ଦୟାକରି ସିଧା ଆଲୋକରେ ପୁରା ହାତ ସ୍ପଷ୍ଟ ଦେଖାଯିବା ଭଳି ଫଟୋ ନିଅନ୍ତୁ।',
            'हाथ ठीक से पहचाना नहीं जा सका। कृपया अच्छी रोशनी में पूरा हाथ रखकर दोबारा फोटो लें।',
            'Hand not clearly detected. Please ensure even lighting and full palm visibility.'
          )
        );
        setScanning(false);
        return;
      }

      // Convert real pixel detections into RekhaObs & ParvatObs and update live state
      const robs = {} as Record<RekhaKey, RekhaObs>;
      for (const k of REKHA_KEYS) {
        robs[k] = ap.lines[k]
          ? toRekhaObs(ap.lines[k])
          : { visible: 'absent', length: 'short', depth: 'shallow', marks: [], conf: 0 };
      }

      const detectedFlex = ap.thumbFlex || 'medium';
      const detectedTip = ap.fingerTip || 'mixed';
      const detectedKnots = ap.fingerKnots || 'mixed';
      const detectedManibandha = ap.manibandhaCount ?? 0;

      setRekha(robs);
      setParvat(ap.mounts);
      setHasta(ap.hasta);
      setFlex(detectedFlex);
      setTip(detectedTip);
      setKnots(detectedKnots);
      setManibandhaCount(detectedManibandha);
      setDataSource(sourceKind);

      const r = REKHA_KEYS.map((k) => judgeRekha(k, robs[k], L));
      const p = PARVAT_KEYS.map((k) => judgeParvat(k, ap.mounts[k] || { level: 'normal', marks: [] }, L));
      const h = judgeHasta(ap.hasta, detectedFlex, detectedTip, detectedKnots, L);
      const yogas = detectSamudrikaYogas(robs, ap.mounts, ap.hasta, detectedManibandha, L);
      const verdict = { r, p, h, yogas, sum: overallNirnaya(r, L) };

      setOut(verdict);
      addReading({ lang: L, auto: ap, out: verdict, photo: targetSrc });
      setScanning(false);
      showToast(
        sourceKind === 'calibration_sample'
          ? tx(
              'କ୍ୟାଲିବ୍ରେସନ୍ ନମୁନା ପିକ୍ସେଲ୍ ସ୍କାନ୍ ସମ୍ପୂର୍ଣ୍ଣ!',
              'कैलिब्रेशन नमूना पिक्सेल स्कैन पूर्ण!',
              'Calibration Sample Pixel Scan Complete!'
            )
          : tx(
              'ଶାସ୍ତ୍ରୀୟ ହସ୍ତରେଖା ଓ 3D ବାୟୋମେଟ୍ରିକ୍ ନିର୍ଣ୍ଣୟ ପ୍ରସ୍ତୁତ!',
              'सामुद्रिक हस्तरेखा व 3D बायोमेट्रिक निर्णय तैयार!',
              'Vedic Palmistry & 3D Biometric Verdict Ready!'
            )
      );
      setTimeout(() => {
        reportRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 250);
    } catch {
      setAutoErr(
        tx(
          'ଫଟୋ ପଢ଼ିବାରେ ତ୍ରୁଟି ଘଟିଲା — ଦୟାକରି ପୁନର୍ବାର ଚେଷ୍ଟା କରନ୍ତୁ।',
          'फोटो पढ़ने में त्रुटि हुई — कृपया पुनः प्रयास करें।',
          'Failed to read photo — please try again.'
        )
      );
      setScanning(false);
    }
  };

  // Manual Astrological Customizer Assessment (Instant, Real Shastra Calculation)
  const executeManualAssessment = () => {
    setAutoErr('');
    if (dataSource === 'unscanned' && activeMode !== 'manual') {
      showToast(
        tx(
          'ପ୍ରଥମେ ହାତର ଫଟୋ ସ୍କାନ୍ କରନ୍ତୁ କିମ୍ବା ବିସ୍ତୃତ ପରୀକ୍ଷାରେ ଲକ୍ଷଣ ବାଛନ୍ତୁ।',
          'पहले हाथ का फोटो स्कैन करें या विस्तृत परीक्षा में लक्षण चुनें।',
          'Please scan/upload a palm photo first, or enter observations in Detailed Customizer.'
        )
      );
      setActiveMode('manual');
      return;
    }
    if (dataSource === 'unscanned') {
      setDataSource('manual');
    }
    setOut(liveVerdict);
    addReading({ lang: L, auto: dataSource === 'camera_scan' ? auto : null, out: liveVerdict });
    showToast(tx('ଶାସ୍ତ୍ରୀୟ ବିଚାର ପ୍ରସ୍ତୁତ!', 'शास्त्रीय विचार तैयार!', 'Shastric Assessment Ready!'));
    setTimeout(() => {
      reportRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 200);
  };

  const markManualEdit = () => {
    setDataSource('manual');
  };

  const toggleRekhaMark = (key: RekhaKey, mark: string) => {
    markManualEdit();
    setRekha((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        marks: prev[key].marks.includes(mark)
          ? prev[key].marks.filter((m) => m !== mark)
          : [...prev[key].marks, mark],
      },
    }));
  };

  const activeInspectElement = selectedElement || { type: 'rekha' as const, key: 'ayu' };

  const selectedRekhaVerdict =
    activeInspectElement.type === 'rekha'
      ? judgeRekha(activeInspectElement.key as RekhaKey, rekha[activeInspectElement.key as RekhaKey], L)
      : null;

  const selectedParvatVerdict =
    activeInspectElement.type === 'parvat'
      ? judgeParvat(activeInspectElement.key as ParvatKey, parvat[activeInspectElement.key as ParvatKey], L)
      : null;

  const handContext = useMemo(() => getHandGenderContext(handSide, gender, L), [handSide, gender, L]);

  const lifeQuestions = useMemo(
    () => computeLifeQuestionInsights(rekha, parvat, hasta, manibandhaCount, L),
    [rekha, parvat, hasta, manibandhaCount, L]
  );

  const coupleCompat = useMemo(() => {
    const handB = {
      hasta: partnerBHasta,
      rekha: {
        ...INITIAL_NEUTRAL_REKHA,
        hridaya: { visible: partnerBHeart, length: 'medium' as const, depth: 'deep' as const, marks: [], conf: 0.8 },
      },
      parvat: {
        ...INITIAL_NEUTRAL_PARVAT,
        shukra: { level: partnerBVenus, marks: [] },
        guru: { level: partnerBGuru, marks: [] },
      },
    };
    return computeCouplePalmCompatibility({ rekha, parvat, hasta }, handB, L);
  }, [rekha, parvat, hasta, partnerBHasta, partnerBHeart, partnerBVenus, partnerBGuru, L]);

  const kundaliCrossCheck = useMemo(
    () => computePalmKundaliCrossCheck(parvat, commerce.vault[0], activeLocation, L),
    [parvat, commerce.vault, activeLocation, L]
  );

  const elementLabel =
    hasta === 'agni'
      ? tx('🔥 ଅଗ୍ନି ହସ୍ତ', '🔥 अग्नि हस्त', '🔥 Fire Hand')
      : hasta === 'vayu'
      ? tx('🌬️ ବାୟୁ ହସ୍ତ', '🌬️ वायु हस्त', '🌬️ Air Hand')
      : hasta === 'jala'
      ? tx('💧 ଜଳ ହସ୍ତ', '💧 जल हस्त', '💧 Water Hand')
      : hasta === 'prithvi'
      ? tx('🌍 ପୃଥ୍ୱୀ ହସ୍ତ', '🌍 पृथ्वी हस्त', '🌍 Earth Hand')
      : tx('✨ ଆକାଶ / ମିଶ୍ର ହସ୍ତ', '✨ आकाश / मिश्र हस्त', '✨ Ether / Mixed Hand');

  const todayIso = new Date().toISOString().slice(0, 10);

  const switchHandSide = (targetSide: PalmHandSide) => {
    if (targetSide !== handSide && !canUseDual3D) {
      promptReward(
        'palm_dual_3d_24h',
        tx('ବାମ-ଡାହାଣ ହସ୍ତ ତୁଳନା ଓ 3D X-Ray ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ', 'बाएँ-दाएँ हाथ तुलना व 3D X-Ray २४ घंटे अनलॉक करें', 'Unlock Left-vs-Right & 3D X-Ray (24h Free)'),
        () => setHandSide(targetSide)
      );
      return;
    }
    setHandSide(targetSide);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">
      {/* 1. 3D Sacred Royal Header & Temple Architecture Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#1f1238] via-[#0d0f26] to-[#050714] p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 text-xs font-extrabold text-amber-300 tracking-wider uppercase shadow-inner">
              <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
              <span>
                {tx(
                  '3D ବୈଦିକ ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର ଓ ବାୟୋମେଟ୍ରିକ୍ ଦର୍ପଣ',
                  '3D वैदिक सामुद्रिक शास्त्र एवं बायोमेट्रिक दर्पण',
                  '3D Vedic Samudrika Shastra & Biometric Studio'
                )}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-normal leading-tight">
              <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent">
                {tx('ହସ୍ତରେଖା ବିଚାର', 'हस्तरेखा विचार', 'Vedic Palmistry')}
              </span>{' '}
              <span className="text-slate-400">•</span>{' '}
              <span className="text-amber-100">
                {tx('ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର', 'सामुद्रिक शास्त्र', 'Samudrika Shastra')}
              </span>
            </h1>

            {/* Sacred Karadarshana Shloka Box (100% Localized per Language) */}
            <div className="px-5 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-transparent border border-amber-400/35 shadow-inner">
              <p className="text-xs sm:text-sm md:text-base font-bold text-amber-200 tracking-wide leading-relaxed">
                {tx(
                  '“ କରାଗ୍ରେ ବସତେ ଲକ୍ଷ୍ମୀଃ କରମଧ୍ୟେ ସରସ୍ୱତୀ । କରମୂଳେ ତୁ ଗୋବିନ୍ଦଃ ପ୍ରଭାତେ କରଦର୍ଶନମ୍ ॥ ”',
                  '“ कराग्रे वसते लक्ष्मीः करमध्ये सरस्वती । करमूले तु गोविन्दः प्रभाते करदर्शनम् ॥ ”',
                  '“ Karāgre vasate Lakṣmīḥ karamadhye Sarasvatī | Karamūle tu Govindaḥ prabhāte karadarśanam || ”'
                )}
              </p>
              <p className="text-[11px] sm:text-xs text-amber-100/80 mt-1">
                {tx(
                  'ଅର୍ଥ: ହାତର ଅଗ୍ରଭାଗରେ ମା’ ଲକ୍ଷ୍ମୀ, ମଧ୍ୟଭାଗରେ ମା’ ସରସ୍ୱତୀ ଏବଂ ମୂଳରେ ଶ୍ରୀଗୋବିନ୍ଦ ବାସ କରନ୍ତି।',
                  'अर्थ: हथेली के अग्रभाग में लक्ष्मी, मध्य में सरस्वती और मूल में श्रीगोविन्द का निवास है।',
                  'Meaning: Goddess Lakshmi dwells at the fingertips, Saraswati in the palm center, and Lord Govinda at the base.'
                )}
              </p>
            </div>

            {/* Pan-India Identity, City, Hand (Right/Left) & Gender Bar + 1-Click Calibration Try */}
            <div className="rounded-2xl bg-black/45 border border-amber-400/25 p-3 flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={seekerName}
                onChange={e => setSeekerName(e.target.value)}
                placeholder={tx('ଆପଣଙ୍କ ନାମ (ରିପୋର୍ଟ ପାଇଁ)', 'आपका नाम (रिपोर्ट हेतु)', 'Your Name (for PDF Report)')}
                className="flex-1 min-w-[140px] rounded-xl bg-slate-950/80 border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-slate-400"
              />
              <button
                type="button"
                data-testid="palm-city-picker-btn"
                onClick={() => setLocPickerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-bold cursor-pointer hover:bg-emerald-500/25"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                <span>{activeCityLabel}</span>
              </button>
              <div className="inline-flex rounded-xl bg-slate-950/80 border border-white/15 p-0.5 font-bold">
                {(['male', 'female'] as PalmGender[]).map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${gender === g ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-300'}`}
                  >
                    {g === 'male' ? tx('ପୁରୁଷ', 'पुरुष', 'Male') : tx('ନାରୀ', 'स्त्री', 'Female')}
                  </button>
                ))}
              </div>
              <div className="inline-flex rounded-xl bg-slate-950/80 border border-white/15 p-0.5 font-bold">
                {(['right', 'left'] as PalmHandSide[]).map(side => (
                  <button
                    key={side}
                    type="button"
                    data-testid={`palm-hand-${side}`}
                    onClick={() => switchHandSide(side)}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${
                      handSide === side ? 'bg-sky-400 text-slate-950 font-black' : 'text-slate-300'
                    }`}
                  >
                    <span>{side === 'right' ? tx('ଡାହାଣ', 'दायाँ', 'Right') : tx('ବାମ', 'बायाँ', 'Left')}</span>
                    {side !== handSide && !canUseDual3D && <Lock className="w-2.5 h-2.5 text-amber-300" />}
                  </button>
                ))}
              </div>
              <button
                type="button"
                data-testid="palm-hero-try-btn"
                onClick={handleRunCalibrationPalm}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black cursor-pointer hover:brightness-105"
              >
                ⚡ {tx('ତୁରନ୍ତ ନମୁନା ସ୍କାନ୍', 'तुरंत डेमो स्कैन', 'Try Instant Scan')}
              </button>
            </div>
            <p className="text-[11px] text-sky-200/90 font-semibold">
              ✋ <strong>{handContext.title}:</strong> {handContext.desc}
            </p>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
              {tx(
                'ପ୍ରାଚୀନ ଗରୁଡ଼ ପୁରାଣ (ଅଧ୍ୟାୟ ୬୩–୬୫) ଓ ସାମୁଦ୍ରିକ ତିଳକ ଆଧାରରେ ୭ଟି ମହା-ରେଖା, ୯ଟି ଗ୍ରହ ପର୍ବତ, ପଞ୍ଚଭୂତ ହସ୍ତ ତତ୍ତ୍ୱ ଓ ମଣିବନ୍ଧ ଯୋଗର ବାସ୍ତବ ପିକ୍ସେଲ୍-ସ୍ତରୀୟ ଓ ଶାସ୍ତ୍ରୀୟ ବିଶ୍ଳେଷଣ।',
                'प्राचीन गरुड़ पुराण (अध्याय ६३–६५) एवं सामुद्रिक तिलक के आधार पर ७ महा-रेखा, ९ ग्रह पर्वत, पंचभूत हस्त तत्त्व व मणिबन्ध योग का वास्तविक पिक्सेल-स्तरीय एवं शास्त्रीय विश्लेषण।',
                'On-device pixel-level computer vision and authentic Garuda Purana (Ch. 63–65) & Samudrika Tilaka analysis of 7 Core Lines, 9 Planetary Mounts, Pancha-Bhuta Hand Geometry, and Manibandha Yogas.'
              )}
            </p>

            {/* Trust & Honest Live Telemetry Status Badges */}
            <div className="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
              <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 text-xs font-bold text-emerald-300">
                <Scroll className="w-3.5 h-3.5" />
                <span>{tx('ଗରୁଡ଼ ପୁରାଣ (ସାମୁଦ୍ରିକ ଅଧ୍ୟାୟ)', 'गरुड़ पुराण (सामुद्रिक अध्याय)', 'Garuda Purana (Samudrika Adhyaya)')}</span>
              </span>
              <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-amber-400/35 bg-amber-500/12 text-xs font-bold text-amber-300">
                <Compass className="w-3.5 h-3.5" />
                <span>{tx('3D ହସ୍ତ ମଡେଲ୍ • ୭ ରେଖା • ୯ ପର୍ବତ', '3D हस्त मॉडल • ७ रेखा • ९ पर्वत', '3D Sculpted Palm • 7 Lines • 9 Mounts')}</span>
              </span>
              <span
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-bold ${
                  dataSource === 'camera_scan'
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                    : dataSource === 'calibration_sample'
                    ? 'border-sky-400/45 bg-sky-500/15 text-sky-200'
                    : dataSource === 'manual'
                    ? 'border-violet-400/45 bg-violet-500/15 text-violet-200'
                    : 'border-white/20 bg-white/5 text-slate-300'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {dataSource === 'camera_scan'
                    ? tx(
                        `ବାସ୍ତବ ପିକ୍ସେଲ୍ ସ୍କାନ୍ • ${Math.round((auto?.skinPct || 0) * 100)}% ଚର୍ମ`,
                        `वास्तविक पिक्सेल स्कैन • ${Math.round((auto?.skinPct || 0) * 100)}% त्वचा`,
                        `Verified Pixel Scan • ${Math.round((auto?.skinPct || 0) * 100)}% Skin`
                      )
                    : dataSource === 'calibration_sample'
                    ? tx(
                        'କ୍ୟାଲିବ୍ରେସନ୍ ନମୁନା (CV ଇଞ୍ଜିନ୍ ପରୀକ୍ଷା)',
                        'कैलिब्रेशन नमूना (CV इंजन परीक्षण)',
                        'Calibration Sample (Real CV Engine)'
                      )
                    : dataSource === 'manual'
                    ? tx(
                        'ମାନୁଆଲ୍ ସାମୁଦ୍ରିକ ପର୍ଯ୍ୟବେକ୍ଷଣ',
                        'मैनुअल सामुद्रिक पर्यवेक्षण',
                        'Manual Samudrika Observation'
                      )
                    : tx(
                        'ବାସ୍ତବ ସ୍କାନ୍ ଅପେକ୍ଷାରେ (Zero Fake Data)',
                        'वास्तविक स्कैन की प्रतीक्षा (Zero Fake Data)',
                        'Awaiting Real Scan or Manual Input'
                      )}
                </span>
              </span>
            </div>
          </div>

          {/* Right Live Telemetry Cards (Honest Unscanned State vs Real Pixel/Manual Results) */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/15 to-slate-950/75 shadow-lg backdrop-blur-md space-y-1">
              <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider block">
                {tx('ସକ୍ରିୟ ରାଜଯୋଗ', 'सक्रिय राजयोग', 'Active Yogas')}
              </span>
              <div className="text-2xl font-black text-white">
                {hasActiveData ? liveVerdict.yogas.length : '—'}
              </div>
              <span className="text-[11px] text-amber-100/80 block truncate">
                {hasActiveData
                  ? liveVerdict.yogas[0]?.badge || tx('କୌଣସି ବିଶେଷ ଯୋଗ ନାହିଁ', 'कोई विशेष योग नहीं', 'Standard pattern')
                  : tx('ଫଟୋ ସ୍କାନ୍ ପରେ ଗଣନା', 'फोटो स्कैन के बाद गणना', 'Scan palm to detect')}
              </span>
            </div>

            <div className="p-4 rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-500/15 to-slate-950/75 shadow-lg backdrop-blur-md space-y-1">
              <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider block">
                {tx('ହସ୍ତ ତତ୍ତ୍ୱ (ପଞ୍ଚଭୂତ)', 'हस्त तत्त्व (पंचभूत)', 'Hand Element')}
              </span>
              <div className="text-lg font-black text-white leading-tight">
                {!hasActiveData
                  ? '—'
                  : hasta === 'agni'
                  ? tx('🔥 ଅଗ୍ନି ହସ୍ତ', '🔥 अग्नि हस्त', '🔥 Fire Hand')
                  : hasta === 'vayu'
                  ? tx('🌬️ ବାୟୁ ହସ୍ତ', '🌬️ वायु हस्त', '🌬️ Air Hand')
                  : hasta === 'jala'
                  ? tx('💧 ଜଳ ହସ୍ତ', '💧 जल हस्त', '💧 Water Hand')
                  : hasta === 'prithvi'
                  ? tx('🌍 ପୃଥ୍ୱୀ ହସ୍ତ', '🌍 पृथ्वी हस्त', '🌍 Earth Hand')
                  : tx('✨ ଆକାଶ/ମିଶ୍ର', '✨ आकाश/मिश्र', '✨ Ether / Mixed')}
              </div>
              <span className="text-[11px] text-emerald-100/80 block truncate">
                {!hasActiveData
                  ? tx('ପାପୁଲି ଅନୁପାତରୁ ମାପ', 'हथेली अनुपात से माप', 'From palm ratio')
                  : manibandhaCount > 0
                  ? tx(`ମଣିବନ୍ଧ: ${manibandhaCount} ସୂତ୍ର`, `मणिबन्ध: ${manibandhaCount} सूत्र`, `Bracelets: ${manibandhaCount}`)
                  : tx('ମଣିବନ୍ଧ: ଦୃଶ୍ୟମାନ ନୁହେଁ', 'मणिबन्ध: दृश्य नहीं', 'Wrist not in frame')}
              </span>
            </div>

            <div className="p-4 rounded-2xl border border-sky-400/30 bg-gradient-to-br from-sky-500/15 to-slate-950/75 shadow-lg backdrop-blur-md space-y-1">
              <span className="text-[11px] font-bold text-sky-300 uppercase tracking-wider block">
                {tx('ଉନ୍ନତ ଗ୍ରହ ପର୍ବତ', 'उन्नत ग्रह पर्वत', 'Elevated Mounts')}
              </span>
              <div className="text-2xl font-black text-white">
                {hasActiveData ? `${PARVAT_KEYS.filter((k) => parvat[k]?.level === 'raised').length} / 9` : '— / 9'}
              </div>
              <span className="text-[11px] text-sky-100/80 block truncate">
                {!hasActiveData
                  ? tx('3D ଉଚ୍ଚତା ସ୍କାନ୍ ଅପେକ୍ଷାରେ', '3D उभार स्कैन प्रतीक्षित', 'Awaiting relief scan')
                  : dataSource === 'manual'
                  ? tx('ମାନୁଆଲ୍ 3D ଉଚ୍ଚତା', 'मैनुअल 3D उभार', 'Manual 3D Relief')
                  : tx('ପିକ୍ସେଲ୍ 3D ଉଚ୍ଚତା', 'पिक्सेल 3D उभार', 'Pixel Relief Mapped')}
              </span>
            </div>

            <div className="p-4 rounded-2xl border border-rose-400/30 bg-gradient-to-br from-rose-500/15 to-slate-950/75 shadow-lg backdrop-blur-md space-y-1">
              <span className="text-[11px] font-bold text-rose-300 uppercase tracking-wider block">
                {tx('ସ୍ପଷ୍ଟ ମହା-ରେଖା', 'स्पष्ट महा-रेखा', 'Clear Core Lines')}
              </span>
              <div className="text-2xl font-black text-white">
                {hasActiveData ? `${REKHA_KEYS.filter((k) => rekha[k]?.visible === 'clear').length} / 7` : '— / 7'}
              </div>
              <span className="text-[11px] text-rose-100/80 block truncate">
                {!hasActiveData
                  ? tx('ରେଖା ଚିହ୍ନଟ ଅପେକ୍ଷାରେ', 'रेखा पहचान प्रतीक्षित', 'Awaiting ridge scan')
                  : dataSource === 'manual'
                  ? tx('ମାନୁଆଲ୍ ପର୍ଯ୍ୟବେକ୍ଷଣ', 'मैनुअल पर्यवेक्षण', 'Manual Verified')
                  : tx('ପିକ୍ସେଲ୍ ପ୍ରମାଣିତ', 'पिक्सेल प्रमाणित', 'Pixel Ridge Verified')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. 4-Mode Studio Navigation Bar */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-slate-950/75 border border-amber-400/20 w-full lg:w-auto shadow-inner">
          <button
            type="button"
            onClick={() => setActiveMode('camera')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeMode === 'camera'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>{tx('ପାପୁଲି ସ୍କାନ୍ ଓ 3D ଦର୍ପଣ', 'हस्त स्कैन व 3D दर्पण', 'Palm Scan & 3D Twin')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('chakra')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeMode === 'chakra'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Hand className="w-4 h-4 shrink-0" />
            <span>{tx('3D ହସ୍ତରେଖା ଚକ୍ର', '3D हस्तरेखा चक्र', '3D Palm Chakra')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('manual')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeMode === 'manual'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Sliders className="w-4 h-4 shrink-0" />
            <span>{tx('ବିସ୍ତୃତ ପରୀକ୍ଷା', 'विस्तृत परीक्षा', 'Detailed Customizer')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('shastra')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeMode === 'shastra'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>{tx('ଶାସ୍ତ୍ରୀୟ ଯୋଗ ଓ ଚିହ୍ନ କୋଷ', 'शास्त्रीय योग व चिह्न कोष', 'Sacred Yogas & Signs')}</span>
          </button>

          <button
            type="button"
            data-testid="palm-tab-couple-kundali"
            onClick={() => setActiveMode('couple_kundali')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeMode === 'couple_kundali'
                ? 'bg-gradient-to-r from-pink-400 to-amber-400 text-slate-950 shadow-lg'
                : 'text-pink-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>{tx('ଦମ୍ପତି ମିଳନ + କୁଣ୍ଡଳୀ', 'दंपति मिलन + कुण्डली', 'Couple & Kundali Sync')}</span>
            {!canUseCoupleKundali && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
          </button>
        </div>

        {/* Past Readings & Instant Full Report Trigger */}
        <div className="flex items-center gap-2.5 w-full lg:w-auto justify-end">
          <button
            type="button"
            onClick={executeManualAssessment}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs sm:text-sm font-extrabold text-emerald-200 transition"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>{tx('ପୂର୍ଣ୍ଣ ପତ୍ରିକା ଦେଖନ୍ତୁ', 'पूर्ण पत्रिका देखें', 'View Full Patrika')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-bold text-amber-200 transition"
          >
            <History className="w-4 h-4 text-amber-400" />
            <span>
              {showHistory
                ? tx('ଇତିହାସ ବନ୍ଦ', 'इतिहास बंद', 'Hide History')
                : tx('ପୂର୍ବ ପଠନ (ଇତିହାସ)', 'पूर्व पठन (इतिहास)', 'Past Readings')}
            </span>
            {history.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-black">
                {history.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Saved History Drawer */}
      {showHistory && (
        <div className="rounded-2xl border border-amber-400/30 bg-cosmic-950/95 p-5 backdrop-blur-xl animate-in fade-in duration-200 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-amber-200 flex items-center gap-2">
              <History className="w-4 h-4 text-amber-400" />
              <span>{tx('ସାଇତା ଯାଇଥିବା ହସ୍ତରେଖା ପଠନ', 'सुरक्षित हस्तरेखा पठन', 'Saved Palm Readings')}</span>
            </h3>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => clearHistory()}
                className="text-xs text-rose-400 hover:underline cursor-pointer"
              >
                {tx('ସମସ୍ତ ସଫା କରନ୍ତୁ', 'सब साफ करें', 'Clear all')}
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              {tx('ଏଯାବତ୍ କୌଣସି ପୂର୍ବ ପଠନ ସାଇତା ହୋଇନାହିଁ।', 'अभी तक कोई पठन सुरक्षित नहीं है।', 'No saved readings yet.')}
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {history.slice(0, 9).map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (item.out) setOut(item.out);
                    if (item.photo) setPhoto(item.photo);
                    if (item.auto) {
                      setAuto(item.auto);
                      setDataSource('camera_scan');
                    } else {
                      setDataSource('manual');
                    }
                    setShowHistory(false);
                    setTimeout(() => reportRef.current?.scrollIntoView({ behavior: 'smooth' }), 200);
                  }}
                  className="p-3.5 rounded-xl border border-white/10 bg-black/40 hover:border-amber-400/40 cursor-pointer transition space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">{item.date}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFav(item.id);
                      }}
                      className="text-amber-400 text-sm"
                    >
                      {favorites.includes(item.id) ? '★' : '☆'}
                    </button>
                  </div>
                  <div className="text-xs font-bold text-amber-100 truncate">
                    {item.out?.sum || tx('ହସ୍ତରେଖା ପରୀକ୍ଷା', 'हस्तरेखा परीक्षा', 'Palm Assessment')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. MODE 1: Dual-Panel Pixel Biometric Camera Scanner + Live 3D Palm Twin */}
      {activeMode === 'camera' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Column: Pixel Biometric Camera & Real-Time Computer Vision Overlay */}
            <div className="lg:col-span-6 rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#150f28]/95 to-[#070916]/95 p-5 flex flex-col justify-between relative overflow-hidden shadow-2xl">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <span className="text-xs sm:text-sm font-extrabold text-amber-200 uppercase tracking-wider">
                      {tx('କ୍ୟାମେରା ଓ ପିକ୍ସେଲ୍ ବାୟୋମେଟ୍ରିକ୍ ସ୍କାନର୍', 'कैमरा व पिक्सेल बायोमेट्रिक स्कैनर', 'Biometric Pixel & Crease Scanner')}
                    </span>
                  </div>

                  {photo && auto && auto.quality !== 'poor' && (
                    <button
                      type="button"
                      onClick={() => setShowOverlayOnPhoto((v) => !v)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                        showOverlayOnPhoto
                          ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
                          : 'bg-white/5 text-slate-300 border-white/15'
                      }`}
                    >
                      {showOverlayOnPhoto
                        ? tx('👁️ ପିକ୍ସେଲ୍ ରେଖା ଓ ପର୍ବତ ଦୃଶ୍ୟମାନ', '👁️ पिक्सेल रेखा व पर्वत दृश्यमान', '👁️ Crease & Mount Overlay ON')
                        : tx('📷 କେବଳ ମୂଳ ଫଟୋ', '📷 केवल मूल फोटो', '📷 Original Photo')}
                    </button>
                  )}
                </div>

                {/* Video / Photo Viewport with Live Detected Crease & Mount SVG Overlay */}
                <div className="relative w-full h-[350px] sm:h-[400px] rounded-2xl bg-black/90 border border-amber-400/20 overflow-hidden flex items-center justify-center">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${camOn ? 'block' : 'hidden'}`}
                  />

                  {!camOn && photo && (
                    <div className="relative inline-block max-h-full max-w-full">
                      <img
                        src={photo}
                        alt="Palm Capture"
                        className="max-h-[340px] sm:max-h-[380px] w-auto h-auto block rounded-xl"
                      />

                      {/* REAL Computer-Vision Detected Lines & Mounts Overlay (1:1 Pixel Aligned with Image) */}
                      {showOverlayOnPhoto && auto && auto.quality !== 'poor' && (
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="absolute inset-0 w-full h-full pointer-events-none"
                        >
                          {/* Detected Hand Bounding Box */}
                          {auto.palmBox && (
                            <rect
                              x={auto.palmBox.x0 * 100}
                              y={auto.palmBox.y0 * 100}
                              width={(auto.palmBox.x1 - auto.palmBox.x0) * 100}
                              height={(auto.palmBox.y1 - auto.palmBox.y0) * 100}
                              fill="none"
                              stroke="#22d3ee"
                              strokeWidth="0.45"
                              strokeDasharray="1.5 1.5"
                            />
                          )}

                          {/* 7 Detected Rekha Polylines from Real Pixel Ridges */}
                          {auto.lineTraces &&
                            REKHA_KEYS.map((rk) => {
                              const pts = auto.lineTraces?.[rk] || [];
                              if (pts.length < 2 || (auto.lines[rk]?.conf || 0) < 0.22) return null;
                              const pathData = pts
                                .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x * 100},${pt.y * 100}`)
                                .join(' ');
                              return (
                                <g key={rk}>
                                  <path
                                    d={pathData}
                                    fill="none"
                                    stroke={REKHA_META[rk].color}
                                    strokeWidth="1.15"
                                    strokeLinecap="round"
                                  />
                                  <circle
                                    cx={pts[0].x * 100}
                                    cy={pts[0].y * 100}
                                    r="1.1"
                                    fill={REKHA_META[rk].color}
                                  />
                                </g>
                              );
                            })}

                          {/* 9 Detected Graha Parvata Centers */}
                          {auto.mountCenters &&
                            PARVAT_KEYS.map((pk) => {
                              const mc = auto.mountCenters?.[pk];
                              if (!mc) return null;
                              const isRaised = auto.mounts[pk]?.level === 'raised';
                              return (
                                <g key={pk}>
                                  <circle
                                    cx={mc.x * 100}
                                    cy={mc.y * 100}
                                    r={isRaised ? 3.2 : 2.4}
                                    fill={PLANET_META[pk].color}
                                    fillOpacity="0.28"
                                    stroke={PLANET_META[pk].color}
                                    strokeWidth="0.5"
                                  />
                                  <text
                                    x={mc.x * 100}
                                    y={mc.y * 100 + 0.9}
                                    textAnchor="middle"
                                    fontSize="2.6"
                                    fill="#ffffff"
                                    fontWeight="bold"
                                  >
                                    {PLANET_META[pk].symbol}
                                  </text>
                                </g>
                              );
                            })}
                        </svg>
                      )}
                    </div>
                  )}

                  {!camOn && !photo && (
                    <div className="text-center p-6 space-y-3 relative z-10">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400/25 to-amber-600/10 border-2 border-amber-400/50 flex items-center justify-center mx-auto text-amber-300 shadow-[0_0_30px_rgba(245,158,11,0.25)]">
                        <Hand className="w-8 h-8" />
                      </div>
                      <p className="text-sm sm:text-base font-extrabold text-white max-w-sm mx-auto leading-snug">
                        {tx(
                          'ହାତ ପାପୁଲିର ସ୍ପଷ୍ଟ ଫଟୋ ନିଅନ୍ତୁ କିମ୍ବା ଅପଲୋଡ୍ କରନ୍ତୁ',
                          'हथेली का स्पष्ट फोटो लें या अपलोड करें',
                          'Capture or upload a clear photo of your palm'
                        )}
                      </p>
                      <p className="text-xs text-amber-200/80 max-w-xs mx-auto">
                        {tx(
                          '(ସିଧା ଆଲୋକରେ ପାପୁଲିକୁ କ୍ୟାମେରା ଆଗରେ ସିଧା ରଖନ୍ତୁ — YCbCr ଚର୍ମ ଓ ରେଖା ସ୍ୱୟଂ ଚିହ୍ନଟ ହେବ)',
                          '(सीधी रोशनी में हथेली को कैमरे के सामने रखें — त्वचा व रेखाएं स्वतः पहचानी जाएंगी)',
                          '(Position palm flat under even lighting — YCbCr skin & ridge lines are extracted directly from pixels)'
                        )}
                      </p>
                    </div>
                  )}

                  {/* Alignment Silhouette Guide when idle or camera active */}
                  {(camOn || !photo) && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-35">
                      <svg
                        className="w-60 h-72 stroke-amber-400 fill-none"
                        viewBox="0 0 200 260"
                        strokeDasharray="4 4"
                        strokeWidth="1.5"
                      >
                        <path d="M 60,230 C 50,190 35,160 40,140 C 45,120 60,125 65,145 C 75,170 85,185 90,195 M 90,195 L 90,65 C 90,50 105,50 105,65 L 105,150 M 105,150 L 110,45 C 110,30 125,30 125,45 L 125,150 M 125,150 L 130,55 C 130,40 145,40 145,55 L 145,155 M 145,155 L 150,85 C 150,70 165,70 165,85 L 165,175 C 165,220 150,240 120,245 Z" />
                      </svg>
                    </div>
                  )}

                  {/* Corner HUD Target Brackets */}
                  <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-amber-400 pointer-events-none" />
                  <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-amber-400 pointer-events-none" />
                  <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-amber-400 pointer-events-none" />
                  <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-amber-400 pointer-events-none" />
                </div>
              </div>

              {/* Scanner Action Controls */}
              <div className="mt-4 pt-3 border-t border-white/10 space-y-3">
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {!camOn ? (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm transition shadow-lg"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{tx('କ୍ୟାମେରା ଚାଲୁ କରନ୍ତୁ', 'कैमरा चालू करें', 'Start Live Camera')}</span>
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs sm:text-sm transition shadow-lg"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>{tx('ଫଟୋ ଉଠାନ୍ତୁ ଓ ସ୍କାନ୍', 'फोटो लें व स्कैन करें', 'Snap & Scan')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="px-3.5 py-3 rounded-xl border border-rose-400/50 hover:bg-rose-500/10 text-rose-300 font-bold text-xs transition"
                      >
                        {tx('ବନ୍ଦ', 'बंद', 'Stop')}
                      </button>
                    </div>
                  )}

                  <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-amber-400/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 font-bold text-xs sm:text-sm cursor-pointer transition">
                    <Upload className="w-4 h-4 text-amber-400" />
                    <span>{tx('ଗ୍ୟାଲେରୀରୁ ଫଟୋ ବାଛନ୍ତୁ', 'गैलरी से फोटो चुनें', 'Upload Palm Photo')}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleRunCalibrationPalm}
                    className="flex-1 flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-sky-400/35 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 font-bold text-xs transition cursor-pointer"
                  >
                    <Activity className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>
                      {tx(
                        'କ୍ୟାଲିବ୍ରେସନ୍ ନମୁନା ଦ୍ୱାରା CV ସ୍କାନର୍ ପରୀକ୍ଷା କରନ୍ତୁ',
                        'कैलिब्रेशन नमूने से CV स्कैनर परीक्षण करें',
                        'Test Pixel CV Engine with Calibration Sample'
                      )}
                    </span>
                  </button>

                  {photo && !camOn && (
                    <button
                      type="button"
                      onClick={() => executeScan(undefined, dataSource === 'calibration_sample' ? 'calibration_sample' : 'camera_scan')}
                      className="px-4 py-2.5 rounded-xl bg-amber-400/20 border border-amber-400/50 hover:bg-amber-400/30 text-amber-200 font-bold text-xs transition cursor-pointer"
                    >
                      {tx('ପୁଣି ସ୍କାନ୍', 'पुनः स्कैन', 'Re-Scan')}
                    </button>
                  )}
                </div>

                {camErr && <p className="text-xs text-rose-300 font-semibold">{camErr}</p>}
                {autoErr && <p className="text-xs text-rose-300 font-semibold">{autoErr}</p>}
              </div>
            </div>

            {/* Right Column: Live Interactive 3D Anatomical Palm Twin + Real Pixel Telemetry */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
              <Palm3D
                mounts={parvat}
                lines={rekha}
                scanning={scanning}
                hasData={hasActiveData}
                hasta={hasta}
                selectedElement={selectedElement}
                onSelectElement={(el) => setSelectedElement(el)}
                lang={L}
                heightClass="h-[370px] sm:h-[410px]"
                canUsePro3D={canUseDual3D}
                onRequestUnlock3D={() =>
                  promptReward(
                    'palm_dual_3d_24h',
                    tx('3D ସ୍କଲ୍ପଟ୍ ଓ X-Ray Holoscan ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ', '3D स्कल्प्ट व X-Ray Holoscan २४ घंटे अनलॉक करें', 'Unlock 3D Sculpt & Holoscan X-Ray (24h Free)')
                  )
                }
              />

              {/* Real Biometric Pixel Telemetry & Best Practices Panel */}
              <div className="rounded-3xl border border-white/15 bg-cosmic-950/90 p-5 space-y-3 shadow-xl">
                {auto && auto.quality !== 'poor' ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>
                          {dataSource === 'calibration_sample'
                            ? tx(
                                'କ୍ୟାଲିବ୍ରେସନ୍ ନମୁନା ପିକ୍ସେଲ୍ ମାପ (CV Test)',
                                'कैलिब्रेशन नमूना पिक्सेल माप (CV Test)',
                                'Calibration Sample Telemetry (Real Pixel CV)'
                              )
                            : tx(
                                'ବାସ୍ତବ ପିକ୍ସେଲ୍ ବାୟୋମେଟ୍ରିକ୍ ମାପ',
                                'वास्तविक पिक्सेल बायोमेट्रिक माप',
                                'Real Pixel Biometric Telemetry'
                              )}
                        </span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 font-black text-xs">
                        {auto.quality === 'good'
                          ? tx('ଉତ୍କୃଷ୍ଟ (High Clarity)', 'उत्कृष्ट (High Clarity)', 'High Clarity')
                          : tx('ମଧ୍ୟମ (Fair)', 'मध्यम (Fair)', 'Fair')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-black/50 border border-white/10">
                        <span className="text-slate-400 block text-[11px]">
                          {tx('ଚର୍ମ କ୍ଷେତ୍ର', 'त्वचा क्षेत्र', 'Skin Pixels')}
                        </span>
                        <span className="font-extrabold text-amber-200 text-sm">
                          {Math.round(auto.skinPct * 100)}%
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-black/50 border border-white/10">
                        <span className="text-slate-400 block text-[11px]">
                          {tx('ପାପୁଲି ଅନୁପାତ', 'हथेली अनुपात', 'Palm Aspect')}
                        </span>
                        <span className="font-extrabold text-sky-200 text-sm">{auto.aspect}:1</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-black/50 border border-white/10">
                        <span className="text-slate-400 block text-[11px]">
                          {tx('ରେଖା ଗଭୀରତା', 'रेखा कंट्रास्ट', 'Ridge Energy')}
                        </span>
                        <span className="font-extrabold text-emerald-200 text-sm">
                          {auto.metrics ? `${auto.metrics.ridgeEnergy} ΔL` : '—'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-black/50 border border-white/10">
                        <span className="text-slate-400 block text-[11px]">
                          {tx('ଅଙ୍ଗୁଳି ଅଗ୍ର', 'अंगुली अग्र', 'Fingertip')}
                        </span>
                        <span className="font-extrabold text-rose-200 text-sm">
                          {TIP_LABELS[auto.fingerTip || tip][L]}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <h3 className="text-xs sm:text-sm font-extrabold text-amber-200 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-400" />
                      <span>
                        {tx(
                          'ସଠିକ୍ ସ୍କାନିଂ ଓ 3D ବିଶ୍ଳେଷଣ ମାର୍ଗଦର୍ଶିକା',
                          'सटीक स्कैनिंग एवं 3D विश्लेषण निर्देश',
                          'Biometric Scanning & 3D Inspection Guide'
                        )}
                      </span>
                    </h3>
                    <div className="grid sm:grid-cols-3 gap-2 text-xs text-slate-200">
                      <div className="p-2.5 rounded-xl bg-black/40 border border-white/10 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          {tx(
                            'ପାପୁଲିକୁ ସିଧା ଆଲୋକରେ ସମତଳ ରଖନ୍ତୁ।',
                            'हथेली को सीधी रोशनी में सपाट रखें।',
                            'Keep palm flat under clear, direct light.'
                          )}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-black/40 border border-white/10 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          {tx(
                            'ଉପର 3D ହାତକୁ ମାଉସ୍ ଦ୍ୱାରା ଘୁରାଇ ୯ ପର୍ବତ ଦେଖନ୍ତୁ।',
                            'ऊपर 3D हाथ को घुमाकर ९ पर्वतों का उभार देखें।',
                            'Rotate the 3D hand above to inspect all 9 mounts.'
                          )}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-black/40 border border-white/10 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          {tx(
                            '୧୦୦% ଡିଭାଇସ୍ ଭିତରେ ସୁରକ୍ଷିତ ପିକ୍ସେଲ୍ ଗଣନା।',
                            '१००% डिवाइस के भीतर सुरक्षित पिक्सेल गणना।',
                            '100% private on-device pixel computation.'
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. MODE 2: Synchronized 3D + 2D Interactive Sacred Palm Chakra Map */}
      {activeMode === 'chakra' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive 3D Palm + Precision 2D Vector Map */}
            <div className="lg:col-span-7 space-y-5">
              <Palm3D
                mounts={parvat}
                lines={rekha}
                scanning={false}
                hasData={hasActiveData}
                hasta={hasta}
                selectedElement={selectedElement}
                onSelectElement={(el) => setSelectedElement(el)}
                lang={L}
                heightClass="h-[400px] sm:h-[450px]"
                canUsePro3D={canUseDual3D}
                onRequestUnlock3D={() =>
                  promptReward(
                    'palm_dual_3d_24h',
                    tx('3D ସ୍କଲ୍ପଟ୍ ଓ X-Ray Holoscan ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ', '3D स्कल्प्ट व X-Ray Holoscan २४ घंटे अनलॉक करें', 'Unlock 3D Sculpt & Holoscan X-Ray (24h Free)')
                  )
                }
              />

              {/* Quick Select Pill Buttons for 7 Rekhas & 9 Parvatas */}
              <div className="rounded-3xl border border-amber-400/30 bg-cosmic-950/90 p-5 space-y-3">
                <span className="text-xs font-extrabold text-amber-300 uppercase tracking-wider block">
                  {tx(
                    '୭ ମହା-ରେଖା ଓ ୯ ଗ୍ରହ ପର୍ବତ ଚୟନ କରନ୍ତୁ (Click to Inspect in 3D)',
                    '७ महा-रेखा व ९ ग्रह पर्वत चुनें',
                    'Select Any of the 7 Core Lines or 9 Planetary Mounts'
                  )}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {REKHA_KEYS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSelectedElement({ type: 'rekha', key: k })}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
                        selectedElement?.key === k
                          ? 'border-2 border-amber-400 bg-amber-400/25 text-amber-100 shadow-lg'
                          : 'border border-white/10 bg-white/5 text-slate-300 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: REKHA_META[k].color }}
                      />
                      <span>{REKHA_META[k][L === 'or' ? 'shortOr' : L === 'hi' ? 'shortHi' : 'shortEn']}</span>
                    </button>
                  ))}
                  {PARVAT_KEYS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSelectedElement({ type: 'parvat', key: k })}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                        selectedElement?.key === k
                          ? 'border-2 border-sky-400 bg-sky-400/25 text-sky-100 shadow-lg'
                          : 'border border-white/10 bg-white/5 text-slate-300 hover:text-white'
                      }`}
                    >
                      {PLANET_META[k].symbol}{' '}
                      {PLANET_META[k][L === 'or' ? 'labelOr' : L === 'hi' ? 'labelHi' : 'labelEn']}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Deep Shastric Inspector Card for Selected 3D Element */}
            <div className="lg:col-span-5 rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#17112b] to-[#080a18] p-6 space-y-4 shadow-2xl">
              {((activeInspectElement.type === 'rekha' && !isFreePalmRekha(activeInspectElement.key as RekhaKey)) ||
                activeInspectElement.type === 'parvat') &&
              !canUseDeepInsights ? (
                <div className="p-5 rounded-2xl border border-amber-400/40 bg-black/50 text-center space-y-3">
                  <Lock className="w-8 h-8 text-amber-300 mx-auto" />
                  <h4 className="text-base font-black text-amber-200">
                    {activeInspectElement.type === 'rekha'
                      ? REKHA_TITLES[activeInspectElement.key as RekhaKey]?.[L]
                      : PARVAT_T[activeInspectElement.key as ParvatKey]?.[L]}
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tx(
                      'ଆୟୁ, ବୁଦ୍ଧି ଓ ହୃଦୟ ରେଖା ମାଗଣା ଅଟେ। ଭାଗ୍ୟ, ସୂର୍ଯ୍ୟ, ବିବାହ ରେଖା ଓ ୯ ପର୍ବତର ବିସ୍ତୃତ ଫଳ ପାଇଁ ୧ ଛୋଟ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ କିମ୍ବା ₹୨୯ ପ୍ୟାକ୍ ନିଅନ୍ତୁ।',
                      'आयु, बुद्धि व हृदय रेखाएं मुफ्त हैं। भाग्य, सूर्य, विवाह रेखा व ९ पर्वतों के विस्तृत फल हेतु १ विज्ञापन देखें या ₹२९ पैक लें।',
                      'Life, Head & Heart lines are Free Forever. Watch 1 short ad for 24h access or unlock all 7 Lines & 9 Mounts for ₹29.'
                    )}
                  </p>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        promptReward(
                          'palm_deep_scan_24h',
                          tx('୭ ରେଖା ଓ ୯ ପର୍ବତ ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ', '७ रेखा व ९ पर्वत २४ घंटे अनलॉक करें', 'Unlock All 7 Lines & 9 Mounts (24h Free)')
                        )
                      }
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                    >
                      {tx('୧ ବିଜ୍ଞାପନରେ ୨୪ ଘଣ୍ଟା ମାଗଣା', '१ विज्ञापन से २४ घंटे मुफ्त', 'Watch 1 Short Ad (24h Free)')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void entitlementService.purchasePlan('palm_studio_29')}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                    >
                      {tx('₹୨୯ ଆଜୀବନ ସାମୁଦ୍ରିକ ପ୍ୟାକ୍', '₹२९ आजीवन सामुद्रिक पैक', 'Unlock Lifetime Pack (₹29)')}
                    </button>
                  </div>
                </div>
              ) : selectedRekhaVerdict ? (
                <div className="space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-4 h-4 rounded-full shadow-lg"
                        style={{ backgroundColor: REKHA_META[activeInspectElement.key as RekhaKey].color }}
                      />
                      <h4 className="text-base sm:text-lg font-extrabold text-amber-200">
                        {selectedRekhaVerdict.title}
                      </h4>
                    </div>
                  </div>

                  {/* Authentic Sanskrit/Odia Shloka */}
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/35 space-y-1">
                    <span className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wider block">
                      {tx('ଶାସ୍ତ୍ରୋକ୍ତ ପ୍ରମାଣ ଶ୍ଳୋକ', 'शास्त्रोक्त प्रमाण श्लोक', 'Scriptural Shloka')}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-amber-100 leading-relaxed">
                      {selectedRekhaVerdict.shloka}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                      <span className="text-slate-400 block">{tx('ଅଧିପତି ଗ୍ରହ', 'अधिपति ग्रह', 'Ruling Planet')}</span>
                      <span className="font-bold text-amber-200">{selectedRekhaVerdict.graha}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                      <span className="text-slate-400 block">{tx('ସକ୍ରିୟ କାଳଚକ୍ର', 'सक्रिय कालचक्र', 'Active Span')}</span>
                      <span className="font-bold text-sky-200">{selectedRekhaVerdict.kalaChakra}</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-black/55 border border-white/10 space-y-2">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block">
                      {tx('ଶାସ୍ତ୍ରୀୟ ଲକ୍ଷଣ ଓ ଫଳାଫଳ', 'शास्त्रीय लक्षण व फलाफल', 'Shastric Significance & Verdict')}
                    </span>
                    <p className="text-xs text-amber-200/90 font-semibold">{selectedRekhaVerdict.lakshana}</p>
                    <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{selectedRekhaVerdict.phala}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/30 space-y-1.5">
                    <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider block">
                      {tx('ବୈଦିକ ବୀଜ ମନ୍ତ୍ର ଓ ଉପାୟ', 'वैदिक बीज मंत्र एवं उपाय', 'Vedic Mantra & Remedy')}
                    </span>
                    <p className="text-xs font-bold text-amber-200">{selectedRekhaVerdict.mantra}</p>
                    <p className="text-xs sm:text-sm text-emerald-100">{selectedRekhaVerdict.upay}</p>
                  </div>

                  <div className="text-xs text-slate-400 font-medium flex items-center justify-between pt-1">
                    <span>
                      {tx('ପ୍ରମାଣ ଗ୍ରନ୍ଥ: ', 'प्रमाण ग्रन्थ: ', 'Source Scripture: ')}
                      <strong className="text-slate-200">{selectedRekhaVerdict.source}</strong>
                    </span>
                  </div>
                </div>
              ) : selectedParvatVerdict ? (
                <div className="space-y-4 animate-in fade-in">
                  <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
                    <span className="text-2xl">{PLANET_META[activeInspectElement.key as ParvatKey].symbol}</span>
                    <h4 className="text-base sm:text-lg font-extrabold text-amber-200">
                      {selectedParvatVerdict.title}
                    </h4>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/35 space-y-1">
                    <span className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wider block">
                      {tx('ସାମୁଦ୍ରିକ ପର୍ବତ ଶ୍ଳୋକ', 'सामुद्रिक पर्वत श्लोक', 'Planetary Mount Shloka')}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-amber-100 leading-relaxed">
                      {selectedParvatVerdict.shloka}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-black/55 border border-white/10 space-y-2">
                    <span className="text-xs font-bold text-sky-400 uppercase tracking-wider block">
                      {tx('ଗ୍ରହ କାରକତ୍ୱ ଓ ଫଳ', 'ग्रह कारकत्व व फल', 'Planetary Influence')}
                    </span>
                    <p className="text-xs text-amber-200 font-bold">{selectedParvatVerdict.lakshana}</p>
                    <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{selectedParvatVerdict.phala}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-400/30 space-y-1">
                    <span className="text-xs font-bold text-sky-300 uppercase tracking-wider block">
                      {tx('ଗ୍ରହ ଶାନ୍ତି ମନ୍ତ୍ର ଓ ଦାନ', 'ग्रह शांति मंत्र व दान', 'Planetary Harmonization')}
                    </span>
                    <p className="text-xs sm:text-sm text-sky-100 font-medium">{selectedParvatVerdict.upay}</p>
                  </div>

                  <div className="text-xs text-slate-400 font-medium">
                    {tx('ପ୍ରମାଣ ଗ୍ରନ୍ଥ: ', 'प्रमाण ग्रन्थ: ', 'Source Scripture: ')}
                    <strong className="text-slate-200">{selectedParvatVerdict.source}</strong>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* 5. MODE 3: Detailed Astrological Customizer with Live 3D Preview */}
      {activeMode === 'manual' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-amber-400/30 bg-cosmic-950/90 p-6 shadow-2xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-amber-200 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-amber-400" />
                  <span>
                    {tx(
                      'ଜ୍ୟୋତିଷୀୟ ନିର୍ଦ୍ଦିଷ୍ଟ ହସ୍ତ ପରୀକ୍ଷା (ସମ୍ପୂର୍ଣ୍ଣ 3D ସମନ୍ୱିତ)',
                      'विस्तृत ज्योतिषीय हस्त परीक्षा (3D समन्वित)',
                      'Astrological Line & Mount Evaluator (Live 3D Synced)'
                    )}
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {tx(
                    'ପ୍ରତ୍ୟେକ ରେଖାର ଗଭୀରତା, ଦୈର୍ଘ୍ୟ, ଚିହ୍ନ ଓ ୯ ପର୍ବତର ସ୍ଥିତି ଚୟନ କରି ତୁରନ୍ତ ଶାସ୍ତ୍ରୀୟ ପତ୍ରିକା ପ୍ରସ୍ତୁତ କରନ୍ତୁ',
                    'प्रत्येक रेखा की गहराई, लंबाई, चिह्न व ९ पर्वतों की स्थिति चुनकर तुरंत शास्त्रीय पत्रिका तैयार करें',
                    'Customize line length, depth, sacred marks, and mount elevations to generate an exact Shastric report'
                  )}
                </p>
              </div>
            </div>

            {/* Pancha Bhuta Hand Type, Thumb, Fingertips, Knots & Manibandha */}
            <div className="grid sm:grid-cols-2 md:grid-cols-5 gap-3">
              <label className="text-xs sm:text-sm text-slate-200 space-y-1.5 block">
                <span className="font-bold text-amber-200">
                  {tx('ହସ୍ତ ପ୍ରକୃତି (ପଞ୍ଚଭୂତ)', 'हस्त प्रकृति (पंचभूत)', 'Hand Element')}
                </span>
                <select
                  value={hasta}
                  onChange={(e) => {
                    markManualEdit();
                    setHasta(e.target.value as HastaType);
                  }}
                  className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs sm:text-sm text-slate-100"
                >
                  <option value="vayu">{tx('ବାୟୁ ହସ୍ତ (ବିଚାରଶୀଳ)', 'वायु हस्त (विचारशील)', 'Air (Intellectual)')}</option>
                  <option value="agni">{tx('ଅଗ୍ନି ହସ୍ତ (ଊର୍ଜାବାନ)', 'अग्नि हस्त (ऊर्जावान)', 'Fire (Dynamic)')}</option>
                  <option value="jala">{tx('ଜଳ ହସ୍ତ (ଭାବପ୍ରବଣ)', 'जल हस्त (भावुक)', 'Water (Intuitive)')}</option>
                  <option value="prithvi">{tx('ପୃଥ୍ୱୀ ହସ୍ତ (କର୍ମଠ)', 'पृथ्वी हस्त (कर्मठ)', 'Earth (Practical)')}</option>
                  <option value="akasha">{tx('ମିଶ୍ର ହସ୍ତ (ସନ୍ତୁଳିତ)', 'मिश्र हस्त (संतुलित)', 'Mixed (Versatile)')}</option>
                </select>
              </label>

              <label className="text-xs sm:text-sm text-slate-200 space-y-1.5 block">
                <span className="font-bold text-amber-200">
                  {tx('ବୃଦ୍ଧାଙ୍ଗୁଳି (ସଂକଳ୍ପ ବଳ)', 'अंगूठा (संकल्प)', 'Thumb Willpower')}
                </span>
                <select
                  value={flex}
                  onChange={(e) => {
                    markManualEdit();
                    setFlex(e.target.value as any);
                  }}
                  className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs sm:text-sm text-slate-100"
                >
                  <option value="flexible">{tx('ନମନୀୟ (ଅନୁକୂଳନଶୀଳ)', 'लचीला (अनुकूलनशील)', 'Flexible (Adaptable)')}</option>
                  <option value="medium">{tx('ମଧ୍ୟମ (ସନ୍ତୁଳିତ)', 'मध्यम (संतुलित)', 'Medium (Balanced)')}</option>
                  <option value="stiff">{tx('କଠିନ (ଦୃଢ଼ ସଂକଳ୍ପ)', 'कड़ा (दृढ़ संकल्पी)', 'Stiff (Firm Will)')}</option>
                </select>
              </label>

              <label className="text-xs sm:text-sm text-slate-200 space-y-1.5 block">
                <span className="font-bold text-amber-200">
                  {tx('ଅଙ୍ଗୁଳି ଅଗ୍ର (Tip)', 'अंगुली अग्र', 'Fingertip Type')}
                </span>
                <select
                  value={tip}
                  onChange={(e) => {
                    markManualEdit();
                    setTip(e.target.value as AnguliTip);
                  }}
                  className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs sm:text-sm text-slate-100"
                >
                  <option value="conic">{tx('ଶଙ୍ଖାକାର (କଳାପ୍ରେମୀ)', 'शंखाकार (कलाप्रेमी)', 'Conic (Artistic)')}</option>
                  <option value="pointed">{tx('ନୁକିଲା (ଅଧ୍ୟାତ୍ମିକ)', 'नुकीला (आध्यात्मिक)', 'Pointed (Spiritual)')}</option>
                  <option value="square">{tx('ଚତୁଃସ୍କନ୍ଧ (ବ୍ୟବସ୍ଥିତ)', 'चौकोर (व्यवस्थित)', 'Square (Systematic)')}</option>
                  <option value="spatulate">{tx('ଚାପଟା (କାର୍ଯ୍ୟଦକ୍ଷ)', 'चपटा (कार्यदक्ष)', 'Spatulate (Active)')}</option>
                  <option value="mixed">{tx('ମିଶ୍ର (ସାଧାରଣ)', 'मिश्र (सामान्य)', 'Mixed')}</option>
                </select>
              </label>

              <label className="text-xs sm:text-sm text-slate-200 space-y-1.5 block">
                <span className="font-bold text-amber-200">
                  {tx('ଅଙ୍ଗୁଳି ଗ୍ରନ୍ଥି (Knots)', 'ग्रंथि', 'Finger Knots')}
                </span>
                <select
                  value={knots}
                  onChange={(e) => {
                    markManualEdit();
                    setKnots(e.target.value as any);
                  }}
                  className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs sm:text-sm text-slate-100"
                >
                  <option value="smooth">{tx('ମସୃଣ (ତ୍ୱରିତ ନିର୍ଣ୍ଣୟ)', 'मुलायम (त्वरित निर्णय)', 'Smooth (Intuitive)')}</option>
                  <option value="knotted">{tx('ଗ୍ରନ୍ଥିଯୁକ୍ତ (ତାର୍କିକ)', 'ग्रंथियुक्त (तार्किक)', 'Knotted (Analytical)')}</option>
                  <option value="mixed">{tx('ମିଶ୍ର', 'मिश्र', 'Mixed')}</option>
                </select>
              </label>

              <label className="text-xs sm:text-sm text-slate-200 space-y-1.5 block">
                <span className="font-bold text-amber-200">
                  {tx('ମଣିବନ୍ଧ ବଳୟ (Wrist)', 'मणिबन्ध रेखा', 'Bracelet Lines')}
                </span>
                <select
                  value={manibandhaCount}
                  onChange={(e) => {
                    markManualEdit();
                    setManibandhaCount(Number(e.target.value));
                  }}
                  className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs sm:text-sm text-slate-100"
                >
                  <option value={0}>{tx('ଅନିର୍ଦ୍ଧାରିତ / ଦୃଶ୍ୟମାନ ନୁହେଁ', 'अनिर्धारित / दृश्य नहीं', 'Not Observed')}</option>
                  <option value={1}>{tx('୧ ରେଖା (ସଂଘର୍ଷ-ସିଦ୍ଧି)', '१ रेखा', '1 Bracelet Line')}</option>
                  <option value={2}>{tx('୨ ରେଖା (କର୍ମ-ସୁଖ)', '२ रेखा', '2 Bracelet Lines')}</option>
                  <option value={3}>{tx('୩ ରେଖା (ତ୍ରିସୂତ୍ର ରାଜଯୋଗ)', '३ रेखा (त्रिसूत्र शुभ)', '3 Bracelet Lines (Auspicious)')}</option>
                  <option value={4}>{tx('୪ ରେଖା (ଶତାୟୁ-ମହାଭାଗ୍ୟ)', '४ रेखा (शतायु-महाभाग्य)', '4 Bracelet Lines (Rare)')}</option>
                </select>
              </label>
            </div>

            {/* 7 Core Lines Customizer */}
            <div className="space-y-3">
              <h4 className="text-xs sm:text-sm font-bold text-amber-300 uppercase tracking-wider">
                {tx('୭ ମୁଖ୍ୟ ରେଖା ବିଶ୍ଳେଷଣ ନିର୍ଣ୍ଣୟ', '७ मुख्य रेखा लक्षण', '7 Core Lines Configuration')}
              </h4>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {REKHA_KEYS.map((k) => (
                  <div key={k} className="p-4 rounded-2xl border border-white/10 bg-black/40 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-bold text-amber-100">{REKHA_TITLES[k][L]}</span>
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: REKHA_META[k].color }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-xs">
                      <select
                        value={rekha[k].visible}
                        onChange={(e) => {
                          markManualEdit();
                          setRekha((prev) => ({
                            ...prev,
                            [k]: { ...prev[k], visible: e.target.value as any },
                          }));
                        }}
                        className="rounded-lg bg-cosmic-950 border border-white/15 px-2 py-1.5 text-slate-200"
                      >
                        <option value="clear">{tx('ସ୍ପଷ୍ଟ', 'स्पष्ट', 'Clear')}</option>
                        <option value="faint">{tx('କ୍ଷୀଣ', 'क्षीण', 'Faint')}</option>
                        <option value="broken">{tx('ଖଣ୍ଡିତ', 'खंडित', 'Broken')}</option>
                        <option value="absent">{tx('ଅଭାବ', 'अभाव', 'Absent')}</option>
                      </select>

                      <select
                        value={rekha[k].length}
                        onChange={(e) => {
                          markManualEdit();
                          setRekha((prev) => ({
                            ...prev,
                            [k]: { ...prev[k], length: e.target.value as any },
                          }));
                        }}
                        className="rounded-lg bg-cosmic-950 border border-white/15 px-2 py-1.5 text-slate-200"
                      >
                        <option value="long">{tx('ଦୀର୍ଘ', 'दीर्घ', 'Long')}</option>
                        <option value="medium">{tx('ମଧ୍ୟମ', 'मध्यम', 'Medium')}</option>
                        <option value="short">{tx('ହ୍ରସ୍ୱ', 'ह्रस्व', 'Short')}</option>
                      </select>

                      <select
                        value={rekha[k].depth}
                        onChange={(e) => {
                          markManualEdit();
                          setRekha((prev) => ({
                            ...prev,
                            [k]: { ...prev[k], depth: e.target.value as any },
                          }));
                        }}
                        className="rounded-lg bg-cosmic-950 border border-white/15 px-2 py-1.5 text-slate-200"
                      >
                        <option value="deep">{tx('ଗଭୀର', 'गंभीर', 'Deep')}</option>
                        <option value="medium">{tx('ମଧ୍ୟମ', 'मध्यम', 'Medium')}</option>
                        <option value="shallow">{tx('ଉଥିଲା', 'उथला', 'Shallow')}</option>
                      </select>
                    </div>

                    {/* Auspicious Marks */}
                    <div className="pt-1 flex flex-wrap gap-1">
                      {MARKS.slice(0, 6).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => toggleRekhaMark(k, m)}
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold transition ${
                            rekha[k].marks.includes(m)
                              ? 'border border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {MARK_T[m][L]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 9 Mounts Customizer */}
            <div className="space-y-3">
              <h4 className="text-xs sm:text-sm font-bold text-amber-300 uppercase tracking-wider">
                {tx('୯ ଗ୍ରହ ପର୍ବତ ଉନ୍ନତି ସ୍ଥିତି', '९ ग्रह पर्वत स्थिति', '9 Planetary Mount Elevations')}
              </h4>
              <div className="grid sm:grid-cols-3 gap-2.5">
                {PARVAT_KEYS.map((k) => (
                  <label
                    key={k}
                    className="p-3 rounded-xl border border-white/10 bg-black/30 block text-xs sm:text-sm space-y-1"
                  >
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <span>{PLANET_META[k].symbol}</span>
                      <span>{PARVAT_T[k][L]}</span>
                    </span>
                    <select
                      value={parvat[k].level}
                      onChange={(e) => {
                        markManualEdit();
                        setParvat((prev) => ({
                          ...prev,
                          [k]: { ...prev[k], level: e.target.value as any },
                        }));
                      }}
                      className="w-full rounded-lg bg-cosmic-950 border border-white/15 px-3 py-1.5 text-slate-200"
                    >
                      <option value="raised">{tx('ଉନ୍ନତ (Raised)', 'उन्नत (Raised)', 'Raised')}</option>
                      <option value="normal">{tx('ସାମାନ୍ୟ (Normal)', 'सामान्य (Normal)', 'Normal')}</option>
                      <option value="flat">{tx('ଚପଟା (Flat)', 'चपटा (Flat)', 'Flat')}</option>
                      <option value="depressed">{tx('ଦବା (Depressed)', 'दबा (Depressed)', 'Depressed')}</option>
                    </select>
                  </label>
                ))}
              </div>
            </div>

            {/* Submit Assessment */}
            <button
              type="button"
              onClick={executeManualAssessment}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-slate-950 font-black text-sm sm:text-base hover:shadow-xl transition-all shadow-amber-500/20"
            >
              <Sparkles className="w-4 h-4" />
              <span>{tx('ଶାସ୍ତ୍ରୀୟ ନିର୍ଣ୍ଣୟ ପ୍ରସ୍ତୁତ କରନ୍ତୁ', 'शास्त्रीय निर्णय तैयार करें', 'Generate Authentic Shastric Report')}</span>
            </button>
          </div>
        </div>
      )}

      {/* 6. MODE 4: Sacred Samudrika Yogas & Auspicious Chinhas Encyclopedia */}
      {activeMode === 'shastra' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Active Samudrika Yogas in User's Hand */}
          <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#17112b] to-[#070916] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-amber-400" />
              <h3 className="text-base sm:text-lg font-extrabold text-amber-200">
                {tx(
                  'ଆପଣଙ୍କ ହସ୍ତରେ ସକ୍ରିୟ ସାମୁଦ୍ରିକ ରାଜଯୋଗ ଓ ସିଦ୍ଧି ଯୋଗ',
                  'आपके हाथ में सक्रिय सामुद्रिक राजयोग एवं सिद्धि योग',
                  'Active Samudrika Yogas Detected in Your Palm Configuration'
                )}
              </h3>
            </div>

            {!hasActiveData ? (
              <div className="p-6 rounded-2xl border border-amber-400/25 bg-slate-950/60 text-center space-y-3">
                <p className="text-sm font-bold text-amber-200">
                  {tx(
                    'ଆପଣଙ୍କ ହାତର ବାସ୍ତବ ରାଜଯୋଗ ଚିହ୍ନଟ ପାଇଁ ପ୍ରଥମେ ପାପୁଲି ସ୍କାନ୍ କରନ୍ତୁ କିମ୍ବା ବିସ୍ତୃତ ପରୀକ୍ଷାରେ ଲକ୍ଷଣ ଚୟନ କରନ୍ତୁ।',
                    'आपके हाथ के वास्तविक राजयोग पहचानने के लिए पहले हथेली स्कैन करें या विस्तृत परीक्षा में लक्षण चुनें।',
                    'Scan your palm photo or enter your observations in Detailed Customizer to detect real Samudrika Yogas in your hand.'
                  )}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveMode('camera')}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                  >
                    {tx('ପାପୁଲି ସ୍କାନ୍ କରନ୍ତୁ', 'हथेली स्कैन करें', 'Scan Palm Now')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMode('manual')}
                    className="px-4 py-2 rounded-xl border border-white/20 bg-white/5 text-slate-200 font-bold text-xs cursor-pointer"
                  >
                    {tx('ବିସ୍ତୃତ ପରୀକ୍ଷା ଖୋଲନ୍ତୁ', 'विस्तृत परीक्षा खोलें', 'Open Detailed Customizer')}
                  </button>
                </div>
              </div>
            ) : !canUseDeepInsights ? (
              <div className="p-6 rounded-2xl border border-amber-400/35 bg-black/55 text-center space-y-3">
                <Lock className="w-7 h-7 text-amber-300 mx-auto" />
                <p className="text-sm font-bold text-amber-200">
                  {tx(
                    `🔒 ଆପଣଙ୍କ ହସ୍ତରେ ${liveVerdict.yogas.length}ଟି ସାମୁଦ୍ରିକ ରାଜଯୋଗ ଚିହ୍ନଟ ହୋଇଛି — ଦେଖିବା ପାଇଁ ୧ ବିଜ୍ଞାପନ କିମ୍ବା ₹୨୯ ପ୍ୟାକ୍ ନିଅନ୍ତୁ`,
                    `🔒 आपकी हथेली में ${liveVerdict.yogas.length} सामुद्रिक राजयोग पहचाने गए — १ विज्ञापन या ₹२९ पैक से अनलॉक करें`,
                    `🔒 ${liveVerdict.yogas.length} Samudrika Yogas Detected — Watch 1 Short Ad (24h Free) or ₹29 Pack`
                  )}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      promptReward(
                        'palm_deep_scan_24h',
                        tx('ସମସ୍ତ ରାଜଯୋଗ ଓ ୭ ରେଖା ୨୪ ଘଣ୍ଟା ଅନଲକ୍', 'सभी राजयोग व ७ रेखा २४ घंटे अनलॉक', 'Unlock Raja Yogas & 7 Lines (24h Free)')
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    {tx('୧ ବିଜ୍ଞାପନ (୨୪ଘ)', '१ विज्ञापन (२४घ)', '1 Ad (24h Free)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void entitlementService.purchasePlan('palm_studio_29')}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    ₹29 {tx('ପ୍ୟାକ୍', 'पैक', 'Pack')}
                  </button>
                </div>
              </div>
            ) : liveVerdict.yogas.length === 0 ? (
              <div className="p-5 rounded-2xl border border-white/10 bg-black/40 text-xs sm:text-sm text-slate-300">
                {tx(
                  'ବର୍ତ୍ତମାନ ସ୍କାନ୍/ଚୟନରେ କୌଣସି ବିଶେଷ ରାଜଯୋଗ ସକ୍ରିୟ ନୁହେଁ — ଉନ୍ନତ ଆଲୋକରେ ପୁନଃ ସ୍କାନ୍ କରନ୍ତୁ କିମ୍ବା ରେଖା ଓ ପର୍ବତର ଫଳ ପତ୍ରିକାରେ ଦେଖନ୍ତୁ।',
                  'वर्तमान स्कैन/चयन में कोई विशेष राजयोग सक्रिय नहीं है — बेहतर रोशनी में पुनः स्कैन करें या विस्तृत पत्रिका देखें।',
                  'No major classical Raja Yoga combination is active in the current scan/configuration — inspect individual line & mount verdicts in the Full Patrika.'
                )}
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {liveVerdict.yogas.map((yg) => (
                  <div
                    key={yg.id}
                    className="p-5 rounded-2xl border border-amber-400/30 bg-black/50 space-y-2.5 shadow-lg hover:border-amber-400/60 transition"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="px-3 py-1 rounded-full text-xs font-extrabold text-slate-950"
                        style={{ backgroundColor: yg.color }}
                      >
                        {yg.badge}
                      </span>
                      <span className="text-xs text-slate-400 font-semibold">{yg.source}</span>
                    </div>
                    <h4 className="text-sm sm:text-base font-extrabold text-amber-100">{yg.title}</h4>
                    <p className="text-xs font-bold text-amber-300/95 bg-amber-500/10 p-2.5 rounded-xl border border-amber-400/25">
                      {yg.shloka}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{yg.meaning}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 6 Sacred Auspicious Palm Symbols (Matsya, Padma, Shankha, Chakra, Trishula, Dhvaja) */}
          <div className="rounded-3xl border border-white/15 bg-cosmic-950/90 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-400" />
              <h3 className="text-base sm:text-lg font-extrabold text-amber-200">
                {tx(
                  'ଗରୁଡ଼ ପୁରାଣ ଓ ସାମୁଦ୍ରିକ ତିଳକ: ଅଷ୍ଟ-ମଙ୍ଗଳ ଶୁଭ ଚିହ୍ନ ରହସ୍ୟ',
                  'गरुड़ पुराण व सामुद्रिक तिलक: शुभ हस्त चिह्न रहस्य',
                  'Garuda Purana & Samudrika Tilaka: Sacred Auspicious Palm Symbols'
                )}
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {AUSPICIOUS_CHINHAS.map((ch) => (
                <div
                  key={ch.id}
                  className="p-4 rounded-2xl border border-white/10 bg-black/45 hover:border-amber-400/40 transition space-y-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{ch.symbol}</span>
                    <div>
                      <h4 className="text-sm font-extrabold text-amber-200">{ch.name[L]}</h4>
                      <span className="text-[11px] text-sky-300 font-semibold">{ch.mount[L]}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{ch.phala[L]}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6B. MODE 5: Couple 2-Palm Hasta Milan & Palm-to-Kundali Shadbala Cross-Check */}
      {activeMode === 'couple_kundali' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="rounded-3xl border border-pink-400/35 bg-gradient-to-b from-[#1f102b] to-[#080a16] p-6 space-y-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-pink-200 flex items-center gap-2">
                  <Users className="w-5 h-5 text-pink-400" />
                  <span>{tx('ଦମ୍ପତି ୨-ହସ୍ତ ମିଳନ ଓ ଜନ୍ମ କୁଣ୍ଡଳୀ ଷଡ଼ବଳ ସମନ୍ୱୟ', 'दंपति २-हस्त मिलन एवं जन्म कुण्डली षड्बल समन्वय', 'Couple 2-Palm Hasta Milan & Kundali Shadbala Sync')}</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {tx(
                    'ଏହି ସୁବିଧାରେ ୨ଟି କାମ ହୁଏ: (୧) ଆପଣ ଓ ସାଥୀଙ୍କ ପାପୁଲି ମିଳନ ଏବଂ (୨) ନିଜ ଜନ୍ମ କୁଣ୍ଡଳୀ ଗ୍ରହ-ବଳ ସହ ହାତ ପର୍ବତର ତୁଳନା।',
                    'यह सुविधा २ काम करती है: (१) आपकी व पार्टनर की हथेली का विवाह-प्रेम मिलान, और (२) आपकी जन्म कुण्डली के ग्रह-बल (षड्बल) से हाथ के पर्वतों का मिलान।',
                    '2-in-1 Vedic Sync: (1) Compare your palm with your partner’s palm for relationship harmony, and (2) Cross-check your palm mounts with your saved Birth Kundali Shadbala.'
                  )}
                </p>
              </div>
              {!canUseCoupleKundali && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      promptReward(
                        'palm_couple_ad',
                        tx('ଦମ୍ପତି ହସ୍ତ ମିଳନ ଓ କୁଣ୍ଡଳୀ ସମନ୍ୱୟ ୨୪ ଘଣ୍ଟା ଅନଲକ୍', 'दंपति हस्त मिलन व कुण्डली समन्वय २४ घंटे अनलॉक', 'Unlock Couple & Kundali Sync (24h Free)')
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    {tx('୧ ବିଜ୍ଞାପନ (୨୪ ଘଣ୍ଟା)', '१ विज्ञापन (२४ घंटे)', '1 Ad (24h Free)')}
                  </button>
                  <button
                    type="button"
                    data-testid="palm-couple-buy49-btn"
                    onClick={() => void entitlementService.purchasePlan('palm_couple_kundali_49')}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    {tx('₹୪୯ ଆଜୀବନ ପ୍ୟାକ୍', '₹४९ आजीवन पैक', 'Unlock Lifetime ₹49')}
                  </button>
                </div>
              )}
            </div>

            {/* Always-Visible 3-Step Visual Explainer & Live Input Status */}
            <div data-testid="couple-kundali-explainer" className="grid md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl border border-pink-400/25 bg-slate-950/65 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-pink-200">
                    💞 {tx('ଭାଗ ୧: ଦମ୍ପତି ୨-ହସ୍ତ ମିଳନ (Hasta Milan)', 'भाग १: दंपति २-हस्त मिलन (Hasta Milan)', 'Part 1: Couple 2-Palm Compatibility')}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${hasActiveData ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                    {hasActiveData ? tx('✓ ଆପଣଙ୍କ ହାତ ପ୍ରସ୍ତୁତ', '✓ आपकी हथेली तैयार', '✓ Your Palm Ready') : tx('ପ୍ରଥମେ ନିଜ ହାତ ସ୍କାନ୍ କରନ୍ତୁ', 'पहले अपनी हथेली स्कैन करें', 'Scan Your Palm First')}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {tx(
                    'ପ୍ରଥମେ ଟ୍ୟାବ୍-୧ ରେ ନିଜ ପାପୁଲି ସ୍କାନ୍ (ବା ବିସ୍ତୃତ ପରୀକ୍ଷା ରେ ବାଛନ୍ତୁ)। ତା’ପରେ ଏଠାରେ ସାଥୀ (ପାର୍ଟନର-୨)ଙ୍କ ପାପୁଲି ଫଟୋ ଅପଲୋଡ୍ କରନ୍ତୁ କିମ୍ବା ତତ୍ତ୍ୱ, ହୃଦୟ ରେଖା ଓ ଶୁକ୍ର-ଗୁରୁ ପର୍ବତ ବାଛି ଦାମ୍ପତ୍ୟ ତାଳମେଳ ଦେଖନ୍ତୁ।',
                    'पहले टैब-१ से अपनी हथेली स्कैन करें। फिर यहाँ पार्टनर-२ की हथेली का फोटो अपलोड करें (या मैनुअल चुनें) — दोनों के पंचभूत तत्त्व, हृदय रेखा व शुक्र-गुरु पर्वत से दांपत्य तालमेल तुरंत दिखेगा।',
                    'Scan or customize your own palm in Tab 1, then upload Partner-2’s palm photo (or pick traits below) to compare 5-Element harmony, Heart Lines, and Venus-Jupiter marriage synergy.'
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-sky-400/25 bg-slate-950/65 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sky-200">
                    🪐 {tx('ଭାଗ ୨: ହସ୍ତ ପର୍ବତ ↔ ଜନ୍ମ କୁଣ୍ଡଳୀ ଷଡ଼ବଳ', 'भाग २: हस्त पर्वत ↔ जन्म कुण्डली षड्बल', 'Part 2: Palm Mounts ↔ Birth Kundali Sync')}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${kundaliCrossCheck.hasChart ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                    {kundaliCrossCheck.hasChart
                      ? `✓ ${kundaliCrossCheck.nativeName}`
                      : tx('କୁଣ୍ଡଳୀ ସେଭ୍ ହୋଇନାହିଁ', 'कुण्डली सेव नहीं है', 'No Saved Chart')}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {tx(
                    'ଆପଣଙ୍କ ଫ୍ୟାମିଲି ଭଲ୍ଟରେ ଥିବା ଜନ୍ମ କୁଣ୍ଡଳୀର ୭ଟି ମୁଖ୍ୟ ଗ୍ରହ (ସୂର୍ଯ୍ୟ–ମଙ୍ଗଳ) ଷଡ଼ବଳ % କୁ ଆପଣଙ୍କ ହାତର ୯ ପର୍ବତ ଉଚ୍ଚତା ସହ ତୁଳନା କରି ଦେଖାଏ — କେଉଁ ଗ୍ରହ ଜନ୍ମରୁ ଶକ୍ତିଶାଳୀ ଓ କେଉଁଟି କର୍ମ ଦ୍ୱାରା ଉନ୍ନତ ହୋଇଛି।',
                    'आपकी सेव की गई जन्म कुण्डली के ७ मुख्य ग्रहों (सूर्य–मंगल) के षड्बल % की तुलना आपकी हथेली के पर्वतों से करता है — जिससे पता चलता है कि कौन सा ग्रह जन्म से बली है और कौन पुरुषार्थ से सुधरा है।',
                    'Automatically reads your primary saved Birth Kundali from Family Vault and cross-checks its 7 planetary Shadbala strengths (Surya–Mangala) against your palm’s 9 planetary mounts.'
                  )}
                </p>
              </div>
            </div>

            {!canUseCoupleKundali ? (
              <div className="rounded-2xl border border-pink-400/30 bg-black/50 p-5 text-center space-y-3">
                <Lock className="w-7 h-7 text-pink-300 mx-auto" />
                <p className="text-sm font-bold text-pink-100">
                  {tx(
                    'ଦମ୍ପତି ୨-ହସ୍ତ ମିଳନ, ସାଥୀ ଫଟୋ ସ୍କାନ୍, ଜନ୍ମ କୁଣ୍ଡଳୀ ଷଡ଼ବଳ ସମନ୍ୱୟ ଓ ପ୍ରିଣ୍ଟେବଲ୍ A4 PDF ଅନଲକ୍ କରନ୍ତୁ।',
                    'दंपति २-हस्त मिलन, पार्टनर फोटो स्कैन, जन्म कुण्डली षड्बल मिलान व प्रिंटेबल A4 PDF अनलॉक करें।',
                    'Unlock Couple 2-Palm Matching, Partner-2 Photo Scan, Kundali Shadbala Cross-Check & Printable A4 PDF.'
                  )}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveMode('camera')}
                    className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-100 cursor-pointer"
                  >
                    ✋ {tx('ପ୍ରଥମେ ନିଜ ହାତ ସ୍କାନ୍ କରନ୍ତୁ', 'पहले अपनी हथेली स्कैन करें', 'Step 1: Scan Your Palm')}
                  </button>
                  <button
                    type="button"
                    onClick={() => openLinkedTab('jataka')}
                    className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-xs font-bold text-sky-200 cursor-pointer"
                  >
                    📜 {tx('ଜନ୍ମ କୁଣ୍ଡଳୀ ଟ୍ୟାବ୍ ଖୋଲନ୍ତୁ', 'जन्म कुण्डली टैब खोलें', 'Step 2: Save Birth Kundali')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Partner 1 Summary + Partner 2 Photo Scan / Selector & Match */}
                <div className="rounded-2xl border border-white/15 bg-black/45 p-5 space-y-4">
                  {/* Live Partner-1 Baseline Box */}
                  <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-extrabold text-emerald-200">
                        🙋 {tx('ପାର୍ଟନର-୧ (ଆପଣଙ୍କ ସକ୍ରିୟ ହାତ)', 'पार्टनर-१ (आपकी सक्रिय हथेली)', 'Partner-1 (Your Active Palm)')}: {seekerName || tx('ସାଧକ', 'साधक', 'Seeker')}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {elementLabel} • {REKHA_META.hridaya[L === 'or' ? 'shortOr' : L === 'hi' ? 'shortHi' : 'shortEn']}: <strong className="text-white">{rekha.hridaya.visible}</strong> • {tx('ଶୁକ୍ର', 'शुक्र', 'Venus')}: <strong className="text-white">{parvat.shukra.level}</strong>
                      </div>
                    </div>
                    {!hasActiveData && (
                      <button
                        type="button"
                        onClick={() => setActiveMode('camera')}
                        className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[11px] cursor-pointer"
                      >
                        {tx('ନିଜ ହାତ ସ୍କାନ୍ କରନ୍ତୁ', 'अपना हाथ स्कैन करें', 'Scan Your Palm')}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-extrabold text-amber-200">
                      💞 {tx('ପାର୍ଟନର-୨ (ସାଥୀ) ହସ୍ତ ସ୍କାନ୍ ବା ବିବରଣୀ', 'पार्टनर-२ (जीवनसाथी) हस्त स्कैन व विवरण', 'Partner-2 Palm Scan or Setup')}
                    </h4>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/45 text-pink-100 text-[11px] font-extrabold cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {partnerBScanning
                          ? tx('ସ୍କାନ୍ ଚାଲିଛି...', 'स्कैन हो रहा है...', 'Scanning...')
                          : tx('ସାଥୀଙ୍କ ହାତ ଫଟୋ ସ୍କାନ୍', 'पार्टनर की हथेली स्कैन करें', 'Upload Partner-2 Photo')}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        data-testid="palm-partner2-upload"
                        onChange={handlePartnerBFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {partnerBPhoto && (
                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/80 border border-pink-400/25 text-xs">
                      <img src={partnerBPhoto} alt="Partner 2 Palm" className="w-12 h-12 rounded-lg object-cover border border-white/15 shrink-0" />
                      <div className="space-y-0.5">
                        <div className="font-bold text-pink-200">
                          {partnerBScanSource === 'photo'
                            ? tx('✓ ସାଥୀଙ୍କ ଫଟୋରୁ ଲକ୍ଷଣ ସ୍ୱୟଂ ନିଆଯାଇଛି', '✓ पार्टनर की फोटो से लक्षण स्वतः पहचाने गए', '✓ Traits extracted from Partner-2 palm pixels')
                            : tx('ସାଥୀଙ୍କ ଫଟୋ ସଂଲଗ୍ନ', 'पार्टनर फोटो संलग्न', 'Partner-2 photo attached')}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {tx('ଆବଶ୍ୟକ ହେଲେ ତଳେ ମାନୁଆଲ୍ ସଂଶୋଧନ କରିପାରିବେ।', 'चाहें तो नीचे मैनुअल बदलाव कर सकते हैं।', 'You may fine-tune any detected dropdown below.')}
                        </div>
                      </div>
                    </div>
                  )}

                  {partnerBScanErr && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-semibold">
                      {partnerBScanErr}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                    <input
                      type="text"
                      value={partnerBName}
                      onChange={e => setPartnerBName(e.target.value)}
                      placeholder={tx('ସାଥୀଙ୍କ ନାମ', 'पार्टनर का नाम', 'Partner Name')}
                      className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white"
                    />
                    <select
                      value={partnerBHasta}
                      onChange={e => setPartnerBHasta(e.target.value as HastaType)}
                      className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white"
                    >
                      <option value="vayu">{tx('ବାୟୁ ହସ୍ତ', 'वायु हस्त', 'Air Hand')}</option>
                      <option value="agni">{tx('ଅଗ୍ନି ହସ୍ତ', 'अग्नि हस्त', 'Fire Hand')}</option>
                      <option value="jala">{tx('ଜଳ ହସ୍ତ', 'जल हस्त', 'Water Hand')}</option>
                      <option value="prithvi">{tx('ପୃଥ୍ୱୀ ହସ୍ତ', 'पृथ्वी हस्त', 'Earth Hand')}</option>
                      <option value="akasha">{tx('ଆକାଶ / ମିଶ୍ର', 'आकाश / मिश्र', 'Ether / Mixed')}</option>
                    </select>
                    <select
                      value={partnerBHeart}
                      onChange={e => setPartnerBHeart(e.target.value as 'clear' | 'faint' | 'broken')}
                      className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white"
                    >
                      <option value="clear">{tx('ହୃଦୟ ରେଖା: ସ୍ପଷ୍ଟ', 'हृदय रेखा: स्पष्ट', 'Heart: Clear')}</option>
                      <option value="faint">{tx('ହୃଦୟ ରେଖା: କ୍ଷୀଣ', 'हृदय रेखा: क्षीण', 'Heart: Faint')}</option>
                      <option value="broken">{tx('ହୃଦୟ ରେଖା: ଖଣ୍ଡିତ', 'हृदय रेखा: खंडित', 'Heart: Broken')}</option>
                    </select>
                    <select
                      value={partnerBVenus}
                      onChange={e => setPartnerBVenus(e.target.value as 'raised' | 'normal' | 'flat')}
                      className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white"
                    >
                      <option value="raised">{tx('ଶୁକ୍ର ପର୍ବତ: ଉନ୍ନତ', 'शुक्र पर्वत: उन्नत', 'Venus: Raised')}</option>
                      <option value="normal">{tx('ଶୁକ୍ର ପର୍ବତ: ସାମାନ୍ୟ', 'शुक्र पर्वत: सामान्य', 'Venus: Normal')}</option>
                      <option value="flat">{tx('ଶୁକ୍ର ପର୍ବତ: ଚପଟା', 'शुक्र पर्वत: चपटा', 'Venus: Flat')}</option>
                    </select>
                    <select
                      value={partnerBGuru}
                      onChange={e => setPartnerBGuru(e.target.value as 'raised' | 'normal' | 'flat')}
                      className="rounded-xl bg-slate-950 border border-white/15 px-3 py-2 text-white sm:col-span-2"
                    >
                      <option value="raised">{tx('ଗୁରୁ ପର୍ବତ: ଉନ୍ନତ', 'गुरु पर्वत: उन्नत', 'Jupiter: Raised')}</option>
                      <option value="normal">{tx('ଗୁରୁ ପର୍ବତ: ସାମାନ୍ୟ', 'गुरु पर्वत: सामान्य', 'Jupiter: Normal')}</option>
                      <option value="flat">{tx('ଗୁରୁ ପର୍ବତ: ଚପଟା', 'गुरु पर्वत: चपटा', 'Jupiter: Flat')}</option>
                    </select>
                  </div>

                  <div className="rounded-xl bg-pink-500/10 border border-pink-400/35 p-4 space-y-2 text-xs">
                    <div className="font-black text-pink-200 text-sm">{coupleCompat.tierLabel}</div>
                    <p className="font-bold text-amber-200">{coupleCompat.elementMatchTitle}</p>
                    <p className="text-slate-200">{coupleCompat.heartSyncSummary}</p>
                    <p className="text-emerald-200">{coupleCompat.venusGuruSummary}</p>
                    <p className="text-[11px] text-slate-400 italic">{coupleCompat.blessing}</p>
                  </div>
                </div>

                {/* Palm <-> Kundali Shadbala Sync */}
                <div className="rounded-2xl border border-white/15 bg-black/45 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-extrabold text-sky-200">
                      🪐 {tx('ଜନ୍ମ କୁଣ୍ଡଳୀ ଷଡ଼ବଳ ଓ ୯ ପର୍ବତ ମିଳାନ', 'जन्म कुण्डली षड्बल व ९ पर्वत मिलान', 'Kundali Shadbala vs Palm Mounts Sync')}
                    </h4>
                    <button
                      type="button"
                      data-testid="palm-open-kundali-btn"
                      onClick={() => openLinkedTab('jataka')}
                      className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[11px] font-bold cursor-pointer"
                    >
                      📜 {kundaliCrossCheck.hasChart ? tx('କୁଣ୍ଡଳୀ ବଦଳାନ୍ତୁ', 'कुण्डली बदलें', 'Edit / Switch Kundali') : tx('କୁଣ୍ଡଳୀ ସେଭ୍ କରନ୍ତୁ', 'जन्म कुण्डली बनाएँ', 'Open Birth Kundali')}
                    </button>
                  </div>
                  <p className="text-xs text-slate-200">{kundaliCrossCheck.summary}</p>
                  {!kundaliCrossCheck.hasChart ? (
                    <div className="rounded-xl bg-sky-500/10 border border-sky-400/30 p-4 space-y-2 text-xs text-slate-200">
                      <div className="font-bold text-sky-200">
                        {tx('କେମିତି ସଂଯୋଗ କରିବେ:', 'कैसे लिंक करें:', 'How to link your Birth Chart in 2 quick steps:')}
                      </div>
                      <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-300">
                        <li>{tx('ଉପର "କୁଣ୍ଡଳୀ ସେଭ୍ କରନ୍ତୁ" ବଟନ୍ ଦବାଇ ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ସ୍ଥାନ ଦିଅନ୍ତୁ।', 'ऊपर "जन्म कुण्डली बनाएँ" दबाकर जन्म तिथि, समय व स्थान सहेजें।', 'Click "Open Birth Kundali" above and save your Birth Date, Time & City.')}</li>
                        <li>{tx('ଏହି ଟ୍ୟାବ୍‌କୁ ଫେରିଆସନ୍ତୁ — ୭ଟି ଗ୍ରହର ଷଡ଼ବଳ % ସ୍ୱୟଂ ଦେଖାଯିବ।', 'इस टैब पर वापस आएँ — आपके ७ ग्रहों का षड्बल % व हथेली मिलान स्वतः दिखेगा।', 'Return here to see live 7-planet Shadbala % vs Palm Mount verification.')}</li>
                      </ol>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
                      {kundaliCrossCheck.rows.map(row => (
                        <div key={row.parvatKey} className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-amber-200">{PARVAT_T[row.parvatKey][L]}</div>
                            <div className="text-[11px] text-slate-400">{row.note}</div>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-bold shrink-0 ${
                            row.aligned ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                          }`}>
                            {row.shadbalaPct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => openLinkedTab('milan')}
                      className="sm:w-1/2 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Compass className="w-4 h-4 text-pink-300" />
                      <span>{tx('୩୬-ଗୁଣ ଅଷ୍ଟକୂଟ ମିଳନ', '३६-गुण अष्टकूट मिलान', 'Open 36-Guna Milan')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPatrikaPdfModal({ open: true, mode: 'couple_kundali' })}
                      className="sm:w-1/2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      <span>{tx('ଦମ୍ପତି ଓ କୁଣ୍ଡଳୀ PDF', 'दंपति व कुण्डली PDF', 'Export Sync PDF')}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. Comprehensive Shastric Report Card (Always visible once scanned or generated) */}
      {out && (
        <div ref={reportRef} className="space-y-6 pt-4 animate-in fade-in duration-300">
          {/* Report Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-cosmic-900/80 border border-amber-400/35 shadow-xl">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">📜</span>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-amber-200">
                  {tx(
                    'ପ୍ରାମାଣିକ ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର ମହା-ପତ୍ରିକା',
                    'प्रमाणिक सामुद्रिक शास्त्र महा-पत्रिका',
                    'Authentic Samudrika Shastra Grand Patrika'
                  )}
                </h3>
                <span className="text-xs text-slate-300">
                  {tx(
                    'ଗରୁଡ଼ ପୁରାଣ (ଅଧ୍ୟାୟ ୬୩–୬୫) ଓ ସାମୁଦ୍ରିକ ତିଳକ ଆଧାରିତ ନିର୍ଣ୍ଣୟ',
                    'गरुड़ पुराण (अध्याय ६३–६५) व सामुद्रिक तिलक आधारित',
                    'Based on Garuda Purana (Ch. 63–65) & Samudrika Tilaka'
                  )}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="palm-share-viral-btn"
                onClick={() => setShowViralCard(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs sm:text-sm font-black transition cursor-pointer shadow"
              >
                <Share2 className="w-4 h-4" />
                <span>{tx('WhatsApp କାର୍ଡ', 'WhatsApp कार्ड', 'WhatsApp Card')}</span>
              </button>

              <button
                type="button"
                data-testid="palm-patrika-pdf-btn"
                onClick={() => setPatrikaPdfModal({ open: true, mode: 'single' })}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black transition shadow-lg cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isAppAllFree() ? tx('ରାଜକୀୟ PDF', 'शाही PDF', 'Royal PDF') : tx('ରାଜକୀୟ PDF (₹୧୯ / ୧ Ad)', 'शाही PDF (₹१९ / १ Ad)', 'Royal PDF (₹19 / 1 Ad)')}</span>
              </button>
            </div>
          </div>

          {/* Grand Shastric Holistic Verdict */}
          <div className="p-6 sm:p-7 rounded-3xl border-2 border-amber-400/50 bg-gradient-to-br from-amber-500/20 via-[#181329] to-[#0a0c1a] shadow-2xl relative overflow-hidden space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🛕</span>
              <span className="text-xs sm:text-sm font-black text-amber-300 uppercase tracking-widest">
                {tx('ସମଗ୍ର ଶାସ୍ତ୍ରୀୟ ମହା-ନିର୍ଣ୍ଣୟ', 'समग्र शास्त्रीय महा-निर्णय', 'Grand Shastric Synthesis')}
              </span>
            </div>

            <p className="text-base sm:text-lg md:text-xl font-bold text-amber-100 leading-relaxed">
              {out.sum}
            </p>

            {/* Active Yogas Strip inside Report */}
            {liveVerdict.yogas.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                {liveVerdict.yogas.map((yg) => (
                  <div
                    key={yg.id}
                    className="p-3.5 rounded-2xl bg-black/55 border border-amber-400/30 space-y-1"
                  >
                    <div className="text-xs font-black text-amber-300">{yg.badge}</div>
                    <div className="text-xs font-bold text-white">{yg.title}</div>
                    <p className="text-[11px] text-slate-300 leading-snug">{yg.meaning}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 7 Core Lines Breakdown with Authentic Sanskrit/Odia Shlokas */}
          <div className="space-y-3">
            <h4 className="text-sm sm:text-base font-extrabold text-amber-200 flex items-center gap-2">
              <Scroll className="w-4 h-4 text-amber-400" />
              <span>
                {tx(
                  '୭ ମହା ରେଖାର ଶାସ୍ତ୍ରୋକ୍ତ ଶ୍ଳୋକ, ଫଳ ଓ ଉପାୟ',
                  '७ महा रेखाओं का शास्त्रोक्त श्लोक, फल व उपाय',
                  '7 Core Lines Detailed Shastric Analysis'
                )}
              </span>
            </h4>

            {/* 7 Core Lines Breakdown (3 Free Forever + 4 Gated Deep Lines) */}
            <div className="grid md:grid-cols-2 gap-4">
              {out.r.map((item: any) => {
                const lockedLine = !isFreePalmRekha(item.key as RekhaKey) && !canUseDeepInsights;
                if (lockedLine) {
                  return (
                    <div
                      key={item.key}
                      className="p-5 rounded-2xl border border-amber-400/35 bg-cosmic-950/90 space-y-2.5 shadow-lg flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-amber-100 flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded-full"
                              style={{ backgroundColor: REKHA_META[item.key as RekhaKey]?.color || '#ffd700' }}
                            />
                            <span>{item.title}</span>
                          </span>
                          <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                        </div>
                        <p className="text-xs text-slate-400 mt-2">
                          {tx(
                            'ଏହି ପ୍ରିମିୟମ୍ ରେଖା (ଭାଗ୍ୟ / ସୂର୍ଯ୍ୟ / ବିବାହ / ସ୍ୱାସ୍ଥ୍ୟ) ଓ ଉପାୟ ୧ ବିଜ୍ଞାପନରେ ୨୪ ଘଣ୍ଟା କିମ୍ବା ₹୨୯ ପ୍ୟାକ୍ ଦ୍ୱାରା ଅନଲକ୍ କରନ୍ତୁ।',
                            'इस प्रीमियम रेखा (भाग्य / सूर्य / विवाह / स्वास्थ्य) व उपाय को १ विज्ञापन से २४ घंटे या ₹२९ पैक द्वारा अनलॉक करें।',
                            'Watch 1 short ad (24h Free) or unlock all 7 Lines & Remedies permanently with the ₹29 Pack.'
                          )}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            promptReward(
                              'palm_deep_scan_24h',
                              tx('୭ ରେଖା ଓ ୯ ପର୍ବତ ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ', '७ रेखा व ९ पर्वत २४ घंटे अनलॉक करें', 'Unlock All 7 Lines & 9 Mounts (24h Free)')
                            )
                          }
                          className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                        >
                          {tx('୧ ବିଜ୍ଞାପନ (୨୪ଘ)', '१ विज्ञापन (२४घ)', '1 Ad (24h)')}
                        </button>
                        <button
                          type="button"
                          onClick={() => void entitlementService.purchasePlan('palm_studio_29')}
                          className="flex-1 py-2 px-3 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                        >
                          ₹29 {tx('ଅନଲକ୍', 'अनलॉक', 'Pack')}
                        </button>
                      </div>
                    </div>
                  );
                }
                return (
                <div
                  key={item.key}
                  className="p-5 rounded-2xl border border-white/15 bg-cosmic-950/85 hover:border-amber-400/45 transition space-y-3 shadow-lg"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-amber-100 flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full shadow"
                        style={{ backgroundColor: REKHA_META[item.key as RekhaKey]?.color || '#ffd700' }}
                      />
                      <span>{item.title}</span>
                    </span>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-amber-200 font-semibold">
                      {item.graha || REKHA_GRAHA[item.key as RekhaKey]?.[L]}
                    </span>
                  </div>

                  {/* Shloka Box */}
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs font-bold text-amber-200 leading-relaxed">
                    {item.shloka || REKHA_SHLOKA[item.key as RekhaKey]?.[L]}
                  </div>

                  <div className="text-xs sm:text-sm text-slate-200 leading-relaxed space-y-1.5 font-normal">
                    <p>
                      <strong className="text-amber-300 font-semibold">{tx('ଲକ୍ଷଣ: ', 'लक्षण: ', 'Signs: ')}</strong>
                      {item.lakshana}
                    </p>
                    <p>
                      <strong className="text-emerald-300 font-semibold">{tx('ଫଳ: ', 'फल: ', 'Verdict: ')}</strong>
                      {item.phala}
                    </p>
                  </div>

                  {item.upay && (
                    <div className="pt-2.5 border-t border-white/10 text-xs text-amber-200 space-y-1">
                      <div className="flex items-start gap-2">
                        <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>
                          <strong className="font-semibold">{tx('ଉପାୟ: ', 'उपाय: ', 'Remedy: ')}</strong>
                          {item.upay}
                        </span>
                      </div>
                      <div className="text-[11px] text-sky-300 pl-6">
                        {item.mantra || REKHA_MANTRA[item.key as RekhaKey]?.[L]}
                      </div>
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          </div>

          {/* 4 Life-Question Answers (Vivaha, Career, Wealth, Timeline) */}
          <div className="space-y-3">
            <h4 className="text-sm sm:text-base font-extrabold text-emerald-200 flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>{tx('ବିବାହ, କ୍ୟାରିଅର୍, ଧନ ଓ କାଳଚକ୍ର ପ୍ରଶ୍ନୋତ୍ତର', 'विवाह, करियर, धन व कालचक्र प्रश्नोत्तर', 'Vivaha, Career, Wealth & Life Timeline')}</span>
            </h4>
            {!canUseDeepInsights ? (
              <div className="rounded-2xl border border-amber-400/35 bg-black/55 p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-200">
                  <strong className="text-amber-300 block">{tx('🔒 ୪ଟି ଜୀବନ ପ୍ରଶ୍ନର ଶାସ୍ତ୍ରୀୟ ଉତ୍ତର ପ୍ରସ୍ତୁତ ଅଛି', '🔒 ४ प्रमुख जीवन प्रश्नों के शास्त्रीय उत्तर तैयार हैं', '🔒 4 Deep Life Answers Ready (Love, Career, Wealth, Timeline)')}</strong>
                  <span>{tx('୧ ଛୋଟ ବିଜ୍ଞାପନ ଦେଖନ୍ତୁ କିମ୍ବା ₹୨୯ ପ୍ୟାକ୍ ନିଅନ୍ତୁ।', '१ छोटा विज्ञापन देखें या ₹२९ पैक लें।', 'Watch 1 short ad (24h Free) or unlock forever for ₹29.')}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      promptReward(
                        'palm_deep_scan_24h',
                        tx('୭ ରେଖା ଓ ଜୀବନ ପ୍ରଶ୍ନୋତ୍ତର ୨୪ ଘଣ୍ଟା ଅନଲକ୍', '७ रेखा व जीवन प्रश्नोत्तर २४ घंटे अनलॉक', 'Unlock Deep Palm & Life Answers (24h Free)')
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    {tx('୧ ବିଜ୍ଞାପନ', '१ विज्ञापन', '1 Ad (24h Free)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void entitlementService.purchasePlan('palm_studio_29')}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    ₹29 {tx('ପ୍ୟାକ୍', 'पैक', 'Pack')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-3.5">
                {lifeQuestions.map(lq => (
                  <div key={lq.key} className="p-4 rounded-2xl border border-emerald-400/25 bg-black/55 space-y-1.5 text-xs">
                    <div className="font-black text-amber-200">{lq.title}</div>
                    <div className="font-bold text-emerald-300">{lq.headline}</div>
                    <p className="text-slate-200 leading-relaxed">{lq.detail}</p>
                    <p className="text-sky-300 font-semibold pt-1 border-t border-white/10">✦ {lq.remedy}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 9 Mounts & Elemental Nature */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* 9 Mounts Potency */}
            <div className="lg:col-span-7 space-y-3">
              <h4 className="text-sm sm:text-base font-extrabold text-amber-200 flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>{tx('୯ ଗ୍ରହ ପର୍ବତ ଶକ୍ତି ଓ ଶ୍ଳୋକ', '९ ग्रह पर्वत शक्ति व श्लोक', '9 Planetary Mount Potency')}</span>
              </h4>

              {!canUseDeepInsights ? (
                <div className="p-5 rounded-2xl border border-amber-400/35 bg-black/55 space-y-3 text-xs">
                  <div className="font-bold text-amber-200 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-amber-300" />
                    <span>{tx('୯ ଗ୍ରହ ପର୍ବତର ବିସ୍ତୃତ ଶ୍ଳୋକ ଓ ଉପାୟ ଅନଲକ୍ କରନ୍ତୁ', '९ ग्रह पर्वतों के विस्तृत श्लोक व उपाय अनलॉक करें', 'Unlock All 9 Planetary Mount Verdicts & Remedies')}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        promptReward(
                          'palm_deep_scan_24h',
                          tx('୯ ଗ୍ରହ ପର୍ବତ ୨୪ ଘଣ୍ଟା ଅନଲକ୍ କରନ୍ତୁ', '९ ग्रह पर्वत २४ घंटे अनलॉक करें', 'Unlock 9 Planetary Mounts (24h Free)')
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black cursor-pointer"
                    >
                      {tx('୧ ବିଜ୍ଞାପନ (୨୪ଘ)', '१ विज्ञापन (२४घ)', '1 Ad (24h Free)')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void entitlementService.purchasePlan('palm_studio_29')}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-black cursor-pointer"
                    >
                      ₹{formatNumber(29)} {tx('ପ୍ୟାକ୍', 'पैक', 'Pack')}
                    </button>
                  </div>
                </div>
              ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {out.p.map((item: any) => (
                  <div
                    key={item.key}
                    className="p-4 rounded-2xl border border-white/15 bg-black/55 space-y-2 text-xs sm:text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sky-200 flex items-center gap-1.5">
                        <span className="text-base">{PLANET_META[item.key as ParvatKey]?.symbol}</span>
                        <span>{item.title}</span>
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 font-bold">
                        {item.lakshana}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-200/85 font-semibold">
                      {item.shloka || PARVAT_SHLOKA[item.key as ParvatKey]?.[L]}
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">{item.phala}</p>
                    <p className="text-[11px] text-emerald-300 pt-1 border-t border-white/10">
                      {item.upay}
                    </p>
                  </div>
                ))}
              </div>
              )}
            </div>

            {/* Hand & Finger Elements */}
            <div className="lg:col-span-5 space-y-3">
              <h4 className="text-sm sm:text-base font-extrabold text-amber-200 flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>
                  {tx(
                    'ପଞ୍ଚଭୂତ ହସ୍ତ, ବୃଦ୍ଧାଙ୍ଗୁଳି ଓ ଅଙ୍ଗୁଳି ତତ୍ତ୍ୱ',
                    'पंचभूत हस्त, अंगूठा व अंगुली तत्त्व',
                    'Pancha-Bhuta, Willpower & Finger Morphology'
                  )}
                </span>
              </h4>

              <div className="space-y-3">
                {out.h.map((item: any) => (
                  <div
                    key={item.key}
                    className="p-4 rounded-2xl border border-white/15 bg-black/55 space-y-2 text-xs sm:text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <b className="text-rose-200 text-sm">{item.title}</b>
                      <span className="text-xs text-slate-400">{item.source}</span>
                    </div>
                    <p className="text-amber-100 font-semibold">{item.lakshana}</p>
                    <p className="text-slate-300 text-xs leading-relaxed">{item.phala}</p>
                    <p className="text-xs text-emerald-300 pt-1 border-t border-white/10">
                      ✨ {item.upay}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. Play Billing ₹19 / ₹29 / ₹49 Sachet & PRO/Pandit Bottom Upgrade Strip (hidden while everything is free for now) */}
      {!isAppAllFree() && (
      <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-slate-950/90 via-[#120e24]/90 to-slate-950/95 p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-amber-200">
              {tx('ରାଜକୀୟ ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର ଅପଗ୍ରେଡ୍ ଓ PDF ପ୍ୟାକ୍', 'शाही सामुद्रिक शास्त्र अपग्रेड व PDF पैक', 'Royal Samudrika Upgrades & Printable PDF Packs')}
            </h4>
            <p className="text-xs text-slate-400">
              {tx('ଆପଣଙ୍କ ଫୋନ୍‌ରେ ୧୦୦% ଅଫଲାଇନ୍ — କୌଣସି ସର୍ଭର ନୁହେଁ', 'आपके फ़ोन पर १००% सुरक्षित — Google Play द्वारा अनलॉक', '100% On-Device Analysis • Instant Play Billing Unlock')}
            </p>
          </div>
          {!isPro && (
            <button
              type="button"
              onClick={() => entitlementService.openModal({ tab: 'plans', focusSku: 'pro_annual' })}
              className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>PRO ₹499/yr</span>
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <button
            type="button"
            data-testid="palm-sachet-19"
            onClick={() => setPatrikaPdfModal({ open: true, mode: 'single' })}
            className="text-left p-4 rounded-2xl bg-black/55 border border-white/15 hover:border-amber-400/50 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-black text-amber-300">
              <span>{tx('A4 ସାମୁଦ୍ରିକ ପତ୍ରିକା PDF', 'A4 सामुद्रिक पत्रिका PDF', 'A4 Palm Patrika PDF')}</span>
              <span>₹19</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              {tx('ସ୍କାନ୍ ଫଟୋ, ୭ ରେଖା, ୯ ପର୍ବତ ଓ QR ମୋହର ସହିତ A4 PDF', 'स्कैन फोटो, ७ रेखा, ९ पर्वत व QR मुहर सहित A4 PDF', 'Scanned Palm Overlay, 7 Lines, 9 Mounts & QR A4 PDF')}
            </p>
          </button>

          <button
            type="button"
            data-testid="palm-sachet-29"
            onClick={() => void entitlementService.purchasePlan('palm_studio_29')}
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-amber-500/15 to-black/70 border border-amber-400/45 hover:border-amber-300 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-black text-amber-200">
              <span>{canUseDeepInsights ? tx('✓ ସାମୁଦ୍ରିକ ପ୍ରୋ ଅନଲକ୍', '✓ सामुद्रिक प्रो अनलॉक', '✓ Samudrika Pro Active') : tx('ସମ୍ପୂର୍ଣ୍ଣ ୭-ରେଖା ଓ 3D X-Ray', 'संपूर्ण ७-रेखा व 3D X-Ray', 'Full 7-Line & 3D X-Ray')}</span>
              <span>₹29</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              {tx('ଭାଗ୍ୟ-ବିବାହ-ସୂର୍ଯ୍ୟ ରେଖା, ୯ ପର୍ବତ, ବାମ-ଡାହାଣ ହାତ ଓ 3D X-Ray', 'भाग्य-विवाह-सूर्य रेखा, ९ पर्वत, बायाँ-दायाँ हाथ व 3D X-Ray', 'Fate/Sun/Marriage Lines, 9 Mounts, Left/Right & 3D X-Ray')}
            </p>
          </button>

          <button
            type="button"
            data-testid="palm-sachet-49"
            onClick={() => {
              if (canUseCoupleKundali) {
                setPatrikaPdfModal({ open: true, mode: 'couple_kundali' });
              } else {
                void entitlementService.purchasePlan('palm_couple_kundali_49');
              }
            }}
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-pink-500/15 to-black/70 border border-pink-400/45 hover:border-pink-300 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-black text-pink-200">
              <span>{canUseCoupleKundali ? tx('✓ ଦମ୍ପତି+କୁଣ୍ଡଳୀ ଅନଲକ୍', '✓ दंपति+कुण्डली अनलॉक', '✓ Couple+Kundali Active') : tx('ଦମ୍ପତି ମିଳନ + କୁଣ୍ଡଳୀ', 'दंपति मिलन + कुण्डली', 'Couple + Kundali Sync')}</span>
              <span>₹49</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              {tx('୨-ହସ୍ତ ବିବାହ ମିଳନ ଏବଂ ଜନ୍ମ କୁଣ୍ଡଳୀ ଷଡ଼ବଳ ସମନ୍ୱୟ PDF', '२-हस्त विवाह मिलान व जन्म कुण्डली षड्बल समन्वय PDF', '2-Palm Couple Match + Birth Chart Shadbala Sync PDF')}
            </p>
          </button>
        </div>
      </div>
      )}

      {/* Modals */}
      <AllIndiaLocationPickerModal
        open={locPickerOpen}
        onClose={() => setLocPickerOpen(false)}
        language={L}
        currentLocation={activeLocation}
        onSelectLocation={loc => {
          saveUserLocation(loc);
          setLocVersion(v => v + 1);
          setLocPickerOpen(false);
        }}
      />

      <ViralPalmCardModal
        open={showViralCard}
        onClose={() => setShowViralCard(false)}
        nativeName={seekerName}
        handContextLabel={handContext.title}
        elementLabel={elementLabel}
        yogas={liveVerdict.yogas}
        overallSummary={out?.sum || liveVerdict.sum}
        cityLabel={activeCityLabel}
        dateLabel={todayIso}
        palmPhotoUrl={photo || undefined}
      />

      <PalmPatrikaPdfModal
        open={patrikaPdfModal.open}
        onClose={() => setPatrikaPdfModal(prev => ({ ...prev, open: false }))}
        mode={patrikaPdfModal.mode}
        nativeName={seekerName}
        handContextLabel={handContext.title}
        cityLabel={activeCityLabel}
        dateLabel={todayIso}
        elementLabel={elementLabel}
        overallSummary={out?.sum || liveVerdict.sum}
        lines={(out?.r || liveVerdict.r).map((r: any) => ({
          key: r.key,
          title: r.title,
          phala: r.phala,
          upay: r.upay,
        }))}
        mountsSummary={(out?.p || liveVerdict.p).map((p: any) => `${p.title}: ${p.lakshana}`).join(' • ')}
        yogas={liveVerdict.yogas}
        palmPhotoUrl={photo || undefined}
        coupleHeadline={patrikaPdfModal.mode === 'couple_kundali' ? `${coupleCompat.tierLabel} — ${coupleCompat.heartSyncSummary}` : undefined}
        kundaliSummary={patrikaPdfModal.mode === 'couple_kundali' ? kundaliCrossCheck.summary : undefined}
      />

      <RewardedAdModal
        open={rewardModal.open}
        passKey={rewardModal.passKey}
        rewardTitle={rewardModal.title}
        onClose={() => setRewardModal(prev => ({ ...prev, open: false }))}
        onUnlocked={() => {
          const cb = rewardModal.onUnlocked;
          setRewardModal(prev => ({ ...prev, open: false, onUnlocked: undefined }));
          cb?.();
        }}
      />
    </div>
  );
};

export default AdvancePalmReader;
