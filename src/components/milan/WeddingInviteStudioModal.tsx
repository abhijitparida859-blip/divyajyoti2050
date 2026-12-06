import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import type { AdvancedMilanResult } from '../../types/milan';
import { entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import type { PlanSku } from '../../core/commerce/plans';
import { startLiveMusicPreview, stopLiveMusicPreview } from '../../core/social/royalMusicStudio';
import { RewardedAdModal } from '../commerce/RewardedAdModal';
import { WeddingAccessGateModal } from './WeddingAccessGateModal';
import {
  buildCoupleHashtag,
  buildDefaultProgrammes,
  buildDefaultWeddingInviteSpec,
  getRegionalWeddingMusicRecommendation,
  getWeddingCeremonyMeta,
  getWeddingDesignMeta,
  MAX_FAMILY_MEMBERS_PER_SIDE,
  WEDDING_CEREMONIES,
  WEDDING_DURATION_OPTIONS,
  WEDDING_MUSIC_GROUPS,
  WEDDING_SACRED_EMBLEMS,
  WEDDING_STUDIO_DESIGNS,
  WEDDING_VIDEO_STYLES,
  type WeddingCardPanelId,
  type WeddingCeremonyId,
  type WeddingDurationSec,
  type WeddingFamilyMember,
  type WeddingInviteSpec,
  type WeddingMusicGroupId,
  type WeddingThemePalette,
} from '../../core/social/weddingInviteCatalog';
import {
  exportSingleWeddingCardPng,
  exportWeddingBookletPdf,
  preloadWeddingAssets,
  renderWeddingCardPanelCanvas,
  type LoadedWeddingAssets,
} from '../../core/social/weddingInviteRenderer';
import {
  downloadOrShareWeddingVideo,
  renderWeddingVideoFrame,
  WEDDING_VIDEO_DURATION_SEC,
} from '../../core/social/weddingVideoEngine';
import {
  Calendar,
  Camera,
  Check,
  Clock,
  Crown,
  Download,
  FileText,
  Film,
  Heart,
  Image as ImageIcon,
  Lock,
  MapPin,
  MessageCircle,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Volume2,
  X,
} from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  result: AdvancedMilanResult;
  pairKey: string;
  groomCity: string;
  brideCity: string;
  stateEn: string;
  groomPhotoDataUrl?: string;
  bridePhotoDataUrl?: string;
}

type StudioOutputTab = 'cards' | 'video';
type DesignCategoryFilter = 'all' | WeddingThemePalette['category'];

const RELATION_PRESETS: Record<'or' | 'hi' | 'en', string[]> = {
  or: ['ପିତା', 'ମାତା', 'ଜେଜେବାପା', 'ଜେଜେମାଆ', 'ଦାଦା / କାକା', 'ଖୁଡ଼ୀ / କାକୀ', 'ବଡ଼ ଭାଇ', 'ଭାଉଜ', 'ଭଉଣୀ', 'ମାମୁଁ'],
  hi: ['पिता श्री', 'माता श्री', 'दादा जी', 'दादी जी', 'चाचा जी', 'चाची जी', 'बड़े भाई', 'भाभी जी', 'बहनोई / दीदी', 'मामा जी'],
  en: ['Father', 'Mother', 'Grandfather', 'Grandmother', 'Uncle (Chacha)', 'Aunt (Chachi)', 'Elder Brother', 'Sister-in-Law', 'Sister', 'Maternal Uncle'],
};

async function fileToCompressedAvatar(file: File): Promise<string | undefined> {
  if (typeof document === 'undefined') return undefined;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 360;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(undefined);
        const sMin = Math.min(img.width, img.height);
        const sx = (img.width - sMin) / 2;
        const sy = (img.height - sMin) / 2;
        ctx.drawImage(img, sx, sy, sMin, sMin, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => resolve(undefined);
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export const WeddingInviteStudioModal: React.FC<Props> = ({
  open,
  onClose,
  result,
  pairKey,
  groomCity,
  brideCity,
  stateEn,
  groomPhotoDataUrl,
  bridePhotoDataUrl,
}) => {
  const { language } = useI18n();
  useCommerce();
  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const [spec, setSpec] = useState<WeddingInviteSpec>(() =>
    buildDefaultWeddingInviteSpec({
      result,
      language,
      groomCity,
      brideCity,
      stateEn,
      groomPhotoDataUrl,
      bridePhotoDataUrl,
    })
  );

  // Sync key partner metadata cleanly if couple inputs change before modal opens
  useEffect(() => {
    if (!open) return;
    setSpec((prev) => ({
      ...prev,
      language,
      stateEn,
      groomName: result.groomName,
      brideName: result.brideName,
      groomCity: groomCity || prev.groomCity,
      brideCity: brideCity || prev.brideCity,
      hashtag: buildCoupleHashtag(result.groomName, result.brideName),
      totalGunaScore: result.totalScore,
      holisticPct: result.loveMarriageAnalysis?.soulmateScore ?? result.compatibilityIndex,
      groomRashiNakshatra: `${result.groomMoon.sign} (${result.groomMoon.nakshatra})`,
      brideRashiNakshatra: `${result.brideMoon.sign} (${result.brideMoon.nakshatra})`,
    }));
  }, [open, language, stateEn, result, groomCity, brideCity]);

  const [outputTab, setOutputTab] = useState<StudioOutputTab>('cards');
  const [activePanel, setActivePanel] = useState<WeddingCardPanelId>('cover');
  const [themeCategoryFilter, setThemeCategoryFilter] = useState<DesignCategoryFilter>('all');
  const [musicGroupFilter, setMusicGroupFilter] = useState<WeddingMusicGroupId>('all');
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string>('');
  const [busyAction, setBusyAction] = useState<string>('none');
  const [exportPct, setExportPct] = useState<number>(0);
  const [notice, setNotice] = useState<string>('');

  // Music & Video Live Playback State
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoTimeSec, setVideoTimeSec] = useState(0);
  const [loadedAssets, setLoadedAssets] = useState<LoadedWeddingAssets>({
    appLogo: null,
    groomPhoto: null,
    bridePhoto: null,
    emblemImg: null,
  });

  // Unlock Gate + Rewarded Ad Modal State
  const [gateOpen, setGateOpen] = useState(false);
  const [gateMode, setGateMode] = useState<'card' | 'video'>('card');
  const [rewardAdOpen, setRewardAdOpen] = useState(false);
  const [rewardMode, setRewardMode] = useState<'card' | 'video'>('card');
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const cardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cancelExportRef = useRef<{ cancelled: boolean }>({ cancelled: false });
  const customPickedRef = useRef<{ videoStyle: boolean; sacredEmblem: boolean }>({
    videoStyle: false,
    sacredEmblem: false,
  });

  const cardAccess = entitlementService.getWeddingInviteAccess('card', pairKey);
  const videoAccess = entitlementService.getWeddingInviteAccess('video', pairKey);

  const regionMusic = useMemo(
    () => getRegionalWeddingMusicRecommendation(spec.stateEn, spec.ceremonyId),
    [spec.stateEn, spec.ceremonyId]
  );

  const filteredDesigns = useMemo(
    () =>
      themeCategoryFilter === 'all'
        ? WEDDING_STUDIO_DESIGNS
        : WEDDING_STUDIO_DESIGNS.filter((d) => d.category === themeCategoryFilter),
    [themeCategoryFilter]
  );

  const filteredMusicTracks = useMemo(() => {
    if (musicGroupFilter === 'all') return regionMusic.tracks;
    if (musicGroupFilter === 'classic_flute') {
      return regionMusic.tracks.filter(
        (tr) => tr.musicGroup === 'classic_flute' || tr.musicGroup === 'celebration_extra'
      );
    }
    return regionMusic.tracks.filter((tr) => tr.musicGroup === musicGroupFilter);
  }, [regionMusic.tracks, musicGroupFilter]);

  const activeDurationSec = Math.max(5, spec.durationSec || WEDDING_VIDEO_DURATION_SEC);
  const muhurtaSuggestions = result.muhurta?.upcomingVivahaDates?.slice(0, 3) || [];

  // Stop music & cancel active export cleanly when modal closes
  useEffect(() => {
    if (!open) {
      cancelExportRef.current.cancelled = true;
      stopLiveMusicPreview();
      setIsMusicPlaying(false);
      return;
    }
    if (typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !gateOpen && !rewardAdOpen && busyAction === 'none') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopLiveMusicPreview();
    };
  }, [open, gateOpen, rewardAdOpen, busyAction, onClose]);

  // Preload couple photos + official logo + selected sacred emblem artwork
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void preloadWeddingAssets(spec).then((assets) => {
      if (!cancelled) setLoadedAssets(assets);
    });
    return () => {
      cancelled = true;
    };
  }, [open, spec.groomPhotoDataUrl, spec.bridePhotoDataUrl, spec.sacredEmblem]);

  // Render Live HD Card Preview whenever Cards Mode inputs change
  useEffect(() => {
    if (!open || outputTab !== 'cards' || typeof document === 'undefined') return;
    let cancelled = false;
    const render = async () => {
      const effectiveSpec: WeddingInviteSpec = {
        ...spec,
        showPreviewWatermark: !cardAccess.allowed,
      };
      const canvas = await renderWeddingCardPanelCanvas(effectiveSpec, activePanel);
      if (!cancelled && canvas) {
        cardCanvasRef.current = canvas;
        try {
          setCardPreviewUrl(canvas.toDataURL('image/png', 0.92));
        } catch {
          /* ignore */
        }
      }
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [open, outputTab, activePanel, spec, cardAccess.allowed]);

  // Animate 9:16 6-Style Multi-Duration Video Preview loop
  useEffect(() => {
    if (!open || outputTab !== 'video' || typeof window === 'undefined') return;
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setVideoTimeSec((prev) => {
        const safePrev = prev >= activeDurationSec ? 0 : prev;
        const next = videoPlaying ? (safePrev + dt) % activeDurationSec : safePrev;
        const vc = videoCanvasRef.current;
        if (vc) {
          const vctx = vc.getContext('2d');
          if (vctx) {
            renderWeddingVideoFrame(
              vctx,
              vc.width,
              vc.height,
              next,
              { ...spec, showPreviewWatermark: !videoAccess.allowed },
              loadedAssets
            );
          }
        }
        return next;
      });
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [open, outputTab, videoPlaying, activeDurationSec, spec, videoAccess.allowed, loadedAssets]);

  if (!open || typeof document === 'undefined') return null;

  const handleSelectCeremony = (ceremonyId: WeddingCeremonyId) => {
    const meta = getWeddingCeremonyMeta(ceremonyId);
    const rec = getRegionalWeddingMusicRecommendation(spec.stateEn, ceremonyId);
    setSpec((prev) => ({
      ...prev,
      ceremonyId,
      dressCode: meta.defaultDressCode[language],
      musicTrackId: prev.customAudioUrl ? prev.musicTrackId : rec.recommendedTrackId,
    }));
  };

  const handleSelectDesign = (th: WeddingThemePalette) => {
    setSpec((prev) => ({
      ...prev,
      themeId: th.id,
      videoStyle: customPickedRef.current.videoStyle ? prev.videoStyle : th.defaultVideoStyle,
      sacredEmblem: customPickedRef.current.sacredEmblem ? prev.sacredEmblem : th.defaultEmblem,
    }));
    setVideoTimeSec(0);
  };

  const handleSelectMusicGroup = (groupId: WeddingMusicGroupId) => {
    setMusicGroupFilter(groupId);
    const candidates =
      groupId === 'all'
        ? regionMusic.tracks
        : groupId === 'classic_flute'
        ? regionMusic.tracks.filter((tr) => tr.musicGroup === 'classic_flute' || tr.musicGroup === 'celebration_extra')
        : regionMusic.tracks.filter((tr) => tr.musicGroup === groupId);
    if (groupId !== 'all' && candidates.length > 0 && !candidates.some((c) => c.id === spec.musicTrackId) && !spec.customAudioUrl) {
      const nextTrack = candidates[0].id;
      setSpec((prev) => ({ ...prev, musicTrackId: nextTrack }));
      if (isMusicPlaying) startLiveMusicPreview(nextTrack, undefined, spec.customAudioStartSec || 0);
    }
  };

  const handleToggleMusic = () => {
    if (isMusicPlaying) {
      stopLiveMusicPreview();
      setIsMusicPlaying(false);
    } else {
      const started = startLiveMusicPreview(
        spec.musicTrackId,
        spec.customAudioUrl,
        spec.customAudioStartSec || 0
      );
      setIsMusicPlaying(started);
    }
  };

  const handleCustomAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (spec.customAudioUrl && spec.customAudioUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(spec.customAudioUrl);
      } catch {
        /* ignore */
      }
    }
    const url = URL.createObjectURL(file);
    setSpec((prev) => ({
      ...prev,
      customAudioUrl: url,
      customAudioName: file.name,
      customAudioStartSec: 0,
    }));
    const ok = startLiveMusicPreview(spec.musicTrackId, url, 0);
    setIsMusicPlaying(ok);
    setNotice(
      L(
        `✓ ନିଜ ଗୀତ ଯୋଡ଼ାଗଲା: ${file.name}`,
        `✓ आपका अपना गाना जुड़ गया: ${file.name}`,
        `✓ Custom song attached: ${file.name}`
      )
    );
  };

  const handlePartnerPhotoUpload = async (who: 'groom' | 'bride', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToCompressedAvatar(file);
    if (!dataUrl) return;
    setSpec((prev) => ({
      ...prev,
      ...(who === 'groom' ? { groomPhotoDataUrl: dataUrl } : { bridePhotoDataUrl: dataUrl }),
    }));
  };

  const addFamilyMember = (side: 'groom' | 'bride') => {
    setSpec((prev) => {
      const key = side === 'groom' ? 'groomFamilyMembers' : 'brideFamilyMembers';
      const list = prev[key] || [];
      if (list.length >= MAX_FAMILY_MEMBERS_PER_SIDE) return prev;
      const presets = RELATION_PRESETS[language];
      const nextMember: WeddingFamilyMember = {
        id: `${side}_fam_${Date.now()}_${list.length}`,
        relation: presets[list.length % presets.length],
        name: '',
      };
      return { ...prev, [key]: [...list, nextMember] };
    });
  };

  const updateFamilyMember = (
    side: 'groom' | 'bride',
    id: string,
    patch: Partial<Pick<WeddingFamilyMember, 'name' | 'relation'>>
  ) => {
    setSpec((prev) => {
      const key = side === 'groom' ? 'groomFamilyMembers' : 'brideFamilyMembers';
      return {
        ...prev,
        [key]: (prev[key] || []).map((m) => (m.id === id ? { ...m, ...patch } : m)),
      };
    });
  };

  const removeFamilyMember = (side: 'groom' | 'bride', id: string) => {
    setSpec((prev) => {
      const key = side === 'groom' ? 'groomFamilyMembers' : 'brideFamilyMembers';
      return {
        ...prev,
        [key]: (prev[key] || []).filter((m) => m.id !== id),
      };
    });
  };

  const ensureAccessOrGate = (mode: 'card' | 'video', fn: () => void) => {
    const current = entitlementService.getWeddingInviteAccess(mode, pairKey);
    if (current.allowed) {
      fn();
      return;
    }
    setGateMode(mode);
    setPendingAction(() => fn);
    setGateOpen(true);
  };

  const runCardExport = async (action: 'download' | 'share') => {
    if (busyAction !== 'none') return;
    ensureAccessOrGate('card', async () => {
      setBusyAction(action);
      try {
        const res = await exportSingleWeddingCardPng(spec, activePanel, action);
        if (res === 'shared' || res === 'downloaded') {
          if (cardAccess.via === 'credit') entitlementService.consumePosterStudioCredit();
          setNotice(
            action === 'share'
              ? L('✓ HD ବିବାହ କାର୍ଡ ସେୟାର ପାଇଁ ପ୍ରସ୍ତୁତ!', '✓ HD विवाह कार्ड WhatsApp शेयर हेतु तैयार!', '✓ HD Wedding Card ready for WhatsApp Share!')
              : L('✓ HD PNG ବିବାହ କାର୍ଡ ଡାଉନଲୋଡ୍ ହେଲା!', '✓ HD PNG विवाह कार्ड डाउनलोड हुआ!', '✓ HD PNG Wedding Card saved!')
          );
        }
      } finally {
        setBusyAction('none');
      }
    });
  };

  const runBookletPdf = async (action: 'download' | 'share') => {
    if (busyAction !== 'none') return;
    ensureAccessOrGate('card', async () => {
      setBusyAction('pdf');
      try {
        const res = await exportWeddingBookletPdf(spec, action);
        if (res !== 'failed') {
          if (cardAccess.via === 'credit') entitlementService.consumePosterStudioCredit();
          setNotice(
            L(
              '✓ ୩-ପୃଷ୍ଠା ସମ୍ପୂର୍ଣ୍ଣ ବିବାହ ପତ୍ରିକା PDF ପ୍ରସ୍ତୁତ!',
              '✓ ३-पृष्ठ संपूर्ण विवाह निमंत्रण बुकलेट PDF डाउनलोड हुआ!',
              '✓ 3-Page Complete Wedding Booklet PDF exported!'
            )
          );
        }
      } finally {
        setBusyAction('none');
      }
    });
  };

  const runVideoExport = async (action: 'download' | 'share') => {
    if (busyAction !== 'none') return;
    ensureAccessOrGate('video', async () => {
      cancelExportRef.current = { cancelled: false };
      setBusyAction('video');
      setExportPct(1);
      stopLiveMusicPreview();
      setIsMusicPlaying(false);
      try {
        const res = await downloadOrShareWeddingVideo(
          spec,
          action,
          (pct) => setExportPct(pct),
          cancelExportRef.current
        );
        if (res === 'cancelled') {
          setNotice(L('ଭିଡିଓ ଏକ୍ସପୋର୍ଟ ବାତିଲ୍ ହେଲା।', 'वीडियो एक्सपोर्ट रद्द किया गया।', 'Video export cancelled.'));
        } else if (res === 'shared' || res === 'downloaded') {
          if (videoAccess.via === 'credit') entitlementService.consumeVideoStudioCredit();
          setNotice(
            res === 'shared'
              ? L(`✓ ${activeDurationSec}s 9:16 ବିବାହ ଭିଡିଓ WhatsApp ସେୟାର ପାଇଁ ପ୍ରସ୍ତୁତ!`, `✓ ${activeDurationSec}s 9:16 विवाह वीडियो WhatsApp शेयर हेतु तैयार!`, `✓ ${activeDurationSec}s 9:16 Wedding Video ready for WhatsApp!`)
              : L(`✓ ${activeDurationSec}s 9:16 ବିବାହ ଭିଡିଓ ଡାଉନଲୋଡ୍ ହେଲା!`, `✓ ${activeDurationSec}s 9:16 विवाह वीडियो डाउनलोड हुआ!`, `✓ ${activeDurationSec}s 9:16 Wedding Video downloaded!`)
          );
        } else {
          setNotice(
            L(
              'ଏହି ବ୍ରାଉଜରରେ ଭିଡିଓ ରେକର୍ଡିଂ ସପୋର୍ଟ ନାହିଁ — HD କାର୍ଡ ଓ PDF ବ୍ୟବହାର କରନ୍ତୁ।',
              'इस ब्राउज़र में वीडियो एक्सपोर्ट उपलब्ध नहीं — कृपया HD कार्ड व PDF डाउनलोड करें।',
              'Video recording unavailable in this browser — export HD Cards & Booklet PDF.'
            )
          );
        }
      } finally {
        setBusyAction('none');
        setExportPct(0);
      }
    });
  };

  const panelTabs: { id: WeddingCardPanelId; label: string }[] = [
    { id: 'cover', label: L('୧. କଭର୍', '१. कवर पेज', '1. Front Cover') },
    { id: 'patrika', label: L('୨. ମୁଖ୍ୟ ପତ୍ରିକା', '२. मुख्य पत्रिका', '2. Main Patrika') },
    { id: 'programme', label: L('୩. କାର୍ଯ୍ୟସୂଚୀ + ପରିବାର + QR', '३. कार्यक्रम + परिवार + QR', '3. Programme + Family') },
    { id: 'save_date_guna', label: L('୪. Save Date + ଗୁଣ', '४. सेव डेट + गुण', '4. Save Date + Guna') },
  ];

  const designCategoryTabs: { id: DesignCategoryFilter; label: string }[] = [
    { id: 'all', label: L('ସମସ୍ତ ୨୦', 'सभी २० डिज़ाइन', 'All 20') },
    { id: 'royal_heritage', label: L('ରାଜକୀୟ', 'राजसी महल', 'Royal Palace') },
    { id: 'modern_vogue', label: L('ମଡର୍ଣ୍ଣ ଭୋଗ୍', 'मॉडर्न वोग', 'Modern Vogue') },
    { id: 'divine_sacred', label: L('ଦିବ୍ୟ ଆଧ୍ୟାତ୍ମିକ', 'दिव्य आध्यात्मिक', 'Divine Sacred') },
    { id: 'glam_sangeet', label: L('ଗ୍ଲାମ୍ ଓ ବରଯାତ୍ରୀ', 'ग्लैम व बारात', 'Glam & Baraat') },
  ];

  const renderFamilySideEditor = (side: 'groom' | 'bride') => {
    const members = (side === 'groom' ? spec.groomFamilyMembers : spec.brideFamilyMembers) || [];
    const isGroom = side === 'groom';
    return (
      <div
        className={`rounded-xl border p-2.5 space-y-2 ${
          isGroom ? 'border-sky-400/25 bg-sky-950/20' : 'border-pink-400/25 bg-pink-950/20'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className={`text-[11px] font-black flex items-center gap-1.5 ${isGroom ? 'text-sky-200' : 'text-pink-200'}`}>
            <Users className="w-3.5 h-3.5" />
            <span>
              {isGroom
                ? L(`ବର ପକ୍ଷ ପରିବାର (${members.length}/10)`, `वर पक्ष परिवार (${members.length}/10)`, `Groom Family (${members.length}/10)`)
                : L(`କନ୍ୟା ପକ୍ଷ ପରିବାର (${members.length}/10)`, `वधू पक्ष परिवार (${members.length}/10)`, `Bride Family (${members.length}/10)`)}
            </span>
          </div>
          <button
            type="button"
            data-testid={`add-${side}-family-btn`}
            disabled={members.length >= MAX_FAMILY_MEMBERS_PER_SIDE}
            onClick={() => addFamilyMember(side)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-400/20 border border-amber-300/45 text-[10px] font-black text-amber-100 disabled:opacity-40 cursor-pointer hover:bg-amber-400/30"
          >
            <Plus className="w-3 h-3" />
            <span>{L('ସଦସ୍ୟ ଯୋଡ଼ନ୍ତୁ', 'सदस्य जोड़ें', 'Add Member')}</span>
          </button>
        </div>

        {members.length === 0 ? (
          <div className="text-[10px] text-slate-400 italic">
            {L(
              'ଏପର୍ଯ୍ୟନ୍ତ କେହି ଯୋଡ଼ାଯାଇନାହାନ୍ତି — ଇଚ୍ଛାନୁସାରେ ସର୍ବାଧିକ ୧୦ ଜଣ ପରିବାର ସଦସ୍ୟଙ୍କ ନାମ ଯୋଡ଼ନ୍ତୁ।',
              'अभी कोई नाम नहीं — अपनी पसंद से अधिकतम १० पारिवारिक सदस्यों का नाम जोड़ें।',
              'No family names added yet — add up to 10 names on this side as needed.'
            )}
          </div>
        ) : (
          <div className="space-y-1.5 max-h-44 overflow-y-auto custom-scrollbar pr-0.5">
            {members.map((mem, idx) => (
              <div key={mem.id} className="flex items-center gap-1.5">
                <select
                  value={mem.relation}
                  onChange={(e) => updateFamilyMember(side, mem.id, { relation: e.target.value })}
                  className="w-28 shrink-0 rounded-lg bg-black/55 border border-white/15 px-1.5 py-1 text-[10px] text-amber-200 font-bold outline-none"
                >
                  {RELATION_PRESETS[language].map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                  {!RELATION_PRESETS[language].includes(mem.relation) && (
                    <option value={mem.relation}>{mem.relation}</option>
                  )}
                </select>
                <input
                  type="text"
                  data-testid={`${side}-family-name-${idx}`}
                  value={mem.name}
                  onChange={(e) => updateFamilyMember(side, mem.id, { name: e.target.value })}
                  placeholder={L(`ସଦସ୍ୟ ${idx + 1} ନାମ`, `सदस्य ${idx + 1} नाम`, `Member ${idx + 1} Name`)}
                  className="flex-1 min-w-0 rounded-lg bg-black/45 border border-white/15 px-2 py-1 text-[11px] text-white outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  aria-label="Remove family member"
                  onClick={() => removeFamilyMember(side, mem.id)}
                  className="p-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-300 hover:bg-rose-500/30 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-testid="wedding-invite-studio-modal"
      className="fixed inset-0 z-[10050] flex items-center justify-center p-2 sm:p-4 bg-black/88 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget && busyAction === 'none') onClose();
      }}
    >
      <div className="relative w-full max-w-6xl max-h-[94vh] flex flex-col rounded-3xl border-2 border-amber-400/50 bg-gradient-to-b from-[#170914] via-[#0c0a18] to-[#060812] shadow-2xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-amber-400/25 bg-black/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-amber-500 flex items-center justify-center text-white shrink-0 shadow-lg">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-amber-100 truncate">
                {L(
                  'ରାଜକୀୟ ଓ ମଡର୍ଣ୍ଣ ବିବାହ କାର୍ଡ + 9:16 3D ଭିଡିଓ ଷ୍ଟୁଡିଓ (୨୦ ଡିଜାଇନ୍ • ୩୦ ସଙ୍ଗୀତ)',
                  'शाही व मॉडर्न विवाह डिजिटल कार्ड + 9:16 3D वीडियो स्टूडियो (२० डिज़ाइन • ३० संगीत)',
                  'Studio V2: 20 Wedding Designs, 6 Video Styles, Sacred Art & 30 Tracks'
                )}
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                {L(
                  '୨୦ଟି ଡିଜାଇନ୍ • ୬ଟି ଭିଡିଓ ଶୈଳୀ • ଗଣେଶ/ବିଷ୍ଣୁ-ଲକ୍ଷ୍ମୀ/ମୟୂର/କପୋତ • ୧୦+୧୦ ପରିବାର • 5s–60s ଭିଡିଓ',
                  '२० थीम • ६ वीडियो स्टाइल • गणेश/विष्णु-लक्ष्मी/मयूर/कबूतर • १०+१० परिवार • 5s–60s वीडियो',
                  '20 Studio Designs • 6 Opening Scenes • Ganesha/Laxmi/Peacock/Doves • 10+10 Family • 5s–60s Reels'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="wedding-studio-close-btn"
            onClick={onClose}
            disabled={busyAction !== 'none'}
            aria-label="Close"
            className="p-2 rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0 disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Two-Column Workspace */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3.5 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* LEFT 7 COLS */}
          <div className="md:col-span-7 space-y-4">
            {/* Output Mode Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl border border-amber-400/25 bg-black/45">
              <button
                type="button"
                data-testid="wedding-mode-cards-btn"
                onClick={() => setOutputTab('cards')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black cursor-pointer transition-all ${
                  outputTab === 'cards'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <ImageIcon className="w-4 h-4" />
                <span>{L('HD କାର୍ଡ ଓ ୩-ପୃଷ୍ଠା PDF', 'HD कार्ड्स व ३-पृष्ठ PDF', 'HD Cards & Booklet PDF')}</span>
              </button>
              <button
                type="button"
                data-testid="wedding-mode-video-btn"
                onClick={() => setOutputTab('video')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black cursor-pointer transition-all ${
                  outputTab === 'video'
                    ? 'bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400 text-white shadow'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <Film className="w-4 h-4" />
                <span>{L('9:16 ଭିଡିଓ ଷ୍ଟୁଡିଓ', '9:16 वीडियो स्टूडियो', '9:16 Video Studio')}</span>
              </button>
            </div>

            {/* 1. Ceremony Selector */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                {L('୧. ଉତ୍ସବ ବାଛନ୍ତୁ (ରିଙ୍ଗ୍ ସେରେମନି ରୁ ବିବାହ ଓ ରିସେପ୍ସନ୍)', '१. समारोह चुनें (सगाई से विवाह व रिसेप्शन)', '1. Choose Ceremony (Ring Ceremony to Reception)')}
              </div>
              <div className="flex flex-wrap gap-1.5" data-testid="wedding-ceremony-pills">
                {WEDDING_CEREMONIES.map((c) => {
                  const active = spec.ceremonyId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`ceremony-pill-${c.id}`}
                      onClick={() => handleSelectCeremony(c.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-rose-500/35 to-amber-500/35 border-amber-300 text-amber-100 shadow-sm'
                          : 'bg-black/35 border-white/10 text-slate-300 hover:border-amber-400/40'
                      }`}
                    >
                      {c.emoji} {c.label[language]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. 20 Studio Designs + 6 Video Choreography Styles + 7 Sacred Emblems + 6 Durations */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                  {L('୨. ୨୦ଟି ମଡର୍ଣ୍ଣ ଓ ରାଜକୀୟ ଡିଜାଇନ୍ (20 Studio Themes)', '२. २० मॉडर्न व राजसी डिज़ाइन थीम (20 Studio Themes)', '2. 20 Studio Designs (Heritage + Modern Vogue + Sacred)')}
                </div>
                <span className="text-[10px] font-bold text-amber-200 bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 rounded-lg">
                  {filteredDesigns.length} / 20
                </span>
              </div>

              {/* Design Category Filter Tabs */}
              <div className="flex flex-wrap gap-1.5">
                {designCategoryTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`theme-category-${tab.id}`}
                    onClick={() => setThemeCategoryFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-all ${
                      themeCategoryFilter === tab.id
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-black/40 text-slate-300 border-white/10 hover:border-amber-400/40'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* 20 Design Swatch Grid */}
              <div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto custom-scrollbar pr-1"
                data-testid="wedding-theme-grid"
              >
                {filteredDesigns.map((th) => {
                  const active = spec.themeId === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      data-testid={`wedding-theme-${th.id}`}
                      onClick={() => handleSelectDesign(th)}
                      className={`p-2 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-all ${
                        active
                          ? 'border-amber-300 bg-amber-500/15 shadow'
                          : 'border-white/10 bg-black/35 hover:border-white/25'
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-lg bg-gradient-to-br ${th.swatchGradient} border border-white/40 shrink-0`} />
                      <div className="min-w-0">
                        <div className="text-[11px] font-black text-slate-100 truncate">{th.label[language]}</div>
                        <div className="text-[9.5px] text-slate-400 truncate">{th.subtitle[language]}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 2B. 6 Distinct Video Choreography Styles */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="text-[10.5px] font-black uppercase tracking-wider text-pink-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{L('୨ଖ. ୬ଟି ଭିଡିଓ ଆନିମେସନ୍ ଶୈଳୀ (Video Style Badlo)', '२ख. ६ अलग 3D वीडियो ओपनिंग स्टाइल चुनें', '2B. 6 Video Opening Choreography Styles')}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5" data-testid="video-style-grid">
                  {WEDDING_VIDEO_STYLES.map((st) => {
                    const active = spec.videoStyle === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        data-testid={`video-style-pill-${st.id}`}
                        onClick={() => {
                          customPickedRef.current.videoStyle = true;
                          setSpec((prev) => ({ ...prev, videoStyle: st.id }));
                          setVideoTimeSec(0);
                          setVideoPlaying(true);
                        }}
                        className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                          active
                            ? 'border-pink-300 bg-pink-500/20 text-white shadow'
                            : 'border-white/10 bg-black/35 text-slate-300 hover:border-pink-400/40'
                        }`}
                      >
                        <div className="text-[10.5px] font-black truncate">
                          {st.emoji} {st.label[language]}
                        </div>
                        <div className="text-[9px] text-slate-400 truncate">{st.description[language]}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2C. 7 Photorealistic Sacred & Cultural Emblems (Ganesha, Vishnu-Laxmi, Kalasha, Peacock, White Doves, Baraat) */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="text-[10.5px] font-black uppercase tracking-wider text-emerald-300">
                  {L(
                    '୨ଗ. ଶୁଭ ପ୍ରତୀକ ଚିତ୍ର (ଶ୍ରୀ ଗଣେଶ, ବିଷ୍ଣୁ-ଲକ୍ଷ୍ମୀ, କଳସ, ମୟୂର, ଶାନ୍ତି କପୋତ, ବରଯାତ୍ରୀ)',
                    '२ग. दिव्य व पारंपरिक चित्र चुनें (गणेश, विष्णु-लक्ष्मी, कलश, मयूर, कबूतर, बारात)',
                    '2C. Sacred & Cultural Emblem Artwork (Ganesha, Vishnu-Laxmi, Kalasha, Peacock, Doves)'
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" data-testid="sacred-emblem-grid">
                  {WEDDING_SACRED_EMBLEMS.map((em) => {
                    const active = spec.sacredEmblem === em.id;
                    return (
                      <button
                        key={em.id}
                        type="button"
                        data-testid={`emblem-pill-${em.id}`}
                        onClick={() => {
                          customPickedRef.current.sacredEmblem = true;
                          setSpec((prev) => ({ ...prev, sacredEmblem: em.id }));
                        }}
                        className={`p-1.5 rounded-xl border flex items-center gap-2 text-left cursor-pointer transition-all ${
                          active
                            ? 'border-emerald-300 bg-emerald-500/20 text-white shadow'
                            : 'border-white/10 bg-black/35 text-slate-300 hover:border-emerald-400/40'
                        }`}
                      >
                        {em.texturePath ? (
                          <img
                            src={em.texturePath}
                            alt={em.label.en}
                            className="w-7 h-7 rounded-full object-cover border border-amber-300/60 shrink-0"
                          />
                        ) : (
                          <span className="w-7 h-7 rounded-full bg-rose-500/30 border border-amber-300/60 flex items-center justify-center text-xs shrink-0">
                            {em.emoji}
                          </span>
                        )}
                        <span className="text-[10px] font-black leading-tight line-clamp-2">{em.label[language]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2D. User-Selectable Video Duration (5s to 1 Minute / 60s) */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="text-[10.5px] font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{L('୨ଘ. ଭିଡିଓ ସମୟ ସୀମା ବାଛନ୍ତୁ (5s ରୁ 1 ମିନିଟ୍ ଅଟୋ-ସିଙ୍କ୍)', '२घ. वीडियो लंबाई चुनें (5 सेकंड से 1 मिनट ऑटो-टाइमलाइन)', '2D. Video Length Auto-Pacing (5s to 1 Minute)')}</span>
                </div>
                <div className="flex flex-wrap gap-1.5" data-testid="video-duration-pills">
                  {WEDDING_DURATION_OPTIONS.map((sec: WeddingDurationSec) => {
                    const active = activeDurationSec === sec;
                    const label =
                      sec === 60
                        ? L('୧ ମିନିଟ୍ (60s)', '१ मिनट (60s)', '1 Min (60s)')
                        : `${sec}s`;
                    return (
                      <button
                        key={sec}
                        type="button"
                        data-testid={`duration-pill-${sec}`}
                        onClick={() => {
                          setSpec((prev) => ({ ...prev, durationSec: sec }));
                          setVideoTimeSec(0);
                        }}
                        className={`px-3 py-1 rounded-xl text-[11px] font-black border cursor-pointer transition-all ${
                          active
                            ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow'
                            : 'bg-black/40 text-slate-300 border-white/15 hover:border-cyan-400/50'
                        }`}
                      >
                        ⏱️ {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3. Groom, Bride, Nicknames, Parents, Photos & 10+10 Family Builder */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                  {L('୩. ବର-କନ୍ୟା, ମାତା-ପିତା, ଫଟୋ ଓ ୧୦+୧୦ ପରିବାର ନାମ', '३. वर-वधू, माता-पिता, फ़ोटो व १०+१० पारिवारिक सदस्य', '3. Couple, Parents, Photos & Up to 10+10 Family Members')}
                </span>
                <span className="text-[10px] font-bold text-pink-200 bg-pink-500/15 border border-pink-400/30 px-2 py-0.5 rounded-lg">
                  {spec.hashtag}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Groom Box */}
                <div className="rounded-xl border border-sky-400/25 bg-sky-950/20 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-sky-200">{L('ବର ପକ୍ଷ (Groom)', 'वर पक्ष (Groom)', 'Groom Side')}</span>
                    <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-[10px] font-bold text-sky-200 cursor-pointer hover:bg-sky-500/30">
                      <Camera className="w-3 h-3" />
                      <span>{spec.groomPhotoDataUrl ? L('ବଦଳାନ୍ତୁ', 'बदलें', 'Change') : L('+ ଫଟୋ', '+ फ़ोटो', '+ Photo')}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => void handlePartnerPhotoUpload('groom', e)} />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={spec.groomName}
                    onChange={(e) => setSpec((prev) => ({ ...prev, groomName: e.target.value, hashtag: buildCoupleHashtag(e.target.value, prev.brideName) }))}
                    placeholder={L('ବରଙ୍କ ନାମ', 'वर का नाम', 'Groom Name')}
                    className="w-full rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                  <input
                    type="text"
                    value={spec.groomNickName || ''}
                    onChange={(e) => setSpec((prev) => ({ ...prev, groomNickName: e.target.value }))}
                    placeholder={L('ଡାକ ନାମ (ଇଚ୍ଛାଧୀନ)', 'पुकार नाम (वैकल्पिक)', 'Nickname (optional)')}
                    className="w-full rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                  <input
                    type="text"
                    value={spec.groomParents}
                    onChange={(e) => setSpec((prev) => ({ ...prev, groomParents: e.target.value }))}
                    placeholder={L('ମାତା ଓ ପିତାଙ୍କ ନାମ (ଯଥା: ପୁତ୍ର ଶ୍ରୀ ...)', 'माता-पिता का नाम (पुत्र श्री ...)', 'Parents (e.g. S/o Mrs & Mr ...)')}
                    className="w-full rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                  <input
                    type="text"
                    value={spec.groomCity}
                    onChange={(e) => setSpec((prev) => ({ ...prev, groomCity: e.target.value }))}
                    placeholder={L('ଗ୍ରାମ / ସହର', 'गाँव / शहर', 'Groom City / Village')}
                    className="w-full rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                </div>

                {/* Bride Box */}
                <div className="rounded-xl border border-pink-400/25 bg-pink-950/20 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-pink-200">{L('କନ୍ୟା ପକ୍ଷ (Bride)', 'वधू पक्ष (Bride)', 'Bride Side')}</span>
                    <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-pink-500/20 border border-pink-400/40 text-[10px] font-bold text-pink-200 cursor-pointer hover:bg-pink-500/30">
                      <Camera className="w-3 h-3" />
                      <span>{spec.bridePhotoDataUrl ? L('ବଦଳାନ୍ତୁ', 'बदलें', 'Change') : L('+ ଫଟୋ', '+ फ़ोटो', '+ Photo')}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => void handlePartnerPhotoUpload('bride', e)} />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={spec.brideName}
                    onChange={(e) => setSpec((prev) => ({ ...prev, brideName: e.target.value, hashtag: buildCoupleHashtag(prev.groomName, e.target.value) }))}
                    placeholder={L('କନ୍ୟାଙ୍କ ନାମ', 'वधू का नाम', 'Bride Name')}
                    className="w-full rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                  <input
                    type="text"
                    value={spec.brideNickName || ''}
                    onChange={(e) => setSpec((prev) => ({ ...prev, brideNickName: e.target.value }))}
                    placeholder={L('ଡାକ ନାମ (ଇଚ୍ଛାଧୀନ)', 'पुकार नाम (वैकल्पिक)', 'Nickname (optional)')}
                    className="w-full rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                  <input
                    type="text"
                    value={spec.brideParents}
                    onChange={(e) => setSpec((prev) => ({ ...prev, brideParents: e.target.value }))}
                    placeholder={L('ମାତା ଓ ପିତାଙ୍କ ନାମ (ଯଥା: ସୁପୁତ୍ରୀ ଶ୍ରୀ ...)', 'माता-पिता का नाम (सुपुत्री श्री ...)', 'Parents (e.g. D/o Mrs & Mr ...)')}
                    className="w-full rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                  <input
                    type="text"
                    value={spec.brideCity}
                    onChange={(e) => setSpec((prev) => ({ ...prev, brideCity: e.target.value }))}
                    placeholder={L('ଗ୍ରାମ / ସହର', 'गाँव / शहर', 'Bride City / Village')}
                    className="w-full rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                  />
                </div>
              </div>

              {/* Up to 10 Family Members Groom Side + Up to 10 Family Members Bride Side */}
              <div className="grid grid-cols-1 gap-3">
                {renderFamilySideEditor('groom')}
                {renderFamilySideEditor('bride')}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={spec.hashtag}
                  onChange={(e) => setSpec((prev) => ({ ...prev, hashtag: e.target.value }))}
                  placeholder="#Hashtag"
                  className="rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-amber-200 font-bold focus:border-amber-400 outline-none"
                />
                <input
                  type="date"
                  value={spec.weddingDateStr}
                  onChange={(e) =>
                    setSpec((prev) => ({
                      ...prev,
                      weddingDateStr: e.target.value,
                      programmes: buildDefaultProgrammes(e.target.value, prev.muhurtaTimeStr),
                    }))
                  }
                  className="rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                />
                <input
                  type="text"
                  value={spec.muhurtaTimeStr}
                  onChange={(e) => setSpec((prev) => ({ ...prev, muhurtaTimeStr: e.target.value }))}
                  placeholder="07:30 PM (Shubha Lagna)"
                  className="rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                />
              </div>

              {muhurtaSuggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {L('ଆପଣଙ୍କ କୁଣ୍ଡଳୀ ଶୁଭ ବିବାହ ତାରିଖ:', 'आपकी कुण्डली शुद्ध विवाह मुहूर्त:', 'Kundali Vivaha Dates:')}
                  </span>
                  {muhurtaSuggestions.map((m) => (
                    <button
                      key={m.dateIso}
                      type="button"
                      onClick={() =>
                        setSpec((prev) => ({
                          ...prev,
                          weddingDateStr: m.dateIso,
                          programmes: buildDefaultProgrammes(m.dateIso, prev.muhurtaTimeStr),
                        }))
                      }
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        spec.weddingDateStr === m.dateIso
                          ? 'bg-emerald-400/25 border-emerald-300 text-emerald-100'
                          : 'bg-black/40 border-white/15 text-slate-300 hover:border-emerald-400/50'
                      }`}
                    >
                      {m.displayDate[language]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 4. Functions Karyasuchi + Venue + Maps QR */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                {L('୪. କାର୍ଯ୍ୟସୂଚୀ (Programme), ମଣ୍ଡପ ଠିକଣା ଓ ପରିବାର ଶୁଭେଚ୍ଛା', '४. कार्यक्रम सूची, वेन्यू व परिवार आमंत्रण', '4. Programme Schedule, Venue & Compliments')}
              </div>

              <div className="space-y-1.5">
                {spec.programmes.map((prog, idx) => (
                  <div key={prog.id} className="flex flex-wrap items-center gap-1.5 rounded-xl bg-black/35 border border-white/10 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSpec((prev) => ({
                          ...prev,
                          programmes: prev.programmes.map((x, i) => (i === idx ? { ...x, enabled: !x.enabled } : x)),
                        }))
                      }
                      className={`w-4 h-4 rounded flex items-center justify-center border cursor-pointer shrink-0 ${
                        prog.enabled ? 'bg-amber-400 border-amber-300 text-slate-950' : 'border-slate-500'
                      }`}
                    >
                      {prog.enabled && <Check className="w-3 h-3" />}
                    </button>
                    <span className="text-[11px] font-bold text-slate-200 flex-1 min-w-[130px] truncate">{prog.title[language]}</span>
                    <input
                      type="date"
                      value={prog.dateStr}
                      onChange={(e) =>
                        setSpec((prev) => ({
                          ...prev,
                          programmes: prev.programmes.map((x, i) => (i === idx ? { ...x, dateStr: e.target.value } : x)),
                        }))
                      }
                      className="rounded bg-black/60 border border-white/15 px-1.5 py-0.5 text-[10px] text-white"
                    />
                    <input
                      type="text"
                      value={prog.timeStr}
                      onChange={(e) =>
                        setSpec((prev) => ({
                          ...prev,
                          programmes: prev.programmes.map((x, i) => (i === idx ? { ...x, timeStr: e.target.value } : x)),
                        }))
                      }
                      className="w-20 rounded bg-black/60 border border-white/15 px-1.5 py-0.5 text-[10px] text-amber-200"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <input
                  type="text"
                  value={spec.venueName}
                  onChange={(e) => setSpec((prev) => ({ ...prev, venueName: e.target.value }))}
                  placeholder={L('ମଣ୍ଡପ / ପ୍ୟାଲେସ୍ ନାମ', 'विवाह स्थल / पैलेस का नाम', 'Mandap / Venue Name')}
                  className="rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                />
                <input
                  type="text"
                  value={spec.venueAddress}
                  onChange={(e) => setSpec((prev) => ({ ...prev, venueAddress: e.target.value }))}
                  placeholder={L('ସମ୍ପୂର୍ଣ୍ଣ ଠିକଣା ଓ ଜିଲ୍ଲା', 'पूरा पता व शहर', 'Full Address & City')}
                  className="rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                />
                <input
                  type="text"
                  value={spec.rsvpPhone}
                  onChange={(e) => setSpec((prev) => ({ ...prev, rsvpPhone: e.target.value }))}
                  placeholder={L('ଫୋନ୍ ନମ୍ବର (ଇଚ୍ଛାଧୀନ RSVP)', 'फ़ोन नंबर (वैकल्पिक RSVP)', 'Contact Phone (optional RSVP)')}
                  className="rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                />
                <input
                  type="text"
                  value={spec.dressCode}
                  onChange={(e) => setSpec((prev) => ({ ...prev, dressCode: e.target.value }))}
                  placeholder={L('ଡ୍ରେସ୍ କୋଡ୍ (ଯଥା: ଲାଲ୍ ଓ ସ୍ୱର୍ଣ୍ଣ)', 'ड्रेस कोड', 'Dress Code')}
                  className="rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none"
                />
                <input
                  type="text"
                  value={spec.complimentsFrom}
                  onChange={(e) => setSpec((prev) => ({ ...prev, complimentsFrom: e.target.value }))}
                  placeholder={L('ଶୁଭେଚ୍ଛାସହ (ପରିବାର ଓ ବନ୍ଧୁବର୍ଗ)', 'दर्शनाभिलाषी / समस्त परिवारजन', 'With Best Compliments from Family (optional)')}
                  className="rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none sm:col-span-2"
                />
                <input
                  type="text"
                  value={spec.awaitingPresenceBy}
                  onChange={(e) => setSpec((prev) => ({ ...prev, awaitingPresenceBy: e.target.value }))}
                  placeholder={L('ଆପଣଙ୍କ ଦର୍ଶନାଭିଳାଷୀ (ମୁଖ୍ୟ ଆମନ୍ତ୍ରକ)', 'विनीत / प्रतीक्षारत परिवार', 'Awaiting Your Presence Sign-off (optional)')}
                  className="rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 outline-none sm:col-span-2"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-[11px] font-bold text-cyan-200 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={spec.includeMapsQr}
                  onChange={(e) => setSpec((prev) => ({ ...prev, includeMapsQr: e.target.checked }))}
                  className="accent-amber-400"
                />
                <MapPin className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {L(
                    'କାର୍ଡ ଓ ଭିଡିଓରେ ଅତିଥିଙ୍କ ପାଇଁ ସ୍କାନେବଲ୍ Google Maps ମଣ୍ଡପ QR ଯୋଡ଼ନ୍ତୁ',
                    'कार्ड व वीडियो में अतिथियों हेतु Google Maps वेन्यू लोकेशन QR जोड़ें',
                    'Embed Scannable Google Maps Venue Directions QR on Card & Video'
                  )}
                </span>
              </label>
            </div>

            {/* 5. Recorded music (artist + source shown per track) + Own Song Upload + Start Sec Trimmer */}
            <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/10 via-rose-500/5 to-black/40 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-black text-amber-200 flex items-center gap-1.5">
                    <Music className="w-3.5 h-3.5 text-amber-300" />
                    <span>{regionMusic.regionTitle[language]}</span>
                  </div>
                  <div className="text-[10px] text-slate-300">{regionMusic.instrumentHighlight[language]}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="wedding-music-preview-btn"
                    onClick={handleToggleMusic}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black cursor-pointer ${
                      isMusicPlaying
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-amber-400/20 border border-amber-400/45 text-amber-200 hover:bg-amber-400/30'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isMusicPlaying ? L('ବନ୍ଦ', 'रोकें', 'Stop') : L('ଶୁଣନ୍ତୁ', 'सुनें', 'Play')}</span>
                  </button>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-500/25 border border-indigo-400/45 text-indigo-100 text-[11px] font-black cursor-pointer hover:bg-indigo-500/35">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{L('ନିଜ ଗୀତ (MP3)', 'निज गाना चुनें', 'Own Phone Song')}</span>
                    <input
                      type="file"
                      data-testid="wedding-custom-audio-input"
                      accept="audio/*"
                      className="hidden"
                      onChange={handleCustomAudioUpload}
                    />
                  </label>
                </div>
              </div>

              {/* 5 Music Style Group Filter Pills */}
              <div className="flex flex-wrap gap-1.5">
                {WEDDING_MUSIC_GROUPS.map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    data-testid={`music-group-pill-${grp.id}`}
                    onClick={() => handleSelectMusicGroup(grp.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-all ${
                      musicGroupFilter === grp.id
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-black/45 text-slate-300 border-white/10 hover:border-amber-400/40'
                    }`}
                  >
                    {grp.emoji} {grp.label[language]}
                  </button>
                ))}
              </div>

              <select
                data-testid="wedding-music-select"
                value={spec.customAudioUrl ? '__custom__' : spec.musicTrackId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__custom__') return;
                  setSpec((prev) => ({
                    ...prev,
                    customAudioUrl: undefined,
                    customAudioName: undefined,
                    musicTrackId: val,
                  }));
                  if (isMusicPlaying) startLiveMusicPreview(val, undefined, spec.customAudioStartSec || 0);
                }}
                className="w-full rounded-xl bg-black/60 border border-amber-400/35 px-3 py-2 text-xs font-bold text-amber-100 outline-none"
              >
                {spec.customAudioUrl && (
                  <option value="__custom__">
                    🎵 {spec.customAudioName || 'Custom Song'} ({L('ବ୍ୟକ୍ତିଗତ ଗୀତ', 'निजी फ़ोन गीत', 'Personal Upload')})
                  </option>
                )}
                {filteredMusicTracks.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    🎵 {tr.name[language]} — {tr.vibeBadge[language]}
                  </option>
                ))}
              </select>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <span className="text-emerald-300 font-bold">
                  ✓ {L(
                    'ଏହି ଗୀତଗୁଡ଼ିକର କଳାକାର ସମସ୍ତଙ୍କ ମାଗଣା ବ୍ୟବହାର ପାଇଁ ଦେଇଛନ୍ତି (FreePD / Free Music Archive)',
                    'इन गानों के कलाकारों ने इन्हें सबके मुफ़्त उपयोग हेतु दिया है (FreePD / Free Music Archive)',
                    'Their artists gave these tracks free for anyone to use (FreePD / Free Music Archive)'
                  )}
                </span>
                {spec.customAudioUrl && (
                  <div className="flex items-center gap-2 text-amber-200 font-bold">
                    <span>{L('ଆରମ୍ଭ ସେକେଣ୍ଡ:', 'कोरस प्रारंभ:', 'Start Sec:')} {spec.customAudioStartSec || 0}s</span>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={spec.customAudioStartSec || 0}
                      onChange={(e) => {
                        const sec = Number(e.target.value);
                        setSpec((prev) => ({ ...prev, customAudioStartSec: sec }));
                      }}
                      className="w-24 accent-amber-400"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT 5 COLS: Dedicated Preview Stage & Export Deck */}
          <div className="md:col-span-5 md:sticky md:top-0 flex flex-col items-center space-y-3 rounded-2xl border border-amber-400/25 bg-black/45 p-3.5">
            {outputTab === 'cards' ? (
              <>
                <div className="flex flex-wrap items-center justify-center gap-1.5 w-full" data-testid="wedding-card-panel-tabs">
                  {panelTabs.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      data-testid={`wedding-panel-tab-${t.id}`}
                      onClick={() => setActivePanel(t.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black border cursor-pointer transition-all ${
                        activePanel === t.id
                          ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                          : 'bg-white/5 text-slate-300 border-white/10 hover:border-amber-400/40'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full max-w-[320px] aspect-[4/5] rounded-2xl overflow-hidden border-2 border-amber-400/50 bg-[#180710] shadow-2xl flex items-center justify-center">
                  {cardPreviewUrl ? (
                    <img
                      src={cardPreviewUrl}
                      alt="Wedding Card Preview"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-xs text-slate-400">{L('ପ୍ରିଭ୍ୟୁ ପ୍ରସ୍ତୁତ ହେଉଛି…', 'प्रीव्यू बन रहा है…', 'Rendering Card Preview…')}</div>
                  )}
                </div>

                <div className="text-center text-[11px] font-bold">
                  {cardAccess.allowed ? (
                    <span className="text-emerald-300">
                      ✓ {L('ବିନା ୱାଟରମାର୍କ HD ଡାଉନଲୋଡ୍ ଅନଲକ୍ ଅଛି', 'बिना वॉटरमार्क HD डाउनलोड अनलॉक है', 'Watermark-Free HD Export Unlocked')}
                    </span>
                  ) : (
                    <span className="text-amber-300 flex items-center justify-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      {L('ଡାଉନଲୋଡ୍ ପାଇଁ 1 Ad / ₹29 ପ୍ୟାକ୍ / ₹99 VIP ବାଛନ୍ତୁ', 'डाउनलोड हेतु 1 Ad / ₹29 पैक / ₹99 VIP चुनें', 'Unlock via 1 Ad Free / ₹29 Booklet / ₹99 VIP')}
                    </span>
                  )}
                </div>

                {notice && (
                  <div className="w-full text-center text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 rounded-xl px-3 py-1.5">
                    {notice}
                  </div>
                )}

                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="wedding-card-share-btn"
                    disabled={busyAction !== 'none'}
                    onClick={() => void runCardExport('share')}
                    className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{L('WhatsApp ସେୟାର', 'WhatsApp शेयर', 'WhatsApp Share')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="wedding-card-download-btn"
                    disabled={busyAction !== 'none'}
                    onClick={() => void runCardExport('download')}
                    className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105"
                  >
                    <Download className="w-4 h-4" />
                    <span>{L('HD PNG ଡାଉନଲୋଡ୍', 'HD PNG डाउनलोड', 'Download HD PNG')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="wedding-booklet-pdf-btn"
                    disabled={busyAction !== 'none'}
                    onClick={() => void runBookletPdf('download')}
                    className="sm:col-span-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105 shadow-lg"
                  >
                    <FileText className="w-4 h-4" />
                    <span>
                      {busyAction === 'pdf'
                        ? L('PDF ପ୍ରସ୍ତୁତ ହେଉଛି…', 'PDF तैयार हो रहा है…', 'Building 3-Page Booklet PDF…')
                        : L('ସମ୍ପୂର୍ଣ୍ଣ ୩-ପୃଷ୍ଠା ବିବାହ କାର୍ଡ ବୁକ୍‌ଲେଟ୍ PDF (କଭର୍ + ପତ୍ରିକା + କାର୍ଯ୍ୟସୂଚୀ)', 'संपूर्ण ३-पृष्ठ विवाह पत्रिका बुकलेट PDF डाउनलोड करें', 'Download Complete 3-Page Wedding Card Booklet PDF')}
                    </span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="relative w-full max-w-[250px] aspect-[9/16] rounded-2xl overflow-hidden border-2 border-amber-400/55 bg-[#16060f] shadow-2xl">
                  <canvas
                    ref={videoCanvasRef}
                    width={720}
                    height={1280}
                    data-testid="wedding-video-preview-canvas"
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/75 border border-amber-300/40 text-[10px] font-black text-amber-200">
                    {videoTimeSec.toFixed(1)}s / {activeDurationSec.toFixed(1)}s
                  </div>
                </div>

                {/* Live Video Controls + Scrubber */}
                <div className="w-full max-w-[260px] space-y-2">
                  <input
                    type="range"
                    data-testid="wedding-video-scrubber"
                    min={0}
                    max={activeDurationSec}
                    step={0.1}
                    value={Math.min(activeDurationSec, videoTimeSec)}
                    onChange={(e) => {
                      setVideoPlaying(false);
                      setVideoTimeSec(Number(e.target.value));
                    }}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVideoPlaying((p) => !p)}
                      className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-black text-white flex items-center gap-1 cursor-pointer hover:bg-white/15"
                    >
                      {videoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{videoPlaying ? L('ବିରାମ', 'रोकें', 'Pause') : L('ଚଲାନ୍ତୁ', 'चलाएँ', 'Play')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVideoTimeSec(0);
                        setVideoPlaying(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-black text-amber-200 flex items-center gap-1 cursor-pointer hover:bg-white/15"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{L('ପୁଣି ଦେଖନ୍ତୁ', 'शुरू से', 'Replay')}</span>
                    </button>
                  </div>
                </div>

                <div className="text-center text-[11px] font-bold">
                  {videoAccess.allowed ? (
                    <span className="text-emerald-300">
                      ✓ {L('9:16 3D ଭିଡିଓ ବିନା ୱାଟରମାର୍କ ଅନଲକ୍ ଅଛି', '9:16 3D वीडियो एक्सपोर्ट अनलॉक है', '9:16 3D Video Export Unlocked')}
                    </span>
                  ) : (
                    <span className="text-amber-300 flex items-center justify-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      {L('1 Ad ମାଗଣା / ₹5 ପ୍ୟାକ୍ / ₹99 VIP ସୁଟ୍ ବାଛନ୍ତୁ', '1 Ad मुफ़्त / ₹5 पैक / ₹99 VIP चुनें', 'Unlock via 1 Ad Free / ₹5 / ₹99 VIP Suite')}
                    </span>
                  )}
                </div>

                {notice && (
                  <div className="w-full text-center text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 rounded-xl px-3 py-1.5">
                    {notice}
                  </div>
                )}

                {busyAction === 'video' && (
                  <div className="w-full space-y-1.5">
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all"
                        style={{ width: `${Math.max(5, exportPct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-black text-amber-200">
                      <span>
                        {L(`${activeDurationSec}s 9:16 ଭିଡିଓ ରେଣ୍ଡର୍ ହେଉଛି:`, `${activeDurationSec}s 9:16 वीडियो बन रहा है:`, `Rendering ${activeDurationSec}s 9:16 Video:`)} {exportPct}%
                      </span>
                      <button
                        type="button"
                        data-testid="wedding-video-cancel-btn"
                        onClick={() => {
                          cancelExportRef.current.cancelled = true;
                        }}
                        className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/40 text-rose-200 cursor-pointer hover:bg-rose-500/40"
                      >
                        {L('ବାତିଲ୍', 'रद्द करें', 'Cancel')}
                      </button>
                    </div>
                  </div>
                )}

                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="wedding-video-share-btn"
                    disabled={busyAction !== 'none'}
                    onClick={() => void runVideoExport('share')}
                    className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105 disabled:opacity-50"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{L('WhatsApp ଭିଡିଓ', 'WhatsApp वीडियो', 'Share 9:16 Video')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="wedding-video-download-btn"
                    disabled={busyAction !== 'none'}
                    onClick={() => void runVideoExport('download')}
                    className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-300 via-pink-400 to-rose-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105 disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>{L('ଭିଡିଓ ଡାଉନଲୋଡ୍', 'वीडियो डाउनलोड', 'Download Video')}</span>
                  </button>
                </div>
              </>
            )}

            <div className="w-full rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-[10px] text-amber-100 flex items-center gap-2">
              <Heart className="w-3.5 h-3.5 text-pink-400 shrink-0" />
              <span>
                {L(
                  '୩୬-ଗୁଣ ମେଳକ + ଶୁଭ ବିବାହ ମୁହୂର୍ତ୍ତ + ମଣ୍ଡପ Google Maps QR ଏକାସାଥିରେ ପ୍ରସ୍ତୁତ!',
                  '३६-गुण मिलान + शुद्ध विवाह तारीख़ + गूगल मैप QR सब ऑटो-लिंक्ड!',
                  'Auto-synced with your 36-Guna Match, Astronomy Muhurta & Mandap Maps QR!'
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Monetization & Free Ad Unlock Gate */}
      <WeddingAccessGateModal
        open={gateOpen}
        mode={gateMode}
        pairKey={pairKey}
        onClose={() => setGateOpen(false)}
        onChooseWatchAd={(m) => {
          setRewardMode(m);
          setRewardAdOpen(true);
        }}
        onUnlockedViaPurchase={(sku: PlanSku) => {
          setNotice(
            sku === 'wedding_vip_suite_99'
              ? L('✓ VIP ବିବାହ ଷ୍ଟୁଡିଓ (₹୯୯) ୧୮୦ ଦିନ ପାଇଁ ଅନଲକ୍ ହେଲା!', '✓ VIP विवाह सूट (₹९९) १८० दिनों हेतु अनलॉक हुआ!', '✓ VIP Wedding Suite (₹99) Unlocked for 180 Days!')
              : L('✓ ପ୍ୟାକ୍ ଅନଲକ୍ ହେଲା! ଏବେ ଡାଉନଲୋଡ୍ କରନ୍ତୁ।', '✓ पैक अनलॉक हुआ! अब एक्सपोर्ट करें।', '✓ Pack Unlocked! Exporting watermark-free.')
          );
          if (pendingAction) {
            const act = pendingAction;
            setPendingAction(null);
            setTimeout(() => act(), 60);
          }
        }}
      />

      {/* Opt-In Rewarded Ad Modal */}
      <RewardedAdModal
        open={rewardAdOpen}
        passKey={`wedding_${rewardMode}_ad`}
        rewardTitle={
          rewardMode === 'video'
            ? L('୧ଟି 9:16 3D ବିବାହ ଭିଡିଓ ମାଗଣା ଅନଲକ୍ କରନ୍ତୁ', '१ शाही 9:16 विवाह वीडियो मुफ़्त अनलॉक करें', 'Unlock 1 Royal 9:16 Wedding Video Free')
            : L('୧ଟି HD ବିବାହ କାର୍ଡ ମାଗଣା ଅନଲକ୍ କରନ୍ତୁ', '१ HD विवाह कार्ड मुफ़्त अनलॉक करें', 'Unlock 1 HD Wedding Card Free')
        }
        onClose={() => setRewardAdOpen(false)}
        onUnlocked={() => {
          if (rewardMode === 'video') {
            entitlementService.grantVideoStudioAdCredit(1);
          } else {
            entitlementService.grantPosterStudioAdCredit(1);
          }
          setRewardAdOpen(false);
          if (pendingAction) {
            const act = pendingAction;
            setPendingAction(null);
            setTimeout(() => act(), 60);
          }
        }}
      />
    </div>,
    document.body
  );
};
